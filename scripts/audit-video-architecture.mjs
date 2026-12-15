/* Developer-only, read-only inventory. Counts source call sites, not running
 * timers or browser performance. Compatibility wrappers are reported, not
 * treated as duplicate engines. Never loads or executes media/club code. */
import {readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readIndexHtml} from './html-source.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const VIDEO_PARTS='legacy-src/workspaces/video';
const VIDEO_FEATURE='src/features/video';
const ROOT_VIDEO=/^\d{3}-.*(?:video|camera|recording|clips|delay|review-policy).*\.js$|^inline-.*(?:video|camera).*\.js$/i;
const OWNERS=Object.freeze({
 VC_REMOTE_CAMERA:'036-v760-remote-camera-module.js',
 VC_VIDEO_REVIEW_API:'038-v780-match-video-hub-module.js',
 VC_VIDEO_REVIEW_PRO:'105-vc16032-video-review-pro.js',
 VC_SCOUT_CLIPS_PRO:'106-vc16033-scouting-clips.js',
 VC_RECORDING_PRO:'107-vc16034-recording-pro.js',
 VC_VIDEO_WORKSPACE:'116-vc16058-video-workspace.js',
 VC_SMART_VIDEO_CORE:'117-vc1610-smart-video-core.js',
 VC17_VIDEO_UNIFIED:VIDEO_PARTS+'/155-vc17100-unified-video.js.part',
 VC_VIDEO_WORKSPACES_1830:VIDEO_PARTS+'/162-vc1830-video-workspaces.js.part',
 VC_VIDEO_SCORE_19312:VIDEO_PARTS+'/193-vc19312-video-scoreboard.js.part',
 VC_INTEGRATED_VIDEO_19314:VIDEO_PARTS+'/195-vc19314-integrated-video-workspace.js.part',
 VC_VIDEO_MONTAGE_19317:VIDEO_PARTS+'/199-vc19317-video-montage-pro.js.part'
});
const WRAPPERS=['v780Render','v780MatchChanged','v780OpenAt','v780PlayKey','v780CreateClip','startLiveDelay','stopLiveDelay','closeLiveDelay','vcRecordingStart','vcRecordingStop','v117ReviewSetSource'];
const MEDIA_IDS=['v780-player-video','v117-review-stream','scout-v700-player','vc-remote-preview','live-delay-live','live-delay-delayed'];
const SITE_PATTERNS={interval:/\bsetInterval\s*\(/g,timeout:/\bsetTimeout\s*\(/g,animationFrame:/\brequestAnimationFrame\s*\(/g,observer:/\bnew\s+(?:(?:root|window)\.)?MutationObserver\s*\(/g,objectURL:/\bcreateObjectURL\s*\(/g,revokeURL:/\brevokeObjectURL\s*\(/g,recorder:/\bnew\s+(?:(?:root|window)\.)?MediaRecorder\s*\(/g,captureStream:/\bcaptureStream\s*\(/g};
function walk(root,dir){return readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(root,dir+'/'+e.name):e.isFile()?[dir+'/'+e.name]:[]).sort();}
function sites(source){return Object.fromEntries(Object.entries(SITE_PATTERNS).map(([name,re])=>[name,[...source.matchAll(re)].length]));}
// Deliberately limited to direct assignment spellings, not dynamic aliases,
// object merges or runtime reachability. Multiple assignments to wrapper
// functions are expected and are only reported for the migration.
function assignments(source,name){return [...source.matchAll(new RegExp('\\b(?:window|globalThis|root)\\s*\\.\\s*'+name+'\\s*=(?!=|>)','g'))].length;}
export function inspectVideoArchitecture(root=ROOT){
 root=path.resolve(root);
 const rootFiles=readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()&&e.name.endsWith('.js')).map(e=>e.name).sort();
 const parts=walk(root,'legacy-src').filter(f=>f.endsWith('.part'));
 const sourceFiles=walk(root,'src').filter(f=>/\.(?:js|mjs|ts)$/.test(f));
 const all=[...rootFiles,...parts,...sourceFiles];
 const direct=new Set([...rootFiles.filter(f=>ROOT_VIDEO.test(f)),...parts.filter(f=>f.startsWith(VIDEO_PARTS+'/')),...sourceFiles.filter(f=>f.startsWith(VIDEO_FEATURE+'/'))]);
 const owners=Object.fromEntries(Object.keys(OWNERS).map(k=>[k,[]]));
 const wrappers=Object.fromEntries(WRAPPERS.map(k=>[k,[]]));
 const inventory=[];const errors=[];
 for(const file of all){
  const source=readFileSync(path.join(root,file),'utf8');
  let relevant=direct.has(file);
  for(const name of Object.keys(owners)){const count=assignments(source,name);if(count){owners[name].push({file,count});relevant=true;}}
  for(const name of WRAPPERS){const count=assignments(source,name);if(count){wrappers[name].push({file,count});relevant=true;}}
  if(relevant)inventory.push({file,scope:direct.has(file)?'video':'cross-feature',bytes:Buffer.byteLength(source),sites:sites(source)});
 }
 for(const [name,owner] of Object.entries(OWNERS)){
  const hits=owners[name];if(hits.length!==1||hits[0].file!==owner||hits[0].count!==1)errors.push(`${name}: expected one direct definition in ${owner}; found ${JSON.stringify(hits)}`);
 }
 const html=readIndexHtml(root),media={};
 const videoTags=[...html.matchAll(/<video\b[^>]*>/gi)].map(m=>m[0]);
 for(const id of MEDIA_IDS){
  const count=videoTags.filter(tag=>new RegExp(`\\bid=["']${id}["']`,'i').test(tag)).length;media[id]=count;
  if(count!==1)errors.push(`${id}: expected one canonical video element; found ${count}`);
 }
 const counts={rootVideo:rootFiles.filter(f=>ROOT_VIDEO.test(f)).length,legacyVideoParts:parts.filter(f=>f.startsWith(VIDEO_PARTS+'/')).length,featureVideoSources:sourceFiles.filter(f=>f.startsWith(VIDEO_FEATURE+'/')).length,crossFeature:inventory.filter(x=>x.scope==='cross-feature').length};
 return {schema:'vc-video-architecture-audit/1',scope:'static canonical sources; no generated copies, runtime reachability or performance measurement',counts,owners,wrappers,media,inventory,errors};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=inspectVideoArchitecture();console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
}
