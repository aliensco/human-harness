const $ = id => document.getElementById(id);
const preferences = 'hh-chat-endpoint-v1';

if (window.harnessDesktop?.chat) {
  $('chat').hidden = false;
  const scroller = $('chat-log').parentElement;
  function transfer(proposal) {
    $('wish').value = proposal.slice(0, $('wish').maxLength);
    $('brief').requestSubmit();
    $('project').scrollTop = 0;
    if (matchMedia('(max-width: 760px)').matches) $('project').scrollIntoView({ block: 'start' });
  }
  function clearBubbles() {
    $('chat-log').replaceChildren();
    $('chat-empty').hidden = false;
  }
  $('chat-example').onclick = () => $('example').click();
  let connection = null;
  let turns = [];
  let busy = false;

  try {
    const saved = JSON.parse(localStorage.getItem(preferences));
    $('chat-base').value = saved?.base ?? '';
    $('chat-model').value = saved?.model ?? '';
  } catch {}

  function refreshControls() {
    $('chat-send').disabled = busy;
    $('chat-send').textContent = connection ? '发送 ↑' : '本地生成方案 →';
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
      apply.textContent = '更新项目预览 ↗';
      apply.onclick = () => {
        const proposal = content.match(/^\s*(?:[*#-]+\s*)?项目愿望[：:]\s*([^\r\n]+)/m)?.[1] ?? content;
        transfer(proposal);
      };
      bubble.append(apply);
    }
    $('chat-empty').hidden = true;
    $('chat-log').append(bubble);
    scroller.scrollTop = scroller.scrollHeight;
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
      clearBubbles();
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
    clearBubbles();
    $('chat-message').value = '';
    $('chat-status').textContent = '';
    $('chat-message').focus();
  });

  $('chat-compose').addEventListener('submit', async event => {
    event.preventDefault();
    const content = $('chat-message').value.trim();
    if (!content || busy) return;
    if (!connection) {
      if (content.length > $('wish').maxLength) {
        $('chat-status').textContent = '本地项目愿望最多 700 字。';
        return;
      }
      addBubble('user', content);
      transfer(content);
      $('chat-message').value = '';
      $('chat-status').textContent = '右侧已更新为本地方案。';
      return;
    }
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
      $('chat-empty').hidden = Boolean($('chat-log').children.length);
      $('chat-status').textContent = error.message;
    } finally {
      busy = false;
      refreshControls();
      $('chat-message').focus();
    }
  });
}
