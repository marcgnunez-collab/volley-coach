'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const file=path.resolve(__dirname,'../../215-vc2023-professional-scouting-workspace.js'),api=require(file);
const fixture=()=>({id:'m1',sets:[{number:1,rallies:[{id:'r1',winner:'ours',actions:[{code:'*05S+',number:5,skill:'S',evaluation:'+'},{code:'a06R-',number:6,skill:'R',evaluation:'-'}]}]}],liveRally:{actions:[{code:'*07S+',number:7,skill:'S'}]}});
test('all Studio menu commands have one canonical menu entry; floating tools remain available',()=>{
 const ids=api.MENUS.flatMap(m=>m.items.map(x=>x[0]));assert.equal(ids.length,new Set(ids).size);
 assert.ok(api.MENUS[2].items.some(x=>x[0]==='history'));assert.ok(api.MENUS[3].items.some(x=>x[0]==='intelligence'));assert.deepEqual(api.ALLOWED_WINDOWS,['history','intelligence']);
});
test('historical editor identity detects corrected actions, altered rally, deleted contact and match replacement',()=>{
 const m=fixture(),before=JSON.stringify(m),key=api.historyFingerprint(m,0,0,0);assert.ok(key);assert.equal(JSON.stringify(m),before);assert.equal(api.historyFingerprint(JSON.parse(before),0,0,0),key);
 for(const change of [v=>v.id='m2',v=>v.sets[0].number=2,v=>v.sets[0].rallies[0].id='r2',v=>v.sets[0].rallies[0].winner='opponent',v=>v.sets[0].rallies[0].actions[1].evaluation='+',v=>v.sets[0].rallies[0].actions.shift()]){const other=JSON.parse(before);change(other);assert.notEqual(api.historyFingerprint(other,0,0,0),key);}
 assert.equal(api.historyFingerprint(m,0,0,2),null);assert.equal(api.historyFingerprint({...m,id:''},0,0,0),null);assert.equal(api.historyFingerprint(m,0,-1,0),null);assert.equal(api.historyFingerprint(m,0,0,0.5),null);
});
test('history in progress is read-only and completed rows have a target',()=>{const m=fixture(),rows=api.collectHistory(m);assert.equal(rows[0].editable,false);assert.equal(rows[0].winner,'Pendiente');assert.ok(rows.slice(1).every(r=>r.editable&&api.historyFingerprint(m,r.setIndex,r.rallyIndex,r.actionIndex)));});
test('native refusal is not reported as success; unknown actions never dispatch',()=>{
 let calls=0;const window={document:{readyState:'loading',addEventListener(){},getElementById(id){return id==='scout-match-mode'?{classList:{contains:()=>true}}:null;}},scoutOpenLineup(){calls++;return false;}};
 vm.runInNewContext(fs.readFileSync(file,'utf8'),{window});const studio=window.VC_PRO_SCOUTING_WORKSPACE_2023;assert.equal(studio.runAction('lineup'),false);assert.equal(studio.runAction('unknown'),false);assert.equal(calls,1);window.scoutOpenLineup=()=>undefined;assert.equal(studio.runAction('lineup'),true);
});
