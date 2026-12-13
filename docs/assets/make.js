import {validate, holes, stl, svg} from './geometry.mjs';
const $ = id => document.getElementById(id);
const form = $('specs');
const materials = {print:['PLA','PETG','ABS'],cnc:['胶合板','亚克力','铝板']};
const processes = {print:'3D 打印',cnc:'CNC 切割'};
const examples = {
  tray:{wish:'做一个 80 × 55 × 24 mm 的桌面收纳盒，壁厚 2.4 mm。',title:'桌面收纳盒',process:'print',shape:'tray',length:80,width:55,height:24,detail:2.4,material:'PLA'},
  panel:{wish:'切一块 110 × 70 × 4 mm 的四孔安装面板，孔径 4 mm。',title:'四孔安装面板',process:'cnc',shape:'panel',length:110,width:70,height:4,detail:4,material:'胶合板'}
};
const storageKey = 'hh-fabrication-v1';
let part = {...examples.tray};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && materials[saved.process]?.includes(saved.material) &&
      ['tray','solid','outline','panel'].includes(saved.shape) && validate(saved) === '') part = saved;
} catch {}
let stage = 1;
let topView = false;



function setStage(next){
  stage=next;
  document.querySelectorAll('.steps li').forEach((el,i)=>{
    if (i+1===stage) el.setAttribute('aria-current','step'); else el.removeAttribute('aria-current');
  });
}

function sync(){
  $('wish').value=part.wish;
  $('brief').elements.process.value=part.process;
  for(const name of ['length','width','height','detail']) {
    form.elements.namedItem(name).defaultValue=part[name];
    form.elements.namedItem(name).value=part[name];
  }
  $('material').replaceChildren(...materials[part.process].map(name=>new Option(name)));
  $('material').value=part.material;
  $('height-label').firstChild.textContent=part.process==='cnc'?'板厚 · mm ':'高度 · mm ';
  $('detail-label').hidden=!['tray','panel'].includes(part.shape);
  $('detail-label').querySelector('span').textContent=part.shape==='panel'?'孔径 · mm':'壁厚 · mm';
  form.elements.detail.disabled=$('detail-label').hidden;
  render();
}

function render(){
  const error=validate(part);
  $('geometry').disabled=$('job').disabled=Boolean(error);
  $('spec-note').textContent=error || (part.shape==='panel'?'四孔对称布置，孔中心距各边为短边的 17%。':'');
  $('preview-title').textContent=part.title;
  $('preview-mode').textContent=processes[part.process];
  $('dimensions').textContent=[part.length,part.width,part.height].map(n=>Number.isFinite(n)?n:'—').join(' × ')+' mm';
  $('geometry').textContent=part.process==='print'?'下载 STL ↓':'下载 SVG ↓';
  $('handoff').textContent=part.process==='print'?'STL 用于导入切片软件。任务单包含原始愿望、材料和零件尺寸。':'SVG 包含毫米尺寸的切割轮廓，可导入 CAM。板厚和材料随任务单导出。';
  if (!error) {
    try {localStorage.setItem(storageKey,JSON.stringify(part));} catch {}
  }
  draw(error);
}



function draw(error){
  const canvas=$('part-view'), c=canvas.getContext('2d'), W=canvas.width,H=canvas.height;
  c.fillStyle='#172824'; c.fillRect(0,0,W,H);
  c.fillStyle='#3f5a4e';
  for(let x=16;x<W;x+=22) for(let y=14;y<H;y+=22) c.fillRect(x,y,1.5,1.5);
  if(error)return;
  const {length:l,width:w,height:h,detail:t,shape}=part;
  const flat=part.process==='cnc'||topView;
  const sx=flat?1:.86, sy=flat?0:.42, wy=flat?1:.63, wx=flat?0:.39, hz=flat?0:1;
  const scale=Math.min((W-150)/(sx*l+wx*w),(H-120)/(sy*l+wy*w+hz*h));
  const cx=W/2-(sx*l-wx*w)*scale/2,cy=H/2-(sy*l+wy*w-hz*h)*scale/2;
  const at=([x,y,z])=>[cx+(sx*x-wx*y)*scale,cy+(sy*x+wy*y-hz*z)*scale];
  function face(points,fill){
    c.beginPath();
    points.forEach((p,i)=>{const xy=at(p); if(i)c.lineTo(...xy);else c.moveTo(...xy);});
    c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle='#9aebbd';c.lineWidth=1.8;c.stroke();
  }
  const rect=(x0,y0,x1,y1,z)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
  if(!flat){
    face([[l,0,0],[l,w,0],[l,w,h],[l,0,h]],'#337256');
    face([[0,w,0],[l,w,0],[l,w,h],[0,w,h]],'#234f41');
  }
  face(rect(0,0,l,w,h),'#68a883');
  if(shape==='tray'){
    const inner=rect(t,t,l-t,w-t,h);
    face(inner,'#356d54');
    if(!flat){
      const floor=rect(t,t,l-t,w-t,t);
      c.save(); c.clip();
      face(floor,'#235644');
      face([inner[0],inner[1],floor[1],floor[0]],'#39745b');
      face([inner[0],floor[0],floor[3],inner[3]],'#528f6f');
      c.restore();
    }
  }
  if(shape==='panel')for(const p of holes(part)){
    c.beginPath();c.arc(...at([...p,0]),t*scale/2,0,Math.PI*2);
    c.fillStyle='#172824';c.fill();c.stroke();
  }
}





