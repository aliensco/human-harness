const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs/promises');
const {run,connect,ask}=require('./codex.cjs');

const servers=[
  {id:'ollama',name:'Ollama',base:'http://127.0.0.1:11434/v1'},
  {id:'lmstudio',name:'LM Studio',base:'http://127.0.0.1:1234/v1'}
];

async function findClaude(){
  const home=os.homedir(),win=process.platform==='win32',bin=win?'claude.exe':'claude';
  const candidates=[path.join(home,'.local','bin',bin)];
  if(!win)candidates.push('/opt/homebrew/bin/claude','/usr/local/bin/claude');
  for(const dir of (process.env.PATH||'').split(path.delimiter))
    if(path.isAbsolute(dir))candidates.push(path.join(dir,bin));
  const extensions=path.join(home,'.vscode','extensions');
  const names=await fs.readdir(extensions).catch(()=>[]);
  for(const name of names.filter(s=>/^anthropic\.claude-code-\d/.test(s)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true})))
    candidates.push(path.join(extensions,name,'resources','native-binary',bin));
  for(const file of candidates){
    if(await fs.stat(file).then(s=>s.isFile(),()=>false))return file;
  }
}

async function claudeStatus(file){
  if(!file)return 'missing';
  try{
    const data=JSON.parse(await run(file,['auth','status','--json'],os.tmpdir()));
    return data.loggedIn===true?'ready':'login';
  }catch{return 'login';}
}
async function claude(system,messages,images=[]){
  if(images.length)return {error:'Claude Code 连接仅支持文本，照片请使用 Codex 或视觉 API。'};
  const file=await findClaude();
  if(!file)return {error:'没有找到 Claude Code CLI。'};
  const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'hh-claude-'));
  try{
    const reply=await run(file,['-p','--output-format','text','--no-session-persistence',
      '--strict-mcp-config','--disable-slash-commands','--tools','','--system-prompt',system],
      cwd,JSON.stringify(messages),150000);
    return reply?{reply:reply.slice(0,16000)}:{error:'Claude Code 没有返回文本。'};
  }catch{return {error:'Claude Code 请求失败，请检查本机登录、版本和额度。'};}
  finally{await fs.rmdir(cwd).catch(()=>{});}
}

async function localModels(server,request=fetch){
  try{
    const r=await request(server.base+'/models',{redirect:'error',signal:AbortSignal.timeout(2500)});
    if(!r.ok)return {...server,status:r.status===401?'key':'offline'};
    const {data}=await r.json();
    const models=[...new Set(data.map(v=>v?.id).filter(id=>typeof id==='string'&&id.trim()&&id.length<=200))].slice(0,100);
    return {...server,models,status:models.length?'ready':'empty'};
  }catch{return {...server,status:'offline'};}
}

let pending;
function discover(){
  if(!pending)pending=Promise.all([
    connect().then(r=>({id:'codex',name:'Codex',status:r.ok?'ready':r.error.includes('未找到')?'missing':'login'})),
    findClaude().then(claudeStatus).then(status=>({id:'claudeCode',name:'Claude Code',status})),
    ...servers.map(s=>localModels(s))
  ]).finally(()=>{pending=null;});
  return pending;
}
module.exports={discover,localModels,claude,ask};
