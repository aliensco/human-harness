import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {timingSafeEqual} from 'node:crypto';
import {plan,firmware,metrics} from './docs/assets/planner.mjs';
import {agentRoute,enabled as agentEnabled} from './local-agent.mjs';

const root=fileURLToPath(new URL('./docs/',import.meta.url));
const catalog=JSON.parse(await readFile(resolve(root,'assets/devices.json'),'utf8'));
const host=process.env.HOST || '127.0.0.1', port=Number(process.env.PORT || 8787);
const token=process.env.HARNESS_TOKEN || '';
if(!['127.0.0.1','::1','localhost'].includes(host)&&!token)throw Error('Set HARNESS_TOKEN when listening on a network interface.');
const upstream=process.env.MODEL_BASE_URL, model=process.env.MODEL_NAME;
if(Boolean(upstream)!==Boolean(model))throw Error('Set both MODEL_BASE_URL and MODEL_NAME.');
const allowed=(process.env.ALLOWED_ORIGINS || '').split(',').map(s=>s.trim()).filter(Boolean);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ino':'text/plain'};
async function interpret(goal,inventory){
  if(!upstream)return [];
  const response=await fetch(upstream.replace(/\/$/,'')+'/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(25000),
    headers:{'Content-Type':'application/json',...(process.env.MODEL_API_KEY?{Authorization:'Bearer '+process.env.MODEL_API_KEY}:{})},
    body:JSON.stringify({model,messages:[{role:'system',content:'Identify the requested ambient sensing measurements. Return only a JSON array with zero or more of temp, humidity, pressure, light. Never infer capabilities from inventory alone. Empty array for unrelated requests.'},{role:'user',content:JSON.stringify({goal,inventory})}]})});
  if(!response.ok)throw Error('model');
  const value=JSON.parse((await response.json()).choices[0].message.content.trim());
  if(!Array.isArray(value)||value.some(k=>!Object.hasOwn(metrics,k)))throw Error('model');
  return value;
}
const server=http.createServer(async(req,res)=>{
  const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))};
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    if(!path.startsWith('/v1/')){
      if(!['GET','HEAD'].includes(req.method))return send(405,{error:'method'});
      const file=resolve(root,'.'+decodeURIComponent(path)+(path.endsWith('/')?'index.html':''));
      if(!file.startsWith(root))return send(404,{error:'missing'});
      let data;try{data=await readFile(file)}catch{return send(404,{error:'missing'})}
      res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data);return;
    }
    const origin=req.headers.origin;
    const localHost=['localhost','127.0.0.1','[::1]'].includes(new URL('http://'+req.headers.host).hostname);
    if(!token&&!localHost)return send(403,{error:'host'});
    if(origin){
      const same=['http://','https://'].some(proto=>origin===proto+req.headers.host);
      if(!same&&!allowed.includes(origin))return send(403,{error:'origin'});
      res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
      res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    }
    if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}
    if(token){
      const actual=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+token);
      if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return send(401,{error:'token'});
    }
    if(path==='/v1/health'&&req.method==='GET')return send(200,{service:'human-harness',version:1,model:model||null,guides:catalog.length,localAgent:agentEnabled()&&localHost,boardPort:agentEnabled()&&localHost?process.env.HARNESS_BOARD_PORT||null:null});
    if((path!=='/v1/plan'&&!path.startsWith('/v1/agent/'))||req.method!=='POST')return send(404,{error:'missing'});
    const chunks=[];let length=0;
    for await(const chunk of req){length+=chunk.length;if(length>12000)return send(413,{error:'size'});chunks.push(chunk)}
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return send(400,{error:'json'})}
    if(path.startsWith('/v1/agent/'))return await agentRoute(req,path,body,send);
    if(typeof body?.goal!=='string'||!body.goal.trim()||body.goal.length>500||typeof (body.inventory??'')!=='string'||(body.inventory||'').length>1500)return send(400,{error:'goal/inventory'});
    const inventory=body.inventory||'';
    let intent;try{intent=await interpret(body.goal,inventory)}catch{return send(502,{error:'model response unavailable or invalid'})}
    const p=plan(body.goal,inventory,catalog,intent);
    send(200,{version:1,intent,plan:p,sketch:p.ready?firmware(p):null});
  }catch{if(!res.headersSent)send(500,{error:'request failed'});else res.end()}
});
server.listen(port,host,()=>console.log('Human Harness listening at http://'+host+':'+server.address().port));
