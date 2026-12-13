import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {localLamp} from '../docs/assets/lamp.mjs';
import {boardPackage} from '../docs/assets/lamp-board.mjs';

test('PCB export separates CAM inputs from assembly and firmware',()=>{
  const files=boardPackage(localLamp('床头灯'));
  const layers=unzipSync(Buffer.from(files['HH-L1-Gerber.zip'].split(',')[1],'base64'));
  assert.equal(Object.keys(layers).length,8);
  for(const ext of ['GTL','GBL','GTS','GBS','GTP','GTO','GKO']){
    assert.match(strFromU8(layers['HH-L1.'+ext]),/M02\*\s*$/);
  }
  assert.equal(strFromU8(layers['HH-L1-PTH.drl']).match(/^X/gm).length,20);
  assert.match(files['BOM.csv'],/AO3400A/);
  assert.ok(!files['PCB-brief.md']);
});
test('chat revisions update the actual assembly and program',()=>{
  const lamp=localLamp('改为 15 分钟，3000 K，亮度 40%',localLamp('床头灯'));
  const files=boardPackage(lamp);
  assert.match(files['firmware/firmware.ino'],/timeoutMs=15UL/);
  assert.match(files['firmware/firmware.ino'],/level=102,/);
  assert.match(files['BOM.csv'],/3000K/);
  assert.match(boardPackage(localLamp('取消定时',lamp))['firmware/firmware.ino'],/timeoutMs=0UL/);
  assert.throws(()=>localLamp('99999分钟',lamp));
});
