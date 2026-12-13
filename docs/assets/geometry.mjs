export function validate(p){
  if (![p.length,p.width,p.height,p.detail].every(Number.isFinite)) return '请填写完整尺寸。';
  if (p.length<10 || p.width<10 || p.length>1000 || p.width>1000 || p.height<1 || p.height>500)
    return '长宽须在 10–1000 mm，高度或板厚须在 1–500 mm。';
  if (p.shape==='tray' && (p.detail<0.8 || p.detail*2>=Math.min(p.length,p.width) || p.detail>=p.height))
    return '壁厚至少 0.8 mm，且要为盒内留出空间。';
  if (p.shape==='panel' && (p.detail<0.8 || p.detail>=Math.min(p.length,p.width)/4))
    return '孔径至少 0.8 mm，并须小于板材短边的四分之一。';
  return '';
}

export function holes(p){
  const inset=Math.min(p.length,p.width)*0.17;
  return [[inset,inset],[p.length-inset,inset],[inset,p.width-inset],[p.length-inset,p.width-inset]];
}

export function stl(p){
  const t=p.detail,l=p.length,w=p.width,h=p.height;
  const tray=p.shape==='tray';
  const X=tray?[0,t,l-t,l]:[0,l],Y=tray?[0,t,w-t,w]:[0,w],Z=tray?[0,t,h]:[0,h];
  const solid=(x,y,z)=>x>=0&&x<X.length-1&&y>=0&&y<Y.length-1&&z>=0&&z<Z.length-1&&!(tray&&x===1&&y===1&&z===1);
  const lines=['solid human_harness'];
  for(let x=0;x<X.length-1;x++)for(let y=0;y<Y.length-1;y++)for(let z=0;z<Z.length-1;z++){
    if(!solid(x,y,z))continue;
    const a=[X[x],Y[y],Z[z]],b=[X[x+1],Y[y],Z[z]],c=[X[x+1],Y[y+1],Z[z]],d=[X[x],Y[y+1],Z[z]];
    const [A,B,C,D]=[a,b,c,d].map(([i,j])=>[i,j,Z[z+1]]);
    for(const [exists,n,q] of [
      [solid(x-1,y,z),'-1 0 0',[a,A,D,d]],[solid(x+1,y,z),'1 0 0',[b,c,C,B]],
      [solid(x,y-1,z),'0 -1 0',[a,b,B,A]],[solid(x,y+1,z),'0 1 0',[d,D,C,c]],
      [solid(x,y,z-1),'0 0 -1',[a,d,c,b]],[solid(x,y,z+1),'0 0 1',[A,B,C,D]]
    ]){
      if(exists)continue;
      for(const tri of [[q[0],q[1],q[2]],[q[0],q[2],q[3]]]){
        lines.push('  facet normal '+n,'    outer loop',...tri.map(v=>'      vertex '+v.join(' ')),'    endloop','  endfacet');
      }
    }
  }
  return lines.concat('endsolid human_harness','').join('\n');
}

export function svg(p){
  const {length:l,width:w}=p;
  const circles=p.shape==='panel'?holes(p).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${p.detail/2}"/>`).join(''):'';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${l}mm" height="${w}mm" viewBox="0 0 ${l} ${w}"><g fill="none" stroke="black" stroke-width="0.1"><path d="M0 0H${l}V${w}H0Z"/>${circles}</g></svg>`;
}
