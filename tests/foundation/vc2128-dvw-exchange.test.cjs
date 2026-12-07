'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../../208-vc19320-compatibility-audit.js');
const {csvRows}=require('../../129-vc1633-exchange-safety.js');
const fs=require('node:fs'),path=require('node:path');
const sample=['[3DATAVOLLEYSCOUT]','FILEFORMAT: 2.0','[3MATCH]','01/12/2026','[3TEAMS]','1;Local','2;Visitante','[3SCOUT]','*07SM+~~~~;1;2','a12AH#X5;3;4','ap00:01;5','az4','*08R#','*08R#','*03E','unknown','[3ATTACKCOMBINATION]','X5;example'].join('\r\n');
test('standard typed and historical shortened contact codes preserve explicit fields',()=>{
 const p=api.parseDVW(sample),r=p.records;
 assert.equal(r.length,8);assert.equal(r[0].skillType,'M');assert.equal(r[0].evaluation,'+');assert.equal(r[0].suffix,'~~~~');assert.equal(r[1].side,'away');assert.equal(r[1].suffix,'X5');assert.equal(r[2].kind,'point');assert.equal(r[2].homeScore,0);assert.equal(r[2].awayScore,1);assert.equal(r[3].rotation,4);assert.equal(r[4].skillType,null);assert.equal(r[4].code,r[5].code);assert.equal(r[6].kind,'incomplete');assert.equal(r[7].kind,'unknown');assert.deepEqual(p.sections['3ATTACKCOMBINATION'],['X5;example']);
});
test('summary separates contacts, explicit points, rotations and unresolved records',()=>{
 const a=api.inspectDVW(sample);assert.deepEqual(a.counts,{contact:4,point:1,rotation:1,administrative:0,incomplete:1,unknown:1});assert.equal(a.bySkill.R.home,2);assert.equal(a.bySkill.A.away,1);assert.equal(a.importable,false);assert.equal(a.readOnly,true);
});
test('no score, rotation or evaluation is invented for incomplete codes',()=>{
 for(const c of ['*07A','a09S','*00AH#','*pbad','az7','a$$H#']){const a=api.parseDVWCode(c);assert.notEqual(a.kind,'contact');assert.equal(a.homeScore,null);assert.equal(a.rotation,null);}
});
test('CSV preserves all rows including duplicates and neutralizes spreadsheet formulas',()=>{
 const p=api.parseDVW(sample+'\r\n[3SCOUT]\r\n=1+1');const csv=api.dvwCSV(p,csvRows);assert.equal(csv.split('\r\n').length,11);assert.ok(csv.includes("'=1+1"));assert.ok(csv.includes('original_row'));assert.throws(()=>api.dvwCSV(p),/seguro/);
});
test('native projection exports existing metadata only without mutations or side mapping',()=>{
 const m={id:1,sets:[{number:2,rallies:[{actions:[{team:'ours',skill:'A',attackCode:'X5',evaluation:'#',dvEndZone:'1',dvEndSubzone:'A'},{team:'opponent',skill:'E',setterCall:'K1'}]}]}]};const before=JSON.stringify(m),r=api.matchDVProjection(m);assert.equal(JSON.stringify(m),before);assert.equal(r.records[0].attackCode,'X5');assert.equal(r.records[0].side,'ours');assert.equal(r.records[0].player,null);assert.equal(r.records[1].evaluation,null);assert.equal(r.records[1].setterCall,'K1');
});
test('main exchange chooser routes DVW separately, original file downloaded unchanged',()=>{
 const root=path.resolve(__dirname,'../..'),exchange=fs.readFileSync(path.join(root,'089-v152-smart-rally-reports-exchange.js'),'utf8'),audit=fs.readFileSync(path.join(root,'208-vc19320-compatibility-audit.js'),'utf8');assert.match(exchange,/accept="\.dvw,\.vcx/);assert.match(exchange,/new CustomEvent\('vc-dvw-preview',\{detail:f\}\)/);assert.match(audit,/original:f/);assert.match(audit,/downloadBlob\(external.original,/);assert.match(audit,/token!==readToken/);
});
test('decoding supports Windows-1252 fallback and preserves UTF-8 accents',()=>{
 assert.equal(api.decodeDVW(Uint8Array.from([0xe9]).buffer),'é');assert.equal(api.decodeDVW(new TextEncoder().encode('Català').buffer),'Català');
});
