import {zipSync,strToU8} from './pcb-zip.mjs';

// HH-L1, dimensions in mm, front view with USB at the top.
export const pads=[],tracks=[];
function hole(id,net,x,y,d=1.8,bore=1.05){
  pads.push({id,net,x,y,w:d,h:d,bore});
}
function smd(id,net,x,y,w=1.1,h=1.3){
  pads.push({id,net,x,y,w,h});
}
for(let i=0;i<7;i++){
  const y=+(3+i*2.54).toFixed(2);
  hole('U1.D'+i,i?'NC-L'+i:'TOUCH',6,y);
  hole('U1.'+['5V','GND','3V3','D10','D9','D8','D7'][i],['VBUS','GND',null,'PWM'][i]||'NC-R'+i,21.24,y);
}
hole('J1.T','TOUCH',2.5,3,2.2);
hole('J2.+','VBUS',33,4,2);
hole('J2.-','LED-',33,6.54,2);
hole('TP1','GND',25,20,2);
hole('H1','MH1',3,22,3.4,2.4);
hole('H2','MH2',33,22,3.4,2.4);
smd('C1.1','VBUS',25,3,1.3,1.1);
smd('C1.2','GND',25,5,1.3,1.1);
smd('R1.1','PWM',24.5,10.62);
smd('R1.2','GATE',26.5,10.62);
smd('R2.1','GATE',25,15.05,1.3,1.1);
smd('R2.2','GND',25,17.05,1.3,1.1);
// SOT-23, pin 1 upper left, 2 lower left, 3 right.
smd('Q1.1','GATE',27,15.05,1.45,1);
smd('Q1.2','GND',27,16.95,1.45,1);
smd('Q1.3','LED-',29.3,16,1.45,1);
function route(net,width,points,side='GTL'){tracks.push({net,width,points,side});}
route('TOUCH',.3,[[2.5,3],[6,3]]);
route('VBUS',.75,[[21.24,3],[25,3],[32,3],[33,4]]);
route('GND',.75,[[21.24,5.54],[24.46,5.54],[25,5]]);
route('PWM',.3,[[21.24,10.62],[24.5,10.62]]);
route('GATE',.3,[[26.5,10.62],[26.5,14.55],[27,15.05],[25,15.05]]);
route('LED-',.75,[[29.3,16],[30.5,16],[33,13.5],[33,6.54]]);
route('GND',.75,[[27,16.95],[25,17.05],[25,20]]);
route('GND',.75,[[21.24,5.54],[25,9.3],[25,20]],'GBL');

