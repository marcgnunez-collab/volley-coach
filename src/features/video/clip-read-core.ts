/* V20.7.61 — Shared read-only legacy Clip Studio / Video Analysis calculations.
 * Not the REC wall clock: keep explicit source-offset semantics for imported video.
 * No media element access, mutation, or range policy changes. */
interface TimedAction {readonly scoutMs?:unknown}
interface TimedRally {readonly actions?:readonly TimedAction[]|null;readonly scoutStartMs?:unknown;readonly scoutEndMs?:unknown}
export function formatClipTime(value:unknown):string{
 if(value==null||!Number.isFinite(Number(value)))return '—';
 const s=Math.max(0,Number(value)),mm=Math.floor(s/60),ss=s-mm*60;
 return `${String(mm).padStart(2,'0')}:${ss.toFixed(1).padStart(4,'0')}`;
}
export function rallyStartMs(r:TimedRally|null|undefined):number{
 const a=Array.isArray(r?.actions)?r.actions:[];
 return a.length?(Number(a[0].scoutMs)||Number(r?.scoutStartMs)||0):(Number(r?.scoutStartMs)||0);
}
export function rallyEndMs(r:TimedRally|null|undefined):number{
 const a=Array.isArray(r?.actions)?r.actions:[];
 return a.length?(Number(a[a.length-1].scoutMs)||Number(r?.scoutEndMs)||rallyStartMs(r)):(Number(r?.scoutEndMs)||rallyStartMs(r));
}
export function mapClipTime(offset:unknown,ms:unknown):number|null{
 return offset==null?null:Math.max(0,(Number(ms)||0)/1000+Number(offset));
}
export function normalizeClipRange(rawStart:unknown,rawEnd:unknown,duration:()=>unknown):{start:number;end:number}|null{
 let start=Number(rawStart),end=Number(rawEnd);
 if(!Number.isFinite(start)||!Number.isFinite(end))return null;
 if(end<start)[start,end]=[end,start];
 if(end-start<0.15)return null;
 const d=duration();if(typeof d==='number'&&Number.isFinite(d)){start=Math.max(0,Math.min(start,d));end=Math.max(0,Math.min(end,d))}
 return {start,end};
}
