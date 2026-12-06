// Build-only classic outputs. URLs and execution order stay compatible.
// This module has no write path; the Vite bundler owns output files.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {BUILD_ONLY_WORKSPACES,WORKSPACE_MANIFEST,renderWorkspaceAsset} from './assemble-workspace-sources.mjs';
import {renderScoutingRuntime,CORE as SCOUT_CORE} from './assemble-legacy-scouting.mjs';
import {renderScoutWorkspace,SOURCE as SCOUT_WORKSPACE_SOURCE,ASSET as SCOUT_WORKSPACE} from './generate-scout-workspace.mjs';
import {readTrainingParts,CORE as TRAINING_CORE} from './assemble-legacy-training.mjs';
import {renderTrainingMenu,SOURCE as MENU_SOURCE,ASSET as MENU_ASSET} from './generate-training-menu.mjs';
import {renderTrainingWorkflow,SOURCE as WORKFLOW_SOURCE,ASSET as WORKFLOW_ASSET} from './generate-training-workflow.mjs';
import {renderClassicTimeline,TIMELINE_FILE} from './generate-report-video-adapters.mjs';
export const GROUP_COUNTS=Object.freeze({
 defaults:379,EJERCICIOS_PROPIOS_183:158,EJERCICIOS_PROPIOS_287_NUEVOS:215,
 LIMPIEZA_RECEPCION_V1:44,LIMPIEZA_COLOCACION_V1:22,
 LIMPIEZA_ATAQUE_V1:14,LIMPIEZA_DEFENSA_BLOQUEO_V1:14
});
const HEADER='/* V20.7.6 · Literal training catalog, loaded synchronously before the training core.\n * No setters, IndexedDB, Supabase or app writers live here. */\n';
export function renderClassicTrainingCatalog(value){
 assert.ok(value&&value.schema==='vc-training-catalog/1'&&value.groups,'Invalid training catalog schema');
 assert.deepEqual(Object.keys(value.groups),Object.keys(GROUP_COUNTS),'Invalid group names or order');
 return HEADER+Object.entries(GROUP_COUNTS).map(([name,count])=>{
  const rows=value.groups[name];
  assert.ok(Array.isArray(rows)&&rows.length===count&&rows.every(row=>row&&typeof row==='object'&&!Array.isArray(row)),`Invalid catalog group: ${name}`);
  return `const ${name}=${JSON.stringify(rows)};\n`;
 }).join('');
}
export const CLASSIC_BUILD_SOURCES=Object.freeze({
 'vc2076-training-catalog-data.js':'src/features/training/data/training-catalog.json',
 [TRAINING_CORE]:'legacy-src/training/manifest.json',
 [MENU_ASSET]:MENU_SOURCE,
 [WORKFLOW_ASSET]:WORKFLOW_SOURCE,
 [TIMELINE_FILE]:'src/features/video/timeline-core.mjs',
 [SCOUT_CORE]:'legacy-src/scouting/manifest.json',
 [SCOUT_WORKSPACE]:SCOUT_WORKSPACE_SOURCE,
 ...Object.fromEntries(BUILD_ONLY_WORKSPACES.map(name=>[name,WORKSPACE_MANIFEST]))
});
export function readClassicTrainingCatalog(root){
 return renderClassicTrainingCatalog(JSON.parse(readFileSync(join(root,CLASSIC_BUILD_SOURCES['vc2076-training-catalog-data.js']),'utf8')));
}
export function renderClassicAsset(root,name){
 if(!Object.hasOwn(CLASSIC_BUILD_SOURCES,name))throw Error('Unknown build-only classic asset: '+name);
 const source=name===TRAINING_CORE?readTrainingParts(root):name===MENU_ASSET?renderTrainingMenu(root):name===WORKFLOW_ASSET?renderTrainingWorkflow(root):name===TIMELINE_FILE?renderClassicTimeline(readFileSync(join(root,CLASSIC_BUILD_SOURCES[name]),'utf8')):name===SCOUT_CORE?renderScoutingRuntime(root):name===SCOUT_WORKSPACE?renderScoutWorkspace(root):BUILD_ONLY_WORKSPACES.includes(name)?renderWorkspaceAsset(root,name):readClassicTrainingCatalog(root);
 return Buffer.from(source,'utf8');
}

// Vite must not resolve the classic aliases as source files. Keep exact HTML
// tags in their original positions across its HTML transforms.
export function preserveBuildOnlyScripts(html){
 return html.replace(/<script\b[^>]*\bsrc="\.\/([^"?]+)(?:\?[^"]*)?"[^>]*>\s*<\/script>/gi,(tag,name)=>
  Object.hasOwn(CLASSIC_BUILD_SOURCES,name)?`<!--vc2131-build-classic:${Buffer.from(tag).toString('base64')}-->`:tag);
}
export function restoreBuildOnlyScripts(html){
 return html.replace(/<!--vc2131-build-classic:([A-Za-z0-9+/=]+)-->/g,(_,encoded)=>Buffer.from(encoded,'base64').toString('utf8'));
}
