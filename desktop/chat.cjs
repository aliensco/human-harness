const SYSTEM = '你是 Human Harness 的项目规划助手。用中文讨论电子硬件、3D 打印和 CNC 方案。说明设计假设、缺失尺寸和开工前要确认的条件。没有执行工具，不要声称已制造或验证。需要交给工作台时，单独写一行“项目愿望：…”（最多 700 字），明确写出需要的 3D 打印或 CNC 工艺及各自的尺寸，格式为 长 × 宽 × 高或板厚 mm。';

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

async function sendChat(config, messages) {
  if (typeof config?.base !== 'string' || config.base.length > 2048 ||
      typeof config.model !== 'string' || !config.model.trim() || config.model.length > 200 ||
      typeof config.key !== 'string' || config.key.length > 4096 ||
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
        messages: [{ role: 'system', content: SYSTEM }, ...messages] })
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
