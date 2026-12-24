// V21.36.0 · DV4 pp. 155–156: synthesis archive with team and competition filters.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
test('archive lists montages of every match, newest first, and filters them',async()=>{
 const s=await import('../../src/features/video/synthesis-archive.mjs');
 const seg=(a,b)=>({start:a,end:b});
 const rows=s.synthesisRows([
  {id:1,opponent:'CV Sur',competition:'Liga',date:'2026-11-01',videoMontages:[{id:'m1',name:'Saques',segments:[seg(0,10),seg(20,35)]},{id:'',segments:[]}]},
  {id:2,opponent:'CV Este',competition:'Copa',date:'2026-12-01',videoMontages:[{id:'m2',name:'Ataque P1',segments:[seg(5,65)]}]},
  {id:3,opponent:'CV Oeste',date:'2026-10-01'},null]);
 assert.deepEqual(rows.map(r=>[r.id,r.clips,r.seconds]),[['m2',1,60],['m1',2,25]]);
 assert.deepEqual(s.filterSynthesis(rows,{team:'CV Sur'}).map(r=>r.id),['m1']);
 assert.deepEqual(s.filterSynthesis(rows,{competition:'Copa'}).map(r=>r.id),['m2']);
 assert.deepEqual(s.filterSynthesis(rows,{text:'saq'}).map(r=>r.id),['m1']);
});
test('archive is reachable from My Season and the tools menu',()=>{
 const root=path.join(__dirname,'..','..');
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/season-matches.mjs'),'utf8'),/openSynthesisArchive\(win\)/);
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/pro-console.mjs'),'utf8'),/'Archivo de síntesis'/);
});
