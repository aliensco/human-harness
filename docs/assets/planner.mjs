const boards = [
  {key:'esp32', name:'ESP32-DevKitC V4', match:/esp32[\s-]*devkitc[\s-]*(?:v4|4)\b/i, hint:/\besp32\b/i,
   host:'espressif,esp32-i2c',pins:['3V3','GND','GPIO21','GPIO22'],begin:'Wire.begin(21, 22);',target:'ESP32 Dev Module',core:'esp32 by Espressif Systems',
   url:'https://docs.espressif.com/projects/esp-idf/en/latest/esp32/hw-reference/esp32/get-started-devkitc.html'},
  {key:'pico',name:'Raspberry Pi Pico (RP2040)',match:/\bpico\b(?!\s*(?:2|w|4|plus|zero|-))/i, hint:/rp2040|pico/i,
   host:'raspberrypi,pico-i2c',pins:['3V3(OUT)','GND','GP4','GP5'],begin:'Wire.setSDA(4);\n  Wire.setSCL(5);\n  Wire.begin();',target:'Raspberry Pi Pico',core:'Raspberry Pi Pico/RP2040/RP2350 by Earle F. Philhower',
   url:'https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html'}
];
const devices = [
  {name:'BME280',id:'bosch,bme280',pid:2652, metrics:['temp','humidity','pressure'],addr:[0x77,0x76],pins:['VIN','GND','SDI / SDA','SCK / SCL'],
   library:'Adafruit BME280 Library',header:'Adafruit_BME280.h',type:'Adafruit_BME280',init:'dev.begin(addr, &Wire)',reads:{temp:'readTemperature()',humidity:'readHumidity()',pressure:'readPressure() / 100.0'},
   url:'https://learn.adafruit.com/adafruit-bme280-humidity-barometric-pressure-temperature-sensor-breakout/pinouts'},
  {name:'SHT31',id:'sensirion,sht3xd',pid:2857,metrics:['temp','humidity'],addr:[0x44,0x45],pins:['VIN','GND','SDA','SCL'],
   library:'Adafruit SHT31 Library',header:'Adafruit_SHT31.h',type:'Adafruit_SHT31',init:'dev.begin(addr)',reads:{temp:'readTemperature()',humidity:'readHumidity()'},
   url:'https://learn.adafruit.com/adafruit-sht31-d-temperature-and-humidity-sensor-breakout/pinouts'},
  {name:'BH1750',id:'rohm,bh1750',pid:4681,metrics:['light'],addr:[0x23,0x5c],pins:['VIN','GND','SDA','SCL'],
   library:'BH1750 by Christopher Laws',header:'BH1750.h',type:'BH1750',init:'dev.begin(BH1750::CONTINUOUS_HIGH_RES_MODE, addr, &Wire)',reads:{light:'readLightLevel()'},
   url:'https://learn.adafruit.com/adafruit-bh1750-ambient-light-sensor/pinouts'}
];
export const metrics={
  temp:{pattern:/温度|气温|多少度|几度|temperatur|thermometer|how (hot|cold|warm)|温湿度/i,unit:'°C',key:'TEMP_C',min:-40,max:85,sample:23.45},
  humidity:{pattern:/湿度|humidity|humid\b/i,unit:'% RH',key:'RH',min:0,max:100,sample:51.2},
  pressure:{pattern:/气压|大气压|baromet|air pressure|atmospheric pressure/i,unit:'hPa',key:'HPA',min:300,max:1100,sample:1012.8},
  light:{pattern:/照度|光照|光强|亮度|illuminance|brightness|lux|light level|ambient light|sunlight/i,unit:'lx',key:'LUX',min:0,max:65535,sample:318}
};
export function recognize(goal){
  return Object.keys(metrics).filter(k=>metrics[k].pattern.test(goal));
}
export function plan(goal,inventory,catalog,suggested=[]){
  const text=goal+' '+inventory;
  // Do not turn shopping lists or explicitly absent parts into owned inventory.
  const stock=text.split(/[,，;；。\n]|\bbut\b|但是|但/i).map(s=>s.split(/没有|缺少|还缺|需要购买|\b(?:without|missing|need to buy|do not have|don't have|no)\b/i)[0]).join(' ');
  const wanted=[...new Set([...recognize(goal),...suggested.filter(k=>Object.hasOwn(metrics,k))])];
  const supported=!/土壤|soil|水温|体温|water temp|body temp|oven|炉温|烤箱|鱼缸|水下|aquarium|二氧化碳|\bco2\b|颗粒物|pm2\.5|继电器|relay|伺服|servo|电机|motor|显示屏|oled|云端|cloud upload/i.test(goal.split(/手头有|我有|\bi have\b/i)[0]);
  const refs=new Map(catalog.map(p=>[p.id,p]));
  const contains=(part)=>text.toLowerCase().includes(part.toLowerCase());
  const candidates=catalog.filter(p=>contains(p.id)||p.id.split(',').slice(1).some(alias=>alias.length>=4&&contains(alias))||
    devices.some(d=>d.id===p.id&&contains(d.name)));
  const owned=name=>stock.toLowerCase().includes(name.toLowerCase());
  const board=boards.find(b=>b.match.test(stock)) || boards.find(b=>b.hint.test(stock)) || boards[0];
  const boardStatus=board.match.test(stock)?'listed':board.hint.test(stock)?'check':'missing';
  const chosen=[],remaining=new Set(wanted);
  const eligible=devices.filter(d=>refs.get(d.id)?.client.includes('i2c')&&refs.get(board.host)?.host.includes('i2c'));
  while(supported && remaining.size){
    const cover=d=>d.metrics.filter(k=>remaining.has(k)).length;
    const best=eligible.filter(d=>cover(d)).sort((a,b)=>Number(owned(b.name))-Number(owned(a.name))||cover(b)-cover(a))[0];
    if(!best)break;
    chosen.push({...best,status:owned(best.name)?'listed':'missing',use:best.metrics.filter(k=>remaining.has(k))});
    best.metrics.forEach(k=>remaining.delete(k));
  }
  const nodes=[{key:'U1',device:board.host,parent:'',bus:''}];
  const links=[];
  chosen.forEach((d,i)=>{
    const to='U'+(i+2);nodes.push({key:to,device:d.id,parent:'U1',bus:'i2c'});
    d.pins.forEach((pin,j)=>links.push({from:'@board',to,kind:['power','power','gpio','clock'][j],detail:board.pins[j]+' → '+pin}));
  });
  const peers=[...new Map([...candidates,...(boardStatus==='listed'&&refs.has(board.host)?[refs.get(board.host)]:[])].map(r=>[r.id,r])).values()];
  const interfaces=peers.flatMap(host=>peers.filter(client=>client!==host).flatMap(client=>
    client.client.filter(bus=>host.host.includes(bus)).map(bus=>({host:host.id,client:client.id,bus}))));
  const vendorTools=[];
  const jetson=/jetson|jetpack|l4t/i.test(text);
  if(jetson) vendorTools.push('jetson-device-info');
  if(/arduino[ -]*(?:iot[ -]*)?cloud|arduino\s*云/i.test(text)) vendorTools.push('arduino-cloud');
  return {goal,inventory,vendorTools,board,boardStatus,chosen,wanted,candidates:candidates.slice(0,30),interfaces,ready:(!jetson||boardStatus==='listed')&&supported&&!!chosen.length&&!remaining.size,
    assembly:{format:'human-harness/assembly/v1',board:board.name,nodes,links}};
}
export function firmware(p){
  if(!p.ready)throw Error('Incomplete plan');
  const lines=['#include <Wire.h>',...p.chosen.map(d=>'#include <'+d.header+'>'),''];
  for(const [i,d] of p.chosen.entries()){
    const pref='HH_PREFERRED_'+d.name;
    lines.push('#ifndef '+pref,'#define '+pref+' 0x'+d.addr[0].toString(16),'#endif',
      'static_assert('+d.addr.map(a=>pref+' == 0x'+a.toString(16)).join(' || ')+', "Unsupported '+d.name+' address");',
      d.type+' sensor'+i+';', 'uint8_t addr'+i+' = 0;', 'bool rebound'+i+' = false;');
  }
  lines.push('','void setup() {','  Serial.begin(115200);','  '+p.board.begin,'  Wire.setClock(100000);','}','',
    'bool responds(uint8_t address) {','  Wire.beginTransmission(address);','  return Wire.endTransmission() == 0;','}','','void loop() {');
  for(const [i,d] of p.chosen.entries()){
    const sensor='sensor'+i,addr='addr'+i;
    const pref='HH_PREFERRED_'+d.name;
    lines.push('  if (!'+addr+') {','    const uint8_t candidates[] = {'+[pref,...d.addr.map(a=>'0x'+a.toString(16))].join(', ')+'};',
      '    bool ack = false;', '    bool preferredAck = false;',
      '    for (unsigned j = 0; j < sizeof(candidates); ++j) {', '      uint8_t addr = candidates[j];',
      '      if (j && addr == '+pref+') continue;', '      if (!responds(addr)) continue;', '      ack = true;',
      '      if (!j) preferredAck = true;',
      '      if ('+d.init.replace('dev.',sensor+'.')+') { '+addr+' = addr; rebound'+i+' = j && !preferredAck; break; }','    }',
      '    if (!'+addr+') { Serial.println("HH PROBED '+d.name+'"); Serial.println(ack ? "HH INIT ERROR '+d.name+'" : "HH NO DEVICE '+d.name+'"); delay(1000); return; }','  }');
  }
  lines.push('  delay(200);','  Serial.println("HH SAMPLE '+p.board.key+'");');
  for(const [i,d] of p.chosen.entries()){
    const addr='addr'+i;
    lines.push('  if (!responds('+addr+')) { '+addr+' = 0; Serial.println("HH NO DEVICE '+d.name+'"); return; }',
      '  Serial.print("I2C BOUND '+d.name+' 0x"); Serial.println('+addr+', HEX);',
      '  if (rebound'+i+') { Serial.print("I2C PREFERRED_MISS '+d.name+' 0x"); Serial.println(HH_PREFERRED_'+d.name+', HEX); }');
    for(const k of d.use){
      const m=metrics[k], variable='v_'+k;
      lines.push('  float '+variable+' = sensor'+i+'.'+d.reads[k]+';',
        '  if (!isfinite('+variable+') || '+variable+' < '+m.min+' || '+variable+' > '+m.max+') { '+addr+' = 0; Serial.println("HH READ ERROR '+d.name+'"); return; }',
        '  Serial.print("HH '+d.name+' '+m.key+' "); Serial.println('+variable+', 2);');
    }
  }
  return lines.concat('  Serial.println("HH END");','  delay(2000);','}','').join('\n');
}
export function sample(p){
  return ['HH SAMPLE '+p.board.key,...p.chosen.flatMap(d=>d.use.map(k=>'HH '+d.name+' '+metrics[k].key+' '+metrics[k].sample)),'HH END'].join('\n');
}
export function inspect(p,text){
  let frame=null, values={}, bound={}, missed={}, result={};
  const expected=new Map(p.chosen.flatMap(d=>d.use.map(k=>[d.name+' '+metrics[k].key,k])));
  for(const line of text.split(/\r?\n/).map(l=>l.replace(/^\s*\d\d:\d\d:\d\d\.\d+\s*->\s*/,'').trim())){
    if(!line.startsWith('HH ') && !/^I2C (BOUND|PREFERRED_MISS) /.test(line))continue;
    if(line==='HH SAMPLE '+p.board.key){frame=[line];values={};bound={};missed={};result={};continue}
    if(line==='HH END'&&frame&&Object.keys(values).length===expected.size){
      result={values,bound_addresses:bound,preferred_misses:missed,evidence:[...frame,line].join('\n')};frame=null;continue;
    }
    const binding=/^I2C (BOUND|PREFERRED_MISS) (\w+) (0x[\da-fA-F]{2})$/.exec(line);
    if(frame && binding){
      const [,kind,name,hex]=binding, addr=hex.toLowerCase();
      const supported=p.chosen.find(d=>d.name===name)?.addr?.includes(Number(addr));
      if(supported && kind==='BOUND' && !bound[name]){
        bound[name]=addr;frame.push(line);continue;
      }
      if(supported && kind==='PREFERRED_MISS' && bound[name] && bound[name]!==addr && !missed[name]){
        missed[name]=addr;frame.push(line);continue;
      }
    }
    const m=/^HH (\w+ \w+) (-?\d+(?:\.\d+)?)$/.exec(line);
    const k=m&&expected.get(m[1]);
    if(frame&&k&&!Object.hasOwn(values,k)&&+m[2]>=metrics[k].min&&+m[2]<=metrics[k].max){
      values[k]=+m[2];frame.push(line);continue;
    }
    frame=null;result={error:line};
  }
  return result;
}

export function guidedProfiles(){return {boards, sensors:devices};}
