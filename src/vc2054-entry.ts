import {installFormulaPanel} from './features/analytics/formula-profiles/formula-panel';
import {installTeamFormulaProvider} from './features/analytics/formula-profiles/profile-storage';
/** Vite-only metadata entry. The classic script order and data flows are intact. */
import {buildIdentity} from './vc2054-build-contract';
import {installProConsole} from './features/scouting/workspace/pro-console.mjs';
import {matchStartGate} from './features/scouting/workspace/match-start-gate.mjs';
import {installUnifiedStudio} from './features/scouting/workspace/unified-studio.mjs';
import {installSingleMatchHub} from './features/scouting/workspace/single-match-hub.mjs';

import {installDVAnalysis} from './features/analytics/dv/analysis-workspace.mjs';
import {installReportOptions} from './features/reports/report-options.mjs';
import {installSetClose} from './features/scouting/workspace/set-close-dv.mjs';
import {installMatchTraining} from './features/training/ui/match-training-panel';
import {installPreciseCourt} from './features/scouting/workspace/precise-court-panel.mjs';

const identity=buildIdentity(import.meta.env.PROD?'vite-production':'vite-development');

// A DOM metadata marker allows the build to be distinguished from the
// compatible source deployment without touching scoring, scouting or storage.
if(typeof document!=='undefined'){
 // Expose the same pure gate to the canonical classic mutation writers.
 Object.assign(window,{VC_MATCH_START_GATE_21252:matchStartGate});
 const marker=document.createElement('meta');
 marker.name='vc-build-identity';
 marker.content=`${identity.version}:${identity.environment}`;
 document.head.appendChild(marker);
 const mount=()=>{installPreciseCourt(window);installProConsole(window);installUnifiedStudio(window);installSingleMatchHub(window);installFormulaPanel(window);installDVAnalysis(window);installReportOptions(window);installSetClose(window);installMatchTraining(window);};
 installTeamFormulaProvider(window);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
}
