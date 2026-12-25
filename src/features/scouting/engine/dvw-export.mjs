// DV4 §9.1.2 (p. 101) «Export scout»: native match → DVW 2.0 text file.
// The active team is written as home (H), the rival as visitor (V). Pure: no DOM, no storage.
// Positional columns follow the public OpenVolley description of DVW 2.0 and are read back
// by the app's own DVW importer (round trip tested).
const SKILLS='SREABDF';
const EVALS='#+!-/=';
const pad2=n=>String(n).padStart(2,'0');
const num=v=>{if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isInteger(n)&&n>=0&&n<=99?n:null;};
const clean=s=>String(s??'').replace(/[;\r\n]/g,' ').trim();
const clock=iso=>{const d=new Date(String(iso||''));return Number.isNaN(d.getTime())?'':`${pad2(d.getHours())}.${pad2(d.getMinutes())}.${pad2(d.getSeconds())}`;};
function splitName(full){const p=clean(full).split(/\s+/).filter(Boolean);return {name:p[0]||'',surname:p.slice(1).join(' ')};}
const labelNumber=l=>{const m=/^#?\s*(\d{1,2})\b/.exec(String(l||''));return m?Number(m[1]):null;};
/** Dorsal of an action: snapshot, roster by id, opponent label, or the code prefix. */
function actionNumber(a,byId){
 return num(a?.playerNumberSnapshot)??num(byId.get(String(a?.playerId))?.number)??labelNumber(a?.playerLabel)??num(/^R?(\d{1,2})/.exec(String(a?.code||''))?.[1]);
}
const zone=v=>{const m=/^Z?([1-9])([A-D])?$/i.exec(String(v||''));return m?{z:m[1],sub:(m[2]||'').toUpperCase()}:null;};
/** One DVW scout code for a contact (main code, columns 1–12). */
export function contactCode(a,n){
 const side=a.team==='opponent'?'a':'*';
 const unknown=n===null&&a?.dvUnknownPlayer===true;
 if(!SKILLS.includes(a?.skill)||!EVALS.includes(a?.evaluation)||(n===null&&!unknown))return null;
 const tempo=a.skill==='A'?a.attackTempo:a.skill==='E'?a.setTempo:(a.dvHitType||a.skillType||'');
 const t=/^[HMQTUON]$/.test(String(tempo||'').toUpperCase())?String(tempo).toUpperCase():'H';
 const combo=a.skill==='A'?String(a.attackCode||'').toUpperCase():a.skill==='E'?String(a.setterCall||'').toUpperCase():'';
 const c2=/^[A-Z0-9]{2}$/.test(combo)?combo:'~~';
 const setType=a.skill==='E'&&/^[FCBPS]$/.test(String(a.dvSetType||''))?a.dvSetType:'~';
 const s=zone(a.dvStartZone||a.startZone),e=zone((a.dvEndZone||a.endZone)+(a.dvEndSubzone||''));
 return `${side}${unknown?'$$':pad2(n)}${a.skill}${t}${a.evaluation}${c2}${setType}${s?.z||'~'}${e?.z||'~'}${e?.sub||'~'}`;
}
export function exportDVW(m,{teamName='Equipo',teamCode='',players=[],opponentPlayers=[],now=new Date()}={}){
 if(!m||!Array.isArray(m.sets)||!m.sets.length)throw Error('El partido no tiene sets.');
 const byId=new Map(players.map(p=>[String(p.id),{number:num(p.number??p.dorsal),name:[p.nombre||p.name||p.first,p.apellidos||p.surname].filter(Boolean).join(' '),role:p.posicion||p.role||''}]));
 const ownNumbers=new Map(),oppNumbers=new Map();
 for(const p of byId.values())if(p.number!==null)ownNumbers.set(p.number,p);
 for(const p of opponentPlayers){const n=num(p.number);if(n!==null)oppNumbers.set(n,{number:n,name:p.name||'',role:p.role||''});}
 const sets=m.sets.filter(s=>Array.isArray(s?.rallies)).sort((a,b)=>a.number-b.number);
 const lineNumbers=(lineup,team)=>Array.from({length:6},(_,i)=>{const v=lineup?.[team]?.['p'+(i+1)];return team==='ours'?num(byId.get(String(v))?.number)??num(v):labelNumber(v)??num(v);});
 // Every player seen in the scout gets a roster row, so the file can be read back.
 const seenOwn=new Set(),seenOpp=new Set();
 const rows=[],warnings=[];let skipped=0;
 for(const s of sets){
  for(const r of s.rallies){
   if(r?.winner!=='ours'&&r?.winner!=='opponent')continue;
   const home=lineNumbers(r.lineupBefore,'ours'),away=lineNumbers(r.lineupBefore,'opponent');
   home.forEach(n=>n!==null&&seenOwn.add(n));away.forEach(n=>n!==null&&seenOpp.add(n));
   const cols=(code,t)=>[code,'','','','','','',clock(t),s.number,num(r.rotationBefore)??'',num(r.opponentRotationBefore)??'',1,'','',...home.map(x=>x??''),...away.map(x=>x??'')].join(';');
   for(const a of Array.isArray(r.actions)?r.actions:[]){
    const n=actionNumber(a,byId),code=contactCode(a,n);
    if(!code){skipped++;continue;}
    if(n!==null)(a.team==='opponent'?seenOpp:seenOwn).add(n);
    rows.push(cols(code,r.startedAt));
   }
   const us=num(r.scoreAfter?.us),op=num(r.scoreAfter?.opponent);
   rows.push(cols(`${r.winner==='ours'?'*':'a'}p${pad2(us??0)}:${pad2(op??0)}`,r.endedAt));
  }
  if(s.finished)rows.push([`**${s.number}set`,'','','','','','','',s.number,'','','','','',...Array(12).fill('')].join(';'));
 }
 if(skipped)warnings.push(`${skipped} acciones sin dorsal, fundamento o valoración válidos no se han exportado.`);
 const won=sets.filter(s=>s.finished&&s.scoreUs>s.scoreOpponent).length,lost=sets.filter(s=>s.finished&&s.scoreOpponent>s.scoreUs).length;
 const partial=s=>{const out=[];let target=[8,16,21];for(const r of s.rallies){const a=r?.scoreAfter;if(!a)continue;while(target.length&&Math.max(a.us,a.opponent)>=target[0]){out.push(`${a.us}-${a.opponent}`);target.shift();}}while(out.length<3)out.push('');return out;};
 const duration=s=>{const r=s.rallies,a=Date.parse(r[0]?.startedAt),b=Date.parse(r.at(-1)?.endedAt);return Number.isFinite(a)&&Number.isFinite(b)&&b>a?Math.round((b-a)/60000):'';};
 const date=String(m.date||'').match(/^(\d{4})-(\d{2})-(\d{2})/);
 const player=(side,p,i)=>{const nm=splitName(p?.name||'');return [side,p.number,i+1,'','','','','',`${side?'V':'H'}${pad2(p.number)}`,clean(nm.surname)||clean(nm.name)||'Jugador',clean(nm.surname)?clean(nm.name):'','',/l[ií]bero/i.test(p?.role||'')?'L':'',''].join(';');};
 const ownList=[...seenOwn].sort((a,b)=>a-b).map(n=>({number:n,...(ownNumbers.get(n)||{name:`Jugador ${n}`})}));
 const oppList=[...seenOpp].sort((a,b)=>a-b).map(n=>({number:n,...(oppNumbers.get(n)||{name:`Jugador ${n}`})}));
 const lines=[
  '[3DATAVOLLEYSCOUT]','FILEFORMAT: 2.0','GENERATOR-NAM: Volley Coach','GENERATOR-DAY: '+now.toISOString().slice(0,10),
  '[3MATCH]',[date?`${date[3]}/${date[2]}/${date[1]}`:'',clock(sets[0]?.rallies?.[0]?.startedAt),'',clean(m.competition||m.scoutSheet?.competition),'','','','','Z','1'].join(';'),
  '[3TEAMS]',[clean(teamCode||'H'),clean(teamName),won,'','',''].join(';'),[clean('V'),clean(m.opponent||'Rival'),lost,'','',''].join(';'),
  '[3MORE]',['','','','',clean(m.venue||m.scoutSheet?.venue),''].join(';'),
  '[3SET]',...Array.from({length:5},(_,i)=>{const s=sets.find(x=>x.number===i+1);return s&&s.finished?['True',...partial(s),`${s.scoreUs}-${s.scoreOpponent}`,duration(s)].join(';'):'False;;;;;';}),
  '[3PLAYERS-H]',...ownList.map((p,i)=>player(0,p,i)),
  '[3PLAYERS-V]',...oppList.map((p,i)=>player(1,p,i)),
  '[3ATTACKCOMBINATION]','[3SETTERCALL]','[3WINNINGSYMBOLS]','[3RESERVE]','[3VIDEO]','[3SCOUT]',...rows
 ];
 return {text:lines.join('\r\n')+'\r\n',warnings,contacts:rows.length};
}
export function dvwFileName(m){
 const s=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40);
 return `&${String(m?.date||'').slice(0,10)}_${s(m?.opponent)||'Rival'}.dvw`;
}
