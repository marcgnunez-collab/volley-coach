/* V20.7.49 — install the existing read-only report contract from the ESM source.
 * No scouting writer or PDF delivery is replaced. Classic deployments keep their
 * synchronous generated compatibility block. */
import {reportLayout} from './match-report-layout.mjs';
export type MatchReportWindow = Window & { VC_SCOUT_REPORT_LAYOUT_2078?: typeof reportLayout };
export function installMatchReportLayout(win:MatchReportWindow):typeof reportLayout {
 const existing=win.VC_SCOUT_REPORT_LAYOUT_2078;
 if(existing?.VERSION===reportLayout.VERSION&&existing.pureOnly===true&&
    typeof existing.officialHTML==='function'&&typeof existing.proPages==='function')return existing;
 win.VC_SCOUT_REPORT_LAYOUT_2078=reportLayout;
 return reportLayout;
}
