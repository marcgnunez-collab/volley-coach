'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {normalizeLayoutSlots,buildFloatingPreset}=require('../../216-vc20241-data-volley-layout-refinement.js');
test('scouting presets preserve console and score, and review shows history',()=>{
 for(const name of ['standard','coding','review']){const p=buildFloatingPreset(name);assert.equal(p.code.hidden,false);assert.equal(p.score.hidden,false);assert.ok(p.court&&p.players&&p.history);}
 assert.equal(buildFloatingPreset('review').history.hidden,false);assert.equal(buildFloatingPreset('coding').court.hidden,false);assert.equal(buildFloatingPreset('invalid'),null);const p=buildFloatingPreset('standard');p.code.hidden=true;assert.equal(buildFloatingPreset('standard').code.hidden,false);
});
test('local profile slots normalize geometry, drop unrelated data and reject incomplete profiles',()=>{
 const p=buildFloatingPreset('standard');p.court.width=99999;p.court.x=-8;p.score.opacity=.01;p.score.locked=true;p.score.extra='x';p.match='secret';
 const slots=normalizeLayoutSlots({'1':p,'2':{court:{}},'4':p});assert.deepEqual(Object.keys(slots),['1']);assert.equal(slots['1'].court.width,560);assert.equal(slots['1'].court.x,0);assert.equal(slots['1'].score.opacity,.65);assert.equal(slots['1'].score.locked,true);assert.equal(slots['1'].match,undefined);assert.equal(slots['1'].score.extra,undefined);assert.deepEqual(normalizeLayoutSlots(null),{});
});
test('video floating window selects only one visible native loaded source',async()=>{
 const {selectPictureInPictureVideo:select,normalizeVideoLayout}=await import('../../src/features/video/runtime/presentation-controller.mjs');const v={readyState:2,videoWidth:1920,requestPictureInPicture(){}};const visible=x=>x!==hidden,hidden={...v};assert.equal(select([v,hidden],visible),v);assert.equal(select([v,{...v}],visible),null);assert.equal(select([{...v,readyState:1}],visible),null);assert.equal(select([{...v,disablePictureInPicture:true}],visible),null);assert.equal(select([{...v,requestPictureInPicture:null}],visible),null);assert.equal(select([],visible),null);for(const n of ['balanced','video','stack'])assert.equal(normalizeVideoLayout(n),n);assert.equal(normalizeVideoLayout('other'),'balanced');
});
test('technical layout delegates to native picture-in-picture and stores only presentation preferences',async()=>{
 const fs=require('node:fs'),path=require('node:path'),read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');const js=read('src/features/video/runtime/presentation-controller.mjs'),css=read('src/styles/shell/vc2071-professional-workspaces-unified.css');assert.match(js,/await video\.requestPictureInPicture\(\)/);assert.match(js,/await doc\.exitPictureInPicture\(\)/);assert.doesNotMatch(js,/captureStream\(|getUserMedia\(|new MediaRecorder\(|\.srcObject\s*=|\.currentTime\s*=/);assert.match(css,/data-vc2147-layout="stack".*#vc183-capture-side\{grid-column:1!important;grid-row:2!important\}/);assert.match(css,/#vc2147-profiles/);
});
