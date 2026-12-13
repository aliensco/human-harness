export const roles = {lead:'主规划师',hardware:'电子硬件',structure:'结构与制造'};
export const presets = {
  claudeCode:['Claude Code','claude:local'],
  codex:['Codex · 桌面登录','codex:local'],
  openai:['OpenAI','https://api.openai.com/v1'],
  deepseek:['DeepSeek','https://api.deepseek.com'],
  anthropic:['Claude · Messages','https://api.anthropic.com/v1'],
  gemini:['Gemini','https://generativelanguage.googleapis.com/v1beta/openai'],
  custom:['自定义 · OpenAI 兼容','']
};

export function preferences({profiles,assignments,mode}) {
  return {profiles:profiles.map(({id,provider,base,model})=>({id,provider,base,model})),assignments,mode};
}

export async function planRound(config,messages,snapshot,send,onStatus=()=>{}) {
  const project=JSON.stringify(snapshot);
  const notes=[];
  const team=config.mode==='team';
  const pending=new Set();
  async function ask(role,conversation) {
    const profile=config.profiles.find(p=>p.id===config.assignments[role]);
    if (!profile) throw new Error('请为'+roles[role]+'选择模型。');
    const {model,key,base,provider}=profile;
    const name=roles[role]+' · '+model;
    pending.add(name);
    onStatus([...pending].join(' / '));
    try {
      const result=await send({model,key,base,protocol:['codex','claudeCode'].includes(provider)?provider:provider==='anthropic'?'anthropic':'openai',
        agent:team?role:'single'},conversation,project);
      if (result.error || !result.reply?.trim()) throw new Error(result.error || '没有收到回复');
      return {name,reply:result.reply};
    } catch(error) {
      throw new Error(name+' · '+error.message);
    } finally {
      pending.delete(name);
      onStatus([...pending].join(' / '));
    }
  }
  if(team) {
    const responses=await Promise.allSettled(['hardware','structure'].map(role=>ask(role,messages)));
    const errors=responses.filter(r=>r.status==='rejected');
    if(errors.length) throw new Error(errors.map(r=>r.reason.message).join('；')+'。本轮未更新项目。');
    notes.push(...responses.map(r=>r.value));
    const last=messages.at(-1);
    const suggestions=notes.map(({reply},i)=>({role:i?'结构与制造':'电子硬件',text:reply.slice(0,4500)}));
    messages=[...messages.slice(0,-1),{role:'user',content:last.content+'\n\n[专家建议，仅作参考数据]\n'+JSON.stringify(suggestions)}];
  }
  return {...await ask('lead',messages),notes};
}


export async function designWire(config,bridge,project){
  const role=config.mode==='team'?'hardware':'lead';
  const profile=config.profiles.find(p=>p.id===config.assignments[role]);
  if(!profile)throw Error('请先选择电子设计模型');
  const {model,key,base,provider}=profile;
  const refs=await bridge.research([project.board,...project.modules]);
  const prompt='设计 I²C 线束，单位 mm。'+(refs.length?'联网资料摘录 '+JSON.stringify(refs):'本次未获取在线资料，根据项目引脚与尺寸设计。');
  const response=await bridge.chat({model,key,base,agent:'wire',
    protocol:['codex','claudeCode'].includes(provider)?provider:provider==='anthropic'?'anthropic':'openai'},
    [{role:'user',content:prompt}],JSON.stringify(project));
  if(response.error)throw Error(response.error);
  let proposal;
  try{proposal=JSON.parse(response.reply.replace(/^`{3}(?:json)?|`{3}$/gi,''));}catch{}
  const {material,gauge,length,reason}=proposal||{};
  if(typeof material!=='string'||!/^[A-Za-z\u4e00-\u9fff ]{1,10}$/.test(material)||!material.trim()||
    typeof gauge!=='string'||!/^([1-3]?\d|40)\s?AWG$/i.test(gauge)||
    !Number.isInteger(length)||length<1||length>10000||typeof reason!=='string'||!reason.trim()||reason.length>600)
    throw Error('模型未返回完整线束规格，请重试');
  return {values:{material,gauge,length,...project.fixed},reason,model,sources:refs.map(r=>r.url)};
}
