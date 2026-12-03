const key="hh-bench-demo-v2", el=id=>document.getElementById(id);
let saved={};
try { saved=JSON.parse(localStorage.getItem(key)) || {}; } catch {}
let selected=Number.isInteger(saved.selected)&&cases[saved.selected]?saved.selected:0;
const paths=cases.map((_,i)=>Array.isArray(saved.paths?.[i])?saved.paths[i]:[]);
function snapshot(){
 let id=cases[selected].start, log=[], valid=[];
 for(const pick of paths[selected]){
   const row=steps[id], option=row[5][pick];
   if(!Number.isInteger(pick)||!option)break;
   log.push([row[0],option[0]]); valid.push(pick); id=option[1];
 }
 paths[selected]=valid; return {id,log,row:steps[id]};
}
function render(){
 const {id,log,row}=snapshot();
 try{localStorage.setItem(key,JSON.stringify({selected,paths}));}catch{}
 document.querySelectorAll('#casebar button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
 el('goal').textContent=cases[selected].goal;
 el('displayType').textContent=row[2];el('value').textContent=row[3];el('unit').textContent=row[4];
 el('taskTitle').textContent=row[0];el('instruction').textContent=row[1];
 el('phase').textContent=id==="open"?labels.unresolved:row[5].length?labels.active:labels.verified;
 el('options').replaceChildren(...row[5].map(([name],i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>{paths[selected].push(i);render()};return b}));
 el('record').replaceChildren(...log.map(([action,value])=>{let li=document.createElement('li'),s=document.createElement('strong');s.textContent=value;li.append(action,s);return li}));
 el('empty').hidden=log.length>0;el('count').textContent=String(log.length).padStart(2,'0');
 el('back').disabled=!log.length;el('reset').disabled=!log.length;el('download').disabled=!log.length;
}
cases.forEach((item,i)=>{const b=document.createElement('button'),icon=document.createElement('i');icon.textContent=item.icon;b.append(icon,item.name);b.onclick=()=>{selected=i;render()};el('casebar').append(b)});
el('back').onclick=()=>{paths[selected].pop();render()};el('reset').onclick=()=>{paths[selected]=[];render()};
el('download').onclick=()=>{const s=snapshot(),a=document.createElement('a');const body=[labels.logTitle,'',cases[selected].goal,'',...s.log.map(([q,v])=>'- '+q+labels.separator+v),'',labels.state+s.row[0]].join('\n');a.href=URL.createObjectURL(new Blob([body],{type:'text/markdown;charset=utf-8'}));a.download='human-harness-demo.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)};
render();const tabs=[...document.querySelectorAll('#agenttabs button')];tabs.forEach((b,i)=>b.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));el('installpath').textContent=(i?'.claude':'.agents')+'/skills/hardware-debug/';el('prompt').textContent=(i?'/':'$')+labels.prompt;el('copy').textContent=labels.copy});el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('prompt').textContent);el('copy').textContent=labels.copied}catch{const r=document.createRange();r.selectNodeContents(el('prompt'));getSelection().removeAllRanges();getSelection().addRange(r);el('copy').textContent=labels.selected}};