function download(body,type,file){
  const url=URL.createObjectURL(new Blob([body],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=file;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  setStage(3);
  $('feedback').textContent='已导出 '+file;
}

$('brief').addEventListener('submit',e=>{
  e.preventDefault();
  const wish=$('wish').value.trim();
  if(!wish){$('brief-note').textContent='先写一句你想制造的东西。';$('wish').focus();return;}
  const process=$('brief').elements.process.value;
  const shape=process==='cnc'?(/四孔|4\s*孔/.test(wish)?'panel':'outline'):(/盒|tray|case/i.test(wish)?'tray':'solid');
  const base=process==='cnc'?examples.panel:examples.tray;
  const dims=wish.match(/(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)(?:\s*[×xX*]\s*(\d+(?:\.\d+)?))?/);
  const detail=wish.match(/(?:壁厚|孔径)\s*(\d+(?:\.\d+)?)/);
  const title={tray:'开口收纳盒',solid:'实心矩形板',panel:'四孔安装面板',outline:'矩形切割面板'}[shape];
  part={...base,wish,process,shape,title,
    length:dims?Number(dims[1]):base.length,width:dims?Number(dims[2]):base.width,
    height:dims?.[3]?Number(dims[3]):(shape==='solid'?4:base.height),
    detail:detail?Number(detail[1]):base.detail,
    material:materials[process].find(m=>wish.toUpperCase().includes(m))||base.material};
  topView=false;syncView();
  $('feedback').textContent='';
  $('brief-note').textContent='已套用「'+title+'」模板。请核对规格区的尺寸和材料。';
  setStage(2);
  sync();
});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>{
  const p=examples[button.dataset.example];
  $('wish').value=p.wish;$('brief').elements.process.value=p.process;
  $('brief').requestSubmit();
}));
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',e=>{
  const {name,value,valueAsNumber}=e.target;
  if(!name)return;
  part[name]=name==='material'?value:valueAsNumber;
  $('feedback').textContent='';
  setStage(2);render();
});
function syncView(){
  $('view').hidden=part.process==='cnc';
  $('view').setAttribute('aria-pressed',topView);
  $('view').textContent=topView?'切换轴测图':'切换俯视图';
}
$('view').addEventListener('click',()=>{topView=!topView;syncView();draw(validate(part));});
$('geometry').addEventListener('click',()=>{
  if(validate(part))return;
  if(part.process==='print')download(stl(part),'model/stl','human-harness-part.stl');
  else download(svg(part),'image/svg+xml','human-harness-profile.svg');
});
$('job').addEventListener('click',()=>{
  if(validate(part))return;
  const geometry=part.process==='print'?'human-harness-part.stl':'human-harness-profile.svg';
  const {length,width,height,detail,process,shape,material,title,wish}=part;
  const features=shape==='tray'?{wall_thickness:detail}:shape==='panel'?{hole_diameter:detail,hole_centers:holes(part)}:{};
  const packet={schema:'human-harness/manufacturing-job/v1',status:'design_review',unit:'mm',process,shape,title,wish,
    material,dimensions:{length,width,height},features,geometry};
  download(JSON.stringify(packet,null,2),'application/json','human-harness-job.json');
});
syncView();sync();
