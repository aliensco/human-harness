import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lampBundle,validateLamp} from '../docs/assets/turned-lamp.mjs';
import {inspectFile} from '../docs/assets/import-data.mjs';
import {readFileSync} from 'node:fs';
const example={form:'花瓶',bottom:240,top:155,shadeHeight:196,wall:1.6,base:116,neck:39,baseHeight:238,bore:10};
function confirmClosed(text,d,h){
  const vertices=text.split('\n').filter(line=>line.startsWith('vertex ')).map(line=>line.split(' ').slice(1).map(Number));
  const edges=new Set(),counts=new Map();
  let volume=0;
  for(let i=0;i<vertices.length;i+=3){
    const tri=vertices.slice(i,i+3);
    for(let j=0;j<3;j++){
      const a=tri[j].join(','),b=tri[(j+1)%3].join(',');
      assert.notEqual(a,b);
      const key=[a,b].sort().join(':');
      counts.set(key,(counts.get(key)||0)+1);
      if(!edges.delete(b+':'+a))edges.add(a+':'+b);
    }
    const [[a,b,c],[x,y,z],[u,v,w]]=tri;
    volume+=(a*(y*w-z*v)-b*(x*w-z*u)+c*(x*v-y*u))/6;
  }
  assert.ok(volume>0);
  assert.equal(edges.size,0);
  assert.ok([...counts.values()].every(n=>n===2));
  const dims=[0,1,2].map(i=>{const a=vertices.map(v=>v[i]);return Math.max(...a)-Math.min(...a)});
  assert.deepEqual(dims,[d,d,h]);
}
test('Lamp shells are closed, outward-facing and editable after import',async()=>{
  let bundle=lampBundle(example,'test');
  if(process.env.HH_LAMP_TEST_ZIP){
    const {unpack,limit}=await import('../docs/assets/import-data.mjs');
    bundle=Object.fromEntries((await unpack(readFileSync(process.env.HH_LAMP_TEST_ZIP),limit)).map(f=>[f.name,new TextDecoder().decode(f.bytes)]));
  }
  const {lamp}=inspectFile('manufacturing.json',new TextEncoder().encode(bundle['manufacturing.json']));
  assert.deepEqual(lamp,example);
  confirmClosed(bundle['lamp-shade.stl'],240,196);
  confirmClosed(bundle['lamp-base.stl'],116,238);
  assert.match(bundle['section.svg'],/Ø155/);
  assert.throws(()=>validateLamp({...lamp,bore:32}));
});
test('Cylindrical profile validates neck and wall dimensions',()=>{
  const p=validateLamp({...example,form:'直筒'});
  assert.equal(p.neck,p.base);
  confirmClosed(lampBundle(p,'test')['lamp-base.stl'],116,238);
  assert.throws(()=>validateLamp({...p,wall:0}));
});
