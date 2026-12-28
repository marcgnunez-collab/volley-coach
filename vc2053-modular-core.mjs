/* Volley Coach V20.5.3 · First live ES module consumer.
 * Diagnostic and match-workspace read-only view, fed by the one canonical match.
 */
import {createMatchReader,READER_VERSION} from './vc2053-match-reader.mjs';

export function formatProjection(projection){
 if(projection?.state!=='available')return Object.freeze({state:'waiting',caption:'Sin partido seleccionado',sets:'—',rallies:'—',actions:'—',verified:'—',unknown:'—'});
 return Object.freeze({
  state:'connected',caption:'Partido conectado al estado original',
  sets:String(projection.sets),rallies:String(projection.rallies),actions:String(projection.actions),
  verified:String(projection.scoreTraces.verified),unknown:String(projection.scoreTraces.unknown),
  inconsistent:String(projection.scoreTraces.inconsistent)
 });
}

export function mountModularCore(win){
 const doc=win?.document;
 if(!doc)return null;
 if(win.VC_MODULAR_CORE_2053)return win.VC_MODULAR_CORE_2053;
 const reader=createMatchReader(win);
 const make=(tag,cls,text)=>{
  const node=doc.createElement(tag);
  if(cls)node.className=cls;
  if(text!=null)node.textContent=text;
  return node;
 };
 const createLiveIndicator=()=>{
  let element=doc.getElementById('vc2053-match-indicator');
  if(element)return element;
  const secondary=doc.querySelector('#vc2020-matchbar .vc2020-secondary');
  if(!secondary)return null;
  element=make('span','vc2053-live-indicator','ES6 · esperando partido');
  element.id='vc2053-match-indicator';element.setAttribute('role','status');
  element.title='Lectura modular del partido canónico; no registra ni guarda acciones.';
  secondary.append(element);
  return element;
 };
 const render=projection=>{
  const view=formatProjection(projection);
  const live=createLiveIndicator();
  if(live){
   live.dataset.state=view.state;
   live.textContent=view.state==='connected'?`ES6 conectado · ${view.rallies} rallies`:'ES6 · sin partido';
  }
 };
 const stop=reader.subscribe(render);
 // The legacy workspace creates its matchbar dynamically on boot. Observe only
 // until the indicator appears; no permanent global DOM observer is installed.
 let observer=null;
 if(!doc.getElementById('vc2053-match-indicator')&&win.MutationObserver){
  const host=doc.getElementById('scout-match-mode');
  if(host){
   observer=new win.MutationObserver(()=>{
    if(createLiveIndicator()){render(reader.getSnapshot());observer?.disconnect();observer=null;}
   });
   observer.observe(host,{childList:true,subtree:true});
  }
 }
 const api=Object.freeze({
  version:READER_VERSION,readOnly:true,
  getSnapshot:()=>reader.getSnapshot(),
  refresh:()=>{const value=reader.refresh();render(value);return value;},
  diagnostics:()=>reader.diagnostics(),
  dispose:()=>{stop();observer?.disconnect();reader.dispose();if(win.VC_MODULAR_CORE_2053===api)delete win.VC_MODULAR_CORE_2053;}
 });
 win.VC_MODULAR_CORE_2053=api;
 return api;
}

if(typeof window!=='undefined'&&window.document){
 if(window.document.readyState==='loading')window.document.addEventListener('DOMContentLoaded',()=>mountModularCore(window),{once:true});
 else mountModularCore(window);
}
