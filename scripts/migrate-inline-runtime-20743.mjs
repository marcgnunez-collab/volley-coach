/** V20.7.43 · Auditable extraction of classic inline scripts.
 * Usage: node scripts/migrate-inline-runtime-20743.mjs --verify
 *        node scripts/migrate-inline-runtime-20743.mjs --list
 * V20.7.46: --extract-body-v20746 migrates the 29 remaining body scripts
 * from the exact V20.7.45 source. Four head scripts remain inline by design.
 * Does not touch application data, Supabase or IndexedDB.
 */
import {readIndexHtml} from './html-source.mjs';
import {restoreDv229Html,restoreDv229Inline} from './verify-dv229-ui.mjs';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {restoreCleanup}=createRequire(import.meta.url)('../test-audit/fixtures/vc21530-cleanup.cjs');
const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(readFileSync(join(root,'scripts/inline-runtime-manifest-20743.json'),'utf8'));
const digest=s=>createHash('sha256').update(s).digest('hex');
const html=restoreDv229Html(readIndexHtml(root));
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
  // V21.2.5 changes only the destination of the existing player court.
  // Check the actual active script syntax, then reverse exactly this one port
  // for the original extraction hashes; never refresh the historical digest.
  new Script(body,{filename:row.path});
  // V21.53.0: put back only the overridden code that was removed, before the frozen hash.
  body=restoreCleanup(row.path,body);
  if(row.id==='vc160652-theater-pro-runtime'){
   const guarded="if(!isTheater()){wasTheater=false;/* V21.27.0: quitar una clase ausente también avisa al observador y repetía este ciclo sin fin. */if(drawer.classList.contains('vc1652-court-hidden'))drawer.classList.remove('vc1652-court-hidden')}",historic="if(!isTheater()){wasTheater=false;drawer.classList.remove('vc1652-court-hidden')}";
   assert.equal(body.split(guarded).length,2,'Exactly one approved observer loop guard');
   body=body.replace(guarded,()=>historic);
   const active="const host=$('vc223-players-body')||card;\n     if(slot.parentElement!==host){host.appendChild(slot);changes++}";
   const original='if(slot.parentElement!==card){card.appendChild(slot);changes++}';
   assert.equal(body.split(active).length,2,'Exactly one authorized floating player mount');
   body=body.replace(active,original);
  }
  if(row.id==='v119-autonomous-pro-script'){
   for(const {active,original} of JSON.parse(readFileSync(join(root,'test-audit/fixtures/vc21305-lineup-inline.json'),'utf8'))){assert.equal(body.split(active).length,2,'Exactly one approved lineup change');body=body.replace(active,()=>original);}
  }
  // V21.27.1: aviso de versión nueva sin esperar horas y diagnóstico con la versión real.
  for(const {id,active,original} of JSON.parse(readFileSync(join(root,'test-audit/fixtures/vc21271-update-notice.json'),'utf8'))){if(id!==row.id)continue;assert.equal(body.split(active).length,2,'Exactly one approved update notice change');body=body.replace(active,()=>original);}
  if(row.id==='v841-code-cheat-module')body=restoreDv229Inline(body);
  assert.equal(Buffer.byteLength(body),row.bytes,`Incorrect body length ${row.id}`);
  assert.equal(digest(body),row.sha256,`Changed script contents ${row.id}`);
  new Script(body,{filename:row.path});
  recovered.set(row.id,body);
  list.push([html.indexOf(tag.match[0]),row.order,row.id]);total+=row.bytes;
 }
 assert.deepEqual(list.map(r=>r[1]),[...list].sort((a,b)=>a[0]-b[0]).map(r=>r[1]),'Classic execution order changed');
 const reconstructed=html.replace(scriptRE,(whole,attrs,body)=>{
  const id=attrs.match(idRE)?.[1];const original=recovered.get(id);
  if(original===undefined||!/\bsrc="\.\/inline-v2074[3456]-/.test(attrs))return whole;
  return `<script id="${id}">${original}</script>`;
 });
 // The active scouting bridge requires a fresh revision for the native core.
 // Undo exactly its two approved URLs before checking the frozen historical HTML.
 const version=JSON.parse(readFileSync(join(root,'package.json'),'utf8')).version;
 const revised=`./021-core-scouting-v150-monolithic.js?v=20.7.0&amp;rev=${version}`;
 const historical='./021-core-scouting-v150-monolithic.js?v=20.7.0&amp;rev=20.7.18';
 assert.equal(reconstructed.split(revised).length,3,'the two native core URLs must use the current scouting core revision');
 const trainingRevised=`./002-core-training-v150-monolithic.js?v=20.7.6&amp;rev=${version}`;
 const trainingHistorical='./002-core-training-v150-monolithic.js?v=20.7.6';
 assert.equal(reconstructed.split(trainingRevised).length,3,'the two native training core URLs must use the current release');
 const videoHotfixes=[
  ['./026-v720-clip-studio-module.js?v=16.0.2.1&amp;rev=20.7.10&amp;hotfix=20.7.56&amp;core=20.7.61','./026-v720-clip-studio-module.js?v=16.0.2.1&amp;rev=20.7.10&amp;hotfix=20.7.56'],
  ['\n          <option value="fullhd">Full HD · hasta 1080p / 30 FPS</option>',''],
  ['./026-v720-clip-studio-module.js?v=16.0.2.1&amp;rev=20.7.10&amp;hotfix=20.7.56','./026-v720-clip-studio-module.js?v=16.0.2.1&amp;rev=20.7.10'],
  ['./036-v760-remote-camera-module.js?v=19.2.1&amp;hotfix=21.18.32','./036-v760-remote-camera-module.js?v=19.2.1'],
  ['./028-v740-live-scout-video-module.js?v=20.7.0&amp;rev=20.7.10&amp;hotfix=21.18.34','./028-v740-live-scout-video-module.js?v=20.7.0&amp;rev=20.7.10'],
  ['<option value="fluid">Fluido · 540p / 24 FPS</option>','<option value="fluid">Fluido · 360p / 24 FPS</option>'],
  ['<option value="balanced" selected>Equilibrado · 720p / 25 FPS</option>','<option value="balanced" selected>Equilibrado · 540p / 25 FPS</option>']
 ];
 const tacticalRevised=`./011-v5115-pdf-rosters-script.js?v=16.0.2.1&amp;rev=${version}`;
 const tacticalHistorical='./011-v5115-pdf-rosters-script.js?v=16.0.2.1&amp;rev=20.7.18';
 assert.equal(reconstructed.split(tacticalRevised).length,2,'the tactical registry URL must use the current release');
 let restored=reconstructed.replaceAll(revised,historical).replace(tacticalRevised,tacticalHistorical).replaceAll(trainingRevised,trainingHistorical);
 for(const [active,original] of videoHotfixes)restored=restored.replaceAll(active,original);
 const workspaceTag='<script id="vc2095-scout-workspace" src="./vc2095-scout-workspace.js?v=20.9.5" data-vc-module="true"></script>\n';
 assert.equal(restored.split(workspaceTag).length,2,"one independent workspace loader");
 restored=restored.replace(workspaceTag,'');
 const trainingMenuTag='<script id="vc20101-training-menu" src="./vc20101-training-menu.js?v=20.10.3" data-vc-module="true"></script>\n';
 assert.equal(restored.split(trainingMenuTag).length,2,'one independent training menu loader');
 const trainingCoreTag='<script id="core-training-v150-monolithic"';
 assert.ok(restored.includes(trainingMenuTag+trainingCoreTag),'training menu must load immediately before the native training core');
 restored=restored.replace(trainingMenuTag,'');
 // The recording safety release revised exactly this loader; preserve the frozen HTML hash.
 const recordingRevised='./107-vc16034-recording-pro.js?v=16.0.3.4&amp;rev=21.20.11';
 assert.equal(restored.split(recordingRevised).length,2,'one revised recording safety loader');
 restored=restored.replace(recordingRevised,'./107-vc16034-recording-pro.js?v=16.0.3.4');
 const clipMarksRevised='./106-vc16033-scouting-clips.js?v=19.2.4&amp;rev=21.18.25';
 assert.equal(restored.split(clipMarksRevised).length,2,'one revised clip marks loader');
 restored=restored.replace(clipMarksRevised,'./106-vc16033-scouting-clips.js?v=19.2.4');
 const videoWorkspaceRevised='./162-vc1830-video-workspaces.js?v=18.4.3&amp;rev=21.21.1';
 assert.equal(restored.split(videoWorkspaceRevised).length,2,'one revised video workspace loader');
 restored=restored.replace(videoWorkspaceRevised,'./162-vc1830-video-workspaces.js?v=18.4.3&amp;rev=20.7.15');
 const workflowRevised='./226-vc2040-training-pro-workflow.js?v=20.4.0&amp;rev=20.10.2';
 assert.equal(restored.split(workflowRevised).length,2,'one revised training workflow loader');
 restored=restored.replace(workflowRevised,'./226-vc2040-training-pro-workflow.js?v=20.4.0');
 // V21.2.2–21.2.5 update four asset cache keys, without changing classic script order.
 // Reverse only the exact approved URL changes; all other historical markup
 // and script body hashes remain subject to the original frozen digest.
 const nativeLayoutRevisions=[
  // V21.21.22 revises the existing protected recovery loader, not its position.
  ['./173-vc1915-conflicts-recovery.js?v=20.3.3.1&amp;rev=21.27.1','./173-vc1915-conflicts-recovery.js?v=20.3.3.1'],
  // The release synchronizer owns the scoreboard cache key; its historical loader slot stays fixed.
  [`./193-vc19312-video-scoreboard.js?v=19.3.14&amp;rev=${version}`,'./193-vc19312-video-scoreboard.js?v=19.3.14&amp;rev=20.7.27'],
  ['./099-vc158-bench-runtime.js?v=16.0.2.1&amp;rev=20.7.18&amp;historical=21.18.4&amp;cleanup=21.20.14','./099-vc158-bench-runtime.js?v=16.0.2.1&amp;rev=20.7.18'],
  ['./040-v800-match-mode-module.js?v=20.7.0&amp;rev=21.7.0','./040-v800-match-mode-module.js?v=20.7.0'],
  ['./198-vc193161-distribution-intelligence.js?v=19.3.19.3&amp;rev=20.7.18&amp;setter=21.10.0&amp;evidence=21.20.12&amp;cleanup=21.20.14','./198-vc193161-distribution-intelligence.js?v=19.3.19.3&amp;rev=20.7.18'],
  ['./147-vc1730-analysis-workspace.js?v=19.1.3&amp;rev=20.7.16&amp;shell=21.4.5','./147-vc1730-analysis-workspace.js?v=19.1.3&amp;rev=20.7.16'],
  ['./166-vc1860-training-planner.js?v=19.1.0&amp;rev=20.7.17&amp;ui=21.4.9','./166-vc1860-training-planner.js?v=19.1.0&amp;rev=20.7.17'],
  ['./vc17-workspace.css?v=17.4.1&amp;ui=21.4.9','./vc17-workspace.css?v=17.4.1'],
  ['./inline-styles-04.css?v=20.7.37&amp;ui=21.4.9','./inline-styles-04.css?v=20.7.37'],
  ['./inline-styles-03.css?v=20.7.37&amp;ui=21.4.9','./inline-styles-03.css?v=20.7.37'],
  ['./vc2071-global-reliability-unified.css?v=20.7.1&amp;ui=21.4.9','./vc2071-global-reliability-unified.css?v=20.7.1'],
  ['./vc2071-professional-workspaces-unified.css?v=20.7.1&amp;rev=21.4.9','./vc2071-professional-workspaces-unified.css?v=20.7.1'],
 ['./vc2075-video-styles-extracted.css?v=20.7.5&amp;ui=21.18.35','./vc2075-video-styles-extracted.css?v=20.7.5'],
 ['./038-v780-match-video-hub-module.js?v=19.3.15&amp;review=21.48.0','./038-v780-match-video-hub-module.js?v=19.3.15'],
  ['./vc2075-analysis-ui-unified.js?v=20.7.5&amp;rev=21.4.2&amp;worksheet=21.17.3&amp;historical=21.18.29&amp;evidence=21.20.12&amp;statistics=21.21.6&amp;formulas=21.27.6','./vc2075-analysis-ui-unified.js?v=20.7.5'],
  ['./vc193161-distribution-intelligence.css?v=19.3.19.3&amp;rev=21.3.0','./vc193161-distribution-intelligence.css?v=19.3.19.3'],
  ['./vc19317-video-montage-pro.css?v=19.3.17&amp;timeline=21.21.15','./vc19317-video-montage-pro.css?v=19.3.17'],
  ['./vc2075-review-tools-unified.js?v=20.7.5&amp;rev=20.7.26&amp;worksheet=21.17.3&amp;drawing=21.18.36&amp;montage=21.21.16','./vc2075-review-tools-unified.js?v=20.7.5&amp;rev=20.7.26'],
  ['./213-vc2021-scouting-speed-pro.js?v=20.7.0&amp;rev=21.27.5','./213-vc2021-scouting-speed-pro.js?v=20.7.0'],
  ['./208-vc19320-compatibility-audit.js?v=20.5.0.3&amp;rev=21.14.0','./208-vc19320-compatibility-audit.js?v=20.5.0.3'],
  ['./089-v152-smart-rally-reports-exchange.js?v=16.3.3&amp;rev=21.6.0','./089-v152-smart-rally-reports-exchange.js?v=16.3.3'],

  ['./132-vc1642-video-studio-pro.js?v=18.4.5&amp;rev=20.7.14&amp;layout=21.2.3&amp;sync=21.18.27','./132-vc1642-video-studio-pro.js?v=18.4.5&amp;rev=20.7.14'],
  ['./vc20241-data-volley-layout-refinement.css?v=20.7.2&amp;rev=21.25.5','./vc20241-data-volley-layout-refinement.css?v=20.7.2'],
  ['./216-vc20241-data-volley-layout-refinement.js?v=20.7.2&amp;rev=21.30.0','./216-vc20241-data-volley-layout-refinement.js?v=20.7.2'],
  ['./vc2073-diagnostics-unified.js?v=20.7.3&amp;rev=21.2.10','./vc2073-diagnostics-unified.js?v=20.7.3&amp;rev=20.7.28'],
  ['./117-vc1610-smart-video-core.js?v=16.1.0&amp;rev=21.2.7','./117-vc1610-smart-video-core.js?v=16.1.0']
 ];
 for(const [active,original] of nativeLayoutRevisions){
  assert.equal(restored.split(active).length,2,`Expected exactly one approved native layout URL: ${active}`);
  restored=restored.replace(active,original);
 }
 assert.equal(digest(restored),manifest.sourceIndexSha256,'Reinserting the scripts and reversing only approved loader, core revision, video hotfix and native layout URL edits must recover pre-migration index.html');
 const sw=readFileSync(join(root,'service-worker.js'),'utf8');
 const cachePaths=Array.from(sw.matchAll(/'\.\/(inline-v2074[3456]-[^']+\.js)'/g),m=>m[1]);
 assert.deepEqual(cachePaths,manifest.scripts.filter(r=>r.status==='extracted').map(r=>r.path),'PWA must precache all extracted scripts in order');
 assert.equal(new Set(cachePaths).size,cachePaths.length);
 return {total:manifest.scripts.length,extracted:cachePaths.length,pending:manifest.scripts.length-cachePaths.length,bytes:total};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const action=process.argv[2]||'--verify';
 if(action==='--extract-body-v20746'){
  if(existsSync(join(root,'scripts/html-fragments.json')))throw Error('Historical extraction is retired on modular HTML sources');
  // Deliberately keep the four head scripts synchronous and inline: they guard
  // the first paint. Never merge classic scripts with separate lexical scopes.
  verifyInlineRuntime();
  const version='20.7.46';
  const headEnd=html.indexOf('</head>');
  assert.ok(headEnd>0);
  const pending=manifest.scripts.filter(row=>row.status==='pending'&&html.indexOf(`<script id="${row.id}">`)>headEnd);
  assert.deepEqual(pending.map(r=>r.order),[5,6,7,8,9,11,13,15,19,22,23,24,25,28,29,30,31,32,33,34,35,36,37,38,41,42,43,50,51]);
  let nextHtml=html;
  const outputs=[];
  for(const row of pending){
   const tag=refs.find(r=>r.id===row.id);
   const body=tag.match.groups.body;
   assert.equal(tag.match.groups.attrs,` id="${row.id}"`);
   assert.equal(digest(body),row.sha256);
   assert.doesNotMatch(body,/document\s*\.\s*(?:currentScript|write|writeln)\b/);
   const path=`inline-v20746-${String(row.order).padStart(2,'0')}-${row.id}.js`;
   assert.ok(!existsSync(join(root,path)),`Already exists: ${path}`);
   outputs.push([path,body]);
   nextHtml=nextHtml.replace(tag.match[0],`<script id="${row.id}" src="./${path}?v=${version}"></script>`);
   Object.assign(row,{path,status:'extracted',release:version});
  }
  const sw=readFileSync(join(root,'service-worker.js'),'utf8');
  const paths=manifest.scripts.filter(r=>r.status==='extracted').map(r=>`'./${r.path}'`);
  const lines=Array.from({length:Math.ceil(paths.length/7)},(_,i)=>`SHELL.push(${paths.slice(i*7,i*7+7).join(',')});`).join('\n');
  const oldLines=/^SHELL\.push\('\.\/inline-v2074[3456]-[^\n]*\);(?:\nSHELL\.push\('\.\/inline-v2074[3456]-[^\n]*\);)*/m;
  assert.match(sw,oldLines);
  for(const [path,body] of outputs)writeFileSync(join(root,path),body,{flag:'wx'});
  writeFileSync(join(root,'index.html'),nextHtml);
  writeFileSync(join(root,'service-worker.js'),sw.replace(oldLines,lines));
  writeFileSync(join(root,'scripts/inline-runtime-manifest-20743.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log(`Extracted ${outputs.length} body scripts; run --verify in a new process.`);
 }else if(action==='--list'){
  for(const row of manifest.scripts)console.log(`${String(row.order).padStart(2,'0')} ${row.status.padEnd(10)} ${row.id}`);
 }else if(action==='--verify'){
  const result=verifyInlineRuntime();
  console.log(`INLINE AUDIT OK: ${result.extracted}/${result.total} external scripts, ${result.pending} pending, ${result.bytes} bytes preserved exactly`);
 }else throw new Error('Unsupported action. Use --verify, --list or --extract-body-v20746 on the exact V20.7.45 source.');
}
