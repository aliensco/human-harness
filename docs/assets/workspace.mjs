import {wireOrder,orderPage,lengths} from './purchase.mjs';
import {partSheet,circuitSheet} from './sheets.mjs';
import {initLanguage,t,locale} from './i18n.mjs';
const languageReady=initLanguage();
import { plan, firmware, inspect, recognize } from './planner.mjs';
import { validate, stl, svg, holes } from './geometry.mjs';
import { materials, sections, mergePart, previewDiff, historyUnits, replayModule } from './project-changes.mjs';

const $ = id => document.getElementById(id);
const el = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: t(text) });
const example = {
  wish: '做一台阳台温湿度站。3D 打印 80 × 55 × 24 mm 的外壳，CNC 切割 110 × 70 × 4 mm 的四孔安装面板。',
  stock: 'Raspberry Pi Pico、SHT31'
};
const newId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
const initial = { wish: '', stock: '', parts: {}, checks: {}, serial: '' };
let state = initial;
try {
  const saved = JSON.parse(localStorage.getItem('hh-workspace-v1'));
  if (typeof saved?.wish === 'string' && typeof saved.stock === 'string' && saved.parts && saved.checks) state = saved;
} catch {}
if (!Array.isArray(state.history)) {
  state.history = state.lastEdit ? [{
    ...state.lastEdit, id: newId(), summary: '从旧版本保留的修改'
  }] : [];
}
delete state.lastEdit;
const catalog = await fetch(new URL('devices.json', import.meta.url)).then(response => {
  if (!response.ok) throw new Error('器件目录读取失败');
  return response.json();
}).catch(error => {
  $('planning').textContent = error.message;
  return [];
});
await languageReady;
let electronics;
const card = key => $(key).querySelector('.card-body');
const json = value => JSON.stringify(value, null, 2) + '\n';

function makePart(clause, process) {
  const print = process === 'print';
  const dims = clause.match(/(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)(?:\s*[×xX*]\s*(\d+(?:\.\d+)?))?/);
  const shape = print ? (/盒|壳|tray|case|enclosure/i.test(clause) ? 'tray' : 'solid')
    : (/四孔|4\s*孔|four.hole/i.test(clause) ? 'panel' : 'outline');
  const detail = clause.match(/(?:壁厚|孔径)\s*(\d+(?:\.\d+)?)/);
  return { process, shape, length: Number(dims?.[1] ?? (print ? 80 : 110)),
    width: Number(dims?.[2] ?? (print ? 55 : 70)), height: Number(dims?.[3] ?? (shape==='tray' ? 24 : 4)),
    detail: Number(detail?.[1] ?? (print ? 2.4 : 4)),
    material: materials[process].find(name => clause.toUpperCase().includes(name)) ?? materials[process][0] };
}

function createProject(wish, stock) {
  const text = wish.split(/(?=3\s*D\s*打印|CNC|3\s*D\s*print)/i);
  const parts = {};
  for (const segment of text) {
    const match = segment.match(/^(3\s*D\s*(?:打印|print)|CNC)/i);
    if (!match) continue;
    const process = /^cnc/i.test(match[0]) ? 'cnc' : 'print';
    if (!parts[process]) parts[process] = makePart(segment, process);
  }
  return { wish, stock, parts, checks: {}, serial: '' };
}

function persist() {
  try { localStorage.setItem('hh-workspace-v1', JSON.stringify(state)); } catch {}
}

function checkbox(parent, key, text) {
  const label = el('label');
  label.className = 'check';
  const input = Object.assign(el('input'), { type: 'checkbox', checked: Boolean(state.checks[key]) });
  input.addEventListener('change', () => { state.checks[key] = input.checked; updateHandoff(); });
  label.append(input, document.createTextNode(t(text)));
  parent.append(label);
  return input;
}

let designer, running, wireError='';
function wireInput(){
  return {board:electronics.board.key,modules:electronics.chosen.map(d=>d.name),
    pins:electronics.board.pins,parts:state.parts,
    fixed:Object.fromEntries(Object.entries(state.cable||{}).filter(([,v])=>v))};
}
function currentDesign(){
  return electronics?.ready && state.wireDesign?.signature===JSON.stringify(wireInput())?state.wireDesign:null;
}
function purchase(){
  return electronics?.ready?wireOrder(cableValues(),electronics.chosen.length,state.retail):null;
}
function showPurchase(){
  const panel=$('wire-order'),p=purchase();
  const key=JSON.stringify([locale(),p?.spec,p?.mm,p?.unit,p?.count,p?.colors]);
  if(panel.dataset.current===key)return;
  panel.dataset.current=key;
  panel.hidden=!p;
  panel.replaceChildren();
  if(!p)return;
  const cn=locale().startsWith('zh');
  const controls=el('div');
  controls.className='fields';
  function choose(label,key,entries){
    const wrap=el('label',label),select=el('select');
    for(const [v,name] of entries)select.add(new Option(name,v,false,v===p[key]));
    select.onchange=()=>{
      state.retail={unit:p.unit,colors:p.colors,[key]:Number(select.value)};
      showPurchase();persist();
    };
    wrap.append(select);controls.append(wrap);
  }
  choose(cn?'店铺每件长度':'Length per pack','unit',lengths.filter(u=>u>=p.mm).map(u=>[u,u/1000+' m']));
  choose(cn?'颜色组合':'Colors','colors',[[1,cn?'单色':'Single'],[4,cn?'红 / 黑 / 黄 / 蓝':'Red / Black / Yellow / Blue']]);
  const links=el('div');links.className='buy-links';
  function link(title,url){
    const a=el('a',title+' ↗');a.href=url;a.rel='noreferrer';
    if(!window.harnessDesktop)a.target='_blank';
    return a;
  }
  for(const item of p.links)links.append(link(item.name+(cn?'搜同款':' Search'),item.url));
  function copy(label,value){
    const b=el('button',label);b.type='button';
    b.onclick=async()=>{
      try{await navigator.clipboard.writeText(value);b.textContent=cn?'已复制':'Copied';}
      catch{const field=el('textarea');field.value=value;field.readOnly=true;b.after(field);field.select();}
    };
    return b;
  }
  const actions=el('div');actions.className='buy-links';
  actions.append(copy(cn?'复制搜索词':'Copy keywords',p.keyword),copy(cn?'复制给商家的话':'Copy for seller',p.message));
  panel.append(el('strong',cn?'线材采购':'Wire shopping'),el('div',p.spec+' · '+p.cut),
    controls,el('b',cn?p.order:p.each+' × '+p.unit/1000+' m × '+p.colors+' color(s)'),
    el('small',(cn?'净用量 ':'Net ')+p.net+' mm · '+(cn?'购买 ':'Buy ')+p.total/1000+' m · '+(cn?'余料 ':'Left ')+p.left+' mm'),links);
  if(p.candidate)panel.append(link(cn?'京东候选 · 26 AWG 硅胶线':'JD candidate · 26 AWG',p.candidate),
    el('small',cn?'选 26 AWG，向店家核对多股镀锡铜及每件长度。':'Check strand type, tin plating and pack length.'));
  panel.append(actions);
}


