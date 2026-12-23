/** Session-only analyst preferences. Unknown or invalid values fail closed.
 * These are existing Volley Coach defaults, not a certified DV4 ruleset. */
export const compoundDefaults=()=>({R:{'#':'-','+':'!','!':'+','-':'+','/':'/','=':'#'},B:{'#':'/','+':'-','!':'!','-':'+','/':null,'=':'#'},D:{'#':'-','+':null,'!':null,'-':'+','/':null,'=':'#'}});
export const compoundGrades=Object.freeze(['#','+','!','-','/','=']);
// Only non-terminal observations may be customized. Do not silently turn a
// reception/defence error or successful block into a different rally outcome.
export const editableGrades=Object.freeze({R:Object.freeze(['+','!','-']),B:Object.freeze(['+','!','-']),D:Object.freeze(['+','!','-'])});
export function allowedComplement(related,grade){
 if(!Object.hasOwn(editableGrades,related)||!editableGrades[related].includes(grade))return [];
 return ['+','!','-',null];
}
export function validateCompoundProfile(input){
 const clean=compoundDefaults();
 if(!input||typeof input!=='object')return null;
 for(const related of Object.keys(clean))for(const grade of compoundGrades){
  const value=input[related]?.[grade];
  if(allowedComplement(related,grade).length){if(!allowedComplement(related,grade).includes(value))return null;}
  else if(value!==clean[related][grade])return null;
  clean[related][grade]=value;
 }
 return clean;
}
export function createCompoundProfiles(){
 const profiles=new Map();
 return Object.freeze({
  get(team){return structuredClone(profiles.get(team)||compoundDefaults());},
  save(team,input){if(team===null||team===undefined||team==='')return false;const clean=validateCompoundProfile(input);if(!clean)return false;profiles.set(team,clean);return true;},
  reset(team){profiles.delete(team);},
  resolve(team,related,grade){if(!Object.hasOwn(compoundDefaults(),related)||!compoundGrades.includes(grade))return null;return (profiles.get(team)||compoundDefaults())[related][grade];}
 });
}
// DV4 §2.3.4.3 (p. 16) shows the same correlations from the first contact:
// one row per attack/serve grade and the related grades that imply it.
export const compoundPairs=Object.freeze([['B','A','Ataque','Bloqueo'],['D','A','Ataque','Defensa'],['R','S','Saque','Recepción']]);
export const firstGradeOrder=Object.freeze(['=','/','-','!','+','#']);
export function compoundByFirstGrade(profile){
 const clean=validateCompoundProfile(profile);if(!clean)return null;
 const out={};
 for(const [related] of compoundPairs){out[related]={};for(const first of firstGradeOrder)out[related][first]=firstGradeOrder.filter(g=>clean[related][g]===first).join('');}
 return out;
}
