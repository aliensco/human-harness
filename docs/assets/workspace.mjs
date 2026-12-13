import { plan, firmware, inspect, recognize } from './planner.mjs';
import { validate, stl, svg, holes } from './geometry.mjs';
import { materials, sections, mergePart, previewDiff, historyUnits, replayModule } from './project-changes.mjs';

const $ = id => document.getElementById(id);
const el = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });
const example = {
  wish: '做一台阳台温湿度站。3D 打印 80 × 55 × 24 mm 的外壳，CNC 切割 110 × 70 × 4 mm 的四孔安装面板。',
  stock: 'Raspberry Pi Pico、SHT31'
};
const initial = { wish: '', stock: '', parts: {}, checks: {}, serial: '' };
let state = initial;
try {
  const saved = JSON.parse(localStorage.getItem('hh-workspace-v1'));
  if (typeof saved?.wish === 'string' && typeof saved.stock === 'string' && saved.parts && saved.checks) state = saved;
} catch {}
if (!Array.isArray(state.history)) {
  state.history = state.lastEdit ? [{
    ...state.lastEdit, id: crypto.randomUUID(), summary: '从旧版本保留的修改'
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
  label.append(input, document.createTextNode(text));
  parent.append(label);
  return input;
}

function renderElectronics() {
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
  for (const [name, status] of entries) parts.append(el('li', name + (status === 'listed' ? ' · 库存已列' : ' · 待核对或补齐')));
  target.append(parts);
  const wiring = el('div');
  wiring.className = 'wire-list';
  electronics.chosen.forEach(device => {
    wiring.append(el('strong', device.name));
    device.pins.forEach((pin, i) => wiring.append(el('div', electronics.board.pins[i] + ' → ' + pin)));
  });
  target.append(wiring);
  checkbox(target, 'hardware', '已核对板型、器件、接线和 USB 数据线');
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

function draw(canvas, part) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#476d5a';
  for (let x = 12; x < W; x += 18) for (let y = 12; y < H; y += 18) ctx.fillRect(x, y, 1, 1);
  if (validate(part)) return;
  const scale = Math.min((W - 50)/part.length, (H - 38)/part.width);
  const w = part.length*scale, h = part.width*scale, x = (W-w)/2, y = (H-h)/2;
  ctx.fillStyle='#6aab85'; ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='#bce3c8'; ctx.strokeRect(x,y,w,h);
  ctx.fillStyle='#1c3229';
  if (part.shape === 'tray') {
    const wall = part.detail*scale;
    ctx.fillRect(x+wall,y+wall,w-2*wall,h-2*wall);
  } else if (part.shape === 'panel') {
    for (const [u,v] of holes(part)) {
      ctx.beginPath();ctx.arc(x+u*scale,y+v*scale,part.detail*scale/2,0,Math.PI*2);ctx.fill();
    }
  }
}

function renderPart(key) {
  const part = state.parts[key], target = card(key);
  target.replaceChildren();
  if (!part) {
    target.append(el('p', '当前愿望没有安排这项工艺。'));
    return;
  }
  const names = { tray:'开口外壳', solid:'实心板', outline:'矩形面板', panel:'四孔安装面板' };
  const canvas = Object.assign(el('canvas'), { className:'part', width:560, height:250 });
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label', names[part.shape] + '的俯视示意');
  const fields = el('div');
  fields.className = 'fields';
  const errors = el('p');
  errors.className = 'note';
  errors.setAttribute('role','status');
  const specs = [['length','长 · mm'],['width','宽 · mm'],['height',key==='cnc'?'板厚 · mm':'高 · mm']];
  if (part.shape === 'tray' || part.shape === 'panel') specs.push(['detail',part.shape==='tray'?'壁厚 · mm':'孔径 · mm']);
  let confirmed;
  function edited() {
    state.checks[key]=false;confirmed.checked=false;
    errors.textContent=validate(part);draw(canvas,part);showProjectHeader();updateHandoff();
  }
  for (const [spec,name] of specs) {
    const label=el('label',name);
    label.dataset.field=spec;
    const input=Object.assign(el('input'),{type:'number',step:'any',value:part[spec]??''});
    input.addEventListener('input',()=>{part[spec]=input.valueAsNumber;edited();});
    label.append(input);fields.append(label);
  }
  const select = el('select');
  select.replaceChildren(...materials[key].map(name => new Option(name)));
  select.value = part.material;
  select.addEventListener('change',()=>{part.material=select.value;edited();});
  const label=el('label','材料');label.dataset.field='material';label.append(select);fields.append(label);
  target.append(el('strong',names[part.shape]),canvas,fields,errors);
  confirmed=checkbox(target,key,key==='print'?'已核对尺寸、壁厚和打印材料':'已核对板厚、轮廓和刀具可达性');
  errors.textContent=validate(part);draw(canvas,part);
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
  const pending=pendingChecks();
  const hasTasks=Boolean(electronics?.ready || Object.keys(state.parts).length);
  $('ready').textContent=!hasTasks?'等待生成可用方案':pending.length?'还有 '+pending.length+' 项待确认':'项目已核对，可导出开工包';
  $('checklist').replaceChildren(...pending.map(item=>el('li',item)));
  $('export').disabled=!hasTasks || pending.length>0 || !window.harnessDesktop;
  $('export-result').textContent='';
  persist();
}

function showProjectHeader() {
  const summary = [electronics?.ready
    ? [electronics.board.name,...electronics.chosen.map(d=>d.name)].join(' + ') : '',
    ...Object.entries(state.parts).map(([key,p])=>sections[key]+' · '+[p.length,p.width,p.height].join(' × ')+' mm')];
  $('preview-brief').textContent=summary.filter(Boolean).join('  /  ') || state.wish || '从左侧开始，或载入一个示例。';
  $('preview-status').textContent=state.lastUpdated ? '最近更新 · '+state.lastUpdated : '';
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
    ? { goal: state.hardwareGoal ?? state.wish, stock: state.stock, serial: state.serial || '', confirmed: Boolean(state.checks.hardware) }
    : { part: state.parts[key] ?? null, confirmed: Boolean(state.checks[key]) });
}

function restoreModule(key, snapshot) {
  if (snapshot.confirmed) state.checks[key]=true;
  else delete state.checks[key];
  if (key==='hardware') {
    state.hardwareGoal=snapshot.goal;
    state.stock=snapshot.stock;
    state.serial=snapshot.serial;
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
  $('change-count').textContent=state.history.length+' 轮';
  $('change-list').replaceChildren();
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
          state.serial='';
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
    const edit={ id:crypto.randomUUID(), summary:summary.trim().slice(0,100), modules };
    state.history.push(edit);
    openEdit=edit.id;
    showProjectHeader();
    renderChanges();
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
  $('planning').textContent='已按愿望提取任务。核对器件、尺寸和材料，尤其是外壳与面板的实际装配间隙。';
});
$('example').addEventListener('click',()=>{
  $('wish').value=example.wish;$('stock').value=example.stock;$('brief').requestSubmit();
});
$('export').addEventListener('click',async()=>{
  if(pendingChecks().length)return;
  const files={};
  const instructions=['# Human Harness 开工包', '', state.wish, '', '单位：毫米。'];
  if(electronics?.ready){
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
    operatorChecks:state.checks});
  files['START.md']=instructions.join('\n')+'\n';
  $('export').disabled=true;
  try {
    const saved=await window.harnessDesktop.exportProject(files);
    $('export-result').textContent=saved?'已保存到 '+saved:'已取消导出';
  } catch { $('export-result').textContent='保存失败，请选择可写的目录重试。'; }
  finally { $('export').disabled=Boolean(pendingChecks().length); }
});
render();
