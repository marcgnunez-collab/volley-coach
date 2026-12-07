'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const speed=require('../../213-vc2021-scouting-speed-pro.js');
const load=name=>{const box={module:{exports:{}}};vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),box);return box.module.exports;};
const api=load('legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
const engine=load('legacy-src/workspaces/analytics/189-vc1938-professional-data-engine.js.part');
const plain=x=>JSON.parse(JSON.stringify(x));
const action=(skill,ev,fields={})=>({team:'ours',skill,evaluation:ev,playerNumber:skill==='E'?'3':skill==='A'?'12':'7',...fields});
function rally(id,rot,actions){return {id,rotationBefore:rot,opponentRotationBefore:1,servingBefore:'opponent',winner:'ours',actions};}
const match={id:'M',sets:[{number:1,rallies:[rally('a',1,[action('R','#'),action('E','+',{setterCall:'K1'}),action('A','#',{startZone:'8',attackCode:'X5'})]),rally('b',1,[action('R','+'),action('E','+',{setterCall:'K2'}),action('A','/',{startZone:'4',attackCode:'X1'})]),rally('c',1,[action('R','!'),action('E','+'),action('A','+',{startZone:'8'})]),rally('d',2,[action('R','-'),action('E','+',{setterCall:'K1'}),action('A','=')]),rally('e',null,[action('E','+',{setterCall:'K3'})]),rally('f',3,[action('R','#'),action('E','+'),action('A','#',{team:'opponent',startZone:'9'})])]}]};
const projection={base:engine.normalize(match)};
const entries=api.makeEntries(projection,'ours');
test('setter call control changes only plain explicitly evaluated E drafts',()=>{
 for(const [raw,call,out] of [['3EQ+','K1','*03EQ+K1'],['a12EH#','K2','a12EH#K2'],['R3E-','K4','a03E-K4'],['*03EQ+K1','K7','*03EQ+K7']])assert.equal(speed.withSetterCall(raw,call),out);
 for(const raw of ['','K1','3R+','3E','0E+','3EQ+K1F~4A2~~','3E+.2B>4C','3EQ+K1 12AH#'])assert.equal(speed.withSetterCall(raw,'K2'),null,raw);
 assert.equal(speed.withSetterCall('3E+','bad'),null);
 assert.match(speed.markup(),/data-vc2021-command="setter-call"/);
});
test('actual canonical contacts preserve middle zones, attack combination and call independently of phase',()=>{
 assert.equal(entries.length,6);assert.equal(entries[0].attackZone,8);assert.equal(entries[0].combo,'X5');assert.equal(entries[0].callCode,'K1');assert.equal(entries[0].sideout,'K1');assert.equal(entries[2].callCode,'');assert.equal(entries[5].attack,null);assert.equal(entries[4].rotation,null);
 assert.equal(api.makeEntries(projection,'opponent').length,0);
});
test('rotation distribution has nine zones and excludes unrecorded destinations from denominator',()=>{
 const m=api.rotationDistribution(entries,'zone'),r=m.rows[0];assert.equal(m.cols.length,9);assert.equal(r.rotation,1);assert.equal(r.total,3);assert.equal(r.known,3);assert.equal(r.cells.find(c=>c.col==='Z8').use,66.7);assert.equal(r.cells.find(c=>c.col==='Z4').metrics.eff,-100);assert.equal(m.rows.find(x=>x.rotation===2).missing,1);assert.equal(m.rows.find(x=>x.rotation===null).missing,1);
 assert.equal(api.rotationDistribution([],'zone').rows[0].cells[0].use,null);
 assert.equal(api.rotationDistribution(entries,'attacker').rows[0].cells[0].n,3);
});
test('grouped reception and call filters do not infer unspecified calls',()=>{
 assert.equal(api.select(entries,{reception:'positive'}).length,3);assert.equal(api.select(entries,{reception:'playable'}).length,4);assert.equal(api.select(entries,{reception:'#',call:'K1'}).length,1);assert.equal(api.select(entries,{combo:'X5'}).length,1);
});
test('rotation view retains rally evidence and supports the new tab',()=>{
 const state={};assert.ok(api.handleClick({button:{dataset:{vc193161Mode:'rotations'}},state}).handled);
 const result=api.render({space:'distribution',ctx:{team:'ours'},projection,state});assert.match(result.html,/Distribución por rotación/);assert.match(result.html,/Z8/);assert.match(result.html,/vc233-rotation-grid/);assert.match(result.html,/N = 3/);assert.match(result.html,/66[,.]7 %/);assert.match(result.html,/Sin dato/);assert.equal(result.rallies.length,6);assert.equal(plain(match).sets[0].rallies[0].actions.length,3);
});
