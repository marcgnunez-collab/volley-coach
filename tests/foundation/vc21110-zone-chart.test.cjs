'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const api=require('../../legacy-src/workspaces/tactical/206-vc193195-professional-tactical-tables.js.part');
const cache=new Map();function load(file){file=path.resolve(__dirname,'../..',file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(m,m.exports,d=>{assert.ok(d.startsWith('.'));return load(path.resolve(path.dirname(file),d+'.ts'));});return m.exports;}
const {summarizeDVReference:reference}=load('src/domain/dv-reference-statistics.ts');
const {normalizeAnalysisMatch,createAnalysisRotationSelector}=load('src/features/analytics/analysis-normalizer.ts');
const f=x=>({...api.DEFAULT,...x}),zones=[4,3,2,7,8,9,5,6,1],quads=['C','B','D','A'];
const loc=(zone,quadrant)=>({zone,quadrant});
const contact=(id,fields={},extra={})=>({key:`c${id}`,rallyKey:`r${id}`,set:1,team:'ours',skill:'A',player:'7',evaluation:'#',fields,...extra});
const projection=(contacts,chains=[])=>({base:{contacts,chains,rallies:[...new Set(contacts.map(c=>c.rallyKey))].map((key,i)=>({key,set:1,index:i+1,ownRotation:i%6+1,rivalRotation:6-i%6,winner:'ours'}))}});
const change=(state,key,value)=>api.handleChange({state,target:{dataset:{vc193195Filter:key},value}});
const click=(state,key,value,extra={})=>api.handleClick({state,button:{dataset:{[key]:value}},...extra});
test('all 9 zones and 36 quadrants, totals and missing data reconcile',()=>{
 const cs=zones.flatMap(z=>quads.map((q,i)=>contact(`${z}${q}`,{startZone:loc(z,q),endZone:loc(10-z,q)}, {evaluation:['#','=','/','+'][i]})));cs.push(contact('unknown',{}),contact('partial',{startZone:loc(8,null)}),contact('invalid',{startZone:loc(10,'A')}),contact('opponent',{startZone:loc(7,'C')},{team:'opponent'}));const p=projection(cs),before=JSON.stringify(p),m=api.courtModel(p,'ours',f(),reference);
 assert.equal(m.observed.length,39);assert.equal(m.located.length,37);assert.equal(m.unknown,2);assert.deepEqual(m.zoneGroups.map(g=>g.zone),zones);assert.equal(m.groups('zones').reduce((n,g)=>n+g.stats.total,0),39);
 assert.equal(m.zoneGroups.find(g=>g.zone===8).items.length,5);assert.equal(m.overall.kills,12);assert.equal(m.overall.loss,18);
 assert.equal(m.overall.reference,reference(cs.filter(c=>c.team==='ours'),'A').referencePct);
 for(const z of zones)for(const q of quads){const selected=api.courtModel(p,'ours',f({zone:z,quadrant:q}),reference);assert.equal(selected.filtered.length,1);assert.equal(selected.rallies.length,1);}
 assert.equal(api.courtModel(p,'ours',f({zone:8,quadrant:'unknown'})).filtered.length,1);
 assert.equal(api.courtModel(p,'ours',f({focus:{kind:'zones',key:'Sin zona'}})).filtered.length,2);
 assert.equal(api.courtModel(p,'opponent',f()).located.length,1);assert.equal(api.courtModel(p,'ours',f({field:'endZone'})).located.length,36);assert.equal(JSON.stringify(p),before);
});
test('target grouping uses explicit A or linked E; contradictions and unknowns stay separate',()=>{
 const cs=[contact(1,{startZone:loc(3,'A'),dvSetType:'F'}),contact(2,{startZone:loc(4,'D')}),contact(3,{dvSetType:'C'}),contact(4,{dvSetType:'S'}),contact(5,{}),contact(6,{dvSetType:'P'})];
 const chains=[{team:'ours',attack:cs[1],setter:{fields:{dvSetType:'B'}}},{team:'ours',attack:cs[2],setter:{fields:{dvSetType:'F'}}},{team:'opponent',attack:cs[4],setter:{fields:{dvSetType:'C'}}}];const p=projection(cs,chains),m=api.courtModel(p,'ours',f({mode:'target'}),reference);
 assert.deepEqual(m.tagged.map(x=>x.target),['F','B','','S','','P']);assert.equal(m.groups('targets').reduce((n,g)=>n+g.stats.total,0),6);for(const g of m.groups('targets'))assert.equal(api.courtModel(p,'ours',f({mode:'target',focus:{kind:'targets',key:g.key}})).filtered.length,g.stats.total);
 assert.match(api.targetGrid(m,f({mode:'target'})),/Sin objetivo registrado/);assert.match(api.targetGrid(m,f({mode:'target'})),/no se convierte/i);
});
test('classic chart exposes 36 clickable quadrants, four indicators, extremes and reversed orientation',()=>{
 const p=projection([contact(1,{startZone:loc(7,'C')}),contact(2,{startZone:loc(7,'A')}),contact(3,{startZone:loc(9,'B')})]),state={},args={space:'court',ctx:{team:'ours'},projection:p,state,win:{VC_ANALYSIS_OPERATIONS_20525:{reference}}};
 let view=api.render(args);assert.match(view.html,/9 zonas · 36 subzonas/);assert.equal((view.html.match(/data-vc193195-quad="[1-9]:[ABCD]"/g)||[]).length,36);assert.match(view.html,/Z7 · Máx\./);assert.match(view.html,/Mín\./);
 assert.equal((view.html.match(/data-vc193195-filter="metric[0-3]"/g)||[]).length,4);change(state,'metric0','reference');assert.equal(state.vc193195.metrics[0],'reference');change(state,'metric0','bogus');assert.equal(state.vc193195.metrics[0],'reference');
 click(state,'vc193195Quad','9:B');assert.equal(api.render(args).rallies.length,1);click(state,'vc193195Zone','9');assert.equal(state.vc193195.quadrant,'');assert.equal(state.vc193195.zone,9);click(state,'vc193195Action','flip');view=api.render(args);assert.ok(view.html.indexOf('data-vc193195-zone="1"')<view.html.indexOf('data-vc193195-zone="4"'));assert.ok(view.html.indexOf('data-vc193195-quad="1:A"')<view.html.indexOf('data-vc193195-quad="1:C"'));assert.equal(view.rallies.length,1);
 click(state,'vc193195Action','clear');assert.equal(api.render(args).rallies.length,3);assert.equal(state.vc193195.metrics[0],'total');
});
test('unknown grade is not an error and shared reference rate differs by skill',()=>{
 const p=projection([contact(1,{contactZone:loc(8,'A')},{skill:'R',evaluation:'#'}),contact(2,{contactZone:loc(8,'B')},{skill:'R',evaluation:'='}),contact(3,{contactZone:loc(8,'C')},{skill:'R',evaluation:null})]);const m=api.courtModel(p,'ours',f({skill:'R'}),reference);assert.equal(m.overall.rated,2);assert.equal(m.overall.missing,1);assert.equal(m.overall.loss,null);assert.equal(m.overall.reference,50);assert.equal(m.overall.eff,null);assert.equal(m.overall.errors,1);assert.equal(api.courtModel(p,'opponent',f({skill:'R'}),reference).overall.reference,null);
});
test('rotation controls and basis separate recorded rotation and historical setter position',()=>{
 const p=projection([contact(1,{startZone:loc(9,'D')}),contact(2,{startZone:loc(7,'B')})]);const state={};click(state,'vc193195Action','rotation-next');assert.equal(state.vc193195.rotation,'1');click(state,'vc193195Action','rotation-next');assert.equal(state.vc193195.rotation,'6');click(state,'vc193195Action','rotation-prev');assert.equal(state.vc193195.rotation,'1');change(state,'rotationBasis','setter');assert.equal(state.vc193195.rotation,'');
 assert.equal(api.courtModel(p,'ours',f({rotation:'1'})).filtered.length,1);assert.equal(api.courtModel(p,'ours',f({rotationBasis:'setter',rotation:'unknown'})).filtered.length,2);assert.equal(api.courtModel(p,'ours',f({rotationBasis:'setter',rotation:'6'}),reference,r=>r.key==='r1'?6:null).filtered.length,1);
});
test('exact selection CSV escapes spreadsheet formulas and does not export unselected rows',()=>{
 const p=projection([contact(1,{startZone:loc(9,'C')},{player:'=HYPERLINK("bad")'}),contact(2,{startZone:loc(7,'B')},{evaluation:'='})]);const filters=f({zone:9}),m=api.courtModel(p,'ours',filters),csv=api.contactCSV(m,filters);assert.ok(csv.startsWith('\ufeff'));assert.equal(csv.split('\r\n').length,2);assert.match(csv,/'=HYPERLINK\(""bad""\)/);assert.doesNotMatch(csv,/"c2"/);assert.match(csv,/"9";"C"/);
});
test('rally list pagination covers all entries and resets on selection',()=>{
 const p=projection(Array.from({length:92},(_,i)=>contact(i,{startZone:loc(7,'A')}))),state={},args={space:'court',ctx:{team:'ours'},projection:p,state};let view=api.render(args);assert.equal(view.rallies.length,92);assert.match(view.html,/Página 1 \/ 3/);click(state,'vc193195Action','next-page');assert.match(api.render(args).html,/Página 2 \/ 3/);click(state,'vc193195Action','next-page');view=api.render(args);assert.match(view.html,/Página 3 \/ 3/);assert.equal((view.html.match(/data-vc193195-video-rally=/g)||[]).length,2);click(state,'vc193195Zone','8');assert.equal(api.render(args).rallies.length,0);assert.equal(state.vc193195.page,0);
});
test('active CSS uses three rows and production source compiles',()=>{const css=fs.readFileSync(path.resolve(__dirname,'../../src/styles/shell/vc2071-professional-workspaces-unified.css'),'utf8');assert.match(css,/\.vc193195-zonegrid\{grid-template-rows:repeat\(3,/);assert.match(css,/\.vc193195-zone-values\{display:grid/);});
test('all six grade symbols and their percentages come from the reference tally',()=>{
 const p=projection(['#','+','!','-','/','=',null].map((evaluation,i)=>contact(i,{startZone:loc(8,'A')},{evaluation})));const m=api.courtModel(p,'ours',f(),reference),fallback=api.courtModel(p,'ours',f());
 assert.equal(m.overall.rated,6);assert.equal(m.overall.missing,1);for(const k of ['kills','errors','blocked','gradePlus','gradeBang','gradeMinus'])assert.equal(m.overall[k],1);for(const k of ['killPct','gradePlusPct','gradeBangPct','gradeMinusPct','gradeSlashPct','gradeEqualPct'])assert.equal(m.overall[k],16.7);assert.equal(fallback.overall.reference,null);assert.equal(fallback.overall.eff,m.overall.eff);
});
