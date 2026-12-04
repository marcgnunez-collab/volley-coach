import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const SOURCE='src/features/training/ui/install-exercise-menu.mjs',ASSET='vc20101-training-menu.js';
export function generateTrainingMenu(root=ROOT,write=false){
 const source=readFileSync(path.join(root,SOURCE),'utf8'),header='export function installExerciseMenu(host){';
 if(source.split(header).length!==2||!source.endsWith('}\n'))throw Error('Invalid training menu boundary');
 const generated='/* Generated from '+SOURCE+'. Do not edit. */\n(function(root){\n\'use strict\';\n'+source.replace(header,header.slice(7))+'root.VC_TRAINING_MENU_INSTALL_20101=installExerciseMenu;\n})(window);\n';
 new vm.Script(generated,{filename:ASSET});
 const target=path.join(root,ASSET);
 if(write)writeFileSync(target,generated);else if(readFileSync(target,'utf8')!==generated)throw Error('Generated training menu differs');
 return {bytes:Buffer.byteLength(generated)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');console.log(JSON.stringify(generateTrainingMenu(ROOT,arg==='--write')));
}
