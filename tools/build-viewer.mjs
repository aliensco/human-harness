import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
const license=await readFile('node_modules/three/LICENSE','utf8');
await build({
  entryPoints:['desktop/viewer.mjs'],bundle:true,format:'esm',minify:true,
  banner:{js:'/*\n'+license+'\n*/'},outfile:'docs/assets/viewer.mjs'
});
