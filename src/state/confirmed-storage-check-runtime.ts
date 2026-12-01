/* V20.7.20 · One manual-only overview of the two non-authoritative replicas.
 * Never reads private records into the report, never opens a new DB itself,
 * never saves, deletes, restores or sends data to Supabase.
 */
import {readConfirmedClubState,CONFIRMED_CLUB_STORAGE_KEY,
 type ConfirmedClubReadPort} from './confirmed-club-state';

export type StorageCopyStatus='verified'|'missing'|'different'|'incomplete'|
 'unavailable'|'error'|'stale';
export interface CopyCheck{
 readonly status:StorageCopyStatus;
 readonly records:number|null;
 readonly pendingIds:number|null;
}
export interface ConfirmedStorageReport{
 readonly version:'20.7.20';
 readonly readOnly:true;
 readonly authoritative:false;
 readonly cloud:'not-checked';
 readonly overall:'verified'|'attention'|'blocked';
 readonly primary:'confirmed'|'missing'|'changed'|'invalid';
 readonly players:Readonly<CopyCheck>;
 readonly training:Readonly<CopyCheck>;
}
type ReplicaCheck={
 readonly VERSION:string;
 readonly manualOnly:true;
 readonly authoritative:false;
 readonly inspect:()=>Promise<unknown>;
};
export type ConfirmedStorageWindow=Window&ConfirmedClubReadPort&{
 VC_PLAYER_SHADOW_20567?:ReplicaCheck;
 VC_TRAINING_SHADOW_20572?:ReplicaCheck;
 VC_CONFIRMED_STORAGE_20720?:Readonly<ConfirmedStorageAPI>;
};
export interface ConfirmedStorageAPI{
 readonly VERSION:'20.7.20';
 readonly readOnly:true;
 readonly manualOnly:true;
 readonly inspect:()=>Promise<Readonly<ConfirmedStorageReport>>;
}
const EMPTY=Object.freeze({status:'unavailable',records:null,pendingIds:null}) as Readonly<CopyCheck>;
const MAX_SOURCE=12000000;
const result=(status:StorageCopyStatus,records:number|null=null,pendingIds:number|null=null):Readonly<CopyCheck>=>
 Object.freeze({status,records,pendingIds});
const report=(primary:ConfirmedStorageReport['primary'],players:Readonly<CopyCheck>,
 training:Readonly<CopyCheck>):Readonly<ConfirmedStorageReport>=>{
 const statuses=[players.status,training.status];
 const overall=primary!=='confirmed'||statuses.some(s=>['different','incomplete','error','stale'].includes(s))?
  'blocked':statuses.every(s=>s==='verified')?'verified':'attention';
 return Object.freeze({
  version:'20.7.20' as const,readOnly:true as const,authoritative:false as const,
  cloud:'not-checked' as const,overall,primary,players,training
 });
};
const safeCount=(value:unknown):number|null=>
 typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?value:null;
const trusted=(value:ReplicaCheck|undefined,version:string):value is ReplicaCheck=>
 !!value&&value.VERSION===version&&value.manualOnly===true&&
 value.authoritative===false&&typeof value.inspect==='function';

