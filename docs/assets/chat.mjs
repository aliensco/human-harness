import {t,locale} from './i18n.mjs';
import {lampChat} from './lamp.mjs';
import { useDesigner, fillWire, projectContext, applyProjectPatch, startLocalProject } from './workspace.mjs?v=5';
import { localProjectPatch, splitProjectReply } from './project-changes.mjs';

const $ = id => document.getElementById(id);
import { presets, preferences, designWire, planRound } from './team.mjs';
const preferencesKey='hh-chat-models-v2';

import {setupImport} from './import-panel.mjs?v=5';
let activeProfile;
setupImport(()=>activeProfile);
if (window.harnessDesktop?.chat) {
  $('chat').hidden = false;
  const scroller = $('chat-log').parentElement;
  function syncMessage(result, unchanged='项目预览保持当前方案。') {
    const { changed, rejected } = result;
    if(locale()!=='zh-CN'&&changed.length)return [t('整体预览')+' · '+changed.map(t).join(', '),...rejected].join(' ');
    return [changed.length ? '已更新 · '+changed.join('、') : unchanged, ...rejected].join('。');
  }
  function clearBubbles() {
    $('chat-log').replaceChildren();
    $('chat-empty').hidden = false;
  }
  $('chat-example').onclick = () => {
    if ($('preview-brief').dataset.active && !confirm(t('载入示例会替换当前项目和核对状态，继续吗？'))) return;
    $('example').click();
    fillWire();
    addBubble('user', locale()==='zh-CN'?$('wish').value:t('阳台温湿度站'));
    addBubble('assistant', '已载入示例。可以查看 Pico 和 SHT31 的接线，或切换到外壳和安装板。');
  };
  $('new-chat').onclick = () => $('chat-clear').click();
  $('chat-message').onkeydown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!busy&&!$('chat-send').disabled) $('chat-compose').requestSubmit();
    }
  };
  let connection = null;
  let turns = [];
  let busy = false;

  let config={profiles:[],assignments:{},mode:'local'};
  try {
    const saved=JSON.parse(localStorage.getItem(preferencesKey));
    const old=JSON.parse(localStorage.getItem('hh-chat-endpoint-v1'));
    if(saved?.profiles?.length) config=preferences(saved);
    else if(old?.model) config.profiles.push({id:'old',provider:'custom',model:old.model,base:old.base});
  } catch {}
  let draft;
  const selects={lead:$('lead'),hardware:$('hardware-agent'),structure:$('structure')};
  const fresh=()=>({id:crypto.getRandomValues(new Uint32Array(2)).join('-'),provider:'openai',base:presets.openai[1],model:'',key:''});
  const label=p=>presets[p.provider][0]+' · '+(p.model || '填写模型名');
  function refreshRoles() {
    const team=$('mode').value==='team';
    $('services').hidden=$('mode').value==='local';
    $('team-note').hidden=!team;
    for(const [role,select] of Object.entries(selects)){
      select.parentElement.hidden=role!=='lead' && !team;
      select.replaceChildren(...draft.profiles.map((p,i)=>new Option((i+1)+' · '+(p.model || '填写模型名'),p.id)));
      if(!draft.profiles.some(p=>p.id===draft.assignments[role])) draft.assignments[role]=draft.profiles[0].id;
      select.value=draft.assignments[role];
      select.onchange=()=>{draft.assignments[role]=select.value;};
    }
  }
  function drawProfiles(openId){
    $('profiles').replaceChildren();
    for(const [index,p] of draft.profiles.entries()){
      const item=document.createElement('details');
      item.open=p.id===openId;
      const title=document.createElement('summary');
      const update=()=>{title.textContent=(index+1)+' · '+label(p);refreshRoles();};
      item.append(title);
      const field=(name,control)=>{
        const wrap=document.createElement('label');
        wrap.append(t(name),control);
        item.append(wrap);
        return control;
      };
      const provider=field('服务商',document.createElement('select'));
      for(const [id,[name]] of Object.entries(presets)) if(!nativeProvider(id)||window.harnessDesktop.discover)provider.add(new Option(name,id));
      provider.value=p.provider;
      const base=field('API 地址',document.createElement('input'));
      base.value=p.base;
      base.placeholder='https://api.example.com/v1';
      const model=field('模型 ID',document.createElement('input'));
      model.value=p.model;
      model.placeholder=t('填写服务商提供的模型名');
      model.maxLength=200;
      const key=field('API Key',document.createElement('input'));
      key.type='password';
      key.autocomplete='off';
      key.maxLength=4096;
      key.placeholder=p.key?'已设置 · 不输入则保留':'仅免鉴权服务可留空';
      key.oninput=()=>{p.key=key.value.trim();};
      const resetKey=()=>{p.key='';key.value='';key.placeholder='地址已更改，请重新填写';};
      model.oninput=()=>{p.model=model.value.trim();update();};
      base.oninput=()=>{p.base=base.value.trim();resetKey();};
      function syncProvider(){
        const native=nativeProvider(p.provider);
        for(const input of [key,model,base])input.parentElement.hidden=native;
        if(native){p.model=p.provider==='codex'?'Codex':'Claude Code';p.base=presets[p.provider][1];p.key='';}
      }
      syncProvider();
      provider.onchange=()=>{
        p.provider=provider.value;
        base.value=p.base=presets[p.provider][1];
        model.value=p.model='';
        resetKey();
        syncProvider();
        update();
      };
      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent=t('移除连接');
      remove.onclick=()=>{
        draft.profiles.splice(index,1);
        if(!draft.profiles.length) draft.profiles.push(fresh());
        drawProfiles(draft.profiles[0].id);
      };
      item.append(remove);
      $('profiles').append(item);
      update();
    }
  }
  for(const button of document.querySelectorAll('[data-dialog="api-settings"]')) button.onclick=()=>{
    draft=structuredClone(config);
    if(!draft.profiles.length) draft.profiles.push(fresh());
    $('mode').value=draft.mode==='local'?'single':draft.mode;
    $('config-error').textContent='';
    drawProfiles(draft.profiles[0].id);
    $('api-settings').showModal();
    if(window.harnessDesktop.discover)discover();
  };
  $('api-settings').onclose=()=>{$('profiles').replaceChildren();draft=null;};
  const nativeProvider=id=>['codex','claudeCode'].includes(id);
  const isZh=()=>locale().startsWith('zh');
  let discoveryId=0;
  async function discover(){
    const token=++discoveryId;
    const current=draft;
    const list=$('harness-list'),refresh=$('rescan');
    refresh.disabled=true;
    list.textContent=isZh()?'正在检测本机连接…':'Checking local connections…';
    try{
      const services=await window.harnessDesktop.discover();
      if(token!==discoveryId||draft!==current)return;
      list.replaceChildren();
      const states=isZh()?{ready:'可用',login:'请先在客户端登录',missing:'未安装',offline:'本地服务未启动',empty:'未加载模型',key:'请手动配置密钥'}:
        {ready:'Available',login:'Sign in first',missing:'Not installed',offline:'Server offline',empty:'No models',key:'API key required'};
      for(const service of services){
        const row=document.createElement('div'),label=document.createElement('strong');
        label.textContent=service.name;row.append(label);
        const models=document.createElement('select');
        if(service.models?.length){
          models.setAttribute('aria-label',service.name);
          models.replaceChildren(...service.models.map(m=>new Option(m,m)));
          row.append(models);
        }else{
          const status=document.createElement('small');status.textContent=states[service.status];row.append(status);
        }
        if(service.status==='ready'){
          const pick=document.createElement('button');
          pick.type='button';pick.id='use-'+service.id;
          pick.textContent=isZh()?'使用':'Use';
          pick.onclick=()=>{
            const native=nativeProvider(service.id);
            const base=native?presets[service.id][1]:service.base;
            const model=native?service.name:models.value;
            draft=structuredClone(config);
            let profile=draft.profiles.find(p=>p.base===base&&p.model===model&&!p.key);
            if(!profile){
              profile={...fresh(),provider:native?service.id:'custom',base,model};
              draft.profiles.push(profile);
            }
            draft.assignments.lead=profile.id;
            $('mode').value='single';
            $('chat-settings').requestSubmit();
          };
          row.append(pick);
        }
        list.append(row);
      }
    }catch{if(token===discoveryId)list.textContent=isZh()?'检测失败，请重试':'Detection failed. Retry.';}
    finally{if(token===discoveryId)refresh.disabled=false;}
  }
  if(window.harnessDesktop.discover){
    $('quick-connect').hidden=false;
    $('rescan').onclick=discover;
  }

  $('mode').onchange=refreshRoles;
  $('add-profile').onclick=()=>{
    const p=fresh();
    draft.profiles.push(p);
    drawProfiles(p.id);
    $('profiles').lastChild.scrollIntoView({block:'nearest'});
  };
  $('chat-settings').onsubmit=event=>{
    event.preventDefault();
    if(busy)return;
    draft.mode=$('mode').value;
    if(draft.mode==='local') draft.profiles=draft.profiles.filter(p=>p.model && p.base);
    for(const [index,p] of draft.profiles.entries()){
      if(nativeProvider(p.provider) && window.harnessDesktop.connectCodex){p.key='';continue;}
      let url;
      try { url=new URL(p.base); } catch {}
      const local=!window.harnessDesktop.mobile && url?.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
      if(!p.model || (!local && url?.protocol!=='https:') || url.username || url.password || url.search || url.hash || p.base.length>2048){
        $('config-error').textContent='连接 '+(index+1)+' 请填写模型和有效的 HTTPS 地址，不要把密钥放入地址。';
        return;
      }
      p.key=p.key||'';
      if(draft.mode!=='local' && p.provider!=='custom' && !p.key &&
        (draft.mode==='team'?Object.values(draft.assignments):[draft.assignments.lead]).includes(p.id)){
        $('config-error').textContent='请为连接 '+(index+1)+' 填写 API Key。';
        return;
      }
    }
    if(JSON.stringify(config)!==JSON.stringify(draft)){turns=[];clearBubbles();}
    config=draft;
    try{localStorage.setItem(preferencesKey,JSON.stringify(preferences(config)));}catch{}
    connection=config.mode==='local'?null:config;
    activeProfile=connection?.profiles.find(p=>p.id===connection.assignments.lead);
    useDesigner(connection?project=>designWire(config,window.harnessDesktop,project):null);
    if(connection)fillWire();
    $('chat-provider').textContent=!connection?t('本地规划'):config.mode==='team'?'多 Agent · 3 个角色':
      config.profiles.find(p=>p.id===config.assignments.lead).model;
    $('chat-status').textContent=t(connection?'设置已应用，发送消息即可连接。':'已切换到本地规划。');
    $('api-settings').close();
    $('chat-message').focus();
    refreshControls();
  };

  document.addEventListener('hh-language',()=>{
    if(!connection)$('chat-provider').textContent=t('本地规划');
    refreshControls();
  });
  const activity=$('chat-activity'),stage=$('active-stage'),clock=$('active-time');
  let timer;
  function showStage(label){
    stage.textContent=label;
    stage.title=label;
  }
  function track(){
    if(!busy){
      clearInterval(timer);timer=undefined;
      activity.hidden=true;
    }else if(!timer){
      const started=performance.now();
      const tick=()=>{
        const seconds=Math.floor((performance.now()-started)/1000);
        clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      };
      tick();
      timer=setInterval(tick,1000);
      showStage(t('正在生成设计…')+' · '+$('chat-provider').textContent);
      activity.hidden=false;
    }
  }
  function refreshControls() {
    $('chat-send').disabled = busy;
    $('attach-room').disabled=busy;
    $('room-photos').inert=busy;
    $('chat-send').setAttribute('aria-busy',String(busy));
    track();
    $('chat-send').title = t(connection ? '发送' : '本地生成方案');
    for (const id of ['chat-clear','new-chat','chat-example','load-demo']) $(id).disabled = busy;
    for (const b of document.querySelectorAll('[data-dialog="api-settings"],[data-prompt]')) b.disabled=busy;
    $('chat-message').readOnly = busy;
  }

  function addBubble(role, content) {
    const bubble = document.createElement('article');
    bubble.className = 'chat-turn ' + role;
    const author = document.createElement('small');
    author.textContent = t(role === 'user' ? '你' : '助手');
    const text = document.createElement('p');
    text.textContent = role==='user'?content:t(content);
    bubble.append(author, text);
    $('chat-empty').hidden = true;
    $('chat-log').append(bubble);
    scroller.scrollTop = scroller.scrollHeight;
    return bubble;
  }

  $('chat-clear').addEventListener('click', () => {
    if (busy) return;
    turns = [];
    clearBubbles();
    $('chat-message').value = '';
    $('chat-status').textContent = '';
    $('chat-message').focus();
  });

  const designLamp=lampChat(()=>connection,addBubble);
  $('chat-compose').addEventListener('submit', async event => {
    event.preventDefault();
    const content = $('chat-message').value.trim();
    if (!content || busy) return;
    busy=true;refreshControls();
    $('chat-status').textContent='';
    try{
      if(await designLamp(content)){
        $('chat-message').value='';$('chat-status').textContent='';return;
      }
      $('chat-status').textContent='';
    }catch(e){$('chat-status').textContent=e instanceof SyntaxError?'模型未返回设计参数，请检查视觉支持后重试':e.message;return;}
    finally{busy=false;refreshControls();}
    if (!connection) {
      if (content.length > $('wish').maxLength) {
        $('chat-status').textContent = '本地项目愿望最多 700 字。';
        return;
      }
      addBubble('user', content);
      const base = projectContext();
      const intent=content.replace(t('打印一个传感器外壳'),'3D 打印一个传感器外壳').replace(t('切割一块四孔安装板'),'CNC 切割一块四孔安装板');
      const patch = localProjectPatch(intent,base);
      const result = Object.keys(patch).length ? applyProjectPatch(patch,base,content) : startLocalProject(intent);
      $('chat-message').value = '';
      $('chat-status').textContent = '';
      addBubble('assistant',syncMessage(result,'请写明要调整的零件与尺寸，或连接 API 继续对话。'));
      return;
    }
    const snapshot = projectContext();
    const user = { role: 'user', content };
    const bubble = addBubble(user.role, user.content);
    busy = true;
    refreshControls();
    $('chat-message').value='';
    try {
      const response = await planRound(connection,[...turns.slice(-22),user],snapshot,
        (config,...args)=>window.harnessDesktop.chat({...config,locale:locale()},...args), names=>{if(names)showStage((isZh()?'等待回复 · ':'Waiting · ')+names);});
      const assistant = { role: 'assistant', content: response.reply };
      turns = [...turns.slice(-22), user, assistant];
      const {text, patch, error} = splitProjectReply(assistant.content);
      const progress = patch ? syncMessage(applyProjectPatch(patch,snapshot,content)) : error || '';
      if(patch)fillWire();
      const answer=addBubble(assistant.role, [text,progress].filter(Boolean).join('\n\n') || '已收到回复。');
      answer.querySelector('small').textContent=response.name;
      for(const note of response.notes){
        const details=document.createElement('details');
        const summary=document.createElement('summary');
        summary.textContent=note.name;
        const body=document.createElement('p');
        body.textContent=note.reply;
        details.append(summary,body);
        answer.append(details);
      }
      $('chat-message').value = '';
      $('chat-status').textContent = '';
    } catch (error) {
      $('chat-message').value=content;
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
