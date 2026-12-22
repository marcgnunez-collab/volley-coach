'use strict';
// V21.27.6 · DV4 §2.3.4.1, 2.3.4.2 and 2.3.4.4 (pp. 15–16): the team's tables in every analysis.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){file=path.resolve(__dirname,'../..',file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;const req=s=>{if(!s.startsWith('.'))return require(s);let p=path.resolve(path.dirname(file),s);for(const ext of ['','.ts','.mjs','.js','/index.ts'])if(fs.existsSync(p+ext)&&fs.statSync(p+ext).isFile()){p+=ext;break;}return p.endsWith('.ts')?load(p):require(p);};new Function('require','module','exports',js)(req,m,m.exports);return m.exports;}
const F=load('src/domain/dv-formula-profile.ts'),R=load('src/features/analytics/analysis-operations-runtime.ts');
const tactical=require('../../legacy-src/workspaces/tactical/206-vc193195-professional-tactical-tables.js.part');
const bridgeWith=profile=>R.installAnalysisOperationsBridge({VC_TEAM_FORMULAS_21274:{current:()=>profile}});

test('shared reference statistics follow the active efficiency table; handbook values without one',()=>{
 const rows=[{skill:'R',evaluation:'#'},{skill:'R',evaluation:'+'},{skill:'R',evaluation:'='},{skill:'R',evaluation:'-'}];
 assert.equal(bridgeWith(undefined).reference(rows,'R').referencePct,50);
 const p=F.defaultFormulaProfile();p.rules.R.efficiency={positive:'#',negative:'='};
 const b=bridgeWith(p);assert.equal(b.reference(rows,'R').referencePct,0);
 assert.equal(b.reference(rows,'R',{positive:'#+',negative:''}).referencePct,50,'an explicit rule still wins');
 assert.equal(b.reference([{skill:'C',evaluation:'#'}],'C').rule,null);
});
test('hide flags come from the active profile and reach Last Hits',()=>{
 const p=F.defaultFormulaProfile();p.hideIndex=true;
 assert.deepEqual({...bridgeWith(p).referenceFlags()},{hideIndex:true,hideEfficiency:false});
 assert.deepEqual({...bridgeWith(undefined).referenceFlags()},{hideIndex:false,hideEfficiency:false});
 const L=load('src/features/analytics/last-hits.ts'),model={matchId:'m1',rallies:[],contacts:[]};
 const out=L.lastHits(model,[],{id:'m1'},'ours',p);assert.equal(out.hideIndex,true);assert.equal(out.hideEfficiency,false);
});
test('Last Hits hides IND and E% when the profile says so',()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../../legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part'),'utf8');
 assert.match(src,/model\.hideIndex\?'':`<span class="vc21162-index"/);assert.match(src,/model\.hideEfficiency\?'':`<span class="vc21162-eff"/);
});
const z=(zone)=>({zone,quadrant:''});
const cs=['#','/','=','+'].map((g,i)=>({key:'k'+i,rallyKey:'r'+i,team:'ours',skill:'A',player:'2',evaluation:g,fields:{startZone:z(4),endZone:z(1)}}));
const projection={base:{contacts:cs,chains:[],rallies:cs.map((c,i)=>({key:c.rallyKey,set:1,index:i+1,ownRotation:1,rivalRotation:1,closed:true,contacts:[c]}))}};
const view=win=>tactical.render({state:{vc193195:{...tactical.DEFAULT,chart:'directions'}},space:'court',ctx:{team:'ours'},projection,win}).html;
test('direction charts use the point effects table for the colour groups and the hide flags',()=>{
 const legend=html=>Object.fromEntries([...html.matchAll(/<span><i style="background:(#[0-9a-f]{6})"><\/i>([^<]+)<\/span>/g)].map(m=>[m[2],m[1]]));
 const base=legend(view({}));assert.equal(base['#'],'#171717');assert.equal(base['/'],'#b91c1c');assert.equal(base['+'],'#16803c');
 const table={S:{},R:{},A:{'#':'win','+':null,'!':null,'-':null,'/':null,'=':'lose'},B:{},D:{},E:{},F:{}};
 const custom=legend(view({VC_COMPOUND_PROFILE_2174:{effectTable:()=>table}}));assert.equal(custom['/'],'#16803c');assert.equal(custom['=' ],'#b91c1c');assert.equal(custom['#'],'#171717');
 const broken=legend(view({VC_COMPOUND_PROFILE_2174:{effectTable:()=>{throw Error('x');}}}));assert.equal(broken['/'],'#b91c1c');
 const p=F.defaultFormulaProfile();p.hideIndex=true;p.hideEfficiency=true;
 const hidden=view({VC_ANALYSIS_OPERATIONS_20525:bridgeWith(p)});assert.doesNotMatch(hidden,/<th>Ind<\/th>|<th>Eff<\/th>/);
 assert.match(view({VC_ANALYSIS_OPERATIONS_20525:bridgeWith(F.defaultFormulaProfile())}),/<th>Eff<\/th><th>Ind<\/th>/);
});
