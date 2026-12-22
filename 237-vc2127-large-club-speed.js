/* Volley Coach V21.27.0 · Fluidez con muchos partidos guardados.
 * Con varios partidos completos el estado no cabe sin comprimir en localStorage
 * y cada punto lo comprimía y normalizaba entero varias veces, en los dos
 * dispositivos. Aquí se obtiene el MISMO resultado con menos trabajo: ni el
 * formato guardado ni los datos cambian, y si algo falla actúa el original. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root&&root.document)root.VC_LARGE_CLUB_SPEED=api.install(root);
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='21.27.0',PREFIX='VC-LZW16-1:',MIN_CHARS=60000,MAX_KNOWN=400;
 /* Mismo LZW de 16 bits que V15.3.1, con un índice numérico en vez de textos. */
 function pack(raw){
  const input=new TextEncoder().encode(raw),out=new Uint16Array(input.length);
  const MASK=0x3ffff,keys=new Int32Array(MASK+1).fill(-1),values=new Uint16Array(MASK+1);
  let next=256,size=0,word=-1;
  for(let i=0;i<input.length;i++){
   const byte=input[i];
   if(word<0){word=byte;continue;}
   const key=word*256+byte;
   let slot=Math.imul(key,0x9e3779b1)>>>14;
   while(keys[slot]!==-1&&keys[slot]!==key)slot=(slot+1)&MASK;
   if(keys[slot]===key){word=values[slot];continue;}
   out[size++]=word;
   if(next<65536){keys[slot]=key;values[slot]=next++;}
   word=byte;
  }
  if(word>=0)out[size++]=word;
  const buf=new Uint8Array(size*2);
  for(let i=0;i<size;i++){buf[2*i]=out[i]&255;buf[2*i+1]=out[i]>>>8;}
  let binary='';for(let i=0;i<buf.length;i+=16384)binary+=String.fromCharCode.apply(null,buf.subarray(i,i+16384));
  return PREFIX+btoa(binary);
 }
 function digest(text){
  let a=0xdeadbeef,b=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (b>>>0).toString(36)+'.'+(a>>>0).toString(36)+'.'+text.length;
 }
 /* Un partido que ya salió igual de la normalización no necesita repetirla. */
 function skipKnown({ready=()=>true,stats={}}={}){
  const known=new Set();stats.reused=0;stats.normalized=0;
  return function(match,normalize){
   if(!match||typeof match!=='object'||!match.id||!Array.isArray(match.sets)||!ready())return normalize(match);
   const text=JSON.stringify(match);
   if(text.length<MIN_CHARS)return normalize(match);
   const id=digest(text);
   if(known.has(id)){stats.reused++;known.delete(id);known.add(id);return JSON.parse(text);}
   const result=normalize(match);stats.normalized++;
   if(JSON.stringify(result)===text){known.add(id);if(known.size>MAX_KNOWN)known.delete(known.values().next().value);}
   return result;
  };
 }
 /* La fecha de guardado cambia siempre; el contenido no. */
 const contentOf=raw=>raw.replace(/"(?:bibliotecaUpdatedAt|updatedAt)":"[^"]*"/,'');
 function skipRepeated(write,{read,stats={}}={}){
  let last=null;stats.repeated=0;
  return function(key,raw){
   if(typeof raw!=='string'||raw.length<MIN_CHARS)return write.apply(this,arguments);
   const id=digest(contentOf(raw));
   if(last&&last.key===key&&last.id===id&&read(key)===last.stored){stats.repeated++;return 'compacto';}
   last=null;
   const mode=write.apply(this,arguments);
   if(mode==='compacto')last={key,id,stored:read(key)};
   return mode;
  };
 }
 /* V21.27.2 · El navegador da a la app un espacio fijo. Cuando se llena, la app
  * no podía cambiar de equipo ni recibir de la nube. Primero se libera lo que
  * está repetido; si aun así no cabe, se sigue en memoria con la nube y el diario. */
 const APP='volleyCoachStateV43',LIBRARY='volleyCoachLibraryV1',PROBE='vc_space_probe';
 // Copias de versiones anteriores que la app ya no actualiza.
 const LEFTOVERS=['volley_recovery_pre_v892','volleyCoachTeamsV42','misEjerciciosVoleiV2','sesionActualVoleiV2','planificacionVoleiV3','historialVoleiV2'];
 const isFull=err=>err?.name==='QuotaExceededError'||err?.code===22||err?.code===1014||/almacenamiento local lleno|no cabe el estado local/i.test(String(err?.message||''));
 function makeRoom(write,{storage,space,onFull=()=>{}}){
  return function(key,raw){
   if(key!==APP)return write.apply(this,arguments);
   const spare=()=>{const library=storage.getItem(LIBRARY);if(library===null||!/"bibliotecaCompartida":\[\{/.test(raw))return false;storage.removeItem(LIBRARY);space.compactLibrary=true;return true;};
   const done=mode=>{
    space.full=false;
    // Deja hueco para lo pequeño: sesión de la nube, equipo activo y avisos.
    if(mode==='compacto'&&!space.compactLibrary){
     try{storage.setItem(PROBE,'x'.repeat(60000));}catch(_){spare();}
     storage.removeItem(PROBE);
    }
    return mode;
   };
   try{return done(write.apply(this,arguments));}
   catch(err){
    if(!isFull(err))throw err;
    // La biblioteca ya va dentro del estado: su segunda copia es lo primero que sobra.
    const library=space.full?null:storage.getItem(LIBRARY);
    if(library!==null&&/"bibliotecaCompartida":\[\{/.test(raw)){
     storage.removeItem(LIBRARY);
     try{const mode=write.apply(this,arguments);space.compactLibrary=true;return done(mode);}
     catch(again){try{storage.setItem(LIBRARY,library);}catch(_){}if(!isFull(again))throw again;}
    }
    const first=!space.full;space.full=true;if(first)onFull();
    if(space.depth>0)return 'memoria';
    throw err;
   }
  };
 }
 /* Mueve las copias antiguas a IndexedDB. Solo se quitan después de releerlas iguales. */
 async function moveLeftovers({storage,archive,keys=LEFTOVERS}){
  let moved=0;
  for(const key of keys){
   const value=storage.getItem(key);if(!value)continue;
   await archive.put(key,value);
   if(await archive.get(key)!==value||storage.getItem(key)!==value)continue;
   storage.removeItem(key);moved+=value.length;
  }
  return moved;
 }
 function archiveStore(win){
  const run=async(mode,op)=>{
   const db=await new Promise((resolve,reject)=>{const req=win.indexedDB.open('vc-old-copies-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('copies');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
   try{return await new Promise((resolve,reject)=>{const tx=db.transaction('copies',mode),req=op(tx.objectStore('copies'));tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(tx.error||Error('Copia interrumpida'));});}
   finally{db.close();}
  };
  return {put:(key,value)=>run('readwrite',s=>s.put(value,key)),get:key=>run('readonly',s=>s.get(key))};
 }
 function usage(storage){
  const rows=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);rows.push([key,key.length+String(storage.getItem(key)||'').length]);}
  return rows.sort((a,b)=>b[1]-a[1]);
 }
 // Solo nombres y tamaños; sin contenido ni identificadores de cuenta.
 function report(storage,space){
  const rows=usage(storage),kb=n=>Math.round(n/1024)+' KB',total=rows.reduce((n,r)=>n+r[1],0);
  return (space.full?'LLENO, ':'')+kb(total)+' de unos 5120 KB · '+rows.slice(0,6).map(([k,n])=>k.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi,'…').slice(0,40)+' '+kb(n)).join(', ');
 }
 function installSpace(win,swap){
  const storage=win.localStorage,space={full:false,depth:0,compactLibrary:false};
  try{space.compactLibrary=(storage.getItem(APP)||'').startsWith(PREFIX)&&storage.getItem(LIBRARY)===null;}catch(_){}
  const onFull=()=>{void moveLeftovers({storage,archive:archiveStore(win)}).then(moved=>{if(moved)win.guardarEstadoLocalSinCloud?.();}).catch(err=>win.console?.warn?.('V21.27.2 espacio local',err));};
  swap('vc1531WriteState',original=>makeRoom(original,{storage,space,onFull}));
  swap('guardarBibliotecaIndependiente',original=>function(){return space.compactLibrary?undefined:original.apply(this,arguments);});
  win.VC_LOCAL_SPACE={
   get full(){return space.full;},
   // Dentro de `fn`, no poder guardar aquí no cancela lo que se está haciendo.
   tolerate(fn){space.depth++;try{return fn();}finally{space.depth--;}},
   report:()=>report(storage,space)
  };
 }
 function install(win){
  const stats={};
  const swap=(name,make)=>{const original=win[name];if(typeof original==='function')win[name]=make(original);};
  swap('vc1531Pack',original=>raw=>{try{return pack(raw);}catch(_){return original(raw);}});
  swap('vc1531WriteState',original=>skipRepeated(original,{read:key=>win.localStorage.getItem(key),stats}));
  try{installSpace(win,swap);}catch(err){win.console?.warn?.('V21.27.2 espacio local',err);}
  const normalizeMatch=skipKnown({ready:()=>win.document.readyState==='complete',stats});
  return {VERSION,normalizeMatch,diagnostics:()=>({...stats})};
 }
 return {VERSION,pack,digest,skipKnown,skipRepeated,makeRoom,moveLeftovers,report,install};
});
