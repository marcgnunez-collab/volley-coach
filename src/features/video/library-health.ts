/* V20.7.19 · Typed Video Library health.
 * Read-only V19.2.5 browser behaviour, now shipped in the existing Vite domain
 * bundle. No recording, delete, recovery or synchronization writer is added.
 */
export const LIBRARY_HEALTH_VERSION='19.2.5' as const;
const DB='VolleyCoachRecordingsV770',MB=1048576;

export interface RecordingReference{
 readonly id:string|number;
 readonly filename?:string;
 readonly mode?:string;
 readonly chunkCount?:number;
 readonly completed?:boolean;
 readonly training?:{readonly team?:string}|null;
 readonly match?:{readonly opponent?:string}|null;
}
export interface StorageEstimate{readonly quota?:number;readonly usage?:number;}
export interface LibraryQuota{
 readonly known:boolean;
 readonly free:number|null;
 readonly risk:'unknown'|'critical'|'low'|'ok';
 readonly minutes:number|null;
 readonly quota?:number;
 readonly used?:number;
}
export interface LibraryChunkCheck{
 readonly count:number;
 readonly firstGap:number|null;
 readonly contiguous:boolean;
 readonly missingExpected?:boolean;
}
export interface LibraryClassification{
 readonly status:'missing'|'active'|'external'|'unknown'|'empty'|'damaged'|'recoverable'|'available';
 readonly text:string;
}
export interface LibraryHealthApi{
 readonly version:'19.2.5';
 readonly refresh:()=>Promise<boolean>;
 readonly verify:()=>Promise<boolean>;
 readonly diagnostics:()=>Readonly<{version:'19.2.5';records:number;storage:unknown;readOnly:true;recorderReplaced:false}>;
}
export type VideoLibraryWindow=Window&typeof globalThis&{
 VC_RECORDING_PRO?:{list:()=>Promise<RecordingReference[]>};
 vcRecordingDiagnostics?:()=>{active?:boolean;sessionId?:string;recordingBitrate?:number};
 VC_LIBRARY_HEALTH_1925?:LibraryHealthApi;
};

export const formatLibraryBytes=(value:unknown):string=>{
 const n=Number(value);
 return Number.isFinite(n)&&n>=0?
  n>=1073741824?(n/1073741824).toFixed(2)+' GB':(n/MB).toFixed(1)+' MB':'—';
};
export const recordingKind=(record:RecordingReference):'training'|'matches'|'unlinked'=>
 record?.training?'training':record?.match?'matches':'unlinked';
export const recordingLabel=(record:RecordingReference):string=>
 recordingKind(record)==='training'?`Entrenamiento · ${record.training?.team||'Equipo'}`:
 recordingKind(record)==='matches'?`Partido · ${record.match?.opponent||'Rival'}`:'Sin vincular';

export function inspectLibraryQuota(estimate:StorageEstimate|null|undefined,bitrate:unknown=3500000):LibraryQuota{
 const quota=Number(estimate?.quota),used=Number(estimate?.usage);
 if(!Number.isFinite(quota)||quota<=0||!Number.isFinite(used)||used<0)
  return {known:false,free:null,risk:'unknown',minutes:null};
 const free=Math.max(0,quota-used),risk=free<150*MB?'critical':(free<500*MB||free/quota<0.1)?'low':'ok';
 const bps=Number(bitrate)>0?Number(bitrate):3500000;
 return {known:true,free,quota,used,risk,minutes:Math.floor(free/(bps/8*1.15)/60)};
}
export function auditLibraryIndices(keys:readonly number[],record:Pick<RecordingReference,'chunkCount'>|null|undefined):LibraryChunkCheck{
 let count=0,firstGap:number|null=null,previous=-1;
 for(const index of keys){
  if(!Number.isSafeInteger(index)||index<0){if(firstGap===null)firstGap=count;break;}
  if(index!==previous+1&&firstGap===null)firstGap=previous+1;
  previous=index;count++;
 }
 const missingExpected=Number.isSafeInteger(Number(record?.chunkCount))&&Number(record?.chunkCount)>count;
 return {count,firstGap,missingExpected,contiguous:firstGap===null&&!missingExpected};
}
export function classifyLibraryRecording(
 record:RecordingReference|null|undefined,check:LibraryChunkCheck|null|undefined,activeId:unknown
):LibraryClassification{
 if(!record)return {status:'missing',text:'Sesión no disponible'};
 if(String(record.id)===String(activeId||'')&&activeId)return {status:'active',text:'REC en curso; comprobar después de detener'};
 if(record.mode==='disk')return {status:'external',text:'Archivo externo: verificar su existencia y reproducción manualmente'};
 if(!check||typeof check.count!=='number')return {status:'unknown',text:'Verificación no ejecutada'};
 if(check.count===0)return {status:'empty',text:'No hay fragmentos recuperables'};
 if(!check.contiguous)return {status:'damaged',text:`Fragmentos discontinuos (primer hueco: ${check.firstGap??'sin identificar'}). No borrar; intentar recuperación técnica.`};
 if(!record.completed)return {status:'recoverable',text:`Sesión interrumpida · ${check.count} fragmentos continuos recuperables; comprobar reproducción tras exportar`};
 return {status:'available',text:`${check.count} fragmentos continuos. La integridad estructural no garantiza que el códec se reproduzca.`};
}

