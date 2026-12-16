/* Canonical feature-owned legacy bundles, assembled in unchanged browser order. */
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {compileCompatFragment} from './compile-compat-fragment.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const DIR='legacy-src/workspaces';
export const WORKSPACE_MANIFEST=DIR+'/manifest.json';
export const BUILD_ONLY_WORKSPACES=Object.freeze([
 "153-vc1780-cross-analysis.js",
 "166-vc1860-training-planner.js",
 "193-vc19312-video-scoreboard.js",
 "134-vc1644-training-planning.js",
 "181-vc1924-clip-studio-workbench.js",
 "030-v752-native-pdf-fix.js",
 "inline-v5117-v51113-postmatch-stats.js",
 "102-vc1601-analysis-performance.js",
 "147-vc1730-analysis-workspace.js",
 "099-vc158-bench-runtime.js",
 "138-vc1655-tactical-video.js",
 "168-vc1881-setter-pro.js",
 "026-v720-clip-studio-module.js",
 "028-v740-live-scout-video-module.js",
 "132-vc1642-video-studio-pro.js",
 "162-vc1830-video-workspaces.js",
 "vc2075-review-tools-unified.js",
 "vc2074-club-workspace-unified.js",
 "vc2075-analysis-ui-unified.js",
 "vc2072-tactical-intelligence-unified.js",
 "vc2073-diagnostics-unified.js",
 "vc20722-sync-bridge-unified.js",
 "198-vc193161-distribution-intelligence.js"
]);
const buildOnly=new Set(BUILD_ONLY_WORKSPACES);
const VIDEO_HELPERS=[
 {marker:'VC_VIDEO_RELIABILITY_MODEL',source:'reliability-model.mjs',parts:new Set(['161-vc1820-video-reliability.js'])},
 {marker:'VC_VIDEO_RELIABILITY_CONTROLLER',source:'reliability-controller.mjs',parts:new Set(['161-vc1820-video-reliability.js'])},
 {marker:'VC_VIDEO_TRANSPORT_CONTROLLER',source:'transport-controller.mjs',parts:new Set(['160-vc1810-video-studio-layout.js'])},
 {marker:'VC_VIDEO_VISIBLE_REFRESH',source:'visible-refresh.mjs',parts:new Set(['160-vc1810-video-studio-layout.js','161-vc1820-video-reliability.js','162-vc1830-video-workspaces.js'])},
 {marker:'VC_VIDEO_TIMELINE_MARKERS',source:'timeline-markers.mjs',parts:new Set(['162-vc1830-video-workspaces.js'])},
 {marker:'VC_VIDEO_STORAGE_ESTIMATE',source:'storage-estimate.mjs',parts:new Set(['161-vc1820-video-reliability.js'])},
 {marker:'VC_VIDEO_CAPTURE_CONTROLLER',source:'capture-controller.mjs',parts:new Set(['162-vc1830-video-workspaces.js'])},
 {marker:'VC_VIDEO_REVIEW_CONTROLLER',source:'review-controller.mjs',parts:new Set(['162-vc1830-video-workspaces.js'])},
 {marker:'VC_VIDEO_WORKSPACE_CONTROLLER',source:'workspace-controller.mjs',parts:new Set(['162-vc1830-video-workspaces.js'])},
 {marker:'VC_VIDEO_PRESENTATION_CONTROLLER',source:'presentation-controller.mjs',parts:new Set(['162-vc1830-video-workspaces.js'])}
];
const owners=new Set(['analytics','app','club','dashboard','diagnostics','match','players','reports','scouting','sync','tactical','training','video']);
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
export function collectWorkspaceAssets(root=ROOT,selected=null){
 const dir=path.join(root,DIR),m=JSON.parse(readFileSync(path.join(dir,'manifest.json'),'utf8'));
 if(m.schema!=='vc-workspace-sources/1'||!Array.isArray(m.bundles)||!m.bundles.length)throw Error('Invalid workspace source manifest');
 const expected=new Set(['manifest.json']),outputs=new Set(),names=new Set(),generated=[];
 for(const b of m.bundles){
  if(!/^(?:\d{3}-[a-z0-9-]+|vc[0-9]+-[a-z0-9-]+|inline-[a-z0-9-]+)\.js$/.test(b.output)||outputs.has(b.output)||!/^VC\d{4,5}$/.test(b.marker)||typeof b.header!=='string'||!Array.isArray(b.parts)||!b.parts.length)throw Error('Invalid workspace output');
  outputs.add(b.output);let source=b.header;
  for(const p of b.parts){
   if(!/^(?:\d{3}-[a-z0-9-]+\.js|v[0-9]+-[a-z0-9-]+)$/.test(p.name)||names.has(p.name)||typeof p.file!=='string'||!owners.has(p.file.split('/')[0])||p.file!==p.file.split('/')[0]+'/'+p.name+'.part'||expected.has(p.file)||typeof p.after!=='string')throw Error('Invalid workspace part');
   names.add(p.name);expected.add(p.file);
   if(selected!==null&&b.output!==selected)continue;
   let body=readFileSync(path.join(dir,p.file),'utf8');
   for(const helper of VIDEO_HELPERS){
    const marker=` /* ${helper.marker} */\n`;
    if(helper.parts.has(p.name)){
     if(body.split(marker).length!==2)throw Error('Missing or duplicated video helper marker: '+p.name+' '+helper.marker);
     const code=readFileSync(path.join(root,'src/features/video/runtime',helper.source),'utf8').replace(/^export (function|const) /gm,'$1 ');
     body=body.replace(marker,()=>code);
    }else if(body.includes(marker))throw Error('Unexpected video helper marker: '+p.name+' '+helper.marker);
   }
   if(p.name==='190-vc1939-rally-search-pro.js'){
    const marker=' /* VC_FREE_SEARCH_CODE */\n';
    if(body.split(marker).length!==2)throw Error('Missing or duplicated Free Search helper');
    const helper=readFileSync(path.join(root,'src/features/analytics/free-search-code.ts'),'utf8').replace(/^export function /m,'function ');
    body=body.replace(marker,()=>compileCompatFragment(helper));
    const ruleMarker=' /* VC_ADVANCED_CODE_RULE */\n';
    const ruleSource=readFileSync(path.join(root,'src/features/analytics/analysis-query.ts'),'utf8');
    const ruleParts=ruleSource.split('// BEGIN VC_ADVANCED_CODE_RULE\n');
    const ruleEnd=ruleParts[1]?.split('// END VC_ADVANCED_CODE_RULE\n');
    if(body.split(ruleMarker).length!==2||ruleParts.length!==2||ruleEnd?.length!==2)throw Error('Missing or duplicated Advanced Search rule');
    body=body.replace(ruleMarker,()=>compileCompatFragment(ruleEnd[0].replace(/^export /gm,'')));
    const wizardMarker=' /* VC_FREE_SEARCH_WIZARD */\n';
    if(body.split(wizardMarker).length!==2)throw Error('Missing or duplicated Free Search Wizard helper');
    const wizardSource=readFileSync(path.join(root,'src/features/analytics/free-search-wizard.ts'),'utf8').replace(/^export function /m,'function ');
    body=body.replace(wizardMarker,()=>compileCompatFragment(wizardSource));
   }
   new vm.Script(body,{filename:p.file});
   new vm.Script(p.after,{filename:b.output+':compatibility-adapter'});
   if(body.includes(`${b.marker}_SOURCE_BEGIN:`)||body.includes(`${b.marker}_SOURCE_END:`))throw Error('Nested workspace source marker');
   source+=`/* ${b.marker}_SOURCE_BEGIN:${p.name} */\n${body}\n/* ${b.marker}_SOURCE_END:${p.name} */${p.after}`;
  }
  if(selected===null||b.output===selected){new vm.Script(source,{filename:b.output});generated.push({name:b.output,source});}
 }
 // Every marked classic root bundle must have a canonical owner. This also
 // catches a new concatenated asset that bypasses the source-generation gate.
 for(const entry of readdirSync(root,{withFileTypes:true})){
  if(!entry.isFile()||!entry.name.endsWith('.js')||outputs.has(entry.name))continue;
  if(/^\/\* VC\d{4,5}_SOURCE_BEGIN:[a-z0-9.-]+ \*\/$/m.test(readFileSync(path.join(root,entry.name),'utf8')))throw Error('Unregistered marked bundle: '+entry.name);
 }
 const found=walk(dir).map(p=>path.relative(dir,p).split(path.sep).join('/'));
 if(found.length!==expected.size||found.some(p=>!expected.has(p)))throw Error('Unregistered or missing workspace source');
 for(const name of buildOnly)if(!outputs.has(name))throw Error('Missing build-only workspace in manifest: '+name);
 for(const name of outputs)if(!buildOnly.has(name))throw Error('Unregistered build-only workspace in manifest: '+name);
 return {generated,bundles:outputs.size,parts:names.size};
}
export function renderWorkspaceAsset(root,name){
 if(!buildOnly.has(name))throw Error('Unregistered build-only workspace: '+name);
 const {generated}=collectWorkspaceAssets(root,name);
 if(generated.length!==1)throw Error('Missing workspace output: '+name);
 return generated[0].source;
}
export function assembleWorkspaces(root=ROOT){
 const {generated,bundles,parts}=collectWorkspaceAssets(root);
 for(const g of generated)if(existsSync(path.join(root,g.name)))throw Error('Duplicate build-only workspace: '+g.name);
 return {bundles,parts,bytes:generated.reduce((n,g)=>n+Buffer.byteLength(g.source),0)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(arg!=='--check')throw Error('Use --check; workspaces are emitted only by Vite');console.log(JSON.stringify(assembleWorkspaces(ROOT)));
}
