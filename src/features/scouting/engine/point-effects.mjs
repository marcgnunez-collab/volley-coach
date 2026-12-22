/** DV4 2.3.4.1 Effects of the points: which grade of each skill ends the rally.
 * 'win' gives the point to the team that made the contact, 'lose' to the other
 * team and null lets the rally continue. Read-only for verification: the table
 * never assigns a point, changes a score or rewrites a contact. */
export const EFFECT_SKILLS=Object.freeze(['S','R','A','B','D','E','F']);
export const EFFECT_GRADES=Object.freeze(['#','+','!','-','/','=']);
export const EFFECT_VALUES=Object.freeze(['win','lose',null]);
const row=(win=[],lose=[])=>Object.fromEntries(EFFECT_GRADES.map(g=>[g,win.includes(g)?'win':lose.includes(g)?'lose':null]));
// Defaults as shown in the DV4 handbook window «Points or Side Out» (p. 15):
// losing symbols S =, R =/, A =/, B =, D =, E =, F =; winning S #, A #, B #.
export const pointEffectsDefaults=()=>({S:row(['#'],['=']),R:row([],['=','/']),A:row(['#'],['=','/']),B:row(['#'],['=']),D:row([],['=']),E:row([],['=']),F:row([],['='])});
export function validatePointEffects(input){
 if(input===undefined)return pointEffectsDefaults();
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const clean={};
 for(const skill of EFFECT_SKILLS){
  const source=input[skill];if(!source||typeof source!=='object'||Array.isArray(source))return null;
  clean[skill]={};
  for(const grade of EFFECT_GRADES){const value=source[grade]??null;if(!EFFECT_VALUES.includes(value))return null;clean[skill][grade]=value;}
 }
 return clean;
}
const side=v=>v==='ours'||v==='opponent';
/** Team credited with the point by this contact, or null if it does not end the rally. */
export function terminalSide(effects,action){
 const table=validatePointEffects(effects)||pointEffectsDefaults();
 if(!side(action?.team)||!EFFECT_SKILLS.includes(action.skill)||!EFFECT_GRADES.includes(action.evaluation))return null;
 const value=table[action.skill][action.evaluation];
 return value==='win'?action.team:value==='lose'?(action.team==='ours'?'opponent':'ours'):null;
}
// The window lists symbols from the most negative grade, as in «=/».
const DISPLAY_ORDER=Object.freeze(['=','/','-','!','+','#']);
/** Symbols of one column of the window (e.g. '=/'). */
export function effectSymbols(effects,skill,value){
 const table=validatePointEffects(effects);if(!table||!EFFECT_SKILLS.includes(skill)||!['win','lose'].includes(value))return '';
 return DISPLAY_ORDER.filter(g=>table[skill][g]===value).join('');
}
/** Applies the two typed columns of one skill. Unknown, repeated or contradictory symbols are rejected. */
export function withEffectSymbols(effects,skill,losing,winning){
 const table=validatePointEffects(effects);if(!table||!EFFECT_SKILLS.includes(skill))return null;
 const parse=v=>{const list=[...String(v??'').replace(/\s+/g,'')];return list.every(g=>EFFECT_GRADES.includes(g))&&new Set(list).size===list.length?list:null;};
 const lose=parse(losing),win=parse(winning);if(!lose||!win||lose.some(g=>win.includes(g)))return null;
 const next=structuredClone(table);for(const g of EFFECT_GRADES)next[skill][g]=win.includes(g)?'win':lose.includes(g)?'lose':null;
 return next;
}
