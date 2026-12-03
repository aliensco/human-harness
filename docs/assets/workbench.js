
const c=document.querySelector('#pcb').getContext('2d');c.scale(2,2);
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(points,col,width=1){c.beginPath();c.strokeStyle=col;c.lineWidth=width;points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
function label(txt,x,y,size,color){c.fillStyle=color;c.font=size+'px monospace';c.fillText(txt,x,y)}
c.save();c.translate(230,156);c.transform(.92,-.38,.52,.87,0,0);
for(let i=10;i>=0;i--){c.fillStyle=i?'#11261e':'#1b6043';c.beginPath();c.roundRect(-118,-70+i,236,140,8);c.fill();if(!i){c.strokeStyle='#89ad79';c.stroke()}}
for(let i=0;i<16;i++){let x=-105+i*14;for(const y of [-60,57]){rect(x-3,y-4,7,8,'#c5bf89');rect(x-1,y-2,3,4,'#182d25')}line([[x,51],[x,40],[x+8,32],[x+8,22]],'#59845d',1)}
rect(-100,-42,106,85,'#123a2b');rect(-70,-37,71,72,'#abb8ab');const shield=c.createLinearGradient(-67,-34,0,31);
shield.addColorStop(0,'#e1e6d7');shield.addColorStop(.42,'#abbbae');shield.addColorStop(.55,'#dce3d5');shield.addColorStop(1,'#acb9a9');
rect(-67,-34,65,65,shield);label('ESP32',-62,-5,14,'#42544b');label('WROOM',-60,10,8,'#495b50');
for(let i=0;i<5;i++)line([[-97,-32+i*12],[-79,-32+i*12],[-79,-26+i*12],[-97,-26+i*12],[-97,-20+i*12]],'#d3bb78',2);
rect(21,-13,24,26,'#14231f');for(let i=0;i<6;i++){rect(20+i*4,-16,2,4,'#aeb3a5');rect(20+i*4,13,2,4,'#aeb3a5')}
for(let i=0;i<10;i++){let x=12+i%5*12,y=i<5?-38:32;rect(x,y,7,4,'#c3bfa8');rect(x+2,y,3,4,'#746f59')}
for(const y of [-41,30]){rect(84,y,16,12,'#abb9a9');rect(88,y+2,8,8,'#182c22')}
rect(96,-17,28,34,'#a7b2aa');rect(101,-14,23,28,'#cdd4c8');rect(119,-11,5,21,'#44544a');label('HH / DEV',6,52,8,'#bad7b7');
for(const x of [-109,109])for(const y of [-47,47]){
 c.beginPath();c.arc(x,y,4,0,2*Math.PI);c.fillStyle='#c3b98d';c.fill();
 c.beginPath();c.arc(x,y,2.1,0,2*Math.PI);c.fillStyle='#20362c';c.fill();
}
for(let i=0;i<4;i++)line([[47,i*3-7],[56+i*3,i*3-7],[68+i*3,11+i*3],[91,11+i*3]],'#70a47a',.8);
c.restore();line([[195,158],[121,102],[58,102]],'#bbde9e');label('ESP32',57,95,10,'#e1efd8');line([[303,198],[338,233],[397,233]],'#bbde9e');label('GPIO',363,247,10,'#e1efd8');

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
