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
