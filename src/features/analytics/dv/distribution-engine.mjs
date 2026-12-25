// V21.43.0 · DV4 §9.5.9–9.5.14 (pp. 130–138): Consecutive Distribution, Setter Call
// Distribution, Chart Analysis data, Last Hits and Action details. Pure, no DOM, no storage.
import {filterContacts,summarize,defaultParams,GRADES} from './analysis-engine.mjs';
import {hitKind,attackZone} from './chart-engine.mjs';
import {evaluateSheet} from './worksheet-engine.mjs';

export const ROTATION_ORDER=Object.freeze([1,6,5,4,3,2]);
const FRONT=['4','3','2'],BACK=['5','6','1'];
const BACK_ZONES=new Set(['1','5','6','7','8','9']);
const other=t=>t==='ours'?'opponent':'ours';
const sideChar=(c,team)=>c.team===team?'*':'a';
const rotKey=(c,team)=>Number(team==='ours'?c.rally.rotationBefore:c.rally.opponentRotationBefore)||null;

/** Attacks of the analysis team kept by the parameters; only the attack skill (AR by default). */
function attacksOf(contacts,p){
 const subs=p.skills==='list'&&p.skillList?.length?p.skillList.filter(s=>['A','AR','AT'].includes(s)):['AR'];
 return filterContacts(contacts,{...p,skills:'list',skillList:subs.length?subs:['AR']}).filter(c=>c.skill==='A');
}
/** The contact the attack came from: the reception (after reception) or the dig. */
function sourceOf(c){
 const prev=c.rallyContacts.slice(0,c.index).reverse().find(x=>x.team===c.team&&x.possession===c.possession&&['R','D','F'].includes(x.skill));
 return prev||null;
}
function zoneStats(list,byPosition=false){
 const zones={};const all=list.length;
 for(const z of [...FRONT,...BACK]){const l=list.filter(c=>attackZone(c,byPosition)===z);const pts=l.filter(c=>c.evaluation==='#').length;
  zones[z]={n:l.length,pct:all?100*l.length/all:null,ptsPct:l.length?100*pts/l.length:null,contacts:l};}
 return zones;
}
// ── Consecutive Distribution (pp. 130–132): the setter's distribution point by point.
export function consecutiveDistribution(contacts,params,describe=()=>''){
 const p={...defaultParams('consecutive'),...params};
 const list=attacksOf(contacts,p);
 const byRotation=p.rotations!=='ignore';
 const keys=byRotation?ROTATION_ORDER.filter(r=>p.rotations!=='list'||p.rotationList.map(Number).includes(r)):['all'];
 const columns=keys.map(k=>{
  const l=byRotation?list.filter(c=>rotKey(c,p.team)===k):list;
  // Newest first, with a separator at the end of each set, as in the manual.
  const ordered=l.slice().sort((a,b)=>String(b.matchId).localeCompare(String(a.matchId))||b.set-a.set||b.rallyIndex-a.rallyIndex||b.index-a.index);
  const items=[];let prevSet=null;
  for(const c of ordered){const setKey=c.matchId+':'+c.set;
   if(setKey!==prevSet){items.push({sep:true,set:c.set,label:'Fin del set '+c.set});prevSet=setKey;}
   const src=sourceOf(c);const s=c.rally.scoreBefore||{};
   const zone=attackZone(c,!!p.attackFromZone);
   items.push({contact:c,zone,evaluation:c.evaluation,number:c.number,combo:c.combo,description:describe(c.combo)||'',
    score:`${String(s.us??0).padStart(2,'0')}:${String(s.opponent??0).padStart(2,'0')}`,
    receiver:src?.number??null,sourceSkill:src?.skill||'',sourceEval:src?.evaluation||'',backrow:BACK_ZONES.has(zone),hit:hitKind(c)});}
  return {key:k,label:k==='all'?'Total':'S'+k,n:l.length,zones:zoneStats(l,!!p.attackFromZone),items,contacts:l};
 });
 return {columns,total:list.length};
}
// ── Setter Call Distribution (pp. 133–134).
// Default calls of the scouting handbook (DV4 p. 18), used when the team has no call list saved.
export const DEFAULT_CALLS=Object.freeze({K1:['Primer tiempo delante','6>3'],K2:['Primer tiempo detrás','6>2'],K7:['Siete','6>4'],KC:['Rápida en 3','6>8>3'],KM:['Desplazada hacia 2','6>3>2'],KP:['Desplazada hacia 4','6>3>4'],KE:['Sin primer tiempo','6>8']});
export const CALL_TARGETS=Object.freeze({K1:.56,K2:.8,K7:.4,KC:.5,KM:.72,KP:.3,KB:.86,KF:.62,KS:.5});
export function callTarget(code,description=''){
 const c=String(code||'').toUpperCase();if(c==='KE'||/no first|sin primer/i.test(description))return null;
 if(Object.hasOwn(CALL_TARGETS,c))return CALL_TARGETS[c];
 const d=String(description).toLowerCase();
 if(/back|behind|detr|dietro/.test(d))return .8;if(/to 2|a 2|in 2/.test(d))return .72;if(/to 4|a 4|in 4/.test(d))return .3;if(/7|seven|siete/.test(d))return .4;return .56;
}
function setterNumberOf(c,team){
 const rot=rotKey(c,team);const lu=c.rally.lineupBefore?.[team];if(!rot||!lu)return {id:null,number:null};
 const v=lu['p'+rot];if(team==='ours')return {id:v??null,number:null};
 const m=/#?(\d+)/.exec(String(v||''));return {id:null,number:m?Number(m[1]):null};
}
export const CALL_TARGET_LABELS=Object.freeze([['C','Central'],['F','Delantero (4)'],['B','Detrás (2)'],['P','Pipe / zaguero'],['S','Colocador'],['-','Recepción negativa']]);
export function attackTarget(c,team,byPosition=false){
 const src=sourceOf(c);if(src?.skill==='R'&&(src.evaluation==='-'||src.evaluation==='/'))return '-';
 const st=setterNumberOf(c,team);
 if((st.id!==null&&String(c.action.playerId)===String(st.id))||(st.number!==null&&c.number===st.number))return 'S';
 const z=attackZone(c,byPosition);if(z==='3')return 'C';if(z==='4')return 'F';if(z==='2')return 'B';if(BACK_ZONES.has(z))return 'P';return '';
}
function callOf(c){
 const e=c.rallyContacts.slice(0,c.index).reverse().find(x=>x.team===c.team&&x.possession===c.possession&&x.skill==='E');
 return String(e?.combo||e?.action?.setterCall||'').toUpperCase();
}
function targetStats(list,team,byPosition=false){
 const out={};for(const [k] of CALL_TARGET_LABELS){const l=list.filter(c=>attackTarget(c,team,byPosition)===k);out[k]={n:l.length,pct:list.length?100*l.length/list.length:null,contacts:l};}return out;
}
export function setterCallDistribution(contacts,params,{calls=[]}={}){
 const p={...defaultParams('setter'),...params};
 const list=attacksOf(contacts,{...p,skills:'list',skillList:['AR']}).map(c=>({c,call:callOf(c)})).filter(x=>x.call);
 const wanted=calls.length?list.filter(x=>calls.includes(x.call)):list;
 const byRotation=p.rotations!=='ignore';
 const keys=byRotation?ROTATION_ORDER.filter(r=>p.rotations!=='list'||p.rotationList.map(Number).includes(r)):['all'];
 const allCalls=[...new Set(wanted.map(x=>x.call))].sort();
 const groups=keys.map(k=>{
  const l=byRotation?wanted.filter(x=>rotKey(x.c,p.team)===k):wanted;const cs=l.map(x=>x.c);
  return {key:k,label:k==='all'?'Tot':'S'+k,total:{code:'Tot',n:cs.length,pct:cs.length?100:null,targets:targetStats(cs,p.team,!!p.attackFromZone),contacts:cs,calls:[...new Set(l.map(x=>x.call))]},
   calls:allCalls.map(code=>{const m=l.filter(x=>x.call===code).map(x=>x.c);return {code,n:m.length,pct:cs.length?100*m.length/cs.length:null,targets:targetStats(m,p.team,!!p.attackFromZone),contacts:m};})};
 });
 return {groups,calls:allCalls,total:wanted.length,availableCalls:[...new Set(list.map(x=>x.call))].sort()};
}
// ── Chart Analysis (pp. 135–136): up to six worksheet formulas per category.
export const MAX_CHART_SELECTIONS=6;
export const CHART_DETAILS=Object.freeze([['team','Equipo'],['players','Detalle de jugadores'],['rotations','Detalle de rotaciones'],['sets','Detalle de sets']]);
export function chartData(ctx,{selections=[],detail='team',team='ours'}={}){
 const sel=selections.filter(s=>s&&String(s.formula||'').trim()).slice(0,MAX_CHART_SELECTIONS);
 const side=team==='opponent'?'opponent':'ours';
 let cats=[{key:'team',label:ctx.teamName||'Equipo',keep:()=>true}];
 if(detail==='players'){const m=new Map();for(const c of ctx.contacts)if(c.team===side&&c.number!==null&&!m.has(c.number))m.set(c.number,c.name);
  cats=[...m].sort((a,b)=>a[0]-b[0]).map(([n,name])=>({key:String(n),label:`${n} ${name}`.trim(),keep:c=>c.team!==side||c.number===n}));}
 if(detail==='rotations')cats=ROTATION_ORDER.map(r=>({key:String(r),label:'P'+r,keep:c=>rotKey(c,side)===r}));
 if(detail==='sets'){const sets=[...new Set(ctx.contacts.map(c=>c.set))].sort((a,b)=>a-b);cats=sets.map(s=>({key:String(s),label:'Set '+s,keep:c=>c.set===s}));}
 const series=sel.map((s,i)=>({label:String(s.label||s.formula),values:cats.map(cat=>{
  const sub={...ctx,contacts:ctx.contacts.filter(cat.keep)};const f=String(s.formula).trim();
  const r=evaluateSheet({cells:{A1:{v:f.startsWith('=')?f:'='+f}},workUps:{}},sub);const v=r.values.A1;
  return {value:typeof v==='number'&&Number.isFinite(v)?v:null,error:r.errors.A1||null,contacts:r.evidence.A1||[]};}),index:i}));
 return {categories:cats.map(c=>({key:c.key,label:c.label})),series};
}
// ── Last Hits (p. 137): the last four evaluations of each skill per player.
export const LAST_HIT_SKILLS=Object.freeze([['S','Saque',true],['R','Recepción',true],['A','Ataque',true],['B','Bloqueo',false],['D','Defensa',false]]);
export function lastHits(contacts,team,profile=null,count=4){
 const own=contacts.filter(c=>c.team===team);
 const ordered=own.slice().sort((a,b)=>String(a.match.date||'').localeCompare(String(b.match.date||''))||a.set-b.set||a.rallyIndex-b.rallyIndex||a.index-b.index);
 const row=(key,label,l)=>({key,label,skills:Object.fromEntries(LAST_HIT_SKILLS.map(([s,,withEff])=>{const x=l.filter(c=>c.skill===s);const sm=summarize(x,profile);
  return [s,{tot:x.length,ind:withEff?sm.ind:null,eff:withEff?sm.eff:null,last:x.slice(-count).map(c=>c.evaluation||'?'),contacts:x.slice(-count),all:x}];}))});
 const m=new Map();for(const c of ordered)if(c.number!==null&&!m.has(c.number))m.set(c.number,c.name);
 return {rows:[row('team','Equipo',ordered),...[...m].sort((a,b)=>a[0]-b[0]).map(([n,name])=>row(String(n),`${n} ${name}`.trim(),ordered.filter(c=>c.number===n)))]};
}
// ── Action details (p. 138): the codes of each rally on one line, divided by score.
export function contactCode(c,team='ours'){
 const a=c.action;const head=sideChar(c,team)+String(c.number??'').padStart(2,'0');
 if(a.dvInputCode&&/^[*a]\d{2}/i.test(a.dvInputCode))return head+String(a.dvInputCode).slice(3);
 return head+c.skill+(c.type||'')+(c.evaluation||'')+(c.combo||'')+(c.start||'')+(c.end||'');
}
export function actionDetails(matches,contacts,{team='all',rotation=0,set=0}={}){
 const byRally=new Map();for(const c of contacts){if(!byRally.has(c.rally))byRally.set(c.rally,c.rallyContacts);}
 const rows=[];
 for(const m of matches||[])for(const st of Array.isArray(m?.sets)?m.sets:[]){
  const sn=Number(st.number)||0;if(set&&sn!==Number(set))continue;const lastRot={ours:null,opponent:null};
  for(const r of Array.isArray(st.rallies)?st.rallies:[]){
   const s=r.scoreBefore||{};const us=(s.us??0)+(r.winner==='ours'?1:0),op=(s.opponent??0)+(r.winner==='opponent'?1:0);const score=`${us} : ${op}`;
   const shown=!rotation||Number(r.rotationBefore)===Number(rotation);
   for(const t of ['ours','opponent']){const rot=Number(t==='ours'?r.rotationBefore:r.opponentRotationBefore)||null;
    if(shown&&rot&&lastRot[t]!==null&&rot!==lastRot[t]&&(team==='all'||team===t))rows.push({score,kind:'rotation',set:sn,codes:[{text:(t==='ours'?'*':'a')+'z'+rot,cls:'z'}],contacts:[]});
    if(rot)lastRot[t]=rot;}
   if(!shown)continue;
   const list=(byRally.get(r)||[]).filter(c=>team==='all'||c.team===team);
   const point=r.winner==='ours'||r.winner==='opponent'?{text:(r.winner==='ours'?'*':'a')+'p'+String(us).padStart(2,'0')+':'+String(op).padStart(2,'0'),cls:'p'}:null;
   rows.push({score,kind:'rally',set:sn,winner:r.winner,contacts:list,
    codes:[...(point?[point]:[]),...list.map(c=>({text:contactCode(c).slice(0,6),full:contactCode(c),cls:c.evaluation==='#'?'win':c.evaluation==='='||c.evaluation==='/'?'err':c.team==='opponent'?'a':'',contact:c}))]});
  }}
 return {rows,width:Math.max(1,...rows.map(r=>r.codes.length))};
}
export {GRADES};
