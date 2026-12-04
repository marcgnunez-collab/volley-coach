/* Build the compatibility IIFE from an independent model, render adapter and native UI. */
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const ASSET='226-vc2040-training-pro-workflow.js';
export function generateTrainingWorkflow(root=ROOT,write=false){
 const read=name=>readFileSync(path.join(root,name),'utf8');
 let source=read('legacy-src/training-workflow/runtime.js.part');
 for(const [marker,file] of [[' /* VC_WORKFLOW_MODEL */\n','src/features/training/workflow-model.mjs'],[' /* VC_WORKFLOW_RENDERER */\n','src/features/training/ui/render-owned-markup.mjs']]){
  if(source.split(marker).length!==2)throw Error('Missing or duplicated training workflow marker');
  const body=read(file).replace(/^([ \t]*)export (const|function) /gm,'$1$2 ');
  source=source.replace(marker,()=>body);
 }
 new vm.Script(source,{filename:ASSET});
 const file=path.join(root,ASSET);if(write)writeFileSync(file,source);else if(readFileSync(file,'utf8')!==source)throw Error('Generated training workflow differs');
 return {bytes:Buffer.byteLength(source)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');console.log(JSON.stringify(generateTrainingWorkflow(ROOT,arg==='--write')));
}
