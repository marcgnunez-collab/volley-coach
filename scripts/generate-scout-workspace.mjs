import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const SOURCE='src/features/scouting/workspace/install-scout-workspace.mjs', ASSET='vc2095-scout-workspace.js';
export const PORTS=Object.freeze(["$85", "SCOUT_POS", "VC_POS_META", "a85", "esc85", "scoutActive", "scoutElapsed", "scoutNow", "scoutPlayer", "scoutSave", "scoutSet", "scoutV6100FmtMs", "scoutV690EnsureMatch", "scoutV690RenderWorkflow", "v850CurrentStageRate", "v850ScoreContext", "vcApplyAutoLibero", "vcEnsureProMatch", "vcHasRole", "vcPlayerRole"]);
export function renderScoutWorkspace(root=ROOT){
 const source=readFileSync(path.join(root,SOURCE),'utf8');
 const header="export function installScoutWorkspace({"+PORTS.join(',')+"}) {";
 if(source.split(header).length!==2||!source.endsWith('}\n'))throw Error('Invalid workspace source boundary');
 const generated="/* Generated from "+SOURCE+". Do not edit. */\n(function(root){\n'use strict';\n"+source.replace(header,header.slice(7))+"root.VC_SCOUT_WORKSPACE_INSTALL_2095=installScoutWorkspace;\n})(window);\n";
 new vm.Script(generated,{filename:ASSET});
 return generated;
}
export function generateWorkspace(root=ROOT){
 const generated=renderScoutWorkspace(root);
 if(existsSync(path.join(root,ASSET)))throw Error('Duplicate build-only scout workspace');
 return {ports:PORTS.length,bytes:Buffer.byteLength(generated)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(arg!=='--check')throw Error('Use --check; scout workspace is emitted only by Vite');console.log(JSON.stringify(generateWorkspace(ROOT)));
}
