export const lampPrompt='若图片或需求是台灯、床头灯，改为只返回 {"wish":"说明观察到的外形和估算依据","stock":"","lamp":{"bottom":180,"top":120,"shadeHeight":140,"wall":1.6,"base":100,"neck":35,"baseHeight":160,"bore":10,"form":"花瓶"}}。按照片估算实际比例，单位 mm。灯罩下口 bottom 和上口 top 直径 50–300，罩高 shadeHeight 40–300，径向壁厚 wall 1.2–4，底座最大直径 base 50–220，颈部直径 neck 24–base，座高 baseHeight 40–350，中心通孔直径 bore 6–18。form 仅花瓶或直筒，直筒 neck=base。只设计外观件。';
export const lampFields={bottom:['罩底直径',50,300],top:['罩顶直径',50,300],shadeHeight:['罩高',40,300],wall:['径向壁厚',1.2,4],base:['座径',50,220],neck:['颈径',24,220],baseHeight:['座高',40,350],bore:['通孔直径',6,18]};
export function validateLamp(input){
  const result={form:input?.form};
  if(!['直筒','花瓶'].includes(result.form))throw Error('不支持的底座');
  for(const [key,[name,min,max]] of Object.entries(lampFields)){
    const value=input[key];
    if(!Number.isFinite(value)||value<min||value>max)throw Error(name+'应为 '+min+'–'+max+' mm');
    result[key]=+value.toFixed(2);
  }
  if(result.neck>result.base)throw Error('颈径超过座径');
  if(result.form==='直筒')result.neck=result.base;
  return result;
}
function sections(p){
  const b=p.bottom/2,t=p.top/2,h=p.shadeHeight,w=p.wall;
  const r=p.base/2,n=p.neck/2,H=p.baseHeight,a=p.bore/2;
  const body=[[r,0]];
  if(p.form==='花瓶'){
    body[0][0]=r*.82;
    const anchors=[[.82*r,.04],[.72*r,.09],[r,.29],[n,.76],[n,.87],[n+.18*(r-n),.95],[n,1]];
    for(const [radius,z] of anchors){
      const [last,y]=body.at(-1);
      for(let i=1;i<=12;i++){
        const u=i/12;
        body.push([last+(radius-last)*u*u*(3-2*u),y+(H*z-y)*u]);
      }
    }
  }else body.push([r,H]);
  return [[[b,0],[t,h],[t-w,h],[b-w,0]],[...body,[a,H],[a,0]]];
}
const round=x=>+x.toFixed(5);
function turn(profile,name){
  const rings=profile.map(([r,z])=>Array.from({length:96},(_,i)=>[round(r*Math.cos(i*Math.PI/48)),round(r*Math.sin(i*Math.PI/48)),round(z)]));
  const lines=['solid '+name];
  function face(a,b,c){
    const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((q,i)=>q-a[i]);
    const normal=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...normal);
    if(!len)throw Error('轮廓退化，请调整尺寸');
    lines.push('facet normal '+normal.map(q=>round(q/len)).join(' '),'outer loop',...[a,b,c].map(p=>'vertex '+p.join(' ')),'endloop','endfacet');
  }
  for(const [k,row] of rings.entries()){
    const next=rings[(k+1)%rings.length];
    for(let i=0;i<96;i++){
      const j=(i+1)%96;
      face(row[i],row[j],next[j]);face(row[i],next[j],next[i]);
    }
  }
  return lines.concat('endsolid '+name).join('\n');
}
export function lampDrawing(p){
  const [shade,base]=sections(p);
  const scale=Math.min(315/Math.max(p.top,p.bottom,p.base),400/(p.shadeHeight+p.baseHeight));
  function outline(poly,y){
    return [-1,1].map(d=>'<polygon points="'+poly.map(([x,z])=>[round(195+d*x*scale),round(y-z*scale)].join(',')).join(' ')+'"/>').join('');
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 510"><rect width="680" height="510" fill="white"/><g fill="#eee" stroke="black" stroke-width="1.5">'+outline(shade,45+p.shadeHeight*scale)+outline(base,470)+'<path d="M195 20V490" stroke-dasharray="10 4 2 4"/></g><g font-family="sans-serif" font-size="18" font-weight="600">'+
    ['HH / 01   ·   轴向剖面   /   mm','灯罩   Ø'+p.top+' → Ø'+p.bottom,'罩高   '+p.shadeHeight+'   /   径向壁厚   '+p.wall,'底座   '+p.form+'   Ø'+p.base,'座高   '+p.baseHeight+'   /   颈径   Ø'+p.neck,'中心通孔   Ø'+p.bore,'外形样件   ·   未含连接件'].map((s,i)=>'<text x="380" y="'+(64+i*61)+'">'+s+'</text>').join('')+'</g></svg>';
}
export function lampBundle(input,wish){
  const p=validateLamp(input),[shade,base]=sections(p);
  return {'lamp-shade.stl':turn(shade,'shade'),'lamp-base.stl':turn(base,'base'),'section.svg':lampDrawing(p),
    'manufacturing.json':JSON.stringify({schema:'human-harness/lamp-shell/v1',units:'mm',wish,lamp:p},null,2),
    'README.txt':'单位 mm。外形样件，按照片估算。灯罩上下开口，底座中心贯通。未含灯架、紧固件、光源与电路，不能直接作为完整灯具装配。\n'+wish};
}
