/* Volley Coach V21.27.0 · Fusión automática a tres bandas y versión común.
 * Compara cada dato con la última versión compartida con la nube, así que los
 * cambios hechos en dos dispositivos se combinan sin preguntar. Si ambos han
 * cambiado exactamente el mismo dato gana la edición más reciente y el motor
 * guarda antes las dos versiones en «Copias protegidas».
 * Este módulo NO escribe en Supabase: el único escritor sigue siendo V962. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root&&root.document)root.VC_SYNC_MERGE=api.install(root);
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='21.27.0',DB='vc-sync-base-v1',STORE='base',OWNER_KEY='vc2127_state_owner',SAVED_KEY='vc2156_state_saved';
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 const obj=v=>isObj(v)?v:{};
 const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
 const NONE=Symbol('no-common-version');
 // Colecciones cuyas bajas llevan marca propia (V19.1.7): sin marca no se borra nada.
 const LEGACY_TOMBS={planificacion:'v953DeletedPlanIds',historial:'v953DeletedHistoryIds',scoutingMatches:'v956DeletedScoutIds'};
 const TRACKED=new Set(['planificacion','historial','scoutingMatches','jugadores','plantillas','partidos','seasonPlan','teamGoals','scoutingGamePlans','scoutLineupTemplatesV690','scoutRivalProfilesV6100']);
 const TOMB_LISTS=new Set([...Object.values(LEGACY_TOMBS),'v1917DeletedRecords']);
 // Una configuración es un todo coherente: nunca se mezclan sus campos.
 const ATOMIC=new Set(['scoutingSettingsProfiles']);
 // Sellos y relojes: difieren entre dispositivos sin ser una edición del entrenador.
 const SOFT=new Set(['updatedAt','modifiedAt','syncModifiedAt','manualSavedAt','lastEditedAt','savedAt','trainingUpdatedAt','clockStartedAt','clockAccumulatedMs']);
 const STAMPS=['updatedAt','trainingUpdatedAt','modifiedAt','syncModifiedAt','manualSavedAt','lastEditedAt','guardadoPlanificacionEn','historialGuardadoEn','actualizadoEnSesion','realizadoEn','savedAt'];
 // El desarrollo del partido (marcador, rotación, rallies) se conserva entero de un solo lado.
 const PLAY=['sets','liveRally','currentSet','rotationNo','opponentRotationNo','servingTeam','lineup','baseLineup','lineupRoles','libero','substitutions','events','status','endedAt','workflow','finalizedByUser','resultComplete','resultCompleteAt','manualFinalResult','vc1916UndoIntent'];
 // No forman parte del contenido del club.
 const ENVELOPE=new Set(['updatedAt','v138SyncMeta','v154Activity']);
 // Cada módulo reescribe la versión de formato del partido al abrirlo.
 const FORMAT='dataVersion';
 const DEVICE_ONLY='scoutingActiveId';

 // JSON convierte NaN e Infinity en null: para la nube son el mismo dato.
 const none=v=>v===null||typeof v==='number'&&!Number.isFinite(v);
 function equal(a,b){
  if(a===b||none(a)&&none(b))return true;
  // Completar un campo ausente con su valor vacío no es una edición.
  if(a===undefined)return b===0||empty(b);
  if(b===undefined)return a===0||empty(a);
  if(Array.isArray(a)){
   if(!Array.isArray(b)||a.length!==b.length)return false;
   for(let i=0;i<a.length;i++)if(!equal(a[i],b[i]))return false;
   return true;
  }
  if(!isObj(a)||!isObj(b))return false;
  for(const k of Object.keys(a))if(k!==FORMAT&&!equal(a[k],b[k]))return false;
  for(const k of Object.keys(b))if(k!==FORMAT&&!own(a,k)&&!equal(undefined,b[k]))return false;
  return true;
 }
 const time=v=>{if(typeof v==='number')return v>1e11?v:0;const d=Date.parse(v||'');return Number.isFinite(d)?d:0;};
 const stampOf=r=>isObj(r)?Math.max(0,...STAMPS.map(k=>time(r[k]))):0;
 function idOf(r,type=''){
  if(!isObj(r))return null;
  if(r.id!==undefined&&r.id!==null&&String(r.id)!=='')return 'id:'+r.id;
  if(type==='sets'&&r.number!=null)return 'set:'+r.number;
  if(r.weekStart)return 'week:'+r.weekStart;
  if(r.key)return 'key:'+r.key;
  return null;
 }
 function index(list,type){
  const map=new Map();
  for(const r of list){const id=idOf(r,type);if(id===null||map.has(id))return null;map.set(id,r);}
  return map;
 }
 const list=v=>Array.isArray(v)?v:[];
 function tombs(team,type){
  const source=LEGACY_TOMBS[type]?team?.[LEGACY_TOMBS[type]]:team?.v1917DeletedRecords?.[type],map=new Map();
  for(const t of list(source)){const id='id:'+(isObj(t)?t.id:t);map.set(id,Math.max(map.get(id)||0,Number(t?.at)||0));}
  return map;
 }
 /* bl/br: el mismo dato en la última versión común, tal y como quedó en este
    dispositivo y en la nube. Distinguirlos evita confundir la normalización
    local de un registro con una edición real. */
 function merge(bl,br,l,r,ctx){
  if(equal(l,r))return r;
  const known=bl!==NONE&&br!==NONE;
  if(known&&equal(l,bl))return r;
  if(known&&equal(r,br))return l;
  if(l===undefined||r===undefined){
   // Editado en un lado y eliminado en el otro: se conserva la edición.
   if(known)clash(ctx);
   return l===undefined?r:l;
  }
  if(isObj(l)&&isObj(r))return mergeObject(bl,br,l,r,ctx);
  if(Array.isArray(l)&&Array.isArray(r)){
   const merged=mergeList(bl,br,l,r,ctx);if(merged)return merged;
  }
  const key=ctx.path[ctx.path.length-1];
  if(SOFT.has(key)){const a=time(l),b=time(r);return a===b?(ctx.local?l:r):a>b?l:r;}
  clash(ctx);
  // Sin versión común, un dato vacío nunca borra uno escrito.
  if(!known&&empty(l)!==empty(r))return empty(l)?r:l;
  return ctx.local?l:r;
 }
 const empty=v=>v===null||v===''||Array.isArray(v)&&!v.length||isObj(v)&&!Object.keys(v).length;
 function clash(ctx){ctx.clashes.push(ctx.path.join('/'));}
 function within(ctx,key,l,r){
  const a=stampOf(l),b=stampOf(r);
  return {clashes:ctx.clashes,path:[...ctx.path,key],local:a===b?ctx.local:a>b,forced:ctx.forced};
 }
 const at=(b,k)=>b===NONE?NONE:isObj(b)?b[k]:NONE;
 function mergeObject(bl,br,l,r,ctx){
  const out={};
  for(const k of new Set([...Object.keys(r),...Object.keys(l)])){
   const v=merge(at(bl,k),at(br,k),l[k],r[k],within(ctx,k,l[k],r[k]));
   if(v!==undefined)out[k]=v;
  }
  return out;
 }
 function mergeList(bl,br,l,r,ctx){
  const type=ctx.path[ctx.path.length-1];
  if(ATOMIC.has(type))return null;
  const li=index(l,type),ri=index(r,type);if(!li||!ri)return null;
  const known=bl!==NONE&&br!==NONE&&Array.isArray(bl)&&Array.isArray(br);
  const bli=known?index(bl,type):new Map(),bri=known?index(br,type):new Map();if(!bli||!bri)return null;
  if(type==='rallies'&&known){
   // Dos dispositivos han avanzado (o deshecho) el mismo set por separado.
   const moved=(now,base)=>[...now.keys()].some(id=>!base.has(id))||[...base.keys()].some(id=>!now.has(id));
   if(moved(li,bli)&&moved(ri,bri))clash(ctx);
  }
  const both=(map,base)=>JSON.stringify([...map.keys()].filter(id=>base.has(id)));
  const localOrder=known&&both(ri,bri)===both(bri,ri)&&both(li,bli)!==both(bli,li);
  const [first,second]=localOrder?[li,ri]:[ri,li];
  const order=[...first.keys()];
  let previous=null;
  for(const id of second.keys()){
   if(!first.has(id)){
    let i=previous===null?0:order.indexOf(previous)+1;
    if(previous!==null)while(i<order.length&&!second.has(order[i]))i++;
    order.splice(i,0,id);
   }
   previous=id;
  }
  const out=[];
  for(const id of order){
   const a=li.get(id),b=ri.get(id);
   if(a!==undefined&&b!==undefined){
    const inner=within(ctx,id,a,b);
    out.push(ctx.type==='scoutingMatches'||type==='scoutingMatches'?mergeMatch(known?bli.get(id)??NONE:NONE,known?bri.get(id)??NONE:NONE,a,b,inner):merge(known&&bli.has(id)?bli.get(id):NONE,known&&bri.has(id)?bri.get(id):NONE,a,b,inner));
    continue;
   }
   const record=a??b,base=a!==undefined?bli.get(id):bri.get(id);
   const deletedAt=ctx.tombs?.get(id)||0;
   if(deletedAt){
    // Solo sobrevive si se ha editado DESPUÉS de eliminarlo.
    if(stampOf(record)>deletedAt)out.push(record);
    else if(base!==undefined&&!equal(record,base))ctx.clashes.push([...ctx.path,id].join('/'));
    continue;
   }
   if(ctx.tombs&&/^id:\d+$/.test(id)){out.push(record);continue;}
   if(base===undefined)out.push(record);
   else if(!equal(record,base)){ctx.clashes.push([...ctx.path,id].join('/'));out.push(record);}
  }
  return out;
 }
 function rallyWeight(m){
  let n=list(m?.liveRally?.actions).length;
  for(const s of list(m?.sets))for(const r of list(s?.rallies))n+=1000+list(r?.actions).length;
  return n;
 }
 function mergeMatch(bl,br,l,r,ctx){
  if(equal(l,r))return r;
  if(bl!==NONE&&equal(l,bl))return r;
  if(br!==NONE&&equal(r,br))return l;
  if(bl===NONE||br===NONE){
   // Sin versión común no se puede saber qué se deshizo: se conserva el más completo.
   const a=rallyWeight(l),b=rallyWeight(r);clash(ctx);
   return a===b?(ctx.local?l:r):a>b?l:r;
  }
  const inner={...ctx,clashes:[]},out=mergeObject(bl,br,l,r,inner),depth=ctx.path.length;
  const broken=inner.clashes.some(p=>PLAY.includes(p.split('/')[depth]));
  if(broken){
   const a=rallyWeight(l),b=rallyWeight(r),side=(a===b?ctx.local:a>b)?l:r;
   for(const k of PLAY){if(own(side,k))out[k]=side[k];else delete out[k];}
  }else if(l.liveRally?.id!==r.liveRally?.id){
   /* V21.56: son dos jugadas distintas y nunca se mezclan. Una ya cerrada no
      sigue en curso; si ninguna lo está, vale la del lado que cambió de jugada. */
   const open=m=>!list(out.sets).some(s=>list(s?.rallies).some(x=>x?.id===m.liveRally?.id));
   const side=open(l)!==open(r)?(open(l)?l:r):l.liveRally?.id===bl.liveRally?.id?r:l;
   if(side.liveRally===undefined)delete out.liveRally;else out.liveRally=side.liveRally;
  }
  ctx.clashes.push(...inner.clashes);
  return out;
 }
 function mergeTombs(l,r){
  const map=new Map();
  for(const t of [...list(l),...list(r)]){const id=isObj(t)?t.id:t,when=Number(t?.at)||0;map.set(String(id),{id,at:Math.max(when,map.get(String(id))?.at||0)});}
  return [...map.values()].sort((a,b)=>b.at-a.at||Number(b.id)-Number(a.id));
 }
 function mergeTeam(bl,br,l,r,ctx){
  if(l===undefined||r===undefined)return l===undefined?r:l;
  const out={};
  for(const k of new Set([...Object.keys(r),...Object.keys(l)])){
   if(k===DEVICE_ONLY)continue;
   if(k==='v1917DeletedRecords'){
    out[k]={};for(const t of new Set([...Object.keys(obj(l[k])),...Object.keys(obj(r[k]))]))out[k][t]=mergeTombs(l[k]?.[t],r[k]?.[t]);
    continue;
   }
   if(TOMB_LISTS.has(k)){out[k]=mergeTombs(l[k],r[k]);continue;}
   const inner=within(ctx,k,l[k],r[k]);
   if(TRACKED.has(k)){inner.tombs=tombs(l,k);for(const [id,when] of tombs(r,k))inner.tombs.set(id,Math.max(when,inner.tombs.get(id)||0));}
   const v=merge(at(bl,k),at(br,k),l[k],r[k],inner);
   if(v!==undefined)out[k]=v;
  }
  return out;
 }
 /* Cada dispositivo decide qué partido tiene abierto. Los partidos iguales se
    dejan como ya estaban aquí: así no hay que volver a normalizarlos. */
 function keepDeviceView(state,local){
  for(const [id,team] of Object.entries(obj(state?.equiposData))){
   if(!isObj(team))continue;
   const own=index(list(local?.equiposData?.[id]?.scoutingMatches),'scoutingMatches');
   if(own&&Array.isArray(team.scoutingMatches))team.scoutingMatches=team.scoutingMatches.map(m=>{const l=own.get(idOf(m));return l!==undefined&&equal(l,m)?l:m;});
   const mine=local?.equiposData?.[id]?.[DEVICE_ONLY];
   if(mine!=null&&list(team.scoutingMatches).some(m=>Number(m?.id)===Number(mine)))team[DEVICE_ONLY]=mine;
  }
  return state;
 }
 function mergeStates(base,local,remote){
  const ctx={clashes:[],path:[],local:!!base},out={};
  const bl=base?base.local:NONE,br=base?base.remote:NONE;
  for(const k of new Set([...Object.keys(obj(remote)),...Object.keys(obj(local))])){
   if(k==='equiposData'){
    out[k]={};
    for(const t of new Set([...Object.keys(obj(remote[k])),...Object.keys(obj(local[k]))])){
     const l=local[k]?.[t],r=remote[k]?.[t],inner=within({...ctx,path:[k]},t,l,r);
     const team=mergeTeam(at(at(bl,k),t)??NONE,at(at(br,k),t)??NONE,l,r,inner);
     out[k][t]=isObj(team)?{...team,[DEVICE_ONLY]:l?.[DEVICE_ONLY]??r?.[DEVICE_ONLY]??null}:team;
    }
   }else if(ENVELOPE.has(k))out[k]=remote[k]??local[k];
   else out[k]=merge(at(bl,k),at(br,k),local[k],remote[k],within(ctx,k,local[k],remote[k]));
  }
  return {state:keepDeviceView(clone(out),local),clashes:ctx.clashes};
 }
 /* Versión común tras combinar: `after` es cómo ha quedado este dispositivo.
    Lo que aún no está en la nube NO es común; darlo por común haría que la
    siguiente versión recibida lo borrase por parecer un dato sin cambios. */
 function commonLocal(incoming,after,remote,type=''){
  if(equal(incoming,remote))return after;
  if(isObj(incoming)&&isObj(after)&&isObj(remote)){
   const out={};
   for(const k of Object.keys(remote)){const v=commonLocal(incoming[k],after[k],remote[k],k);if(v!==undefined)out[k]=v;}
   return out;
  }
  if(Array.isArray(incoming)&&Array.isArray(after)&&Array.isArray(remote)&&!ATOMIC.has(type)){
   const ii=index(incoming,type),ai=index(after,type),ri=index(remote,type);
   if(ii&&ai&&ri)return [...ri].map(([id,r])=>commonLocal(ii.get(id),ai.get(id),r)).filter(v=>v!==undefined);
  }
  return remote;
 }
 /* ¿Hay algo que otro dispositivo necesite recibir? */
 function sameContent(a,b){
  const strip=s=>{const o={};for(const [k,v] of Object.entries(obj(s)))if(!ENVELOPE.has(k))o[k]=v;
   o.equiposData=Object.fromEntries(Object.entries(obj(s?.equiposData)).map(([id,t])=>{if(!isObj(t))return [id,t];const {[DEVICE_ONLY]:_,...rest}=t;return [id,rest];}));
   return o;};
  return equal(strip(a),strip(b));
 }

 function createBaseStore({read,write,saveDelay=3000,setTimer=setTimeout,clearTimer=clearTimeout,tab='',owns=o=>o===tab,diskAtOpen=0,diskNow=()=>0,beforeWrite=()=>{},onError=()=>{}}={}){
  let current=null,loaded='',timer=null,newer=null;
  /* La versión común solo es válida para los datos que guardó esta misma
     pestaña. Si otra pestaña ha escrito después, se vuelve a leer la nube. */
  async function load(account){
   if(loaded===account)return current;
   let saved=null;
   try{saved=await read(account);}catch(err){onError(err);}
   if(loaded===account)return current;
   const complete=!!saved&&!!saved.owner&&isObj(saved.local)&&isObj(saved.remote);
   /* V21.56: el navegador escribe localStorage en el disco con retraso. Tras un
      apagón puede volver uno anterior a esta versión común: compararlos haría
      pasar por borrado lo que solo falta en el disco. Se recupera primero. */
   const behind=complete&&Number(saved.disk)>diskAtOpen;
   if(behind)newer={account,state:saved.local,at:Number(saved.at)||0};
   current=complete&&(behind||owns(saved.owner))?saved:null;
   loaded=account;return current;
  }
  async function flush(){
   if(timer!==null)clearTimer(timer);timer=null;
   if(!current)return;
   // Los datos locales se guardan antes: una versión común más nueva que ellos
   // haría pasar por ediciones lo que solo es un estado antiguo.
   try{beforeWrite();await write({...current,owner:tab,disk:diskNow()});}catch(err){onError(err);}
  }
  function set(account,stamp,remote,local){
   current={account,stamp:String(stamp),remote,local,at:Date.now()};loaded=account;
   if(timer!==null)clearTimer(timer);timer=setTimer(()=>void flush(),saveDelay);
  }
  /** Lo que este dispositivo tenía y su disco ha perdido: {state,at}, una sola vez. */
  const takeNewer=account=>{const x=newer?.account===account?newer:null;if(x)newer=null;return x;};
  return {load,set,flush,takeNewer,get:account=>loaded===account?current:null};
 }
 function browserStore(win){
  let opening=null;
  const open=()=>opening||(opening=new Promise((resolve,reject)=>{
   const req=win.indexedDB.open(DB,1);
   req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'account'});
   req.onsuccess=()=>{const db=req.result;db.onclose=()=>{opening=null;};db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
   req.onerror=()=>reject(req.error);
  }).catch(e=>{opening=null;throw e;}));
  // iOS puede cerrar IndexedDB al suspender la app: se reabre una vez.
  async function run(mode,op,retry=true){
   const db=await open();
   try{
    return await new Promise((resolve,reject)=>{
     const tx=db.transaction(STORE,mode),req=op(tx.objectStore(STORE));
     tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(tx.error||Error('IndexedDB interrumpido'));
    });
   }catch(err){if(!retry)throw err;opening=null;return run(mode,op,false);}
  }
  return {read:account=>run('readonly',s=>s.get(account)),write:entry=>run('readwrite',s=>s.put(entry))};
 }
 function install(win){
  const tab=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  // Va en el mismo almacén que los datos: si el disco pierde uno, pierde los dos.
  let disk=0;try{disk=Number(win.localStorage.getItem(SAVED_KEY))||0;}catch(_){}
  const diskAtOpen=disk;
  const claim=()=>{disk=Math.max(Date.now(),disk+1);try{win.localStorage.setItem(OWNER_KEY,tab);win.localStorage.setItem(SAVED_KEY,String(disk));}catch(_){}};
  // Se lee antes de que esta pestaña guarde nada.
  let previous='';try{previous=win.localStorage.getItem(OWNER_KEY)||'';}catch(_){}
  const base=createBaseStore({...browserStore(win),tab,owns:o=>o===tab||o===previous,diskAtOpen,
   // Sin espacio, lo último no ha llegado al disco: la versión común es la más nueva.
   diskNow:()=>win.VC_LOCAL_SPACE?.full?Math.max(Date.now(),disk+1):disk,
   beforeWrite:()=>{win.guardarEquipoEnMemoria?.();win.guardarEstadoLocalSinCloud?.();},
   setTimer:(f,ms)=>win.setTimeout(f,ms),clearTimer:t=>win.clearTimeout(t),
   onError:e=>win.console?.warn?.('V21.27 versión común',e)});
  win.document.addEventListener('visibilitychange',()=>{if(win.document.visibilityState==='hidden')void base.flush();});
  return {VERSION,mergeStates,commonLocal,sameContent,keepDeviceView,claim,base,diskAtOpen};
 }
 return {VERSION,mergeStates,commonLocal,sameContent,keepDeviceView,createBaseStore,equal,install};
});
