/** DV4 Professional 4.03.13, §§2.5.6, 9.1.4.4. Estimated review positions only. */
export const SMART_TIME_DEFAULTS=Object.freeze({serveAttack:3,attackGap:3.2,setLead:1,endGap:3});
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const side=v=>v==='ours'||v==='opponent';
const rounded=v=>Math.round(v*1000)/1000;
export function validSmartTimeSettings(p){return !!p&&Object.keys(SMART_TIME_DEFAULTS).every(k=>finite(p[k])&&p[k]>=0&&p[k]<=60)&&p.serveAttack>0&&p.attackGap>0&&p.setLead<=Math.min(p.serveAttack,p.attackGap);}
export function estimateSmartTime(actions,anchor,duration,p=SMART_TIME_DEFAULTS){
 const fail=error=>({error,rows:[],end:null});
 if(!validSmartTimeSettings(p))return fail('Intervalos inválidos.');
 if(!finite(anchor)||!finite(duration)||duration<=0||anchor<0||anchor>duration)return fail('Referencia de vídeo inválida.');
 if(!Array.isArray(actions)||!actions.length||actions[0]?.skill!=='S'||!side(actions[0].team))return fail('Se necesita un rally con saque inicial identificado.');
 if(actions.some(a=>!a||!side(a.team)||!['S','R','A','B','D','E','F'].includes(a.skill)))return fail('Hay contactos sin fundamento o equipo reconocido.');
 const rows=actions.map((a,index)=>({index,skill:a.skill,team:a.team,code:String(a.dvInputCode||a.code||a.raw||a.skill),time:null,provenance:'estimated'}));
 let lastHit=0,pendingSet=null;rows[0].time=anchor;rows[0].provenance='manual-anchor';
 for(let i=1;i<actions.length;i++){
  const a=actions[i],prev=actions[i-1],hit=actions[lastHit],r=rows[i];
  if(a.skill==='S')return fail('Más de un saque en el mismo rally.');
  if(a.skill==='R'){
   if(i!==1||hit.skill!=='S'||a.team===hit.team)return fail('Recepción no asociable al saque inicial.');
   r.time=anchor;
  }else if(a.skill==='E'){
   if(pendingSet!==null||!['R','D','F','B'].includes(prev.skill)||prev.team!==a.team)return fail('Colocación sin secuencia previa identificable.');
   pendingSet=i;
  }else if(a.skill==='A'||a.skill==='F'){
   if(pendingSet!==null&&(pendingSet!==i-1||actions[pendingSet].team!==a.team))return fail('Colocación no asociable al ataque siguiente.');
   if(hit.skill==='S'&&a.team===hit.team)return fail('Primer ataque del equipo sacador: secuencia incompleta.');
   r.time=rounded(rows[lastHit].time+(hit.skill==='S'?p.serveAttack:p.attackGap));
   if(pendingSet!==null){
    const prior=rows[pendingSet-1];
    const custom=p.setGap!==undefined&&['R','D'].includes(prior.skill);
    if(custom&&(!finite(p.setGap)||p.setGap<0))return fail('Intervalo de colocación inválido.');
    rows[pendingSet].time=rounded(custom?prior.time+p.setGap:r.time-p.setLead);
    pendingSet=null;
   }
   lastHit=i;
  }else if(a.skill==='B'||a.skill==='D'){
   if(pendingSet!==null||!['A','F'].includes(hit.skill)||a.team===hit.team||!['A','F','B'].includes(prev.skill))return fail('Bloqueo o defensa sin ataque contrario identificable.');
   r.time=rows[lastHit].time;
  }
 }
 if(pendingSet!==null)return fail('Colocación final sin ataque asociado.');
 if(rows.some((r,i)=>!finite(r.time)||r.time<anchor||r.time>duration||(i>0&&r.time<rows[i-1].time)))return fail('Estimaciones fuera de orden o de la duración del vídeo.');
 // The manual specifies the end gap after a final attack/block, not after arbitrary contacts.
 const last=rows.at(-1),end=['A','B'].includes(last.skill)?rounded(last.time+p.endGap):null;
 if(end!==null&&end>duration)return fail('El final estimado queda fuera del vídeo.');
 return {rows,end,error:null};
}
