import {normalizationDefaults,validateNormalization} from './code-normalization.mjs';
import {serveModes} from './automatic-serve.mjs';
import {defaults,SKILLS,GRADES,typesFor} from './pro-draft.mjs';
import {compoundDefaults,validateCompoundProfile} from './compound-profile.mjs';
import {pointEffectsDefaults,validatePointEffects} from './point-effects.mjs';

// Local profiles remain available until the analyst explicitly shares one.
// The shared profile is a single team-scoped record in the existing club snapshot.
export const SHARED_PROFILE_FIELD='scoutingSettingsProfiles';
const SHARED_PROFILE_ID=1;
export const SETTINGS_SCHEMA='vc-scouting-settings/1';
export const regulationDefaults=()=>({
 indoor:{court:6,roster:14,substitutions:6,sets:5,points:25,decider:15,invert:false},
 beach:{court:2,roster:2,sets:3,points:21,decider:15}
});
export const syncDefaults=()=>({key:'F12',advance:true,enabled:true,serveAttack:3,attackGap:3.2,endGap:3,custom:false,setGap:0});
// DV4 §2.5.3 (p. 29) and §2.5.7 (p. 32): defaults as shown in the handbook windows.
export const advancedDefaults=()=>({autoLineup:false,lineupMode:'ask',extensions:true,extensionKey:'ctrlspace',extensionOther:'F2'});
export const verificationDefaults=()=>({point:true,receptionSlash:false,attackZone:false,block:true,score:true,combination:true,liberoServe:false,automatic:true});
export const settingsDefaults=()=>({schema:SETTINGS_SCHEMA,draft:defaults(),compound:compoundDefaults(),automaticServe:'off',automaticSet:false,automaticSubstitution:false,normalization:normalizationDefaults(),pointEffects:pointEffectsDefaults(),regulation:regulationDefaults(),sync:syncDefaults(),advanced:advancedDefaults(),verification:verificationDefaults()});
export function validateAdvanced(value=advancedDefaults()){
 const clean=advancedDefaults();
 if(!value||typeof value!=='object')return null;
 for(const key of Object.keys(clean)){const v=value[key];if(typeof v!==typeof clean[key])return null;clean[key]=v;}
 if(!['ask','manual'].includes(clean.lineupMode)||!['ctrlspace','popup','other'].includes(clean.extensionKey)||!/^F([1-9]|1[012])$/.test(clean.extensionOther))return null;
 return clean;
}
export function validateVerification(value=verificationDefaults()){
 const clean=verificationDefaults();
 if(!value||typeof value!=='object')return null;
 for(const key of Object.keys(clean)){if(typeof value[key]!=='boolean')return null;clean[key]=value[key];}
 return clean;
}

