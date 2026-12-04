/* V20.7.61 — Read-only training session planning and historical normalization.
 * Preserve native coercion, section priority, plan identity and tie semantics. */
export type Section='activacion'|'tecnica'|'especifico'|'aplicado'|'juego';
export interface Exercise {readonly id?:unknown;readonly tiempo?:unknown;readonly tipo?:unknown;readonly fase?:unknown;}
export interface Plan {readonly id?:unknown;readonly realizado?:unknown;readonly fecha?:unknown;readonly objetivo?:unknown;readonly ejercicios?:readonly Exercise[]|null;}
export type Notes=Readonly<Record<string,unknown>>;
export type Fundamentals<T>=(exercise:T)=>readonly string[];
export function naturalSection<T extends Exercise>(e:T,fundamentals:Fundamentals<T>):Section{
 const fs=fundamentals(e),t=(e&&e.tipo)||'',fase=String((e&&e.fase)||'');
 if(fase==='Calentamiento')return 'activacion';
 if(t==='Analítico'||fs.includes('Control'))return 'tecnica';
 if(t==='Puesta en juego'||t==='Juego reducido')return 'aplicado';
 if(t==='Juego')return 'juego';
 return 'especifico';
}
export function normalizeSection<T extends Exercise>(slug:unknown,e:T,aliases:Readonly<Record<string,string>>,sections:Readonly<Record<string,unknown>>,fundamentals:Fundamentals<T>):string{
 const limpio=aliases[String(slug||'')]||'';
 if(limpio&&sections[limpio])return limpio;
 return naturalSection(e||({} as T),fundamentals);
}
export function combineNotes(...parts:unknown[]):string{
 return parts.map(x=>String(x||'').trim()).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join('\n');
}
export function normalizeNotes(notes:unknown,warmup:unknown=''):Record<Section,string>{
 const n=notes&&typeof notes==='object'?notes as Notes:{};
 return {activacion:combineNotes(n.activacion,warmup),tecnica:combineNotes(n.tecnica,n.controles,n.analiticos),especifico:combineNotes(n.especifico,n.especificos),aplicado:combineNotes(n.aplicado,n.desarrollo,n.reducidos),juego:combineNotes(n.juego)};
}
export function minutesByFundamental<T extends Exercise>(list:readonly T[]|null|undefined,fundamentals:Fundamentals<T>):Record<string,number>{
 const c:Record<string,number>={};(list||[]).forEach(e=>{const fs=fundamentals(e);if(!fs.length)return;const m=(Number(e.tiempo)||0)/fs.length;fs.forEach(f=>c[f]=(c[f]||0)+m)});return c;
}
export function normalizePlanText(v:unknown):string{return String(v||'').trim().toLowerCase().replace(/\s+/g,' ');}
export function findCompatiblePlan<T extends Plan>(plans:readonly T[],date:unknown,preferredId:unknown,sessionIds:readonly unknown[],objective:unknown):T|null{
 const preferred=preferredId?plans.find(p=>p.id===Number(preferredId)):null;
 if(preferred&&!preferred.realizado)return preferred;
 const candidates=plans.filter(p=>p.fecha===date&&!p.realizado);
 if(candidates.length===1)return candidates[0];
 if(!candidates.length)return null;
 const ids=new Set(sessionIds.map(Number)),obj=normalizePlanText(objective);
 let best:T|null=null,bestPoints=0,tie=false;
 candidates.forEach(p=>{let points=0;const planObj=normalizePlanText(p.objetivo);
  if(obj&&planObj&&obj===planObj)points+=8;
  const planIds=(p.ejercicios||[]).map(e=>Number(e.id)).filter(Boolean);
  planIds.forEach(id=>{if(ids.has(id))points+=2});
  if(planIds.length&&ids.size&&planIds.length===ids.size&&planIds.every(id=>ids.has(id)))points+=5;
  if(points>bestPoints){best=p;bestPoints=points;tie=false}else if(points===bestPoints&&points>0){tie=true}
 });
 return bestPoints>0&&!tie?best:null;
}
export function uniqueSessionFundamentals<T>(list:readonly T[]|null|undefined,fundamentals:Fundamentals<T>):string[]{
 const fs:string[]=[];(list||[]).forEach(e=>fundamentals(e).forEach(f=>{if(!fs.includes(f))fs.push(f)}));return fs;
}
