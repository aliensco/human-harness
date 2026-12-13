import {boardName,boardPackage,boardDrawing,timing} from './lamp-board.mjs';
import {t,locale} from './i18n.mjs';
const $=id=>document.getElementById(id);
const finishes={'胡桃木':['#372116','#966445','#462618'],'白蜡木':['#846042','#e5bf91','#966643'],'炭黑':['#111216','#545456','#141518'],'奶白':['#827d71','#fffaeb','#a6a398']};
const forms=['圆顶','圆筒','锥台'];
const bounds={diameter:[60,300],height:[90,500],kelvin:[1800,6500],brightness:[1,100],x:[0,100],y:[0,100],span:[4,65]};
export function parseLamp(reply){
  const data=JSON.parse(reply.replace(/^\x60{3}(?:json)?|\x60{3}$/gi,''));
  const str=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n;
  if(!data||!forms.includes(data.shape)||!Object.hasOwn(finishes,data.finish)||
    Object.entries(bounds).some(([k,[a,b]])=>!Number.isFinite(data[k])||data[k]<a||data[k]>b)||
    !['basis','pcb','reply'].every(k=>str(data[k],900))||!Array.isArray(data.features)||
    !data.features.length||data.features.length>6||!data.features.every(s=>str(s,120)))throw Error('模型返回的灯具参数不完整，请重试');
  data.timerMinutes=timing(data);
  return Object.fromEntries(['timerMinutes',...Object.keys(bounds),'shape','finish','features','basis','pcb','reply'].map(k=>[k,data[k]]));
}
export function localLamp(text,previous){
  const p={diameter:120,height:190,shape:'圆顶',finish:'胡桃木',brightness:65,kelvin:2700,x:50,y:80,span:25,
    features:['触摸开关','长按调光','30 分钟定时熄灯'],basis:'桌面概念方案，预留圆形底座空间。',...previous};
  for(const [key,rx] of Object.entries({diameter:/(?:直径|灯宽|宽度)\D{0,5}(\d+)\s*(厘米|cm|公分)?/i,height:/(?:灯高|高度|总高|高)\D{0,5}(\d+)\s*(厘米|cm|公分)?/i,kelvin:/(\d{4})\s*K/i,brightness:/(\d+)\s*%/})){
    const m=text.match(rx);if(m)p[key]=Number(m[1])*(m[2]?10:1);
  }
  p.shape=forms.find(v=>text.includes(v))||p.shape;
  p.finish=Object.keys(finishes).find(v=>text.includes(v))||p.finish;
  if(/取消定时|去掉定时/.test(text))p.features=p.features.filter(s=>!s.includes('定时'));
  const time=text.match(/(\d+)\s*分钟/);
  if(time)p.features=[...p.features.filter(s=>!s.includes('定时')),time[1]+' 分钟定时熄灯'];
  p.timerMinutes=timing({features:p.features});
  p.pcb=boardName;
  if(previous&&JSON.stringify(p)===JSON.stringify(previous))throw Error('本地可改直径、高度、形状、表面、色温、亮度和定时。更多需求请连接模型。');
  p.reply=p.finish+'底座搭配'+p.shape+'漫射罩，直径 '+p.diameter+' mm，高 '+p.height+' mm，'+p.kelvin+' K。'+p.features.join('、')+'。';
  return parseLamp(JSON.stringify(p));
}

