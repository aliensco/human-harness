import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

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
