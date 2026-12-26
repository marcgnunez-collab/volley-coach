/* V21.50.0 · Enviar y recibir solo lo que cambia.
 * `volley_state` sigue siendo la única copia y siempre está completa: lo que
 * viaja es la diferencia con la última versión común, y Supabase la aplica con
 * la misma comprobación de `updated_at` (supabase/V21.50.0_enviar_solo_cambios.sql).
 * Ante cualquier duda se devuelve null y el escritor V962 usa la copia completa.
 *
 * Cambio de un objeto: {k:{campo:valor}, d:[campos quitados], p:{campo:cambio}}
 * Cambio de una lista: {a:[ [desde,cuántos] | {v:valor nuevo} | {i:posición,p:cambio} ]} */
export const RETRY_FULL_MS=10*60*1000;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const invalid=()=>Error('El cambio recibido no encaja con la versión común.');
// En JSON, un campo `undefined` no existe y NaN o Infinity son null.
const keysOf=o=>Object.keys(o).filter(k=>o[k]!==undefined);
const plain=v=>v===undefined||typeof v==='number'&&!Number.isFinite(v)?null:v;
const idOf=v=>isObj(v)&&(typeof v.id==='string'||typeof v.id==='number')?typeof v.id+':'+v.id:null;

/** Diferencia entre dos datos JSON; `undefined` si son iguales. */
export function diff(before,after){
 before=plain(before);after=plain(after);
 if(before===after)return undefined;
 if(isObj(before)&&isObj(after))return diffObject(before,after);
 if(Array.isArray(before)&&Array.isArray(after))return diffList(before,after);
 return {v:after};
}
function diffObject(before,after){
 const k={},p={},d=keysOf(before).filter(key=>!own(after,key)||after[key]===undefined);
 for(const key of keysOf(after)){
  if(!own(before,key)||before[key]===undefined){k[key]=after[key];continue;}
  const change=diff(before[key],after[key]);
  if(change===undefined)continue;
  if(own(change,'v'))k[key]=change.v;else p[key]=change;
 }
 const out={};
 if(Object.keys(k).length)out.k=k;
 if(d.length)out.d=d;
 if(Object.keys(p).length)out.p=p;
 return Object.keys(out).length?out:undefined;
}
function diffList(before,after){
 const positions=new Map(),out=[];
 before.forEach((v,i)=>{const id=idOf(v);if(id!==null)positions.set(id,positions.has(id)?-1:i);});
 for(let n=0;n<after.length;n++){
  const value=plain(after[n]),id=idOf(value);
  let i=id===null?n:positions.get(id)??-1;
  if(i>=before.length||i>=0&&idOf(before[i])!==id)i=-1;
  if(i<0){out.push({v:value});continue;}
  const change=diff(before[i],value),last=out[out.length-1];
  if(change===undefined){
   if(Array.isArray(last)&&last[0]+last[1]===i)last[1]++;else out.push([i,1]);
  }else out.push(own(change,'v')?{v:change.v}:{i,p:change});
 }
 if(before.length===after.length&&(!before.length||out.length===1&&Array.isArray(out[0])&&out[0][1]===before.length))return undefined;
 return {a:out};
}

/** Aplica un cambio sin modificar `base`. Una referencia inexistente es un error. */
export function apply(base,patch){
 if(!isObj(patch))throw invalid();
 if(own(patch,'a')){
  if(!Array.isArray(base)||!Array.isArray(patch.a))throw invalid();
  const out=[];
  for(const item of patch.a){
   if(Array.isArray(item)){
    const [from,count]=item;
    if(!Number.isInteger(from)||!Number.isInteger(count)||from<0||count<1||from+count>base.length)throw invalid();
    for(let i=from;i<from+count;i++)out.push(base[i]);
   }else if(isObj(item)&&own(item,'v'))out.push(item.v);
   else{
    if(!isObj(item)||!Number.isInteger(item.i)||item.i<0||item.i>=base.length)throw invalid();
    out.push(apply(base[item.i],item.p));
   }
  }
  return out;
 }
 if(!isObj(base))throw invalid();
 const out={...base,...patch.k};
 for(const key of patch.d||[])delete out[key];
 for(const [key,change] of Object.entries(patch.p||{})){
  if(!own(base,key))throw invalid();
  out[key]=apply(base[key],change);
 }
 return out;
}

/** El servidor ha contestado que no puede: no es un fallo de red. */
const refused=error=>!!String(error?.code||'');

export function createCloudChanges({now=()=>Date.now(),warn=()=>{}}={}){
 let pausedUntil=0,reason='',sent=0,received=0,lastBytes=0,lastFullBytes=0;
 const available=client=>typeof client?.rpc==='function'&&now()>=pausedUntil;
 function pause(error){pausedUntil=now()+RETRY_FULL_MS;reason=String(error?.code||error?.message||error).slice(0,80);warn('V21.50 se usa la copia completa',error);return null;}
 async function call(client,name,args,limit){
  const response=await limit(client.rpc(name,args));
  if(response?.error){if(refused(response.error))return pause(response.error);throw response.error;}
  return isObj(response?.data)?response.data:pause('Respuesta sin datos');
 }
 /** Sube `state` como diferencia con `base`: {stamp}, {conflict:true} o null. */
 async function push({client,base,state,stamp,limit=x=>x}){
  if(!available(client)||!isObj(base?.remote)||!base.stamp)return null;
  let patch,bytes;
  try{
   const text=JSON.stringify(state),target=JSON.parse(text);
   patch=diff(base.remote,target);if(patch===undefined)return null;
   bytes=JSON.stringify(patch).length;lastFullBytes=text.length;
   if(bytes>text.length/2)return null;
   // Comprobación final: el servidor debe acabar exactamente con este estado.
   if(diff(apply(base.remote,patch),target)!==undefined)throw invalid();
  }catch(error){return pause(error);}
  const data=await call(client,'vc2150_push',{p_from:base.stamp,p_to:stamp,p_patch:patch},limit);
  if(!data)return null;
  if(data.conflict)return {conflict:true};
  if(!data.stamp)return pause('Respuesta sin sello');
  sent++;lastBytes=bytes;reason='';return {conflict:false,stamp:String(data.stamp)};
 }
 /** Versión actual de la nube a partir de `base`, o null si hay que bajarla entera. */
 async function pull({client,base,limit=x=>x}){
  if(!available(client)||!isObj(base?.remote)||!base.stamp)return null;
  const data=await call(client,'vc2150_since',{p_from:base.stamp},limit);
  if(!data||data.full||!data.stamp||!Array.isArray(data.patches))return null;
  try{
   const state=data.patches.reduce(apply,base.remote);
   received++;reason='';return {state,updated_at:String(data.stamp)};
  }catch(error){return pause(error);}
 }
 const diagnostics=()=>({active:now()>=pausedUntil&&sent+received>0,reason,sent,received,lastBytes,lastFullBytes});
 const kb=n=>Math.max(1,Math.round(n/1024)).toLocaleString('es-ES')+' KB';
 function report(){
  if(/^(PGRST202|42883)$/.test(reason))return 'copia completa · falta activar el envío por cambios en Supabase';
  if(reason)return 'copia completa · el envío por cambios ha fallado ('+reason+')';
  if(sent)return 'solo lo que cambia · último envío '+kb(lastBytes)+' en lugar de '+kb(lastFullBytes);
  return received?'solo lo que cambia':'sin envíos en esta sesión';
 }
 return {push,pull,diagnostics,report};
}

export function installCloudChanges(win){
 win.VC_CLOUD_CHANGES=createCloudChanges({warn:(...x)=>win.console?.warn?.(...x)});
}
