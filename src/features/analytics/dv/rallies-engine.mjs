// V21.44.0 · DV4 §9.6 (pp. 138–148): code searches (free, statistics, rotations, advanced),
// clip length, montages of searches and their timeline. Pure, no DOM; storage is injected.
import {parsePattern,filterContacts,defaultParams,GRADES} from './analysis-engine.mjs';
import {contactCode,ROTATION_ORDER} from './distribution-engine.mjs';

export const SEARCH_KINDS=Object.freeze([['free','Búsqueda libre'],['statistics','Búsqueda por estadística'],['rotations','Búsqueda por rotación'],['advanced','Búsqueda avanzada']]);
const rot=(c,t)=>Number(t==='ours'?c.rally.rotationBefore:c.rally.opponentRotationBefore)||null;
const keyOf=c=>`a:${c.set}:${c.rally.id}:${c.action.id}`;
/** One row of a search window: code, set, score, home and away rotation. */
export function searchRow(c){
 const s=c.rally.scoreBefore||{};
 return {key:keyOf(c),matchId:String(c.matchId),code:contactCode(c),set:c.set,score:`${s.us??0}:${s.opponent??0}`,rotation:rot(c,'ours'),opponentRotation:rot(c,'opponent'),contact:c};
}
const byTime=(a,b)=>String(a.matchId).localeCompare(String(b.matchId))||a.set-b.set||a.rallyIndex-b.rallyIndex||a.index-b.index;
/** Free search (p. 139): «*05», «a14A#», «*AQ#X5»… plus the Set / Rotation / away Rotation filters of the window. */
export function freeSearch(contacts,code,{sets=[],rotations=[],opponentRotations=[]}={}){
 const text=String(code||'').trim();const p=text?parsePattern(text):parsePattern('');if(!p)return {error:'Código no válido: '+text,rows:[]};
 const list=contacts.filter(c=>{
  if(p.team){const side=p.team==='a'?'opponent':'ours';if(c.team!==side)return false;}
  if(p.number!==null&&c.number!==p.number)return false;if(p.skill&&c.skill!==p.skill&&c.sub!==p.skill)return false;if(p.type&&c.type!==p.type)return false;
  if(p.evaluation&&c.evaluation!==p.evaluation)return false;if(p.combo&&c.combo!==p.combo)return false;if(p.start&&c.start!==p.start)return false;if(p.end&&c.end!==p.end)return false;
  if(sets.length&&!sets.map(Number).includes(c.set))return false;if(rotations.length&&!rotations.map(Number).includes(rot(c,'ours')))return false;
  if(opponentRotations.length&&!opponentRotations.map(Number).includes(rot(c,'opponent')))return false;return true;});
 return {rows:list.slice().sort(byTime).map(searchRow)};
}
/** Advanced search (pp. 141–142): the standard parameter window, codes in order. */
export function advancedSearch(contacts,params){return {rows:filterContacts(contacts,{...defaultParams('search'),...params}).slice().sort(byTime).map(searchRow)};}
// ── Statistics search (pp. 139–140): every skill by player, each grade clickable.
export const STAT_SKILLS=Object.freeze([['S','Saque'],['R','Recepción'],['A','Ataque'],['B','Bloqueo'],['D','Defensa'],['F','Free ball'],['E','Colocación']]);
export function statisticsSearch(contacts,team,{sets=[],rotations=[]}={}){
 const own=contacts.filter(c=>c.team===team&&(!sets.length||sets.map(Number).includes(c.set))&&(!rotations.length||rotations.map(Number).includes(rot(c,team))));
 const cell=l=>({tot:l.length,grades:Object.fromEntries(['=','/','-','!','+','#'].map(g=>[g,l.filter(c=>c.evaluation===g)])),contacts:l});
 const row=(key,label,l)=>({key,label,skills:Object.fromEntries(STAT_SKILLS.map(([s])=>[s,cell(l.filter(c=>c.skill===s))])),contacts:l});
 const m=new Map();for(const c of own)if(c.number!==null&&!m.has(c.number))m.set(c.number,c.name);
 return {rows:[row('team','Equipo',own),...[...m].sort((a,b)=>a[0]-b[0]).map(([n,name])=>row(String(n),`${n} ${name}`.trim(),own.filter(c=>c.number===n)))]};
}
// ── Rotations search (p. 141): rallies by setter position, side out / break point, won / lost.
export function rotationsSearch(contacts,team,{sets=[]}={}){
 const rallies=[...new Map(contacts.filter(c=>!sets.length||sets.map(Number).includes(c.set)).map(c=>[c.rally,c])).values()];
 const first=c=>c.rallyContacts.find(x=>x.team===team)||c.rallyContacts[0];
 return {rows:ROTATION_ORDER.map(n=>{const l=rallies.filter(c=>rot(c,team)===n);
  const so=l.filter(c=>c.rally.servingBefore&&c.rally.servingBefore!==team),bp=l.filter(c=>c.rally.servingBefore===team);
  const won=x=>x.filter(c=>c.rally.winner===team),lost=x=>x.filter(c=>c.rally.winner&&c.rally.winner!==team);
  const pack=x=>({n:x.length,rows:x.map(first).filter(Boolean).sort(byTime).map(searchRow)});
  return {rotation:n,label:'Colocador en '+n,so:{tot:pack(so),won:pack(won(so)),lost:pack(lost(so))},bp:{tot:pack(bp),won:pack(won(bp)),lost:pack(lost(bp))}};})};
}
// ── Clip length (p. 140 «Clip»): seconds before and how long each clip lasts.
export const CLIP_BEFORE=Object.freeze([-5,-4,-3,-2,-1,0,1,2,3,4,5]);
export const CLIP_LENGTHS=Object.freeze([['play','Jugada'],['event','Solo la acción'],['set','Hasta la colocación siguiente'],['attack','Hasta el ataque siguiente'],['rally','Hasta el final del rally'],['5','5 s'],['8','8 s'],['10','10 s'],['12','12 s'],['15','15 s'],['20','20 s']]);
export function defaultClip(){return {before:0,length:'play'};}
/** Video interval of one code: ranges come from the synchronised video (rangeOf(key) → {start,end}). */
export function clipRange(row,clip,rangeOf){
 const own=rangeOf(row.key);if(!own)return null;const c={...defaultClip(),...clip};const list=row.contact.rallyContacts;const at=list.indexOf(row.contact);
 const later=skill=>list.slice(at+1).find(x=>x.skill===skill);const end=k=>{const r=k?rangeOf(keyOf(k)):null;return r?r.end:own.end;};
 const start=Math.max(0,own.start+Number(c.before||0));let stop=own.end;
 if(c.length==='set')stop=end(later('E'));else if(c.length==='attack')stop=end(later('A'));else if(c.length==='rally')stop=end(list[list.length-1]);
 else if(/^\d+$/.test(String(c.length)))stop=start+Number(c.length);
 return stop-start<.15?null:{start,end:stop};
}
// ── Montages (pp. 142–145): queues of searches with folders, kept per team.
export const MAX_MONTAGE_ANALYSES=40;
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export function createMontageStore(storage,team){
 const key='vc21440.montages.'+String(team||'default');
 const read=()=>{try{const v=JSON.parse(storage?.getItem?.(key)||'{}');return {folders:Array.isArray(v.folders)?v.folders.filter(f=>typeof f==='string'):[],montages:Array.isArray(v.montages)?v.montages.filter(m=>m&&m.id&&typeof m.name==='string'&&Array.isArray(m.analyses)):[]};}catch{return {folders:[],montages:[]};}};
 const write=v=>{try{storage?.setItem?.(key,JSON.stringify(v));return true;}catch{return false;}};
 const edit=(fn)=>{const v=read();const r=fn(v);if(r===false)return false;return write(v)?(r??true):false;};
 const find=(v,id)=>v.montages.find(m=>m.id===id);
 return {read,list:()=>read().montages,folders:()=>read().folders,
  create(name,folder=''){const n=String(name||'').trim();if(!n)return {error:'Escribe el nombre del montaje.'};const m={id:uid('m'),name:n.slice(0,80),folder:String(folder||'').slice(0,60),analyses:[],timeline:{}};return edit(v=>{v.montages.push(m);return {ok:true,item:m};})||{error:'No se ha podido guardar.'};},
  rename(id,name){return edit(v=>{const m=find(v,id);if(!m||!String(name||'').trim())return false;m.name=String(name).trim().slice(0,80);});},
  duplicate(id){return edit(v=>{const m=find(v,id);if(!m)return false;const c={...JSON.parse(JSON.stringify(m)),id:uid('m'),name:(m.name+' (copia)').slice(0,80)};v.montages.push(c);return {ok:true,item:c};});},
  remove(id){return edit(v=>{v.montages=v.montages.filter(m=>m.id!==id);});},
  addFolder(name){const n=String(name||'').trim().slice(0,60);if(!n)return false;return edit(v=>{if(!v.folders.includes(n))v.folders.push(n);});},
  move(id,folder){return edit(v=>{const m=find(v,id);if(!m)return false;m.folder=String(folder||'');});},
  save(m){return edit(v=>{const i=v.montages.findIndex(x=>x.id===m.id);if(i<0)return false;v.montages[i]=JSON.parse(JSON.stringify(m));});},
  get(id){return find(read(),id)||null;}};
}
export function newAnalysis(kind,fields={}){return {id:uid('q'),kind,name:fields.name||'Análisis',code:fields.code||'',params:fields.params||null,savedId:fields.savedId||'',ask:!!fields.ask,clip:{...defaultClip(),...(fields.clip||{})},src:fields.src||'',caption:fields.caption||''};}
export function montageAction(m,action,index){
 const a=m.analyses;const i=Number(index);if(!(i>=0&&i<a.length))return m;
 if(action==='up'&&i>0)[a[i-1],a[i]]=[a[i],a[i-1]];else if(action==='down'&&i<a.length-1)[a[i+1],a[i]]=[a[i],a[i+1]];
 else if(action==='clone'&&a.length<MAX_MONTAGE_ANALYSES)a.splice(i+1,0,{...JSON.parse(JSON.stringify(a[i])),id:uid('q'),name:a[i].name+' (2)'});
 else if(action==='delete')a.splice(i,1);
 return m;
}
/** Rows of one montage analysis. «Ask when processing» takes the player chosen at the timeline. */
export function analysisRows(a,contacts,{saved=[],asked={}}={}){
 if(a.kind==='free')return freeSearch(contacts,a.code).rows||[];
 let params=a.kind==='saved'?saved.find(x=>x.id===a.savedId)?.params:a.params;if(!params)return [];
 if(a.ask&&asked[a.id]!==undefined)params={...params,players:'list',playerList:[Number(asked[a.id])]};
 return advancedSearch(contacts,params).rows;
}
/** Timeline (pp. 145–146): codes of every analysis in order, with the user's edits. */
export function buildTimeline(m,contacts,opts={}){
 const t=m.timeline||{};const off=new Set(t.off||[]);const items=[];
 m.analyses.forEach((a,ai)=>{
  if(a.kind==='video'||a.kind==='image'){items.push({id:a.id+'|media',analysis:a.id,analysisIndex:ai,media:a.kind,label:a.name,src:a.src,caption:a.caption});return;}
  for(const r of analysisRows(a,contacts,opts)){const id=a.id+'|'+r.matchId+'|'+r.key;const e=t.edits?.[id]||{};
   items.push({...r,id,analysis:a.id,analysisIndex:ai,clip:a.clip,hidden:!!e.hidden,slow:!!e.slow,star:!!e.star,text:e.text||'',startDelta:Number(e.startDelta)||0,endDelta:Number(e.endDelta)||0});}
  for(const c of t.clones?.filter(x=>x.analysis===a.id)||[]){const base=items.find(x=>x.id===c.of);if(base)items.push({...base,id:c.id,clone:true});}
 });
 const order=t.order||[];const pos=new Map(order.map((id,i)=>[id,i]));
 const kept=items.filter(x=>!off.has(x.analysis));
 kept.sort((x,y)=>(pos.has(x.id)&&pos.has(y.id))?pos.get(x.id)-pos.get(y.id):x.analysisIndex-y.analysisIndex);
 return {items:kept,analyses:m.analyses.map(a=>({id:a.id,name:a.name,on:!off.has(a.id)}))};
}
export function timelineEdit(m,id,change){m.timeline=m.timeline||{};m.timeline.edits=m.timeline.edits||{};m.timeline.edits[id]={...(m.timeline.edits[id]||{}),...change};return m;}
export function timelineMove(m,ids,id,delta){const order=ids.slice();const i=order.indexOf(id);const j=i+delta;if(i<0||j<0||j>=order.length)return m;[order[i],order[j]]=[order[j],order[i]];m.timeline={...(m.timeline||{}),order};return m;}
export function timelineClone(m,item){m.timeline=m.timeline||{};m.timeline.clones=m.timeline.clones||[];const base=item.clone?m.timeline.clones.find(c=>c.id===item.id)?.of||item.id:item.id;m.timeline.clones.push({id:base+'#'+Date.now().toString(36),of:base,analysis:item.analysis});return m;}
export function toggleAnalysis(m,id){m.timeline=m.timeline||{};const off=new Set(m.timeline.off||[]);if(off.has(id))off.delete(id);else off.add(id);m.timeline.off=[...off];return m;}
/** Segments for the video exporter: only shown codes of one match with a synchronised video. */
export function timelineSegments(items,matchId,rangeOf,sourceKey){
 const out=[];let skipped=0;
 for(const it of items){if(it.media||it.hidden||it.matchId!==String(matchId)){if(!it.media&&!it.hidden)skipped++;continue;}
  const r=clipRange(it,it.clip,rangeOf);if(!r){skipped++;continue;}
  const start=Math.max(0,r.start+it.startDelta),end=r.end+it.endDelta;if(end-start<.15){skipped++;continue;}
  out.push({kind:'action',ref:it.key,label:(it.star?'★ ':'')+it.code,start,end,rate:it.slow?.5:1,caption:it.text||'',annotations:[],sourceKey,sourceMatchId:String(matchId)});}
 return {segments:out,skipped};
}
export {GRADES};
