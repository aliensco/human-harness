import {repo,prefix,categories,publishLink,parseIssue,workbenchLink,projectPrompt} from './community-data.mjs?v=16';

const $ = id => document.getElementById(id);
const samples = [
  {art:'lamp',title:'触控床头灯', category:'mixed', brief:'参考照片设计床头灯，提取灯罩和底座的轮廓，生成可修改的外形样件。', url:repo+'#hh-l1-bedside-lamp-controller', owner:'Human Harness'},
  {art:'pico',title:'Pico 阳台温湿度站', category:'electronics', brief:'用 Raspberry Pi Pico 和 SHT31 记录阳台温湿度，设计走线和通风外壳，并从串口验证读数。', url:repo+'/tree/main/evals/pico_sht31', owner:'Human Harness'},
  {art:'plate',title:'桌边传感器安装板', category:'cnc', brief:'设计一块 110 × 70 × 4 mm 的四孔亚克力安装板，给可更换的传感器支架留出安装空间。', owner:'Human Harness'},
  {art:'box',title:'给开发板打印一个家',category:'print',brief:'3D 打印 92 × 65 × 30 mm 开口外壳，壁厚 2 mm，用 PETG。'},
  {art:'bench',title:'把气压变化画成曲线',category:'electronics',brief:'用 Pico 与 BME280 测量气压、温度和湿度，通过串口连续记录数据。'},
  {art:'light',title:'窗边光照记录器',category:'mixed',brief:'用 Pico 和 BH1750 记录窗边光照。CNC 加工 130 × 75 × 4 mm 的四孔胶合板。'},
  {art:'grid',title:'模块化桌面收纳盘',category:'print',brief:'3D 打印 120 × 72 × 26 mm 的 PLA 开口盒，壁厚 2.4 mm。'}
].map(item=>({owner:'Human Harness',...item,stage:'示例项目'}));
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
let saved=new Set(),onlySaved=false;
try{saved=new Set(JSON.parse(localStorage.getItem('vibe-stars')||'[]'));}catch{}
const projectKey=p=>p.url||p.title;
function cover(p){
  const art=p.art||(/温湿度/.test(p.title)?'weather':p.category);
  const area=node('div','','cover '+art);
  const src=p.cover||({lamp:'night.jpg',pico:'pico-top.webp',bench:'bench-board.webp'})[art];
  if(src){
    const img=new Image();
    img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
    img.onerror=()=>area.replaceChildren(node('span',categories[p.category]));
    img.src=p.cover||'../assets/'+src;
    area.append(img);
  }else if(art==='weather'||art==='light'){
    const screen=node('div','','screen');
    screen.append(node('small',art==='weather'?'TEMP   /   RH':'AMBIENT LIGHT'),node('strong',art==='weather'?'23.6°':'680 lx'),node('small',art==='weather'?'58 %    •    SHT31':'BH1750   /   I²C'));
    area.append(screen);
  }else if(['plate','box','grid'].includes(art)){
    const part=node('div','','part');
    if(art==='plate')for(let i=0;i<4;i++)part.append(node('i'));
    area.append(part);
  }else area.append(node('span',categories[p.category]));
  return area;
}
function show(p){
  const info=node('div','','info');
  const copy=node('button','复制到桌面端');
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(projectPrompt(p));copy.textContent='已复制，可粘贴到对话框'}catch{copy.textContent='请选中正文复制'}};
  info.append(node('small',p.owner+'  /  '+p.stage),node('h2',p.title),node('p',p.brief),link('用 Human Harness 打开 ↗',workbenchLink(p),'primary'),copy);
  if(p.url)info.append(link(p.stage==='示例项目'?'查看资料 ↗':'讨论与附件 ↗',p.url));
  if(p.art==='lamp')info.append(link('照片 · Annie Le / Unsplash','https://unsplash.com/photos/a-lamp-on-a-nightstand-next-to-a-bed-hdUVpJsG-w4'));
  $('content').replaceChildren(cover(p),info);
  $('detail').showModal();
}
$('dismiss').onclick=()=>$('detail').close();
$('favorites').onclick=()=>{onlySaved=!onlySaved;$('favorites').setAttribute('aria-pressed',String(onlySaved));render();};
function render() {
  const search = $('filter').value.trim().toLowerCase();
  const cards = [...items.values(), ...samples].filter(item =>
    (!onlySaved||saved.has(projectKey(item))) && (!category || item.category===category) &&
    [item.title,item.brief,item.owner,categories[item.category]].some(value=>value.toLowerCase().includes(search)));
  $('result-count').textContent=cards.length+' 个项目';
  $('cards').replaceChildren(...cards.map(project=>{
    const card = node('article','','card');
    card.dataset.category = project.category;
    const open=node('button','','feature');
    open.append(cover(project),node('span',categories[project.category],'kind'),node('span',project.title,'title'));
    open.onclick=()=>show(project);
    const star=node('button','','star'),key=projectKey(project);
    const sync=()=>{star.setAttribute('aria-label',(saved.has(key)?'取消收藏':'收藏')+project.title);star.setAttribute('aria-pressed',String(saved.has(key)));};
    sync();
    star.onclick=()=>{
      if(saved.has(key))saved.delete(key);else saved.add(key);
      try{localStorage.setItem('vibe-stars',JSON.stringify([...saved]));}catch{}
      sync();if(onlySaved)render();
    };
    const meta=node('div','','meta');
    meta.append(node('span',project.owner+' · '+(project.stage==='示例项目'?'示例':project.stage)));
    const enter=link('在工作台打开 ↗',workbenchLink(project),'open-project');
    enter.setAttribute('aria-label','用 Human Harness 打开 '+project.title);
    card.append(open,star,meta,enter);
    return card;
  }));
  if(!cards.length) $('cards').append(node('p',onlySaved?'还没有匹配的收藏。点击卡片的书签即可收藏到本机。':'没有匹配的项目。可换个关键词或加载更多。'));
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
