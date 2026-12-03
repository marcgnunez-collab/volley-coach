/** Pure duplicate detection. Prepare each exercise once per search/audit;
 * no persistent cache, so edits and deletions are visible on the next call. */
export interface SimilarExercise {
 readonly id?:unknown; readonly nombre?:unknown; readonly descripcion?:unknown;
 readonly objetivo?:unknown; readonly variantes?:unknown; readonly formato?:unknown;
 readonly material?:unknown; readonly tipo?:unknown;
}
const STOP=new Set('de la el los las un una unos unas y o en con para por del al que se a e es su sus como cada entre desde hasta sobre sin ejercicio jugador jugadores balon balones'.split(' '));
function normalize(v:unknown):string {
 return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
}
function tokens(normalized:string):Set<string>{return new Set(normalized.split(' ').filter(x=>x.length>2&&!STOP.has(x)));}
function intersection<T>(a:ReadonlySet<T>,b:ReadonlySet<T>):number{
 let n=0;for(const x of a.size<=b.size?a:b)if((a.size<=b.size?b:a).has(x))n++;return n;
}
function jaccard(a:ReadonlySet<string>,b:ReadonlySet<string>):number{
 const n=intersection(a,b);return n/(a.size+b.size-n||1);
}
function bigrams(s:string):Map<string,number>{const m=new Map<string,number>();for(let i=0;i<s.length-1;i++){const g=s.slice(i,i+2);m.set(g,(m.get(g)||0)+1);}return m;}
function prepare<T extends SimilarExercise>(row:T,fundamentals:(row:T)=>readonly unknown[]){
 const name=normalize(row.nombre),compact=name.replace(/ /g,'');
 return {row,name,compact,grams:bigrams(compact),nameTokens:tokens(name),
 content:tokens(normalize([row.descripcion,row.objetivo,row.variantes,row.formato,row.material].join(' '))),
 fundamentals:new Set(fundamentals(row))};
}
type Prepared<T extends SimilarExercise>=ReturnType<typeof prepare<T>>;
function score<T extends SimilarExercise>(a:Prepared<T>,b:Prepared<T>):number{
 if(a.name&&a.name===b.name)return 1;
 let dice=0;
 if(a.compact&&a.compact===b.compact)dice=1;
 else if(a.compact.length>=2&&b.compact.length>=2){
  let hits=0;for(const [g,n] of a.grams)hits+=Math.min(n,b.grams.get(g)||0);
  dice=(2*hits)/((a.compact.length-1)+(b.compact.length-1));
 }
 const nombre=Math.max(dice,jaccard(a.nameTokens,b.nameTokens));
 const contenido=jaccard(a.content,b.content);
 const fundamento=intersection(a.fundamentals,b.fundamentals)/Math.max(a.fundamentals.size,b.fundamentals.size,1);
 const tipo=a.row.tipo&&b.row.tipo&&a.row.tipo===b.row.tipo?1:0;
 let value=.48*nombre+.34*contenido+.12*fundamento+.06*tipo;
 if(nombre>.84&&contenido>.28)value=Math.max(value,.76);
 if(nombre>.92)value=Math.max(value,.82);
 if(contenido>.72&&fundamento>.5)value=Math.max(value,.78);
 return Math.min(1,value);
}
export function findSimilarExercises<T extends SimilarExercise>(rows:readonly T[],draft:T,excluded:unknown,fundamentals:(row:T)=>readonly unknown[]):{e:T;score:number}[]{
 const target=prepare(draft,fundamentals);
 return rows.filter(e=>e.id!==excluded).map(e=>({e,score:score(target,prepare(e,fundamentals))})).filter(x=>x.score>=.70).sort((a,b)=>b.score-a.score).slice(0,5);
}
export function auditSimilarExercises<T extends SimilarExercise>(rows:readonly T[],fundamentals:(row:T)=>readonly unknown[]):{a:T;b:T;score:number}[]{
 const prepared=rows.map(e=>prepare(e,fundamentals));
 const pairs:{a:T;b:T;score:number}[]=[];
 for(let i=0;i<prepared.length;i++)for(let j=i+1;j<prepared.length;j++){
  const value=score(prepared[i],prepared[j]);if(value>=.70)pairs.push({a:rows[i],b:rows[j],score:value});
 }
 return pairs.sort((a,b)=>b.score-a.score);
}
