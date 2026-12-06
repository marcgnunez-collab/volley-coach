/* Paso 4b: extrae únicamente el bloque aislado indicado, sin alterar su orden.
 * Dry run por defecto; --apply escribe el resultado después de verificarlo. */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const htmlPath=path.join(root,'index.html');
const swPath=path.join(root,'service-worker.js');
const filename='inline-v962-cloud-efficient-runtime.js';
const id='v962-cloud-efficient-runtime';
const html=readFileSync(htmlPath,'utf8');
if(html.includes('<!--vc-html:'))throw Error('Historical extraction is retired on modular HTML sources');
const pattern=new RegExp(`<script id="${id}">([\\s\\S]*?)<\\/script>`,'g');
const matches=[...html.matchAll(pattern)];
if(matches.length!==1)throw Error('Expected exactly one untouched inline runtime');
const body=matches[0][1];
if(!body.startsWith('\n')||!body.endsWith('\n')||body.length<20000)throw Error('Unexpected runtime body');
if(existsSync(path.join(root,filename)))throw Error('Extraction already exists');
if(/document\.write\s*\(|document\.currentScript/.test(body))throw Error('Inline-only browser API found');
const replacement=`<script id="${id}" src="./${filename}"></script>`;
const nextHtml=html.replace(pattern,replacement);
if(nextHtml===html||nextHtml.includes(body))throw Error('HTML extraction failed');
const sw=readFileSync(swPath,'utf8');
const anchor="SHELL.push('./inline-styles-01.css'";
if(!sw.includes(anchor))throw Error('Offline cache anchor missing');
const nextSw=sw.replace(anchor,`SHELL.push('./${filename}');\n${anchor}`);
console.log(`4b pilot: ${body.length} JS characters extracted; synchronous classic script stays in the same position.`);
if(process.argv.includes('--apply')){
 writeFileSync(path.join(root,filename),body.slice(1));
 writeFileSync(htmlPath,nextHtml);
 writeFileSync(swPath,nextSw);
 console.log('Updated index.html, service-worker.js and '+filename);
}else console.log('Dry run. Pass --apply to write.');
