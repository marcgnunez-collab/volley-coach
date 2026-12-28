'use strict';
// V21.53.0, V21.54.0, V21.55.0 (simpler screens, plain titles) and V21.56.0 (match rehearsal fixes) changed or removed code that was already overridden by a later version or that
// nobody called. Test-only: put those exact bytes back before checking the frozen
// migration hashes, so any other edit still fails them. Never published.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const rows=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'vc21530-cleanup.json.gz'))).toString('utf8'));
const FOLDERS={'002-core-training-v150-monolithic.js':'legacy-src/training/','021-core-scouting-v150-monolithic.js':'legacy-src/scouting/','226-vc2040-training-pro-workflow.js':'legacy-src/training-workflow/'};
// The build writes these modules inside segment 162.
const EMBEDDED={'162-vc1830-video-workspaces.js':['src/features/video/runtime/workspace-controller.mjs','src/features/video/runtime/presentation-controller.mjs']};
const matches=(file,name)=>file===name||path.basename(file)===name||path.basename(file)===name+'.part'||(FOLDERS[name]&&file.startsWith(FOLDERS[name]));
function bundleParts(name){
 const bundle=require('../../legacy-src/workspaces/manifest.json').bundles.find(b=>b.output===name);
 return bundle?bundle.parts.map(p=>'legacy-src/workspaces/'+p.file):[];
}
/** name: source path, original segment name or published asset name. Already restored text is returned as is. */
function restoreCleanup(name,source){
 // A bundle can share its name with its last segment: SOURCE_BEGIN marks the whole bundle.
 const parts=source.includes('_SOURCE_BEGIN')?bundleParts(name):[];
 const embedded=(EMBEDDED[name]||[]).filter(file=>rows[file]?.some(row=>source.includes(row.active)));
 const changes=Object.entries(rows).filter(([file])=>embedded.includes(file)||(parts.length?parts.includes(file):matches(file,name))).flatMap(([,list])=>list);
 if(!changes.some(row=>source.includes(row.active))||changes.every(row=>source.includes(row.original)))return source;
 for(const row of changes){
  assert.equal(source.split(row.active).length,2,'Unexpected change next to code removed in V21.53.0: '+name);
  source=source.replace(row.active,()=>row.original);
 }
 return source;
}
module.exports={restoreCleanup};
