import {languages} from './languages.mjs';
const fallback={
  '本机连接':'Local connections','重新检测':'Refresh',
  '选择后切换至单模型并清空对话。CLI 沿用本机登录与额度，本地服务使用所选模型。Claude Code 仅支持文本。':'Selecting a connection clears chat and switches to one model. CLI sessions use your login and quota. Claude Code supports text only.',
  '库存已列':'In inventory','待核对或补齐':'Check availability','概念效果图':'Concept','圆顶':'Dome','圆筒':'Cylinder','锥台':'Tapered','胡桃木':'Walnut','白蜡木':'Ash','奶白':'Ivory','炭黑':'Charcoal','触摸开关':'Touch switch','长按调光':'Hold to dim','30 分钟定时熄灯':'30 min sleep timer','桌面概念方案，预留圆形底座空间。':'Allow room for the round base.',
  '当前愿望没有安排这项工艺。':'This process is not part of the project.','本方案没有可识别的电子硬件任务。可在愿望中指定环境温度、湿度、气压或照度。':'Specify temperature, humidity, pressure or light to add electronics.',
  '导线材质':'Wire material','线规':'Gauge','单根线长 · mm':'Wire length · mm','胶合板':'Plywood','亚克力':'Acrylic','铝板':'Aluminium',
  '切换侧栏':'Toggle sidebar','收起侧栏':'Hide sidebar','关闭':'Close','编辑项目':'Edit project','添加一至两张床头照片':'Attach one or two photos',
  '项目消息':'Project message','项目预览':'Project preview','聊天记录':'Conversation','你':'You','助手':'Assistant','正在生成设计…':'Designing…',
  '正在等待模型回复…':'Waiting for a reply…','本地生成方案':'Create locally','项目已核对，可导出开工包':'Ready to export',
  '电子硬件':'Electronics','接线 / 固件':'Wiring / firmware','CNC 切割':'CNC','工艺':'Process','项目工艺':'Manufacturing',
  '导出 PCB 打样包':'Export PCB fabrication files','上一版':'Previous','下一版':'Next','产品视图':'Product view','床头场景':'Room view','关灯':'Turn off','开灯':'Turn on',
  'PCB 设计需求':'PCB brief','嘉立创官网 ↗':'JLC ↗','多 Agent 协作 · 每轮 3 次请求':'Team · 3 requests per round',
  '一键使用 Codex':'Use Codex','主规划师':'Lead','结构与制造':'Fabrication','API 地址':'API URL','模型 ID':'Model ID','移除连接':'Remove',
  '填写服务商提供的模型名':'Model name from your provider','填写模型名':'Model name','设置已应用，发送消息即可连接。':'Settings saved. Send a message to connect.',
  '已切换到本地规划。':'Local mode enabled.','你想做什么？':'What would you like to build?','手头的器件':'Available components','选填':'Optional','例如 Raspberry Pi Pico、SHT31':'Raspberry Pi Pico, SHT31',
  '重新生成方案':'Rebuild project','更改项目描述或器件后重新生成，将替换当前方案并清除核对状态。':'Rebuilding after changes replaces the current plan and resets checks.',
  '连接模型后，电子项目会自动查阅器件资料，并将型号、引脚、零件尺寸及指定线材发送给模型。每次生成线束方案会额外调用一次模型。':'Connected mode looks up device documentation and sends device names, pins, dimensions and wire specs to the model. Wire design adds one model call.',
  '沿用本机登录，无需 API Key。发送时将对话及项目交给 Codex CLI，使用账号额度。切换会清空当前对话。':'Use your local Codex login. Chats and projects go to Codex CLI and use your quota. Switching clears the conversation.',
  '只在本机保存模型和地址。密钥仅本次运行有效。切换配置会清空对话上下文，保留项目。':'Model and endpoint stay on this device. Keys last one session. Switching clears chat but keeps your project.',
  '两位专家并行设计，主规划师复核后统一更新。三次请求会发送对话和项目，主规划师也会收到专家建议。可为多个角色选择同一模型。':'Two specialists work in parallel. The lead reviews both proposals. All three receive chat and project data. Roles can share a model.',
  '查看电气接线图 ↗':'Wiring diagram ↗','查看尺寸与材料图 ↗':'Dimensioned drawing ↗','指定线束规格':'Wire specifications','连接模型设计线束':'Connect a model to design wiring','联网设计线束':'Design wiring online',
  '壁厚 · mm':'Wall · mm','板厚 · mm':'Thickness · mm','孔径 · mm':'Hole Ø · mm','开口外壳':'Open enclosure','四孔安装面板':'Four-hole plate','实心板':'Solid plate','矩形面板':'Panel',
  '已核对板型、器件、接线和 USB 数据线':'Checked board, parts, wiring and USB data cable','已核对尺寸、壁厚和打印材料':'Checked dimensions, wall thickness and material','已核对板厚、轮廓和刀具可达性':'Checked thickness, profile and tool access',
  '切至透视':'Perspective','合起装配':'Assemble','收起':'Collapse','适应窗口':'Fit','工程图':'Drawings','装配示意':'Assembly','串口验收（开工后）':'Serial validation',
  '核对电子器件和接线':'Check parts and wiring','核对 3D 打印规格':'Check 3D print','核对 CNC 规格':'Check CNC',
  '载入示例会替换当前项目和核对状态，继续吗？':'Replace this project and its checks with the example?',
  '已载入示例。可以查看 Pico 和 SHT31 的接线，或切换到外壳和安装板。':'Example loaded. Review Pico and SHT31 wiring, enclosure and mounting plate.',
  '发送给所选主模型 · 可写明台面宽度':'Sent to the lead model. Include the table width.',
  '请先在「模型与 API」连接视觉模型，照片已保留。':'Connect a vision model first. Your photos are still attached.',
  '载入示例':'Load example','阳台温湿度站示例':'Weather station example','分享 ZIP':'Share ZIP'
};
export function resolveLanguage(tag=''){
  const lower=tag.toLowerCase();
  if(/^zh-(hant|tw|mo|hk)/.test(lower))return 'zh-TW';
  return Object.keys(languages).find(k=>k.toLowerCase()===lower)||
    Object.keys(languages).find(k=>k.split('-')[0]===lower.split('-')[0])||'en';
}
let pack={},code='zh-CN',sequence=0;
export function t(s){
  if(code==='zh-CN'||typeof s!=='string')return s;
  if(Object.hasOwn(pack,s))return pack[s];
  if(s.endsWith(' · mm')&&Object.hasOwn(pack,s.slice(0,-5)))return t(s.slice(0,-5))+' · mm';
  const aliases={'床头灯':'灯具','填入温湿度站示例':'载入温湿度站示例','项目消息':'项目对话','撤销这轮':'撤销','重做这轮':'重做','项目预览':'整体预览','示例 · 未载入':'示例','你想做什么？':'今天想做什么？','描述项目，或输入「外壳宽改为 60」':'描述你的想法，或直接调整右侧的项目。'};
  if(Object.hasOwn(aliases,s))return t(aliases[s]);
  if(s==='＋ 照片'||s==='＋ 添加模型')return '＋ '+t(s.slice(2));
  if(s==='示例 ↗'||s==='可附照片 ↗')return t(s==='示例 ↗'?'示例':'照片')+' ↗';

  if(['长 · mm','宽 · mm','高 · mm'].includes(s))return t(s[0]+'度')+' · mm';
  return Object.hasOwn(fallback,s)?fallback[s]:s;
}
export const locale=()=>code;
const bindings=[];
function bind(){
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const n=walker.currentNode,src=n.data.trim();
    if(!/[\u3400-\u9fff]/.test(src)||n.parentElement.closest('script,textarea'))continue;
    if(n.parentElement.tagName==='OPTION'&&!n.parentElement.hasAttribute('value'))n.parentElement.value=src;
    const original=n.data;
    bindings.push(()=>{if(n.isConnected)n.data=original.replace(src,()=>t(src));});
  }
  for(const el of document.querySelectorAll('[placeholder],[aria-label],[title]')){
    for(const key of ['placeholder','aria-label','title']){
      const src=el.getAttribute(key);
      if(src)bindings.push(()=>el.setAttribute(key,t(src)));
    }
  }
}
export async function initLanguage(){
  const select=document.getElementById('language');
  bind();
  for(const [id,label] of Object.entries(languages))select.add(new Option(label,id));
  async function change(id){
    const token=++sequence;
    try{
      const data=id==='zh-CN'?{}:await fetch(new URL((window.harnessDesktop?.mobile?'./assets/':'../assets/')+'locales/'+id+'.json',document.baseURI)).then(r=>r.json());
      if(token!==sequence)return;
      code=id;pack=data;
    }catch{if(token!==sequence)return;select.value=code;return;}
    select.value=code;
    document.documentElement.lang=code;
    document.documentElement.dir=['ar','fa'].includes(code)?'rtl':'ltr';
    document.title='Human Harness · '+t('项目对话');
    for(const update of bindings)update();
    document.dispatchEvent(new Event('hh-language'));
  }
  select.onchange=async()=>{
    await change(select.value);
    try{localStorage.setItem('hh-lang',code);}catch{}
  };
  let saved;
  try{saved=localStorage.getItem('hh-lang');}catch{}
  await change(resolveLanguage(saved||navigator.language));
}
