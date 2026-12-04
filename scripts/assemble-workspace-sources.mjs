/* Canonical feature-owned legacy bundles, assembled in unchanged browser order. */
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const DIR='legacy-src/workspaces';
const VIDEO_HELPERS=[
 {marker:'VC_VIDEO_VISIBLE_REFRESH',source:'visible-refresh.mjs',parts:new Set(['160-vc1810-video-studio-layout.js','161-vc1820-video-reliability.js','162-vc1830-video-workspaces.js'])},
 {marker:'VC_VIDEO_TIMELINE_MARKERS',source:'timeline-markers.mjs',parts:new Set(['162-vc1830-video-workspaces.js'])},
 {marker:'VC_VIDEO_STORAGE_ESTIMATE',source:'storage-estimate.mjs',parts:new Set(['161-vc1820-video-reliability.js'])}
];
const owners=new Set(['analytics','app','club','dashboard','diagnostics','match','players','reports','scouting','sync','tactical','training','video']);
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
export function assembleWorkspaces(root=ROOT,write=false){
 const dir=path.join(root,DIR),m=JSON.parse(readFileSync(path.join(dir,'manifest.json'),'utf8'));
 if(m.schema!=='vc-workspace-sources/1'||!Array.isArray(m.bundles)||!m.bundles.length)throw Error('Invalid workspace source manifest');
 const expected=new Set(['manifest.json']),outputs=new Set(),names=new Set(),generated=[];
 for(const b of m.bundles){
  if(!/^(?:\d{3}-[a-z0-9-]+|vc[0-9]+-[a-z0-9-]+|inline-[a-z0-9-]+)\.js$/.test(b.output)||outputs.has(b.output)||!/^VC\d{4,5}$/.test(b.marker)||typeof b.header!=='string'||!Array.isArray(b.parts)||!b.parts.length)throw Error('Invalid workspace output');
  outputs.add(b.output);let source=b.header;
  for(const p of b.parts){
   if(!/^(?:\d{3}-[a-z0-9-]+\.js|v[0-9]+-[a-z0-9-]+)$/.test(p.name)||names.has(p.name)||typeof p.file!=='string'||!owners.has(p.file.split('/')[0])||p.file!==p.file.split('/')[0]+'/'+p.name+'.part'||expected.has(p.file)||typeof p.after!=='string')throw Error('Invalid workspace part');
   names.add(p.name);expected.add(p.file);
   let body=readFileSync(path.join(dir,p.file),'utf8');
   for(const helper of VIDEO_HELPERS){
    const marker=` /* ${helper.marker} */\n`;
    if(helper.parts.has(p.name)){
     if(body.split(marker).length!==2)throw Error('Missing or duplicated video helper marker: '+p.name+' '+helper.marker);
     const code=readFileSync(path.join(root,'src/features/video/runtime',helper.source),'utf8').replace(/^export function /gm,'function ');
     body=body.replace(marker,()=>code);
    }else if(body.includes(marker))throw Error('Unexpected video helper marker: '+p.name+' '+helper.marker);
   }
   new vm.Script(body,{filename:p.file});
   new vm.Script(p.after,{filename:b.output+':compatibility-adapter'});
   if(body.includes(`${b.marker}_SOURCE_BEGIN:`)||body.includes(`${b.marker}_SOURCE_END:`))throw Error('Nested workspace source marker');
   source+=`/* ${b.marker}_SOURCE_BEGIN:${p.name} */\n${body}\n/* ${b.marker}_SOURCE_END:${p.name} */${p.after}`;
  }
  new vm.Script(source,{filename:b.output});generated.push({name:b.output,source});
 }
 // Every marked classic root bundle must have a canonical owner. This also
 // catches a new concatenated asset that bypasses the source-generation gate.
 for(const entry of readdirSync(root,{withFileTypes:true})){
  if(!entry.isFile()||!entry.name.endsWith('.js')||outputs.has(entry.name))continue;
  if(/^\/\* VC\d{4,5}_SOURCE_BEGIN:[a-z0-9.-]+ \*\/$/m.test(readFileSync(path.join(root,entry.name),'utf8')))throw Error('Unregistered marked bundle: '+entry.name);
 }
 const found=walk(dir).map(p=>path.relative(dir,p).split(path.sep).join('/'));
 if(found.length!==expected.size||found.some(p=>!expected.has(p)))throw Error('Unregistered or missing workspace source');
 for(const g of generated){const file=path.join(root,g.name);if(write)writeFileSync(file,g.source);else if(readFileSync(file,'utf8')!==g.source)throw Error('Generated workspace differs: '+g.name);}
 return {bundles:outputs.size,parts:names.size,bytes:generated.reduce((n,g)=>n+Buffer.byteLength(g.source),0)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');console.log(JSON.stringify(assembleWorkspaces(ROOT,arg==='--write')));
}
