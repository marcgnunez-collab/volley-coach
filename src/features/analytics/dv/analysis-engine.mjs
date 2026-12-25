// V21.40.0 · DV4 §9.5 (pp. 109–116): analysis window parameters, code filter rules,
// advanced filter and the player / skill / rotation tables. Pure: reads native saved
// matches (sets → rallies → actions) and never writes them.
export const GRADES=Object.freeze(['=','/','-','!','+','#']);
export const SKILLS=Object.freeze([
 {id:'S',label:'Saque',base:'S'},{id:'R',label:'Recepción',base:'R'},{id:'A',label:'Ataque',base:'A'},
 {id:'AR',label:'Ataque tras recepción',base:'A'},{id:'AT',label:'Transición',base:'A'},
 {id:'B',label:'Bloqueo',base:'B'},{id:'D',label:'Defensa',base:'D'},{id:'E',label:'Colocación',base:'E'},{id:'F',label:'Free ball',base:'F'}
]);
export const SKILL_LABEL=Object.freeze(Object.fromEntries(SKILLS.map(s=>[s.id,s.label])));
export const BALL_TYPES=Object.freeze([['H','Alto'],['M','Medio'],['Q','Rápido'],['T','Tenso'],['U','Super'],['N','Rápido (Q) lento'],['O','Otro']]);
export const KINDS=Object.freeze({
 player:{title:'Análisis por jugadores',order:['player','skill','rotation']},
 skill:{title:'Análisis por fundamento',order:['skill','player','rotation']},
 rotation:{title:'Análisis por rotación',order:['rotation','player','skill']},
 general:{title:'Estadísticas generales',order:['player']},
 zone:{title:'Zone Chart',order:['skill']},
 directions:{title:'Directions Chart',order:['skill']},
 points:{title:'Análisis de puntos',order:['rotation']},
 combination:{title:'Análisis de combinaciones',order:['player']},
 worksheet:{title:'Worksheet',order:[]},
 consecutive:{title:'Distribución consecutiva',order:['rotation']},
 setter:{title:'Distribución de llamadas',order:['rotation']},
 chart:{title:'Chart analysis',order:[]},
 lastHits:{title:'Last Hits',order:['player']},
 actionDetails:{title:'Action details',order:[]},
 search:{title:'Búsqueda',order:[]},
 searchStats:{title:'Búsqueda por estadística',order:['player']},
 searchRotations:{title:'Búsqueda por rotación',order:['rotation']}
});
export const FILTER_RULES=Object.freeze([
 ['previous','es el anterior'],['next','es el siguiente'],['inRally','está en el rally'],['notInRally','no está en el rally'],
 ['equal','es igual'],['prevPossession','está en la posesión anterior'],['nextPossession','está en la posesión siguiente']
]);
export const DEVIATIONS=Object.freeze(['none','tied','both','1','2','3','4','+1','+2','+3','+4','+5','-1','-2','-3','-4','-5','±1','±2','±3']);
export const MAX_CODE_FILTERS=10;

