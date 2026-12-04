/* Pure training follow-up calculations; no browser, persistence or network. */
 export const ATTENDANCE=['Sin registrar','Presente','Parcial','Ausencia justificada','Ausencia','Lesionado'];
 export const EXERCISE_STATES=['Pendiente','Hecho','Parcial','No hecho'];
 export const RESULTS=['Pendiente','Sí','Parcialmente','No'];
 export const arr=x=>Array.isArray(x)?x:[];
 export const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 export const clean=(value,max=3000)=>String(value??'').slice(0,max).trim();
 export const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 export const validId=x=>Number.isSafeInteger(Number(x))&&Number(x)>0;
 export function normalizePro(raw){
  const data=obj(raw),goals=obj(data.playerGoals),exercises=obj(data.exerciseStatus);
  return {goal:clean(data.goal,500),success:clean(data.success,900),playerGoals:Object.fromEntries(Object.entries(goals).filter(([id])=>validId(id)).map(([id,value])=>[String(id),clean(value,700)])),
   exerciseStatus:Object.fromEntries(Object.entries(exercises).filter(([id])=>validId(id)).map(([id,entry])=>[String(id),{status:EXERCISE_STATES.includes(entry?.status)?entry.status:'Pendiente',notes:clean(entry?.notes,700)}])),
   evaluation:{result:RESULTS.includes(data.evaluation?.result)?data.evaluation.result:'Pendiente',review:clean(data.evaluation?.review,2000),next:clean(data.evaluation?.next,900)}};
 }
 export function updatePro(raw,field,value,id=''){
  const pro=normalizePro(raw),v=clean(value,field==='review'?2000:900),key=String(id);
  if(field==='goal')pro.goal=v.slice(0,500);
  else if(field==='success')pro.success=v;
  else if(field==='player-goal'&&validId(key))pro.playerGoals[key]=v.slice(0,700);
  else if(field==='exercise-status'&&validId(key))pro.exerciseStatus[key]={...pro.exerciseStatus[key],status:EXERCISE_STATES.includes(v)?v:'Pendiente'};
  else if(field==='exercise-note'&&validId(key))pro.exerciseStatus[key]={...pro.exerciseStatus[key],notes:v.slice(0,700),status:pro.exerciseStatus[key]?.status||'Pendiente'};
  else if(field==='result')pro.evaluation.result=RESULTS.includes(v)?v:'Pendiente';
  else if(field==='review')pro.evaluation.review=v;
  else if(field==='next')pro.evaluation.next=v;
  else return null;
  return pro;
 }
 export function safeVideo(url){try{const u=new URL(String(url||''));return ['https:','http:'].includes(u.protocol)?u.href:''}catch(_){return ''}}
 export function report(exercises,attendance,raw){
  const pro=normalizePro(raw),statuses=arr(attendance).map(x=>String(x?.status||'Sin registrar'));
  const present=statuses.filter(x=>x==='Presente').length,partial=statuses.filter(x=>x==='Parcial').length;
  const exerciseList=arr(exercises).filter(x=>x&&validId(x.id));
  const finished=exerciseList.filter(x=>pro.exerciseStatus[String(x.id)]?.status==='Hecho').length;
  const partialExercises=exerciseList.filter(x=>pro.exerciseStatus[String(x.id)]?.status==='Parcial').length;
  const confirmed=statuses.filter(x=>x!=='Sin registrar').length;
  return {present,partial,confirmed,roster:statuses.length,finished,partialExercises,totalExercises:exerciseList.length,missingExercises:exerciseList.length-finished-partialExercises};
 }
 export function summarizeHistory(history){
  const entries=arr(history).filter(h=>h&&validId(h.id)),ids=new Set();
  let reviewed=0,fullyCompleted=0,attendanceConfirmed=0;
  for(const h of entries){
   if(ids.has(String(h.id)))continue;ids.add(String(h.id));
   const pro=normalizePro(h.trainingPro),r=report(h.ejercicios,h.attendanceStatus,pro);
   if(pro.evaluation.result!=='Pendiente')reviewed++;
   fullyCompleted+=r.finished;attendanceConfirmed+=r.confirmed;
  }
  return {sessions:ids.size,reviewed,fullyCompleted,attendanceConfirmed};
 }
