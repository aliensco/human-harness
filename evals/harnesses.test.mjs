import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localModels,claude} from '../desktop/harnesses.cjs';
import {sendChat} from '../desktop/chat.cjs';
import {planRound,designWire} from '../docs/assets/team.mjs';

test('local discovery lists model ids only and never follows redirects',async()=>{
  const server={base:'http://127.0.0.1:1234/v1'};
  const found=await localModels(server,async(url,init)=>{
    assert.equal(url,server.base+'/models');
    assert.equal(init.redirect,'error');
    assert.equal(init.headers,undefined);
    return {ok:true,json:async()=>({data:[{id:'a'},{id:'a'},{id:''},{id:'b'}]})};
  });
  assert.deepEqual(found.models,['a','b']);
  assert.equal((await localModels(server,async()=>({ok:false,status:401}))).status,'key');
  assert.equal((await localModels(server,async()=>{throw Error()})).status,'offline');
});

test('Claude Code uses the native bridge in planning and wire design',async()=>{
  const config={mode:'single',assignments:{lead:'a'},profiles:[{id:'a',provider:'claudeCode',base:'claude:local',model:'Claude Code',key:''}]};
  const send=async (c,m,p)=>{
    assert.equal(c.protocol,'claudeCode');
    return sendChat(c,m,p,()=>assert.fail('HTTP called'),async()=>({reply:c.agent==='wire'?
      JSON.stringify({material:'铜',gauge:'26 AWG',length:80,reason:'走线'}):'ok'}));
  };
  const result=await planRound(config,[{role:'user',content:'hello'}],{},send);
  assert.equal(result.reply,'ok');
  const design=await designWire(config,{chat:send,research:async()=>[]},{board:'pico',modules:['SHT31']});
  assert.equal(design.values.length,80);
  assert.ok((await claude('',[],['photo'])).error);
});
