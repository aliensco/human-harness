const $ = id => document.getElementById(id);
const preferences = 'hh-chat-endpoint-v1';

if (window.harnessDesktop?.chat) {
  $('chat').hidden = $('chat-nav').hidden = false;
  let connection = null;
  let turns = [];
  let busy = false;

  try {
    const saved = JSON.parse(localStorage.getItem(preferences));
    $('chat-base').value = saved?.base ?? '';
    $('chat-model').value = saved?.model ?? '';
  } catch {}
  $('api-settings').open = true;

  function refreshControls() {
    $('chat-send').disabled = !connection || busy;
    $('chat-clear').disabled = busy;
    $('chat-settings').querySelector('button').disabled = busy;
    $('chat-message').readOnly = busy;
  }

  function addBubble(role, content) {
    const bubble = document.createElement('article');
    bubble.className = 'chat-turn ' + role;
    const author = document.createElement('small');
    author.textContent = role === 'user' ? '你' : '助手';
    const text = document.createElement('p');
    text.textContent = content;
    bubble.append(author, text);
    if (role === 'assistant') {
      const apply = document.createElement('button');
      apply.type = 'button';
      apply.textContent = '填入项目愿望 ↗';
      apply.onclick = () => {
        const proposal = content.match(/^\s*(?:[*#-]+\s*)?项目愿望[：:]\s*([^\r\n]+)/m)?.[1] ?? content;
        $('wish').value = proposal.slice(0, $('wish').maxLength);
        $('wish').focus();
        $('planning').textContent = '已填入 Chat 建议。确认后点击「生成项目方案」。';
      };
      bubble.append(apply);
    }
    $('chat-log').append(bubble);
    $('chat-log').scrollTop = $('chat-log').scrollHeight;
    return bubble;
  }

  $('chat-settings').addEventListener('submit', event => {
    event.preventDefault();
    if (busy) return;
    const config = {
      base: $('chat-base').value.trim(),
      model: $('chat-model').value.trim(),
      key: $('chat-key').value.trim()
    };
    if (!config.base || !config.model) return;
    if (connection && (connection.base !== config.base || connection.model !== config.model)) {
      turns = [];
      $('chat-log').replaceChildren();
    }
    connection = config;
    try { localStorage.setItem(preferences, JSON.stringify({ base: config.base, model: config.model })); } catch {}
    $('chat-key').value = '';
    $('chat-provider').textContent = config.model;
    $('chat-status').textContent = '设置已应用，发送消息即可连接。';
    $('api-settings').open = false;
    refreshControls();
    $('chat-message').focus();
  });

  $('chat-clear').addEventListener('click', () => {
    if (busy) return;
    turns = [];
    $('chat-log').replaceChildren();
    $('chat-message').value = '';
    $('chat-status').textContent = '';
    $('chat-message').focus();
  });

  $('chat-compose').addEventListener('submit', async event => {
    event.preventDefault();
    const content = $('chat-message').value.trim();
    if (!content || !connection || busy) return;
    const user = { role: 'user', content };
    const bubble = addBubble(user.role, user.content);
    busy = true;
    refreshControls();
    $('chat-status').textContent = '正在等待模型回复…';
    try {
      const response = await window.harnessDesktop.chat(connection, [...turns.slice(-22), user]);
      if (response.error) throw new Error(response.error);
      const assistant = { role: 'assistant', content: response.reply };
      turns = [...turns.slice(-22), user, assistant];
      addBubble(assistant.role, assistant.content);
      $('chat-message').value = '';
      $('chat-status').textContent = '';
    } catch (error) {
      bubble.remove();
      $('chat-status').textContent = error.message;
    } finally {
      busy = false;
      refreshControls();
      $('chat-message').focus();
    }
  });
}
