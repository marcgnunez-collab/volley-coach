import {normalizeDraft} from './pro-draft.mjs';

// DV4 2.5.2: local, opt-in defaults on new, explicitly entered codes only.
export const serveOriginZones=Object.freeze(['1','9','6','7','5']);
// blockInfo (DV4 p. 28 «No Blk Info / 1 Ply Blk / 2 Ply Blk»): players digit of new set codes.
export const blockInfoValues=Object.freeze(['none','1','2']);
// DV4 p. 57: per starting side, the landing digit of an attack is a cone instead of a zone.
export const CONE_GROUPS=Object.freeze({left:['4','5','7'],right:['2','1','9'],center:['3','6','8']});
const conesDefaults=()=>({left:false,right:false,center:false});
// DV4 p. 28 compound auto-modify.
export const compoundAutoDefaults=()=>({enabled:false,AB:true,AD:true,SR:true});
export const normalizationDefaults=()=>({serveOrigin:false,twoHands:false,editCursor:'native',blockInfo:'none',attackCones:conesDefaults(),compoundAuto:compoundAutoDefaults()});
export function coneGroup(zone){return Object.keys(CONE_GROUPS).find(k=>CONE_GROUPS[k].includes(String(zone)))||null;}
/** «12A#.4>3» → «12A#.4>C3» when attacks from that side are scouted by cones. */
export function applyAttackCones(code,cones){
 const m=String(code||'').toUpperCase().match(/^((?:R)?\d+A[#+!\-/=]?)\.([1-9])>([1-8])(?![A-D0-9])(.*)$/);
 if(!m||!cones?.[coneGroup(m[2])])return null;
 return `${m[1]}.${m[2]}>C${m[3]}${m[4]}`;
}
export function validateNormalization(value){
 if(value===undefined)return normalizationDefaults();
 const blockInfo=value?.blockInfo===undefined?'none':value.blockInfo;
 if(!value||typeof value.serveOrigin!=='boolean'||typeof value.twoHands!=='boolean'||!['native','end','effect'].includes(value.editCursor)||!blockInfoValues.includes(blockInfo))return null;
 const c=value.attackCones===undefined?conesDefaults():value.attackCones;
 if(!c||typeof c!=='object'||['left','right','center'].some(k=>typeof c[k]!=='boolean'))return null;
 const a=value.compoundAuto===undefined?compoundAutoDefaults():value.compoundAuto;
 if(!a||typeof a!=='object'||['enabled','AB','AD','SR'].some(k=>typeof a[k]!=='boolean'))return null;
 return {serveOrigin:value.serveOrigin,twoHands:value.twoHands,editCursor:value.editCursor,blockInfo,attackCones:{left:c.left,right:c.right,center:c.center},compoundAuto:{enabled:a.enabled,AB:a.AB,AD:a.AD,SR:a.SR}};
}
const fixed=/^([A-Z][A-Z0-9]|~~)([FCBPS~])([1-9~])([1-9~])([A-D~])([A-Z1-5~])([0-9~])([A-Z~])([A-Z0-9~]{0,5})$/;
const head=/^([*a]?)(\d{1,2})([SE])([HMQTUNO~])([#+!\-/=])(.*)$/i;
const emptySlots=()=>['~~','~','~','~','~','~','~','~',''];
export function normalizeConfiguredDraft(raw,config,prefs=normalizationDefaults(),shorthand=true){
 const value=String(raw??'').trim();
 const base=shorthand?normalizeDraft(value,config):{code:value,added:[],passThrough:true};
 const blockInfo=blockInfoValues.includes(prefs.blockInfo)&&prefs.blockInfo!=='none'?prefs.blockInfo:null;
 if(!base.error){const coned=applyAttackCones(base.code,prefs.attackCones);if(coned)return {...base,code:coned,added:[...base.added,'dirección por cono (preferencia)'],passThrough:false};}
 if(base.error||!prefs.serveOrigin&&!prefs.twoHands&&!blockInfo)return base;
 const m=base.code.match(head);if(!m||Number(m[2])<1)return base;
 const skill=m[3].toUpperCase(),type=m[4].toUpperCase(),tail=m[6].toUpperCase();
 if(skill==='S'&&(!prefs.serveOrigin||!['H','M','Q','~'].includes(type))||skill==='E'&&!prefs.twoHands&&!blockInfo)return base;
 const prefix=(m[1].toLowerCase()==='a'?'a':'*')+m[2].padStart(2,'0')+skill+type+m[5];
 const fixedTail=tail.length>=3&&tail.length<9&&(tail.includes('~')||skill==='E'&&/^[A-Z][A-Z0-9][FCBPS]/.test(tail))?tail.padEnd(9,'~'):tail;
 const fields=fixed.exec(fixedTail)?.slice(1)||emptySlots();
 const isFixed=fixed.test(fixedTail);
 // No interpretation of compound expressions, catalogue shorthand, or arbitrary native suffixes.
 if(skill==='S'){
  const pair=tail.match(/^\.?([1-9])>?([1-9])([A-D]?)$/),single=tail.match(/^([1-9])$/);
  if(isFixed){if(fields[0]!=='~~'||fields[1]!=='~')return base;}
  else if(pair){fields[2]=pair[1];fields[3]=pair[2];fields[4]=pair[3]||'~';}
  else if(single){fields[2]=single[1];}
  else if(tail)return base;
  if(!serveOriginZones.includes(fields[2]))return {...base,error:'Indica el origen real del saque: 1, 9, 6, 7 o 5 (por ejemplo 7SQ#1, o usa Trayectoria).'};
  if(single)return {...base,code:prefix+fields.join(''),added:[...base.added,'origen de saque indicado'],passThrough:false};
  return base;
 }
 if(!isFixed&&tail){const contact=tail.match(/^([1-9])([A-D]?)$/);if(!contact)return base;fields[3]=contact[1];fields[4]=contact[2]||'~';}
 if(fields[4]!=='~'&&fields[3]==='~')return base;
 // Explicit values (one hand, forearm, a typed number of blockers) always win.
 const added=[...base.added];
 if(prefs.twoHands&&fields[5]==='~'){fields[5]='2';added.push('colocación a dos manos (preferencia)');}
 if(blockInfo&&fields[6]==='~'){fields[6]=blockInfo;added.push(`bloqueo predeterminado: ${blockInfo} ${blockInfo==='1'?'jugador':'jugadores'}`);}
 if(added.length===base.added.length)return base;
 return {...base,code:prefix+fields.join(''),added,passThrough:false};
}
export function editCursorIndex(raw,mode){
 if(mode==='end')return String(raw??'').length;
 if(mode!=='effect')return null;
 const m=String(raw??'').match(/^\s*(?:[*aArR])?\d{1,2}[SREABDF](?:[HMQTUNO~])?([#+!\-/=])/i);
 return m?m[0].length-1:null;
}
