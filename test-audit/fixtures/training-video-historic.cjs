// Pinned historical native bodies; test-only, never published or executed by the app.
const bodies=require('./training-video-historic-bodies.json');
function restoreHistoricTrainingVideo(source){
 source=require('./deferred-dialog-historic.cjs').restoreDeferredTrainingDialogs(source);
 const menu=/\/\* VC20101_TRAINING_MENU_BEGIN \*\/[\s\S]*?\/\* VC20101_TRAINING_MENU_END \*\/\n\n/g;
 source=source.replace(menu,()=>require('node:fs').readFileSync(require('node:path').join(__dirname,'training-menu-v20100.txt'),'utf8'));
 return source.replace(/\/\* VC2083_GENERATED_(\w+)_BEGIN \*\/[\s\S]*?\/\* VC2083_GENERATED_\1_END \*\//g,(_,id)=>{
  if(!Object.prototype.hasOwnProperty.call(bodies,id))throw Error('Unknown historic route '+id);return bodies[id];
 });
}
module.exports={restoreHistoricTrainingVideo};
