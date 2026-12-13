import { CapacitorHttp } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { strToU8, zipSync } from 'fflate';
import { research } from '../desktop/research.cjs';
import { sendChat } from '../desktop/chat.cjs';

async function request(url, init) {
  const response=await CapacitorHttp.post({
    url:url.href, headers:init.headers, data:JSON.parse(init.body),
    disableRedirects:true, connectTimeout:15000, readTimeout:120000, responseType:'json'
  });
  return {ok:response.status>=200 && response.status<300,status:response.status,json:()=>response.data};
}

window.harnessDesktop={
  mobile:true,
  research:ids=>research(ids,async url=>{
    const r=await CapacitorHttp.get({url,responseType:'text',connectTimeout:8500,readTimeout:8500,disableRedirects:true});
    if(r.status!==200)throw Error();
    return r.data;
  }),
  chat(config, messages, project) {
    if(!/^https:\/\//i.test(config.base)) return {error:'手机请使用 HTTPS 服务地址。'};
    return sendChat(config,messages,project,request);
  },
  async exportProject(files) {
    const bytes=zipSync(Object.fromEntries(Object.entries(files).map(([name,value])=>[name,(name==='HH-L1-Gerber.zip'||name==='lamp-preview.jpg')?Uint8Array.from(atob(value.split(',')[1]),c=>c.charCodeAt(0)):strToU8(value)])));
    let binary='';
    for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const {uri}=await Filesystem.writeFile({path:'exports/Human-Harness-'+Date.now()+'.zip',
      data:btoa(binary),directory:Directory.Cache,recursive:true});
    try {
      await Share.share({title:'Human Harness 开工包',files:[uri]});
      return '已打开系统分享，请在目标应用中确认保存。';
    } catch(error) {
      if(/cancel/i.test(error.message)) return null;
      throw error;
    }
  }
};
await import('../docs/assets/chat.mjs');
