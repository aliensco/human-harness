import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('authenticated API, exact origins, model interpretation and generated sketch',async t=>{
  let modelInput;
  const upstream=http.createServer(async(req,res)=>{
    const chunks=[];for await(const c of req)chunks.push(c);
    modelInput=JSON.parse(Buffer.concat(chunks));assert.equal(req.headers.authorization,'Bearer test-upstream');
    assert.equal(req.url,'/v1/chat/completions');res.end(JSON.stringify({choices:[{message:{content:'["light"]'}}]}));
  }).listen(0,'127.0.0.1');
  await once(upstream,'listening');t.after(()=>upstream.close());
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,PORT:'0',HOST:'127.0.0.1',HARNESS_TOKEN:'test-local',
    MODEL_BASE_URL:'http://127.0.0.1:'+upstream.address().port+'/v1',MODEL_API_KEY:'test-upstream',MODEL_NAME:'fixture',ALLOWED_ORIGINS:'https://aliensco.github.io'}});
  t.after(()=>proc.kill());
  const [log]=await once(proc.stdout,'data');const url=log.toString().trim().split(' ').at(-1);
  const headers={Authorization:'Bearer test-local',Origin:'https://aliensco.github.io','Content-Type':'application/json'};
  assert.equal((await fetch(url+'/v1/health')).status,401);
  assert.equal((await fetch(url+'/v1/health',{headers:{...headers,Origin:'https://other.example'}})).status,403);
  const health=await fetch(url+'/v1/health',{headers});assert.equal((await health.json()).guides,1590);
  const resp=await fetch(url+'/v1/plan',{method:'POST',headers,body:JSON.stringify({goal:'How bright is my room?',inventory:'Pico and BH1750'})});
  assert.equal(resp.headers.get('access-control-allow-origin'),headers.Origin);
  const data=await resp.json();assert.equal(data.plan.board.key,'pico');assert.equal(data.plan.chosen[0].status,'listed');
  assert.match(data.sketch,/sensor0.readLightLevel/);assert.equal(modelInput.model,'fixture');
  assert.equal((await fetch(url+'/zh/')).status,200);
});

test('loopback agent API runs a real software tool and preserves its session',async t=>{
  const workspace=await mkdtemp(join(tmpdir(),'harness-api-'));
  t.after(()=>rm(workspace,{recursive:true,force:true}));
  const upstream=http.createServer(async(req,res)=>{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const packet=JSON.parse(Buffer.concat(chunks));
    const checked=packet.messages.some(m=>m.role==='tool');
    const message=checked?{content:'Software contract checked.'}:{content:null,tool_calls:[
      {id:'test-1',type:'function',function:{name:'software_test',arguments:'{}'}}
    ]};
    res.end(JSON.stringify({choices:[{message}]}));
  }).listen(0,'127.0.0.1');
  await once(upstream,'listening');t.after(()=>upstream.close());
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,HOST:'127.0.0.1',PORT:'0',
    HARNESS_TOKEN:'',HARNESS_AGENT:'1',HARNESS_PROJECT:workspace,HARNESS_BOARD_PORT:'',MODEL_NAME:'fixture',
    MODEL_BASE_URL:'http://127.0.0.1:'+upstream.address().port+'/v1',ALLOWED_ORIGINS:'https://example.com'}});
  t.after(()=>proc.kill());
  const [log]=await once(proc.stdout,'data');const url=log.toString().trim().split(' ').at(-1);
  const post=(action,payload,origin=url)=>fetch(url+'/v1/agent/'+action,{method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(payload)});
  const spec={goal:'measure humidity',inventory:'Pico and SHT31'};
  assert.equal((await post('start',spec,'https://example.com')).status,403);
  const {session}=await (await post('start',spec)).json();
  assert.match(session,/^[a-f0-9]{32}$/);
  const {state}=await (await post('run',{session})).json();
  assert.deepEqual(state.tools,['compile']);assert.equal(state.last.tool,'software_test');
  const persisted=await (await post('status',{session})).json();
  assert.equal(persisted.attempts,1);
});
