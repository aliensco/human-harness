(async function () {
  const asset = new URL('devices.json', document.currentScript.src);
  const zh = document.documentElement.lang.startsWith('zh');
  const tr = (en, cn) => zh ? cn : en;
  const byId = id => document.getElementById(id);
  const node = (tag, value) => Object.assign(document.createElement(tag), {textContent: value});
  const action = (label, run) => Object.assign(node('button', label), {type:'button', onclick:run});
  const query = byId('part-query'), category = byId('part-category'), dialog = byId('part-dialog');
  const board = byId('board-name'), grid = byId('part-grid');
  const storeKey = 'human-harness.assembly.v1';
  const cats = {
    sensor:'传感器', display:'显示器', auxdisplay:'辅助显示', adc:'模数转换', dac:'数模转换',
    gpio:'通用输入输出', input:'输入设备', clock:'时钟', pwm:'脉宽调制', power:'电源',
    regulator:'稳压器', charger:'充电管理', 'fuel-gauge':'电量计', flash_controller:'闪存控制器',
    mtd:'存储设备', sdhc:'SD 主机', watchdog:'看门狗', timer:'定时器', counter:'计数器',
    pinctrl:'引脚复用', rtc:'实时时钟', audio:'音频', serial:'串口', led:'LED',
    led_strip:'灯带', stepper:'步进电机', i2c:'I²C', spi:'SPI', i3c:'I³C', i2s:'I²S'
  };
  const catLabel = c => zh ? (cats[c] || c) : c.replaceAll('_',' ').toUpperCase();
  let parts;
  try {
    const response = await fetch(asset);
    if (!response.ok) throw Error(response.status);
    parts = await response.json();
  } catch {
    byId('part-count').textContent = tr('Directory unavailable. Reload to retry.', '目录暂时无法加载，请刷新重试。');
    return;
  }
  const indexed = new Map(parts.map(p=>[p.id,p]));
  let showConnections;
  let components = [], links = [], page = 0, hostFilter = '', pendingClient = null;
  try {
    const stored = JSON.parse(localStorage.getItem(storeKey));
    if (stored && Array.isArray(stored.nodes) && stored.nodes.every(n=>n && indexed.has(n.device) && typeof n.key==='string')) {
      components = stored.nodes;
      links = Array.isArray(stored.links) ? stored.links : [];
      board.value = stored.board || '';
    }
  } catch {}
  const plan = () => ({format:'human-harness/assembly/v1',board:board.value.trim(),nodes:components,links});
  function save() {
    try {localStorage.setItem(storeKey,JSON.stringify(plan()));} catch {}
    byId('part-export').disabled = !components.length || !board.value.trim();
  }
  const featured = ['bosch,bme280','st,lis2dh','espressif,esp32-i2c','ti,tmp116','worldsemi,ws2812-spi','nordic,nrf-spim'];
  const priority = id => featured.includes(id) ? featured.indexOf(id) : 99;
  parts.sort((a,b)=>priority(a.id)-priority(b.id)||a.id.localeCompare(b.id));
  category.add(new Option(tr('All categories','全部类别'),''));
  for (const c of [...new Set(parts.map(p=>p.category))].sort()) category.add(new Option(catLabel(c),c));
  function render() {
    const text = query.value.trim().toLowerCase();
    const rows = parts.filter(p=>(!category.value||p.category===category.value) &&
      (!hostFilter||p.host.includes(hostFilter)) &&
      [p.id,p.category,catLabel(p.category),...p.host,...p.client].join(' ').toLowerCase().includes(text));
    const pages = Math.max(1,Math.ceil(rows.length/6));
    page=Math.min(page,pages-1);
    byId('part-count').textContent = rows.length.toLocaleString() + tr(' devices',' 个器件');
    const badge=byId('part-filter');
    badge.hidden=!hostFilter;
    badge.textContent=hostFilter.toUpperCase()+tr(' controllers ×',' 控制器 ×');
    grid.replaceChildren();
    for(const p of rows.slice(page*6,page*6+6)){
      const card=action('',()=>detail(p));card.className='device-card';
      card.append(node('small',catLabel(p.category)),node('b',p.id),node('span',
        [...new Set([...p.client,...p.host])].join(' / ').toUpperCase() || tr('Board integration','板级集成')));
      grid.append(card);
    }
    if(!rows.length)grid.append(node('p',tr('No matches. Try a model or clear the filters.','没有匹配项，试试型号或清除筛选。')));
    byId('part-page').textContent=(page+1)+' / '+pages;
    byId('part-prev').disabled=page===0;byId('part-next').disabled=page+1>=pages;
  }
  function tree(){
    const list=byId('part-tree');list.replaceChildren();
    if(!components.length)list.append(node('p',tr('Open a device card to add the first component.','打开一张器件卡片，加入第一个组件。')));
    for(const part of components){
      const row=node('div','');row.className='tree-row';
      row.append(node('b',part.key+' · '+part.device),
        node('small',part.parent ? part.parent+' → '+part.bus.toUpperCase()+' → '+part.key : tr('Board member · bus unspecified','主板成员 · 未指定总线')));
      const rm=action(tr('Remove','移除'),()=>{components=components.filter(n=>n.key!==part.key);tree()});
      rm.disabled=components.some(n=>n.parent===part.key) || links.some(l=>l.from===part.key || l.to===part.key);
      if(rm.disabled)rm.title=tr('Remove attached devices and links first','先移除下挂外设和接线记录');
      row.append(rm);list.append(row);
    }
    for(const l of links){
      const row=node('div','');row.className='tree-row';
      row.append(node('small',l.from+' → '+l.to+' · '+l.kind),node('b',l.detail),
        action(tr('Remove link','移除连接'),()=>{links=links.filter(x=>x!==l);tree()}));list.append(row);
    }
    if(components.length)list.append(action(tr('Record physical connection','记录实际接线'),wiring));
    save();
  }
  function wiring(){
    const body=byId('part-detail');body.replaceChildren(node('h3',tr('Physical connection','实际接线')));
    const field=(title,options)=>{
      const label=node('label',title),select=document.createElement('select');
      for(const [id,name] of options)select.add(new Option(name,id));
      label.append(select);body.append(label);return select;
    };
    const opts=components.map(n=>[n.key,n.key+' · '+n.device]);
    const from=field(tr('From','从'),[['@board',board.value||tr('Board','主板')],...opts]);
    const to=field(tr('To','到'),opts);
    const kind=field(tr('Signal','类型'),[['power',tr('Power','电源')],['gpio','GPIO'],['analog',tr('Analog','模拟信号')],['clock',tr('Clock','时钟')]]);
    const note=document.createElement('input');note.placeholder=tr('e.g. J1 pin 2 (3V3) to VIN','例如：J1 的 2 脚（3V3）接 VIN');
    const label=node('label',tr('Pins or schematic reference','引脚或原理图依据'));label.append(note);body.append(label);
    const btn=action(tr('Save declared wiring','保存接线记录'),()=>{
      const link={from:from.value,to:to.value,kind:kind.value,detail:note.value.trim()};
      if(!links.some(l=>Object.keys(link).every(k=>l[k]===link[k])))links.push(link);
      tree();dialog.close();
    });
    const update=()=>{btn.disabled=!note.value.trim()||from.value===to.value};
    from.onchange=to.onchange=note.oninput=update;update();body.append(btn);dialog.showModal();
  }
  function detail(p, preferred){
    const body=byId('part-detail');body.replaceChildren(node('small',catLabel(p.category)),node('h3',p.id));
    if(showConnections){
      for(const [buses,host,label] of [[p.client,false,tr('Map matching controllers','图示匹配的控制器')],[p.host,true,tr('Map matching peripherals','图示匹配的外设')]]){
        if(buses.length)body.append(action(label,()=>{dialog.close();showConnections(p,host)}));
      }
    }
    if(p.host.length)body.append(node('p',tr('Controller buses: ','提供的总线：')+p.host.join(', ').toUpperCase()));
    for(const bus of p.client){
      body.append(action(tr('Browse controllers for ','查找匹配控制器 · ')+bus.toUpperCase(),()=>{
        pendingClient=p;hostFilter=bus;query.value='';category.value='';page=0;dialog.close();render();
      }));
    }
    const guide=node('a',tr('Read device guide (Chinese)','查看器件指南'));guide.href='https://github.com/aliensco/human-harness/blob/main/catalog/'+p.category+'/'+p.slug+'/SKILL.md';body.append(guide);
    const label=node('label',tr('Connection in your assembly','在组合中的连接'));const parent=document.createElement('select');
    parent.add(new Option(tr('Board member · unspecified connection','主板成员 · 待确认连接'),''));
    for(const n of components)for(const bus of p.client.filter(b=>indexed.get(n.device).host.includes(b))){
      parent.add(new Option(n.key+' · '+n.device+' / '+bus.toUpperCase(),JSON.stringify([n.key,bus])));
    }
    if(preferred)parent.value=JSON.stringify(preferred);
    label.append(parent);body.append(label,action(tr('Add to assembly','加入组合'),()=>{
      const [up,bus]=parent.value?JSON.parse(parent.value):['',''];
      let i=1;while(components.some(n=>n.key==='U'+i))i++;
      components.push({key:'U'+i,device:p.id,parent:up,bus});tree();dialog.close();
      if(pendingClient && hostFilter && p.host.includes(hostFilter)){
        const target=pendingClient,via=hostFilter;pendingClient=null;hostFilter='';render();detail(target,['U'+i,via]);
      }
    }));
    dialog.showModal();
  }
  byId('part-filter').onclick=()=>{pendingClient=null;hostFilter='';page=0;render()};
  query.oninput=category.onchange=()=>{page=0;render()};
  byId('part-prev').onclick=()=>{page--;render()};byId('part-next').onclick=()=>{page++;render()};
  board.oninput=save;
  byId('part-export').onclick=()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(plan(),null,2)],{type:'application/json'}));
    a.download='assembly.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);
  };
  render();tree();
  const {mountConnections}=await import(new URL('connections.mjs',asset));
  showConnections=mountConnections(parts,detail,tr);
})().catch(console.error);
