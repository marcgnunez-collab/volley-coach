'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'../..');
test('legacy dependency map locates cross-part references by lexical ownership, including cycles',async()=>{
 const {inspectBoundaries}=await import('../../scripts/audit-scouting-boundaries.mjs');
 const r=inspectBoundaries(root);assert.equal(r.parts.length,17);assert.ok(r.crossPartEdges>0&&r.crossPartReferences>=r.crossPartEdges);
 const names=new Set(r.parts.map(p=>p.file));assert.ok(r.parts.every(p=>p.ownedSymbols>0));assert.equal(r.crossPartReferences,r.links.reduce((s,e)=>s+e.references,0));
 assert.ok(r.links.every(e=>names.has(e.from)&&names.has(e.to)&&e.from!==e.to&&e.symbols.length>0&&e.references>=e.symbols.length));
 assert.ok(r.cycles.some(group=>group.includes('01-model-and-recovery.js.part')&&group.includes('02-team-state-and-match.js.part')));
});
test('boundary audit distinguishes shadowed names, shorthand references and actual lexical cycles',async()=>{
 const {inspectBoundaries}=await import('../../scripts/audit-scouting-boundaries.mjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-boundaries-'));try{
 const folder=path.join(dir,'legacy-src/scouting');fs.mkdirSync(folder,{recursive:true});
 const parts=[{file:'01-first.js.part',anchor:null},{file:'02-second.js.part',anchor:'second'},{file:'03-third.js.part',anchor:'third'}];
 const source=['(()=>{\nconst first=1;function back(){return second();}', '\nfunction second(){return {first};}', '\nfunction third(first){return first;}\n})();'];
 fs.writeFileSync(path.join(folder,'manifest.json'),JSON.stringify({schema:'vc-scouting-source/1',output:'021-core-scouting-v150-monolithic.js',parts}));for(let i=0;i<parts.length;i++)fs.writeFileSync(path.join(folder,parts[i].file),source[i]);
 const r=inspectBoundaries(dir);assert.equal(r.crossPartEdges,2);assert.equal(r.crossPartReferences,2);assert.deepEqual(r.cycles,[[parts[0].file,parts[1].file]]);assert.equal(r.parts[2].imports,0);assert.deepEqual(r.links[1].symbols,['first']);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
