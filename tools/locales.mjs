import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const rows=file=>new Map(read('tools/'+file+'.txt').trim().split(/\r?\n/).map(row=>{
  const [code,...words]=row.split('|');
  return [code,words];
}));
const pages=rows('languages'),controls=rows('controls'),materials=rows('materials');
const languages=Object.fromEntries([...pages].map(([k,[v]])=>[k,v]));
const order=['en',...Object.keys(languages).filter(k=>k!=='en')];
const dir='docs/assets/locales';
mkdirSync(dir,{recursive:true});
mkdirSync('guides',{recursive:true});
writeFileSync('docs/assets/languages.mjs','export const languages='+JSON.stringify(languages,null,2)+';\n');
function words(k){
  const a=pages.get(k),b=controls.get(k);
  if(a.length!==32||b.length!==19||[...a,...b].some(x=>!x))throw Error(k);
  return [...a.slice(1,29),...b,...materials.get(k)];
}
const keys=words('zh-CN');
const file=k=>k==='en'?'README.md':k==='zh-CN'?'README.zh-CN.md':'guides/'+k+'.md';
const repo='https://github.com/aliensco/human-harness';
const download=read('README.md').match(/href="([^"]*Windows-x64.zip)"/)[1];
for(const k of order){
  const vals=words(k),a=pages.get(k);
  const pack=Object.fromEntries(keys.map((key,i)=>[key,vals[i]]));
  writeFileSync(dir+'/'+k+'.json',JSON.stringify(pack,null,2)+'\n');
  const root=!file(k).includes('/');
  const links=order.map(id=>id===k?'<strong>'+languages[k]+'</strong>':'<a href="'+(root?'':'../')+file(id)+'">'+languages[id]+'</a>').join(' · ');
  const nav='<p align="center">\n  '+links+'\n</p>';
  const body=root?read(file(k)).replace(/^<p align="center">[^]*?<\/p>/,nav):
    nav+'\n\n# Human Harness\n\n'+a[7]+' '+a[8]+'\n\n**[↓ '+a[29]+']('+download+')** · Windows x64 · v0.1.15\n\n'+a[30]+'\n\n## '+a[10]+'\n\n'+
    '1. **'+a[1]+'** → **'+a[10]+'** · Raspberry Pi Pico + SHT31\n2. **'+a[15]+'** → **'+a[16]+'** → **'+a[17]+'** → **CNC**\n3. **'+a[3]+'** → **'+a[23]+'**\n\n'+a[31]+'\n\n'+
    '## '+a[5]+'\n\n[API](../API.md) · [GitHub Releases]('+repo+'/releases) · [English](../README.md) · [简体中文](../README.zh-CN.md)\n';
  writeFileSync(file(k),body);
}

for(const [path,prefix,title] of [['docs/index.html','','Quick start'],['docs/zh/index.html','../','多语言入门']]){
  const items=order.map(id=>{
    const href=id==='en'?prefix||'./':id==='zh-CN'?prefix+'zh/':repo+'/blob/main/'+file(id);
    return '<a href="'+href+'" lang="'+id+'" hreflang="'+id+'">'+languages[id]+'</a>';
  });
  const nav='<details class="language-guides"><summary>'+title+' · '+items.length+'</summary><div>'+items.join(' · ')+'</div></details>';
  const html=read(path).replace(/<details class="language-guides">[^]*?<\/details>/,'');
  writeFileSync(path,html.replace('<footer>',nav+'<footer>'));
}
