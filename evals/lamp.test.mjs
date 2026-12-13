import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLamp,localLamp} from '../docs/assets/lamp.mjs';
import {sendChat} from '../desktop/chat.cjs';

test('bedside design retains functional and aesthetic choices across size changes',()=>{
  const first=localLamp('床头灯，白蜡木，圆筒，15分钟定时');
  const next=localLamp('总高改成165毫米',first);
  assert.equal(next.height,165);
  assert.equal(next.finish,'白蜡木');
  assert.deepEqual(next.features,first.features);
  assert.throws(()=>parseLamp(JSON.stringify({...next,x:-20})));
  assert.throws(()=>localLamp('高度99厘米',first));
});

test('photos go to the selected vision protocol in the last turn only',async()=>{
  const images=['data:image/jpeg;base64,YQ==','data:image/jpeg;base64,Yg=='];
  for(const protocol of ['openai','anthropic']){
    let sent;
    const config={base:'https://example.org',model:'vision',key:'',protocol,agent:'lamp',images};
    const request=async(url,opts)=>{sent=JSON.parse(opts.body);return {ok:true,json:()=>({choices:[{message:{content:'yes'}}],content:[{type:'text',text:'yes'}]})};};
    const messages=[{role:'user',content:'床头灯'}];
    assert.equal((await sendChat(config,messages,'{}',request)).reply,'yes');
    const blocks=sent.messages.at(-1).content;
    assert.equal(blocks.length,3);
    assert.equal(blocks[2].type,protocol==='openai'?'image_url':'image');
    assert.equal(messages[0].content,'床头灯');
    assert.ok((await sendChat({...config,images:images.concat(images)},messages,'{}',request)).error);
  }
});
