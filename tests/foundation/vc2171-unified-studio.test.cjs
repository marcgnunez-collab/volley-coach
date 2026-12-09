'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const source=fs.readFileSync(path.join(root,'src/features/scouting/workspace/unified-studio.mjs'),'utf8');
const css=fs.readFileSync(path.join(root,'src/styles/shell/vc20241-data-volley-layout-refinement.css'),'utf8');
test('DV4 is the default studio layout and invalid presets fall back safely',async()=>{
 const {studioLayout}=await import('../../src/features/scouting/workspace/unified-studio.mjs');
 for(const name of ['dv4','complete','video','court','codes'])assert.equal(studioLayout(name),name);
 for(const name of [undefined,null,'unknown',{},'__proto__'])assert.equal(studioLayout(name),'dv4');
});
test('studio uses native media and draft, a single browser fullscreen and existing action dispatch',()=>{
 assert.match(source,/documentElement\.requestFullscreen\(\)/);
 assert.match(source,/anchor\.replaceWith\(el\)/);
 assert.match(source,/controlSnapshot\?\.\(m,players\)/);
 assert.match(source,/historical\?\.nativeRoster/);
 assert.match(source,/runAction\?\.\(action\)/);
 assert.doesNotMatch(source,/createElement\(['"](?:video|iframe)['"]\)|\.save\(|\.replaceMatches\(|\.innerHTML\s*=/);
 assert.match(source,/\['vc217-dvw','vc217-youtube','vc217-video-codes'\]/);
 assert.match(css,/'control control control control history' 'own code rival undo history'/);
 assert.match(css,/\[data-vc2171-layout=dv4\][\s\S]*?\.v113-video-points\{display:contents!important\}/);
 assert.match(css,/@media\(max-width:640px\)/);
});
test('video-first DV4 keeps native controls and places zones on demand without replacing the video',()=>{
 assert.match(source,/data-vc2172-zones/);
 assert.match(source,/function setZones\(open\)/);
 assert.match(source,/--vc2172-height/);
 assert.match(css,/'control control control control history' 'video video video video history' 'own code rival undo history'/);
 assert.match(css,/\[data-vc2172-zones\] #vc1613-board\{display:block!important;grid-area:control!important/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.doesNotMatch(source,/if\(layout==='dv4'\)setLayout\('complete'\)/);
});
