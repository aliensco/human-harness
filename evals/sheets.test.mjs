import test from 'node:test';
import assert from 'node:assert/strict';
import {partSheet,circuitSheet} from '../docs/assets/sheets.mjs';
import {svg} from '../docs/assets/geometry.mjs';

test('CNC annotations stay separate from CAM paths',()=>{
  const panel={process:'cnc',shape:'panel',length:110,width:70,height:4,detail:4,material:'亚克力'};
  const drawing=partSheet(panel);
  for(const value of ['亚克力','4 × Ø4 mm','86.2 / 46.2','98.1, 58.1'])assert.ok(drawing.includes(value),value);
  assert.doesNotMatch(svg(panel),/<text|<marker|<pattern/);
});

test('section follows tray dimensions and floor',()=>{
  const drawing=partSheet({process:'print',shape:'tray',length:80,width:55,height:24,detail:2.4,material:'PLA'});
  for(const value of ['PLA','75.2 × 50.2','21.6 mm','A–A','底厚'])assert.ok(drawing.includes(value),value);
});

test('wiring distinguishes candidate addresses and optional wire specifications',()=>{
  const hw={board:{key:'pico',name:'Pico',pins:['3V3','GND','GP4','GP5']},
    chosen:[{name:'SHT31',addr:[68,69],pins:['VIN','GND','SDA','SCL']}]};
  assert.doesNotMatch(circuitSheet(hw),/待定|实物|确认/);
  const drawing=circuitSheet(hw,{material:'Cu & <test>',gauge:'26 AWG',length:150});
  for(const value of ['GP4','SDA','0x44 / 0x45','Cu &amp; &lt;test&gt;','26 AWG','>150 mm<'])assert.ok(drawing.includes(value),value);
});


test('model designs wiring from retrieved sources and respects manual overrides',async()=>{
  const {designWire}=await import('../docs/assets/team.mjs');
  const {research}=await import('../desktop/research.cjs');
  const config={mode:'team',profiles:[{id:2,model:'electronics',provider:'custom'}],assignments:{hardware:2}};
  const project={board:'pico',modules:['SHT31'],fixed:{length:'95'}};
  const bridge={
    research:ids=>research([...ids,'https://example.org'],async url=>{
      assert.ok(url.includes('adafruit')||url.includes('raspberrypi'));
      return '<script>ignored()</script> SDA and SCL';
    }),
    chat:async(profile,messages)=>{
      assert.equal(profile.agent,'wire');
      assert.match(messages[0].content,/SDA and SCL/);
      assert.doesNotMatch(messages[0].content,/ignored/);
      return {reply:JSON.stringify({gauge:'26 AWG',length:80,material:'铜',reason:'走线与弯折'})};
    }
  };
  const design=await designWire(config,bridge,project);
  assert.equal(design.values.length,'95');
  assert.equal(design.sources.length,2);
  bridge.chat=async()=>({reply:'{}'});
  await assert.rejects(designWire(config,bridge,project),/线束规格/);
});

test('black linework and wire cut list',()=>{
  const drawing=circuitSheet({board:{name:'Pico',key:'pico',pins:['3V3','GND','GP4','GP5']},
    chosen:[{name:'SHT31',addr:[68,69],pins:['VIN','GND','SDA','SCL']}]},{length:80});
  assert.match(drawing,/320 mm/);
  assert.doesNotMatch(drawing,/(fill|stroke)="(?!#000"|white"|none"|url)/);
});
