/* Pure timeline projection; source timestamps are never invented. */
export function clipTime(x){const n=Number(x);if(!Number.isFinite(n)||n<0)return '--:--';const s=Math.floor(n);return (Math.floor(s/3600)?String(Math.floor(s/3600)).padStart(2,'0')+':':'')+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
export function normalizeMarkers(rows,rangeForRow){
  if(!Array.isArray(rows))return [];
  const result=[],seen=new Set(),skills={S:'saque',R:'recepcion',E:'colocacion',A:'ataque',B:'bloqueo',D:'defensa',F:'freeball',C:'cobertura'};
  for(const row of rows){
   if(!row||row.key==null||seen.has(String(row.key)))continue;
   let range;try{range=rangeForRow(row)}catch(_){continue}
   if(!range)continue;
   const raw=row.type==='rally'?range.start:(range.center??range.start);
   if(typeof raw!=='number'&&(typeof raw!=='string'||!raw.trim()))continue;
   const sec=Number(raw);
   if(!Number.isFinite(sec)||sec<0)continue;
   const type=row.type==='rally'?'rally':Object.hasOwn(skills,row.skill)?skills[row.skill]:'accion';
   seen.add(String(row.key));
   result.push({key:String(row.key),time:sec,type,label:String(row.label??'').replace(/\s+/g,' ').trim()||'Jugada'});
  }
  return result.sort((a,b)=>a.time-b.time);
 }
/* Preserve buttons and keyboard focus when an unchanged projection arrives. */
export function createVideoTimelineRevision(){
 let previous=null;
 return function renderIfChanged(rail,list,filter,items,render,scope=null){
  const signature=JSON.stringify([filter,items,scope]);
  if(previous?.signature===signature&&previous.rail===rail&&previous.list===list)return false;
  render();previous={rail,list,signature};return true;
 };
}
