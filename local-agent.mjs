import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const exec=promisify(execFile);
const program=fileURLToPath(new URL('./hardware-debug/scripts/agent.py',import.meta.url));
let busy=false;
export const enabled=()=>process.env.HARNESS_AGENT==='1';
export async function agentRoute(req,path,body,send){
  const host=new URL('http://'+req.headers.host).hostname;
  const local=['127.0.0.1','localhost','[::1]'];
  const origin=req.headers.origin;
  if(!enabled()||!local.includes(host)||!local.includes(process.env.HOST||'127.0.0.1')||
    (origin&&origin!=='http://'+req.headers.host&&origin!=='https://'+req.headers.host))return send(403,{error:'Open the enabled runner on the bench computer.'});
  if(!req.headers['content-type']?.startsWith('application/json'))return send(415,{error:'Expected JSON'});
  if(!body||typeof body!=='object')return send(400,{error:'Invalid request'});
  const project=process.env.HARNESS_PROJECT||process.cwd();
  const args=[program,'--project',project];
  if(path==='/v1/agent/start'){
    if(typeof body.goal!=='string'||!body.goal.trim()||body.goal.length>500||typeof body.inventory!=='string'||body.inventory.length>1500)return send(400,{error:'goal/inventory'});
    args.push('start','--goal='+body.goal,'--inventory='+body.inventory);
    if(process.env.HARNESS_BOARD_PORT)args.push('--port',process.env.HARNESS_BOARD_PORT);
  }else{
    if(typeof body.session!=='string'||!/^[a-f0-9]{32}$/.test(body.session))return send(400,{error:'session'});
    if(path==='/v1/agent/run')args.push('run',body.session);
    else if(path==='/v1/agent/status')args.push('status',body.session);
    else if(path==='/v1/agent/report'&&Number.isSafeInteger(body.action)&&typeof body.text==='string'&&body.text.trim()&&body.text.length<=1000)args.push('report',body.session,String(body.action),'--',body.text);
    else return send(400,{error:'Unknown agent request'});
  }
  if(busy)return send(409,{error:'The bench runner is busy.'});
  busy=true;
  try{
    const {stdout}=await exec(process.env.HARNESS_PYTHON||'python',args,{windowsHide:true,maxBuffer:1024*1024});
    send(200,JSON.parse(stdout));
  }catch(e){send(422,{error:(e.stderr||e.code||'runner failed').toString().slice(-800)})}
  finally{busy=false}
}
