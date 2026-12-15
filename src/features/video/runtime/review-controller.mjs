/* Video Studio controller. Receives its host and ports explicitly; no new media or storage owners. */
export function createVideoReviewController({root,doc,state,$,feedback,normalizeMarkers,clipTime,renderTimelineIfChanged}){
 let renderedScope=null,railRevision=null,selected=null,observed=null;
 const listNodes=new Map(),railNodes=new Map();let markersByKey=new Map();
 function scope(){
  const d=root.v780Diagnostics?.({includeRows:false}),source=['live','delay','local','youtube'].find(x=>$('v117-review-source-'+x)?.classList?.contains('active'))||'local';
  const duration=Number(d?.duration);
  if(!d?.videoLoaded||d.match==null||!['local','youtube'].includes(source)||d.mediaType!==source||!Number.isFinite(duration)||duration<=0)return null;
  const team=root.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??null;
  return {duration,selectedKey:String(d.selectedKey??''),playheadKey:String(d.playheadKey??''),key:JSON.stringify([team,d.match,source,d.sourceKey,d.sourceEpoch,d.syncOffset,duration]),transportKey:JSON.stringify([team,source,d.match,d.sourceKey,d.sourceEpoch,d.syncOffset])};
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
  renderedScope=current?.key??null;
  const count=$('vc183-mark-count'),label=`${items.length} referencias con tiempo${current?' · '+clipTime(current.duration):''}`;if(count&&count.textContent!==label)count.textContent=label;
  const rail=$('vc183-marker-rail'),list=$('vc183-marker-list');if(!rail||!list){state.markers=items;return;}
  renderTimelineIfChanged(rail,list,filter,items,()=>{
   state.markers=items;markersByKey=new Map(items.map(item=>[item.key,item]));
   listNodes.clear();list.replaceChildren();
   if(!items.length){const empty=doc.createElement('p');empty.className='vc183-empty';empty.textContent=current?'No hay referencias temporales válidas para este filtro.':'Abre el vídeo del partido para mostrar sus marcas sincronizadas.';list.append(empty);return}
   for(const item of items.slice(-30).reverse()){
    const button=doc.createElement('button');button.type='button';button.className='vc183-marker-row';button.dataset.vc183Key=item.key;
    const type=doc.createElement('span');type.className='vc183-marker-tag';type.dataset.type=item.type;type.textContent=item.type;
    const title=doc.createElement('strong');title.textContent=item.label;
    const time=doc.createElement('time');time.textContent=clipTime(item.time);
    button.append(type,title,time);list.append(button);listNodes.set(item.key,button);
   }
  },renderedScope);
  paintRail(current);syncSelection(current);syncPlayhead(current);
 }
 function paintRail(current){
  const rail=$('vc183-marker-rail');if(!rail)return;
  const items=state.markers,raw=$('vc181-seek')?.dataset?.markerWindow||'',signature=JSON.stringify([current?.key,raw]);
  if(railRevision?.rail===rail&&railRevision.items===items&&railRevision.signature===signature)return;
  let start=0,end=current?.duration??0;
  if(current){try{const [key,duration,a,b]=JSON.parse(raw||'null')||[];if(key===current.transportKey&&duration===current.duration&&Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b<=duration&&a<b){start=a;end=b;}}catch(_){}}
  railRevision={rail,items,signature};railNodes.clear();rail.replaceChildren();
  const label=$('vc183-mark-scale');if(label)label.textContent=current?(start!==0||end!==current.duration?`Escala ampliada · ${clipTime(start)} – ${clipTime(end)}`:`Vídeo completo · ${clipTime(end)}`):'Sin vídeo';
  if(!current||end<=start)return;
  // Binary search into sorted references; no full catalogue scan on zoom.
  let lo=0,hi=items.length;while(lo<hi){const mid=(lo+hi)>>>1;if(items[mid].time<start)lo=mid+1;else hi=mid;}
  let lastPos=-100;
  for(let i=lo;i<items.length&&items[i].time<=end;i++){
   const item=items[i],pos=(item.time-start)/(end-start)*100;
   if(pos-lastPos<1.2)continue;lastPos=pos;
   const button=doc.createElement('button');button.type='button';button.className='vc183-rail-marker';button.dataset.vc183Key=item.key;button.dataset.type=item.type;button.style.left=pos+'%';button.title=`${item.label} · ${clipTime(item.time)}`;button.setAttribute('aria-label',button.title);rail.append(button);railNodes.set(item.key,button);
  }
 }
 // Selection is read-only. Only the two old/new visible controls are updated;
 // rail/list redraws may replace nodes without changing the selected key.
 function syncSelection(current=scope()){
  const key=current?.key===renderedScope?current.selectedKey:'';
  const item=markersByKey.get(key),list=listNodes.get(key),rail=railNodes.get(key);
  if(selected?.key===key&&selected.list===list&&selected.rail===rail&&selected.item===item)return;
  for(const node of [selected?.list,selected?.rail])node?.removeAttribute('aria-current');
  for(const node of [list,rail])node?.setAttribute('aria-current','true');
  const label=$('vc183-mark-selected');
  if(label)label.textContent=item?`Selección: ${item.label} · ${clipTime(item.time)}`:key?'Selección sin marca visible para este filtro.':'Ninguna acción seleccionada.';
  selected={key,list,rail,item};
 }
 // The observed code is separate from the analyst's selection. Do not seek,
 // select, scroll the table or rebuild the catalogue on playback ticks.
 function syncPlayhead(current=scope()){
  const key=current?.key===renderedScope?current.playheadKey:'';
  const item=markersByKey.get(key),list=listNodes.get(key),rail=railNodes.get(key);
  if(observed?.key===key&&observed.list===list&&observed.rail===rail&&observed.item===item)return;
  for(const node of [observed?.list,observed?.rail])node?.removeAttribute('data-vc-video-now');
  for(const node of [list,rail])node?.setAttribute('data-vc-video-now','true');
  const label=$('vc183-mark-now');if(label)label.textContent=item?`En vídeo: ${item.label} · ${clipTime(item.time)}`:key?'Acción actual fuera del filtro.':'Sin acción reciente sincronizada.';
  observed={key,list,rail,item};
 }
 // Existing workspace refresh checks identity only; it does not rebuild the timeline at every tick.
 function syncTimeline(){const current=scope();if((current?.key??null)!==renderedScope)drawTimeline();else {paintRail(current);syncSelection(current);syncPlayhead(current);}}
 function openMarker(key){
  const current=scope();if(!current||current.key!==renderedScope){drawTimeline();feedback('La fuente ha cambiado. Selecciona de nuevo la acción.',true);return false;}
  const item=markersByKey.get(String(key));if(!item)return false;
  const api=root.VC_VIDEO_REVIEW_API,range=api?.rangeForKey?.(item.key);
  const latest=normalizeMarkers([{key:item.key,type:item.type==='rally'?'rally':'action'}],()=>range)[0];
  if(!latest||latest.time!==item.time||latest.time>current.duration){drawTimeline();feedback('La referencia temporal ha cambiado. Selecciona de nuevo la acción.',true);return false;}
  // Seek with the original match/source owner; do not activate an inactive media source.
  if(typeof api?.play!=='function'||api.play(item.key)!==true)return false;
  syncTimeline();return true;
 }
 return {getMarkers,drawTimeline,syncTimeline,openMarker};
}
