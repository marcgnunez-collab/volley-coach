/* Volley Coach V20.7.41: repeatable, intentionally limited postmatch extraction.
   Usage: node scripts/extract-inline-js-batch.mjs --check
   Extraction itself is not automatically re-run because the seven scripts are now external.
*/
import {readIndexHtml} from './html-source.mjs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=f=>readFile(path.join(root,f),'utf8');
const digest=s=>createHash('sha256').update(s).digest('hex');
const name='inline-v5117-v51113-postmatch-stats.js';
const [html,bundle,fixtureText,worker]=await Promise.all([
 readIndexHtml(root),read(name),read('test-audit/fixtures/inline-v5117-v51113-sources.json'),read('service-worker.js')
]);
const fixture=JSON.parse(fixtureText);
if(!html.includes(`src="./${name}?v=20.7.41"`)||!worker.includes(`'./${name}'`))throw Error('Missing HTML/SW reference');
let prev=-1;
for(const source of fixture.scripts){
 const first=`/* VC20741_SOURCE_BEGIN:${source.id} */\n`;
 const last=`\n/* VC20741_SOURCE_END:${source.id} */`;
 const a=bundle.indexOf(first),b=bundle.indexOf(last,a+first.length);
 if(a<prev||b<0||digest(bundle.slice(a+first.length,b))!==source.sha256)throw Error('Invalid original source '+source.id);
 prev=b;
}
console.log('PASS: 7 fuentes en orden, integridad SHA-256, HTML y precaché.');
