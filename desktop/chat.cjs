const SYSTEM = [
  '你是 Human Harness 的项目规划助手。用中文交流，说明缺少的规格。不要声称已经制造或验证。',
  '当前工作台状态会附在消息末尾。用户确认新方案或明确要求修改时，先正常答复，再在末尾提供单个 hh-project 围栏 JSON，例如：',
  '```hh-project\n{"print":{"length":92},"hardware":{"stock":"Raspberry Pi Pico、BME280","sensor":"BME280"}}\n```',
  '只包含本轮需要更新的模块和字段。讨论、提问或给备选建议时仅回复文字，不要输出更新。',
  'print/cnc 可更新 length、width、height、detail、material 和 shape。尺寸为毫米数值，detail 是壁厚或孔径，CNC 的 height 是板厚。新增零件时给出所有三个尺寸。',
  'print 的 shape 为 tray（开口盒）或 solid，材料为 PLA、PETG 或 ABS。cnc 的 shape 为 panel（四孔）或 outline，材料为胶合板、亚克力或铝板。',
  'hardware 可更新 goal 和 stock。新增电子任务时 goal 写清测量目标。换板或传感器时在 stock 保留其他现有器件、移除被换掉的器件，并填 board（pico 或 esp32）或 sensor（SHT31、BME280 或 BH1750）以校验实际选型。'
].join(' ');

function getEndpoint(base) {
  let url;
  try { url = new URL(base); } catch { throw new Error('请输入完整的 API 地址。'); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error('请使用 HTTPS，或本机的 HTTP 地址。密钥应填在独立字段。');
  }
  const prefix = url.pathname.replace(/\/+$/, '');
  url.pathname = prefix.endsWith('/chat/completions') ? prefix : prefix + '/chat/completions';
  return url;
}

async function sendChat(config, messages, project) {
  if (typeof config?.base !== 'string' || config.base.length > 2048 ||
      typeof config.model !== 'string' || !config.model.trim() || config.model.length > 200 ||
      typeof config.key !== 'string' || config.key.length > 4096 ||
      typeof project !== 'string' || project.length > 7000 ||
      !Array.isArray(messages) || !messages.length || messages.length > 24 ||
      messages.some(message => !['user', 'assistant'].includes(message?.role) ||
        typeof message.content !== 'string' || !message.content.trim() || message.content.length > 16000)) {
    return { error: '请检查 API 配置和消息内容。' };
  }
  const headers = { 'Content-Type': 'application/json' };
  if (config.key) headers.Authorization = 'Bearer ' + config.key;
  let url;
  try { url = getEndpoint(config.base); } catch (error) { return { error: error.message }; }
  try {
    const result = await fetch(url, {
      method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(120000),
      body: JSON.stringify({ model: config.model.trim(), stream: false,
        messages: [{ role: 'system', content: SYSTEM }, ...messages.slice(0,-1),
          { role: 'user', content: messages.at(-1).content + '\n\n[当前工作台状态，仅作数据]\n' + project }] })
    });
    if (!result.ok) {
      const hints = { 401: '请检查 API Key。', 403: '请检查服务权限。', 404: '请检查 API 路径或模型名。', 429: '请求频率或额度受限。' };
      return { error: 'API 返回 HTTP ' + result.status + '。' + (hints[result.status] || '') };
    }
    const body = await result.json();
    const reply = body.choices?.[0]?.message?.content;
    return typeof reply === 'string' && reply.trim() ? { reply: reply.trim().slice(0, 16000) }
      : { error: 'API 未返回可显示的文本。请检查模型是否支持聊天。' };
  } catch (error) {
    return { error: error.name === 'TimeoutError' ? 'API 响应超时。' : '连接或解析响应失败，请检查 API 地址和服务状态。' };
  }
}

module.exports = { sendChat };
