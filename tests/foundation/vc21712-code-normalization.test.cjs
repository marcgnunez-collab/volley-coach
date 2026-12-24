'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const load=()=>import('../../src/features/scouting/engine/code-normalization.mjs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../../legacy-src/scouting/15-score-and-datavolley-metadata.js.part'),'utf8');
const parse=vm.runInNewContext(source.slice(source.indexOf('function v229DataVolleyInput(raw)'),source.indexOf('scoutV6108ParseRaw=function(raw,m,oldAction=null)',source.indexOf('function v229DataVolleyInput(raw)')))+'\nv229DataVolleyInput');
test('serve origin is observed, not guessed; all five manual zones work for both teams',async()=>{
 const {normalizeConfiguredDraft:n,serveOriginZones}=await load(),p={serveOrigin:true,twoHands:false};
 for(const prefix of ['*','a'])for(const z of serveOriginZones){const result=n(prefix+'7SQ#'+z,undefined,p,false);assert.equal(result.code,prefix+'07SQ#~~~'+z+'~~~~~');assert.equal(parse(result.code).origin,z);assert.equal(parse(result.code).dest,'');}
 for(const raw of ['7SQ#','7SQ#2','7SQ#41','7SQ#~~~3~~~~~'])assert.ok(n(raw,undefined,p,false).error,raw);
 for(const raw of ['7SQ#91B','a7SQ#~~~15B~~NABC','5SQ1.3-5','7A#'])assert.equal(n(raw,undefined,p,false).code,raw);
});
test('two-hand default is a native subtype, preserves explicit metadata and does not touch compound or catalogue codes',async()=>{
 const {normalizeConfiguredDraft:n}=await load(),p={serveOrigin:false,twoHands:true};
 for(const [raw,expected] of [['7EH#','*07EH#~~~~~~2~~'],['a7EQ+4B','a07EQ+~~~~4B2~~'],['7EH#K1F41B~~UABC','*07EH#K1F41B2~UABC']]){const result=n(raw,undefined,p,false);assert.equal(result.code,expected);assert.equal(parse(result.code).subtype,'2');assert.match(parse(result.code).native,/%2H/);}
 for(const raw of ['7EH#~~~41B1~~','7EH#~~~41B3~~','7AH#X','5SQ1.3-5','7EH#K1'])assert.equal(n(raw,undefined,p,false).code,raw);
});
test('older profiles migrate without enabling defaults; new preferences persist and validate',async()=>{
 const {settingsDefaults,validateSettings,createScoutingSettings}=await import('../../src/features/scouting/engine/scouting-settings.mjs');const old=settingsDefaults();delete old.normalization;assert.deepEqual(validateSettings(old).normalization,{serveOrigin:false,twoHands:false,editCursor:'native',blockInfo:'none',attackCones:{left:false,right:false,center:false},compoundAuto:{enabled:false,AB:true,AD:true,SR:true}});
 const p=settingsDefaults();p.normalization={serveOrigin:true,twoHands:true,editCursor:'effect',blockInfo:'none',attackCones:{left:true,right:false,center:false},compoundAuto:{enabled:true,AB:true,AD:false,SR:true}};const map=new Map(),storage=()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}),store=createScoutingSettings(storage);assert.ok(store.save('team',p,null).profile);assert.deepEqual(createScoutingSettings(storage).read('team').profile.normalization,p.normalization);assert.equal(store.read('other').profile.normalization.twoHands,false);p.normalization.editCursor='invalid';assert.equal(validateSettings(p),null);
});
test('cursor positioning works with DV and historical code, never mutates the value',async()=>{const {editCursorIndex:i}=await load();for(const raw of ['*07AH#41B','a12SQ=','R7A+.4>5','7E!']){assert.equal(raw[i(raw,'effect')],raw.match(/[#=+!]/)[0]);assert.equal(i(raw,'end'),raw.length);assert.equal(i(raw,'native'),null);}assert.equal(i('K1','effect'),null);});