const other=t=>t==='ours'?'opponent':'ours';
const num=v=>{if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isInteger(n)?n:null;};
const zoneDigit=v=>{const m=/([1-9])/.exec(String(v??''));return m?m[1]:'';};
function actionNumber(a){
 return num(a?.playerNumberSnapshot)??num(/^#?\s*(\d{1,2})\b/.exec(String(a?.playerLabel||''))?.[1])??num(/^R?(\d{1,2})/.exec(String(a?.code||''))?.[1]);
}
function ballType(a){
 const t=a.skill==='A'?a.attackTempo||a.dvHitType:a.skill==='E'?a.setTempo||a.dvHitType:a.dvHitType||a.skillType;
 return /^[HMQTUON]$/.test(String(t||'').toUpperCase())?String(t).toUpperCase():'';
}
export function defaultParams(kind='player'){
 return {kind,team:'ours',players:'team',playerList:[],skills:kind==='consecutive'?'list':'all',skillList:kind==='consecutive'?['AR']:[],rotations:['rotation','consecutive'].includes(kind)?'detail':'ignore',rotationList:[],
  sets:'ignore',setList:[],phase:'ignore',ballType:'ignore',attackRow:'ignore',position:'ignore',firstTransition:false,
  codeFilters:[],filterMode:'OR',formula:'',
  advanced:{part:false,from:0,to:99,deviation:'none',setterZone:0,onCourt:[]}};
}
/** Flattens saved matches into analysable contacts with rally context. */
export function collectContacts(matches){
 const out=[];
 for(const m of matches||[]){
  for(const s of Array.isArray(m?.sets)?m.sets:[]){
   const rallies=Array.isArray(s?.rallies)?s.rallies:[];
   rallies.forEach((r,ri)=>{
    const acts=(Array.isArray(r?.actions)?r.actions:[]).filter(a=>a&&(a.team==='ours'||a.team==='opponent')&&/^[SREABDF]$/.test(a.skill||''));
    let poss=-1,prevTeam=null,afterReception=false,attacks={ours:0,opponent:0};
    const list=acts.map((a,i)=>{
     if(a.team!==prevTeam){poss++;prevTeam=a.team;afterReception=false;}
     if(a.skill==='R')afterReception=true;
     const team=a.team,rot=team==='ours'?num(r.rotationBefore):num(r.opponentRotationBefore);
     let sub=a.skill;
     if(a.skill==='A'){sub=afterReception?'AR':'AT';attacks[team]++;}
     const c={match:m,matchId:m.id,set:num(s.number)??0,rally:r,rallyIndex:ri,index:i,possession:poss,team,skill:a.skill,sub,
      evaluation:GRADES.includes(a.evaluation)?a.evaluation:'',number:actionNumber(a),name:a.playerNameSnapshot||'',
      rotation:rot,phase:r.servingBefore===team?'BP':r.servingBefore===other(team)?'SO':'',
      type:ballType(a),combo:String(a.skill==='A'?a.attackCode||'':a.skill==='E'?a.setterCall||'':'').toUpperCase(),
      start:zoneDigit(a.dvStartZone||a.startZone),end:zoneDigit(a.dvEndZone||a.endZone),
      firstTransition:a.skill==='A'&&!afterReception&&attacks[team]===1&&r.servingBefore===team,
      won:r.winner===team,action:a};
     return c;
    });
    for(const c of list){c.rallyContacts=list;out.push(c);}
   });
  }
 }
 return out;
}
/** «*14A#X6» or field object → pattern. Empty fields match anything. */
export function parsePattern(value){
 if(value&&typeof value==='object')return {team:value.team||'',number:value.number===''||value.number==null?null:num(value.number),skill:value.skill||'',type:value.type||'',evaluation:value.evaluation||'',combo:String(value.combo||'').toUpperCase(),start:value.start||'',end:value.end||''};
 const m=/^([*a])?(\d{1,2})?([SREABDF])?([HMQTUON])?([#+!\-/=])?([A-Z0-9]{2})?([1-9])?([1-9])?$/i.exec(String(value||'').trim());
 if(!m)return null;
 return {team:m[1]?m[1].toLowerCase():'',number:m[2]?Number(m[2]):null,skill:(m[3]||'').toUpperCase(),type:(m[4]||'').toUpperCase(),evaluation:m[5]||'',combo:(m[6]||'').toUpperCase(),start:m[7]||'',end:m[8]||''};
}
export function patternText(p){
 return p?[p.team,p.number===null?'':String(p.number).padStart(2,'0'),p.skill,p.type,p.evaluation,p.combo,p.start,p.end].join(''):'';
}
/** team '*' = analysed team, 'a' = the other side. */
function matchesPattern(c,p,analysed){
 if(!p)return false;
 if(p.team==='*'&&c.team!==analysed)return false;
 if(p.team==='a'&&c.team===analysed)return false;
 if(p.number!==null&&c.number!==p.number)return false;
 if(p.skill&&c.skill!==p.skill)return false;
 if(p.type&&c.type!==p.type)return false;
 if(p.evaluation&&c.evaluation!==p.evaluation)return false;
 if(p.combo&&c.combo!==p.combo)return false;
 if(p.start&&c.start!==p.start)return false;
 if(p.end&&c.end!==p.end)return false;
 return true;
}
function ruleHolds(c,f,analysed){
 const p=parsePattern(f.pattern),list=c.rallyContacts;
 switch(f.rule){
  case 'previous':return list[c.index-1]?matchesPattern(list[c.index-1],p,analysed):false;
  case 'next':return list[c.index+1]?matchesPattern(list[c.index+1],p,analysed):false;
  case 'inRally':return list.some(x=>x!==c&&matchesPattern(x,p,analysed));
  case 'notInRally':return !list.some(x=>x!==c&&matchesPattern(x,p,analysed));
  case 'equal':return matchesPattern(c,p,analysed);
  case 'prevPossession':{const q=list.filter(x=>x.possession===c.possession-1);return q.some(x=>matchesPattern(x,p,analysed));}
  case 'nextPossession':{const q=list.filter(x=>x.possession===c.possession+1);return q.some(x=>matchesPattern(x,p,analysed));}
  default:return false;
 }
}
/** «(A or B) and not C» over the code filter rules, letters A–J in order. */
export function compileFormula(text,count){
 const tokens=String(text||'').toUpperCase().match(/\(|\)|AND|OR|NOT|[A-J]|\S/g)||[];
 let i=0;
 const fail=m=>{throw Error(m);};
 const primary=()=>{const t=tokens[i++];
  if(t==='('){const e=or();if(tokens[i++]!==')')fail('Falta un paréntesis.');return e;}
  if(t==='NOT'){const e=primary();return v=>!e(v);}
  if(/^[A-J]$/.test(t||'')){const k=t.charCodeAt(0)-65;if(k>=count)fail('La regla '+t+' no existe.');return v=>v[k];}
  return fail('Fórmula no válida cerca de «'+(t||'fin')+'».');};
 const and=()=>{let e=primary();while(tokens[i]==='AND'){i++;const a=e,b=primary();e=v=>a(v)&&b(v);}return e;};
 const or=()=>{let e=and();while(tokens[i]==='OR'){i++;const a=e,b=and();e=v=>a(v)||b(v);}return e;};
 if(!tokens.length)fail('Escribe la fórmula, por ejemplo (A or B) and C.');
 const e=or();if(i<tokens.length)fail('Fórmula no válida cerca de «'+tokens[i]+'».');
 return e;
}
function score(c,team){const b=c.rally.scoreBefore||{};const us=num(b.us)??0,op=num(b.opponent)??0;return team==='ours'?[us,op]:[op,us];}
/** DV4 p. 112: score deviation for the analysed team. */
export function deviationHolds(dev,own,opp,from=0){
 const d=own-opp,a=Math.abs(d);
 if(!dev||dev==='none')return true;
 if(dev==='tied')return d===0;
 if(dev==='both')return own>=from&&opp>=from;
 if(/^[1-4]$/.test(dev))return a===Number(dev);
 if(/^\+[1-5]$/.test(dev))return d===Number(dev.slice(1));
 if(/^-[1-5]$/.test(dev))return d===-Number(dev.slice(1));
 if(/^±[1-3]$/.test(dev))return a<=Number(dev.slice(1));
 return true;
}
/** DV4 p. 111: from ≥ 16 in set 5 is lowered by 10 points. */
export function partRange(adv,set){
 let from=num(adv.from)??0,to=num(adv.to)??99;
 if(set===5&&from>=16){from-=10;to=Math.max(from,to-10);}
 return [from,to];
}
function onCourt(c,team,numbers){
 const l=c.rally.lineupBefore?.[team]||{};
 const seen=new Set(Object.values(l).map(v=>{const p=c.match?.players?.find?.(x=>String(x.id)===String(v));return num(p?.number)??num(/^#?\s*(\d{1,2})/.exec(String(v))?.[1]);}));
 const own=c.rallyContacts.filter(x=>x.team===team).map(x=>x.number);own.forEach(n=>seen.add(n));
 return numbers.every(n=>seen.has(n));
}
const listOrAll=(mode,list)=>mode==='ignore'||mode==='detail'||mode==='all'||mode==='team'||!Array.isArray(list)||!list.length?null:new Set(list.map(String));
/** Contacts of the analysed team that pass every parameter of the analysis window. */
export function filterContacts(contacts,params){
 const p={...defaultParams(params?.kind),...params,advanced:{...defaultParams().advanced,...params?.advanced}};
 const team=p.team,players=p.players==='list'?new Set(p.playerList.map(Number)):null;
 const skills=p.skills==='list'?new Set(p.skillList):null,rots=p.rotations==='list'?new Set(p.rotationList.map(Number)):null;
 const sets=p.sets==='list'?new Set(p.setList.map(Number)):null;
 const filters=(p.codeFilters||[]).slice(0,MAX_CODE_FILTERS);
 const formula=filters.length&&p.filterMode==='custom'?compileFormula(p.formula,filters.length):null;
 const setWon=new Map();
 for(const m of new Set(contacts.map(c=>c.match)))for(const s of m?.sets||[])setWon.set(m.id+':'+s.number,team==='ours'?s.scoreUs>s.scoreOpponent:s.scoreOpponent>s.scoreUs);
 return contacts.filter(c=>{
  if(c.team!==team)return false;
  if(players&&!players.has(c.number))return false;
  if(skills&&!skills.has(c.sub)&&!(c.skill==='A'&&skills.has('A')))return false;
  if(rots&&!rots.has(c.rotation))return false;
  if(sets&&!sets.has(c.set))return false;
  if(p.sets==='won'&&!setWon.get(c.matchId+':'+c.set))return false;
  if(p.sets==='lost'&&setWon.get(c.matchId+':'+c.set))return false;
  if(p.phase!=='ignore'&&c.phase!==p.phase)return false;
  if(p.ballType!=='ignore'&&c.type!==p.ballType)return false;
  if(p.attackRow!=='ignore'&&c.skill==='A'){const back=['1','6','5','7','8','9'].includes(c.start);if(!c.start||(p.attackRow==='back')!==back)return false;}
  if(p.position!=='ignore'&&c.skill!=='A'&&c.start!==String(p.position))return false;
  if(p.firstTransition&&c.sub==='AT'&&!c.firstTransition)return false;
  const adv=p.advanced,[own,opp]=score(c,team);
  if(adv.part){const [from,to]=partRange(adv,c.set);if(Math.max(own,opp)<from||Math.max(own,opp)>to)return false;}
  if(!deviationHolds(adv.deviation,own,opp,adv.part?partRange(adv,c.set)[0]:0))return false;
  if(adv.setterZone&&(team==='ours'?num(c.rally.opponentRotationBefore):num(c.rally.rotationBefore))!==Number(adv.setterZone))return false;
  if(adv.onCourt?.length&&!onCourt(c,team,adv.onCourt.map(Number)))return false;
  if(filters.length){const v=filters.map(f=>ruleHolds(c,f,team));
   if(formula){if(!formula(v))return false;}else if(p.filterMode==='AND'?!v.every(Boolean):!v.some(Boolean))return false;}
  return true;
 });
}
/** Ind (custom weights) and Eff (efficiency table), DV4 pp. 15–19. */
const DEFAULT_RULES={S:{positive:'#+!/',negative:''},R:{positive:'#+',negative:''},E:{positive:'#+',negative:'/='},A:{positive:'#',negative:'/='},B:{positive:'#+',negative:'/='},D:{positive:'#+/',negative:''},F:{positive:'#+',negative:'/='}};
const DEFAULT_WEIGHTS={S:[10,7,0,4,8,0],R:[10,7,0,-1,-3,-3],A:[10,5,0,5,0,0],B:[10,0,0,0,0,0],D:[10,0,0,0,0,0],E:[10,7,0,0,0,0],F:[10,0,0,0,0,0]};
const WEIGHT_ORDER=['#','+','!','-','/','='];
export function formulaFor(profile,skill){
 const r=profile?.rules?.[skill];
 return {efficiency:r?.efficiency||DEFAULT_RULES[skill]||{positive:'#',negative:'='},weights:r?.weights||Object.fromEntries(WEIGHT_ORDER.map((g,i)=>[g,(DEFAULT_WEIGHTS[skill]||[])[i]??0])),factor:r?.factor??1};
}
export function summarize(list,profile){
 const counts=Object.fromEntries(GRADES.map(g=>[g,0])),bp=Object.fromEntries(GRADES.map(g=>[g,0])),ps=Object.fromEntries(GRADES.map(g=>[g,0]));
 let rated=0;
 for(const c of list){if(!c.evaluation)continue;rated++;counts[c.evaluation]++;if(c.phase==='BP')bp[c.evaluation]++;else if(c.phase==='SO')ps[c.evaluation]++;}
 const skill=list[0]?.skill;
 let ind=null,eff=null;
 if(skill&&rated&&list.every(c=>c.skill===skill)){
  const f=formulaFor(profile,skill),sum=s=>[...String(s||'')].reduce((n,g)=>n+(counts[g]||0),0);
  eff=100*(sum(f.efficiency.positive)-sum(f.efficiency.negative))/rated;
  ind=WEIGHT_ORDER.reduce((n,g)=>n+counts[g]*(Number(f.weights[g])||0),0)/rated*f.factor;
 }
 const pct=g=>rated?100*counts[g]/rated:null;
 return {tot:list.length,rated,counts,bp,ps,pct:Object.fromEntries(GRADES.map(g=>[g,pct(g)])),ind,eff,contacts:list};
}
const playerKey=c=>c.number===null?'?':String(c.number);
/** Rows in the order of the analysis kind: player/skill/rotation, skill/player/rotation, rotation/player/skill. */
export function buildTable(contacts,params,profile){
 const p={...defaultParams(params?.kind),...params};
 const list=filterContacts(contacts,p);
 const skillOrder=p.skills==='list'&&p.skillList.length?p.skillList:SKILLS.map(s=>s.id);
 const skillsOf=c=>{const out=[];if(skillOrder.includes(c.skill==='A'?'A':c.skill))out.push(c.skill==='A'?'A':c.skill);if(c.skill==='A'&&skillOrder.includes(c.sub))out.push(c.sub);return out;};
 const playerDetail=p.players!=='team';const rotDetail=p.rotations!=='ignore';const setDetail=p.sets==='detail';
 const names=new Map();for(const c of list)if(c.number!==null&&c.name&&!names.has(c.number))names.set(c.number,c.name);
 const groups=new Map();
 const add=(key,c)=>{let g=groups.get(key.join('|'));if(!g){g={key,contacts:[]};groups.set(key.join('|'),g);}g.contacts.push(c);};
 for(const c of list){
  for(const s of skillsOf(c)){
   const parts={skill:s,player:'team',rotation:rotDetail?String(c.rotation??'?'):'',set:setDetail?String(c.set):''};
   const order=KINDS[p.kind]?.order||KINDS.player.order;
   const key=order.map(k=>parts[k]);if(setDetail)key.push(parts.set);
   add(key,c);
   if(playerDetail){parts.player=playerKey(c);add(order.map(k=>parts[k]).concat(setDetail?[parts.set]:[]),c);}
  }
 }
 // p. 23 «List order»: by number (default), or in the order given (role or name of the roster).
 const given=Array.isArray(p.playerOrder)?p.playerOrder.map(String):null;
 const at=k=>{const i=given?given.indexOf(String(k)):-1;return i<0?1e3+(Number(k)||99):i;};
 const players=[...new Set(list.map(playerKey))].sort((a,b)=>given?at(a)-at(b):(Number(a)||99)-(Number(b)||99));
 const rank={skill:k=>skillOrder.indexOf(k),player:k=>k==='team'?-1:players.indexOf(k),rotation:k=>k===''?0:k==='1'?1:8-Number(k)};
 const order=KINDS[p.kind]?.order||KINDS.player.order;
 const rows=[...groups.values()].filter(g=>{
  // Team-only rows when the player is not detailed; with player detail the analysis by player hides the team row.
  const pi=order.indexOf('player');if(!playerDetail)return g.key[pi]==='team';if(p.kind==='player')return g.key[pi]!=='team';return true;
 }).sort((a,b)=>{for(let i=0;i<order.length;i++){const d=rank[order[i]](a.key[i])-rank[order[i]](b.key[i]);if(d)return d;}return Number(a.key[3]||0)-Number(b.key[3]||0);})
  .map(g=>{const s=summarize(g.contacts,profile);const k=Object.fromEntries(order.map((o,i)=>[o,g.key[i]]));if(setDetail)k.set=g.key[3];
   k.playerLabel=k.player==='team'?'Equipo':k.player==='?'?'Sin dorsal':k.player+' '+(names.get(Number(k.player))||'');k.skillLabel=SKILL_LABEL[k.skill]||k.skill;return {...k,...s};});
 return {params:p,rows,contacts:list,order};
}
/** Short label shown under the title (DV4 p. 113), e.g. «Equipo | Jugador 12,15 | Detalle fundamento». */
export function analysisLabel(params,teamName){
 const p={...defaultParams(params?.kind),...params};
 const parts=[teamName||(p.team==='ours'?'Equipo':'Rival')];
 parts.push(p.players==='team'?'Equipo':p.players==='detail'?'Detalle jugadores':'Jugador '+p.playerList.join(','));
 parts.push(p.skills==='all'?'Detalle fundamento':p.skillList.map(s=>SKILL_LABEL[s]||s).join(', '));
 if(p.rotations==='detail')parts.push('Detalle rotación');else if(p.rotations==='list')parts.push('Rot. '+p.rotationList.join(','));
 if(p.sets==='detail')parts.push('Detalle set');else if(p.sets==='list')parts.push('Set '+p.setList.join(','));else if(p.sets==='won')parts.push('Sets ganados');else if(p.sets==='lost')parts.push('Sets perdidos');
 if(p.phase==='BP')parts.push('Break point');else if(p.phase==='SO')parts.push('Side out');
 if(p.codeFilters?.length)parts.push((p.filterMode==='custom'?p.formula:p.filterMode)+p.codeFilters.map(f=>'['+patternText(parsePattern(f.pattern))+']').join(''));
 return parts.join(' | ');
}
/** Excel export (DV4 p. 114 «Exportar»): HTML table saved as .xls, which Excel opens. */
export function tableToXLS(title,table){
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const head=[...table.order.map(o=>({player:'Jugador',skill:'Fundamento',rotation:'Rotación'}[o])),'Ind','Eff%','Tot',...GRADES.flatMap(g=>[g,g+' %'])];
 const fmt=v=>v===null||v===undefined?'':typeof v==='number'?(Math.round(v*10)/10).toString().replace('.',','):v;
 const rows=table.rows.map(r=>[...table.order.map(o=>o==='player'?r.playerLabel:o==='skill'?r.skillLabel:r.rotation),fmt(r.ind),fmt(r.eff),r.tot,...GRADES.flatMap(g=>[r.counts[g],fmt(r.pct[g])])]);
 return `<html><head><meta charset="utf-8"></head><body><table><caption>${esc(title)}</caption><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
}
/** Saved analyses (DV4 §9.5.1): per team, by kind, with folder and shortcut. */
export function createSavedAnalyses(storage,team){
 const key='vc21400.saved-analyses.'+String(team||'default');
 const read=()=>{try{const v=JSON.parse(storage?.getItem?.(key)||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x.name==='string'&&KINDS[x.kind]&&x.params):[];}catch{return [];}};
 const write=list=>{try{storage?.setItem?.(key,JSON.stringify(list));return true;}catch{return false;}};
 return {
  list:read,
  save({id,kind,name,folder='',shortcut='',params}){
   const n=String(name||'').trim();if(!n)return {error:'Escribe el nombre del análisis.'};if(!KINDS[kind])return {error:'Tipo de análisis desconocido.'};
   const list=read();const sc=String(shortcut||'').trim();
   if(sc&&list.some(x=>x.shortcut===sc&&x.id!==id))return {error:'El atajo '+sc+' ya está asignado.'};
   const item={id:id||('a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),kind,name:n.slice(0,80),folder:String(folder||'').trim().slice(0,60),shortcut:sc,params:JSON.parse(JSON.stringify(params))};
   const i=list.findIndex(x=>x.id===item.id);if(i>=0)list[i]=item;else list.push(item);
   return write(list)?{ok:true,item}:{error:'No se ha podido guardar.'};
  },
  remove(id){const list=read().filter(x=>x.id!==id);return write(list);},
  rename(id,name,folder){const list=read();const x=list.find(a=>a.id===id);if(!x||!String(name||'').trim())return false;x.name=String(name).trim().slice(0,80);if(folder!==undefined)x.folder=String(folder||'').trim().slice(0,60);return write(list);},
  byShortcut(sc){return read().find(x=>x.shortcut&&x.shortcut===sc)||null;}
 };
}
