// V21.34.0 · DV4 pp. 101–108: export scout (DVW), filters, import, delete and web window.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..','..');
const audit=require('../../208-vc19320-compatibility-audit.js');
function match(){
 const lineup={ours:Object.fromEntries([1,2,3,4,5,6].map(n=>['p'+n,'p'+n])),opponent:Object.fromEntries([1,2,3,4,5,6].map(n=>['p'+n,'#'+(n+10)+' · R'+n]))};
 const set=(no,us,op)=>{const rallies=[];let a=0,b=0,serving='ours';const t=Date.parse('2026-12-20T18:00:00Z')+no*3600e3;
  while(a<us||b<op){const win=a<us&&(b>=op||(a+b)%2===0);
   const actions=serving==='ours'?[{team:'ours',playerId:'p1',skill:'S',evaluation:'+',startZone:'Z1',endZone:'Z5'},{team:'opponent',playerLabel:'#12 · R2',skill:'R',evaluation:'-'},{team:'opponent',playerLabel:'#13 · R3',skill:'A',evaluation:win?'=':'#',attackTempo:'H',attackCode:'X5',startZone:'Z4',endZone:'Z6',dvEndSubzone:'B'}]
    :[{team:'opponent',playerLabel:'#11 · R1',skill:'S',evaluation:'-'},{team:'ours',playerId:'p2',skill:'R',evaluation:'#'},{team:'ours',playerId:'p3',skill:'E',evaluation:'#',setTempo:'Q',setterCall:'K1'},{team:'ours',playerId:'p4',skill:'A',evaluation:win?'#':'=',attackTempo:'Q'}];
   if(win)a++;else b++;rallies.push({winner:win?'ours':'opponent',scoreAfter:{us:a,opponent:b},rotationBefore:1,opponentRotationBefore:1,lineupBefore:lineup,actions,startedAt:new Date(t+(a+b)*60e3).toISOString(),endedAt:new Date(t+(a+b)*60e3+20e3).toISOString()});serving=win?'ours':'opponent';}
  return {number:no,finished:true,scoreUs:us,scoreOpponent:op,rallies};};
 return {opponent:'CV Sur',date:'2026-12-20',competition:'Liga',sets:[set(1,25,20),set(2,25,23),set(3,25,10)]};
}
const players=[1,2,3,4,5,6].map(n=>({id:'p'+n,number:n,nombre:'N'+n,apellidos:'S'+n,posicion:n===6?'Líbero':'Receptor'}));
test('DVW export is read back by the app importer with the same sets, rallies and contacts',async()=>{
 const {exportDVW,contactCode,dvwFileName}=await import('../../src/features/scouting/engine/dvw-export.mjs');
 const m=match(),out=exportDVW(m,{teamName:'Volley Coach',players});
 assert.deepEqual(out.warnings,[]);assert.match(out.text,/^\[3DATAVOLLEYSCOUT\]\r\n/);
 const r=audit.nativeDVW(audit.parseDVW(out.text),'home');
 assert.deepEqual(r.sets,['25-20','25-23','25-10']);assert.equal(r.rallies,128);
 const contacts=m.sets.reduce((n,s)=>n+s.rallies.reduce((x,y)=>x+y.actions.length,0),0);assert.equal(r.contacts,contacts);
 assert.equal(r.match.opponent,'CV Sur');assert.equal(r.match.date,'2026-12-20');
 const att=r.match.sets[0].rallies[0].actions[2];assert.equal(att.skill,'A');assert.equal(att.dvEndZone,'6');assert.equal(att.dvEndSubzone,'B');
 assert.equal(contactCode({team:'ours',skill:'E',evaluation:'#',setTempo:'Q',setterCall:'K1',dvSetType:'F'},3),'*03EQ#K1F~~~');
 assert.equal(contactCode({team:'opponent',skill:'X',evaluation:'#'},3),null);
 assert.equal(dvwFileName({date:'2026-12-20',opponent:'CV Sur'}),'&2026-12-20_CV_Sur.dvw');
});
test('web window accepts only https addresses',async()=>{
 const {safeWebUrl}=await import('../../src/features/scouting/workspace/general-options-panel.mjs');
 assert.equal(safeWebUrl('https://example.org/x'),'https://example.org/x');
 for(const bad of ['http://example.org','javascript:alert(1)','https://u:p@example.org',''])assert.equal(safeWebUrl(bad),null);
});
test('My Season has export, delete, import and the two filters',()=>{
 const sm=fs.readFileSync(path.join(root,'src/features/scouting/workspace/season-matches.mjs'),'utf8');
 for(const t of ['exportDVW(','scoutDeleteSaved','v152OpenExchange','vc21340-filter-competition','vc21340-filter-team'])assert.ok(sm.includes(t),t);
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/pro-console.mjs'),'utf8'),/Internet · Ventana web/);
});
