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
test('court shortcuts prepare only a confirmed current position; reject stale and missing contexts',async()=>{
 const {courtChangeKind}=await import('../../src/features/scouting/workspace/unified-studio.mjs');
 const api=require('../../215-vc2023-professional-scouting-workspace.js');
 const ours=[{pos:'p1',id:'11',base:'11',number:'7',observed:true,isLib:false},{pos:'p5',id:'19',base:'12',number:'18',observed:true,isLib:true}];
 const opponent=[{pos:'p2',id:'#8',base:'#8',number:'8',observed:true,isLib:false}];
 const s={id:'1',set:'1',score:'10 – 9',rotation:'1',opponentRotation:'4',serving:'Propio',canChange:true,ours,opponent};
 const kind=(now,team,pos)=>courtChangeKind(s,now,team,pos,api.canOpenChange);
 assert.equal(kind(s,'ours','p1'),'sub');assert.equal(kind(s,'opponent','p2'),'sub');assert.equal(kind(s,'ours','p5'),'lib');
 for(const patch of [{id:'2'},{set:'2'},{score:'11 – 9'},{rotation:'2'},{opponentRotation:'5'},{serving:'Rival'},{canChange:false}])assert.equal(kind({...s,...patch},'ours','p1'),null);
 assert.equal(kind({...s,ours:[{...ours[0],id:'20'}]},'ours','p1'),null);assert.equal(kind({...s,ours:[{...ours[0],observed:false}]},'ours','p1'),null);assert.equal(kind(s,'ours','p3'),null);assert.equal(kind(s,'bad','p1'),null);
 assert.match(source,/armGuard\('v120-changes-modal',snap\)/);assert.match(source,/snapshotKey\(snap\)===quickGuard.key/);
});
test('match event history combines real change and workflow records, deduplicates UID, preserves missing fields',async()=>{
 const {matchEventRows}=await import('../../src/features/scouting/workspace/unified-studio.mjs');
 const a={uid:'one',type:'substitution',team:'ours',setNumber:1,scoreUs:0,scoreOpponent:1,outLabel:'A',inLabel:'B',createdAt:'2026-01-01T10:00:00Z'};
 const b={uid:'two',type:'timeout_opponent',setNumber:1,scoreUs:4,scoreOpponent:5,createdAt:'2026-01-01T10:05:00Z'};
 const m={events:[a,{type:'timeout_ours',dvSourceLine:100,setNumber:2},{type:'unknown'}],workflow:{events:[b,a]}};const before=JSON.stringify(m),rows=matchEventRows(m);
 assert.deepEqual(rows.map(x=>x.type),['timeout_opponent','substitution','timeout_ours']);assert.equal(rows[1].detail,'A → B');assert.equal(rows[1].score,'0–1');assert.equal(rows[2].time,null);assert.equal(rows[2].score,'—');assert.equal(JSON.stringify(m),before);
 const historical={events:[{...a,dvSourceLine:11,uid:'x'},{...a,dvSourceLine:12,uid:'y'}]};assert.deepEqual(matchEventRows(historical).map(x=>x.sourceLine),[12,11]);
});
