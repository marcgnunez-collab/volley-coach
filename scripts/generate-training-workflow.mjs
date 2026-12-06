/* Build the compatibility IIFE from an independent model, render adapter and native UI. */
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const ASSET='226-vc2040-training-pro-workflow.js';
export const SOURCE='legacy-src/training-workflow/runtime.js.part';
export function renderTrainingWorkflow(root=ROOT){
 const read=name=>readFileSync(path.join(root,name),'utf8');
 let source=read(SOURCE);
 for(const [marker,file] of [[' /* VC_WORKFLOW_MODEL */\n','src/features/training/workflow-model.mjs'],[' /* VC_WORKFLOW_RENDERER */\n','src/features/training/ui/render-owned-markup.mjs']]){
  if(source.split(marker).length!==2)throw Error('Missing or duplicated training workflow marker');
  const body=read(file).replace(/^([ \t]*)export (const|function) /gm,'$1$2 ');
  source=source.replace(marker,()=>body);
 }
 new vm.Script(source,{filename:ASSET});
 return source;
}
export function generateTrainingWorkflow(root=ROOT,write=false){
 if(write||existsSync(path.join(root,ASSET)))throw Error('Duplicate build-only training workflow: '+ASSET);
 return {bytes:Buffer.byteLength(renderTrainingWorkflow(root))};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(arg!=='--check')throw Error('Use --check; workflow is emitted only by Vite');console.log(JSON.stringify(generateTrainingWorkflow(ROOT)));
}
