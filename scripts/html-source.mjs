/* Canonical HTML source. Assemble before Vite resolves any tags, without writing
 * generated HTML into Git. No network or browser dependency at startup. */
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
export const HTML_MANIFEST='scripts/html-fragments.json';
const SLOT=/<!--vc-html:([a-z][a-z0-9-]*)-->\r?\n/g;
export function readHtmlManifest(root){
 const manifest=JSON.parse(readFileSync(path.join(root,HTML_MANIFEST),'utf8'));
 if(!manifest||Array.isArray(manifest)||typeof manifest!=='object'||!Object.keys(manifest).length)throw Error('Invalid HTML fragment manifest');
 const seen=new Set();for(const [id,file] of Object.entries(manifest)){
  if(!/^[a-z][a-z0-9-]*$/.test(id)||typeof file!=='string'||!/^src\/(?:app\/html|features\/[a-z-]+\/views)\/[a-z-]+\.html$/.test(file)||seen.has(file))throw Error('Invalid or duplicate HTML fragment: '+id);
  seen.add(file);
 }
 return manifest;
}
export function assembleIndexHtml(root,html){
 const manifest=readHtmlManifest(root),used=[];
 const assembled=html.replace(SLOT,(_,id)=>{
  if(!Object.hasOwn(manifest,id)||used.includes(id))throw Error('Unknown or duplicate HTML slot: '+id);
  used.push(id);
  const body=readFileSync(path.join(root,manifest[id]),'utf8');
  if(!body.trim()||body.includes('<!--vc-html:'))throw Error('Empty or nested HTML fragment: '+id);
  return body;
 });
 if(assembled.includes('<!--vc-html:')||used.join('\n')!==Object.keys(manifest).join('\n'))throw Error('Missing, invalid or reordered HTML slots');
 return assembled;
}
// Synthetic fixtures and already compiled dist/index.html have no manifest.
// A real source checkout MUST assemble, including if all its slots vanished.
export function readIndexHtml(root){
 const raw=readFileSync(path.join(root,'index.html'),'utf8');
 if(existsSync(path.join(root,HTML_MANIFEST))||raw.includes('<!--vc-html:'))return assembleIndexHtml(root,raw);
 return raw;
}
