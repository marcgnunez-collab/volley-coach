// V21.41.0 · DV4 §9.5.3–9.5.5 (pp. 116–124): general statistics, Zone Chart and
// Directions Chart computed from the analysis contacts. Pure, no DOM, no storage.
import {filterContacts,summarize,defaultParams,GRADES} from './analysis-engine.mjs';

const num=v=>{const n=Number(v);return Number.isInteger(n)?n:null;};
const playerKey=c=>c.number===null?'?':String(c.number);
// ── General statistics (p. 116–117).
const SECTIONS=[['S','Saque'],['R','Recepción'],['A','Ataque'],['B','Bloqueo'],['D','Defensa'],['E','Colocación']];
function block(list,profile){const s=summarize(list,profile);return {tot:s.tot,err:s.counts['='],blocked:s.counts['/'],pts:s.counts['#'],pos:s.counts['#']+s.counts['+'],
 ptsPct:s.rated?100*s.counts['#']/s.rated:null,posPct:s.rated?100*(s.counts['#']+s.counts['+'])/s.rated:null,ind:s.ind,eff:s.eff};}
function pointsOf(list){
 // Points won by the player: serve ace, attack kill, block point; errors give a point away.
 const won=list.filter(c=>c.evaluation==='#'&&['S','A','B'].includes(c.skill)).length;
 const lost=list.filter(c=>c.evaluation==='='||(c.skill==='A'&&c.evaluation==='/')).length;
 const bp=list.filter(c=>c.evaluation==='#'&&['S','A','B'].includes(c.skill)&&c.phase==='BP').length;
 return {tot:won,bp,wl:won-lost};
}
export function generalRow(list,profile){
 const out={points:pointsOf(list)};
 for(const [k] of SECTIONS)out[k]=block(list.filter(c=>c.skill===k),profile);
 return out;
}
export const GENERAL_SECTIONS=SECTIONS;
/** Single match: one row per player plus team. Several matches: one team row per match plus Avg/SD/Min/Max/Total. */
export function generalStatistics(contacts,params,profile){
 const p={...defaultParams('player'),...params,skills:'all',players:'team'};
 const list=filterContacts(contacts,p);
 const byMatch=new Map();for(const c of list){const k=String(c.matchId);if(!byMatch.has(k))byMatch.set(k,[]);byMatch.get(k).push(c);}
 if(byMatch.size<=1){
  const names=new Map();for(const c of list)if(c.number!==null&&!names.has(c.number))names.set(c.number,c.name);
  const players=[...new Set(list.map(playerKey))].sort((a,b)=>(Number(a)||99)-(Number(b)||99));
  return {historical:false,rows:[{label:'Equipo',key:'team',contacts:list,...generalRow(list,profile)},...players.map(k=>{const l=list.filter(c=>playerKey(c)===k);return {label:k==='?'?'Sin dorsal':k+' '+(names.get(Number(k))||''),key:k,contacts:l,...generalRow(l,profile)};})]};
 }
 const rows=[...byMatch].map(([id,l])=>{const m=l[0].match,won=(m.sets||[]).filter(s=>p.team==='ours'?s.scoreUs>s.scoreOpponent:s.scoreOpponent>s.scoreUs).length,lost=(m.sets||[]).filter(s=>s.finished!==false&&(p.team==='ours'?s.scoreOpponent>s.scoreUs:s.scoreUs>s.scoreOpponent)).length;
  return {label:`${String(m.date||'').slice(0,10)} ${m.opponent||'Rival'} ${won}-${lost}`,key:id,contacts:l,...generalRow(l,profile)};});
 return {historical:true,rows,summary:aggregate(rows),total:{label:'Total',key:'total',contacts:list,...generalRow(list,profile)}};
}
const FIELDS=['tot','err','blocked','pts','pos','ptsPct','posPct','ind','eff'];
/** Average, standard deviation, min and max of each numeric cell over the historical rows. */
export function aggregate(rows){
 const pick=(r,path)=>path.split('.').reduce((o,k)=>o?.[k],r);
 const paths=['points.tot','points.bp','points.wl',...SECTIONS.flatMap(([k])=>FIELDS.map(f=>k+'.'+f))];
 const out={avg:{},sd:{},min:{},max:{}};
 for(const path of paths){const v=rows.map(r=>pick(r,path)).filter(x=>typeof x==='number'&&Number.isFinite(x));
  if(!v.length)continue;const avg=v.reduce((a,b)=>a+b,0)/v.length;
  out.avg[path]=avg;out.sd[path]=Math.sqrt(v.reduce((a,b)=>a+(b-avg)**2,0)/v.length);out.min[path]=Math.min(...v);out.max[path]=Math.max(...v);}
 return out;
}
// ── Zone Chart (pp. 117–120).
export const ZONE_ITEMS=Object.freeze([
 ['total','Total de acciones'],['totalPct','Total de acciones %'],['bpWon','Break points ganados'],['bpLost','Break points perdidos'],
 ['won','Puntos ganados (#)'],['lost','Errores (=)'],['eff','Eficiencia'],['posPct','Positivas % (#+)'],['ind','Índice']
]);
export const DEFAULT_ZONE_ITEMS=Object.freeze(['total','totalPct','bpWon','bpLost']);
const positionOf=(c,team)=>{const l=c.rally.lineupBefore?.[team]||{};const id=c.action.playerId,label=String(c.action.playerLabel||'');
 for(const [k,v] of Object.entries(l)){if(id!=null&&String(v)===String(id))return Number(k.slice(1));if(c.number!==null&&new RegExp('^#?\\s*'+c.number+'\\b').test(String(v))&&!id)return Number(k.slice(1));if(label&&String(v)===label)return Number(k.slice(1));}
 return null;};
