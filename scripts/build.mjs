import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const read=name=>fs.readFileSync(name,'utf8').replaceAll('\r\n','\n').trimEnd();
const version=JSON.parse(read('package.json')).version;
const output=read('src/index.html')
  .replaceAll('@@version@@',version)
  .replace('@@license@@',()=>read('LICENSE'))
  .replace('@@style@@',()=>read('src/style.css'))
  .replace('@@code@@',()=>read('src/locale.js')+'\n'+read('src/core.mjs').replace(/^import .*;$/gm,'')+'\n\n'+read('src/ui.js'))+'\n';
if (/@@[a-z]+@@/.test(output)) throw Error('Unresolved template placeholder');
if (process.argv.includes('--check')) {
  if (output!==read('LXLineMemo.html')+'\n') throw Error('LXLineMemo.html is stale. Run node scripts/build.mjs');
} else {
  fs.writeFileSync('LXLineMemo.html',output);
}
console.log('LXLineMemo '+version+' · '+Buffer.byteLength(output)+' bytes');
