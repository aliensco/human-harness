const id=s=>document.getElementById(s);
const zh=document.documentElement.lang.startsWith('zh');
if(!location.hostname.endsWith('.github.io'))id('api-url').value=location.origin;
let base='',token='';
function endpoint(){
  const u=new URL(id('api-url').value.trim()||location.origin);
  if(u.protocol!=='https:' && !(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))throw Error(zh?'请使用 HTTPS 或本机地址':'Use HTTPS or a loopback address');
  if(u.username||u.password||u.search||u.hash)throw Error(zh?'请输入服务根地址':'Enter the service root URL');
  return u.href.replace(/\/$/,'');
}
async function request(url,key,body){
  const r=await fetch(url,{method:body?'POST':'GET',redirect:'error',signal:url.endsWith('/agent/run')?undefined:AbortSignal.timeout(32000),
    headers:{...(body?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok)throw Error('HTTP '+r.status+' '+((await r.json().catch(()=>({}))).error||''));return r.json();
}
const state=id('api-status');
function disconnect(){base=token='';id('local-agent').hidden=true;state.textContent=zh?'使用浏览器内置规划器':'Using the built-in planner'}
let revision=0;
for(const field of ['api-url','api-token'])id(field).oninput=()=>{revision++;disconnect()};
id('api-connect').onclick=async()=>{
  const attempt=++revision;disconnect();
  try{
    const url=endpoint(),key=id('api-token').value;
    const info=await request(url+'/v1/health',key);
    if(attempt!==revision)return;
    if(info.service!=='human-harness'||info.version!==1)throw Error('API v1');
    base=url;token=key;state.textContent=(zh?'已连接 · ':'Connected · ')+(info.model||'Human Harness')+' · '+info.guides;
    if(info.localAgent&&url===location.origin){
      id('local-agent').hidden=false;
      id('agent-target').textContent=(zh?'烧录目标：':'Upload target: ')+(info.boardPort||(zh?'仅测试与编译':'software checks only'));
      if(sessionStorage.getItem('hh-agent-session'))await localAction('status');
    }
  }catch(e){if(attempt===revision)state.textContent=(zh?'连接失败，请检查地址、令牌及服务的允许来源。':'Connection failed. Check the URL, token and allowed origins. ')+e.message}
};
id('api-disconnect').onclick=()=>{revision++;disconnect();id('api-token').value=''};
export async function intentFor(goal,inventory){
  if(!base)return [];
  const r=await request(base+'/v1/plan',token,{goal,inventory});
  if(r.version!==1||!Array.isArray(r.intent))throw Error('Invalid API response');
  return r.intent;
}

let pendingAction=null;
function verifiedSummary(d){
  if(!d)return '';
  const lines=[];
  if(d.report_event)lines.push((zh?'操作回报':'Operator report')+' #'+d.report_event+' · '+d.report);
  for(const [sensor,pair] of Object.entries(d.address_fallbacks||{})){
    lines.push(sensor+' · '+(zh?'首选地址未应答':'Preferred address did not respond')+' '+pair.preferred+' → '+pair.bound);
  }
  if(d.check)lines.push(d.check+' · '+d.as_found+' → '+d.corrected_to);
  if(d.earlier_reported_changes?.length)lines.push((zh?'此前变更':'Earlier reported changes')+' · '+
    d.earlier_reported_changes.map(c=>c.check+' '+c.as_found+' → '+c.corrected_to).join(', '));
  lines.push((zh?'已验证样本':'Verified sample')+' #'+d.sample_event,d.frame);
  return lines.join('\n');
}
async function localAction(action){
  const controls=['agent-start','agent-run','agent-status','agent-send'];
  const output=id('agent-output');
  controls.forEach(key=>id(key).disabled=true);
  output.textContent=zh?'台架执行中…':'Running on the bench…';
  try{
    let payload={session:sessionStorage.getItem('hh-agent-session')};
    if(action==='start')payload={goal:id('build-goal').value,inventory:id('build-stock').value};
    if(action==='report')Object.assign(payload,{action:pendingAction,text:id('agent-report').value});
    let r=await request(base+'/v1/agent/'+action,token,payload);
    if(action==='report'){id('agent-report').value='';pendingAction=null;id('agent-human').hidden=true;r=await request(base+'/v1/agent/run',token,{session:payload.session})}
    const s=r.state||r;
    sessionStorage.setItem('hh-agent-session',s.session);
    pendingAction=s.pending?.id;
    id('agent-human').hidden=!pendingAction;
    output.textContent=[s.session,s.goal,s.status,s.reason,s.pending?.instruction,s.pending?.return_format,r.message,
      verifiedSummary(s.diagnosis),s.last?.text,s.last?.result?.output,s.tools?.join(' · ')].filter(Boolean).join('\n');
    id('agent-run').disabled=!s.tools?.length;
  }catch(e){output.textContent=e.message}
  finally{
    id('agent-start').disabled=false;
    id('agent-status').disabled=!sessionStorage.getItem('hh-agent-session');
    id('agent-send').disabled=!pendingAction;
  }
}
for(const [key,act] of Object.entries({start:'start',run:'run',status:'status',send:'report'}))
  id('agent-'+key).onclick=()=>localAction(act);