/** IndexedDB cursor only reads primary keys. onupgradeneeded always aborts. */
export async function inspectLibraryChunks(
 id:unknown,storage:IDBFactory|undefined,Range:typeof IDBKeyRange|undefined
):Promise<LibraryChunkCheck>{
 if(!id)throw Error('Selecciona una grabación.');
 if(!storage||!Range)throw Error('Este navegador no permite inspeccionar IndexedDB.');
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=storage.open(DB,1);
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||Error('No se puede abrir la videoteca'));
  req.onupgradeneeded=()=>{req.transaction?.abort();};
 });
 try{return await new Promise<LibraryChunkCheck>((resolve,reject)=>{
  let count=0,firstGap:number|null=null,previous=-1;
  const tx=db.transaction('chunks','readonly');
  const store=tx.objectStore('chunks'),idx=store.index('sessionId');
  const req=idx.openKeyCursor(Range.only(String(id)));
  req.onsuccess=()=>{
   const cursor=req.result;if(!cursor)return;
   const key=String(cursor.primaryKey),prefix=String(id)+':';
   const suffix=key.startsWith(prefix)?key.slice(prefix.length):'';
   const number=/^\d+$/.test(suffix)?Number(suffix):NaN;
   if(!Number.isSafeInteger(number)||number!==previous+1){if(firstGap===null)firstGap=previous+1;}
   previous=number;count++;cursor.continue();
  };
  req.onerror=()=>reject(req.error||Error('Error leyendo índices de fragmentos'));
  tx.oncomplete=()=>resolve({count,firstGap,contiguous:firstGap===null});
  tx.onerror=()=>reject(tx.error||Error('Error consultando la videoteca'));
  tx.onabort=()=>reject(tx.error||Error('La inspección ha sido cancelada'));
 });}finally{db.close();}
}

