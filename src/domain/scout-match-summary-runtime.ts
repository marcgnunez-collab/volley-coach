import {exposeReadOnlyPort} from '../shared/read-only-port';
/* Read-only compatibility bridge. No writer, cache or subscription. */
import {summarizeScoutMatch} from './scout-match-summary';
export const scoutMatchSummaryBridge=Object.freeze({VERSION:'20.7.53',readOnly:true,canonicalReferences:true,summarize:summarizeScoutMatch} as const);
type Host=Window&{VC_SCOUT_MATCH_SUMMARY_20753?:typeof scoutMatchSummaryBridge};
export function installScoutMatchSummary(win:Host){
 return exposeReadOnlyPort(win,'VC_SCOUT_MATCH_SUMMARY_20753',scoutMatchSummaryBridge);
}
