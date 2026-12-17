export const repo = 'https://github.com/aliensco/human-harness';
export const prefix = '[Hardware Vibe] ';
export const marker = '<!-- hardware-vibe:v1 -->';
export const categories = {electronics:'电子硬件', print:'3D 打印', cnc:'CNC 加工', mixed:'综合项目'};

export function publishLink({title, category, brief, source}) {
  const body = [marker, '类别：'+category, '### 项目创意', brief,
    '### 来源与加工资料', source || '可在 GitHub 编辑器中添加照片、工程文件链接或 ZIP。'].join('\n\n');
  const url = new URL(repo+'/issues/new');
  url.search = new URLSearchParams({title:prefix+title, body});
  return url;
}
export function parseIssue(issue) {
  if (!Number.isSafeInteger(issue?.number) || issue.number<1 || issue.pull_request ||
      !issue.title?.startsWith(prefix) || !issue.body?.includes(marker)) return null;
  const category = issue.body.match(/^类别：([a-z]+)$/m)?.[1];
  const brief = issue.body.replace(/\r\n/g,'\n').split('### 项目创意\n')[1]?.split('\n### 来源与加工资料')[0]?.trim();
  if (!brief || !Object.hasOwn(categories,category)) return null;
  return {
    title:issue.title.slice(prefix.length), category, brief:brief.slice(0,1600),
    cover:issue.body.match(/https:\/\/github\.com\/user-attachments\/assets\/[a-f0-9-]{36}/i)?.[0],
    owner:issue.user?.login || 'GitHub', url:repo+'/issues/'+issue.number,
    stage:issue.state==='closed'?'已归档':'社区创意', count:issue.comments || 0
  };
}
export function projectPrompt(project) {
  return project.title+'\n'+project.brief+(project.url?'\n项目来源：'+project.url:'');
}
export function workbenchLink(project) {
  const params=new URLSearchParams({idea:projectPrompt(project)});
  if(project.art==='lamp')params.set('sample','lamp');
  if(project.url?.startsWith(repo+'/issues/'))params.set('issue',project.url.split('/').pop());
  return '../workspace/?import=4#'+params;
}
