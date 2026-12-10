import {normalizationDefaults,validateNormalization} from './code-normalization.mjs';
import {serveModes} from './automatic-serve.mjs';
import {defaults,SKILLS,GRADES,typesFor} from './pro-draft.mjs';
import {compoundDefaults,validateCompoundProfile} from './compound-profile.mjs';

// Device-local analyst preferences, never part of a match or cloud snapshot.
export const SETTINGS_SCHEMA='vc-scouting-settings/1';
export const settingsDefaults=()=>({schema:SETTINGS_SCHEMA,draft:defaults(),compound:compoundDefaults(),automaticServe:'off',automaticSet:false,automaticSubstitution:false,normalization:normalizationDefaults()});
export function validateSettings(value){
 if(value?.schema!==SETTINGS_SCHEMA||!SKILLS.includes(value.draft?.skill))return null;
 const bySkill={};
 for(const skill of SKILLS){const row=value.draft?.bySkill?.[skill];if(!typesFor(skill).includes(row?.type)||!GRADES.includes(row?.grade))return null;bySkill[skill]={type:row.type,grade:row.grade};}
 const compound=validateCompoundProfile(value.compound);if(!compound)return null;
 const automaticServe=value.automaticServe===undefined?'off':value.automaticServe;if(!serveModes.includes(automaticServe))return null;
 const automaticSet=value.automaticSet===undefined?false:value.automaticSet;if(typeof automaticSet!=='boolean')return null;
 const automaticSubstitution=value.automaticSubstitution===undefined?false:value.automaticSubstitution;if(typeof automaticSubstitution!=='boolean')return null;
 const normalization=validateNormalization(value.normalization);if(!normalization)return null;
 return {schema:SETTINGS_SCHEMA,draft:{skill:value.draft.skill,bySkill},compound,automaticServe,automaticSet,automaticSubstitution,normalization};
}
export function settingsKey(team){
 if(typeof team!=='string'||!team.trim()||team.length>200||team==='equipo')return null;
 try{return 'vc2175.scouting-settings.'+encodeURIComponent(team);}catch{return null;}
}
export function createScoutingSettings(storage){
 function read(team){
  const key=settingsKey(team);if(!key)return {profile:settingsDefaults(),error:'Selecciona un equipo identificado.'};
  try{const store=storage();if(!store)throw Error();const raw=store.getItem(key);if(raw===null)return {profile:settingsDefaults(),token:null};
   if(typeof raw!=='string'||raw.length>20000)throw Error('invalid');const profile=validateSettings(JSON.parse(raw));if(!profile)throw Error('invalid');return {profile,token:raw};
  }catch{return {profile:settingsDefaults(),error:'Preferencias locales no disponibles o inválidas. No se sobrescribirán.'};}
 }
 function save(team,value,expected){
  const clean=validateSettings(value),key=settingsKey(team);if(!clean||!key)return {error:'Perfil o equipo inválido.'};
  const current=read(team);if(current.error)return {error:current.error};if(current.token!==expected)return {error:'El perfil ha cambiado en otra ventana. Cierra y vuelve a abrir los ajustes.'};
  try{const raw=JSON.stringify(clean);const store=storage();if(!store)throw Error();store.setItem(key,raw);if(store.getItem(key)!==raw)throw Error();return {profile:clean,token:raw};}
  catch{return {error:'No se pudo confirmar el guardado local.'};}
 }
 return Object.freeze({read,save});
}