/** A failing/absent replica cannot be reported as verified. */
export async function inspectConfirmedStorage(win:ConfirmedStorageWindow):Promise<Readonly<ConfirmedStorageReport>>{
 let baseline:string|null=null;
 try{
  baseline=win.localStorage.getItem(CONFIRMED_CLUB_STORAGE_KEY);
  if(!baseline)return report('missing',EMPTY,EMPTY);
  const raw=readConfirmedClubState(win,{
   missing:'Guardado principal no disponible',compact:'Descompresión principal no disponible'
  });
  if(typeof raw!=='string'||!raw||raw.length>MAX_SOURCE)
   return report('invalid',EMPTY,EMPTY);
  // The original storage is JSON. A nonempty or decompressed string is not
  // enough to certify it: malformed bytes must never produce "verified".
  const parsed:unknown=JSON.parse(raw);
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))
   return report('invalid',EMPTY,EMPTY);
  if(win.localStorage.getItem(CONFIRMED_CLUB_STORAGE_KEY)!==baseline)
   return report('changed',EMPTY,EMPTY);
 }catch(_){return report('invalid',EMPTY,EMPTY);}

 const current=()=>{
  try{return win.localStorage.getItem(CONFIRMED_CLUB_STORAGE_KEY)===baseline}
  catch(_){return false}
 };
 const inspect=async(replica:ReplicaCheck|undefined,version:string):Promise<Readonly<CopyCheck>>=>{
  if(!trusted(replica,version))return EMPTY;
  try{
   const raw=await replica.inspect();
   if(!current())return result('stale');
   if(!raw||typeof raw!=='object')return result('error');
   const item=raw as Record<string,unknown>;
   if(item.readOnly!==true||item.authoritative!==false)return result('error');
   const status=item.status;
   if(status!=='verified'&&status!=='missing'&&status!=='different'&&status!=='incomplete')
    return result('error');
   const records=safeCount(item.records),pendingIds=safeCount(item.pendingIds);
   // A success result without counts, or with unassigned identities, cannot
   // be evidence that a verified mirror matches the confirmed club.
   if(status==='verified'&&(records===null||pendingIds!==0))
    return result('error');
   return result(status,records,pendingIds);
  }catch(_){return current()?result('error'):result('stale');}
 };
 const players=await inspect(win.VC_PLAYER_SHADOW_20567,'20.5.67');
 if(!current())return report('changed',result('stale'),EMPTY);
 const training=await inspect(win.VC_TRAINING_SHADOW_20572,'20.5.72');
 if(!current())return report('changed',players,result('stale'));
 return report('confirmed',players,training);
}

const installed=new WeakMap<Window,Readonly<ConfirmedStorageAPI>>();
const attached=new WeakSet<HTMLButtonElement>();
/** One click handler, no timers, cloud listeners, repair or startup inspection. */
export function mountConfirmedStoragePanel(win:ConfirmedStorageWindow):Readonly<ConfirmedStorageAPI>|null{
 const button=win.document.getElementById('vc20720-check-storage') as HTMLButtonElement|null;
 const output=win.document.getElementById('vc20720-storage-status');
 if(!button||!output)return null;
 let api=installed.get(win);
 if(!api){
  api=Object.freeze({VERSION:'20.7.20' as const,readOnly:true as const,
   manualOnly:true as const,inspect:()=>inspectConfirmedStorage(win)});
  installed.set(win,api);win.VC_CONFIRMED_STORAGE_20720=api;
 }
 if(attached.has(button))return api;
 attached.add(button);
 let busy=false;
 button.addEventListener('click',()=>{
  if(busy)return;
  busy=true;button.disabled=true;
  output.textContent='Comparando el guardado confirmado con las copias de jugadores y entrenamientos…';
  void api!.inspect().then(value=>{
   const word=(copy:Readonly<CopyCheck>)=>copy.status==='verified'? `Verificada (${copy.records??'—'})`:
    copy.status==='missing'?'Sin copia':
    copy.status==='unavailable'?'No disponible':
    copy.status==='stale'?'El club cambió':
    copy.status==='incomplete'?'IDs incompletos':
    copy.status==='different'?'Diferente':'Error de lectura';
   output.textContent=value.primary!=='confirmed'?
    'No se ha podido confirmar un guardado estable. No se ha modificado ningún dato.':
    `Jugadores: ${word(value.players)} · Entrenamientos: ${word(value.training)} · Nube: no verificada. Sin restauraciones automáticas.`;
   output.dataset.state=value.overall;
  }).catch(()=>{
   output.textContent='La comprobación no ha finalizado. Ningún dato se ha restaurado.';
   output.dataset.state='blocked';
  }).finally(()=>{busy=false;button.disabled=false;});
 });
 return api;
}
