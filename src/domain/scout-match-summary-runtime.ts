/* Read-only compatibility bridge. No writer, cache or subscription. */
import {summarizeScoutMatch} from './scout-match-summary';
export const scoutMatchSummaryBridge=Object.freeze({VERSION:'20.7.53',readOnly:true,canonicalReferences:true,summarize:summarizeScoutMatch} as const);
type Host=Window&{VC_SCOUT_MATCH_SUMMARY_20753?:typeof scoutMatchSummaryBridge};
export function installScoutMatchSummary(win:Host){
 if(!win.VC_SCOUT_MATCH_SUMMARY_20753)win.VC_SCOUT_MATCH_SUMMARY_20753=scoutMatchSummaryBridge;
 return scoutMatchSummaryBridge;
}
