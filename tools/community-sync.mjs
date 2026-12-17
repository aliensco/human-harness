import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {parseIssue} from '../docs/assets/community-data.mjs';

const {issue,action}=JSON.parse(readFileSync(process.argv[2],'utf8'));
if(!Number.isSafeInteger(issue.number)||issue.number<1)throw Error('issue');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const ref='refs/heads/vibe-files';
const before=git('ls-remote','origin',ref).split(/\s/)[0];
if(before){
  git('fetch','--depth=1','origin',ref);
  git('read-tree','FETCH_HEAD');
}else git('read-tree','--empty');
const path=issue.number+'.json';
const project=action!=='deleted' && parseIssue(issue);
if(project){
  const urls=[...new Set(issue.body.match(/https:\/\/github\.com\/user-attachments\/(?:files\/\d+\/[\w.%+-]+|assets\/[a-f0-9-]+)/gi)||[])];
  const files=[];
  let left=12*1024*1024;
  for(const url of urls.slice(0,12)){
    try{
      const signal=AbortSignal.timeout(18000);
      const first=await fetch(url,{redirect:'manual',signal});
      const target=first.ok?new URL(url):new URL(first.headers.get('location'));
      if(!first.ok&&(!['https://objects.githubusercontent.com','https://private-user-images.githubusercontent.com','https://github-production-user-asset-6210df.s3.amazonaws.com','https://user-images.githubusercontent.com'].includes(target.origin)||
         !target.pathname.includes('/1481817382/') && !url.includes('/assets/'))) throw Error();
      const res=first.ok?first:await fetch(target,{redirect:'error',signal});
      if(!res.ok||res.headers.get('content-type')?.includes('text/html'))throw Error();
      const chunks=[];
      for await(const chunk of res.body){
        left-=chunk.length;
        if(left<0)throw Error();
        chunks.push(chunk);
      }
      const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[res.headers.get('content-type')?.split(';')[0]];
      const name=decodeURIComponent(url.split('/').pop())+(url.includes('/assets/')&&ext?'.'+ext:'');
      files.push({url,name,data:Buffer.concat(chunks).toString('base64')});
    }catch{ files.push({url,error:true}); }
  }
  writeFileSync(process.argv[3],JSON.stringify({files,omitted:Math.max(0,urls.length-12)}));
  const id=git('hash-object','-w',process.argv[3]);
  git('update-index','--add','--cacheinfo','100644,'+id+','+path);
  console.log('Files imported',files.filter(f=>!f.error).length,'/',urls.length);
}else git('update-index','--force-remove',path);
const tree=git('write-tree');
if(!before || tree!==git('rev-parse','FETCH_HEAD^{tree}')){
  const rev=git('commit-tree',tree,...(before?['-p','FETCH_HEAD']:[]),'-m','Sync public files #'+issue.number);
  git('push','origin',rev+':'+ref);
}

