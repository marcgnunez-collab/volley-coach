'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const compiled=new Map();
function loadTS(filename){
 filename=path.resolve(__dirname,'../..',filename);if(compiled.has(filename))return compiled.get(filename).exports;
 const module={exports:{}};compiled.set(filename,module);
 const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const requireLocal=specifier=>{assert.ok(specifier.startsWith('.'));return loadTS(path.resolve(path.dirname(filename),specifier+'.ts'));};
 try{new Function('module','exports','require',source)(module,module.exports,requireLocal);}catch(error){compiled.delete(filename);throw error;}
 return module.exports;
}
const {summarizeDVReference,validDVRule,DV_REFERENCE_PROFILE,DV_GRADES}=loadTS('src/domain/dv-reference-statistics.ts');
const {normalizeAnalysisMatch}=loadTS('src/features/analytics/analysis-normalizer.ts');
const {filterAnalysis}=loadTS('src/features/analytics/analysis-operations.ts');
const {installAnalysisOperationsBridge}=loadTS('src/features/analytics/analysis-operations-runtime.ts');
const ui=require('../../legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part');
const rows=(skill,grades)=>grades.map(evaluation=>({skill,evaluation}));
const sample=['#','#','+','!','-','/','=','='];
test('documented reference dialog uses skill-specific, not universal, positive and negative symbols',()=>{
 const expected={S:62.5,R:37.5,E:0,A:-12.5,B:0,D:50,F:0};
 for(const [skill,value] of Object.entries(expected)){
  const m=summarizeDVReference(rows(skill,sample),skill);assert.equal(m.referencePct,value,skill);assert.equal(m.rated,8);assert.equal(m.perfectPct,25);
 }
 assert.equal(summarizeDVReference(rows('C',sample),'C').referencePct,null);
 assert.throws(()=>summarizeDVReference(rows('C',sample),'C',{positive:'#',negative:'='}),/Control contacts/);
});
test('all six grades counted independently, only the requested skill contributes; unknown is not a miss',()=>{
 const input=[...rows('A',[...DV_GRADES,null,'?',' #']),...rows('R',['#'])],before=JSON.stringify(input);
 const m=summarizeDVReference(input,'A');assert.equal(m.recorded,9);assert.equal(m.rated,6);assert.equal(m.missing,3);assert.equal(m.referencePct,-16.7);assert.equal(m.numerator,-1);assert.deepEqual(Object.values(m.counts),[1,1,1,1,1,1]);assert.equal(JSON.stringify(input),before);
});
test('empty is null, negative and zero remain distinct; no implicit missing-as-zero',()=>{
 for(const s of Object.keys(DV_REFERENCE_PROFILE)){assert.equal(summarizeDVReference([],s).referencePct,null);assert.equal(summarizeDVReference(rows(s,[null]),s).referencePct,null);}
 assert.equal(summarizeDVReference(rows('A',['=','/']),'A').referencePct,-100);assert.equal(summarizeDVReference(rows('A',['#','=']),'A').referencePct,0);assert.equal(summarizeDVReference(rows('A',['#']),'A').referencePct,100);
});
test('custom rule requires recognized unique disjoint grades; no invalid or repeated weights',()=>{
 for(const rule of [{positive:'##',negative:''},{positive:'#',negative:'#'},{positive:'?',negative:'='},{positive:'',negative:''}]){assert.equal(validDVRule(rule),false);assert.throws(()=>summarizeDVReference([], 'A',rule),/Invalid/);}
 const rule={positive:'#+',negative:'='};assert.equal(summarizeDVReference(rows('R',sample),'R',rule).referencePct,12.5);assert.equal(summarizeDVReference(rows('R',sample),'R').referencePct,37.5);
});
test('counts aggregate exactly, percentages use summed numerators rather than average of percentages',()=>{
 const a=rows('A',['#']),b=rows('A',['=','=','#']);const m=summarizeDVReference([...a,...b],'A');assert.equal(m.referencePct,0);assert.equal(m.numerator,summarizeDVReference(a,'A').numerator+summarizeDVReference(b,'A').numerator);assert.equal(m.rated,4);
});
function fixture(){const contact=(id,team,playerId,playerNumber,evaluation)=>({id,team,playerId,playerNumber,playerNameSnapshot:'Same <name>',skill:'A',evaluation});return {id:'m',sets:[{number:1,rallies:[{id:'one',winner:'ours',servingBefore:'opponent',rotationBefore:1,opponentRotationBefore:6,actions:[contact('a','ours','1',9,'#'),contact('b','ours','2',10,'='),contact('c','opponent','1',9,'#'),contact('d','ours',null,null,null)]},{id:'two',winner:'opponent',servingBefore:'ours',rotationBefore:6,actions:[contact('e','ours','1',9,'#')]},{id:'open',rotationBefore:1,actions:[contact('f','ours','1',9,'#')]}]}]};}
test('real normalized projection honors team/set/phase and excludes unclosed rallies; immutable inputs',()=>{
 const match=fixture(),before=JSON.stringify(match),data=normalizeAnalysisMatch(match),base=filterAnalysis(data,{team:'ours',set:1,phase:'K1'});const summary=summarizeDVReference(base.contacts,'A');assert.equal(summary.recorded,3);assert.equal(summary.rated,2);assert.equal(summary.referencePct,0);assert.equal(JSON.stringify(match),before);
});
test('reference skill view separates distinct player IDs with equal names, labels unknown, escapes HTML, links evidence',()=>{
 const match=fixture(),base=filterAnalysis(normalizeAnalysisMatch(match),{team:'ours',phase:'K1'});const view=ui.referenceSkillsView({match,team:'ours'},{base},{skill:'A'},summarizeDVReference);assert.match(view.html,/TOTAL EQUIPO/);assert.match(view.html,/title="ID 1">Same &lt;name&gt; · #9<\/th>/);assert.match(view.html,/title="ID 2">Same &lt;name&gt; · #10<\/th>/);assert.match(view.html,/Sin identidad verificable/);assert.doesNotMatch(view.html,/<name>/);assert.equal(view.rallies.length,1);
});
test('bridge exposes canonical reference operation without changing historic evaluate return or counters',()=>{
 const win={performance:{now:()=>0}},bridge=installAnalysisOperationsBridge(win);const contacts=rows('A',sample);assert.equal(bridge.reference(contacts,'A').referencePct,-12.5);assert.equal(bridge.evaluate(contacts,'A').efficiency,-12.5);assert.equal(bridge.diagnostics().evaluations,1);assert.equal(installAnalysisOperationsBridge(win),bridge);
});

test('identical visible names and dorsals remain distinct records without exposing internal IDs in table text',()=>{
 const match=fixture();match.sets[0].rallies[0].actions[1].playerNumber=9;
 const base=filterAnalysis(normalizeAnalysisMatch(match),{team:'ours',phase:'K1'});
 const view=ui.referenceSkillsView({match,team:'ours'},{base},{skill:'A'},summarizeDVReference);
 assert.match(view.html,/title="ID 1">Same &lt;name&gt; · #9 \(1\)<\/th>/);
 assert.match(view.html,/title="ID 2">Same &lt;name&gt; · #9 \(2\)<\/th>/);
 assert.match(view.html,/<th>TOTAL EQUIPO<\/th><td>3<\/td><td>2<\/td>/);
});
