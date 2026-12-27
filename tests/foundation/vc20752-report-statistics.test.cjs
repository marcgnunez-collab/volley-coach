'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const ts=require('typescript');
const read=name=>fs.readFileSync(path.join(require('node:path').resolve(__dirname,'../..'),name),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
function deps(rows){return {scoutArr:x=>Array.isArray(x)?x:[],scoutActionRows:()=>rows,scoutPlayerKey:x=>x.playerId,esc:String};}
const old=()=>import('../../test-audit/fixtures/v20751-report-layout-reference.mjs');
const current=()=>import('../../src/features/reports/match-report-layout.mjs');
test('canonical source, lazy ESM and classic adapter use the same arithmetic, with explicit rounding order',async()=>{
 const {renderReportRates,generateAdapters}=await import('../../scripts/generate-report-video-adapters.mjs');
 const source=read('src/domain/statistical-rates.ts'),js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const module={exports:{}};new Function('module','exports',js)(module,module.exports);
 const api=module.exports;assert.ok(generateAdapters(require('node:path').resolve(__dirname,'../..')).reportBytes>43000);
 const report=read('src/features/reports/match-report-layout.mjs');assert.ok(report.includes(renderReportRates(source)));
 assert.equal(fs.existsSync(path.resolve(__dirname,'../../vc20750-report-layout.mjs')),false);
 for(let d=1;d<=300;d++)for(let n=-d;n<=d;n++){
  assert.equal(api.roundWholePercent(n,d,'multiply-first'),Math.round(n*100/d));
  assert.equal(api.wholePercent(n,d),Math.round(n/d*100));
 }
 assert.equal(api.wholePercent(0,0),null);assert.equal(api.attackRate(3,1,1,6),17);
});
test('all three historical percent coercions are preserved, including empty and unusual input',async()=>{
 const a=(await old()).createReportHelpers(deps([])),b=(await current()).createReportHelpers(deps([]));
 for(const name of ['v757Pct','v890PdfPct','v961Pct'])for(const n of [0,1,-1,2.5,null,undefined,'','3','bad',NaN])for(const d of [0,1,3,200,null,undefined,'','0','3','bad',NaN])assert.equal(b[name](n,d),a[name](n,d),name);
});
test('active report helpers agree with frozen V20.7.51 over grade mixtures, phases, groups and incomplete contacts',async()=>{
 const ref=await old(),next=await current(),lazy=await import('../../src/features/reports/match-report-layout.mjs');
 const grades=['#','+','!','-','/','=','?',null,undefined];const skills=['S','R','A','B','E','D'];let seed=12345;
 const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
 for(let sample=0;sample<160;sample++){
  const rows=Array.from({length:sample%53},(_,i)=>({id:i,team:rnd(2)?'ours':'opponent',skill:skills[rnd(skills.length)],evaluation:grades[rnd(grades.length)],attackTempo:['Q','H',''][rnd(3)],attackCode:['X5','V5',''][rnd(3)],skillSubtype:['L','R',''][rnd(3)],setTempo:['Q','H',''][rnd(3)],winner:['ours','opponent',null][rnd(3)],set:1+rnd(3)}));
  const seq=rows.map(a=>({phase:rnd(2)?'K1':'K2',receptionEval:grades[rnd(grades.length)],attackEval:a.evaluation}));
  const snapshot=JSON.stringify(rows),ctx=deps(rows),a=ref.createReportHelpers(ctx),b=next.createReportHelpers(ctx),c=lazy.createReportHelpers(ctx);
  const calls=[...skills.map(s=>['v757SkillRows',[rows,s]]),...['positive','negative','counter'].map(k=>['v757PhaseAttack',[seq,k]]),['v890PdfOutcome',[rows]],['v961Group',[rows,x=>x.attackCode]],...['ours','opponent'].flatMap(team=>[['v757SetStats',[{},team,1]],['v890PdfRecSubtype',[{},team]],['v890PdfSetTempo',[{},team]],['v890PdfAttackTempo',[{},team]],['v890PdfAttackCodes',[{},team]],['v890PdfSimpleGroups',[{},team,'A','attackCode']]])];
  for(const [name,args] of calls){assert.deepEqual(plain(b[name](...args)),plain(a[name](...args)),name);assert.deepEqual(plain(c[name](...args)),plain(a[name](...args)),name);}
  assert.equal(JSON.stringify(rows),snapshot);
 }
});
test('untouched helpers and Pro report are byte-identical; official report changes are explicit',()=>{
 const reference=read('test-audit/fixtures/v20751-report-layout-reference.mjs'),current=require('../../test-audit/fixtures/report-historical-projection.cjs').restoreReportBrandTexts(read('src/features/reports/match-report-layout.mjs'),true);
 const blocks=(s,tag)=>new Map([...s.matchAll(new RegExp(`/\\* ${tag}_BEGIN:([^ ]+) \\*/\\n([\\s\\S]*?)\\n/\\* ${tag}_END:\\1 \\*/`,'g'))].map(m=>[m[1],m[2]]));
 const a=blocks(reference,'VC2079_HELPER'),b=blocks(current,'VC2079_HELPER');assert.equal(a.size,26);assert.equal(b.size,26);
 assert.deepEqual([...a.keys()].filter(k=>a.get(k)!==b.get(k)),['v757Pct','v757SkillRows','v757Impact','v757PlayerStats','v757PhaseAttack','v757TableTeam','v890PdfPct','v890PdfOutcome','v961Pct','v961Group']);
 const oldTemplates=blocks(reference,'VC2078_FN'),newTemplates=blocks(current,'VC2078_FN');
 assert.equal(newTemplates.get('v757ProPages'),oldTemplates.get('v757ProPages'));
 assert.deepEqual([...newTemplates.keys()],[...oldTemplates.keys()]);
});