/** Zone of a contact: start zone (classic) or the attacker's court position (target attacker, setter box «S»). */
/** DV4 p. 23 «Attack distribution»: the zone of an attack is where it starts (default) or, with the option on,
 * the court position of the attacker, whatever start zone the combination has. */
export function attackZone(c,byPosition){if(byPosition&&c.skill==='A'){const pos=positionOf(c,c.team);if(pos)return String(pos);}return c.start||'';}
export function zoneOf(c,mode){
 if(mode==='target'&&c.skill==='A'){const pos=positionOf(c,c.team);if(pos){if(pos===c.rotation)return 'S';return String(pos);}}
 return c.start||'';
}
export function zoneValue(list,item,all,profile){
 const s=summarize(list,profile);
 switch(item){
  case 'total':return list.length;case 'totalPct':return all?100*list.length/all:null;
  case 'bpWon':return list.filter(c=>c.phase==='BP'&&c.won).length;case 'bpLost':return list.filter(c=>c.phase==='BP'&&!c.won).length;
  case 'won':return s.counts['#'];case 'lost':return s.counts['='];case 'eff':return s.eff;case 'posPct':return s.rated?100*(s.counts['#']+s.counts['+'])/s.rated:null;case 'ind':return s.ind;
  default:return null;
 }
}
export function zoneChart(contacts,params,{items=DEFAULT_ZONE_ITEMS,mode='classic',profile=null}={}){
 const p={...defaultParams('player'),...params};
 const list=filterContacts(contacts,p).filter(c=>p.skills!=='list'||!p.skillList.length||p.skillList.includes(c.sub)||p.skillList.includes(c.skill));
 const zones=new Map();for(const c of list){const z=zoneOf(c,mode);if(!zones.has(z))zones.set(z,[]);zones.get(z).push(c);}
 const cell=(z,l)=>{const players=new Map();for(const c of l){const k=c.number===null?'?':c.number;players.set(k,(players.get(k)||0)+1);}
  return {zone:z,contacts:l,values:items.map(it=>zoneValue(l,it,list.length,profile)),players:[...players].sort((a,b)=>b[1]-a[1]).map(([n,k])=>({number:n,name:l.find(c=>c.number===n)?.name||'',count:k}))};};
 const known=[...zones].filter(([z])=>z!=='').map(([z,l])=>cell(z,l));
 const ranked=known.filter(z=>z.zone!=='S'&&typeof z.values[0]==='number');
 const lo=ranked.length>1?ranked.reduce((a,b)=>b.values[0]<a.values[0]?b:a):null,hi=ranked.length>1?ranked.reduce((a,b)=>b.values[0]>a.values[0]?b:a):null;
 return {items,mode,total:list.length,unknown:zones.has('')?cell('',zones.get('')):null,zones:Object.fromEntries(known.map(z=>[z.zone,{...z,low:z===lo&&lo!==hi,high:z===hi&&lo!==hi}]))};
}
// ── Directions Chart (pp. 120–124).
export const HIT_KINDS=Object.freeze([['H','Fuerte'],['P','Apoyada'],['T','Toque']]);
/** Hard / soft / tip from the attack extension (DV «H», «P», «T»), default hard. */
export function hitKind(c){const a=c.action;const k=String(a.dvAttackKind||a.attackKind||a.hitKind||'').toUpperCase();if(/^[HPT]$/.test(k))return k;const code=String(a.dvInputCode||'');const m=/^[*a]\d{2}A.{7}.?([HPT])/.exec(code);return m?m[1]:'H';}
const coneOf=c=>{const v=String(c.action.dvEndCone||c.action.endCone||'');const m=/([1-8])/.exec(v);return m?m[1]:'';};
export function directionChart(contacts,params,{singleCourt=true,combos=[],calls=[],kind='all',ignoreNoEnd=true,profile=null}={}){
 const p={...defaultParams('player'),...params};
 let list=filterContacts(contacts,p).filter(c=>['S','A'].includes(c.skill)).filter(c=>p.skills!=='list'||!p.skillList.length||p.skillList.includes(c.sub)||p.skillList.includes(c.skill));
 if(combos.length)list=list.filter(c=>combos.includes(c.combo)||combos.includes('Z'+c.start));
 if(calls.length)list=list.filter(c=>{const set=c.rallyContacts.slice(0,c.index).reverse().find(x=>x.team===c.team&&x.skill==='E'&&x.possession===c.possession);return set&&calls.includes(set.combo);});
 if(kind!=='all')list=list.filter(c=>hitKind(c)===kind);
 const groupKey=c=>p.rotations!=='ignore'?'P'+(c.rotation??'?'):!singleCourt?(c.combo||'Z'+(c.start||'?')):'all';
 const groups=new Map();for(const c of list){const k=groupKey(c);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c);}
 const order=k=>k==='all'?0:/^P\d$/.test(k)?[0,1,6,5,4,3,2].indexOf(Number(k.slice(1))):k;
 const courts=[...groups].sort((a,b)=>{if(p.byCount&&!singleCourt&&p.rotations==='ignore')return b[1].length-a[1].length||String(a[0]).localeCompare(String(b[0]));const x=order(a[0]),y=order(b[0]);return typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y));}).map(([key,l])=>{
  const s=summarize(l,profile),rated=s.rated||0;
  const lines=l.filter(c=>c.start&&(c.end||coneOf(c)||!ignoreNoEnd)).map(c=>({start:c.start,end:c.end,cone:coneOf(c),evaluation:c.evaluation,kind:hitKind(c),contact:c}));
  const kinds=Object.fromEntries(HIT_KINDS.map(([k])=>[k,l.filter(c=>hitKind(c)===k).length]));
  const starts=new Map();for(const c of l){if(!c.start)continue;starts.set(c.start,(starts.get(c.start)||0)+1);}
  const cones=new Map();for(const x of lines)if(x.cone){const k=x.start+'>'+x.cone;cones.set(k,(cones.get(k)||0)+1);}
  return {key,contacts:l,lines,header:{eff:s.eff,ind:s.ind,n:l.length,pts:s.counts['#'],ptsPct:rated?100*s.counts['#']/rated:null,blocked:s.counts['/'],err:s.counts['=']},kinds,starts:Object.fromEntries(starts),cones:Object.fromEntries(cones)};
 });
 return {courts,total:list.length};
}
/** Rotation + / − for the rotation of a «list» analysis (PgUp / PgDn). DV order 1,6,5,4,3,2. */
export function stepRotation(params,delta){
 const cycle=[1,6,5,4,3,2];const cur=params.rotations==='list'&&params.rotationList.length===1?Number(params.rotationList[0]):null;
 if(cur===null)return null;const i=cycle.indexOf(cur);return {...params,rotationList:[cycle[(i+delta+6)%6]]};
}
export {GRADES};
// ── Point Analysis (DV4 pp. 124–125): break points of both teams by the skill that won them.
const otherTeam=t=>t==='ours'?'opponent':'ours';
/** How a closed rally was won: ace, attack, block, opponent attack error or other opponent error. */
export function pointCause(rallyContacts,winner){
 const last=rallyContacts[rallyContacts.length-1];if(!last)return 'other';
 const prev0=rallyContacts[rallyContacts.length-2];
 if(last.team!==winner&&last.skill==='R'&&prev0?.team===winner&&prev0.skill==='S')return 'ace';
 if(last.team!==winner&&last.skill==='D'&&prev0?.team===winner&&prev0.skill==='A')return 'attack';
 if(last.team===winner&&last.evaluation==='#'){if(last.skill==='S')return 'ace';if(last.skill==='A')return 'attack';if(last.skill==='B')return 'block';}
 if(last.team!==winner&&(last.evaluation==='='||last.evaluation==='/')){if(last.skill==='A')return last.evaluation==='/'?'block':'errAttack';return 'errOther';}
 // A kill followed by a dig error is still the attack's point.
 const prev=rallyContacts[rallyContacts.length-2];
 if(last.team!==winner&&last.skill==='D'&&prev?.team===winner&&prev.skill==='A')return 'attack';
 if(last.team!==winner&&last.skill==='R'&&prev?.team===winner&&prev.skill==='S')return 'ace';
 return 'other';
}
export function pointAnalysis(contacts,params){
 const p={...defaultParams('points'),...params};
 // Rally-level filters reuse the contact filters through the first contact of each rally.
 const kept=new Set(filterContacts(contacts.map(c=>({...c,team:p.team})),{...p,players:'team',skills:'all',codeFilters:[],firstTransition:false,ballType:'ignore',attackRow:'ignore',position:'ignore'}).map(c=>c.rally));
 const rallies=[...new Map(contacts.filter(c=>kept.has(c.rally)).map(c=>[c.rally,c])).values()];
 const rotOf=(c,t)=>t==='ours'?num(c.rally.rotationBefore):num(c.rally.opponentRotationBefore);
 const keyOf=c=>p.rotations==='ignore'?'all':String(rotOf(c,p.team)??'?');
 const groups=new Map();
 for(const c of rallies){const k=keyOf(c);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c);}
 const line=(list,t)=>{
  const served=list.filter(c=>c.rally.servingBefore===t),received=list.filter(c=>c.rally.servingBefore===otherTeam(t));
  const bp=served.filter(c=>c.rally.winner===t),so=received.filter(c=>c.rally.winner===t);
  const by=k=>bp.filter(c=>pointCause(c.rallyContacts,t)===k);
  const causes={ace:by('ace'),attack:by('attack'),block:by('block'),errAttack:by('errAttack'),errAll:bp.filter(c=>['errAttack','errOther'].includes(pointCause(c.rallyContacts,t)))};
  return {team:t,bp:bp.length,causes:Object.fromEntries(Object.entries(causes).map(([k,l])=>[k,{n:l.length,pct:bp.length?100*l.length/bp.length:null,rallies:l}])),
   serves:served.length,bpPct:served.length?100*bp.length/served.length:null,receptions:received.length,soPct:received.length?100*so.length/received.length:null,bpRallies:bp,soRallies:so};
 };
 const order=k=>k==='all'?0:[0,1,6,5,4,3,2].indexOf(Number(k));
 return {rows:[...groups].sort((a,b)=>order(a[0])-order(b[0])).map(([k,l])=>({key:k,lines:[line(l,p.team),line(l,otherTeam(p.team))]}))};
}
// ── Combination Analysis (DV4 pp. 125–126): attack combinations as columns.
export function combinationAnalysis(contacts,params,profile=null){
 const p={...defaultParams('combination'),...params};
 if(p.players!=='team'&&(p.rotations!=='ignore'||p.sets==='detail'))return {error:'Con «Detalle de todos los jugadores» no se puede pedir el detalle de rotaciones o de sets. Cámbialo para continuar.'};
 const skills=p.skills==='list'&&p.skillList.length?p.skillList.filter(s=>['A','AR','AT'].includes(s)):['A'];
 const list=filterContacts(contacts,{...p,skills:'list',skillList:skills.length?skills:['A']}).filter(c=>c.skill==='A'&&c.combo);
 // p. 23 «Combinations»: by number of hits, or in the order of the combination list.
 const count=new Map();for(const c of list)count.set(c.combo,(count.get(c.combo)||0)+1);
 const combos=[...count.keys()].sort((a,b)=>p.byCount?count.get(b)-count.get(a)||a.localeCompare(b):a.localeCompare(b));
 const rowKey=c=>p.players!=='team'?String(c.number??'?'):p.rotations!=='ignore'?String(c.rotation??'?'):p.sets==='detail'?String(c.set):'team';
 const keys=['team',...[...new Set(list.map(rowKey))].filter(k=>k!=='team').sort((a,b)=>{if(p.rotations!=='ignore'){const o=[1,6,5,4,3,2];return o.indexOf(Number(a))-o.indexOf(Number(b));}return (Number(a)||99)-(Number(b)||99);})];
 const names=new Map();for(const c of list)if(c.number!==null&&!names.has(c.number))names.set(c.number,c.name);
 const cell=l=>{const s=summarize(l,profile);return {tot:l.length,eff:s.eff,pts:s.rated?100*s.counts['#']/s.rated:null,contacts:l};};
 const rows=keys.map(k=>{const l=k==='team'?list:list.filter(c=>rowKey(c)===k);
  const label=k==='team'?'Equipo':p.players!=='team'?k+' '+(names.get(Number(k))||''):p.rotations!=='ignore'?'P'+k:'Set '+k;
  return {key:k,label,total:cell(l),cells:Object.fromEntries(combos.map(cb=>[cb,cell(l.filter(c=>c.combo===cb))]))};});
 return {combos,rows,total:list.length};
}
