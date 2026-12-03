/** V20.7.43 · Auditable extraction of classic inline scripts.
 * Usage: node scripts/migrate-inline-runtime-20743.mjs --verify
 *        node scripts/migrate-inline-runtime-20743.mjs --list
 * This release extracts only the 12 final low-risk scripts. Other scripts remain
 * inline until separately validated with browser and regression tests.
 * Does not touch application data, Supabase or IndexedDB.
 */
import {readFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(readFileSync(join(root,'scripts/inline-runtime-manifest-20743.json'),'utf8'));
const digest=s=>createHash('sha256').update(s).digest('hex');
const html=readFileSync(join(root,'index.html'),'utf8');
const scriptRE=/<script\b(?<attrs>[^>]*)>(?<body>[\s\S]*?)<\/script\s*>/gi;
const idRE=/\bid="([^"]+)"/;
const refs=Array.from(html.matchAll(scriptRE)).map(match=>({match,id:match.groups.attrs.match(idRE)?.[1]}));
export function verifyInlineRuntime(){
 assert.equal(manifest.schema,'vc-inline-architecture/1');
 assert.equal(manifest.originalInlineCount,64);
 assert.equal(manifest.scripts.length,64);
 const recovered=new Map();let total=0;
 const list=[];
 for(const row of manifest.scripts){
  const tag=refs.find(r=>r.id===row.id);
  assert.ok(tag,`Missing classic script slot ${row.id}`);
  const attrs=tag.match.groups.attrs;
  let body;
  if(row.status==='extracted'){
   assert.ok(existsSync(join(root,row.path)),`Missing external script ${row.path}`);
   assert.ok(attrs.includes(`src="./${row.path}?v=${row.release||'20.7.43'}"`),`Wrong script URL ${row.id}`);
   assert.equal(tag.match.groups.body,'',`External script must not execute a second inline body: ${row.id}`);
   body=readFileSync(join(root,row.path),'utf8');
  }else{
   assert.ok(!/\bsrc\s*=/.test(attrs),`Pending script already external: ${row.id}`);
   body=tag.match.groups.body;
  }
  assert.equal(Buffer.byteLength(body),row.bytes,`Incorrect body length ${row.id}`);
  assert.equal(digest(body),row.sha256,`Changed script contents ${row.id}`);
  new Script(body,{filename:row.path});
  recovered.set(row.id,body);
  list.push([html.indexOf(tag.match[0]),row.order,row.id]);total+=row.bytes;
 }
 assert.deepEqual(list.map(r=>r[1]),[...list].sort((a,b)=>a[0]-b[0]).map(r=>r[1]),'Classic execution order changed');
 const reconstructed=html.replace(scriptRE,(whole,attrs,body)=>{
  const id=attrs.match(idRE)?.[1];const original=recovered.get(id);
  if(original===undefined||!/\bsrc="\.\/inline-v2074[345]-/.test(attrs))return whole;
  return `<script id="${id}">${original}</script>`;
 });
 assert.equal(digest(reconstructed),manifest.sourceIndexSha256,'Reinserting the scripts must exactly restore pre-migration index.html');
 const sw=readFileSync(join(root,'service-worker.js'),'utf8');
 const cachePaths=Array.from(sw.matchAll(/'\.\/(inline-v2074[345]-[^']+\.js)'/g),m=>m[1]);
 assert.deepEqual(cachePaths,manifest.scripts.filter(r=>r.status==='extracted').map(r=>r.path),'PWA must precache all extracted scripts in order');
 assert.equal(new Set(cachePaths).size,cachePaths.length);
 return {total:manifest.scripts.length,extracted:cachePaths.length,pending:manifest.scripts.length-cachePaths.length,bytes:total};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const action=process.argv[2]||'--verify';
 if(action==='--list'){
  for(const row of manifest.scripts)console.log(`${String(row.order).padStart(2,'0')} ${row.status.padEnd(10)} ${row.id}`);
 }else if(action==='--verify'){
  const result=verifyInlineRuntime();
  console.log(`INLINE AUDIT OK: ${result.extracted}/${result.total} external scripts, ${result.pending} pending, ${result.bytes} bytes preserved exactly`);
 }else throw new Error('Unsupported action. Use --verify or --list; migration must be reviewed before modifying production files.');
}