function cableValues(){
  // Only the bundled demo has a reference wire design for offline use.
  if(!designer&&!state.cable&&!state.wireDesign&&state.wish===example.wish&&state.stock===example.stock&&
     JSON.stringify(state.parts)===JSON.stringify(demoCache?.parts??createProject(example.wish,example.stock).parts))
    return {material:'镀锡多股铜',gauge:'26 AWG',length:80};

  return currentDesign()?.values||state.cable||{};
}
export function useDesigner(fn){
  running=null;
  designer=fn;
  wireError='';
  renderElectronics();
}
export async function fillWire(force=false){
  if(!electronics?.ready||!designer||(!force&&currentDesign()))return;
  const project=structuredClone(wireInput());
  if(Object.keys(project.fixed).length===3){wireError='';return;}
  const signature=JSON.stringify(project);
  if(running?.signature===signature && running.owner===state)return running.promise;
  const owner=state, task={signature,owner};
  running=task;
  wireError='';
  renderElectronics();
  task.promise=(async()=>{
    try{
      const design=await designer(project);
      if(task!==running||owner!==state||!electronics?.ready||signature!==JSON.stringify(wireInput()))return;
      state.wireDesign={...design,signature};
      persist();
    }catch(e){
      if(task===running)wireError=e.message;
    }finally{
      if(task===running){
        running=null;
        renderElectronics();
      }
    }
  })();
  return task.promise;
}


function sheetButton(key){
  const button=el('button',key==='hardware'?'查看电气接线图 ↗':'查看尺寸与材料图 ↗');
  button.className='open-sheet';
  button.onclick=async()=>{
    if(key==='hardware'){
      const original=state, signature=JSON.stringify(wireInput());
      await fillWire();
      if(state!==original||!electronics?.ready||$('sheet-dialog').open||signature!==JSON.stringify(wireInput()))return;
      if(designer&&wireError&&!currentDesign())return;
    }
    const paper=$('sheet-paper');
    const xml=key==='hardware'?circuitSheet(electronics,cableValues()):partSheet(state.parts[key]);
    const svg=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
    paper.replaceChildren(document.importNode(svg,true));
    paper.classList.remove('zoom');
    $('sheet-title').textContent=svg.querySelector('title').textContent;
    $('sheet-zoom').textContent=t('放大');
    $('sheet-dialog').showModal();
    paper.scrollTo(0,0);
  };
  return button;
}
$('sheet-zoom').onclick=()=>{
  $('sheet-zoom').textContent=t($('sheet-paper').classList.toggle('zoom')?'适应窗口':'放大');
};
function renderElectronics() {
  showPurchase();
  const target = card('hardware');
  target.replaceChildren();
  if (!electronics) {
    target.append(el('p', '本方案没有可识别的电子硬件任务。可在愿望中指定环境温度、湿度、气压或照度。'));
    return;
  }
  if (!electronics.ready) {
    target.append(el('p', '当前规划器缺少这项任务所需的引脚或驱动配置。'));
    return;
  }
  const entries = [[electronics.board.name, electronics.boardStatus],
    ...electronics.chosen.map(device => [device.name, device.status])];
  const parts = el('ul');
  for (const [name, status] of entries) parts.append(el('li', name+' · '+t(status==='listed'?'库存已列':'待核对或补齐')));
  target.append(parts);
  const wiring = el('div');
  wiring.className = 'wire-list';
  electronics.chosen.forEach(device => {
    wiring.append(wireDiagram(device));
  });
  target.append(wiring);
  const spec=el('details');
  const design=currentDesign(),values=cableValues();
  const status=el('p',running?'正在查阅器件资料并设计线束…':wireError||[values.material,values.gauge,values.length&&values.length+' mm / 根'].filter(Boolean).join('  ·  '));
  status.className='note';
  status.setAttribute('role','status');
  const solve=el('button',designer?'联网设计线束':'连接模型设计线束');
  solve.disabled=Boolean(running);
  solve.onclick=()=>designer?fillWire(true):document.querySelector('[data-dialog="api-settings"]').click();
  target.append(status);
  const shopping=el('button',locale().startsWith('zh')?'查看线材采购单 ↗':'Shop for wire ↗');
  shopping.hidden=!purchase();
  shopping.dataset.purchase='';
  shopping.onclick=()=>selectView('handoff');
  target.append(shopping);
  if(window.harnessDesktop)target.append(solve);
  const why=el('details');
  if(design){
    why.append(el('summary',design.model+' · '+(design.sources.length?'参考 '+design.sources.length+' 份在线资料':'基于项目参数')),el('p',design.reason));
    for(const url of design.sources)why.append(el('p',url));
    why.style.overflowWrap='anywhere';
    target.append(why);
  }
  spec.append(el('summary','指定线束规格'));
  const fields=el('div');
  fields.className='fields';
  for(const [key,title,hint] of [['material','导线材质','如 镀锡铜'],['gauge','线规','如 26 AWG'],['length','单根线长 · mm','如 80']]){
    const label=el('label',title);
    const input=Object.assign(el('input'),{placeholder:values[key]||hint,maxLength:12,value:state.cable?.[key]||''});
    input.oninput=()=>{
      const value=input.value.trim();
      const valid=key!=='length'||!value||(/^\d+(?:\.\d+)?$/.test(value)&&Number(value)>0);
      input.setCustomValidity(valid?'':'请填写正数');
      if(!designer&&!state.cable)state.cable={...values};
      (state.cable??={})[key]=valid?value:'';
      if(!valid)input.reportValidity();
      shopping.hidden=!purchase();
      status.textContent='已更新指定参数';
      why.hidden=true;
      confirmed.checked=state.checks.hardware=false;
      updateHandoff();
    };
    label.append(input);fields.append(label);
  }
  spec.append(fields);target.append(spec,sheetButton('hardware'));
  const confirmed=checkbox(target, 'hardware', '已核对板型、器件、接线和 USB 数据线');
  const details = el('details');
  details.append(el('summary', '串口验收（开工后）'));
  const area = Object.assign(el('textarea'), { rows: 3, maxLength: 16000, value: state.serial || '',
    placeholder: '粘贴运行固件后取得的串口记录' });
  area.setAttribute('aria-label', '串口记录');
  const result = el('p');
  result.setAttribute('role', 'status');
  const verify = () => {
    const parsed = inspect(electronics, area.value);
    result.textContent = parsed.values ? '通过帧格式检查 · ' + JSON.stringify(parsed.values)
      : area.value.trim() ? '尚未取得完整有效帧' : '等待串口记录';
  };
  area.addEventListener('input', () => { state.serial = area.value; verify(); persist(); });
  details.append(area, result);
  target.append(details);
  verify();
}

