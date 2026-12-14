'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {browserSource,fixture}=require('../../test-audit/fixtures/vc21170-report-harness.cjs');
const render=m=>{const window={fixture:m};vm.runInNewContext(browserSource(),{window});return window.renderReport;};
const source=fs.readFileSync(path.resolve(__dirname,'../../src/features/reports/match-report-layout.mjs'),'utf8');
const pure=vm.runInNewContext(source.slice(0,source.indexOf('export const reportLayout='))+'\n;({reportWeightedGrade,reportGradeContext,reportPlayerGrade})');
const stat=(evals)=>({total:Object.values(evals).reduce((a,b)=>a+b,0),evals});
const key=a=>a.team==='ours'?`ours:${a.playerId}`:`opponent:${a.playerLabel.toLowerCase()}`;
const plain=x=>JSON.parse(JSON.stringify(x));
test('manual grade weights, participation thresholds, floor, strict setter threshold and unknown data',()=>{
 const g=pure.reportWeightedGrade;
 assert.equal(g(stat({'#':1}),20,'S',5),10);assert.equal(g(stat({'#':1}),21,'S',5),null);
 assert.equal(g(stat({'#':1,'+':1,'/':1,'-':1,'=':1}),100,'S',5),5.8);
 assert.equal(g(stat({'#':12}),100,'R',12),10);assert.equal(g(stat({'#':11}),100,'R',12),null);
 assert.equal(g(stat({'=':12}),100,'R',12),5.5);assert.equal(g(stat({'#':7}),100,'A',7),10);assert.equal(g(stat({'#':6}),100,'A',7),null);
 assert.equal(g(stat({'#':3}),10,'A',30,false,true),null);assert.equal(g(stat({'=':4}),10,'A',30,false,true),0);
 assert.equal(g(stat({'?':1}),1,'S',5),null);assert.equal(g(stat({'!':1}),1,'S',5),5.5);assert.equal(g(stat({}),1,'S',5),null);
});
test('block grade uses actual sets played and excludes insufficient samples from final average',()=>{
 const played=new Map([['ours:1',new Set([1,2,3,4,5])]]),ctx={played,totals:{S:20,R:0,A:0},setterKeys:new Set(),setterAttacks:new Map()};
 for(const [blocks,expected] of [[5,8.5],[4,8],[3,7],[2,null],[0,null]]){
  const g=pure.reportPlayerGrade({key:'ours:1',skills:{B:stat({'#':blocks}),S:stat({'#':1})}},ctx);
  assert.equal(g.B,expected);assert.equal(g.final,expected===null?10:(10+expected)/2);
 }
 assert.equal(pure.reportPlayerGrade({key:'ours:2',skills:{}},ctx).final,null);
});
test('setter only receives historical positive reception first attack, no backdated current roles or transition',()=>{
 const make=(roles,actions)=>({lineupBefore:{ours:{p1:1,p2:2}},lineupRolesBefore:{ours:roles},actions});
 const R={team:'ours',skill:'R',evaluation:'#',playerId:2},A={team:'ours',skill:'A',evaluation:'#',playerId:2},O={team:'opponent',skill:'D',evaluation:'+',playerLabel:'Rival'};
 const rallies=[make({p1:'Colocador'},[R,A,O,A]),make({p1:'Colocador'},[R,O,A]),make({},[R,A]),make({p1:'Colocador'},[{...R,evaluation:'-'},A]),make({p1:'Colocador'},[R,{...A,evaluation:'='}])];
 const m={sets:[{number:1,rallies}],lineupRoles:{ours:{p2:'Colocador'}}},rows=rallies.flatMap(r=>r.actions.filter(a=>a.team==='ours').map(a=>({...a,set:1})));
 const c=pure.reportGradeContext(m,'ours',rows,key);assert.deepEqual(plain(c.setterAttacks.get('ours:1')),stat({'#':1,'=':1}));assert.equal(c.setterKeys.has('ours:2'),false);assert.equal(c.played.get('ours:1').size,1);
 assert.equal(pure.reportPlayerGrade({key:'ours:1',skills:{}},c).C,5); // 2 of 6 attacks, strictly above 30%
});
test('Match Report includes grades only in professional mode, no invented grade for empty data',()=>{
 const m=fixture();m.sets[0].rallies=[];m.sets[0].scoreUs=0;m.sets[0].scoreOpponent=0;
 const html=render(m)([1]);assert.match(html,/<th rowspan="2">Nota<\/th>/);assert.match(html,/class="vc171-grade"[^>]*>—<\/td>/);assert.doesNotMatch(html,/Calificación pendiente/);
});
test('P2 includes both teams, native point attribution, no double count, selected sets and escaped metadata',()=>{
 const m=fixture();m.opponent='<img src=x onerror=alert(1)>';const r=m.sets[1].rallies[0];r.actions.push({...r.actions[0],team:r.winner,skill:'A',evaluation:'#'});
 const before=JSON.stringify(m),html=render(m)([2],'p2');assert.match(html,/data-report-kind="p2"/);assert.match(html,/FIVB P2/);assert.match(html,/Set 2/);assert.doesNotMatch(html,/Set [13]/);assert.doesNotMatch(html,/<img/);assert.match(html,/&lt;img/);
 const row=label=>{const match=[...html.matchAll(/<tr class="vc171-total">([\s\S]*?)<\/tr>/g)].find(x=>x[1].includes(`<th>${label}</th>`));assert.ok(match,label);return [...match[1].matchAll(/<td>(.*?)<\/td>/g)].map(x=>x[1]);};
 for(const [i,team] of ['ours','opponent'].entries()){
  const rallies=m.sets[1].rallies,won=rallies.filter(r=>r.winner===team),points=skill=>won.filter(r=>[...r.actions].reverse().find(a=>a.team===team&&a.evaluation==='#'&&['S','A','B'].includes(a.skill))?.skill===skill).length;
  for(const [label,skill] of [['Ataque','A'],['Bloqueo','B'],['Saque','S']]){assert.equal(Number(row(label)[i*3]),points(skill));assert.equal(Number(row(label)[i*3+1]),rallies.flatMap(r=>r.actions).filter(a=>a.team===team&&a.skill===skill).length);}
  assert.equal(Number(row('Total')[i*3]),won.length);assert.equal(Number(row('Residual')[i*3]),won.length-points('S')-points('A')-points('B'));
 }
 assert.equal(JSON.stringify(m),before);
});
test('Play by Play preserves recorded scores, chronology, set boundaries, missing scores and page chunks',()=>{
 const m=fixture();m.sets[1].rallies[0].scoreBefore={};m.sets[1].rallies[0].scoreAfter={us:12,opponent:9};const before=JSON.stringify(m),html=render(m)([2],'play');
 assert.match(html,/data-report-kind="play"/);assert.match(html,/Set 2 · Rallies 1–30/);assert.match(html,/Set 2 · Rallies 31–42/);assert.doesNotMatch(html,/Set [13]/);assert.match(html,/<tr><td>1<\/td><td>—<\/td><td>12 – 9<\/td>/);
 assert.equal((html.match(/<section class="vc171-pbp-page">/g)||[]).length,2);assert.equal((html.match(/class="winner"/g)||[]).length,42);assert.equal(JSON.stringify(m),before);
});
test('empty P2 and Play by Play do not assign leaders or fabricate rallies',()=>{const m=fixture();m.sets[0].rallies=[];m.sets[0].scoreUs=0;m.sets[0].scoreOpponent=0;const r=render(m);assert.doesNotMatch(r([1],'p2'),/<th>Máx\. anotador<\/th>/);assert.match(r([1],'play'),/Sin rallies cerrados/);});

test('legacy one-argument PDF entrypoint delegates to the same full match report as the new selector',()=>{
 const window={fixture:fixture()};vm.runInNewContext(browserSource(),{window});
 assert.equal(window.renderLegacyReport(),window.renderReport(null,'match'));
 assert.notEqual(window.renderLegacyReport(),window.renderReport([2],'match'));
 assert.match(window.renderReport([2],'p2'),/data-report-kind="p2"/);
});
