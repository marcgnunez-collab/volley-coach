
(()=>{
'use strict';
const VERSION='13.3.0',State=window.MatchState||window.VC_MATCH_STATE,$=id=>document.getElementById(id),arr=v=>Array.isArray(v)?v:[];
function match(){return State?.getActive?.()||window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null}
function setOf(m=match()){return State?.getSet?.(m)||window.VC_SCOUT_VIDEO_BRIDGE?.getCurrentSet?.(m)||null}
function exactStamp(m=match()){
  try{const x=typeof window.v850MediaStamp==='function'?window.v850MediaStamp():null;if(x?.videoExact&&Number.isFinite(Number(x.videoTime)))return {time:Math.max(0,Number(x.videoTime)),source:String(x.videoSource||''),exact:true,kind:x.kind||'video'}}catch(_){}
  try{const media=window.VC_MATCH_MODE_MEDIA;if(media?.isReview?.()&&media?.loaded?.()){const source=String(media.source?.()||'video');return {time:Math.max(0,Number(media.current?.())||0),source:source==='youtube'?`youtube:${media.youtubeId?.()||''}`:`local:${media.localName?.()||''}`,exact:true,kind:source}}}catch(_){}
  try{const d=window.vcRecordingDiagnostics?.();if(d?.active)return {time:Math.max(0,Number(d.elapsedMs||0)/1000),source:`recording:${d.source||'live'}`,exact:true,kind:'recording'}}catch(_){}
  const s=setOf(m),elapsed=(()=>{try{return Number(window.VC_SCOUT_VIDEO_BRIDGE?.elapsedMs?.(m))||0}catch(_){return 0}})(),off=Number(m?.video?.syncOffset);
  if(Number.isFinite(off))return {time:Math.max(0,elapsed/1000+off),source:String(m?.video?.source||'sync'),exact:false,kind:'mapped'};
  return {time:null,source:'',exact:false,kind:'scout'};
}
function storedActionTime(a){
  for(const k of ['videoTimestamp','liveVideoTime','videoAction','videoTime']){const v=a?.[k];if(v==null||v==='')continue;const n=Number(v);if(Number.isFinite(n)&&n>=0)return n}
  return null;
}
function actionTime(a,m=match()){
  const direct=storedActionTime(a);if(direct!=null)return direct;
  const off=Number(m?.video?.syncOffset),ms=Number(a?.scoutMs);return Number.isFinite(off)&&Number.isFinite(ms)?Math.max(0,ms/1000+off):null;
}
function linkAction(a,stamp,m=match()){
  if(!a)return false;let changed=false,t=storedActionTime(a);
  /* Persist a normalized timestamp only when it came from a real video/REC clock or already existed.
     Sync-offset-only actions keep scoutMs as source so later sync nudges remain correct. */
  if(t==null&&stamp?.exact&&stamp?.time!=null)t=Number(stamp.time);
  if(t!=null&&Number.isFinite(t)){
    if(a.videoTimestamp==null||!Number.isFinite(Number(a.videoTimestamp))){a.videoTimestamp=t;changed=true}
    if(a.videoAction==null){a.videoAction=t;changed=true}
    if(a.videoTime==null&&stamp?.exact){a.videoTime=t;changed=true}
    const st=Math.max(0,t-8),en=t+5;if(a.videoStart==null||Math.abs(Number(a.videoStart)-st)>.01){a.videoStart=st;changed=true}if(a.videoEnd==null||Math.abs(Number(a.videoEnd)-en)>.01){a.videoEnd=en;changed=true}
    if(stamp?.source&&!a.videoSource){a.videoSource=stamp.source;changed=true}if(stamp?.exact&&a.videoExact!==true){a.videoExact=true;changed=true}
    if(!a.videoLinkedAt){a.videoLinkedAt=new Date().toISOString();changed=true}
  }
  return changed;
}
function migrateMatch(m){if(!m)return 0;let n=0;arr(m.sets).forEach(s=>arr(s.rallies).forEach(r=>arr(r.actions).forEach(a=>{if(linkAction(a,null,m))n++})));arr(m.liveRally?.actions).forEach(a=>{if(linkAction(a,null,m))n++});if(n)m.updatedAt=new Date().toISOString();return n}
function save(reason='video-link'){try{window.VC_SCOUT_VIDEO_BRIDGE?.save?.()}catch(_){}try{State?.sync?.(`v13.3:${reason}`)}catch(_){} }

/* All new actions get the current exact video/recording time when possible. */
try{
  const base=window.scoutPushAction;
  if(typeof base==='function'&&!base.__v133){
    const wrapped=function(action){const m=match(),stamp=exactStamp(m),before=m?.liveRally?.actions?.length||0,out=base(action),mm=match(),actions=mm?.liveRally?.actions||[];if(actions.length>before){const a=actions[actions.length-1];if(linkAction(a,stamp,mm)){mm.updatedAt=new Date().toISOString();save('action-linked')}}setTimeout(enhanceRecent,0);return out};
    wrapped.__v133=true;window.scoutPushAction=wrapped;if(window.VC_SCOUT_CORE)window.VC_SCOUT_CORE.push=a=>window.VC_SCOUT_CORE.commitDirect?window.VC_SCOUT_CORE.commitDirect(a):window.scoutPushAction(a);
  }
}catch(e){console.warn('V13.3 action timestamp wrapper',e)}

function recentRef(i){return window.__v132Recent?.[Number(i)]||null}
function recentAction(ref){const m=match();if(!m||!ref)return null;if(ref.live)return m.liveRally?.actions?.[ref.index]||null;const s=arr(m.sets).find(x=>Number(x.number)===Number(ref.setNo)),r=arr(s?.rallies).find(x=>Number(x.id)===Number(ref.rallyId));return r?.actions?.[ref.index]||null}
function keyFor(ref,a){return ref?`a:${ref.setNo}:${ref.rallyId}:${a?.id}`:''}
window.v133OpenRecentVideo=function(i){const ref=recentRef(i),a=recentAction(ref);if(!ref||!a)return;const t=actionTime(a),key=keyFor(ref,a);try{window.v11Navigate?.('video')}catch(_){}setTimeout(()=>{try{window.v780Select?.(key);if(t!=null&&window.v780OpenAt)window.v780OpenAt(t,key,{pre:8,post:5});else window.v780PlayKey?.(key)}catch(e){console.error(e)}},120)};
window.v133ClipRecent=function(i){const ref=recentRef(i),a=recentAction(ref),m=match();if(!ref||!a||!m)return;const t=actionTime(a,m);if(t==null)return alert('Esta acción todavía no tiene timestamp de vídeo. Carga/sincroniza el vídeo o graba en directo.');m.video=m.video&&typeof m.video==='object'?m.video:{};m.video.clips=arr(m.video.clips);const key=keyFor(ref,a);if(m.video.clips.some(c=>String(c.sourceKey||'')===key))return alert('Esta acción ya tiene un clip guardado.');const start=Math.max(0,t-8),end=t+5;m.video.clips.push({id:`v133_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:`${a.playerNameSnapshot||a.playerLabel||a.playerNumberSnapshot||'Jugador'} · ${a.code||a.skill||'Acción'}`,tag:a.team==='opponent'?'opponent':'technical',note:'Clip automático desde Scouting Pro · −8 s / +5 s',start,end,duration:end-start,sourceKey:key,type:'action',set:ref.setNo,team:a.team||'',skill:a.skill||'',evaluation:a.evaluation||'',player:a.playerNameSnapshot||a.playerLabel||'',createdAt:new Date().toISOString(),source:m.video.source||'',videoTimestamp:t,auto:true});a.clipId=m.video.clips[m.video.clips.length-1].id;save('clip-created');enhanceRecent()};
function enhanceRecent(){const rows=document.querySelectorAll('#v132-recent-actions .v132-action-row');rows.forEach((row,i)=>{const ref=recentRef(i),a=recentAction(ref);if(!a)return;const tools=row.querySelector('.v132-action-tools');if(!tools)return;const t=actionTime(a);const play=tools.querySelector('button[title="Abrir vídeo"]');if(play){play.onclick=e=>{e.preventDefault();v133OpenRecentVideo(i)};play.disabled=t==null;play.title=t==null?'Sin timestamp de vídeo':'Abrir jugada en Video Review'}if(!tools.querySelector('.v133-recent-clip')){const b=document.createElement('button');b.type='button';b.className='ghost v133-recent-clip';b.textContent='Clip';b.disabled=t==null;b.title=t==null?'Sin timestamp de vídeo':'Crear clip automático −8/+5';b.onclick=e=>{e.preventDefault();v133ClipRecent(i)};tools.insertBefore(b,tools.lastElementChild)}})}

/* Keep Video Review on the same canonical MatchState when its match selector changes. */
try{const base=window.v780MatchChanged;if(typeof base==='function'&&!base.__v133){const wrapped=async function(...args){const id=Number($('v780-match')?.value)||0;if(id&&Number(State?.getActive?.()?.id)!==id){try{await State?.select?.(id,{saveCurrent:true,openWorkspace:false})}catch(e){console.warn('V13.3 Video Review match switch',e)}}const out=base.apply(this,args);setTimeout(enhanceVideoReview,0);return out};wrapped.__v133=true;window.v780MatchChanged=wrapped}}catch(e){console.warn(e)}
function enhanceVideoReview(){try{window.v780Render?.()}catch(_){}const m=match();if(m){const n=migrateMatch(m);if(n)save('migration')}const label=$('v780-sync-copy');if(label&&m){let total=0,linked=0;arr(m.sets).forEach(s=>arr(s.rallies).forEach(r=>arr(r.actions).forEach(a=>{total++;if(actionTime(a,m)!=null)linked++})));arr(m.liveRally?.actions).forEach(a=>{total++;if(actionTime(a,m)!=null)linked++});label.title=`V13.3 · ${linked}/${total} acciones vinculadas al vídeo`}}
const unsub=State?.subscribe?.(()=>{setTimeout(()=>{enhanceRecent();if($('scout-video-hub')?.classList.contains('active'))enhanceVideoReview()},0)})||(()=>{});
function boot(){const m=match();if(m){const n=migrateMatch(m);if(n)save('boot-migration')}enhanceRecent();setTimeout(enhanceVideoReview,0);document.addEventListener('vc:matchstatechange',()=>setTimeout(enhanceRecent,0));}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.VC_V133={version:VERSION,linkAction,migrateMatch,openRecentVideo:window.v133OpenRecentVideo,createRecentClip:window.v133ClipRecent,dispose:unsub};
if(State){State.version=VERSION;State.schema='vc.match-state/13.3'}
})();
