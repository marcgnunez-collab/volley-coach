/* V21.56.0 — From the match to the training. Pure: no DOM, storage or network.
 * Measures what failed in the closed rallies of one match and ranks the exercises
 * of the coach's own library for each failure. */
export type FocusSkill='R'|'S'|'A'|'B'|'D'|'E'|'K1';
interface Contact {readonly team:unknown;readonly skill:unknown;readonly evaluation:unknown;}
interface Rally {readonly closed:boolean;readonly winner:unknown;readonly serving:unknown;readonly ownRotation:number|null;readonly contacts:readonly Contact[];}
export interface FocusMatch {readonly rallies:readonly Rally[];}
interface Tally {failed:number;total:number;}
export interface MatchFocus extends Tally {
 readonly skill:FocusSkill;readonly fundamentals:readonly string[];
 /** Rotation that concentrates the failures, when one clearly does. */
 readonly rotation:({number:number}&Tally)|null;
 readonly previousPct:number|null;
}
/** `accepted` is the share of failures considered normal; only the excess is reported. */
const RULES:readonly {skill:Exclude<FocusSkill,'K1'>;fundamental:string;failures:string;accepted:number}[]=[
 {skill:'R',fundamental:'Recepción',failures:'=/-',accepted:.3},
 {skill:'S',fundamental:'Saque',failures:'=',accepted:.15},
 {skill:'A',fundamental:'Ataque',failures:'=/',accepted:.25},
 {skill:'B',fundamental:'Bloqueo',failures:'=/',accepted:.35},
 {skill:'D',fundamental:'Defensa',failures:'=',accepted:.35},
 {skill:'E',fundamental:'Colocación',failures:'=-',accepted:.15}
];
const MIN_CONTACTS=10,MIN_ROTATION=6,ROTATION_GAP=.15,SIDEOUT_LOST=.6,MAX_FOCUS=3;
const rate=(t:Tally)=>t.total?t.failed/t.total:0;
const ROTATIONS=[1,2,3,4,5,6];
function tally(match:FocusMatch,measure:(r:Rally,add:(failed:boolean)=>void)=>void){
 const all:Tally={failed:0,total:0},byRotation=ROTATIONS.map(number=>({number,failed:0,total:0}));
 for(const r of match.rallies){
  if(!r.closed)continue;
  const rotation=r.ownRotation?byRotation[r.ownRotation-1]:undefined;
  measure(r,failed=>{for(const t of rotation?[all,rotation]:[all]){t.total++;if(failed)t.failed++;}});
 }
 return {all,byRotation};
}
function skillTally(match:FocusMatch,skill:string,failures:string){
 return tally(match,(r,add)=>{for(const c of r.contacts)
  if(c.team==='ours'&&c.skill===skill&&typeof c.evaluation==='string'&&c.evaluation)add(failures.includes(c.evaluation));});
}
/** The rotation clearly worse than the whole match, by balls lost above it. */
function worstRotation({all,byRotation}:ReturnType<typeof tally>,floor:number){
 const excess=(t:Tally)=>t.failed-rate(all)*t.total;
 return byRotation.filter(t=>t.total>=MIN_ROTATION&&rate(t)>=floor&&rate(t)>=rate(all)+ROTATION_GAP)
  .sort((a,b)=>excess(b)-excess(a))[0]??null;
}
export function findMatchFocus(match:FocusMatch,previous:readonly FocusMatch[]=[]):MatchFocus[]{
 const found:(MatchFocus&{excess:number})[]=[];
 for(const {skill,fundamental,failures,accepted} of RULES){
  const counts=skillTally(match,skill,failures),{all}=counts;
  if(all.total<MIN_CONTACTS)continue;
  const rotation=worstRotation(counts,accepted);
  const excess=Math.max(all.failed-accepted*all.total,rotation?rotation.failed-accepted*rotation.total:0);
  if(excess<1)continue;
  const before=previous.map(m=>skillTally(m,skill,failures).all).reduce((a,b)=>({failed:a.failed+b.failed,total:a.total+b.total}),{failed:0,total:0});
  found.push({skill,fundamentals:[fundamental],...all,rotation,excess,
   previousPct:before.total>=MIN_CONTACTS?Math.round(100*rate(before)):null});
 }
 const sideOut=tally(match,(r,add)=>{if(r.serving==='opponent'&&(r.winner==='ours'||r.winner==='opponent'))add(r.winner!=='ours');});
 const lost=worstRotation(sideOut,SIDEOUT_LOST);
 if(lost&&!found.some(f=>f.skill==='R'&&f.rotation?.number===lost.number))
  found.push({skill:'K1',fundamentals:['Recepción','Ataque'],...sideOut.all,rotation:lost,previousPct:null,excess:lost.failed-rate(sideOut.all)*lost.total});
 return found.sort((a,b)=>b.excess-a.excess).slice(0,MAX_FOCUS).map(({excess:_excess,...focus})=>focus);
}

