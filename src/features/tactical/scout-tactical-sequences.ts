/* V20.7.54 · Closed-rally tactical projections; keep original references and
 * native coverage (unknown serving side remains K1; unknown winner is not a win). */
import {wholePercent} from '../../domain/statistical-rates';
export interface TacticalAction {team?:unknown;skill?:unknown;evaluation?:unknown;setTarget?:unknown;attackCombo?:unknown;}
export interface TacticalRally<A extends TacticalAction=TacticalAction>{actions?:readonly A[];servingBefore?:unknown;winner?:unknown;rotationBefore?:unknown;opponentRotationBefore?:unknown;lineupRolesBefore?:Record<string,Record<string,unknown>>;}
export interface TacticalMatch<A extends TacticalAction,R extends TacticalRally<A>> {sets?:readonly {number?:unknown;rallies?:readonly R[]}[];}
export interface TacticalRow<A extends TacticalAction=TacticalAction,R extends TacticalRally<A>=TacticalRally<A>> {set:unknown;rally:number;phase:'K1'|'K2';win:boolean;rotation:number;receptionEval:unknown;setter:string;target:unknown;attackEval:unknown;actions:A[];rallyData:R;}
const list=<T>(v:readonly T[]|undefined|null):readonly T[]=>Array.isArray(v)?v:[];
export function scoutTacticalSequenceRows<A extends TacticalAction,R extends TacticalRally<A>>(m:TacticalMatch<A,R>|null|undefined,team:string,label:(a:A)=>string):TacticalRow<A,R>[] {
 const rows:TacticalRow<A,R>[]=[];
 list(m?.sets).forEach(set=>list(set.rallies).forEach((r,ri)=>{
  const acts=list(r.actions).filter(a=>a.team===team),recep=acts.find(a=>a.skill==='R'),setter=acts.find(a=>a.skill==='E'),attack=acts.find(a=>a.skill==='A');
  rows.push({set:set.number,rally:ri+1,phase:r.servingBefore===team?'K2':'K1',win:r.winner===team,rotation:team==='ours'?Number(r.rotationBefore)||1:Number(r.opponentRotationBefore)||1,receptionEval:recep?.evaluation||'',setter:setter?label(setter):'',target:setter?.setTarget||attack?.attackCombo||'',attackEval:attack?.evaluation||'',actions:acts,rallyData:r});
 }));return rows;
}
export function summarizeTacticalSequences<T extends TacticalRow>(rows:T[]){
 const k1:T[]=[],k2:T[]=[];let k1Won=0,k2Won=0;
 const byReception=['#','+','!','-','/','='].map(ev=>({ev,total:0,won:0,pct:null as number|null}));
 for(const row of rows){if(row.phase==='K1'){k1.push(row);if(row.win)k1Won++;const rec=byReception.find(r=>r.ev===row.receptionEval);if(rec){rec.total++;if(row.win)rec.won++;}}else if(row.phase==='K2'){k2.push(row);if(row.win)k2Won++;}}
 for(const r of byReception)r.pct=wholePercent(r.won,r.total);
 return {rows,k1,k2,k1Won,k2Won,byReception};
}
export function filterTacticalDistribution<T extends TacticalRow>(rows:T[],evalFilter:unknown=''){return rows.filter(x=>x.target&&(!evalFilter||x.receptionEval===evalFilter));}
export function scoutRotationProfiles<T extends TacticalRow>(seq:T[],team:string,positions:readonly string[]){
 return Array.from({length:6},(_,i)=>{const no=i+1,rows=seq.filter(x=>x.rotation===no),sample=rows.find(x=>x.rallyData?.lineupRolesBefore?.[team]);
  const roles=sample?.rallyData?.lineupRolesBefore?.[team]||{},setterPos=positions.find(p=>String(roles[p]||'').toLowerCase().includes('coloc'))||'',setterLine=['p2','p3','p4'].includes(setterPos)?'Delantero':setterPos?'Zaguero':'—',frontAttackers=['p2','p3','p4'].filter(p=>{const r=String(roles[p]||'').toLowerCase();return r&&!r.includes('coloc')&&!r.includes('líbero')&&!r.includes('libero');}).length;
  const targets:Record<string,number>={};rows.forEach(x=>{if(x.target){const t=String(x.target);if(t in Object.prototype)throw Error('Unsupported target');targets[t]=(targets[t]||0)+1;}});const top=Object.entries(targets).sort((a,b)=>b[1]-a[1])[0];
  const k1=rows.filter(x=>x.phase==='K1'),k2=rows.filter(x=>x.phase==='K2');return {no,setterPos,setterLine,frontAttackers,topTarget:top?.[0]||'',topCount:top?.[1]||0,k1Total:k1.length,k1Won:k1.filter(x=>x.win).length,k2Total:k2.length,k2Won:k2.filter(x=>x.win).length};
 });
}
