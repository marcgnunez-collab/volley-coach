import {exposeReadOnlyPort} from '../shared/read-only-port';
import {normalizeRally,normalizeSet,normalizeMatch,mutationState,isActionOnly,isCritical,clockRecordedMax} from './scout-record-normalization';
export const scoutRecordBridge=Object.freeze({VERSION:'20.7.60',pureOnly:true,normalizeRally,normalizeSet,normalizeMatch,mutationState,isActionOnly,isCritical,clockRecordedMax} as const);
type Host=Window&{VC_SCOUT_RECORDS_20760?:typeof scoutRecordBridge};
export function installScoutRecordNormalization(win:Host){
 return exposeReadOnlyPort(win,'VC_SCOUT_RECORDS_20760',scoutRecordBridge);
}
