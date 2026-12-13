import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {languages} from '../docs/assets/languages.mjs';
import {resolveLanguage} from '../docs/assets/i18n.mjs';
import {sendChat} from '../desktop/chat.cjs';

test('language selection recognizes regional variants',()=>{
  for(const id in languages)assert.equal(resolveLanguage(id),id);
  for(const [tag,id] of Object.entries({'zh-Hant-HK':'zh-TW','zh-CN':'zh-CN','pt-PT':'pt-BR','en-AU':'en','xx':'en','ar-EG':'ar'}))
    assert.equal(resolveLanguage(tag),id);
});
test('all onboarding pages link to each other and UI keys match',()=>{
  const read=p=>readFileSync(p,'utf8');
  const packs=id=>JSON.parse(read('docs/assets/locales/'+id+'.json'));
  const keys=Object.keys(packs('zh-CN'));
  const codes=Object.keys(languages);
  for(const id of codes){
    const pack=packs(id);
    assert.deepEqual(Object.keys(pack),keys);
    assert.ok(Object.values(pack).every(v=>v.trim()));
    const path=id==='zh-CN'?'README.zh-CN.md':id==='en'?'README.md':'guides/'+id+'.md';
    const nav=read(path).split('</p>')[0];
    const links=[...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(links).size,codes.length-1);
    for(const href of links)assert.ok(existsSync(resolve(dirname(path),href)),href);
  }
});
test('model receives the selected language without changing project fields',async()=>{
  let system;
  await sendChat({agent:'single',model:'test',protocol:'codex',base:'codex:local',key:'',locale:'ja'},[{role:'user',content:'test'}],'{}',null,async s=>{system=s;return {reply:'ok'};});
  assert.match(system,/Use ja/);
  assert.match(system,/hh-project/);
});