const num=n=>Math.round(n*1e5);
const xy=([x,y])=>'X'+num(x)+'Y'+num(26-y);
function layer(){
  const tools=new Map(),commands=[];
  function select(shape){
    if(!tools.has(shape))tools.set(shape,tools.size+10);
    commands.push('D'+tools.get(shape)+'*');
  }
  return {
    flash(p,margin=0){
      const size=n=>(n+margin*2).toFixed(3);
      select(p.bore?'C,'+size(p.w):'R,'+size(p.w)+'X'+size(p.h));
      commands.push(xy([p.x,p.y])+'D03*');
    },
    line(points,width){
      select('C,'+width.toFixed(3));
      points.forEach((p,i)=>commands.push(xy(p)+(i?'D01*':'D02*')));
    },
    file(){return ['G04 HH-L1*','%FSLAX35Y35*%','%MOMM*%','%LPD*%',
      ...Array.from(tools,([shape,id])=>'%ADD'+id+shape+'*%'),...commands,'M02*',''].join('\n');}
  };
}
const labels=[['T',2,5],['+',30,4.25],['-',30,6],['USB',12,1],['U1',12,9],['C1',27,4],['R1',24,8],['R2',23.35,12.45],['Q1',28,13],['G',24.5,22],['HH-L1',11,22]];
const glyph={T:'02 17',U:'0682',S:'203586',B:'06 012543 45876',G:'206854',H:'06 35 28',L:'068',C:'2068',R:'60253 48',Q:'02860 48',1:'317 68',2:'025368','+':'17 35','-':'35'};
export function gerbers(){
  const files={};
  for(const side of ['GTL','GBL','GTS','GBS','GTP']){
    const l=layer();
    for(const p of pads){
      if(side==='GTP'?p.bore:(!p.bore&&side[1]==='B'))continue;
      l.flash(p,side.endsWith('S')?.06:0);
    }
    for(const tr of tracks)if(tr.side===side)l.line(tr.points,tr.width);
    files['HH-L1.'+side]=l.file();
  }
  const silk=layer(),edge=layer();
  for(const [s,x,y] of labels)Array.from(s).forEach((c,i)=>{
    for(const path of glyph[c].split(' '))silk.line(Array.from(path,n=>[x+i*1.5+n%3*.5,y+Math.floor(n/3)*.65]),.16);
  });
  silk.line([[4.4,1.2],[4.4,19.8],[22.8,19.8],[22.8,1.2]],.15);
  silk.line([[26.7,13.95],[27.3,13.95]],.24);
  edge.line([[0,0],[36,0],[36,26],[0,26],[0,0]],.1);
  files['HH-L1.GTO']=silk.file();files['HH-L1.GKO']=edge.file();
  const drills=['M48','METRIC','T01C1.050','T02C2.400','%'];
  [1.05,2.4].forEach((d,i)=>{
    drills.push('T0'+(i+1));
    for(const p of pads)if(p.bore===d)drills.push('X'+p.x.toFixed(3)+'Y'+(26-p.y).toFixed(3));
  });
  files['HH-L1-PTH.drl']=[...drills,'M30',''].join('\n');
  return files;
}

