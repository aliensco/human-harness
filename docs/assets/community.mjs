import {repo,prefix,categories,publishLink,parseIssue,workbenchLink,projectPrompt} from './community-data.mjs?v=4';

const $ = id => document.getElementById(id);
const samples = [
  {title:'触控床头灯', category:'mixed', brief:'做一盏 USB 供电的触控床头灯。短按开关，长按调光。用 3D 打印灯罩，CNC 加工带走线孔的底座。', url:repo+'#hh-l1-bedside-lamp-controller', owner:'Human Harness'},
  {title:'Pico 阳台温湿度站', category:'electronics', brief:'用 Raspberry Pi Pico 和 SHT31 记录阳台温湿度，设计走线和通风外壳，并从串口验证读数。', url:repo+'/tree/main/evals/pico_sht31', owner:'Human Harness'},
  {title:'桌边传感器安装板', category:'cnc', brief:'设计一块 110 × 70 × 4 mm 的四孔亚克力安装板，给可更换的传感器支架留出安装空间。', owner:'Human Harness'}
].map(item=>({...item,stage:'示例项目'}));
const items = new Map();
const form = $('idea-form');
let category = '', nextPage = 1, loading = false;
$('github-index').href = repo+'/issues?'+new URLSearchParams({q:'is:issue "'+prefix.trim()+'" in:title'});

function node(tag,text='',className='') {
  const item = document.createElement(tag);
  item.textContent = text;
  item.className = className;
  return item;
}
function link(text,url,className) {
  const item = node('a',text,className);
  item.href=url;
  return item;
}
function render() {
  const search = $('filter').value.trim().toLowerCase();
  const cards = [...items.values(), ...samples].filter(item =>
    (!category || item.category===category) &&
    [item.title,item.brief,item.owner,categories[item.category]].some(value=>value.toLowerCase().includes(search)));
  $('cards').replaceChildren(...cards.map(project=>{
    const card = node('article','','card');
    card.dataset.category = project.category;
    card.append(node('div',categories[project.category]+' / '+project.stage,'eyebrow'),
      node('h3',project.title),node('p',project.brief,'brief'));
    const meta=node('p',project.owner+(project.count!=null?' · '+project.count+' 条评论':''),'meta');
    const actions=node('div','','actions');
    actions.append(link('用 Human Harness 打开 ↗',workbenchLink(project),'open-project'));
    const copy = node('button','复制到桌面端');
    copy.onclick=async()=>{
      try { await navigator.clipboard.writeText(projectPrompt(project)); copy.textContent='已复制 · 粘贴到对话框'; }
      catch { copy.textContent='复制失败 · 请选中创意正文'; }
    };
    actions.append(copy);
    if(project.url) actions.append(link(project.stage==='示例项目'?'查看资料':'讨论与附件 ↗',project.url));
    card.append(meta,actions);
    return card;
  }));
  if(!cards.length) $('cards').append(node('p','没有匹配的项目。可换个关键词或加载更多。'));
}

for(const [key,label] of Object.entries({'':'全部',...categories})){
  const button=node('button',label);
  button.dataset.category=key;
  button.setAttribute('aria-pressed',String(!key));
  button.onclick=()=>{
    category=key;
    for(const item of $('categories').children) item.setAttribute('aria-pressed',String(item===button));
    render();
  };
  $('categories').append(button);
  if(key) form.elements.category.add(new Option(label,key));
}
$('filter').oninput=render;
// Public launch example for visitors without GitHub API access.
const launchIssue={
  "number": 2,
  "title": "[Hardware Vibe] 桌面温湿度站 · 社区联调示例",
  "body": "<!-- hardware-vibe:v1 -->\n\n类别：mixed\n\n### 项目创意\n\n使用 Raspberry Pi Pico 和 SHT31 做一台桌面温湿度站，通过 USB 串口显示温湿度。3D 打印 80 × 55 × 24 mm 的 PLA 开口外壳。\n\n### 来源与加工资料\n\nhttps://aliensco.github.io/human-harness/community/\n\n[vibe-pico-parts.txt](https://github.com/user-attachments/files/36487684/vibe-pico-parts.txt)",
  "user": {
    "login": "aliensco"
  },
  "state": "open"
};
let useSearch=false;
async function readPage(){
  const path=useSearch
    ? 'search/issues?q=repo:aliensco/human-harness+is:issue+Hardware+Vibe+in:title&sort=created&order=desc'
    : 'repos/aliensco/human-harness/issues?state=all';
  const response=await fetch('https://api.github.com/'+path+'&per_page=50&page='+nextPage,{signal:AbortSignal.timeout(5500)});
  if(!response.ok)throw Error('Feed unavailable');
  const data=await response.json();
  return {issues:useSearch?data.items:data,more:/rel="next"/.test(response.headers.get('Link')||'')};
}
async function loadMore(){
  if(loading||!nextPage)return;
  loading=true;
  $('more').disabled=true;
  try{
    const page=await readPage().catch(error=>{
      if(nextPage!==1)throw error;
      useSearch=!useSearch;
      return readPage();
    });
    if(nextPage===1)items.clear();
    for(const issue of page.issues){
      const project=parseIssue(issue);
      if(project)items.set(issue.number,project);
    }
    nextPage=page.more?nextPage+1:0;
    $('feed-status').textContent=items.size?'已读取 '+items.size+' 个公开创意。':'当前页暂无公开创意。下方为 Human Harness 示例。';
    $('more').textContent='加载更多';
  }catch{
    if(nextPage===1)items.set(launchIssue.number,parseIssue(launchIssue));
    $('feed-status').textContent=nextPage===1?'暂时无法同步，正在展示缓存的公开创意。最新内容见 GitHub。':'暂时无法加载更多创意。';
    $('more').textContent='重试同步';
  }finally{
    loading=false;
    $('more').hidden=!nextPage;
    $('more').disabled=false;
    render();
  }
}
$('more').onclick=loadMore;
$('publish').onclick=()=>$('editor').showModal();
$('cancel').onclick=()=>$('editor').close();
form.addEventListener('submit',event=>{
  event.preventDefault();
  const draft=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
  if(!draft.title||!draft.brief) return;
  if(draft.source&&!/^https?:\/\//i.test(draft.source)){
    form.elements.source.setCustomValidity('请输入 http 或 https 地址。');
    form.elements.source.reportValidity();
    return;
  }
  if(publishLink(draft).href.length>7800){
    form.elements.brief.setCustomValidity('请缩短内容，或把完整资料放到仓库链接中。');
    form.elements.brief.reportValidity();
    return;
  }
  location.assign(publishLink(draft));
});
for(const field of [form.elements.source,form.elements.brief]) field.oninput=()=>field.setCustomValidity('');
render();
loadMore();