export interface FocusExercise {readonly id:number;readonly nombre?:string;readonly objetivo?:string;readonly tiempo?:unknown;readonly tipo?:string;readonly fase?:string;readonly fundamentos?:readonly string[];readonly fundamento?:string;readonly favorito?:unknown;readonly vc187SessionCopy?:unknown;}
export type FocusSection='tecnica'|'especifico'|'aplicado'|'juego';
export interface FocusStage {readonly section:FocusSection;readonly options:readonly FocusExercise[];}
const STAGES:readonly {section:FocusSection;types:readonly string[]}[]=[
 {section:'tecnica',types:['Analítico']},
 {section:'aplicado',types:['Puesta en juego','Juego reducido']},
 {section:'juego',types:['Juego']}
];
const MAX_OPTIONS=5;
const fundamentalsOf=(e:FocusExercise):readonly string[]=>e.fundamentos?.length?e.fundamentos:e.fundamento?[e.fundamento]:[];
/** One list of stages per failure: first option is the proposal, the rest are «Otro». */
export function suggestExercises(library:readonly FocusExercise[],focuses:readonly Pick<MatchFocus,'fundamentals'>[],recent:ReadonlySet<number>=new Set()):FocusStage[][]{
 const used=new Set<number>();
 return focuses.map(({fundamentals})=>STAGES.flatMap(({section,types})=>{
  const score=(e:FocusExercise)=>{const fs=fundamentalsOf(e);
   return (recent.has(e.id)?-100:0)+10*fundamentals.filter(f=>fs.includes(f)).length+(fundamentals.includes(fs[0])?4:0)+(e.favorito?2:0);};
  const options=library.filter(e=>!used.has(e.id)&&!e.vc187SessionCopy&&e.fase!=='Calentamiento'&&types.includes(e.tipo??'')&&fundamentalsOf(e).some(f=>fundamentals.includes(f)))
   .map(e=>({e,points:score(e)})).sort((a,b)=>b.points-a.points).slice(0,MAX_OPTIONS).map(x=>x.e);
  options.forEach(e=>used.add(e.id));
  return options.length?[{section,options}]:[];
 }));
}

interface PlanExercise {readonly id:number;readonly tiempo?:unknown;}
export interface FocusPlan {objetivo?:string;ejercicios?:readonly PlanExercise[];seccionesEjercicios?:Readonly<Record<string,string>>;}
/** Copy of a saved training with the chosen exercises at the end. */
export function addToPlan<T extends FocusPlan>(plan:T,chosen:readonly {exercise:PlanExercise;section:string}[],objective:string,now:string){
 const current=plan.ejercicios??[],fresh=chosen.filter(c=>!current.some(e=>e.id===c.exercise.id));
 const ejercicios=[...current,...fresh.map(c=>c.exercise)];
 return {...plan,objetivo:plan.objetivo||objective,ejercicios,
  seccionesEjercicios:{...plan.seccionesEjercicios,...Object.fromEntries(fresh.map(c=>[String(c.exercise.id),c.section]))},
  duracion:ejercicios.reduce((sum,e)=>sum+(Number(e.tiempo)||0),0),updatedAt:now};
}
