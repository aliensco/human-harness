// The cut list is in mm. One retail unit is a continuous length, never spliced.
export const lengths=[500,1000,2000,5000,10000,20000,50000,100000];
const round=n=>Number(n.toFixed(6));
const candidate='https://ic-item.jd.com/10202519503619.html';
const markets=[
  ['京东','https://search.jd.com/Search?keyword='],
  ['淘宝','https://s.taobao.com/search?q='],
  ['拼多多','https://mobile.yangkeduo.com/search_result.html?search_key=']
];
export function wireOrder(cable,branches,options={}){
  const material=cable?.material?.trim(),mm=Number(cable?.length);
  const gauge=cable?.gauge?.trim().replace(/^(\d{1,2})\s*awg$/i,'$1 AWG');
  if(!material||!gauge||!Number.isFinite(mm)||mm<=0||!Number.isInteger(branches)||branches<1)return null;
  const colors=options.colors===4?4:1;
  const count=branches*4,net=round(mm*count);
  const unit=lengths.find(n=>n>=Math.max(mm,lengths.includes(options.unit)?options.unit:1000));
  if(!unit)return null;
  const perUnit=Math.floor(unit/mm);
  const each=Math.ceil(count/colors/perUnit);
  const units=each*colors;
  const spec=gauge+' '+material;
  const colorText=colors===4?'红、黑、黄、蓝各 '+each+' 件':'单色 '+units+' 件';
  const keyword=gauge.replace(' ','')+' '+material+' 绝缘电子线 '+unit/1000+'米';
  const cut=mm+' mm × '+count+' 根';
  const order=unit/1000+' 米/件 · '+colorText;
  const message='你好，我要买 '+spec+' 单芯绝缘电子线，按 '+order+'。需要裁成 '+cut+
    (colors===4?'（每色 '+branches+' 根）':'')+'，每根连续无接头。请确认导体材质、线规、每件连续米数及能否代裁。';
  const links=markets.map(([name,prefix])=>({name,url:prefix+encodeURIComponent(keyword)}));
  return {spec,colors,count,mm,net,unit,each,units,total:units*unit,left:round(units*unit-net),cut,order,
    keyword,message,links,candidate:gauge==='26 AWG'&&/镀锡.*铜/.test(material)?candidate:null};
}

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function orderPage(p){
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Human Harness · 线材采购单</title>
<style>body{font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif;background:#f6f5f1;color:#1c2328;margin:6vh auto;padding:0 6%;max-width:720px}header{font-weight:700;letter-spacing:.06em;border-bottom:2px solid;padding-bottom:12px}section{padding:20px;background:white;border:1px solid #deded8;border-radius:12px}h1{font-size:clamp(24px,5vw,34px)}h2{margin:0;font-size:21px}a{color:#205477}nav{display:flex;gap:10px;flex-wrap:wrap;margin:22px 0}nav a{background:#1c292c;color:white;padding:10px 16px;text-decoration:none;border-radius:8px}small{color:#525d63}p{overflow-wrap:anywhere}</style>
<header>Human Harness　 /　 线材采购单</header>
<h1>${escape(p.spec)} 绝缘电子线</h1>
<section><h2>${p.order}</h2>裁线 ${p.cut} · 净用量 ${p.net} mm<br>购买 ${p.total/1000} m · 余料 ${p.left} mm</section>
<nav>${p.links.map(link=>'<a rel="noreferrer" href="'+escape(link.url)+'">'+link.name+'搜同规格 ↗</a>').join('')}</nav>
${p.candidate?'<p><a href="'+p.candidate+'">京东候选商品 · 26 AWG 硅胶线 ↗</a>　核对股数、镀锡和每件长度</p>':''}
<small>搜索词</small><p>${escape(p.keyword)}</p>
<small>发给商家</small><section>${escape(p.message)}</section>
<p>按每件 ${p.unit/1000} 米计算。店铺包装不同时，请在工作台调整每件长度。</p></html>`;
}