const icons = {
  split:'M3 4h18v16H3zM9 4v16', new:'M11 4H4v16h16v-7M10 14l1-4 9-9 3 3-9 9z',
  folder:'M2 6V4h7l3 3h9v12H2z', pack:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5',
  cube:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
  panel:'M2 5h20v14H2zM6 9h1m10 0h1M6 15h1m10 0h1',
  link:'M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
  history:'M3 11a9 9 0 1 1 2 7M3 4v7h6M12 7v6l4 2',
  edit:'M4 16L17 3l4 4-13 13H4zM14 6l4 4',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5'
};
for (const item of document.querySelectorAll('[data-icon]')) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[item.dataset.icon]);
  svg.append(path);
  item.prepend(svg);
  if (item.ariaLabel) item.title=item.ariaLabel;
}
for (const b of document.querySelectorAll('[data-dialog]')) b.onclick=()=>$(b.dataset.dialog).showModal();
for (const b of document.querySelectorAll('[data-close]')) b.onclick=()=>b.closest('dialog').close();
for (const b of document.querySelectorAll('.toggle')) b.onclick=()=>document.body.classList.toggle('compact');
for (const b of document.querySelectorAll('[data-prompt]')) b.onclick=()=>{
  $('chat-message').value=locale()==='zh-CN'?b.dataset.prompt:
    b.dataset.prompt.startsWith('3D')?t('打印一个传感器外壳')+' · 80 × 55 × 24 mm':
    b.dataset.prompt.startsWith('CNC')?t('切割一块四孔安装板')+' · 110 × 70 × 4 mm':t('设计床头灯');
  $('chat-message').focus();
};
$('load-demo').onclick=()=>$(window.harnessDesktop?'chat-example':'example').click();
const narrow=matchMedia('(max-width:1080px)');
function closeRail() {
  if(narrow.matches) document.body.classList.add('compact');
}
closeRail();
narrow.addEventListener('change',closeRail);
$('rail').onclick=e=>{ if(e.target.closest('button,a')) closeRail(); };
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeRail(); });
$('shade').onclick=closeRail;

let lastPreview='overview';
function showPage(page) {
  document.body.dataset.page=page;
  for(const b of document.querySelectorAll('[data-page]')) {
    if (b.tagName==='BUTTON') b.setAttribute('aria-pressed',b.dataset.page===page);
  }
  closeRail();
}
for(const b of document.querySelectorAll('.phone-nav button')) b.onclick=()=>{
  if(b.dataset.page==='chat') showPage('chat');
  else selectView(b.dataset.page==='preview'?lastPreview:'handoff');
};
$('chat-clear').addEventListener('click',()=>showPage('chat'));
function selectView(key,initializing=false) {
  if(Object.hasOwn(sections,key)||key==='overview'||key==='lamp') lastPreview=key;
  if(!initializing)showPage(key==='handoff'?'handoff':'preview');

  $('lamp').hidden=key!=='lamp';
  document.querySelector('#project footer').hidden=key==='lamp';
  const empty=!electronics && !Object.keys(state.parts).length;
  const welcome=empty && Object.hasOwn(sections,key);
  $('welcome').hidden=!welcome;
  if(welcome) {
    const demo=key==='hardware' && electronicsFor(example.wish,example.stock);
    $('sample').hidden=Boolean(demo?.ready);
    $('sample-wire').replaceChildren();
    if(demo?.ready) $('sample-wire').append(wireDiagram(demo.chosen[0],demo.board));
    const process=key==='cnc'?'cnc':'print';
    draw($('sample'),makePart(example.wish.split('CNC')[process==='print'?0:1],process));
  }
  for (const name of [...Object.keys(sections),'overview','history','handoff']) $(name).hidden=welcome || name!==key;
  for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed',b.dataset.tab===key);
  refreshViewer();
  $('view').scrollTop=0;
}
for (const b of document.querySelectorAll('[data-tab]')) b.onclick=()=>selectView(b.dataset.tab);
function wireDiagram(device,board=electronics.board) {
  const diagram=el('div');
  diagram.className='diagram';
  const left=el('div'),right=el('div');
  left.append(el('b',board.name.split(' (')[0]));
  right.append(el('b',device.name));
  diagram.append(left,right);
  device.pins.forEach((pin,i)=>{
    const row=el('div');
    row.append(el('code',board.pins[i]),el('i'),el('code',pin));
    diagram.append(row);
  });
  return diagram;
}

