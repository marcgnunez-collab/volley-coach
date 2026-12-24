// V21.37.0 · DV4 p. 163: in-app handbook with every manual chapter, status and location.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
test('guide covers every chapter with a valid status and a location',async()=>{
 const g=await import('../../src/features/scouting/workspace/app-guide.mjs');
 assert.ok(g.GUIDE.length>=60);
 for(const r of g.GUIDE){assert.ok(g.STATUS.includes(r.status),r.fn);assert.ok(r.where,r.fn);assert.match(r.pages,/^\d/);}
 for(const ch of ['2.','3.','4.','5.','6','7','8','9.','10','11','12.','13'])assert.ok(g.GUIDE.some(r=>r.section.startsWith(ch)),'capítulo '+ch);
 const s=g.guideSummary();assert.equal(Object.values(s).reduce((a,b)=>a+b,0),g.GUIDE.length);
 assert.ok(g.searchGuide('DVW').some(r=>r.section==='9.1.2'));assert.equal(g.searchGuide('').length,g.GUIDE.length);
});
test('guide is in the scouting tools',()=>{
 assert.match(fs.readFileSync(path.join(__dirname,'..','..','src/features/scouting/workspace/pro-console.mjs'),'utf8'),/'Manual de la app'/);
});
