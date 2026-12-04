// Pinned historical native bodies; test-only, never published or executed by the app.
const bodies=require('./training-video-historic-bodies.json');
function restoreHistoricTrainingVideo(source){
 return source.replace(/\/\* VC2083_GENERATED_(\w+)_BEGIN \*\/[\s\S]*?\/\* VC2083_GENERATED_\1_END \*\//g,(_,id)=>{
  if(!Object.prototype.hasOwnProperty.call(bodies,id))throw Error('Unknown historic route '+id);return bodies[id];
 });
}
module.exports={restoreHistoricTrainingVideo};