function draw(canvas, part) {
  const ctx=canvas.getContext('2d'), W=canvas.width,H=canvas.height;
  ctx.clearRect(0,0,W,H);
  if (validate(part)) return;
  const {length:l,width:w,height:h,detail:t,shape}=part;
  const scale=Math.min((W-180)/(.86*l+.62*w),(H-126)/(.38*l+.52*w+h));
  const point=(x,y,z)=>[W/2+scale*(.86*(x-l/2)-.62*(y-w/2)),H/2-12+scale*(.38*(x-l/2)+.52*(y-w/2)-z+h/2)];
  const corners=(z,d=0)=>[[d,d],[l-d,d],[l-d,w-d],[d,w-d]].map(([x,y])=>point(x,y,z));
  const top=corners(h),base=corners(0);
  const blue=part.process==='print';
  function polygon(vertices,color) {
    ctx.beginPath();
    vertices.forEach(([x,y])=>ctx.lineTo(x,y));
    ctx.closePath();
    ctx.fillStyle=color;
    ctx.fill();
    ctx.lineWidth=1.6;
    ctx.strokeStyle=blue?'#add7ff':'#ffe1aa';
    ctx.stroke();
  }
  const face=(a,b,i)=>[a[i],a[(i+1)%4],b[(i+1)%4],b[i]];
  polygon(face(top,base,2),blue?'#487abc':'#c48b52');
  polygon(face(top,base,1),blue?'#284d84':'#916139');
  polygon(top,blue?'#91c6ff':'#edbb82');
  if (shape==='tray') {
    const rim=corners(h,t),floor=corners(t,t);
    ctx.save();
    polygon(rim,'#548bd0');
    ctx.clip();
    polygon(face(rim,floor,0),'#355e97');
    polygon(face(rim,floor,3),'#244675');
    polygon(floor,'#548bd0');
    ctx.restore();
  }
  if (shape==='panel') for (const [x,y] of holes(part)) {
    ctx.beginPath();
    ctx.ellipse(...point(x,y,h),scale*t*.54,scale*t*.33,0,0,2*Math.PI);
    ctx.fillStyle='#272123';
    ctx.fill();
    ctx.stroke();
  }
  function dimension(a,b,value){
    const [dx,dy]=[b[0]-a[0],b[1]-a[1]];
    const distance=Math.hypot(dx,dy);
    if(distance<90)return;
    ctx.save();
    ctx.translate(...a);
    ctx.rotate(Math.atan2(dy,dx));
    ctx.strokeStyle='#828995';
    ctx.beginPath();
    ctx.moveTo(0,12);ctx.lineTo(0,38);ctx.moveTo(distance,12);ctx.lineTo(distance,38);
    ctx.moveTo(0,28);ctx.lineTo(distance,28);ctx.stroke();
    ctx.translate(distance/2,28);
    if(dx<0)ctx.rotate(Math.PI);
    ctx.font='23px Consolas';
    ctx.textAlign='center';
    const label=value+' mm';
    const width=ctx.measureText(label).width+14;
    ctx.fillStyle='#1e2024';ctx.fillRect(-width/2,-15,width,30);
    ctx.fillStyle='#dae0ea';ctx.fillText(label,0,8);
    ctx.restore();
  }
  dimension(base[3],base[2],l);
  dimension(base[2],base[1],w);
}
function renderPart(key) {
  if($(key).contains($('viewer'))) {
    $('viewer').hidden=true;
    document.body.append($('viewer'));
  }
  const part = state.parts[key], target = card(key);
  target.replaceChildren();
  if (!part) {
    target.append(el('p', '当前愿望没有安排这项工艺。'));
    return;
  }
  const names = { tray:'开口外壳', solid:'实心板', outline:'矩形面板', panel:'四孔安装面板' };
  const canvas = Object.assign(el('canvas'), { className:'part', width:1080, height:620 });
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label', names[part.shape] + '的轴测示意');
  const sheet=sheetButton(key);
  const fields = el('div');
  fields.className = 'fields';
  const errors = el('p');
  errors.className = 'note';
  errors.setAttribute('role','status');
  const specs = [['length','长 · mm'],['width','宽 · mm'],['height',key==='cnc'?'板厚 · mm':'高 · mm']];
  if (part.shape === 'tray' || part.shape === 'panel') specs.push(['detail',part.shape==='tray'?'壁厚 · mm':'孔径 · mm']);
  let confirmed;
  function edited() {
    state.lastUpdated='';
    fields.querySelectorAll('.recent-field').forEach(field=>field.classList.remove('recent-field'));
    state.checks[key]=false;confirmed.checked=false;
    if(state.wireDesign||state.wish===example.wish)renderElectronics();
    sheet.disabled=Boolean(validate(part));errors.textContent=validate(part);draw(canvas,part);showProjectHeader();updateHandoff();
  }
  for (const [spec,name] of specs) {
    const label=el('label',name);
    label.dataset.field=spec;
    const input=Object.assign(el('input'),{type:'number',step:'any',value:part[spec]??''});
    input.addEventListener('input',()=>{part[spec]=input.valueAsNumber;edited();});
    label.append(input);fields.append(label);
  }
  const select = el('select');
  select.replaceChildren(...materials[key].map(name => new Option(t(name),name)));
  select.value = part.material;
  select.addEventListener('change',()=>{part.material=select.value;edited();});
  const label=el('label','材料');label.dataset.field='material';label.append(select);fields.append(label);
  target.append(el('strong',names[part.shape]),canvas,sheet,fields,errors);
  confirmed=checkbox(target,key,key==='print'?'已核对尺寸、壁厚和打印材料':'已核对板厚、轮廓和刀具可达性');
  sheet.disabled=Boolean(validate(part));errors.textContent=validate(part);draw(canvas,part);
}

