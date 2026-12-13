import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planRound,preferences} from '../docs/assets/team.mjs';
import {sendChat} from '../desktop/chat.cjs';

const config={mode:'team',assignments:{hardware:'a',structure:'b',lead:'a'},profiles:[
  {id:'a',base:'https://a.test/v1',key:'private-a',provider:'openai',model:'model-a'},
  {id:'b',base:'https://b.test/v1',key:'private-b',provider:'anthropic',model:'model-b'}
]};
const messages=[{role:'user',content:'外壳宽改为 60'}];

test('specialists overlap and only the lead produces the final response',async()=>{
  const calls=[];
  let resolve;
  const wait=new Promise(done=>{resolve=done});
  const round=planRound(config,messages,{},async (p,chat)=>{
    calls.push(p.agent);
    if(p.agent==='lead'){
      assert.match(chat.at(-1).content,/hardware advice/);
      assert.match(chat.at(-1).content,/structure advice/);
      return {reply:'single decision'};
    }
    await wait;
    return {reply:p.agent+' advice'};
  });
  assert.deepEqual(calls,['hardware','structure']);
  resolve();
  const result=await round;
  assert.equal(result.reply,'single decision');
  assert.equal(result.notes.length,2);
  assert.equal(messages[0].content,'外壳宽改为 60');
  assert.doesNotMatch(JSON.stringify(preferences(config)),/private-/);
});

test('a failed specialist prevents synthesis',async()=>{
  const calls=[];
  await assert.rejects(planRound(config,messages,{},async p=>{
    calls.push(p.agent);
    return p.agent==='hardware'?{error:'401'}:{reply:'ok'};
  }),/401/);
  assert.deepEqual(calls,['hardware','structure']);
});

test('isolated credentials, endpoints and message formats',async()=>{
  const urls=[];
  await planRound(config,messages,{},(p,m,s)=>sendChat(p,m,s,async(url,options)=>{
    const body=JSON.parse(options.body);
    urls.push(url.href);
    const claude=url.host==='b.test';
    assert.equal(options.headers['x-api-key'],claude?'private-b':undefined);
    assert.equal(options.headers.Authorization,claude?undefined:'Bearer private-a');
    assert.equal(claude?body.messages[0].role:body.messages[1].role,'user');
    assert.equal(options.redirect,'error');
    assert.doesNotMatch(options.body,/private-/);
    return {ok:true,json:async()=>claude?{content:[{type:'text',text:'structure'}]}:{choices:[{message:{content:'ok'}}]}};
  }));
  assert.deepEqual(urls,['https://a.test/v1/chat/completions','https://b.test/v1/messages','https://a.test/v1/chat/completions']);
});

test('single mode makes one call',async()=>{
  const calls=[];
  await planRound({...config,mode:'single'},messages,{},async p=>{
    calls.push(p.agent);
    return {reply:'ok'};
  });
  assert.deepEqual(calls,['single']);
});
