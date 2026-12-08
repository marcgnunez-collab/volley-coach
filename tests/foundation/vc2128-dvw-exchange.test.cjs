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

// Synthetic fixed-column DVW 2.0 fixture; no commercial DV4 round trip claimed.
function fullRow(code,set=1,time='0',video='1',home=[1,2,3,4,5,6],away=[7,8,9,10,11,12]){
 return [code,'1','2','','1234','-1-1','4567','12.00.00',set,'3','5',video,time,'',...home,...away,''].join(';');
}
const detailedSample=['[3DATAVOLLEYSCOUT]','FILEFORMAT: 2.0','[3MATCH]','01/12/2026','[3TEAMS]','1;Local','2;Visitante','[3PLAYERS-H]','1;7;H;1;*;3;;;ID7;Pérez;Àlex;Alex;S','[3PLAYERS-V]','2;12;V;4;5;;;;ID12;García;Joan;;M','[3ATTACKCOMBINATION]','X5;4;T;;Ataque por cuatro','[3SETTERCALL]','K1;custom','[3VIDEO]','Camera0=C:/match.mp4','[3SCOUT]',fullRow('*07EQ+K1F3~~',1,'0'),fullRow('a12AH#X5~41B',1,'12.5'),fullRow('ap00:01',1,'13'),fullRow('*07SM+~~~15~',1,'14'),fullRow('*p01:01',1,'15'),fullRow('a12AH#X5~41B',1,'16'),fullRow('ap01:03',1,'17'),fullRow('**1set',1,''),fullRow('*07SM+~~~15~',2,'',''),fullRow('unknown',2,'',''),'*07R#'].join('\r\n');
test('professional DVW reads explicit positions, names, catalog codes, zones and video zero',()=>{
 const p=api.parseDVW(detailedSample),d=api.dvwDetails(p),r=d.records;assert.equal(d.format,'vc-dvw-exchange/2');assert.equal(d.importable,false);
 assert.equal(d.players[0].number,7);assert.equal(d.players[0].name,'Àlex');assert.deepEqual(d.players[0].startingPositions,[1,null,3,null,null]);assert.equal(d.catalogs.attacks[0].description,'Ataque por cuatro');assert.equal(d.catalogs.calls[0].code,'K1');assert.deepEqual(d.videos[0],{camera:0,reference:'C:/match.mp4',raw:'Camera0=C:/match.mp4'});
 assert.equal(r[0].setterCall,'K1');assert.equal(r[0].setType,'F');assert.equal(r[0].videoTime,0);assert.equal(r[0].videoFileNumber,1);assert.equal(r[0].coordinates.middle,null);assert.deepEqual(r[0].homeLineup,[1,2,3,4,5,6]);assert.deepEqual(r[0].awayLineup,[7,8,9,10,11,12]);assert.equal(r[0].homeSetterPosition,3);assert.equal(r[1].attackCode,'X5');assert.equal(r[1].startZone,'4');assert.equal(r[1].endZone,'1');assert.equal(r[1].endSubzone,'B');
 assert.equal(r.at(-1).set,null);assert.equal(r.at(-1).videoTime,null);assert.equal(r.at(-1).homeLineup,null);assert.equal(r.at(-1).attackCode,null);assert.equal(d.coverage.withLineups,5);assert.equal(d.coverage.withVideo,4);assert.equal(d.coverage.unassignedRows,1);
});
test('explicit point segments never cross set boundaries or assign missing scores',()=>{
 const d=api.dvwDetails(api.parseDVW(detailedSample));assert.equal(d.segments.length,4);assert.deepEqual(d.segments.map(x=>x.scoreConsistent),[null,true,false,null]);assert.deepEqual(d.segments.map(x=>x.winner),['away','home','away',null]);assert.equal(d.sets[1].lastExplicitScore,null);assert.equal(d.sets[1].unclosed,1);assert.equal(d.coverage.scoreWarnings,1);assert.equal(d.segments[0].contacts,2);assert.equal(d.segments[3].contacts,1);
});
test('missing set resets continuity, does not bridge an unknown row to the next point',()=>{
 const d=api.dvwDetails(api.parseDVW(sample+'\n[3SCOUT]\n'+[fullRow('*07SM+~~~15~',1), '*07R#',fullRow('ap00:01',1)].join('\n')));assert.equal(d.segments.length,2);assert.equal(d.segments[0].winner,null);assert.equal(d.segments[1].contacts,0);assert.equal(d.segments[1].scoreConsistent,null);
});
test('invalid positional fields remain absent and duplicate lineups do not count as complete',()=>{
 const d=api.dvwDetails(api.parseDVW(sample+'\n[3SCOUT]\n'+fullRow('*07SM+~~~15~','8','-1','0',[1,1,3,4,5,6])));const r=d.records.at(-1);assert.equal(r.set,null);assert.equal(r.videoTime,null);assert.equal(r.videoFileNumber,null);assert.equal(d.coverage.withLineups,0);assert.equal(d.coverage.withVideo,0);
});
test('professional export preserves source rows, protects CSV formulas and does not mutate parse result',()=>{
 const p=api.parseDVW(detailedSample+'\n=1+1');const before=JSON.stringify(p),d=api.dvwDetails(p),csv=api.dvwDetailedCSV(d,csvRows);assert.equal(JSON.stringify(p),before);assert.equal(d.records.length,p.records.length);assert.equal(d.records.at(-1).raw,'=1+1');assert.ok(csv.includes("'=1+1"));assert.ok(csv.includes('away_p6'));assert.ok(csv.includes('video_time'));assert.throws(()=>api.dvwDetailedCSV(d),/seguro/);
});
test('native v2 projection exports explicit scores, lineups, original DV and source times without aliases',()=>{
 const m={id:1,sets:[{number:1,rallies:[{winner:'ours',scoreAfter:{us:1,opponent:0},lineupBefore:{ours:[1,2,3,4,5,6]},actions:[{skill:'A',dvInputCode:'12X5#',dvHitType:'T',videoTime:0,videoSourceKey:'file:1'}]}]}]};const before=JSON.stringify(m),d=api.matchDVProjection(m);assert.equal(d.format,'vc-dv-metadata/2');assert.equal(d.records[0].dvInputCode,'12X5#');assert.equal(d.records[0].videoTime,0);assert.equal(d.records[0].videoSourceKey,'file:1');assert.equal(d.rallies[0].scoreBefore,null);assert.equal(d.rallies[0].scoreAfter.us,1);d.rallies[0].lineupBefore.ours[0]=99;assert.equal(JSON.stringify(m),before);
});