function pendingChecks() {
  const result=[];
  if (electronics && !electronics.ready) result.push('电子硬件暂缺可用驱动或引脚方案');
  if (electronics?.ready && !state.checks.hardware) result.push('核对电子器件和接线');
  for(const [key,label] of [['print','3D 打印'],['cnc','CNC']]) {
    if (state.parts[key] && (validate(state.parts[key]) || !state.checks[key])) result.push('核对 '+label+' 规格');
  }
  return result;
}

function updateHandoff() {
  showPurchase();
  const buy=card('hardware').querySelector('[data-purchase]');if(buy)buy.hidden=!purchase();
  refreshViewer();
  const pending=pendingChecks();
  const hasTasks=Boolean(electronics?.ready || Object.keys(state.parts).length);
  $('ready').textContent=!hasTasks?t('等待生成可用方案'):pending.length?(locale()==='zh-CN'?'还有 '+pending.length+' 项待确认':t('开工交接')+' · '+pending.length):t('项目已核对，可导出开工包');
  $('checklist').replaceChildren(...pending.map(item=>{
    const li=el('li'), link=el('button',item+' →');
    link.onclick=()=>selectView(item.includes('CNC')?'cnc':item.includes('3D')?'print':'hardware');
    li.append(link);
    return li;
  }));
  $('export').disabled=!hasTasks || pending.length>0 || !window.harnessDesktop;
  $('export-result').textContent='';
  persist();
}

function showProjectHeader() {
  const summary = [electronics?.ready
    ? [electronics.board.name,...electronics.chosen.map(d=>d.name)].join(' + ') : '',
    ...Object.entries(state.parts).map(([key,p])=>sections[key]+' · '+[p.length,p.width,p.height].join(' × ')+' mm')];
  $('preview-brief').dataset.active=state.wish || summary.filter(Boolean).join(' ');
  $('preview-brief').textContent=summary.filter(Boolean).join('  /  ') || state.wish || '从左侧开始，或载入一个示例。';
  const changes=state.history.at(-1)?.modules.flatMap(m=>m.rows.map(r=>r.label+' '+r.before+' → '+r.after)) || [];
  $('preview-status').textContent=state.lastUpdated ? [state.lastUpdated,...changes.slice(0,2),
    changes.length>2?'另有 '+(changes.length-2)+' 项':''].filter(Boolean).join(' · ') : '';
}

function electronicsFor(goal, stock) {
  const requested=recognize(goal).length || /电子|传感器|sensor|固件|Pico|ESP32/i.test(goal);
  return requested ? plan(goal,stock,catalog) : null;
}

function hardwareSignature(result) {
  if (!result) return '';
  return JSON.stringify([result.ready, result.wanted, result.assembly,
    result.boardStatus, result.chosen.map(device=>[device.id,device.status,device.use])]);
}

export function projectContext() {
  return structuredClone({
    wish: state.wish, parts: state.parts,
    hardware: electronics ? { goal: electronics.goal, stock: state.stock,
      board: electronics.board.key, sensors: electronics.chosen.map(d=>d.name) } : null
  });
}

function snapshotModule(key) {
  return structuredClone(key==='hardware'
    ? { goal: state.hardwareGoal ?? state.wish, stock: state.stock, serial: state.serial || '', cable:state.cable, confirmed: Boolean(state.checks.hardware) }
    : { part: state.parts[key] ?? null, confirmed: Boolean(state.checks[key]) });
}

function restoreModule(key, snapshot) {
  if (snapshot.confirmed) state.checks[key]=true;
  else delete state.checks[key];
  if (key==='hardware') {
    state.hardwareGoal=snapshot.goal;
    state.stock=snapshot.stock;
    state.serial=snapshot.serial;state.cable=snapshot.cable;
    $('stock').value=state.stock;
    electronics=electronicsFor(snapshot.goal,snapshot.stock);
    renderElectronics();
  } else {
    if (snapshot.part) state.parts[key]=snapshot.part;
    else delete state.parts[key];
    renderPart(key);
  }
}

let openEdit = state.history.at(-1)?.id;

function diffTable(key, rows) {
  const group=el('div');
  const heading=el('a',sections[key]);
  heading.href='#'+key;
  heading.onclick=e=>{ e.preventDefault(); selectView(key); };
  group.append(heading);
  if (!rows.length) return group;
  const table=el('table');
  const head=el('thead');
  const headRow=el('tr');
  for (const text of ['项目','修改前','修改后']) {
    const th=el('th',text);
    th.scope='col';
    headRow.append(th);
  }
  head.append(headRow);
  const body=el('tbody');
  for (const diff of rows) {
    const line=el('tr');
    const rowTitle=el('th',diff.label);
    rowTitle.scope='row';
    line.append(rowTitle,el('td',diff.before),el('td',diff.after));
    body.append(line);
  }
  table.append(head,body);
  group.append(table);
  return group;
}