function draw(canvas,p,scene,on){
  const c=canvas.getContext('2d');
  const w=canvas.width=1280,h=canvas.height=scene?Math.round(w*scene.height/scene.width):940;
  const gradient=(x,y,x2,y2,colors)=>{
    const g=c.createLinearGradient(x,y,x2,y2);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  };
  const glow=(x,y,rx,ry,color)=>{
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  if(scene)c.drawImage(scene,0,0,w,h);
  else{
    c.fillStyle=gradient(0,0,w,h,['#161a20','#39302c','#201f22']);c.fillRect(0,0,w,h);
    c.fillStyle=gradient(0,h*.66,0,h,['#524036','#231e1b']);c.fillRect(0,h*.66,w,h*.34);
    for(let i=0;i<280;i++){c.fillStyle='rgba(0,0,0,.08)';c.fillRect(0,h*.66+i*1.2,w,Math.sin(i*13)*1.5);}
  }
  const scale=scene?w*p.span/100/p.diameter:Math.min(h*.68/p.height,w*.64/p.diameter);
  c.translate(scene?p.x*w/100:w/2,scene?p.y*h/100:h*.82);c.scale(scale,scale);
  const d=p.diameter,r=d/2,H=p.height,b=Math.min(H*.13,d*.18),s=Math.min(H*.47,d*.55);
  const heat=Math.min(1,(p.kelvin-1800)/4600);
  const light='rgb(255,'+Math.round(162+93*heat)+','+Math.round(65+190*heat)+')';
  c.save();c.globalAlpha=on?p.brightness/120:0;c.globalCompositeOperation='screen';
  glow(0,-H+s*.5,d*1.7,d*1.45,light);glow(0,0,d*1.75,d*.43,light);c.restore();
  glow(0,1,d*.72,d*.135,'#000d');
  const cylinder=(radius,base,height,colors)=>{
    c.fillStyle=gradient(-radius,0,radius,0,colors);c.beginPath();
    c.ellipse(0,base,radius,radius*.14,0,0,Math.PI);
    c.lineTo(-radius,base-height);c.ellipse(0,base-height,radius,radius*.14,0,Math.PI,Math.PI*2);c.fill();
    c.fillStyle=colors[1];c.beginPath();c.ellipse(0,base-height,radius,radius*.14,0,0,Math.PI*2);c.fill();
  };
  cylinder(.62*r,0,b,finishes[p.finish]);
  cylinder(.105*r,-b,H-s-b+2,['#53351d','#ffdfa3','#785535']);
  c.beginPath();c.moveTo(-r,-H+s);
  if(p.shape==='圆顶')c.bezierCurveTo(-r,-H-s/3,r,-H-s/3,r,-H+s);
  else{
    const top=p.shape==='圆筒'?r:r*.62;
    c.lineTo(-top,-H+top*.09);c.ellipse(0,-H+top*.09,top,top*.09,0,Math.PI,2*Math.PI);c.lineTo(r,-H+s);
  }
  c.ellipse(0,-H+s,r,r*.09,0,0,Math.PI);c.closePath();
  c.fillStyle=gradient(-r,0,r,0,['#9e9487','#eee6d9','#867f78']);c.fill();
  if(on){
    c.save();c.clip();c.fillStyle=light;c.globalAlpha=.35+p.brightness/200;c.fill();
    c.globalAlpha=p.brightness/100;glow(0,-H+s*.73,d*.68,s*1.2,'#fffef5');c.restore();
  }
  c.strokeStyle='#ffffff66';c.lineWidth=1/scale;c.stroke();
}

async function photo(file){
  if(file.size>16*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('请选择 16 MB 以内的 JPG、PNG 或 WebP 图片');
  const bitmap=await createImageBitmap(file);
  const c=document.createElement('canvas'),k=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
  c.width=bitmap.width*k;c.height=bitmap.height*k;
  if(c.height>c.width*2.5||c.width>c.height*3){bitmap.close();throw Error('请用普通横图或竖图');}
  c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
  return c;
}

export function lampChat(getConfig,addBubble){
  let pictures=[],versions=[],index=-1,studio=false,on=true,active=false;
  const tab=document.querySelector('[data-tab=lamp]'),canvas=$('lamp-scene'),input=$('room-files');
  const current=()=>versions[index];
  const save=()=>{try{localStorage.setItem('hh-lamp',JSON.stringify({index,versions:versions.map(({p})=>p)}));}catch{}};
  function refresh(){
    const {p,scene}=current();
    draw(canvas,p,!studio&&scene,on);
    $('lamp-size').textContent=t(p.finish)+'  /  '+t(p.shape)+'     Ø '+p.diameter+' × '+p.height+' mm     '+p.kelvin+' K  ·  '+p.brightness+'%';
    $('lamp-version').textContent='V'+(index+1)+'  /  '+versions.length+'  ·  '+t('概念效果图');
    $('lamp-basis').textContent=t(p.basis)+(scene&&!studio?'  拖动灯具调整摆放。':'');
    $('lamp-features').replaceChildren(...p.features.map(s=>{const li=document.createElement('li');li.textContent=t(s);return li;}));
    $('lamp-pcb').textContent=boardName+' · USB-C 5 V · XIAO ESP32-S3';
    $('lamp-board').replaceChildren(new DOMParser().parseFromString(boardDrawing(),'image/svg+xml').documentElement);
    $('lamp-fit').textContent=(p.diameter*.62<Math.hypot(36,26)+4?'底座空间不足，建议灯罩直径至少 79 mm。 ':'')+
      '外接单色灯板 · 触摸开关 / 长按调光 · '+(timing(p)?timing(p)+' min':'无定时');
    $('power').textContent=t(on?'关灯':'开灯');
    $('studio').hidden=!scene;$('studio').textContent=t(studio?'床头场景':'产品视图');
    $('lamp-back').disabled=index===0;$('lamp-next').disabled=index===versions.length-1;
    $('lamp-result').textContent='';tab.hidden=false;
  }
  try{
    const data=JSON.parse(localStorage.getItem('hh-lamp'));
    if(data?.versions?.[data.index]){
      versions=data.versions.map(v=>({p:parseLamp(JSON.stringify(v))}));index=data.index;refresh();
    }
  }catch{versions=[];index=-1;}
  document.addEventListener('hh-language',()=>{if(current())refresh();});
  tab.addEventListener('click',()=>{active=true;});
  $('chat-clear').addEventListener('click',()=>{active=false;pictures=[];thumbnails();for(const v of versions)v.scene=null;if(current()){refresh();if(!$('lamp').hidden)document.querySelector('[data-tab=overview]').click();}});
  $('chat-example').addEventListener('click',()=>{active=false;});
  for(const b of document.querySelectorAll('[data-prompt]'))b.addEventListener('click',()=>{active=false;});
  $('power').onclick=()=>{on=!on;refresh();};
  $('studio').onclick=()=>{studio=!studio;refresh();};
  $('lamp-back').onclick=()=>{index--;refresh();save();};
  $('lamp-next').onclick=()=>{index++;refresh();save();};
  canvas.onpointerdown=e=>{if(!studio&&current().scene)canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return;
    const r=canvas.getBoundingClientRect(),p=current().p;
    const pct=n=>Math.max(0,Math.min(100,Math.round(n*100)));
    const ratio=Math.min(r.width/canvas.width,r.height/canvas.height);
    const w=canvas.width*ratio,h=canvas.height*ratio;
    p.x=pct((e.clientX-r.left-(r.width-w)/2)/w);
    p.y=pct((e.clientY-r.top-(r.height-h)/2)/h);
    refresh();
  };
  canvas.onpointerup=save;
  canvas.onpointercancel=save;
  $('lamp-save').onclick=async()=>{
    const {p}=current(),info='直径 '+p.diameter+' mm，高 '+p.height+' mm，'+p.finish+' / '+p.shape+'，'+p.kelvin+' K';
    try{
      const files=boardPackage(p);
      files['START.md']+='\n## 外观 V'+(index+1)+'\n\n'+info+'\n\n'+p.basis;
      files['lamp-preview.jpg']=canvas.toDataURL('image/jpeg',.88);
      files['lamp-design.json']=JSON.stringify(p,null,2);
      const path=await window.harnessDesktop.exportProject(files);
      $('lamp-result').textContent=path||'已取消';
    }catch{$('lamp-result').textContent='导出失败，请重试';}
  };
  function thumbnails(){
    $('room-photos').replaceChildren(...pictures.map((c,i)=>{
      const b=document.createElement('button');b.type='button';b.append(c,' ×');b.title='移除照片';
      b.onclick=()=>{pictures.splice(i,1);thumbnails();};return b;
    }));
    if(pictures.length)$('room-photos').append('发送给所选主模型 · 可写明台面宽度');
  }
  $('attach-room').onclick=()=>input.click();
  input.onchange=async()=>{
    const files=[...input.files];input.value='';
    const send=$('chat-send');
    send.disabled=true;$('attach-room').disabled=true;
    try{
      if(files.length+pictures.length>2)throw Error('最多添加两张床头照片');
      pictures.push(...await Promise.all(files.map(photo)));thumbnails();$('chat-status').textContent='';
    }catch(e){$('chat-status').textContent=e.message;}
    finally{send.disabled=false;$('attach-room').disabled=false;}
  };
  return async text=>{
    const preset=text===t('设计床头灯');
    const lamp=/床头灯|小夜灯|台灯|床头.*灯|灯.*床头|bedside lamp/i.test(text);
    if(!pictures.length&&!preset&&!lamp&&(!active||$('lamp').hidden))return false;
    const config=getConfig(),previous=active?current():null;
    const startIndex=index;
    if(!config&&pictures.length)throw Error('请先在「模型与 API」连接视觉模型，照片已保留。');
    const scene=pictures[0]||previous?.scene;
    let p;
    if(config){
      const profile=config.profiles.find(q=>q.id===config.assignments.lead);
      const {provider,base,key,model}=profile;
      const response=await window.harnessDesktop.chat({agent:'lamp',locale:locale(),model,base,key,
        protocol:['codex','claudeCode'].includes(provider)?provider:provider==='anthropic'?'anthropic':'openai',
        images:pictures.map(c=>c.toDataURL('image/jpeg',.86))},[{role:'user',content:text}],JSON.stringify(previous?.p||{}));
      if(response.error)throw Error(response.error);
      p=parseLamp(response.reply);
    }else p=localLamp(text,previous?.p);
    if(startIndex!==index)throw Error('已切换设计版本，请重新发送');
    addBubble('user',text+(pictures.length?'  ·  '+pictures.length+' 张照片':''));
    addBubble('assistant',p.reply+'\n'+p.basis);
    pictures=[];thumbnails();studio=false;on=true;
    versions=versions.slice(0,index+1).concat({p,scene}).slice(-12);index=versions.length-1;
    refresh();save();tab.click();return true;
  };
}
