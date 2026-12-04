import {guidedProfiles} from './planner.mjs';

export function mountConnections(parts,detail,tr){
  const root=document.getElementById('pair-map');
  const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
  const button=(text,fn,cls='')=>Object.assign(el('button',text,cls),{type:'button',onclick:fn});
  const index=new Map(parts.map(p=>[p.id,p]));
  const profiles=guidedProfiles();
  const label={BME280:tr('Temperature · humidity · pressure','温度 · 湿度 · 气压'),SHT31:tr('Temperature · humidity','温度 · 湿度'),BH1750:tr('Ambient light','环境光照度')};
  const guidedLeft=profiles.sensors.map(d=>({row:index.get(d.id),name:d.name,sub:label[d.name]})).filter(n=>n.row);
  const guidedRight=profiles.boards.map(b=>({row:index.get(b.host),name:b.name.replace(' (RP2040)',''),sub:b.pins.slice(2).join(' / ')})).filter(n=>n.row);
  const common=(l,r)=>l.row.client.filter(b=>r.row.host.includes(b));
  const catalogNode=row=>({row,name:row.id,sub:row.category.toUpperCase()});
  let left,right,li=0,ri=0,focus=null,page=0,peers=[],asHost=false;
  const head=el('div','','map-head'),title=el('h3'),sub=el('p'),titles=el('div'),controls=el('div','','map-controls');
  titles.append(title,sub);head.append(titles,controls);
  const labels=el('div','','map-labels'),lc=el('span'),rc=el('span');labels.append(lc,rc);
  const graph=el('div','','map-graph'),colL=el('div','','map-col'),colR=el('div','','map-col');
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('aria-hidden','true');graph.append(svg,colL,colR);
  const foot=el('div','','map-foot'),summary=el('div'),actions=el('div','','map-actions');
  summary.setAttribute('aria-live','polite');foot.append(summary,actions);root.append(head,labels,graph,foot);root.hidden=false;
  function draw(){
    svg.replaceChildren();const box=graph.getBoundingClientRect();
    left.forEach((l,i)=>right.forEach((r,j)=>{
      if(!common(l,r).length)return;
      const a=colL.children[i].getBoundingClientRect(),b=colR.children[j].getBoundingClientRect();
      const x=a.right-box.left,y=a.top+a.height/2-box.top,u=b.left-box.left,v=b.top+b.height/2-box.top;
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d','M '+x+' '+y+' C '+(x+(u-x)*.50)+' '+y+' '+(u-(u-x)*.50)+' '+v+' '+u+' '+v);
      if(i===li&&j===ri)path.classList.add('wire-active');svg.append(path);
    }));
    if(svg.querySelector('.wire-active'))svg.append(svg.querySelector('.wire-active'));
  }
  function select(side,i){
    if(side==='left'){li=i;if(!right[ri]||!common(left[i],right[ri]).length)ri=right.findIndex(r=>common(left[i],r).length)}
    else{ri=i;if(!left[li]||!common(left[li],right[i]).length)li=left.findIndex(l=>common(l,right[i]).length)}
    update();
  }
  function update(){
    [...colL.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===li)));
    [...colR.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===ri)));
    draw();actions.replaceChildren();const l=left[li],r=right[ri];summary.replaceChildren();
    if(!l||!r){summary.textContent=tr('No matching bus partner in the directory.','目录中没有匹配此总线的器件。');return}
    const bus=common(l,r).join(' / ').toUpperCase().replace('I2C','I²C');
    summary.append(el('strong',l.name+' ↔ '+r.name),el('small',focus?tr('Shared bus · ','共同总线 · ')+bus+tr(' · check pinout and voltage',' · 需核对引脚和电压'):tr('Guided build · ','可生成接线与程序 · ')+bus));
    actions.append(button(focus?tr('Peripheral guide','外设指南'):tr('Sensor guide','传感器指南'),()=>detail(l.row),'map-secondary'));
    if(focus)actions.append(button(tr('Controller guide','查看控制器指南'),()=>detail(r.row),'map-secondary'));
    else actions.append(button(tr('Plan this pair →','用此组合规划 →'),()=>{
      const goals={BH1750:tr('Measure ambient light','我想测环境光照度'),BME280:tr('Measure temperature, humidity and air pressure','我想测环境温度、湿度和气压'),SHT31:tr('Measure temperature and humidity','我想测环境温湿度')};
      document.getElementById('build-goal').value=goals[l.name];
      document.getElementById('build-stock').value=r.name+', '+l.name;
      location.hash='build';document.getElementById('build-form').requestSubmit();
    },'map-primary'));
  }
  function render(){
    controls.replaceChildren();
    title.textContent=focus?tr('Bus connections','总线关系'):tr('Board & sensor pairings','主板与传感器搭配');
    sub.textContent=focus?focus.id+' · '+peers.length+tr(' matching devices',' 个接口匹配器件'):tr('Select a sensor and a board to trace their connection.','点选两侧器件，查看它们之间的连接。');
    lc.textContent=focus?tr('Peripheral','外设'):tr('Sensor','传感器');rc.textContent=focus?tr('Bus controller','总线控制器'):tr('Host board','主板');
    if(focus){
      const slice=peers.slice(page*4,page*4+4).map(catalogNode);
      left=asHost?slice:[catalogNode(focus)];right=asHost?[catalogNode(focus)]:slice;
      if(peers.length>4){
        const prev=button('←',()=>{page--;render()}),next=button('→',()=>{page++;render()});
        prev.ariaLabel=tr('Previous matches','上一组搭配');next.ariaLabel=tr('Next matches','下一组搭配');
        prev.disabled=!page;next.disabled=(page+1)*4>=peers.length;controls.append(prev,el('span',(page+1)+' / '+Math.ceil(peers.length/4)),next);
      }
      controls.append(button(tr('Guided pairs','返回主板搭配'),()=>{focus=null;render()}));
    }else{left=guidedLeft;right=guidedRight}
    li=0;ri=0;
    for(const [nodes,col,side] of [[left,colL,'left'],[right,colR,'right']]){
      col.replaceChildren(...nodes.map((n,i)=>{
        const b=button('',()=>select(side,i),'map-node');
        b.append(el('b',n.name),el('small',n.sub));return b;
      }));
    }
    update();
  }
  new ResizeObserver(draw).observe(graph);render();
  return (row,host)=>{
    focus=row;asHost=host;page=0;
    peers=parts.filter(p=>p.id!==row.id&&(host?p.client.some(b=>row.host.includes(b)):p.host.some(b=>row.client.includes(b))));
    render();root.scrollIntoView({block:'start'});title.tabIndex=-1;title.focus({preventScroll:true});
  };
}
