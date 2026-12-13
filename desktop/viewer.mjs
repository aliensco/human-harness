import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {holes} from '../docs/assets/geometry.mjs';

function mesh(parent,geometry,color,x=0,y=0,z=0,metalness=.08){
  const material=new T.MeshStandardMaterial({color,metalness,roughness:.56});
  const m=new T.Mesh(geometry,material);
  m.position.set(x,y,z);
  m.castShadow=m.receiveShadow=true;
  parent.add(m);
  return m;
}
const box=(parent,x,y,z,l,h,w,color,metal)=>mesh(parent,new T.BoxGeometry(l,h,w),color,x,y,z,metal);

// Continuous tray profile. Only the preview has softened lips and contact shading.
function trayGeometry(l,w,h,t){
  const b=Math.min(.35,t/5,(h-t)/4,(Math.min(l,w)-2*t)/8);
  const positions=[],colors=[],indices=[];
  const ring=(inset,y,shade)=>{
    const start=positions.length/3;
    const radius=Math.max(.001,Math.min(.85,(Math.min(l,w)-2*inset)/4));
    for(let c=0;c<4;c++){
      const x=(c===0||c===3?1:-1)*(l/2-inset-radius);
      const z=(c<2?1:-1)*(w/2-inset-radius);
      for(let j=0;j<=8;j++){
        const a=(c+j/8)*Math.PI/2;
        positions.push(x+radius*Math.cos(a),y,z+radius*Math.sin(a));
        colors.push(shade,shade,shade);
      }
    }
    return start;
  };
  const outer=ring(b,0,1);
  ring(0,b,1);ring(0,h-b,1);ring(b,h,1);ring(t-b,h,1);
  ring(t,h-b,.97);ring(t,t+b,.53);ring(t+b,t,.46);
  const floor=ring(t+Math.min(4,(Math.min(l,w)-2*t)/4),t,.94);
  for(let j=0;j<36;j++){
    const k=(j+1)%36;
    for(let i=0;i<floor;i+=36)indices.push(i+j,i+j+36,i+k,i+k,i+j+36,i+k+36);
    if(j>0&&j<35) indices.push(outer,j,k,floor,floor+k,floor+j);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  return geo;
}
function finish(body,p){
  const mat=body.material;
  mat.roughness=({PLA:.61,ABS:.42,PETG:.28,'铝板':.32,'胶合板':.8,'亚克力':.13})[p.material];
  mat.vertexColors=!!body.geometry.attributes.color;
  const wood=p.material==='胶合板';
  if(!wood && p.process!=='print')return;
  mat.customProgramCacheKey=()=>wood?'wood':'layers';
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position;');
    shader.fragmentShader='varying vec3 vLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grain=sin(vLocal.z*3.+sin(vLocal.x*.09+vLocal.z*.23)*1.8);
      float lines=vLocal.y*5.;
      float ridge=cos(lines*6.283)*(1.-smoothstep(.18,.6,fwidth(lines)));
      diffuseColor.rgb *= ${wood?'0.92+0.065*grain+0.035*sin(vLocal.z*16.+grain*4.)':'0.985+0.055*ridge'};`);
  };
}

function plate(parent,p) {
  const {length:l,width:w,height:h,detail:t,shape}=p;
  const color={PLA:0x5289dc,PETG:0x168e93,ABS:0x81869b,'铝板':0xb1bdcf,'亚克力':0x65c8db,'胶合板':0xdca770}[p.material];
  if(shape==='tray'){
    const geo=trayGeometry(l,w,h,t).toNonIndexed();
    geo.computeVertexNormals();
    finish(mesh(parent,geo,color),p);
    return;
  }
  {
    const outline=new T.Shape();
    outline.moveTo(-l/2,-w/2);
    outline.lineTo(l/2,-w/2);outline.lineTo(l/2,w/2);outline.lineTo(-l/2,w/2);outline.closePath();
    if(shape==='panel') for(const [x,z] of holes(p)) {
      const hole=new T.Path();
      hole.absarc(x-l/2,w/2-z,t/2,0,Math.PI*2,true);
      outline.holes.push(hole);
    }
    const geo=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false,curveSegments:32});
    geo.rotateX(-Math.PI/2);
    const body=mesh(parent,geo,color,0,0,0,p.material==='铝板'?.5:.04);
    finish(body,p);
    if(p.material==='亚克力') Object.assign(body.material,{transparent:true,opacity:.69,side:T.DoubleSide});
    body.add(new T.LineSegments(new T.EdgesGeometry(geo,25),
      new T.LineBasicMaterial({color:0xe4f2ff,transparent:true,opacity:.34})));
  }

}

// The electronics are illustrative footprints, not fabrication geometry.
function boards(group,hardware){
  const pico=hardware.board.key==='pico', length=pico?51:55,width=pico?21:28;
  const x=-10, gold=0xffc762;
  box(group,x,.8,0,length,1.6,width,pico?0x07885b:0x183745);
  for(const side of [-1,1]) for(let i=0;i<20;i++){
    const u=x+(i-9.5)*2.54;
    mesh(group,new T.CylinderGeometry(.94,.94,.22,12),gold,u,1.65,side*(width/2-1.3),.5);
    mesh(group,new T.CylinderGeometry(.51,.51,.25,12),0x151923,u,1.67,side*(width/2-1.3));
    box(group,u,1.61,side*(width/2-3.3),.19,.04,2.2,0x68cca4);
  }
  box(group,x-length/2+1.8,3.2,0,6,3.2,8,0xe1e6eb,.55);
  box(group,x-length/2-1.24,3.2,0,.2,1.9,6.4,0x20252b);
  box(group,x,2.52,0,pico?8:16,1.8,pico?8:15,pico?0x171c25:0xb7c2cd,.35);
  for(let i=0;i<8;i++){
    box(group,x-12+i*3.1,2,5.8,1.5,.76,.9,0xc7c5ba,.35);
    box(group,x-15+i*1.6,2,-5.8,.8,.74,1.3,0x899a9a,.35);
  }
  box(group,x-16,2.4,0,4,1.6,4,0xc2c9c7);
  mesh(group,new T.CylinderGeometry(1.4,1.4,1,16),0x373a3b,x-16,3.6,0);
  box(group,x+12,2.2,-3,1.6,1,1,0x99ff66).material.emissive.setHex(0x61ef32);
  hardware.chosen.forEach((sensor,j)=>{
    const z=(j-(hardware.chosen.length-1)/2)*19;
    box(group,27,.8,z,15,1.6,16,[0x2666af,0x8439a1,0x117f87][j%3]);
    box(group,28,2.35,z,5,1.5,5,0x222630);
    box(group,28,3.2,z,3,.3,3,sensor.name==='BH1750'?0xbdebc4:0xa6b4be,.4);
    for(const side of [-1,1]){
      mesh(group,new T.CylinderGeometry(1,1,.2,16),gold,32,1.65,z+6*side);
      box(group,26,2,z+5*side,3,.7,1.1,0xcbccc9);
    }
    sensor.pins.forEach((_,i)=>{
      const v=(i-1.5)*2.54;
      box(group,21.2,2,z+v,2,.9,2,gold);
      const curve=new T.CubicBezierCurve3(new T.Vector3(9-i*2.54,1.8,width/2-1.3),
        new T.Vector3(10-i*2,11+j*3,9),new T.Vector3(21,12+j*3,z+v),new T.Vector3(21.2,2.5,z+v));
      mesh(group,new T.TubeGeometry(curve,24,.38,8),[0xff5144,0x1a2029,0x37dfaf,0xffba32][i]);
    });
  });
}

export function createViewer(host) {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();
  const studio=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(studio,.025).texture;
  scene.environmentIntensity=.46;
  studio.dispose();pmrem.dispose();
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.48}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const ortho=new T.OrthographicCamera(-1,1,1,-1,.01,20000);
  const perspective=new T.PerspectiveCamera(33,1,.01,20000);
  let camera=perspective;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','三维预览，拖动旋转，滚轮或双指缩放');
  host.append(canvas);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.minZoom=.45; controls.maxZoom=6;
  const light=new T.DirectionalLight(0xfff3dd,2.45);
  light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
  light.shadow.bias=-.0003;
  const rim=new T.DirectionalLight(0xa8d6ff,1.65);
  rim.position.set(-1,.8,-1);
  scene.add(new T.HemisphereLight(0xe4efff,0x8f94a8,.63),light,rim);
  const root=new T.Group();
  scene.add(root);
  let span=100, spread=0, target=0, frame=0, time=0, layers=[],grid;
  function schedule(){
    if(!frame) frame=requestAnimationFrame(render);
  }
  function render(now){
    frame=0;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h||!grid)return;
    if(spread!==target){
      const delta=Math.min(1,(now-time)/270);
      spread+=Math.sign(target-spread)*Math.min(Math.abs(target-spread),delta);
      if(spread!==target)schedule();
    }
    time=now;
    const ease=spread*spread*(3-2*spread);
    const offset=span*.29*ease;
    layers.forEach((layer,i)=>layer.position.y=layer.userData.y+i*offset);
    const bounds=new T.Box3().setFromObject(root);
    const center=bounds.getCenter(new T.Vector3());
    root.position.sub(center);
    grid.position.y=root.position.y-.4;
    const size=bounds.getSize(new T.Vector3());
    floor.position.y=grid.position.y;
    floor.scale.setScalar(span);
    const radius=size.length()*.53;
    const half=radius/Math.min(1,w/h);
    if(camera===ortho)Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
    else {
      camera.aspect=w/h;
      const angle=T.MathUtils.degToRad(camera.fov/2);
      const fit=radius/Math.sin(Math.atan(Math.tan(angle)*Math.min(1,camera.aspect)));
      if (!camera.userData.fit) camera.position.setLength(fit);
      controls.minDistance=radius*1.08;controls.maxDistance=fit*3;
      camera.position.setLength(T.MathUtils.clamp(camera.position.length()*fit/(camera.userData.fit||fit),controls.minDistance,controls.maxDistance));
      camera.userData.fit=fit;
      camera.near=radius*.005;camera.far=fit*12;
    }
    camera.updateProjectionMatrix();
    if(canvas.clientWidth && (canvas.width!==Math.floor(w*renderer.getPixelRatio()) || canvas.height!==Math.floor(h*renderer.getPixelRatio()))) renderer.setSize(w,h,false);
    const overhead=camera===ortho && camera.position.y/camera.position.length()>.999999;
    if(overhead)camera.rotation.set(-Math.PI/2,0,0);
    floor.visible=!overhead;
    renderer.render(scene,camera);
  }
  controls.addEventListener('change',schedule);
  new ResizeObserver(schedule).observe(host);
  function project(flat){
    const next=flat?ortho:perspective;
    next.position.copy(camera.position).setLength(flat?4000:perspective.userData.fit||span*2);
    camera=next;
    controls.object=camera;
    controls.minDistance=0;controls.maxDistance=Infinity;
    camera.zoom=1;
    controls.update();schedule();
  }
  function view(top=false){
    project(top);
    camera.position.set(...(top?[0,1,.0001]:[.83,1.67,1.55])).normalize().multiplyScalar(top?4000:perspective.userData.fit||span*2);
    camera.zoom=1;
    controls.update();
    schedule();
  }
  function update({print,cnc,hardware},explode){
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    root.clear();
    root.position.set(0,0,0);
    layers=[];
    let y=0;
    function layer(){
      const g=new T.Group();
      g.userData.y=g.position.y=y;
      layers.push(g);root.add(g);
      return g;
    }
    if(cnc){plate(layer(),cnc);y+=cnc.height;}
    if(print){plate(layer(),print);y+=print.shape==='tray'?print.detail:print.height;}
    if(hardware)boards(layer(),hardware);
    span=new T.Box3().setFromObject(root).getSize(new T.Vector3()).length();

    if(grid){scene.remove(grid);grid.geometry.dispose();grid.material.dispose();}
    grid=new T.GridHelper(span*4,56,0x66798d,0x495669);
    grid.material.transparent=true;
    grid.material.opacity=.27;
    scene.add(grid);
    light.position.set(span,span*2,span*.6);
    Object.assign(light.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:span*5});
    light.shadow.camera.updateProjectionMatrix();
    spread=target=Number(explode);
    schedule();
  }
  view();
  return {update,view,project,explode(value){
    target=Number(value);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)spread=target;
    time=performance.now();
    schedule();
  }};
}
