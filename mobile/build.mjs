import { build } from 'esbuild';
import { cp, copyFile, mkdir, rm, readFile, writeFile } from 'node:fs/promises';

await rm('dist-mobile/assets',{recursive:true,force:true});
await mkdir('dist-mobile/assets',{recursive:true});
for (const file of ['daylight.css','import-panel.css','workspace.css','devices.json','human-harness-logo.png']) {
  await copyFile('docs/assets/'+file,'dist-mobile/assets/'+file);
}
await cp('docs/assets/locales','dist-mobile/assets/locales',{recursive:true});
const html=(await readFile('docs/workspace/index.html','utf8'))
  .replace('<body>', '<body class="compact" data-page="chat">')
  .replaceAll('../assets/', './assets/')
  .replace(/<script type="module"[^]*?<\/script>\s*<script type="module"[^]*?<\/script>/,
    '<script type="module" src="./bridge.js"></script>')
  .replace('width=device-width','viewport-fit=cover,width=device-width,interactive-widget=resizes-content')
  .replace('右侧的项目','预览中的项目')
  .replace('导出开工包','分享 ZIP');
await writeFile('dist-mobile/index.html',html);
await build({entryPoints:['mobile/bridge.js'],bundle:true,format:'esm',target:['ios15.4','chrome100'],
  splitting:true, outdir:'dist-mobile', chunkNames:'assets/[name]-[hash]'});
