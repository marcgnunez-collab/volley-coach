/* Pure video health projections; never own capture or storage. */
export const MB=1024*1024;
const safeNum=v=>v===null||v===undefined||v===''||typeof v==='boolean'?null:(Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null);
export const formatBytes=v=>{
 const n=safeNum(v);if(n===null)return 'No disponible';
 if(n<MB)return `${Math.round(n/1024)} KB`;
 if(n<1024*MB)return `${(n/MB).toFixed(1)} MB`;
 return `${(n/(1024*MB)).toFixed(2)} GB`;
};
export function remainingMinutes(freeBytes,bitrate){
 const free=safeNum(freeBytes),rate=safeNum(bitrate);
 if(free===null||rate===null||rate===0)return null;
 // 20% margin for container, browser metadata and filesystem variability.
 return Math.floor((free*8)/(rate*1.2*60));
}
export function recorderState(d={}){
 if(d.writeError||d.recorderError)return {level:'error',label:'Revisar grabación',detail:String(d.writeError||d.recorderError)};
 if(d.stopping)return {level:'wait',label:'Finalizando archivo',detail:'No cierres la pestaña hasta que termine.'};
 if(d.active&&d.paused)return {level:'wait',label:'REC en pausa',detail:'Los fragmentos confirmados continúan guardados.'};
 if(d.active&&Number(d.pendingWrites)>6)return {level:'wait',label:'REC · guardado retrasado',detail:'Hay varios fragmentos esperando escritura.'};
 if(d.active)return {level:'rec',label:'Grabando',detail:'Se está grabando desde LIVE, no desde Delay.'};
 return {level:'idle',label:'Grabación detenida',detail:'Inicia una fuente LIVE antes de grabar.'};
}
export function delayState(d={}){
 if(d.error)return {level:'error',label:'Error de Delay',detail:String(d.error)};
 if(d.starting||d.recoveryInProgress)return {level:'wait',label:'Preparando señal',detail:'Esperando al motor de captura.'};
 if(!d.running)return {level:'idle',label:'Delay detenido',detail:'Se necesita una cámara o transmisión LIVE.'};
 const span=safeNum(d.buffered)||0,needed=(safeNum(d.delaySeconds)||10)+0.65;
 if(span<needed)return {level:'wait',label:'Preparando búfer',detail:`${span.toFixed(1)} s disponibles; objetivo de ${Math.round(needed)} s.`};
 if(Number(d.lastChunkAgeMs)>5000)return {level:'wait',label:'Señal de Delay inestable',detail:'No llegan nuevos fragmentos con regularidad.'};
 return {level:'ready',label:'Delay disponible',detail:`${span.toFixed(1)} s en búfer · ${safeNum(d.delaySeconds)||10} s configurados.`};
}
export function storageState(info,bitrate){
 const free=info&&safeNum(info.quota)!==null&&safeNum(info.usage)!==null?Math.max(0,Number(info.quota)-Number(info.usage)):null;
 const mins=remainingMinutes(free,bitrate);
 const level=free===null?'unknown':free<150*MB?'error':free<500*MB?'warn':'ok';
 return {free,minutes:mins,level,text:free===null?'Cuota no disponible':`${formatBytes(free)} libres`,estimate:mins===null?'Duración desconocida':`≈ ${mins} min a la calidad elegida`};
}
