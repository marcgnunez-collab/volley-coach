/** Explicit DV shorthand drafting. No writes, point assignment or implicit inference. */
export const SKILLS=Object.freeze(['S','R','A','B','D','E','F']);
export const GRADES=Object.freeze(['#','+','!','-','/','=']);
export const typesFor=skill=>['S','R'].includes(skill)?['H','M','Q']:['H','M','Q','T','U','N','O'];
export function defaults(){return {skill:'A',bySkill:Object.fromEntries(SKILLS.map(s=>[s,{type:'H',grade:'+'}]))};}
export function normalizeDraft(value,config=defaults()){
 const raw=String(value??'').trim();
 if(!raw||raw.length>160)return {error:'Introduce un código de 1 a 160 caracteres.'};
 // Native full codes, catalogue entries, compound codes and extensions are passed unchanged.
 // Only the unambiguous short head is expanded; never remove a zone or a custom field.
 const m=raw.match(/^([*aA]?)(\d{1,2})([SRABDEF])?([HMQTUNO])?([#+!\-/=])?$/i);
 if(!m)return {code:raw,added:[],passThrough:true};
 const [,side,number,skill0,type0,grade0]=m;
 if(Number(number)<1)return {error:'El dorsal debe estar entre 1 y 99.'};
 const skill=(skill0||config.skill||'').toUpperCase(),pref=config.bySkill?.[skill];
 if(!SKILLS.includes(skill)||!pref)return {error:'Configura un fundamento válido.'};
 const type=(type0||pref.type||'').toUpperCase(),grade=grade0||pref.grade;
 if(!typesFor(skill).includes(type)||!GRADES.includes(grade))return {error:'Tipo de balón o valoración no válidos para el fundamento.'};
 return {code:(side.toLowerCase()==='a'?'a':'*')+number.padStart(2,'0')+skill+type+grade,
  added:[...(!skill0?['fundamento']:[]),...(!type0?['tipo']:[]),...(!grade0?['valoración']:[])],passThrough:false};
}
/** Use the existing native parser, including the native compound preparation path.
 * The result is a preview only, not a reservation or guarantee of commit. */
export function previewDraft(raw,config,ports){
 const result=ports.normalize?ports.normalize(raw,config):normalizeDraft(raw,config);if(result.error)return result;
 const {code}=result;
 if(!ports.match||ports.match.status==='finished'||ports.set?.finished)return {...result,error:'Abre un scouting activo para validar el código.'};
 try{
  const pair=ports.compound?.(code,ports.match);
  if(pair?.error)return {...result,error:pair.error};
  const parsed=pair?pair.actions:undefined;
  if(pair&&(!Array.isArray(parsed)||(parsed.length!==2&&!(parsed.length===1&&pair.automaticSet===true))))return {...result,error:'No se pudieron validar los contactos.'};
  const single=pair?null:ports.parse?.(code,ports.match,null);
  if(!pair&&(!single?.action||single.error))return {...result,error:single?.error||'Motor de códigos no disponible.'};
  const actions=(pair?parsed:[single.action]).map((a,i)=>{
   const warnings=Array.isArray(a.validationWarnings)?a.validationWarnings.map(String):[];if(a.dvAutomaticSet)warnings.push('Colocación inferida por X; sin tiempo exacto observado.');
   if(typeof ports.validate==='function'){
    try{const observed=ports.validate(a,ports.match);if(Array.isArray(observed))warnings.push(...observed.map(String));}
    catch{warnings.push('Comprobación de contexto no disponible.');}
   }
   return {code:pair?.codes?.[i]||a.dvInputCode||a.code||code,team:a.team,number:a.playerNumberSnapshot,skill:a.skill,evaluation:a.evaluation,origin:a.startZone||'',destination:a.endZone||a.contactZone||'',warnings:[...new Set(warnings)]};
  });
  return {...result,actions};
 }catch(e){return {...result,error:String(e?.message||'No se pudo validar el código.')};}
}
