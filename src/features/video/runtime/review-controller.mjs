/* Video Studio controller. Receives its host and ports explicitly; no new media or storage owners. */
export function createVideoReviewController({root,doc,state,$,feedback,normalizeMarkers,clipTime,renderTimelineIfChanged}){
 let renderedScope=null;
 function scope(){
  const d=root.v780Diagnostics?.({includeRows:false}),source=['live','delay','local','youtube'].find(x=>$('v117-review-source-'+x)?.classList?.contains('active'))||'local';
  const duration=Number(d?.duration);
  if(!d?.videoLoaded||d.match==null||!['local','youtube'].includes(source)||d.mediaType!==source||!Number.isFinite(duration)||duration<=0)return null;
  return {duration,key:JSON.stringify([root.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??null,d.match,source,d.sourceKey,d.sourceEpoch,d.syncOffset,duration])};
 }
 function getMarkers(current=scope()){
  if(!current)return [];
  const api=root.VC_VIDEO_REVIEW_API,rows=api?.timeline?.()||[],range=api?.rangeForRow;
  if(typeof range!=='function')return [];
  return normalizeMarkers(rows,row=>range(row)).filter(x=>x.time<=current.duration);
 }
 function drawTimeline(){
  const current=scope(),filter=$('vc183-mark-filter')?.value||'all';
  const items=getMarkers(current).filter(x=>filter==='all'||x.type===filter);
  renderedScope=current?.key??null;state.markers=items;
  const count=$('vc183-mark-count'),label=`${items.length} referencias con tiempo${current?' · '+clipTime(current.duration):''}`;if(count&&count.textContent!==label)count.textContent=label;
  const rail=$('vc183-marker-rail'),list=$('vc183-marker-list');if(!rail||!list)return;
  renderTimelineIfChanged(rail,list,filter,items,()=>{
   rail.replaceChildren();list.replaceChildren();
   if(!items.length){const empty=doc.createElement('p');empty.className='vc183-empty';empty.textContent=current?'No hay referencias temporales válidas para este filtro.':'Abre el vídeo del partido para mostrar sus marcas sincronizadas.';list.append(empty);return}
   // Space marks across the actual source duration, not the last scouted action.
   // Keep the visual density bounded over the entire match, without truncating its tail.
   const max=current.duration;let lastPos=-100;
   for(const item of items){
    const pos=item.time/max*100;
    if(pos-lastPos<1.2)continue;lastPos=pos;
    const button=doc.createElement('button');button.type='button';button.className='vc183-rail-marker';button.dataset.vc183Key=item.key;button.dataset.type=item.type;button.style.left=pos+'%';button.title=`${item.label} · ${clipTime(item.time)}`;button.setAttribute('aria-label',button.title);rail.append(button);
   }
   for(const item of items.slice(-30).reverse()){
    const button=doc.createElement('button');button.type='button';button.className='vc183-marker-row';button.dataset.vc183Key=item.key;
    const type=doc.createElement('span');type.className='vc183-marker-tag';type.dataset.type=item.type;type.textContent=item.type;
    const title=doc.createElement('strong');title.textContent=item.label;
    const time=doc.createElement('time');time.textContent=clipTime(item.time);
    button.append(type,title,time);list.append(button);
   }
  },renderedScope);
 }
 // Existing workspace refresh checks identity only; it does not rebuild the timeline at every tick.
 function syncTimeline(){if((scope()?.key??null)!==renderedScope)drawTimeline();}
 function openMarker(key){
  const current=scope();if(!current||current.key!==renderedScope){drawTimeline();feedback('La fuente ha cambiado. Selecciona de nuevo la acción.',true);return false;}
  const item=state.markers.find(x=>x.key===String(key));if(!item)return false;
  const api=root.VC_VIDEO_REVIEW_API,range=api?.rangeForKey?.(item.key);
  const latest=normalizeMarkers([{key:item.key,type:item.type==='rally'?'rally':'action'}],()=>range)[0];
  if(!latest||latest.time!==item.time||latest.time>current.duration){drawTimeline();feedback('La referencia temporal ha cambiado. Selecciona de nuevo la acción.',true);return false;}
  // Seek with the original match/source owner; do not activate an inactive media source.
  return api?.play?.(item.key)!==false&&typeof api?.play==='function';
 }
 return {getMarkers,drawTimeline,syncTimeline,openMarker};
}
