const {execFile}=require('node:child_process');
const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs/promises');

function run(file,args,cwd,input='',timeout=10000){
  return new Promise((resolve,reject)=>{
    const child=execFile(file,args,{cwd,windowsHide:true,timeout,maxBuffer:2**20},(error,stdout)=>{
      if(error) reject(error);
      else resolve(stdout.trim());
    });
    child.stdin.on('error',()=>{});
    child.stdin.end(input);
  });
}

async function findCodex(){
  const win=process.platform==='win32';
  const candidates=process.platform==='darwin'?['/Applications/Codex.app/Contents/Resources/codex','/opt/homebrew/bin/codex','/usr/local/bin/codex']:[];
  if(win){
    try{
      const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
      const dir=await run(ps,['-NoProfile','-NonInteractive','-Command','(Get-AppxPackage OpenAI.Codex | Select-Object -First 1).InstallLocation'],os.tmpdir());
      if(dir)candidates.push(path.join(dir,'app/resources/codex.exe'));
    }catch{}
  }
  for(const dir of (process.env.PATH||'').split(path.delimiter)){
    if(path.isAbsolute(dir))candidates.push(path.join(dir,win?'codex.exe':'codex'));
  }
  for(const file of candidates){
    try{if((await fs.stat(file)).isFile())return file;}catch{}
  }
}

let executable;
async function connect(){
  const file=await findCodex();
  if(!file)return {error:'未找到 Codex。请安装桌面应用或将 Codex CLI 加入 PATH。'};
  try{
    await run(file,['login','status'],os.tmpdir());
    executable=file;
    return {ok:true};
  }catch{return {error:'无法确认登录。请先在本机登录 Codex，再试一次。'};}
}

async function ask(system,conversation,images=[]){
  if(!executable){
    const status=await connect();
    if(!status.ok)return status;
  }
  const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'hh-plan-'));
  const files=images.map((_,i)=>path.join(cwd,'scene-'+i+'.jpg'));
  try{
    for(const [i,file] of files.entries())await fs.writeFile(file,Buffer.from(images[i].split(',')[1],'base64'),{mode:0o600});
    const prompt=[system,'只回答规划问题。不要运行命令、调用工具或读取文件。以下为对话记录，请回复最后一条用户消息。',JSON.stringify(conversation)].join('\n');
    const reply=await run(executable,['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check',
      '--sandbox','read-only','-c','features.shell_tool=false',...files.flatMap(file=>['--image',file]),'-'],cwd,prompt,150000);
    return reply?{reply:reply.slice(0,16000)}:{error:'Codex 没有返回文本。'};
  }catch{return {error:'Codex 请求失败，请检查登录、网络、CLI 版本和额度。'};}
  finally{for(const file of files)await fs.unlink(file).catch(()=>{});await fs.rmdir(cwd).catch(()=>{});}
}
module.exports={connect,ask,run};
