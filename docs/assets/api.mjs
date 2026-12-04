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
  const r=await fetch(url,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(32000),
    headers:{...(body?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok)throw Error('HTTP '+r.status);return r.json();
}
const state=id('api-status');
function disconnect(){base=token='';state.textContent=zh?'使用浏览器内置规划器':'Using the built-in planner'}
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
  }catch(e){if(attempt===revision)state.textContent=(zh?'连接失败，请检查地址、令牌及服务的允许来源。':'Connection failed. Check the URL, token and allowed origins. ')+e.message}
};
id('api-disconnect').onclick=()=>{revision++;disconnect();id('api-token').value=''};
export async function intentFor(goal,inventory){
  if(!base)return [];
  const r=await request(base+'/v1/plan',token,{goal,inventory});
  if(r.version!==1||!Array.isArray(r.intent))throw Error('Invalid API response');
  return r.intent;
}
