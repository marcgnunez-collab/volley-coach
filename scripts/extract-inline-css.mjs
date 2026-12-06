/* V20.7.37 · Extrae el CSS inline de index.html a hojas externas.
 *
 * Uso:
 *   node scripts/extract-inline-css.mjs            → simulación (no escribe nada)
 *   node scripts/extract-inline-css.mjs --apply    → escribe index.html y las hojas
 *
 * Garantías (el script se detiene si alguna falla):
 *  1. El ORDEN relativo de todas las hojas (inline, <link> y nuevas) no cambia.
 *  2. Cada bloque CSS extraído es idéntico, carácter por carácter, al original.
 *  3. Los estilos críticos de primer pintado siguen inline y en su posición.
 *  4. Ningún <style> que viva dentro de un <script> se toca.
 * No modifica ningún .js, ningún <link> existente ni el service worker (eso lo
 * hace --apply en un paso explícito y comprobado).
 */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const APPLY=process.argv.includes('--apply');
const VERSION='20.7.37';
const KEEP_INLINE=new Set(['vc59-startup-style','v118-first-paint-style']);
const FILE=n=>`inline-styles-${String(n).padStart(2,'0')}.css`;
const MARK=id=>`/* ---- inline:${id} ---- */`;
const MARK_RE=/^\/\* ---- inline:(.*?) ---- \*\/\n/gm;

const html=readFileSync(path.join(ROOT,'index.html'),'utf8');
if(html.includes('<!--vc-html:'))throw Error('Historical extraction is retired on modular HTML sources');
if(html.includes('inline-styles-01.css'))throw Error('index.html ya fue procesado; nada que hacer.');

// 1) Tokenizar en orden de documento.
const scripts=[...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)].map(m=>[m.index,m.index+m[0].length]);
const inScript=pos=>scripts.some(([a,b])=>pos>=a&&pos<b);
const tokens=[];
for(const m of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>|<link\b[^>]*rel="stylesheet"[^>]*>/gi)){
 if(inScript(m.index))throw Error('Hay un <style> dentro de un <script>; el script no lo soporta.');
 if(m[0].toLowerCase().startsWith('<style')){
  const attrs=m[1]||'';
  if(/\bmedia=/.test(attrs))throw Error('<style media=...> no soportado.');
  const id=(attrs.match(/\bid="([^"]+)"/)||[])[1]||'(sin-id)';
  tokens.push({kind:'style',start:m.index,end:m.index+m[0].length,id,css:m[2],keep:KEEP_INLINE.has(id)});
 }else{
  tokens.push({kind:'link',start:m.index,end:m.index+m[0].length,raw:m[0],
   href:(m[0].match(/href="([^"]+)"/)||[])[1]});
 }
}
const originalSequence=tokens.map(t=>t.kind==='link'?'L:'+t.href:(t.keep?'K:':'S:')+t.id+':'+t.css.length);

// 2) Agrupar en tandas consecutivas extraíbles (una tanda se corta con un <link> o un estilo crítico).
const runs=[];let current=null;
for(const t of tokens){
 if(t.kind==='style'&&!t.keep){
  if(!current){current={items:[]};runs.push(current);}
  current.items.push(t);
 }else current=null;
}
runs.forEach((r,i)=>{r.file=FILE(i+1);r.href=`./${r.file}?v=${VERSION}`;
 r.text=r.items.map(t=>MARK(t.id)+'\n'+t.css).join('\n');});

// 3) Reescribir index.html (de atrás hacia delante para no invalidar posiciones).
let out=html;
const edits=[];
for(const r of runs){
 r.items.forEach((t,i)=>{
  let end=t.end;if(out[end]==='\n')end++;
  edits.push({start:t.start,end,text:i===0?`<link rel="stylesheet" href="${r.href}">\n`:''});
 });
}
edits.sort((a,b)=>b.start-a.start);
for(const e of edits)out=out.slice(0,e.start)+e.text+out.slice(e.end);

// 4) Verificación de equivalencia.
const newTokens=[...out.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>|<link\b[^>]*rel="stylesheet"[^>]*>/gi)];
const expanded=[];
for(const m of newTokens){
 if(m[0].toLowerCase().startsWith('<style')){
  const id=(m[1].match(/\bid="([^"]+)"/)||[])[1]||'(sin-id)';
  if(!KEEP_INLINE.has(id))throw Error('Quedó un <style> inline no previsto: '+id);
  expanded.push('K:'+id+':'+m[2].length);
 }else{
  const href=(m[0].match(/href="([^"]+)"/)||[])[1];
  const run=runs.find(r=>r.href===href);
  if(!run){expanded.push('L:'+href);continue;}
  // Releer el texto exacto que se escribirá y recuperar cada bloque.
  const parts=run.text.split(/(?=^\/\* ---- inline:.*? ---- \*\/\n)/m);
  if(parts.length!==run.items.length)throw Error('Número de bloques distinto en '+run.file);
  parts.forEach((p,i)=>{
   // Todos los bloques menos el último llevan el '\n' que los une.
   const body=p.replace(MARK_RE,'').replace(i<parts.length-1?/\n$/:/(?!)/,'');
   const orig=run.items[i].css;
   if(body!==orig)throw Error('Bloque alterado: '+run.items[i].id);
   expanded.push('S:'+run.items[i].id+':'+run.items[i].css.length);
  });
 }
}
if(JSON.stringify(expanded)!==JSON.stringify(originalSequence))
 throw Error('El orden de la cascada NO coincide con el original.');

const kb=n=>(n/1024).toFixed(0)+' KB';
console.log(`Bloques <style> en el original : ${tokens.filter(t=>t.kind==='style').length}`);
console.log(`  se quedan inline (críticos)  : ${tokens.filter(t=>t.keep).length} → ${[...KEEP_INLINE].join(', ')}`);
console.log(`  se extraen                   : ${runs.reduce((n,r)=>n+r.items.length,0)} en ${runs.length} hojas`);
runs.forEach(r=>console.log(`    ${r.file.padEnd(22)} ${String(r.items.length).padStart(3)} bloques  ${kb(Buffer.byteLength(r.text)).padStart(7)}`));
console.log(`index.html: ${kb(Buffer.byteLength(html))} → ${kb(Buffer.byteLength(out))}`);
console.log('VERIFICACIÓN OK: orden de cascada idéntico y cada bloque idéntico carácter a carácter.');

if(!APPLY){console.log('\n(simulación; usa --apply para escribir)');process.exit(0);}
for(const r of runs)writeFileSync(path.join(ROOT,r.file),r.text.endsWith('\n')?r.text:r.text+'\n');
writeFileSync(path.join(ROOT,'index.html'),out);
// Service worker: precachear las hojas nuevas (offline).
const swPath=path.join(ROOT,'service-worker.js');
let sw=readFileSync(swPath,'utf8');
const push=`SHELL.push(${runs.map(r=>`'./${r.file}'`).join(',')});`;
if(!sw.includes(push)){
 const anchor="SHELL.push('./vc2075-video-styles-extracted.css');";
 if(!sw.includes(anchor))throw Error('No encuentro el punto de inserción en service-worker.js');
 sw=sw.replace(anchor,anchor+'\n'+push);
 writeFileSync(swPath,sw);
}
console.log('\nEscrito: index.html, '+runs.map(r=>r.file).join(', ')+' y service-worker.js');
