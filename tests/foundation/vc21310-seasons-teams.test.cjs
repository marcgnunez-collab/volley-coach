// V21.31.0 · DV4 pp. 8–14: seasons (create, rename, delete, activate) and the team database.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..','..');
test('seasons: label, match season, create/rename/delete rules',async()=>{
 const s=await import('../../src/features/scouting/engine/seasons.mjs');
 assert.equal(s.currentSeasonLabel(new Date(2026,11,23)),'2026/27');
 assert.equal(s.currentSeasonLabel(new Date(2027,2,1)),'2026/27');
 assert.equal(s.seasonOfMatch({scoutSheet:{season:'Copa 26'}}),'Copa 26');
 assert.equal(s.seasonOfMatch({date:'2025-10-04'}),'2025/26');
 let st=s.normalizeSeasons(null,'2026/27');assert.deepEqual(st.list,['2026/27']);
 assert.match(s.createSeason(st,'<x>').error,/letras/);
 st=s.createSeason(st,'2027/28',{activate:true}).state;assert.equal(st.active,'2027/28');
 assert.match(s.createSeason(st,'2027/28').error,/existe/);
 assert.match(s.deleteSeason(st,'2027/28',0).error,/Activa otra/);
 assert.match(s.deleteSeason(st,'2026/27',3).error,/scoutings/);
 assert.match(s.renameSeason(st,'2026/27','X',2).error,/scoutings/);
 st=s.renameSeason(st,'2027/28','27-28',0).state;assert.equal(st.active,'27-28');
 const rows=s.seasonRows(st,[{date:'2025-10-04'},{scoutSheet:{season:'27-28'}}]);
 assert.deepEqual(rows.map(r=>[r.name,r.matches,r.active]),[['27-28',1,true],['2026/27',0,false],['2025/26',1,false]]);
 const mem=new Map(),store=s.createSeasonStore(()=>({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)}));
 assert.equal(store.save('team 1',st),true);assert.equal(store.read('team 1').active,'27-28');assert.equal(store.save('',st),false);
});
test('team database: codes, duplicates, clone, export and import',async()=>{
 const t=await import('../../src/features/scouting/engine/team-database.mjs');
 assert.equal(t.teamCode('Club Voleibol Madrid'),'CVM');assert.equal(t.teamCode('Ávila'),'AVI');assert.equal(t.teamCode('Ro'),'ROX');
 assert.equal(t.playerCode({name:'Marta Ros Gil'}),'ROS-MAR');assert.equal(t.playerCode({first:'Íñigo',surname:'Pérez'}),'PER-INI');
 assert.deepEqual([...t.duplicateCodes([{name:'Ana Lopez'},{name:'Anabel Lopera'},{name:'Eva Sanz'}])],['LOP-ANA']);
 let list=t.addRival([], 'Rival A').list;
 assert.match(t.addRival(list,'rival a').error,/Ya hay/);
 list[0].players=[{name:'Ana Ruiz',number:'7',role:'Líbero'}];
 list=t.cloneRival(list,'Rival A','Rival B').list;assert.equal(list[1].players[0].name,'Ana Ruiz');assert.notEqual(list[1].players,list[0].players);
 const text=t.exportTeams(list);const parsed=JSON.parse(text);assert.equal(parsed.schema,t.TEAMS_SCHEMA);assert.equal(parsed.teams[0].players[0].code,'RUI-ANA');
 const r=t.importTeams([{name:'Rival A',players:[]}],text,name=>name==='Rival A');
 assert.deepEqual([r.added,r.replaced,r.skipped],[1,1,0]);assert.equal(r.list[0].players.length,1);
 assert.match(t.importTeams(list,'{"schema":"x"}').error,/no es un equipo/);
 assert.equal(t.removeRival(list,'RIVAL A').list.length,1);
});
test('wired in My Season, the tools menu and the scouting bridge',()=>{
 const sm=fs.readFileSync(path.join(root,'src/features/scouting/workspace/season-matches.mjs'),'utf8');
 assert.match(sm,/Organizar temporadas/);assert.match(sm,/seasonOfMatch\(m\)===st\.active/);assert.match(sm,/openTeamDatabase\(win\)/);
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/pro-console.mjs'),'utf8'),/'Base de equipos'/);
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/match-sheets.mjs'),'utf8'),/VC_SEASONS_21310\?\.active/);
 assert.match(fs.readFileSync(path.join(root,'legacy-src/scouting/01-model-and-recovery.js.part'),'utf8'),/saveRivalTeams:l=>/);
});