function renderChanges() {
  $('project-changes').hidden=!state.history.length;
  $('change-count').textContent=state.history.length+(locale()==='zh-CN'?' 轮':'');
  $('change-list').replaceChildren();
  $('rounds').replaceChildren();
  if(!state.history.length) $('rounds').append(el('p','暂无修改'));

  for (const key of Object.keys(sections)) {
    $(key).classList.remove('recent-change');
    for (const field of $(key).querySelectorAll('.recent-field')) field.classList.remove('recent-field');
  }
  for (const [index,edit] of [...state.history.entries()].reverse()) {
    const details=el('details');
    details.className='change-round';
    details.open=edit.id===openEdit;
    const applied=edit.modules.reduce((count,c)=>count+historyUnits(c).length-(c.undone?.length||0),0);
    const total=edit.modules.reduce((count,c)=>count+historyUnits(c).length,0);
    const status=applied===0?'已撤销':applied===total?'已应用':'部分撤销';
    const title=el('summary');
    title.append(el('strong','第 '+(index+1)+' 轮 · '+status),el('span',edit.summary));
    const shortcut=el('button');
    shortcut.title=edit.summary;
    shortcut.append(el('small',String(index+1).padStart(2,'0')),el('span',edit.summary));
    shortcut.onclick=()=>{
      selectView('history');
      details.open=true;
      details.scrollIntoView({block:'nearest'});
      title.focus({preventScroll:true});
    };
    $('rounds').append(shortcut);
    details.append(title);
    const actions=el('div');
    actions.className='change-actions';
    for (const [direction,label,disabled] of [['undo','撤销这轮',!applied],['redo','重做这轮',applied===total]]) {
      const button=Object.assign(el('button',label),{type:'button',disabled});
      button.onclick=()=>replayEdit(index,direction);
      actions.append(button);
    }
    details.append(actions,...edit.modules.map(({key,rows})=>diffTable(key,rows)));
    $('change-list').append(details);
    for (const change of edit.modules) {
      if (edit.id!==openEdit) continue;
      const active=historyUnits(change).filter(field=>!(change.undone||[]).includes(field));
      if (!active.length) continue;
      $(change.key).classList.add('recent-change');
      for (const row of change.rows) {
        if (active.includes('*') || active.includes(row.key)) {
          $(change.key).querySelector('[data-field="'+row.key+'"]')?.classList.add('recent-field');
        }
      }
    }
  }
}

function replayEdit(index,direction) {
  const edit=state.history[index];
  const later=state.history.slice(index+1).flatMap(entry=>entry.modules);
  const changed=[], skipped=[];
  for (const change of edit.modules) {
    const result=replayModule(change,snapshotModule(change.key),later,direction);
    if (result.next) {
      restoreModule(change.key,result.next);
      change.undone=result.undone;
      changed.push(sections[change.key]);
    }
    if (result.skipped) skipped.push(sections[change.key]);
  }
  openEdit=edit.id;
  state.lastUpdated='';
  showProjectHeader();
  const action=direction==='undo'?'已撤销':'已重做';
  $('preview-status').textContent=[changed.length?action+' · '+changed.join('、'):'',
    skipped.length?'部分项目有后续修改、确认或规格冲突，已保留 · '+skipped.join('、'):''].filter(Boolean).join('。');
  renderChanges();
  updateHandoff();
}

export function startLocalProject(wish) {
  const base=projectContext();
  const candidate=createProject(wish,state.stock);
  const patch=Object.fromEntries(Object.entries(candidate.parts).filter(([key])=>!base.parts[key])
    .map(([key,{process,...part}])=>[key,part]));
  if (!base.hardware && electronicsFor(wish,state.stock)?.ready) patch.hardware={goal:wish};
  return applyProjectPatch(patch,base,wish);
}

export function applyProjectPatch(patch, base, summary) {
  const changed=[], rejected=[], modules=[];
  for (const [key,update] of Object.entries(patch)) {
    try {
      const before=snapshotModule(key);
      if (key==='hardware') {
        const current=projectContext().hardware;
        if (JSON.stringify(current)!==JSON.stringify(base.hardware)) throw new Error('等待回复期间已有手动修改');
        if (!update || typeof update!=='object' || Array.isArray(update) ||
            !Object.keys(update).length || Object.keys(update).some(field=>!['goal','stock','board','sensor'].includes(field)) ||
            Object.values(update).some(value=>typeof value!=='string' || value.length>700)) throw new Error('器件更新格式无效');
        const goal=update.goal?.trim() || (state.hardwareGoal ?? state.wish);
        const stock=update.stock ?? state.stock;
        const next=electronicsFor(goal,stock);
        if (!next?.ready || (update.board && next.board.key!==update.board) ||
            (update.sensor && !next.chosen.some(d=>d.name===update.sensor))) {
          throw new Error('当前器件配置无法生成匹配的接线和固件');
        }
        const changedHardware=hardwareSignature(electronics)!==hardwareSignature(next);
        const rows=previewDiff(key,electronics,next);
        if (changedHardware) {
          delete state.checks.hardware;
          state.serial='';state.cable=undefined;
        }
        state.hardwareGoal=goal;
        state.stock=stock;
        $('stock').value=stock;
        electronics=next;
        if (changedHardware) {
          renderElectronics();
          changed.push(sections.hardware);
          modules.push({key,before,after:snapshotModule(key),rows});
        }
      } else if (key==='print' || key==='cnc') {
        const previous=state.parts[key];
        const updated=mergePart(key,previous,update,base.parts[key]);
        if (previous && Object.keys(updated).every(field=>Object.is(updated[field],previous[field]))) continue;
        state.parts[key]=updated;
        delete state.checks[key];
        renderPart(key);
        changed.push(sections[key]);
        modules.push({key,before,after:snapshotModule(key),rows:previewDiff(key,previous,updated)});
      }
    } catch (error) {
      rejected.push(sections[key]+' · '+error.message);
    }
  }
  if (changed.length) {
    if (!state.wish) {
      state.wish=summary.slice(0,700);
      $('wish').value=state.wish;
    }
    state.lastUpdated=changed.join('、');
    const edit={ id:newId(), summary:summary.trim().slice(0,100), modules };
    state.history.push(edit);
    openEdit=edit.id;
    showProjectHeader();
    renderChanges();
    selectView(!$('overview').hidden || modules.length>1 ? 'overview' : modules[0].key);
  }
  if (changed.length) updateHandoff();
  else persist();
  return { changed, rejected };
}

