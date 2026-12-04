// Single ordered registry for the temporary compatibility pipeline. Read-only.
// Share one TypeScript compiler instance, no subprocess per generator.
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {generateTrainingCatalog} from './generate-training-catalog.mjs';
import {generateAdapters} from './generate-report-video-adapters.mjs';
import {CORE,rewriteFallbacks} from './generate-scout-fallbacks.mjs';
import {readScoutingParts,assembleScouting} from './assemble-legacy-scouting.mjs';
import {generateTrainingVideo} from './generate-training-video-core.mjs';
import {generate as generateTactical} from './generate-tactical-query-core.mjs';
import {generateTeamContext} from './generate-scout-team-context.mjs';
import {generateCommands} from './generate-scout-command-core.mjs';
import {generateRallyCore} from './generate-scout-rally-core.mjs';
import {generateSession} from './generate-scout-session.mjs';
import {generateWorkspace} from './generate-scout-workspace.mjs';
import {generateTrainingMenu} from './generate-training-menu.mjs';
import {assembleTraining} from './assemble-legacy-training.mjs';
import {assembleWorkspaces} from './assemble-workspace-sources.mjs';
import {generateTrainingWorkflow} from './generate-training-workflow.mjs';
function checkFallbacks(root){
 const source=readScoutingParts(root),{output,changes}=rewriteFallbacks(root,source);
 if(source!==readFileSync(path.join(root,CORE),'utf8')||source!==output)throw Error('Generated scout fallbacks differ');
 return changes.length;
}
const stages=Object.freeze([
 ['generate-training-catalog.mjs',generateTrainingCatalog],
 ['generate-report-video-adapters.mjs',generateAdapters],
 ['generate-scout-fallbacks.mjs',checkFallbacks],
 ['assemble-legacy-scouting.mjs',assembleScouting],
 ['generate-training-video-core.mjs',generateTrainingVideo],
 ['generate-tactical-query-core.mjs',generateTactical],
 ['generate-scout-team-context.mjs',generateTeamContext],
 ['generate-scout-command-core.mjs',generateCommands],
 ['generate-scout-rally-core.mjs',generateRallyCore],
 ['generate-scout-session.mjs',generateSession],
 ['generate-scout-workspace.mjs',generateWorkspace],
 ['generate-training-menu.mjs',generateTrainingMenu],
 ['assemble-legacy-training.mjs',assembleTraining],
 ['assemble-workspace-sources.mjs',assembleWorkspaces],
 ['generate-training-workflow.mjs',generateTrainingWorkflow]
]);
export const checks=Object.freeze(stages.map(([name])=>name));
export function verifyGeneratedAttributes(root){
 const read=name=>readFileSync(path.join(root,name),'utf8');
 const bundles=JSON.parse(read('legacy-src/workspaces/manifest.json')).bundles.map(b=>b.output);
 const expected=new Set([...bundles,'002-core-training-v150-monolithic.js','021-core-scouting-v150-monolithic.js','vc2076-training-catalog-data.js','vc2095-scout-workspace.js','vc20101-training-menu.js','226-vc2040-training-pro-workflow.js','179-vc1923-video-timeline-model.js','vc20750-report-layout.mjs','vc2055-domain-core.mjs']);
 const actual=new Set([...read('.gitattributes').matchAll(/^\/([^\s]+) linguist-generated=true$/gm)].map(m=>m[1]));
 if(actual.size!==expected.size||[...expected].some(n=>!actual.has(n)))throw Error('Generated file attributes must match the canonical outputs');
 return expected.size;
}
export function verifyGenerated(root=fileURLToPath(new URL('../',import.meta.url))){
 console.log('Protected generated files: '+verifyGeneratedAttributes(root));
 for(const [name,check] of stages){
  try{const result=check(root,false);console.log(name+': '+JSON.stringify(result));}
  catch(error){throw Error('Compatibility check failed: '+name,{cause:error});}
 }
 return stages.length;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log('Verified compatibility stages: '+verifyGenerated());