export function boardDrawing(){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -3 40 32" width="800" height="640">
  <rect x="-2" y="-3" width="40" height="32" fill="white"/>
  <rect width="36" height="26" stroke="black" fill="none" stroke-width=".12"/>
  ${tracks.map(t=>'<polyline points="'+t.points.join(' ')+'" stroke="black" fill="none" stroke-width="'+t.width+'" opacity=".35" '+(t.side==='GBL'?'stroke-dasharray=".6 .4"':'')+'/>').join('')}
  ${pads.map(p=>p.bore?`<circle cx="${p.x}" cy="${p.y}" r="${(p.w+p.bore)/4}" stroke="black" fill="white" stroke-width="${(p.w-p.bore)/2}"/>`:`<rect x="${p.x-p.w/2}" y="${p.y-p.h/2}" width="${p.w}" height="${p.h}"/>`).join('')}
  <g font-family="Arial,sans-serif" font-size="1.4" font-weight="700">
  ${labels.map(([s,x,y])=>`<text x="${x}" y="${y+1.2}">${s}</text>`).join('')}
  <text x="1" y="-1">HH-L1   /   TOP    36 × 26 mm</text>
  <text x="1" y="28">FR-4    1.6 mm    2L    1 oz</text></g></svg>`;
}

export const boardName='HH-L1 · 36 × 26 mm · FR-4 · 1.6 mm · 2L · 1 oz';
export function timing(p){
  const m=p.features.join(' ').match(/(\d+)\s*(?:分钟|分鐘|min)/i);
  const value=p.timerMinutes??Number(m?.[1]||0);
  if(!Number.isInteger(value)||value<0||value>1440)throw Error('定时范围为 0–1440 分钟');
  return value;
}
function sketch(p){
  return `// Arduino-ESP32 3.x / XIAO_ESP32S3
#include <Arduino.h>
constexpr int pwmPin=9, sensorPin=1;
constexpr uint32_t timeoutMs=${timing(p)}UL*60000UL;
uint32_t baseline, started, pressedAt, changed, lastStep;
int level=${Math.max(1,Math.round(p.brightness*2.55))}, direction=-1;
bool lit=false, pressed=false, raw=false, dimmed=false;
void apply(){ ledcWrite(pwmPin,lit?level:0); }
void setup(){
  pinMode(pwmPin,OUTPUT);
  digitalWrite(pwmPin,LOW);
  if(!ledcAttach(pwmPin,4000,8))while(true)delay(1000);
  delay(400);
  uint64_t sum=0;
  for(int i=0;i<64;i++){sum+=touchRead(sensorPin);delay(10);}
  baseline=sum/64;
  lit=baseline!=0;
  started=millis();
  apply();
}
void loop(){
  delay(10);
  if(!baseline)return;
  uint32_t now=millis(), sample=touchRead(sensorPin);
  bool hit=sample>baseline+(pressed?baseline/10:baseline/5);
  if(hit!=raw){raw=hit;changed=now;}
  if(raw!=pressed && now-changed>=40){
    pressed=raw;
    if(pressed){pressedAt=now;dimmed=false;}
    else if(!dimmed){lit=!lit;started=now;apply();}
    else direction=-direction;
  }
  if(pressed && now-pressedAt>=500 && now-lastStep>=20){
    if(!dimmed && (level<=5||level>=255))direction=level<=5?1:-1;
    dimmed=true;lit=true;started=lastStep=now;
    level=constrain(level+direction*3,5,255);apply();
  }
  if(timeoutMs && lit && now-started>=timeoutMs){lit=false;apply();}
}
`;
}
export function boardPackage(p){
  const zip=zipSync(Object.fromEntries(Object.entries(gerbers()).map(([k,v])=>[k,strToU8(v)])));
  const bom=`﻿Ref,Qty,Part,Footprint
U1,1,Seeed Studio XIAO ESP32S3 standard,2x7 P2.54 row spacing 15.24 mm
U1 pins,2,straight male header 1x7 2.54 mm,through hole
Q1,1,AO3400A,SOT-23
R1,1,100 ohm 1%,0805
R2,1,100k ohm 1%,0805
C1,1,1uF 16V X7R,0805
J1,1,insulated touch electrode with single wire,wire solder
J2,1,5V DC single color LED module with built-in current limiting <=100mA ${p.kelvin}K,two wires 2.54mm
`;
  const minutes=timing(p);
  const guide=`# HH-L1 床头灯控制板

## 裸板打样

只上传 HH-L1-Gerber.zip 至 https://www.jlc.com/ 。${boardName}，无铅喷锡，双面阻焊，顶层白字。板厂预览应有 18 个 Ø1.05 mm 金属化孔及 2 个 Ø2.4 mm 金属化安装孔。两个安装孔中心距 30 mm，距左右边各 3 mm，距下边 4 mm。左上角为坐标原点。

## 装配

按 HH-L1-top.svg 顶视图和 BOM.csv 手焊。先焊 0805 和 Q1（左上 G、左下 S、右侧 D），再焊两排排针和 U1。USB-C 朝上边，左上 D0，右上 5V。TP1 为地测试点。J1 的 T 孔接短线至绝缘面板下的触摸铜箔。J2 上孔接灯板正极，下孔接开关负极。使用自带限流的 5 V 单色灯板，${p.kelvin} K，最大 100 mA，不接裸 LED。灯板和触摸片外置。

## 程序与验收

Arduino IDE 选择 esp32 3.x 的 XIAO_ESP32S3，打开 firmware/firmware.ino，通过 U1 的 USB-C 烧录。断电测量 5V 与地无短路后接 USB 5 V。启动时请松开触摸片约 1 秒。初始 PWM ${p.brightness}%，短触开关，按住 0.5 秒后调光，再次长按反向。自动关灯${minutes?minutes+' 分钟':'关闭'}。触摸阈值按开机基线增加 20% 触发。色温由外接灯板决定。

本版为控制板样板。效果图中的其他功能未接入此电路。底座需留出板体、排针、主控高度与 USB 插头空间。
`;
  return {
    'HH-L1-Gerber.zip':'data:application/zip;base64,'+btoa(String.fromCharCode(...zip)),
    'BOM.csv':bom,'HH-L1-top.svg':boardDrawing(),'firmware/firmware.ino':sketch(p),
    'HH-L1-nets.json':JSON.stringify({pads,tracks},null,2),
    'START.md':guide,
    'manufacturing.json':JSON.stringify({stage:'prototype',board:boardName,timerMinutes:minutes,lamp:p},null,2)
  };
}
