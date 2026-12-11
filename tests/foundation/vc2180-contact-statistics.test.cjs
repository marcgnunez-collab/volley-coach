'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();
function load(file){
 file=path.resolve(__dirname,'../..',file);if(cache.has(file))return cache.get(file).exports;
 const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 new Function('module','exports','require',js)(m,m.exports,s=>{assert.ok(s.startsWith('.'));return load(path.resolve(path.dirname(file),s+'.ts'));});return m.exports;
}
const {CONTACT_GRADES,tallySkillContacts,mergeContactTallies,attackCounts,receptionCounts}=load('src/domain/contact-statistics.ts');
const {summarizeDVReference}=load('src/domain/dv-reference-statistics.ts');
const {evaluateAnalysisContacts}=load('src/features/analytics/analysis-operations.ts');
const {attackEfficiency}=load('src/domain/statistics.ts');
const {inspectLiveSetStatistics}=load('src/features/analytics/live-statistics.ts');
const {inspectPlayerBoxscore}=load('src/features/players/player-boxscore.ts');
const row=(skill,evaluation,team='ours')=>({skill,evaluation,team,playerId:1});
test('six grades counted exactly; legacy denominator policies remain explicitly different',()=>{
 const rows=[...CONTACT_GRADES,null,'?',0,' #',new String('#')].map(g=>row('A',g));rows.push(row('R','#'));
 for(const [policy,n] of [['strict',6],['truthy',9],['coercible',7],['recorded',11]]){
  const t=tallySkillContacts(rows,'A',policy);assert.equal(t.recorded,11);assert.equal(t.rated,n);assert.deepEqual(Object.values(t.counts),[1,1,1,1,1,1]);assert.deepEqual(attackCounts(t),{attempts:n,kills:1,errors:1,blocked:1});
 }
 assert.equal(summarizeDVReference(rows,'A').missing,5);
 assert.equal(evaluateAnalysisContacts(rows,'A').rated,9);
 assert.equal(attackEfficiency(rows).attempts,11);
});
test('counts aggregate without averaging percentages or sharing mutable buckets',()=>{
 const a=tallySkillContacts([row('R','#')],'R'),b=tallySkillContacts([row('R','+'),row('R','=')],'R');const merged=mergeContactTallies(a,b);
 assert.deepEqual(receptionCounts(merged),{attempts:3,perfect:1,positive:2});assert.equal(a.counts['+'],0);merged.counts['#']=0;assert.equal(a.counts['#'],1);
});
test('live and boxscore use the same counts as reference for complete known grades in both sets and teams',()=>{
 const skills=['S','R','E','A','B','D','F'];
 const actions=skills.flatMap(s=>CONTACT_GRADES.flatMap(g=>[row(s,g),row(s,g,'opponent')]));
 const r={servingBefore:'ours',winner:'ours',rotationBefore:1,opponentRotationBefore:1,actions};const m={currentSet:1,sets:[{number:1,rallies:[r]},{number:2,rallies:[r]}],liveRally:{actions:[row('A','#'),row('R','+')]}};const before=JSON.stringify(m);
 const live=inspectLiveSetStatistics(m),box=inspectPlayerBoxscore(m,{team:'ours',scope:'current',rotation:1});
 assert.deepEqual(live.attack,box.players[0].attack);assert.deepEqual(live.reception,box.players[0].receive);
 for(const team of ['ours','opponent']){const rows=actions.filter(a=>a.team===team);for(const s of skills){const ref=summarizeDVReference(rows,s);assert.equal(ref.rated,6);assert.deepEqual(Object.values(ref.counts),[1,1,1,1,1,1]);}const attack=inspectPlayerBoxscore(m,{team,scope:'match',rotation:null}).players[0].attack;assert.equal(attack.attempts,12);assert.equal(attack.kills,2);}
 assert.equal(live.provisional.attack.attempts,7);assert.equal(live.provisional.attack.kills,2);assert.equal(live.provisional.reception.positive,3);assert.equal(JSON.stringify(m),before);
});
test('zero samples stay null and invalid contacts never become winners',()=>{
 for(const s of ['S','R','E','A','B','D','F']){const x=summarizeDVReference([row(s,'?'),row(s,null)],s);assert.equal(x.rated,0);assert.equal(x.referencePct,null);assert.equal(x.perfectPct,null);}
 assert.equal(evaluateAnalysisContacts([]).efficiency,null);
});
