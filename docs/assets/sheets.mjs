import {holes,validate} from './geometry.mjs';

const ink='#000';
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const n=v=>String(+v.toFixed(6));
const text=(x,y,s,size=18,anchor='start',color=ink,bold=400)=>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size+1}" fill="${color}" font-weight="${bold>=600?700:600}">${esc(s)}</text>`;
const path=(d,color=ink,width=2,extra='')=>`<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${extra}/>`;
const rect=(x,y,w,h,fill='none',stroke=ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${stroke}" stroke-width="2" fill="${fill}"/>`;
const dot=(x,y,r,fill='white',stroke=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
function sheet(id,title,body,material,notice){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1400 990" font-family="Arial, Microsoft YaHei UI, Microsoft YaHei, sans-serif">
<title>${esc(title)}</title><defs>
<marker id="tip" viewBox="0 0 12 6" markerWidth="12" markerHeight="6" refX="12" refY="3" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path fill="${ink}" d="M0 0L12 3L0 6Z"/></marker>
<pattern id="hatch" patternUnits="userSpaceOnUse" width="9" height="9"><path d="M0 9L9 0" stroke="${ink}"/></pattern>
</defs>
${rect(0,0,1400,990,'white','white')}${rect(24,24,1352,942)}
${text(55,78,'Human Harness',23,'start',ink,700)}
${text(1350,78,'图号    '+id,20,'end',ink)}
${path('M24 106H1376M24 852H1376M800 852V966M1160 852V966')}
${body}
${text(54,897,title,27,'start',ink,700)}${text(54,938,notice,17,'start',ink)}
${text(825,897,material,19,'start',ink,600)}${text(825,937,'Human Harness    /    设计图',17,'start',ink)}
${text(1184,897,id,22,'start',ink,700)}${text(1184,937,'A3     ·     NTS',16)}
</svg>`;
}
function dim(x,y,length,value,offset,vertical=false){
  const sign=Math.sign(offset);
  const arrows='marker-start="url(#tip)" marker-end="url(#tip)"';
  const short=length<Math.max(64,String(value).length*12);
  const end='marker-end="url(#tip)"';
  const dimension=short
    ? path('M-19 0H0',ink,1.3,end)+path(`M${length+19} 0H${length}`,ink,1.3,end)
    : path(`M0 0H${length}`,ink,1.3,arrows);
  return `<g transform="translate(${x} ${y}) rotate(${vertical?90:0})">
    ${path(`M0 ${sign*4}V${offset+sign*7} M${length} ${sign*4}V${offset+sign*7}`,ink,1)}
    <g transform="translate(0 ${offset})">${dimension}
    ${text(length/2,-8,value,19,'middle',ink,600)}</g></g>`;
}
function table(rows){
  return path('M928 106V852',ink,1.5)+rows.map(([a,b],i)=>{
    const y=151+i*68;
    return text(948,y,a,17,'start',ink)+text(1356,y,b,String(b).length>22?16:19,'end',ink,600)+path('M948 '+(y+21)+'H1356',ink,0.8);
  }).join('');
}

export function partSheet(p){
  if(validate(p))throw new Error(validate(p));
  const {length:l,width:w,height:h,detail:t,shape}=p;
  const panel=shape==='panel',tray=shape==='tray',cnc=p.process==='cnc';
  const scale=Math.min(620/l,340/w),L=scale*l,W=scale*w;
  const x=480-L/2,y=363-W/2;
  let body=text(54,143,'俯视图',18,'start',ink,700)+rect(x,y,L,W)+dim(x,y,L,l,-48)+dim(x,y,W,w,80,true);
  const rows=[['材料',p.material],['外形尺寸 / mm',[l,w,h].join(' × ')], [cnc?'板厚':'总高',h+' mm']];
  if(panel){
    const centers=holes(p),[a,b]=centers[0];
    for(const [u,v] of centers){
      const X=x+u*scale,Y=y+v*scale,r=t*scale/2,m=r+6;
      body+=dot(X,Y,r)+path(`M${X-m} ${Y}h${2*m}M${X} ${Y-m}v${2*m}`,ink,1);
    }
    body+=dim(x+a*scale,y+W-b*scale,(l-2*a)*scale,n(l-2*a),53+b*scale)
      +dim(x+L-a*scale,y+b*scale,(w-2*b)*scale,n(w-2*b),-54-a*scale,true);
    const X=x+(l-a)*scale,Y=y+b*scale;
    body+=path(`M${X+t*scale/2} ${Y}L${x+L+16} ${y-15}H900`,ink,1.3,'marker-start="url(#tip)"')
      +text(902,y-23,'4 × Ø'+t,17,'end',ink,600);
    rows.push(['通孔','4 × Ø'+t+' mm'],['孔距 X / Y',n(l-2*a)+' / '+n(w-2*b)],['孔心距邻边 X / Y',n(a)+' / '+n(b)],['坐标原点','左上角 · X 向右 / Y 向下']);
    centers.forEach(([u,v],i)=>rows.push(['孔心 '+(i+1)+'   (X, Y)',n(u)+', '+n(v)]));
  }
  if(tray){
    const T=t*scale;
    body+=rect(x+T,y+T,L-2*T,W-2*T)+path(`M${x-22} 363H${x+L+22}`,ink,1.4,'stroke-dasharray="18 5 3 5"')
      +text(x-24,355,'A',17,'end')+text(x+L+24,355,'A',17);
    rows.push(['四侧壁厚',t+' mm'],['底厚',t+' mm'],['内腔长 × 宽',n(l-2*t)+' × '+n(w-2*t)],['内腔深度',n(h-t)+' mm'],['开口','顶部 · 无盖']);
  }
  const s=Math.min(620/l,138/h),A=l*s,H=h*s,T=t*s,X=480-A/2,Y=731-H/2;
  body+=text(54,642,tray?'A–A 剖视图':'正视图',18,'start',ink,700);
  if(tray){
    body+=`<path d="M${X} ${Y}h${T}v${H-T}h${A-2*T}v${T-H}h${T}v${H}h${-A}Z" fill="url(#hatch)" stroke="${ink}" stroke-width="2"/>`
      +dim(X,Y,T,t,-31)+dim(X+A,Y+H-T,T,t,-48,true);
  }else{
    body+=rect(X,Y,A,H);
    if(panel)for(const u of [holes(p)[0][0],holes(p)[1][0]])for(const edge of [-1,1])
      body+=path(`M${X+(u+edge*t/2)*s} ${Y}v${H}`,ink,1,'stroke-dasharray="5 3"');
  }
  body+=dim(X,Y,H,h,52,true)+table(rows);
  return sheet(cnc?'CNC-01':'3DP-01',cnc?'CNC · '+(panel?'四孔安装面板':'矩形面板'):'3D 打印 · '+(tray?'开口外壳':'实心板'),
    body,'材料   /   '+p.material,'尺寸单位   mm     /     数量   1 件');
}

export function circuitSheet(hw,cable={}){
  const rows=[['主板 U1',hw.board.name],['接口','I²C   /   3.3 V'],['串口','115200 baud']];
  let body=text(55,150,'I²C 总线接线图',20,'start',ink,700);
  hw.chosen.forEach((d,i)=>{
    const y=hw.chosen.length===1?245:185+210*i;
    body+=rect(62,y,265,188,'white')+rect(620,y,265,188,'white')
      +text(82,y+32,'U1   /   '+hw.board.key.toUpperCase(),19,'start',ink,700)
      +text(640,y+32,'U'+(i+2)+'   /   '+d.name,19,'start',ink,700);
    d.pins.forEach((pin,j)=>{
      const Y=y+62+j*34,c=ink;
      body+=text(299,Y+6,hw.board.pins[j],18,'end')+text(650,Y+6,pin)
        +path('M327 '+Y+'H620',c,2.5)+dot(327,Y,4,c,c)+dot(620,Y,4,c,c)
        +text(474,Y-7,['3V3','GND','SDA','SCL'][j],16,'middle',c,700);
    });
    rows.push(['U'+(i+2)+'   '+d.name,d.addr.map(a=>'0x'+a.toString(16).toUpperCase()).join(' / ')]);
  });
  if(hw.chosen.length<3){
    body+=text(62,hw.chosen.length===1?550:627,'元件明细',19,'start',ink,700);
    const items=[hw.board.name,...hw.chosen.map(d=>d.name)];
    items.forEach((name,i)=>{
      const y=hw.chosen.length===1?610+59*i:675+44*i;
      body+=path('M62 '+(y-30)+'H885',ink,1)+text(72,y,'U'+(i+1))+text(160,y,name)
        +text(873,y,'× 1',18,'end');
    });
    if(cable.length){
      const y=hw.chosen.length===1?728:807,count=4*hw.chosen.length;
      body+=path('M62 '+(y-30)+'H885',ink,1)+text(72,y,'W1')+text(160,y,'连接线    '+count+' × '+cable.length+' mm')
        +text(873,y,'合计   '+n(count*Number(cable.length))+' mm',18,'end');
    }
  }
  rows.push(['地址格式','I²C  7 bit']);
  if(cable.material) rows.push(['导体材料',cable.material]);
  if(cable.gauge) rows.push(['导线规格',cable.gauge]);
  if(cable.length) rows.push(['单根裁线长度',cable.length+' mm']);
  rows.push(['接线支路',hw.chosen.length+' × 4 芯']);
  return sheet('ELE-01','电子硬件 · 模块接线图',body+table(rows),'模块数   /   '+(hw.chosen.length+1),'供电   3.3 V     /     共地     /     SDA、SCL 共用总线');
}
