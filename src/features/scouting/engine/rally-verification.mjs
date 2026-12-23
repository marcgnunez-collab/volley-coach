import {validateCompoundProfile} from './compound-profile.mjs';
import {terminalSide,validatePointEffects,pointEffectsDefaults} from './point-effects.mjs';
import {validateVerification,verificationDefaults} from './scouting-settings.mjs';

// Read-only DV4 2.5.7 / 4.5.3 checks. No inferred positions, grades or writes.
const positions=['p1','p2','p3','p4','p5','p6'];
const side=v=>v==='ours'||v==='opponent';
const text=v=>String(v??'').trim();
const number=v=>/^(?:0?[1-9]|[1-9][0-9])$/.test(text(v))?Number(v):null;
function position(r,a){
 if(!side(a?.team))return null;
 const lineup=r?.lineupBefore?.[a.team];
 const slots=positions.map(p=>text(lineup?.[p]));
 if(a.team==='ours'){
  const id=text(a.playerId);if(!id||!slots.every(Boolean)||new Set(slots).size!==6)return null;
  const i=slots.indexOf(id);return i<0?null:i+1;
 }
 const nums=slots.map(x=>number(x.match(/^#?\s*(\d{1,2})(?:\s.*)?$/)?.[1]));
 const n=number(a.playerNumberSnapshot);
 if(n===null||nums.includes(null)||new Set(nums).size!==6)return null;
 const i=nums.indexOf(n);return i<0?null:i+1;
}
function explicitServeType(a){
 const m=text(a?.dvInputCode).match(/^([*a])\d{1,2}([SR])([HMQ])[#+!\-/=]/i);
 return m&&m[2].toUpperCase()===a.skill&&m[3].toUpperCase()===a.dvHitType&&((m[1]==='*')===(a.team==='ours'))?a.dvHitType:null;
}
// Issue kinds each DV4 p. 32 check box controls inside the rally audit.
const filteredKinds={point:['result'],score:['score']};
/** prefs: the «Verificación de datos» check boxes (DV4 p. 32).
 * context.combinations(team) → catalogue rows of that side, context.liberos → own libero ids. */
export function verificationRules(profile,effects,prefs,context={}){
 const clean=validateCompoundProfile(profile);
 // An invalid stored table falls back to the defaults for this read-only check.
 const table=validatePointEffects(effects)||pointEffectsDefaults();
 const on=validateVerification(prefs??verificationDefaults())||verificationDefaults();
 const dropped=new Set(Object.entries(filteredKinds).flatMap(([k,kinds])=>on[k]?[]:kinds));
 return Object.freeze({
  checks:Object.freeze({...on}),
  automatic:on.automatic,
  accept:issue=>!dropped.has(issue?.kind),
  terminal:a=>on.point?terminalSide(table,a):null,
  // null means disabled/unavailable, not a request for the old defaults.
  complement:(skill,grade)=>clean?.[skill]?.[grade]??null,
  profileAvailable:!!clean,
  contactIssues(r,a,previous){
   const issues=[],warn=(kind,message)=>issues.push({kind,message});
   const pos=position(r,a);
   if(a.skill==='S'&&pos!==null&&pos!==1)warn('lineup',`Sacador registrado en P${pos}; comprueba la posición P1 histórica.`);
   if(on.block&&a.skill==='B'&&[1,5,6].includes(pos))warn('lineup',`Bloqueo registrado a un zaguero en P${pos}; revisa la jugada y su codificación.`);
   // Back-row attackers must take off behind the 3 m line (start zones 1, 6, 5, 7, 8, 9).
   if(on.attackZone&&a.skill==='A'&&[1,5,6].includes(pos)&&['2','3','4'].includes(text(a.startZone).charAt(0)))warn('zone',`Ataque de un zaguero (P${pos}) desde la zona ${text(a.startZone)}; comprueba la zona de ataque.`);
   if(on.combination&&a.skill==='A'&&text(a.attackCombo)&&typeof context.combinations==='function'){
    const rows=context.combinations(a.team);
    if(Array.isArray(rows)&&rows.length){
     const row=rows.find(x=>x.code===text(a.attackCombo).toUpperCase());
     if(!row)warn('combination',`La combinación ${text(a.attackCombo)} no está en la lista de combinaciones de ese equipo.`);
     else if(text(a.startZone)&&text(a.startZone).charAt(0)!==row.zone)warn('combination',`La combinación ${row.code} sale de la zona ${row.zone}, pero el código indica ${text(a.startZone)}.`);
     else if(a.dvHitType&&row.type&&a.dvHitType!==row.type)warn('combination',`La combinación ${row.code} es de tipo ${row.type}, pero el código indica ${a.dvHitType}.`);
    }
   }
   if(!on.liberoServe&&a.skill==='S'&&a.team==='ours'&&text(a.playerId)&&(context.liberos||[]).map(text).includes(text(a.playerId)))warn('lineup','Saque registrado a un líbero; activa «El líbero puede sacar» si tu reglamento lo permite.');
   if(on.receptionSlash&&a.skill==='R'&&a.evaluation==='/'&&terminalSide(table,a)&&terminalSide(table,a)!==a.team){
    const list=Array.isArray(r?.actions)?r.actions:[],next=list[list.indexOf(a)+1];
    if(next&&next.team===a.team)warn('sequence','R/ cuenta como error de recepción, pero el rally sigue con un contacto del mismo equipo.');
   }
   if(previous?.skill==='S'&&a.skill==='R'&&side(previous.team)&&side(a.team)&&previous.team!==a.team){
    const s=explicitServeType(previous),rc=explicitServeType(a);
    if(s&&rc&&s!==rc)warn('linked',`Tipo de saque ${s} y recepción ${rc} no coinciden; comprueba los códigos relacionados.`);
   }
   return issues;
  }
 });
}
