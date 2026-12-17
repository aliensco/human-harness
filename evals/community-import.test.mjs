import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseIssue,workbenchLink} from '../docs/assets/community-data.mjs';
import {inspectFile,unpack,parseDesign,limit} from '../docs/assets/import-data.mjs';
import {zipSync,strToU8} from '../docs/assets/pcb-zip.mjs';
import {stl,svg} from '../docs/assets/geometry.mjs';
const print={shape:'tray',length:80,width:55,height:24,detail:2,material:'PLA'};
const cnc={shape:'panel',length:100,width:70,height:4,detail:4,material:'铝板'};
test('Community opens an editable, attributed draft with issue number',()=>{
 const p=parseIssue({number:2,title:'[Hardware Vibe] test',body:'<!-- hardware-vibe:v1 -->\n类别：mixed\n### 项目创意\n灯\n### 来源与加工资料\n'});
 const params=new URLSearchParams(workbenchLink(p).split('#')[1]);
 assert.equal(params.get('issue'),'2');
 assert.match(params.get('idea'),/issues\/2/);
});
test('ZIP imports BOM, STL bounds and editable manufacturing data without restoring approvals',async()=>{
 const bundle=zipSync({'../parts.csv':strToU8('Board,Pico,1\nSensor,SHT31,1'),'print.stl':strToU8(stl(print)),'manufacturing.json':strToU8(JSON.stringify({schema:'human-harness/workspace/v1',units:'mm',parts:{print,cnc},operatorChecks:{cnc:true}}))});
 const entries=await unpack(bundle,limit);
 const [bom,mesh,project]=entries.map(f=>inspectFile(f.name,f.bytes));
 assert.equal(entries[0].name,'parts.csv');
 assert.match(bom.stock,/SHT31/);
 assert.match(mesh.label,/80 × 55 × 24/);
 assert.equal(project.parts.print.detail,2);
 assert.equal(project.operatorChecks,undefined);
 assert.match(svg(project.parts.cnc),/circle/);
 await assert.rejects(unpack(bundle,10));
});
test('reject unsafe or malformed generated parameters before export',()=>{
 const reply=p=>JSON.stringify({wish:'传感器外壳',parts:{print:p}});
 for(const detail of [-2,50,'3'])assert.throws(()=>parseDesign(reply({...print,detail})));
 assert.throws(()=>parseDesign(reply({...print,material:'<script>'})));
 assert.match(stl(parseDesign(reply(print)).parts.print),/facet normal/);
});
