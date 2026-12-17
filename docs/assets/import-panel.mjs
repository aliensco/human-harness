import {lampFields,lampDrawing,validateLamp,lampBundle} from './turned-lamp.mjs';
import {spreadsheet,inspectFile,unpack,limit,bounded,instruction,parseDesign} from './import-data.mjs?v=5';
import {zipSync,strToU8} from './pcb-zip.mjs';
import {stl,svg} from './geometry.mjs';
import {partSheet} from './sheets.mjs';
const $=id=>document.getElementById(id);
const files=[];
let pending={},busy=false,lamp;
function showLamp(p){
  lamp=p;
  const box=$('turn-editor');
  box.hidden=!p;box.replaceChildren();
  $('brief').querySelector('.brief-actions').hidden=!!p;
  if(!p)return;
  pending={};
  const preview=document.createElement('img');
  preview.alt='轴向剖面';
  box.append(preview);
  const inputs={};
  for(const [key,[name,min,max]] of Object.entries(lampFields)){
    const label=document.createElement('label');
    label.textContent=name+' · mm';
    const input=Object.assign(document.createElement('input'),{type:'number',min,max,step:'0.01',value:p[key]});
    input.oninput=refresh;
    inputs[key]=input;
    if(p.form==='直筒'&&key==='neck')label.hidden=true;
    label.append(input);box.append(label);
  }
  function refresh(){
    try{
      const values=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.valueAsNumber]));
      if(p.form==='直筒')values.neck=values.base;
      lamp=validateLamp({...values,form:p.form});
      preview.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(lampDrawing(lamp));
      $('file-specs').textContent='台灯外形 · 灯罩 STL / 底座 STL / 剖面 SVG / 可编辑参数';
      $('file-draft').hidden=false;
    }catch(e){$('file-specs').textContent=e.message;$('file-draft').hidden=true;}
  }
  refresh();
}
export function takeParts(){
  const value=pending;
  pending={};
  $('file-draft').hidden=true;
  $('file-specs').textContent='';
  return value;
}
function stage(parts){
  showLamp(null);pending=parts;
  $('file-draft').hidden=!Object.keys(parts).length;
  $('file-specs').textContent=Object.values(parts).map(p=>[p.process==='print'?'3D 打印':'CNC',p.material,[p.length,p.width,p.height].join(' × ')+' mm',p.shape==='tray'?'壁厚 '+p.detail+' mm':p.shape==='panel'?'孔径 '+p.detail+' mm':''].join(' · ')).join('\n');
}
function download(name,blob){
  const a=document.createElement('a');
  a.download=name;
  a.href=URL.createObjectURL(blob);
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export function saveWeb(bundle){
  const bytes=zipSync(Object.fromEntries(Object.entries(bundle).map(([k,v])=>[k,strToU8(v)])));
  download('Human-Harness.zip',new Blob([bytes],{type:'application/zip'}));
}
function showFiles(){
  $('file-list').replaceChildren();
  for(const f of files){
    const row=document.createElement('div');
    if(f.image){
      const img=document.createElement('img');
      img.src=f.image;
      row.append(img);
    }
    const label=document.createElement('span');
    label.textContent=f.name+' · '+f.label;
    const save=document.createElement('button');
    save.type='button';save.textContent='原件';
    save.onclick=()=>download(f.name,new Blob([f.bytes]));
    const remove=document.createElement('button');
    remove.type='button';remove.textContent='移除';
    remove.onclick=()=>{files.splice(files.indexOf(f),1);showFiles();$('file-note').textContent='已移除附件，已填写的内容与参数保留。'};
    row.append(label,save,remove);
    $('file-list').append(row);
  }
  $('file-reset').hidden=!files.length&&!Object.keys(pending).length&&!lamp;
}
async function jpeg(bytes){
  const bmp=await createImageBitmap(new Blob([bytes]));
  try{
    const c=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(bmp.width,bmp.height));
    c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale));
    const ctx=c.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bmp,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',0.84);
  }finally{bmp.close();}
}
async function add(entries){
  let remaining=limit-files.reduce((s,f)=>s+f.bytes.length,0);
  const errors=[],stocks=[];
  for(const entry of entries){
    try{
      if(entry.error||entry.bytes.length>remaining)throw Error('下载失败或超过 12 MB');
      const rows=/\.zip$/i.test(entry.name)?await unpack(entry.bytes,remaining):[entry];
      for(const {name,bytes} of rows){
        if(files.length>=128)throw Error('最多 128 份文件');
        remaining-=bytes.length;
        const item={name:name.replace(/[\\/:*?"<>|]/g,'_'),bytes};
        try{
          const info=/\.xlsx$/i.test(name)?await spreadsheet(bytes):inspectFile(name,bytes);
          if(info.image){if(files.filter(f=>f.image).length>=12)throw Error('最多预览 12 张图片');info.image=await jpeg(bytes);}
          Object.assign(item,info);
          if(info.stock)stocks.push(info.stock);
          if(info.wish&&!$('wish').value)$('wish').value=info.wish.slice(0,2000);
          if(info.parts&&!$('wish').value)$('wish').value='导入 '+name;
          if(info.lamp)showLamp(info.lamp);
          if(info.parts)stage({...pending,...info.parts});
        }catch(e){item.label='保留原件 · 解析失败';errors.push(name+' '+e.message);}
        files.push(item);
      }
    }catch(e){errors.push((entry.name||'附件')+' '+e.message);}
  }
  if(stocks.length)$('stock').value=[...new Set([$('stock').value,...stocks].filter(Boolean))].join('、').slice(0,500);
  showFiles();
  return ['已导入 '+files.length+' 份文件',...errors].join(' · ');
}
async function task(fn){
  if(busy)return;
  busy=true;
  const fields=[...$('brief').querySelectorAll('button,input,textarea')].filter(el=>!el.disabled);
  fields.forEach(el=>el.disabled=true);
  try{$('file-note').textContent=await fn();}
  catch(e){$('file-note').textContent=e.message;}
  finally{busy=false;fields.forEach(el=>el.disabled=false);}
}
async function receive(id){
  $('file-note').textContent='正在读取社区附件…';
  await task(async()=>{
    const res=await fetch('https://raw.githubusercontent.com/aliensco/human-harness/vibe-files/'+id+'.json',{signal:AbortSignal.timeout(18000),credentials:'omit',cache:'no-store'});
    if(!res.ok)throw Error('附件尚未同步，可稍后重试或从原帖下载后添加。');
    const {files,omitted}=JSON.parse(new TextDecoder().decode(await bounded(res.body,17*1024*1024)));
    const result=await add(files.map(f=>f.error?f:{name:f.name,bytes:Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))}));
    $('file-retry').hidden=true;
    return result+(omitted?' · 超出同步上限 '+omitted+' 项':'');
  });
}
async function design(getProfile){
  const images=files.filter(f=>f.image).map(f=>f.image);
  if(images.length>2)throw Error('视觉模型每次最多两张图片，请先移除多余图片。');
  const wish=$('wish').value.trim();
  if(!images.length&&!wish&&!files.length)throw Error('请添加照片或填写设计要求');
  const payload=JSON.stringify({request:wish||'按图片设计可加工的零件',inventory:$('stock').value,parts:pending,lamp,
    references:files.map(f=>({name:f.name,label:f.label,excerpt:f.text?.slice(0,2400)}))}).slice(0,12000);
  $('file-note').textContent='正在分析参考资料并生成尺寸…';
  let reply;
  if(window.harnessDesktop?.chat){
    const p=getProfile();
    if(!p)throw Error('请在「模型与 API」中选择视觉模型');
    const {model,key,base,provider}=p;
    const protocol=['codex','claudeCode','anthropic'].includes(provider)?provider:'openai';
    const response=await window.harnessDesktop.chat({model,key,base,protocol,images,agent:"photo"},[{role:'user',content:instruction+'\n'+payload}],'{}');
    if(response.error)throw Error(response.error);
    reply=response.reply;
  }else{
    const url=new URL($('vision-base').value.trim());
    if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('请使用 HTTPS 或本机 API');
    if(!url.pathname.endsWith('/chat/completions'))url.pathname=url.pathname.replace(/\/$/,'')+'/chat/completions';
    const model=$('vision-model').value.trim(),key=$('vision-key').value.trim();
    if(!model)throw Error('请填写模型名称');
    const headers={'Content-Type':'application/json'};
    if(key)headers.Authorization='Bearer '+key;
    const content=[{type:'text',text:payload},...images.map(url=>({type:'image_url',image_url:{url}}))];
    const res=await fetch(url,{method:'POST',headers,credentials:'omit',redirect:'error',signal:AbortSignal.timeout(100000),
      body:JSON.stringify({model,messages:[{role:'system',content:instruction},{role:'user',content}]})})
      .catch(()=>{throw Error('无法连接模型，请检查地址和浏览器跨域授权')});
    if(!res.ok)throw Error('模型请求失败 · HTTP '+res.status);
    reply=(await res.json()).choices?.[0]?.message?.content;
  }
  const result=parseDesign(reply);
  if(result.lamp)showLamp(result.lamp);else stage({...pending,...result.parts});
  $('wish').value=[result.wish,wish].filter(Boolean).join('\n').slice(0,2000);
  if(result.stock)$('stock').value=result.stock;
  showFiles();
  if(lamp)return '已生成台灯外形，可修改剖面尺寸并下载。';
  return '已生成参数。核对后点「重新生成方案」，在预览中调整尺寸并导出开工包。';
}
export function setupImport(getProfile){
  $('file-draft').onclick=()=>{
    if(lamp)return saveWeb(lampBundle(lamp,$('wish').value));
    const bundle={'manufacturing.json':JSON.stringify({schema:'human-harness/workspace/v1',wish:$('wish').value,inventory:$('stock').value,units:'mm',parts:pending},null,2)};
    for(const [key,p] of Object.entries(pending)){
      if(key==='print')bundle['print.stl']=stl(p);
      else bundle['cnc.svg']=svg(p);
      bundle[key+'-drawing.svg']=partSheet(p);
    }
    saveWeb(bundle);
  };
  if(!window.harnessDesktop)document.documentElement.classList.add('daylight');
  $('vision-web').hidden=!!window.harnessDesktop?.chat;
  $('file-picker').onchange=event=>{
    const batch=[...event.target.files];
    event.target.value='';
    task(async()=>{
      if(batch.length>128||batch.reduce((s,f)=>s+f.size,0)>limit)throw Error('每批最多 128 份，共 12 MB');
      return add(await Promise.all(batch.map(async f=>({name:f.name,bytes:new Uint8Array(await f.arrayBuffer())}))));
    });
  };
  $('file-reset').onclick=()=>{files.length=0;stage({});showFiles();$('file-note').textContent='附件已清除，已填写的描述与器件保留。';};
  $('vision-run').onclick=()=>task(()=>design(getProfile));
  $('import-open').onclick=()=>{$('project-edit').showModal();$('file-picker').focus();};
  const params=new URLSearchParams(location.hash.slice(1));
  const brief=params.get('idea'),id=params.get('issue');
  if(brief?.trim()){
    $('wish').value=brief.slice(0,2000);
    $('wish').rows=5;
    $('project-edit').showModal();
    if(params.get('sample')==='lamp'){
      $('vision-settings').open=true;
      task(async()=>{
        const r=await fetch('../assets/night.jpg');
        if(!r.ok)throw Error('示例照片读取失败');
        return add([{name:'night.jpg',bytes:new Uint8Array(await r.arrayBuffer())}]);
      });
    }
    if(/^[1-9]\d{0,9}$/.test(id)){
      $('file-retry').hidden=false;
      $('file-retry').onclick=()=>receive(id);
      receive(id);
    }
  }
  $('brief').addEventListener('submit',e=>{
    if(busy){e.preventDefault();e.stopImmediatePropagation();}
    else if(e.submitter?.id==='example')takeParts();
  },true);
}
