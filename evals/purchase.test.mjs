import test from 'node:test';
import assert from 'node:assert/strict';
import {wireOrder,orderPage} from '../docs/assets/purchase.mjs';

const wire={material:'镀锡多股铜',gauge:'26awg',length:80};
test('shop by retail length and color',()=>{
  const p=wireOrder(wire,1);
  assert.deepEqual([p.count,p.net,p.units,p.left],[4,320,1,680]);
  assert.equal(p.links.length,3);
  for(const {url} of p.links)assert.equal([...new URL(url).searchParams.values()][0],p.keyword);
  assert.ok(p.candidate);
  const color=wireOrder(wire,1,{colors:4});
  assert.deepEqual([color.each,color.units,color.left],[1,4,3680]);
});
test('do not splice offcuts across packs',()=>{
  assert.equal(wireOrder({...wire,length:340},2).units,4);
  assert.equal(wireOrder({...wire,length:1200},1).unit,2000);
  assert.equal(wireOrder(wire,2,{unit:500}).units,2);
});
test('omit incomplete orders, escape text and scope candidate',()=>{
  assert.equal(wireOrder(null,1),null);
  assert.equal(wireOrder(wire,0),null);
  const p=wireOrder({...wire,gauge:'28 AWG',material:'<svg>镀锡铜'},1);
  assert.equal(p.candidate,null);
  assert.ok(!orderPage(p).includes('<svg>'));
});
