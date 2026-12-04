import {exposeReadOnlyPort} from '../shared/read-only-port';
import {emptyLineup,normalizeLineup,normalizeRoles,normalizeLibero,rallySnapshot,actionCount} from './scout-match-state';
export const scoutMatchStateBridge=Object.freeze({VERSION:'20.7.59',pureOnly:true,emptyLineup,normalizeLineup,normalizeRoles,normalizeLibero,rallySnapshot,actionCount} as const);
type Host=Window&{VC_SCOUT_MATCH_STATE_20759?:typeof scoutMatchStateBridge};
export function installScoutMatchState(win:Host){
 return exposeReadOnlyPort(win,'VC_SCOUT_MATCH_STATE_20759',scoutMatchStateBridge);
}
