/* V20.7.59: historical match-state preparation. No DOM, clock, persistence or writer. */
export const positions=['p1','p2','p3','p4','p5','p6'] as const;
type Position=typeof positions[number];
export interface Lineup {ours:Record<Position,number|null>;opponent:Record<Position,string>}
export interface Roles {ours:Record<Position,string>;opponent:Record<Position,string>}
// Raw persisted legacy values intentionally retain historical JS coercions.
type Raw=Record<string,any>|null|undefined;
const arr=(v:unknown):any[]=>Array.isArray(v)?v:[];
export function emptyLineup():Lineup {
 return {ours:{p1:null,p2:null,p3:null,p4:null,p5:null,p6:null},opponent:{p1:'',p2:'',p3:'',p4:'',p5:'',p6:''}};
}
export function normalizeLineup(raw:Raw):Lineup {
 const base=emptyLineup();
 for(const p of positions){base.ours[p]=raw?.ours?.[p]!=null&&raw?.ours?.[p]!==''?Number(raw.ours[p]):null;base.opponent[p]=String(raw?.opponent?.[p]||'');}
 return base;
}
export function normalizeRoles(raw:Raw):Roles {
 const base={ours:{},opponent:{}} as Roles;
 for(const p of positions){base.ours[p]=String(raw?.ours?.[p]||'');base.opponent[p]=String(raw?.opponent?.[p]||'');}
 return base;
}
export function normalizeLibero(raw:Raw){
 const id=(x:unknown)=>x!=null&&x!==''&&Number.isFinite(Number(x))&&Number(x)>0?Number(x):null;
 const mode=['central','phase'].includes(raw?.mode)?raw!.mode:'single';
 return {...(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}),enabled:!!raw?.enabled,auto:raw?.auto!==false,
 playerId:id(raw?.playerId),secondPlayerId:id(raw?.secondPlayerId),mode,
 centralAssignments:{first:id(raw?.centralAssignments?.first),second:id(raw?.centralAssignments?.second)},
 phaseAssignments:{K1:id(raw?.phaseAssignments?.K1),K2:id(raw?.phaseAssignments?.K2)},
 centralIds:[...new Set(arr(raw?.centralIds).map(id).filter(Boolean))],activeForId:id(raw?.activeForId),activePosition:String(raw?.activePosition||''),
 activePlayerId:id(raw?.activePlayerId)||((raw?.activeForId&&raw?.activePosition)?id(raw?.playerId):null),
 lastReplacementAt:Number.isFinite(Number(raw?.lastReplacementAt))?Number(raw?.lastReplacementAt):-1,pendingReason:String(raw?.pendingReason||'')};
}
export function rallySnapshot(m:Record<string,any>,s:Raw,clone:(value:any)=>any){
 return {servingBefore:m.servingTeam,rotationBefore:m.rotationNo,opponentRotationBefore:m.opponentRotationNo,lineupBefore:clone(m.lineup),scoreBefore:{us:s?.scoreUs||0,opponent:s?.scoreOpponent||0}};
}
export function actionCount(m:Raw):number {
 return arr(m?.sets).reduce((n,s)=>n+arr(s.rallies).reduce((a,r)=>a+arr(r.actions).length,0),0)+arr(m?.liveRally?.actions).length;
}
