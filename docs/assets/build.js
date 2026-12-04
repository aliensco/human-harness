(() => {
  'use strict';
  const asset = name => new URL(name, base);
  const base = document.currentScript.src;
  const t = (en, zh) => document.documentElement.lang.startsWith('zh') ? zh : en;
  const el = (tag, value, cls) => Object.assign(document.createElement(tag), {textContent:value || '', className:cls || ''});
  const link = (label, url) => Object.assign(el('a', label), {href:url});
  const button = (label, fn, secondary=false) => Object.assign(el('button', label, secondary ? 'quiet' : ''), {type:'button', onclick:fn});
  const get = id => document.getElementById(id);
  const stage = get('build-stage'), msg = get('build-message');
  const names = [t('Choose parts','选择器件'),t('Wire','接线'),t('Flash','烧录'),t('Read','读取'),t('Result','结果')];
  let kit, parts, goal, simulated, reading, raw, source, pending = 0;
  let cancelSerial;
  const fetchJSON = async name => {
    const res = await fetch(asset(name));
    if (!res.ok) throw Error(res.status);
    return res.json();
  };
  get('build-form').onsubmit = async event => {
    event.preventDefault();
    cancelSerial?.();
    const ticket = ++pending;
    const input = get('build-goal').value.trim();
    stage.hidden = true;
    msg.textContent = t('Matching the hardware guides…','正在匹配硬件指南…');
    try {
      const [profile, catalog] = await Promise.all([fetchJSON('temperature-kit.json'),fetchJSON('devices.json')]);
      if (ticket !== pending) return;
      if (!new RegExp(profile.goalPattern,'i').test(input) || new RegExp(profile.excludePattern,'i').test(input)) {
        msg.textContent = t('This guided build covers ambient air temperature with the ESP32-DevKitC V4 and BME280. Explore the hardware directory for other parts or goals.', '当前流程支持用 ESP32-DevKitC V4 和 BME280 测环境气温。其他器件或目标可以在下方硬件目录中查找。');
        return;
      }
      const host = catalog.find(p => p.id === profile.controller && p.host.includes(profile.bus));
      const sensor = catalog.find(p => p.id === profile.sensor && p.client.includes(profile.bus));
      if (!host || !sensor) throw Error('binding');
      kit = profile; parts = [host,sensor]; goal = input; simulated = false; raw = ''; reading = null;
      msg.textContent = t('Matched an I²C controller and sensor in '+catalog.length.toLocaleString('en')+' hardware guides.', '已从 '+catalog.length.toLocaleString('en')+' 份指南中匹配 I²C 控制器与传感器。');
      show(0);
    } catch {
      if (ticket === pending) msg.textContent = t('Could not load a matching kit. Submit again to retry.', '未能加载匹配的套件，请重新生成方案。');
    }
  };
  function assembly() {
    return {format:'human-harness/assembly/v1',board:kit.board,nodes:[
      {key:'U1',device:kit.controller,parent:'',bus:''},{key:'U2',device:kit.sensor,parent:'U1',bus:kit.bus}
    ],links:kit.pins.map(([a,b,kind])=>({from:'@board',to:'U2',kind,detail:a+' → '+b}))};
  }
  function download(name, data) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a = link('',url); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function show(n) {
    cancelSerial?.(); stage.hidden=false; stage.replaceChildren();
    const rail=el('ol','','build-steps');
    names.forEach((name,i)=>{
      const li=el('li',(i+1)+' · '+name);
      if(i===n) li.setAttribute('aria-current','step');
      rail.append(li);
    });
    const body=el('div','','build-content'), tools=el('div','','build-tools');
    stage.append(rail,body);
    const heading=text=>body.append(el('h3',text));
    const note=text=>body.append(el('p',text));
    const next=label=>tools.append(button(label,()=>show(n+1)));
    if(n>0 && n<4) tools.append(button(t('Back','上一步'),()=>show(n-1),true));
    if(n===0) {
      heading(goal);
      note(t('One USB-powered board and one air sensor share a two-wire I²C bus. Use these exact board and breakout variants for the pin map below.', '一块 USB 供电的主板，通过两根 I²C 信号线读取空气传感器。下方接线图对应以下具体型号。'));
      const grid=el('div','','kit-grid');
      parts.forEach((p,i)=>{
        const card=el('div','','kit-card');
        card.append(el('small',i?t('AIR SENSOR','空气传感器'):t('HOST BOARD','主板')),el('strong',i?kit.module:kit.board),
          link(t('Guide','器件指南'),'https://github.com/aliensco/human-harness/blob/main/catalog/'+p.category+'/'+p.slug+'/SKILL.md'),
          document.createTextNode(' · '),link(t('Manufacturer pinout','厂商引脚资料'),i?kit.moduleUrl:kit.boardUrl));
        grid.append(card);
      });
      body.append(grid);
      tools.append(button(t('Use my hardware','开始真机调试'),()=>{simulated=false;show(1)}),button(t('Try a simulation','体验模拟流程'),()=>{simulated=true;show(1)},true),
        button(t('Export assembly','导出硬件组合'),()=>download('assembly.json',assembly()),true));
    }
    if(n===1) {
      heading(t('Connect four wires','连接四根跳线'));
      note(t('Unplug USB. With headers fitted, connect the DevKitC on the left to the BME280 breakout on the right. Leave CS and SDO open for the default I²C address.', '拔掉 USB。在已装好排针的板子间连接下列四根线。左侧为 DevKitC，右侧为 BME280 转接板。CS 和 SDO 留空，使用默认 I²C 地址。'));
      const sheet=el('div','','wire-sheet');
      sheet.append(el('small','ESP32-DevKitC V4　 →　 Adafruit BME280'));
      kit.pins.forEach(([a,b],i)=>{
        const row=el('div','','wire-row');
        row.style.setProperty('--wire',['#ff9882','#bdc6ce','#8ed8ff','#d0ee87'][i]);
        row.append(el('span',a),el('i'),el('span',b)); sheet.append(row);
      });
      body.append(sheet); next(t('Wiring complete','接线完成'));
    }
    if(n===2) {
      heading(t('Upload the temperature sketch','烧录温度采集程序'));
      const steps=el('ol');
      [t('Connect a USB data cable. In Arduino IDE install “esp32 by Espressif Systems” in Boards Manager.','插上 USB 数据线。在 Arduino IDE 的开发板管理器中安装 Espressif Systems 的 esp32。'),
       t('Install “Adafruit BME280 Library” in Library Manager, including its BusIO and Unified Sensor dependencies.','在库管理器安装 Adafruit BME280 Library，并安装其 BusIO 和 Unified Sensor 依赖。'),
       t('Open the downloaded sketch in its own balcony_temperature folder. Select ESP32 Dev Module and the USB port, then click Upload.','将下载的程序放入同名 balcony_temperature 文件夹并打开。选择 ESP32 Dev Module 和对应 USB 端口，点击上传。')].forEach(x=>steps.append(el('li',x)));
      body.append(steps);
      body.append(link(t('First ESP32 setup? Add Espressif’s board index to Arduino IDE preferences.','首次使用 ESP32？按乐鑫安装说明，在 Arduino IDE 首选项添加开发板索引。'),'https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html'));
      body.append(el('p'));
      const fw=link(t('Download Arduino sketch ↓','下载 Arduino 程序 ↓'),asset('balcony_temperature/balcony_temperature.ino')); fw.download='balcony_temperature.ino';fw.className='tool'; body.append(fw);
      next(simulated?t('Simulate upload','模拟烧录完成'):t('Upload completed','已上传成功'));
    }
    if(n===3) {
      heading(simulated?t('Try a serial observation','体验串口观测'):t('Read your board over USB','读取真机串口'));
      note(simulated?t('Choose a simulated response to see how the next check changes.','选择一个模拟串口结果，查看对应的下一步。'):t('Open Serial Monitor at 115200 baud. Press EN, wait for the first temperature, then paste the boot and reading lines together.','打开串口监视器，设置 115200 波特率。按 EN 复位，等第一条温度出现，将启动识别行与温度行一起粘贴。'));
      const feedback=el('p','','build-note');feedback.hidden=true; feedback.setAttribute('role','status');
      const inspect=(log,origin)=>{
        const parsed=parse(log);
        if(parsed.value!==undefined){raw=parsed.evidence;reading=parsed.value;source=simulated?'simulation':origin;show(4);return}
        feedback.hidden=false;feedback.textContent=parsed.tip;
      };
      if(simulated){
        for(const [label,log] of [[t('No address','未发现地址'),'HH NO DEVICE'],[t('Wrong chip','芯片不匹配'),'HH CHIP MISMATCH'],[t('Sensor online','传感器就绪'),'HH BME280 OK 0x77\nHH TEMP_C 23.45']])
          tools.append(button(label,()=>inspect(log),true));
      }else{
        const label=el('label',t('Serial Monitor output','串口监视器输出'));label.htmlFor='build-log';
        const area=el('textarea');area.id='build-log';area.rows=4;area.maxLength=24000;
        body.append(label,area);tools.append(button(t('Check reading','检查读数'),()=>inspect(area.value,'operator-pasted-serial')));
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
              feedback.hidden=false;feedback.textContent=t('Connected. Press EN on the board to identify the sensor and take a fresh reading.','串口已连接。按主板 EN 键，重新识别传感器并采集温度。');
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
    if(n===4) {
      heading(simulated?t('Simulation complete','模拟完成'):t('Temperature received','已收到温度'));
      body.append(el('div',reading.toFixed(2)+' °C','build-output'));
      note(simulated?t('Example reading from the simulator.','此读数来自模拟器。'):source==='web-serial'?t('Source: connected USB serial port.','来源为已连接的 USB 串口。'):t('Source: serial log you pasted.','来源为你粘贴的串口记录。'));
      if(!simulated)note(t('Place the sensor in shade, sheltered from rain and away from the warm board. Allow airflow and wait for the reading to settle.','把传感器置于阳台通风、遮阳、避雨处，与发热的主板拉开距离，等待读数稳定。'));
      tools.append(button(t('Save session record','保存会话记录'),()=>download('temperature-session.json',{goal,source,temperatureC:reading,evidence:raw,assembly:assembly()})),
        button(simulated?t('Switch to my board','切换到真机'):t('Measure again','重新测量'),()=>{const old=simulated;simulated=false;reading=null;raw='';show(old?1:3)},true));
    }
    if(n!==3) body.append(tools);
    if(n>0 && n<4) rail.setAttribute('aria-label',simulated?t('Simulation','模拟模式'):t('Physical hardware','真机模式'));
    if(n>0 && n<4) body.prepend(el('small',simulated?t('SIMULATION','模拟模式'):t('YOUR HARDWARE','真机模式'),'kicker'));
  }
  function parse(log) {
    let addr='', valid, evidence, tip=t('Include the BME280 OK line after reset and a following TEMP_C line from this sketch.', '请粘贴复位后本程序输出的 BME280 OK 行及后续 TEMP_C 行。');
    for(let line of log.split(/\r?\n/)) {
      line=line.trim().replace(/^\d\d:\d\d:\d\d\.\d+\s*->\s*/, '');
      if(!line.startsWith('HH ')) continue;
      if(/^HH BME280 OK 0x7[67]$/.test(line)){addr=line;valid=undefined;continue}
      const match=/^HH TEMP_C (-?\d+(?:\.\d+)?)$/.exec(line);
      if(match && addr && +match[1]>=-40 && +match[1]<=85){valid=+match[1];evidence=addr+'\n'+line;continue}
      valid=undefined;addr='';
      if(line==='HH NO DEVICE') tip=t('Neither address acknowledged. Unplug USB, check 3V3 → VIN and common ground, then trace SDA and SCL. Reconnect, reset and retry.', '两个地址都无应答。拔掉 USB，检查 3V3 到 VIN 及共地，再核对 SDA、SCL。重新供电、复位并重试。');
      else if(line==='HH CHIP MISMATCH') tip=t('An address responded but the BME280 identity check failed. Check the module marking for BME280 versus BMP280 and disconnect other devices at that address. Reset and retry.', '地址有应答，但 BME280 身份识别失败。确认型号是 BME280，检查是否有 BMP280 或同地址器件，再复位重试。');
      else tip=t('Reading incomplete or outside the sensor range. Check the wiring, press EN and capture a fresh identification and reading.', '读数不完整或超出量程。请检查接线，按 EN 复位，重新采集芯片识别行与读数。');
    }
    return {value:valid,evidence,tip};
  }
})();