export function validateRegulation(value=regulationDefaults()){
 const clean=regulationDefaults();
 for(const [mode,fields] of Object.entries(clean)){
  for(const key of Object.keys(fields)){
   const n=value?.[mode]?.[key];
   if(key==='invert'?typeof n!=='boolean':!Number.isInteger(n)||n<(key==='substitutions'?0:1)||n>99)return null;
   fields[key]=n;
  }
  if(fields.court>fields.roster||fields.sets%2===0)return null;
 }
 return clean;
}
export function validateSync(value=syncDefaults()){
 const clean=syncDefaults();
 for(const key of Object.keys(clean)){
  const v=value?.[key];
  if(typeof v!==typeof clean[key])return null;
  if(typeof v==='number'&&(!Number.isFinite(v)||v<0||v>60))return null;
  clean[key]=v;
 }
 if(!/^F([1-9]|1[012])$/.test(clean.key)||!clean.serveAttack||!clean.attackGap)return null;
 if(clean.custom&&clean.setGap>Math.min(clean.serveAttack,clean.attackGap))return null;
 return clean;
}
export function validateSettings(value){
 if(value?.schema!==SETTINGS_SCHEMA||!SKILLS.includes(value.draft?.skill))return null;
 const bySkill={};
 for(const skill of SKILLS){const row=value.draft?.bySkill?.[skill];if(!typesFor(skill).includes(row?.type)||!GRADES.includes(row?.grade))return null;bySkill[skill]={type:row.type,grade:row.grade};}
 const compound=validateCompoundProfile(value.compound);if(!compound)return null;
 const automaticServe=value.automaticServe===undefined?'off':value.automaticServe;if(!serveModes.includes(automaticServe))return null;
 const automaticSet=value.automaticSet===undefined?false:value.automaticSet;if(typeof automaticSet!=='boolean')return null;
 const automaticSubstitution=value.automaticSubstitution===undefined?false:value.automaticSubstitution;if(typeof automaticSubstitution!=='boolean')return null;
 const normalization=validateNormalization(value.normalization);if(!normalization)return null;
 // Profiles saved before V21.27.3 have no table: they read as the defaults.
 const pointEffects=validatePointEffects(value.pointEffects);if(!pointEffects)return null;
 const regulation=validateRegulation(value.regulation),sync=validateSync(value.sync);
 const advanced=validateAdvanced(value.advanced),verification=validateVerification(value.verification);
 if(!regulation||!sync||!advanced||!verification)return null;
 return {schema:SETTINGS_SCHEMA,draft:{skill:value.draft.skill,bySkill},compound,automaticServe,automaticSet,automaticSubstitution,normalization,pointEffects,regulation,sync,advanced,verification};
}
export function settingsKey(team){
 if(typeof team!=='string'||!team.trim()||team.length>200||team==='equipo')return null;
 try{return 'vc2175.scouting-settings.'+encodeURIComponent(team);}catch{return null;}
}
export function createSharedScoutingSettings(win){
 const teamState=team=>{const state=win.VC_V1917_TEAM_STATE?.();return state&&Object.hasOwn(state,team)?state[team]:null;};
 const accountId=()=>win.VC_V962_CLOUD_EFFICIENT?.getAccountId?.()||'';
 function read(team){
  const state=teamState(team);if(!state||!Object.hasOwn(state,SHARED_PROFILE_FIELD))return null;
  const rows=state[SHARED_PROFILE_FIELD];
  if(Array.isArray(rows)&&rows.length===0)return null;
  if(!Array.isArray(rows)||rows.length!==1||rows[0]?.id!==SHARED_PROFILE_ID||typeof rows[0].ownerAccount!=='string'||!rows[0].ownerAccount)return {error:'Perfil compartido inválido. Revisa la copia del equipo.',shared:true};
  if(accountId()&&rows[0].ownerAccount!==accountId())return {error:'El perfil compartido corresponde a otra cuenta. Comprueba Nube.',shared:true};
  const profile=validateSettings(rows[0].profile);if(!profile)return {error:'Perfil compartido inválido. Revisa la copia del equipo.',shared:true};
  return {profile,token:'shared:'+JSON.stringify([rows[0].ownerAccount,profile]),shared:true};
 }
 function save(team,profile){
  const cloud=win.VC_V962_CLOUD_EFFICIENT,diag=cloud?.diagnostics?.(),account=accountId();
  if(!account||!diag?.connected||diag.syncing||diag.pendingAccountMismatch||diag.blockedReason||diag.lastSyncError||!diag.durableJournalLoaded||diag.dirty||!diag.validationReady||win.VC_SYNC_RECEIVING_CLOUD===true)return {error:'Comprueba la nube de esta cuenta y espera a que termine la sincronización antes de compartir el perfil.'};
  if(typeof win.guardarEstadoLocalSinCloud!=='function'||typeof cloud.markDirty!=='function')return {error:'El guardado protegido no está disponible.'};
  const state=teamState(team),clean=validateSettings(profile);if(!state||!clean)return {error:'Equipo o perfil inválido.'};
  const prior=read(team);if(prior?.error)return prior;
  const token='shared:'+JSON.stringify([account,clean]);
  if(prior?.token===token)return {...prior,unchanged:true};
  const previous=state[SHARED_PROFILE_FIELD];state[SHARED_PROFILE_FIELD]=[{id:SHARED_PROFILE_ID,ownerAccount:account,profile:clean}];
  try{win.guardarEstadoLocalSinCloud();}
  catch{if(previous===undefined)delete state[SHARED_PROFILE_FIELD];else state[SHARED_PROFILE_FIELD]=previous;return {error:'No se pudo confirmar el guardado local del perfil compartido.'};}
  try{if(cloud.markDirty('scouting-settings')!==true)throw Error();}
  catch{return {error:'Perfil guardado localmente, pero no se pudo programar la subida. Comprueba Nube antes de continuar.'};}
  return {profile:clean,token,shared:true};
 }
 return Object.freeze({read,save});
}
export function createScoutingSettings(storage,sharedStore=null){
 function read(team){
  const key=settingsKey(team);if(!key)return {profile:settingsDefaults(),error:'Selecciona un equipo identificado.'};
  const shared=sharedStore?.read(team);if(shared)return {...shared,profile:shared.profile||settingsDefaults()};
  try{const store=storage();if(!store)throw Error();const raw=store.getItem(key);if(raw===null)return {profile:settingsDefaults(),token:null};
   if(typeof raw!=='string'||raw.length>20000)throw Error('invalid');const profile=validateSettings(JSON.parse(raw));if(!profile)throw Error('invalid');return {profile,token:raw};
  }catch{return {profile:settingsDefaults(),error:'Preferencias locales no disponibles o inválidas. No se sobrescribirán.'};}
 }
 function save(team,value,expected,{share=false}={}){
  const clean=validateSettings(value),key=settingsKey(team);if(!clean||!key)return {error:'Perfil o equipo inválido.'};
  const current=read(team);if(current.error)return {error:current.error};if(current.token!==expected)return {error:'El perfil ha cambiado en otra ventana o dispositivo. Cierra y vuelve a abrir los ajustes.'};
  if(current.shared||share){if(!sharedStore)return {error:'El guardado compartido no está disponible.'};return sharedStore.save(team,clean);}
  try{const raw=JSON.stringify(clean);const store=storage();if(!store)throw Error();store.setItem(key,raw);if(store.getItem(key)!==raw)throw Error();return {profile:clean,token:raw};}
  catch{return {error:'No se pudo confirmar el guardado local.'};}
 }
 return Object.freeze({read,save});
}