function render() {
  $('wish').value=state.wish;
  $('stock').value=state.stock;
  electronics=electronicsFor(state.hardwareGoal ?? state.wish,state.stock);
  showProjectHeader();
  renderElectronics();renderPart('print');renderPart('cnc');renderChanges();updateHandoff();
}

$('brief').addEventListener('submit', event => {
  event.preventDefault();
  const wish=$('wish').value.trim();
  if(!wish)return;
  const stock=$('stock').value.trim();
  if (wish!==state.wish || stock!==state.stock) state={...createProject(wish,stock),history:state.history};
  render();
  if($('project-edit').open)fillWire();
  $('project-edit').close();
  selectView('overview');

});
$('example').addEventListener('click',()=>{
  if ($('project-edit').open && state.wish && !confirm(t('载入示例会替换当前项目和核对状态，继续吗？'))) return;
  $('wish').value=example.wish;$('stock').value=example.stock;$('brief').requestSubmit();
});
$('export').addEventListener('click',async()=>{
  if(pendingChecks().length)return;
  if(electronics?.ready && designer){
    const owner=state;
    $('export').disabled=true;
    $('export-result').textContent='生成线束规格…';
    await fillWire();
    $('export').disabled=false;
    if(owner!==state||pendingChecks().length){updateHandoff();return;}
    if(!['material','gauge','length'].every(k=>cableValues()[k])){
      $('export-result').textContent=wireError||'项目已更改，请重新导出';
      return;
    }
  }
  const files={};
  const instructions=['# Human Harness 开工包', '', state.wish, '', '单位：毫米。'];
  instructions.push('', '## 工程图 · 仅供核对','标注图与加工文件分开。请按图纸标注复核，勿将尺寸线或文字导入 CAM。');
  for(const key of ['cnc','print']){
    const p=state.parts[key];
    if(!p)continue;
    const file=key+'-drawing.svg';
    files[file]=partSheet(p);
    instructions.push('- ['+sections[key]+' 工程图]('+file+') · '+p.material+' · '+[p.length,p.width,p.height].join(' × ')+' mm');
  }
  if(electronics?.ready){
    const order=purchase();
    if(order){
      files['wire-order.html']=orderPage(order);
      instructions.push('- [线材采购单](wire-order.html) · '+order.spec+' · '+order.order+' · '+order.cut);
    }
    files['wiring.svg']=circuitSheet(electronics,cableValues());
    instructions.push('- [电气接线图](wiring.svg)');
    const design=currentDesign();
    if(design)instructions.push('', '## 线束设计',design.model,design.reason,...design.sources);
    files['firmware/firmware.ino']=firmware(electronics);
    files['assembly.json']=json(electronics.assembly);
    files['harness-project.json']=json({goal:electronics.goal,inventory:electronics.inventory});
    instructions.push('', '## 电子硬件', '', '主板：'+electronics.board.name,
      '开发板核心：'+electronics.board.core,
      '驱动库：'+electronics.chosen.map(d=>d.library).join('、'), '',
      ...electronics.chosen.flatMap(d => ['- '+d.name+' · '+d.url, ...d.pins.map((pin, i) => '  - '+electronics.board.pins[i]+' → '+pin)]),
      '', '用 Arduino IDE 打开 firmware/firmware.ino，选择对应主板，上传后以 115200 波特读取串口。也可把 harness-project.json 交给项目现有 Python Runner。');
    if (state.serial?.trim()) files['operator-serial.txt']=state.serial;
  }
  if(state.parts.print){files['print.stl']=stl(state.parts.print);instructions.push('','## 3D 打印','','用切片软件导入 print.stl，按耗材与设备要求确认材料、方向和切片参数。');}
  if(state.parts.cnc){files['cnc.svg']=svg(state.parts.cnc);instructions.push('','## CNC','','用 CAM 导入 cnc.svg，确认单位、板厚、装夹、刀具补偿和加工路径。');}
  files['manufacturing.json']=json({schema:'human-harness/workspace/v1',wish:state.wish,inventory:state.stock,units:'mm',
    parts:Object.fromEntries(Object.entries(state.parts).map(([key,part])=>[key,{...part,...(part.shape==='panel'?{hole_centers:holes(part)}:{})}])),
    cable:electronics?.ready?cableValues():undefined,wireDesign:currentDesign(),wireOrder:purchase(),operatorChecks:state.checks});
  files['START.md']=instructions.join('\n')+'\n';
  $('export').disabled=true;
  try {
    const saved=await window.harnessDesktop.exportProject(files);
    $('export-result').textContent=saved?(window.harnessDesktop.mobile?saved:'已保存到 '+saved):'已取消导出';
  } catch { $('export-result').textContent='保存失败，请选择可写的目录重试。'; }
  finally { $('export').disabled=Boolean(pendingChecks().length); }
});
let createViewer,viewerLoading,demoCache;
let engine, unavailable=false, separated=false, previousScene='';
const viewer=$('viewer');
$('demo-all').onclick=()=>$('load-demo').click();
$('explode').onclick=()=>{
  separated=!separated;
  $('explode').setAttribute('aria-pressed',String(separated));
  $('explode').textContent=t(separated?'合起装配':'展开分层');
  engine.explode(separated);
};
function projection(flat,reset=false){
  $('projection').textContent=t(flat?'切至透视':'切至正交');
  $('projection').setAttribute('aria-pressed',String(flat));
  if(reset)engine.view(flat);
  else engine.project(flat);
}
$('projection').onclick=()=>projection($('projection').getAttribute('aria-pressed')!=='true');
$('home-view').onclick=()=>projection(false,true);
$('top-view').onclick=()=>projection(true,true);
function maximize(active){
  viewer.classList.toggle('expanded',active);
  $('expand-view').textContent=t(active?'收起':'放大');
}
$('expand-view').onclick=()=>maximize(!viewer.classList.contains('expanded'));
document.addEventListener('keydown',event=>{if(event.key==='Escape')maximize(false);});

