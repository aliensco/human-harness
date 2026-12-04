import {plan,firmware,metrics,sample,inspect as parse} from './planner.mjs';
import {intentFor} from './api.mjs';
const t=(en,cn)=>document.documentElement.lang.startsWith('zh')?cn:en;
const get=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const button=(label,fn,secondary=false)=>Object.assign(el('button',label,secondary?'quiet':''),{type:'button',onclick:fn});
const link=(label,href)=>Object.assign(el('a',label),{href});
const stage=get('build-stage'),message=get('build-message');
const phases=[t('Parts','选型'),t('Wire','接线'),t('Flash','烧录'),t('Read','观测'),t('Result','结果')];
const status={listed:t('In your list · verify exact model','清单已列出 · 请核对具体型号'),missing:t('Needed · add to your kit','待补齐'),check:t('Check board revision','请核对开发板版本')};
let p,catalog,simulated,result,source,cancelSerial,ticket=0;
function guideLink(row){
  return link(row.id,'https://github.com/aliensco/human-harness/blob/main/catalog/'+row.category+'/'+row.slug+'/SKILL.md');
}
get('build-form').onsubmit=async event=>{
  event.preventDefault();cancelSerial?.();stage.hidden=true;const seq=++ticket;
  const goal=get('build-goal').value.trim(),inventory=get('build-stock').value.trim();
  message.textContent=t('Checking hardware and interfaces…','正在核对器件与接口…');
  try{
    const [rows,intent]=await Promise.all([catalog||fetch(new URL('devices.json',import.meta.url)).then(r=>r.json()),intentFor(goal,inventory)]);
    if(seq!==ticket)return;
    catalog=rows;p=plan(goal,inventory,rows,intent);simulated=false;result=null;
    message.textContent=t('Matched against ','已检索 ')+rows.length.toLocaleString('en')+t(' hardware guides.',' 份硬件指南。');show(0);
  }catch(e){if(seq===ticket)message.textContent=t('Planning failed. Check the API connection or disconnect to use the built-in planner. ','规划失败。请检查 API 连接，或断开后使用内置规划器。')+e.message}
};
function download(name,data){
  const text=typeof data==='string'?data:JSON.stringify(data,null,2);
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a=link('',url);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function show(n){
  cancelSerial?.();stage.hidden=false;stage.replaceChildren();
  const rail=el('ol','','build-steps'),body=el('div','','build-content'),tools=el('div','','build-tools');
  phases.forEach((s,i)=>{const li=el('li',(i+1)+' · '+s);if(i===n)li.setAttribute('aria-current','step');rail.append(li)});
  stage.append(rail,body);
  const heading=s=>body.append(el('h3',s)),note=s=>body.append(el('p',s));
  const next=s=>tools.append(button(s,()=>show(n+1)));
  if(n>0)body.append(el('small',simulated?t('SIMULATION','模拟模式'):t('YOUR HARDWARE','真机模式'),'kicker'));
  if(n>0&&n<4)tools.append(button(t('Back','上一步'),()=>show(n-1),true));
  if(n===0){
    heading(p.goal);
    for(const id of p.vendorTools){
      const a=link(id==='arduino-cloud'?t('Connect Arduino Cloud MCP','接入 Arduino Cloud MCP'):t('Read the official Jetson device inspection skill','读取 Jetson 官方设备检查技能'),'#'+id);
      body.append(a);
    }
    if(p.candidates.length){
      const group=el('p',t('Guides matching your description: ','描述中匹配到的器件指南：'));
      for(const row of p.candidates){group.append(guideLink(row),document.createTextNode(' '))}
      body.append(group);
    }
    for(const pair of p.interfaces)note(pair.host+' → '+pair.bus.toUpperCase()+' → '+pair.client);
    if(!p.ready){
      note(t('A complete pin map and driver profile is still needed for this goal. Guided builds currently cover ambient temperature, humidity, pressure and light. Use the directory to inspect other devices and their bus connections.','这个目标还需要补充对应的引脚与驱动配置。当前可走完真机流程的目标有环境温度、湿度、气压和照度；其他器件可在目录里查看指南和总线关系。'));
      body.append(link(t('Inspect hardware directory →','查看硬件目录 →'),'#hardware'));return;
    }
    const grid=el('div','','kit-grid');
    function card(title,state,id,url){
      const card=el('div','','kit-card');
      card.append(el('small',status[state]),el('strong',title),guideLink(catalog.find(r=>r.id===id)),link(t('Pinout ↗','引脚资料 ↗'),url));grid.append(card);
    }
    card(p.board.name,p.boardStatus,p.board.host,p.board.url);
    for(const d of p.chosen)card('Adafruit '+d.name+' · #'+d.pid,d.status,d.id,d.url);
    body.append(grid);
    note(t('Also needed: a USB data cable and jumper wires. Each module uses 3.3 V and shares the board’s I²C bus. The diagram uses the exact breakout versions above.','另需 USB 数据线和跳线。各模块使用 3.3 V 供电，共享主板的 I²C 总线。接线图对应上方标注的具体转接板。'));
    const confirm=el('input');confirm.type='checkbox';const label=el('label','','build-choice');
    label.append(confirm,document.createTextNode(t('I have the listed board and breakout(s), and have checked their pin labels.','我已备齐上述主板和模块，并核对了板上的引脚标注。')));body.append(label);
    const real=button(t('Use my hardware','开始真机调试'),()=>{simulated=false;show(1)});real.disabled=true;confirm.onchange=()=>real.disabled=!confirm.checked;
    tools.append(real,button(t('Try a simulation','体验模拟流程'),()=>{simulated=true;show(1)},true),button(t('Export assembly','导出硬件组合'),()=>download('assembly.json',p.assembly),true));
    tools.append(button(t('Export for local agent','导出给本机 Agent'),()=>download('harness-project.json',{goal:p.goal,inventory:p.inventory}),true),
      link(t('Run tests and flash with your model ↗','让模型调用工具测试与烧录 ↗'),'https://github.com/aliensco/human-harness/blob/main/AGENT.md'));
  }
  if(n===1){
    heading(t('Wire the selected hardware','连接选中的硬件'));
    note(t('Disconnect USB. Connect each module to the pins below, then reconnect USB. Use the default I²C settings on each breakout.','拔掉 USB，按下图连接每个模块。模块保留默认 I²C 配置，完成接线后重新插上 USB。'));
    for(const d of p.chosen){
      const sheet=el('div','','wire-sheet');sheet.append(el('small',p.board.name+' → '+d.name));
      d.pins.forEach((pin,i)=>{const row=el('div','','wire-row');row.style.setProperty('--wire',['#ff9882','#bdc6ce','#8ed8ff','#d0ee87'][i]);row.append(el('span',p.board.pins[i]),el('i'),el('span',pin));sheet.append(row)});body.append(sheet);
    }
    next(t('Wiring complete','接线完成'));
  }
  if(n===2){
    heading(t('Upload your project sketch','烧录项目程序'));
    const steps=el('ol');
    for(const s of [t('Install the Arduino board package: ','在 Arduino IDE 开发板管理器安装：')+p.board.core,
      t('In Library Manager install these drivers and their dependencies: ','在库管理器安装下列驱动和依赖：')+p.chosen.map(d=>d.library).join(' · '),
      t('Open harness_project.ino in a folder named harness_project. Select the USB port and board: ','将下载的程序放入 harness_project 文件夹并打开，选择 USB 端口和开发板后上传：')+p.board.target])steps.append(el('li',s));
    body.append(steps,link(t('Board package installation ↗','开发板安装说明 ↗'),p.board.key==='pico'?'https://arduino-pico.readthedocs.io/en/latest/install.html':'https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html'));
    tools.append(button(t('Download sketch ↓','下载项目程序 ↓'),()=>download('harness_project.ino',firmware(p)),true));next(simulated?t('Simulate upload','模拟烧录完成'):t('Upload complete','烧录完成'));
  }
  if(n===3){
    heading(simulated?t('Try an observation','体验一次观测'):t('Read your board','读取真机数据'));
    note(simulated?t('Choose a response from the simulated board.','选择一个模拟设备返回的结果。'):t('Open Serial Monitor at 115200 baud and paste one complete HH SAMPLE … HH END block. Alternatively close the monitor and connect USB directly below.','打开 115200 波特率的串口监视器，粘贴从 HH SAMPLE 到 HH END 的完整记录。也可以关闭串口监视器，使用下方的 USB 直连。'));
    const feedback=el('p','','build-note');feedback.hidden=true;feedback.setAttribute('role','status');
    const inspect=(log,origin)=>{
      const parsed=parse(p,log);
      if(parsed.values){result=parsed;source=simulated?'simulation':origin;show(4);return}
      feedback.hidden=false;
      const err=parsed.error||'';
      feedback.textContent=err.startsWith('HH NO DEVICE')?t('No address response. Disconnect USB and trace power, ground, SDA and SCL on this module: ','地址未应答。拔掉 USB，检查此模块的供电、共地、SDA 和 SCL：')+err.slice(13):
        err.startsWith('HH INIT ERROR')?t('Address responded. Check the module marking and address jumpers: ','地址有应答，检查模块型号和地址跳线：')+err.slice(14):
        t('Waiting for a valid complete sample from the selected board and every selected sensor. Check the wiring and capture a fresh block.','等待所选主板和全部所选传感器返回有效的完整记录。请检查接线并重新采集。');
    };
    if(simulated){
      tools.append(button(t('No device','无应答'),()=>inspect('HH NO DEVICE '+p.chosen[0].name),true),button(t('Read sensors','读取传感器'),()=>inspect(sample(p))));
    }else{
      const label=el('label',t('Serial log','串口日志'));label.htmlFor='build-log';
      const area=el('textarea');area.id='build-log';area.rows=5;area.maxLength=24000;body.append(label,area);
      tools.append(button(t('Check readings','检查读数'),()=>inspect(area.value,'operator-pasted-serial')));
        if(navigator.serial){
          const connect=button(t('Read USB directly','直接读取 USB 串口'),async()=>{
            connect.disabled=true;
            let reader,port,opened=false,stopped=false;
            const stop=()=>{stopped=true;reader?.cancel().catch(()=>{});};
            cancelSerial=stop;
            try {
              port=await navigator.serial.requestPort();
              if(stopped)return;
              await port.open({baudRate:115200});opened=true;
              if(stopped)return;
              reader=port.readable.getReader();
              feedback.hidden=false;feedback.textContent=t('Connected. Waiting for the next sample.','串口已连接，正在等待下一组读数。');
              let buffer='',lines=[];
              const decoder=new TextDecoder();
              while(!stopped){
                const {value,done}=await reader.read();
                if(done||stopped)break;
                buffer+=decoder.decode(value,{stream:true});
                const batch=buffer.split('\n');buffer=batch.pop().slice(-512);
                for(const line of batch){
                  if(!line.trim().startsWith('HH '))continue;
                  lines.push(line.trim());lines=lines.slice(-60);
                  inspect(lines.join('\n'),'web-serial');
                  if(stopped)break;
                }
              }
            }catch(error){
              if(!stopped){feedback.hidden=false;feedback.textContent=t('USB connection ended. Close other serial monitors and reconnect, or paste the log above.','串口连接未完成。关闭其他串口监视器后重新连接，或粘贴日志。')+' ('+error.name+')';}
            }finally{
              reader?.releaseLock();if(opened)await port.close().catch(()=>{});
              if(cancelSerial===stop)cancelSerial=null;
              connect.disabled=false;
            }
          },true);
          tools.append(connect);
        }
      }

    body.append(tools,feedback);
  }
  if(n===4){
    heading(simulated?t('Simulation complete','模拟完成'):t('Measurement received','已收到测量结果'));
    for(const [k,v] of Object.entries(result.values))body.append(el('div',v.toFixed(2)+' '+metrics[k].unit,'build-output'));
    note(t('Evidence source: ','数据来源：')+({simulation:t('simulator','模拟器'),'web-serial':t('connected USB serial port','直连 USB 串口'),'operator-pasted-serial':t('serial log pasted by operator','操作者粘贴的串口记录')}[source]));
    tools.append(button(t('Save session','导出会话'),()=>download('hardware-session.json',{goal:p.goal,inventory:p.inventory,assembly:p.assembly,source,...result})),button(t('Return to parts','返回硬件方案'),()=>show(0),true));
  }
  if(n!==3)body.append(tools);
}
