import {validateCompoundProfile} from './compound-profile.mjs';
import {terminalSide,validatePointEffects,pointEffectsDefaults} from './point-effects.mjs';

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
export function verificationRules(profile,effects){
 const clean=validateCompoundProfile(profile);
 // An invalid stored table falls back to the defaults for this read-only check.
 const table=validatePointEffects(effects)||pointEffectsDefaults();
 return Object.freeze({
  terminal:a=>terminalSide(table,a),
  // null means disabled/unavailable, not a request for the old defaults.
  complement:(skill,grade)=>clean?.[skill]?.[grade]??null,
  profileAvailable:!!clean,
  contactIssues(r,a,previous){
   const issues=[],warn=(kind,message)=>issues.push({kind,message});
   const pos=position(r,a);
   if(a.skill==='S'&&pos!==null&&pos!==1)warn('lineup',`Sacador registrado en P${pos}; comprueba la posición P1 histórica.`);
   if(a.skill==='B'&&[1,5,6].includes(pos))warn('lineup',`Bloqueo registrado a un zaguero en P${pos}; revisa la jugada y su codificación.`);
   if(previous?.skill==='S'&&a.skill==='R'&&side(previous.team)&&side(a.team)&&previous.team!==a.team){
    const s=explicitServeType(previous),rc=explicitServeType(a);
    if(s&&rc&&s!==rc)warn('linked',`Tipo de saque ${s} y recepción ${rc} no coinciden; comprueba los códigos relacionados.`);
   }
   return issues;
  }
 });
}