function refreshViewer(){
  const all=!$('overview').hidden;
  const key=all?'overview':!$('print').hidden?'print':!$('cnc').hidden?'cnc':null;
  const demo=all && !electronics && !Object.keys(state.parts).length;
  if(demo&&!demoCache)demoCache={parts:createProject(example.wish,example.stock).parts,hw:electronicsFor(example.wish,example.stock)};
  const parts=demo?demoCache.parts:state.parts;
  const hw=demo?demoCache.hw:electronics;
  const data={},warnings=[];
  for(const name of ['cnc','print']){
    const part=parts[name];
    if(!part || (!all && key!==name))continue;
    const error=validate(part);
    if(error)warnings.push(sections[name]+' · '+error);
    else data[name]=part;
  }
  if(all && hw?.ready) data.hardware=hw;
  if(all){
    $('assembly-state').textContent=t(demo?'示例 · 未载入':'装配示意');
    $('demo-all').hidden=!demo;
    $('assembly-list').replaceChildren();
    function row(name,description){
      const button=el('button');
      button.append(el('b',sections[name]),el('span',description),el('span','›'));
      button.onclick=()=>selectView(name);
      $('assembly-list').append(button);
    }
    if(hw)row('hardware',hw.ready?[hw.board.name,...hw.chosen.map(d=>d.name)].join(' + '):'等待匹配');
    for(const name of ['print','cnc']){
      const p=parts[name];
      if(p)row(name,validate(p)?'请检查尺寸':[p.length,p.width,p.height].join(' × ')+' mm · '+t(p.material));
    }
    if(data.print && data.cnc && (data.print.length>data.cnc.length||data.print.width>data.cnc.width))
      warnings.push('当前方向下，打印件超出面板边界。');

    $('placement').textContent=warnings.join(' ');
  }
  const count=Object.keys(data).length;
  const canvas=!all && key?card(key).querySelector('canvas.part'):null;
  if(canvas)canvas.hidden=false;
  if(!key||!count||(!all&&!canvas)){
    maximize(false);
    viewer.hidden=true;
    return;
  }
  if(!engine&&!unavailable&&!createViewer){
    viewer.hidden=true;
    if($('project').getClientRects().length && !viewerLoading){
      viewerLoading=import('./viewer.mjs').then(module=>{createViewer=module.createViewer;})
        .catch(()=>{unavailable=true;}).then(refreshViewer);
    }
    return;
  }
  const signature=JSON.stringify([key,data.print,data.cnc,data.hardware?.board.key,data.hardware?.chosen.map(d=>d.name)]);
  if(all){if(viewer.parentNode!==$('assembly'))$('assembly').append(viewer);}
  else if(canvas.nextElementSibling!==viewer)canvas.after(viewer);
  viewer.hidden=false;
  if(!engine&&!unavailable){
    try {
      engine=createViewer($('stage'));
    } catch {
      unavailable=true;
    }
  }
  if(unavailable){
    viewer.hidden=!all;
    $('stage').replaceChildren();
    for(const p of [data.print,data.cnc].filter(Boolean)){
      const flat=Object.assign(el('canvas'),{className:'part',width:1080,height:620});
      draw(flat,p);
      $('stage').append(flat);
    }
    if(data.hardware)for(const d of hw.chosen)$('stage').append(wireDiagram(d,hw.board));
    $('stage').className='fallback';
    viewer.querySelector('.view-tools').hidden=true;
    $('view-hint').textContent='WebGL 2 不可用，已切换到二维图。';
    return;
  }
  if(canvas)canvas.hidden=true;
  $('explode').hidden=!all||count<2;
  if(signature!==previousScene){
    engine.update(data,all && count>1 && separated);
    previousScene=signature;
  }
  $('view-hint').textContent=all?t('拖动旋转 · 滚轮或双指缩放'):
    [data[key].length,data[key].width,data[key].height].join(' × ')+' mm · '+t('拖动旋转 · 滚轮或双指缩放');
}


function localizeView(){
  $('expand-view').textContent=t(viewer.classList.contains('expanded')?'收起':'放大');
  $('history').dataset.empty=t('暂无修改');
  $('explode').textContent=t(separated?'合起装配':'展开分层');
  $('projection').textContent=t($('projection').getAttribute('aria-pressed')==='true'?'切至透视':'切至正交');
}
document.addEventListener('hh-language',()=>{
  localizeView();
  const result=$('export-result').textContent;
  renderElectronics();renderPart('print');renderPart('cnc');renderChanges();showProjectHeader();updateHandoff();
  $('export-result').textContent=result;
});
localizeView();
if(window.harnessDesktop) showPage('chat');
render();
selectView('overview',true);
new ResizeObserver(()=>{if(!engine&&!viewerLoading&&$('project').getClientRects().length)refreshViewer();}).observe($('project'));

// Community briefs are drafts. The user chooses whether to send them to a model.
if (!window.harnessDesktop && location.hash.startsWith('#idea=')) {
  const brief = new URLSearchParams(location.hash.slice(1)).get('idea');
  if (brief?.trim()) {
    const wish = $('wish');
    wish.value = brief.slice(0, wish.maxLength);
    wish.rows = 7;
    $('project-edit').showModal();
    wish.focus();
  }
}
