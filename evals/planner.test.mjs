import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {plan,firmware,inspect,sample} from '../docs/assets/planner.mjs';
const assets=new URL('../docs/assets/',import.meta.url);
const catalog=JSON.parse(await readFile(new URL('devices.json',assets)));
test('browser and installed planner use identical profiles',async()=>{
  assert.equal(await readFile(new URL('planner.mjs',assets),'utf8'),await readFile(new URL('../hardware-debug/scripts/planner.mjs',import.meta.url),'utf8'));
});
test('route cloud telemetry and Jetson target inspection',()=>{
  const cloud=plan('Log temperature in Arduino Cloud','Pico and SHT31',catalog);
  assert.deepEqual(cloud.vendorTools,['arduino-cloud']);assert.equal(cloud.ready,true);
  const target=plan('检查设备温度','Jetson Orin',catalog);
  assert.deepEqual(target.vendorTools,['jetson-device-info']);assert.equal(target.ready,false);
});
test('match inventory, buy the missing module and verify one coherent sample',()=>{
  const p=plan('我想测阳台温湿度和光照','Pico、SHT31，但没有 BH1750',catalog);
  assert.equal(p.board.key,'pico');assert.equal(p.boardStatus,'listed');
  assert.deepEqual(p.chosen.map(d=>[d.name,d.status]),[['SHT31','listed'],['BH1750','missing']]);
  assert.equal(p.assembly.links.length,8);assert.match(firmware(p),/Wire.setSDA\(4\)/);
  const log=sample(p);assert.deepEqual(inspect(p,log).values,{temp:23.45,humidity:51.2,light:318});
  for(const bad of [log.replace('pico','esp32'),log.replace('51.2','102'),log.replace('HH BH1750 LUX 318',''),log+'\nHH READ ERROR SHT31']){
    assert.equal(inspect(p,bad).values,undefined);
  }
});
test('catalog-only parts expose common bus without inventing a driver',()=>{
  const p=plan('collect acceleration','ESP32-DevKitC V4, bosch,bmi270',catalog);
  assert.equal(p.ready,false);assert.ok(p.interfaces.some(x=>x.client==='bosch,bmi270'&&x.bus==='i2c'));
});
test('an empty desk yields a shopping list',()=>{
  const p=plan('ambient light','',catalog);
  assert.equal(p.boardStatus,'missing');assert.equal(p.chosen[0].status,'missing');
  assert.match(firmware(p),/Wire.begin\(21, 22\)/);
});
if(process.env.SKETCH_DIR){
  for(const [board,stock] of [['esp32','ESP32-DevKitC V4'],['pico','Raspberry Pi Pico']]){
    for(const [name,goal,parts] of [['weather','temperature humidity air pressure and light level','BME280, BH1750'],['sht','humidity','SHT31']]){
      const path=join(process.env.SKETCH_DIR,board,name);await mkdir(path,{recursive:true});
      await writeFile(join(path,name+'.ino'),firmware(plan(goal,stock+', '+parts,catalog)));
    }
  }
}
