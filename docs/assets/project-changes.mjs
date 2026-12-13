import { validate } from './geometry.mjs';

export const materials = { print: ['PLA', 'PETG', 'ABS'], cnc: ['胶合板', '亚克力', '铝板'] };
export const sections = { hardware: '电子硬件', print: '3D 打印', cnc: 'CNC' };
const fields = ['length', 'width', 'height', 'detail', 'material', 'shape'];
const shapes = { print: ['tray', 'solid'], cnc: ['panel', 'outline'] };
const object = value => value && typeof value === 'object' && !Array.isArray(value);

export function splitProjectReply(reply) {
  let patch;
  const spans = [...reply.matchAll(/^```hh-project[ \t]*\r?\n([\s\S]*?)^```[ \t]*(?=\r?$)/gm)];
  const text = reply.replace(/^```hh-project[ \t]*\r?\n[\s\S]*?(?:^```[ \t]*(?=\r?$)|(?![\s\S]))/gm, '').trim();
  if (!spans.length && !/^```hh-project/m.test(reply)) return { text };
  try {
    if (spans.length !== 1) throw new Error();
    patch = JSON.parse(spans[0][1]);
    if (!object(patch) || Object.keys(patch).some(key => !Object.hasOwn(sections, key))) throw new Error();
  } catch {
    return { text, error: '模型返回的项目更新格式无效，已保留原项目。' };
  }
  return { text, patch };
}

export function mergePart(key, previous, update, base) {
  if (!object(update) || !Object.keys(update).length || Object.keys(update).some(field => !fields.includes(field))) {
    throw new Error('规格格式不受支持');
  }
  if (Object.keys(update).some(field => !Object.is(previous?.[field], base?.[field]))) {
    throw new Error('等待回复期间已有手动修改');
  }
  if (fields.slice(0, 4).some(field => field in update && !Number.isFinite(update[field]))) {
    throw new Error('尺寸必须是毫米数值');
  }
  const part = { detail: key === 'print' ? 2.4 : 4, material: materials[key][0],
    shape: shapes[key][0], ...previous, ...update, process: key };
  if (!shapes[key].includes(part.shape) || !materials[key].includes(part.material)) {
    throw new Error('形状或材料不受支持');
  }
  const problem = validate(part);
  if (problem) throw new Error(problem);
  return part;
}

export function localProjectPatch(message, context) {
  const changes = {};
  const targets = Object.keys(materials).filter(key => key === 'print'
    ? /3\s*D\s*(?:打印|print)|外壳|盒子/i.test(message) : /CNC|面板/i.test(message));
  if (!targets.length && /长|宽|高|孔径|壁厚|板厚/.test(message)) {
    const existing = Object.keys(context.parts);
    if (existing.length === 1) targets.push(existing[0]);
  }
  if (targets.length === 1 && context.parts[targets[0]]) {
    const dims = message.match(/(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)(?:\s*[×xX*]\s*(\d+(?:\.\d+)?))?/);
    const updates = {};
    if (dims) {
      updates.length = Number(dims[1]); updates.width = Number(dims[2]);
      if (dims[3]) updates.height = Number(dims[3]);
    }
    for (const [key, label] of [['length','长度|长'], ['width','宽度|宽'], ['height','高度|板厚|高'], ['detail','孔径|壁厚']]) {
      const match = message.match(new RegExp('(?:'+label+')\\s*(?:改成|改为|设为|到|为|[：:])?\\s*(\\d+(?:\\.\\d+)?)'));
      if (match) updates[key] = Number(match[1]);
    }
    const material = materials[targets[0]].find(name => message.toUpperCase().includes(name));
    if (material) updates.material = material;
    if (Object.keys(updates).length) changes[targets[0]] = updates;
  }
  const device = message.match(/(?:换成|换用|改用|改成)\s*(SHT31|BME280|BH1750|ESP32(?:-DevKitC V4)?|(?:Raspberry Pi )?Pico)\b/i);
  if (context.hardware && device) {
    const target = device[1].toUpperCase();
    const board = /PICO|ESP32/.test(target);
    const names = board ? /Raspberry Pi Pico\s*\(RP2040\)|Raspberry Pi Pico|ESP32(?:[ -]*DevKitC V4)?|\bPico\b|RP2040/gi
      : /\b(?:SHT31|BME280|BH1750)\b/gi;
    const oldValue = message.match(board ? /(?:Raspberry Pi )?Pico|ESP32(?:[ -]*DevKitC V4)?|RP2040/i
      : /SHT31|BME280|BH1750/i)?.[0];
    const previous = oldValue && !device[0].includes(oldValue) ? new RegExp('\\b'+oldValue+'\\b','ig') : names;
    if (!board && previous === names && context.hardware.sensors.length!==1) return changes;
    const replacement = board ? (target.includes('PICO') ? 'Raspberry Pi Pico' : 'ESP32-DevKitC V4') : target;
    changes.hardware = {
      stock: [context.hardware.stock.replace(previous, '').replace(/[、,，]+\s*$/,''), replacement].filter(Boolean).join('、'),
      ...(board ? { board: target.includes('PICO') ? 'pico' : 'esp32' } : { sensor: target })
    };
  }
  return changes;
}
const partFields = {
  length: '长度', width: '宽度', height: '高度', detail: '壁厚', material: '材料', shape: '形状'
};
const shapeNames = { tray:'开口外壳', solid:'实心板', panel:'四孔安装面板', outline:'矩形面板' };
const absent = '—';

function row(key, label, before, after) {
  return before === after ? [] : [{ key, label, before: before ?? absent, after: after ?? absent }];
}

function signal(plan, index) {
  if (!plan?.ready) return undefined;
  return plan.chosen.map(d => plan.board.pins[index]+' → '+d.name+' '+d.pins[index]).join('；');
}

export function previewDiff(key, before, after) {
  if (key === 'hardware') {
    const devices = value => value?.ready ? value.chosen.map(d=>d.name).join('、') : undefined;
    return [
      ...row('board','主板',before?.ready?before.board.name:undefined,after?.ready?after.board.name:undefined),
      ...row('devices','传感器',devices(before),devices(after)),
      ...['供电','地线','SDA','SCL'].flatMap((label,index)=>row(label,label,signal(before,index),signal(after,index))),
      ...row('metrics','测量项',before?.ready?before.wanted.map(k=>metricNames[k] ?? k).join('、'):undefined,
        after?.ready?after.wanted.map(k=>metricNames[k] ?? k).join('、'):undefined),
      ...row('inventory','待核对的器件',needs(before),needs(after))
    ];
  }
  const labels = { ...partFields, ...(key==='cnc'?{height:'板厚',detail:'孔径'}:{}) };
  function value(part, field) {
    if (!part || (field==='detail' && !['tray','panel'].includes(part.shape))) return undefined;
    if (field==='shape') return shapeNames[part.shape];
    return typeof part[field]==='number' && Number.isFinite(part[field]) ? part[field]+' mm' : part[field] ?? undefined;
  }
  return Object.entries(labels).flatMap(([field,label])=>row(field,label,value(before,field),value(after,field)));
}

const metricNames = {temp:'温度',humidity:'湿度',pressure:'气压',light:'照度'};
function needs(plan) {
  if (!plan?.ready) return undefined;
  return [plan.boardStatus==='listed'?'':plan.board.name,
    ...plan.chosen.filter(device=>device.status!=='listed').map(device=>device.name)].filter(Boolean).join('、') || '无';
}

// A board, its wiring, and its serial evidence move together. Shape changes
// and part creation also move as a unit; dimensions on an existing shape can replay independently.
export function historyUnits(change) {
  if (change.key === 'hardware' || !change.before.part || !change.after.part ||
      change.before.part.shape !== change.after.part.shape) return ['*'];
  return fields.filter(field => !Object.is(change.before.part[field],change.after.part[field]));
}

export function replayModule(change, current, laterChanges, direction) {
  const undo = direction === 'undo';
  const from = undo ? change.after : change.before;
  const to = undo ? change.before : change.after;
  const undone = new Set(change.undone || []);
  const selected = historyUnits(change).filter(field => undone.has(field) !== undo);
  if (!selected.length) return { undone: [...undone], skipped: 0 };
  const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  if (current.confirmed && !from.confirmed) return { undone: [...undone], skipped: selected.length };
  const blocked = field => laterChanges.some(later => later.key === change.key &&
    historyUnits(later).some(unit => !(later.undone || []).includes(unit) &&
      (field==='*' || unit==='*' || unit===field)));
  const applicable = selected.filter(field => !blocked(field) && (field==='*' ? equal(current,from)
    : current.part && Object.is(current.part[field],from.part[field])));
  if (!applicable.length) return { undone: [...undone], skipped: selected.length };

  let next;
  if (applicable[0]==='*') {
    next = to;
  } else {
    const part = { ...current.part };
    for (const field of applicable) part[field]=to.part[field];
    if (validate(part)) return { undone: [...undone], skipped: selected.length };
    next = { part, confirmed: equal(part,to.part) && to.confirmed };
  }
  for (const field of applicable) {
    if (undo) undone.add(field);
    else undone.delete(field);
  }
  return { next, undone: [...undone], skipped: selected.length-applicable.length };
}
