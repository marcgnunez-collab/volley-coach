'use strict';
// V21.47.0 · DV4 «$$» (unknown player) contacts, checked against real .dvw matches read by
// the MIT-licensed openvolley/py-datavolley libraries. The fixture below is synthetic.
const test=require('node:test'),assert=require('node:assert/strict');
const audit=require('../../208-vc19320-compatibility-audit.js'),safety=require('../../129-vc1633-exchange-safety.js');
const row=(code,set,h=[1,2,3,4,5,6],a=[1,2,3,4,5,6])=>[code,'','','','','','','12.00.00',set,1,1,1,'','',...h,...a].join(';');
function fixture(){
 const lines=['[3DATAVOLLEYSCOUT]','FILEFORMAT: 2.0','[3MATCH]','21/04/2018;12.00.00;2018;Test;','[3TEAMS]','H;Home team;3','V;Away team;0','[3SET]','True;8-0;16-0;21-0;25-0;20','True;8-0;16-0;21-0;25-0;20','True;8-0;16-0;21-0;25-0;20'];
 for(const side of ['H','V']){lines.push('[3PLAYERS-'+side+']');for(let i=1;i<=6;i++)lines.push([side==='H'?0:1,i,i,i,i,'','','','p'+i,'S',side+i,'','S'].join(';'));}
 lines.push('[3SCOUT]');
 for(let s=1;s<=3;s++){
  for(let i=1;i<=25;i++){
   lines.push(row('*01SH+',s),row('a02RH#',s),row('a03AH-',s),row(i%2?'*$$BH#':'*$$BH+',s));
   if(i%2===0)lines.push(row('*04DH#',s),row('*05AH#',s),row('a$$BH=',s));
   lines.push(row('*p'+String(i).padStart(2,'0')+':00',s));
  }
  lines.push(row('**'+s+'set',s));
 }
 return lines.join('\n');
}
const load=async()=>({exp:await import('../../src/features/scouting/engine/dvw-export.mjs'),eng:await import('../../src/features/analytics/dv/analysis-engine.mjs')});
const counts=m=>{const c={};for(const s of m.sets)for(const r of s.rallies)for(const a of r.actions){const k=`${a.team}:${a.skill}:${a.evaluation}`;c[k]=(c[k]||0)+1;}return c;};

test('«$$» contacts are parsed as contacts with no dorsal, not dropped',()=>{
 const r=audit.parseDVWCode('*$$BH#');
 assert.equal(r.kind,'contact');assert.equal(r.player,null);assert.equal(r.unknownPlayer,true);assert.equal(r.skill,'B');assert.equal(r.skillType,'H');assert.equal(r.evaluation,'#');
 assert.equal(audit.parseDVWCode('a$$BH=').side,'away');
 assert.equal(audit.parseDVWCode('*$$').kind,'unknown');
});
test('import keeps every «$$» block in team totals with no invented player',()=>{
 const res=audit.nativeDVW(audit.parseDVW(fixture()),'home'),m=res.match,c=counts(m);
 assert.equal(c['ours:B:#'],39);assert.equal(c['ours:B:+'],36);assert.equal(c['opponent:B:='],36);
 const b=m.sets[0].rallies[0].actions[3];
 assert.equal(b.playerId,null);assert.equal(b.playerNumberSnapshot,null);assert.equal(b.dvUnknownPlayer,true);assert.equal(b.playerNameSnapshot,'Jugador desconocido');assert.equal(b.code,'$$B#');
 assert.ok(safety.validMatch(m));
});
test('analysis counts «$$» under «Sin dorsal», never as player 0',async()=>{
 const {eng}=await load(),m=audit.nativeDVW(audit.parseDVW(fixture()),'home').match;
 const t=eng.buildTable(eng.collectContacts([m]),{...eng.defaultParams('player'),team:'ours',players:'each'});
 const blocks=t.rows.filter(r=>r.skill==='B');
 assert.deepEqual(blocks.map(r=>[r.playerLabel,r.tot]),[['Sin dorsal',75]]);
});
test('export writes «$$» back and a missing dorsal snapshot falls back instead of becoming 0',async()=>{
 const {exp}=await load(),m=audit.nativeDVW(audit.parseDVW(fixture()),'home').match;
 const out=exp.exportDVW(m,{}),text=out.text??out.content??out;
 assert.equal((text.match(/^\*\$\$BH#/gm)||[]).length,39);assert.equal((text.match(/^a\$\$BH=/gm)||[]).length,36);assert.ok(!/^[*a]00B/m.test(text));
 const back=audit.nativeDVW(audit.parseDVW(text),'home').match;assert.deepEqual(counts(back),counts(m));
 assert.equal(exp.contactCode({team:'opponent',skill:'A',evaluation:'#',playerNumberSnapshot:null,code:'R7A#'},null),null);
 const s=m.sets[0].rallies[1].actions.find(a=>a.skill==='A'&&a.team==='ours');s.playerNumberSnapshot=null;s.playerId=null;s.code='5A#';
 assert.match(exp.exportDVW(m,{}).text??'',/^\*05AH#/m);
});
