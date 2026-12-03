/* Compatibility bridge: read-only calculations, no listener, no writer. */
import {buildScoutPlayerStats,scoutPlayerSkillMetric} from './scout-player-statistics';
import {scoutTacticalSequenceRows,summarizeTacticalSequences,filterTacticalDistribution,scoutRotationProfiles} from './scout-tactical-sequences';
export const scoutAnalyticsBridge=Object.freeze({VERSION:'20.7.54',readOnly:true,playerStats:buildScoutPlayerStats,skillMetric:scoutPlayerSkillMetric,sequenceRows:scoutTacticalSequenceRows,sequenceSummary:summarizeTacticalSequences,distribution:filterTacticalDistribution,rotationProfiles:scoutRotationProfiles} as const);
type Host=Window&{VC_SCOUT_ANALYTICS_20754?:typeof scoutAnalyticsBridge};
export function installScoutAnalytics(win:Host){if(!win.VC_SCOUT_ANALYTICS_20754)win.VC_SCOUT_ANALYTICS_20754=scoutAnalyticsBridge;return scoutAnalyticsBridge;}
