/* V20.7.25 · Read-only retirement preview. NEVER deletes, moves or edits files.
 * A clean static scan is NOT authorization to delete until real device/PWA
 * tests and an independently saved rollback have been confirmed. */
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {auditRuntimeAssets} from './audit-runtime-assets.mjs';
import {CLASSIC_BUILD_SOURCES,renderClassicAsset} from './build-classic-assets.mjs';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const CLIENT_SOURCE=/\.(?:html|webmanifest|js|mjs|css|ts)$/i;
const NAME_RE=/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/;
const REQUIRES_DEVICE_CHECKS=[
 'Scouting, Punto y Deshacer en PC y móvil',
 'guardado local, restauración e IndexedDB tras cierre forzado',
 'sincronización Supabase entre dos dispositivos',
 'instalación y actualización PWA, vídeo y modo sin conexión'
];
const EXPECTED_TEXT_ONLY=new Map([
 ['135-vc1650-custom-worksheets.js','124-vc16155-analyst-studio.js'],
 ['184-vc1933-analysis-engine.js','193-vc19312-video-scoreboard.js']
]);

function walk(dir){
 if(!existsSync(dir))return [];
 const items=[];
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const resolved=path.join(dir,entry.name);
  if(entry.isDirectory())items.push(...walk(resolved));
  else if(entry.isFile())items.push(resolved);
 }
 return items;
}
function blockComments(text){
 return Array.from(text.matchAll(/\/\*[\s\S]*?\*\//g),m=>[m.index,m.index+m[0].length]);
}
function contexts(file,text,name,blocks){
 const findings=[];
 let at=0;
 while((at=text.indexOf(name,at))!==-1){
  const start=text.lastIndexOf('\n',at-1)+1;
  const end=text.indexOf('\n',at);
  const line=text.slice(start,end<0?text.length:end);
  const comment=blocks.some(([a,b])=>a<=at&&at+name.length<=b);
  let kind='active-reference';
  if(comment)kind='provenance-comment';
  else if(new RegExp('\\brequire\\s*\\(\\s*[\\\'"]\\./'+name.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')+'[\\\'"]\\s*\\)').test(line))
   kind='node-require';
  else if(EXPECTED_TEXT_ONLY.get(name)===file&&
   (line.includes('Comprueba el archivo '+name)||line.includes('('+name+')')))
   kind='diagnostic-text';
  findings.push({file,line:text.slice(0,at).split('\n').length,kind});
  at+=name.length;
 }
 return findings;
}

export function createCleanupPreview(root=ROOT){
 root=path.resolve(root);
 const baseline=auditRuntimeAssets(root);
 if(baseline.errors.length)throw Error('Asset audit failed: '+baseline.errors.join(' | '));
 const manifest=JSON.parse(readFileSync(path.join(root,'scripts/retained-legacy-assets.json'),'utf8'));
 if(manifest.policy!=='KEEP_UNTIL_MIGRATION_FINISHED')throw Error('Retirement policy changed');
 const list=manifest.groups.flatMap(group=>group.files.map(name=>({name,identifiedIn:group.identifiedIn})));
 const unique=new Set(list.map(item=>item.name));
 if(unique.size!==list.length||list.some(x=>!NAME_RE.test(x.name)))throw Error('Unsafe/duplicate retirement target');
 const candidates=new Set(unique);
 const top=readdirSync(root,{withFileTypes:true})
  .filter(item=>item.isFile()&&CLIENT_SOURCE.test(item.name)&&!candidates.has(item.name))
  .map(item=>path.join(root,item.name));
 const clientSources=[...top,...walk(path.join(root,'src')).filter(file=>CLIENT_SOURCE.test(file))];
 const sources=clientSources.map(file=>{
  const content=readFileSync(file,'utf8');
  return {name:path.relative(root,file).replaceAll(path.sep,'/'),content,blocks:blockComments(content)};
 });
 // Include generated browser scripts even when they have no root copy.
 for(const name of Object.keys(CLASSIC_BUILD_SOURCES)){
  const content=renderClassicAsset(root,name).toString('utf8');
  sources.push({name,content,blocks:blockComments(content)});
 }
 const dist=path.join(root,'dist');
 if(!existsSync(path.join(dist,'index.html')))throw Error('Vite dist missing; run npm run build first');
 const rows=[];
 for(const entry of list){
  const full=path.join(root,entry.name);
  const present=existsSync(full)&&statSync(full).isFile();
  if(!present){rows.push({...entry,status:'already-absent'});continue;}
  const body=readFileSync(full);
  const findings=sources.flatMap(src=>contexts(src.name,src.content,entry.name,src.blocks));
  const actual=Array.from(new Set(findings.filter(f=>f.kind==='provenance-comment').map(f=>f.file)));
  const replacements=actual.filter(name=>{
   const source=sources.find(s=>s.name===name)?.content||'';
   return source.includes('SOURCE_BEGIN:'+entry.name)&&source.includes('SOURCE_END:'+entry.name);
  });
  const otherComments=actual.filter(name=>!replacements.includes(name));
  const imports=findings.filter(f=>f.kind==='node-require');
  const messages=findings.filter(f=>f.kind==='diagnostic-text');
  const unknown=findings.filter(f=>f.kind==='active-reference');
  const deployed=existsSync(path.join(dist,entry.name));
  // If any source reference cannot be explained, fail closed: manual review.
  let status='static-clean';
  if(deployed||unknown.length||otherComments.length)status='needs-review';
  else if(imports.length)status='node-fallback';
  else if(messages.length)status='diagnostic-text';
  rows.push({...entry,status,bytes:body.length,
   sha256:createHash('sha256').update(body).digest('hex'),
   replacementBundles:replacements,observations:findings,
   publishedByVite:deployed});
 }
 const counts=Object.fromEntries(
  ['static-clean','node-fallback','diagnostic-text','needs-review','already-absent']
   .map(status=>[status,rows.filter(row=>row.status===status).length]));
 const summary={candidateFiles:rows.length,present:rows.length-counts['already-absent'],
  absent:counts['already-absent'],counts,version:manifest.updatedIn,
  readyToDeleteNow:false,needsRealValidation:REQUIRES_DEVICE_CHECKS};
 return {schema:'vc-retirement-preview/1',summary,files:rows};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const preview=createCleanupPreview();
  if(process.argv.includes('--json'))console.log(JSON.stringify(preview,null,2));
  else {
   const {summary}=preview;
   console.log('LIMPIEZA EN ESPERA · '+summary.version);
   console.log(summary.present+' archivos históricos presentes · '+summary.absent+' ya ausentes');
   console.log(summary.counts['static-clean']+' sin referencias activas detectadas; '+
    summary.counts['node-fallback']+' rutas Node; '+
    summary.counts['diagnostic-text']+' mensajes antiguos; '+
    summary.counts['needs-review']+' otros casos a revisar.');
   if(summary.present===0)
    console.log('FUENTE REDUCIDA: los 78 originales solo se conservan en el respaldo previo. No hay cambios automáticos en GitHub; validar Vite publicado antes de la limpieza manual.');
   else console.log('NO ELIMINAR: antes hacen falta las pruebas reales PC/móvil/PWA/Supabase/recuperación.');
  }
 }catch(error){console.error('RETIREMENT PREVIEW:',error.message);process.exitCode=1;}
}