const mounted=new WeakSet<Window>();
/** Called during the existing Vite bootstrap, without registering a new script. */
export function mountVideoLibraryHealth(root:VideoLibraryWindow):boolean{
 const doc=root.document;if(!doc)return false;
 if(mounted.has(root))return true;
 mounted.add(root);
 let attempts=0;
 function install():boolean{
  const header=doc.getElementById('vc183-library-heading'),studio=doc.getElementById('scout-video-hub');
  if(!header||!studio||typeof root.VC_RECORDING_PRO?.list!=='function')return false;
  if(doc.getElementById('vc1925-health'))return true;
  const panel=doc.createElement('section');panel.id='vc1925-health';panel.setAttribute('aria-label','Estado y recuperación de la videoteca');
  panel.innerHTML='<div class="vc1925-heading"><strong>Salud de la videoteca</strong><span id="vc1925-storage">Comprobar almacenamiento</span></div><p id="vc1925-help">Los vídeos permanecen en este dispositivo. Haz una copia exportando los archivos importantes.</p><div class="vc1925-actions"><button type="button" id="vc1925-refresh">Comprobar espacio</button><button type="button" id="vc1925-persist">Proteger almacenamiento</button><label>Grabación a verificar <select id="vc1925-select"><option value="">Selecciona una grabación</option></select></label><button type="button" id="vc1925-verify">Verificar fragmentos</button></div><p id="vc1925-result" role="status" aria-live="polite">Elige una grabación para comprobar que sus fragmentos están presentes y ordenados.</p>';
  header.appendChild(panel);
  const $=(id:string)=>doc.getElementById(id)!;
  let records:RecordingReference[]=[],busy=false;
  let lastCheck:{count:number;storage:LibraryQuota;persisted:boolean}|null=null;
  const say=(message:string,bad=false)=>{const element=$('vc1925-result');if(element){element.textContent=String(message);element.dataset.error=bad?'true':'false';}};
  async function refresh():Promise<boolean>{
   if(busy)return false;busy=true;
   try{
    records=await root.VC_RECORDING_PRO!.list();
    const select=$('vc1925-select') as HTMLSelectElement,previous=select.value;
    const recording=root.vcRecordingDiagnostics?.();
    const isActive=(item:RecordingReference)=>!!recording?.active&&String(item.id)===String(recording.sessionId);
    select.replaceChildren();
    const placeholder=doc.createElement('option');placeholder.value='';placeholder.textContent='Selecciona una grabación';select.append(placeholder);
    for(const item of records){
     const option=doc.createElement('option');option.value=String(item.id);
     option.textContent=`${item.filename||item.id} · ${recordingLabel(item)} · ${isActive(item)?'REC en curso':item.completed?'Finalizada':item.mode==='disk'?'Archivo externo sin finalizar':'Interrumpida'}`;
     select.append(option);
    }
    if(records.some(record=>String(record.id)===previous))select.value=previous;
    let estimate:StorageEstimate|null=null;try{estimate=await root.navigator?.storage?.estimate?.()??null;}catch(_){}
    const status=inspectLibraryQuota(estimate,root.vcRecordingDiagnostics?.()?.recordingBitrate);
    let persisted=false;try{persisted=!!(await root.navigator?.storage?.persisted?.());}catch(_){}
    $('vc1925-storage').textContent=status.known?`${formatLibraryBytes(status.free)} libres · ${status.minutes} min aprox. · ${persisted?'Protegido':'Sin protección garantizada'}`:`Cuota desconocida · ${persisted?'Protegido':'Sin protección garantizada'}`;
    $('vc1925-storage').dataset.level=status.risk;
    $('vc1925-help').textContent=`${records.length} sesiones locales · ${records.filter(x=>!x.completed&&x.mode!=='disk'&&!isActive(x)).length} interrumpidas · ${records.filter(x=>x.mode==='disk').length} guardadas en disco externo. Los vídeos no se sincronizan automáticamente.`;
    if(status.risk==='critical')say('Espacio disponible crítico: exporta grabaciones y no empieces REC recuperable sin liberar espacio.',true);
    lastCheck={count:records.length,storage:status,persisted};return true;
   }catch(err){say('No se pudo consultar la videoteca: '+String(err instanceof Error?err.message:err),true);return false;}
   finally{busy=false;}
  }
  async function verify():Promise<boolean>{
   if(busy)return false;
   const id=($('vc1925-select') as HTMLSelectElement).value,rec=records.find(x=>String(x.id)===String(id));
   if(!rec){say('Selecciona una grabación.',true);return false;}
   const activeId=root.vcRecordingDiagnostics?.()?.active?root.vcRecordingDiagnostics?.()?.sessionId:null;
   if(rec.mode==='disk'||String(id)===String(activeId||'')){
    const result=classifyLibraryRecording(rec,null,activeId);say(result.text,result.status==='active');return false;
   }
   busy=true;say('Comprobando los índices de fragmentos sin cargar el vídeo en memoria…');
   try{
    const scan=await inspectLibraryChunks(id,root.indexedDB,root.IDBKeyRange);
    const integrity={...scan,missingExpected:Number(rec.chunkCount||0)>scan.count};
    integrity.contiguous=integrity.contiguous&&!integrity.missingExpected;
    const current=root.vcRecordingDiagnostics?.();
    const status=classifyLibraryRecording(rec,integrity,current?.active?current.sessionId:null);
    say(status.text,['damaged','empty'].includes(status.status));
    return status.status==='available'||status.status==='recoverable';
   }catch(err){say('No se pudo comprobar la grabación: '+String(err instanceof Error?err.message:err),true);return false;}
   finally{busy=false;}
  }
  $('vc1925-refresh').addEventListener('click',()=>{void refresh();});
  $('vc1925-verify').addEventListener('click',()=>{void verify();});
  $('vc1925-persist').addEventListener('click',async()=>{
   try{
    if(typeof root.navigator?.storage?.persist!=='function'){say('El navegador no permite solicitar almacenamiento persistente; exporta las grabaciones.',true);return;}
    const ok=await root.navigator.storage.persist();
    say(ok?'Protección de almacenamiento concedida. Mantén igualmente copias exportadas.':'El navegador no concedió persistencia. Mantén copias exportadas.',!ok);
    await refresh();
   }catch(err){say('No se pudo solicitar protección: '+String(err instanceof Error?err.message:err),true);}
  });
  if(typeof root.MutationObserver==='function'){
   const observer=new root.MutationObserver(()=>{
    if(studio.dataset.vc183Screen==='biblioteca')void refresh();
   });
   observer.observe(studio,{attributes:true,attributeFilter:['data-vc183-screen']});
  }
  root.VC_LIBRARY_HEALTH_1925={
   version:LIBRARY_HEALTH_VERSION,refresh,verify,
   diagnostics:()=>({version:LIBRARY_HEALTH_VERSION,records:records.length,storage:lastCheck,
    readOnly:true,recorderReplaced:false})
  };
  if(studio.dataset.vc183Screen==='biblioteca')void refresh();
  return true;
 }
 function boot(){if(install())return;if(++attempts<60)root.setTimeout?.(boot,250);}
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 return true;
}
