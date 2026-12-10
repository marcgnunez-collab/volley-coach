import {validateCompoundProfile} from './compound-profile.mjs';

// DV4 2.5.2 Modify Code: use the same validated profile as compound entry.
export function linkedGradeMap(profile,skill){
 const clean=validateCompoundProfile(profile);
 return clean&&['R','B','D'].includes(skill)?clean[skill]:null;
}
const types={H:'F',M:'JF',Q:'JP'};
const head=/^([*a])(\d{1,2})([SR])([HMQ])([#+!\-/=])(.*)$/i;
const canonical=raw=>String(raw??'').trim().replace(/^A(?=\d)/,'a');
// Only explicit DV serve/reception codes, preserving every other character.
// A type correction must not implicitly change a grade, player or location.
function typeParts(raw){const m=canonical(raw).match(head);return m?{prefix:m[1].toLowerCase()+m[2]+m[3].toUpperCase(),type:m[4].toUpperCase(),tail:m[5]+m[6].toUpperCase()}:null;}
export function replaceServeType(raw,type){const p=typeParts(raw);return p&&Object.hasOwn(types,type)?p.prefix+type+p.tail:null;}
export function preserveServeTypeEdit(old,raw,parsed,build){
 const a=typeParts(old?.dvInputCode),b=typeParts(raw);
 if(!a||!b||a.prefix!==b.prefix||a.tail!==b.tail||a.type===b.type||old.dvHitType!==a.type||!['S','R'].includes(old.skill)||old.evaluation!==a.tail[0]||!old.dvCompoundInput||!parsed||parsed.team!==old.team||parsed.skill!==old.skill||parsed.evaluation!==old.evaluation||parsed.dvHitType!==b.type||canonical(parsed.dvInputCode).toUpperCase()!==canonical(raw).toUpperCase()||typeof build!=='function')return null;
 const field=old.skill==='S'?'serveType':'receivedServeType';
 // Explicit DV type is authoritative here. The legacy reception normalizer
 // may retain receivedServeType from oldAction, so deliberately replace that
 // field after verifying the exact parsed DV input and identity.
 if(old[field]!==types[a.type]||Number(old.playerNumberSnapshot)!==Number(parsed.playerNumberSnapshot))return null;
 if(old.skill==='S'&&parsed.serveType!==types[b.type])return null;
 const next={...old,dvInputCode:replaceServeType(old.dvInputCode,b.type),dvHitType:b.type,[field]:types[b.type]};
 if(old.skill==='R'&&old.serveType)next.serveType=types[b.type];
 try{next.code=build(next);if(typeof next.code!=='string'||!next.code)return null;}catch{return null;}
 return next;
}
export function linkedTypeProposal(from,to){
 if(!from||!to||!['S','R'].includes(from.skill)||!['S','R'].includes(to.skill)||from.skill===to.skill||from.team===to.team||!Object.hasOwn(types,from.dvHitType)||from.dvHitType===to.dvHitType)return null;
 const code=replaceServeType(to.dvInputCode,from.dvHitType);return code?{code,type:from.dvHitType}:null;
}
