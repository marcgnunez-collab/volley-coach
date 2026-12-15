/* Video Studio controller. Receives its host and ports explicitly; no new media or storage owners. */
export function createVideoReviewController({root,doc,state,$,feedback,normalizeMarkers,clipTime,renderTimelineIfChanged}){
 let renderedScope=null,railRevision=null,selected=null,observed=null;
 const listNodes=new Map(),railNodes=new Map();let markersByKey=new Map(),indexByKey=new Map(),page=0,follow=false,listScope=null;
 const pageSize=60;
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
  const viewKey=JSON.stringify([renderedScope,filter]);
  if(listScope!==viewKey){page=0;listScope=viewKey;}
  const count=$('vc183-mark-count'),label=`${items.length} referencias con tiempo${current?' · '+clipTime(current.duration):''}`;if(count&&count.textContent!==label)count.textContent=label;
  const rail=$('vc183-marker-rail'),list=$('vc183-marker-list');if(!rail||!list){state.markers=items;return;}
  renderTimelineIfChanged(rail,list,filter,items,()=>{
   state.markers=items;markersByKey=new Map(items.map(item=>[item.key,item]));indexByKey=new Map(items.map((item,i)=>[item.key,i]));
   if(follow&&indexByKey.has(current?.playheadKey))page=Math.floor(indexByKey.get(current.playheadKey)/pageSize);
   renderPage(current);
  },renderedScope);
  paintRail(current);syncSelection(current);syncPlayhead(current);
 }
 function renderPage(current){
  const list=$('vc183-marker-list');if(!list)return;
  const items=state.markers,pages=Math.max(1,Math.ceil(items.length/pageSize));page=Math.min(Math.max(0,page),pages-1);
  const start=page*pageSize,end=Math.min(start+pageSize,items.length);
  listNodes.clear();list.replaceChildren();list.scrollTop=0;
  if(!items.length){const empty=doc.createElement('p');empty.className='vc183-empty';empty.textContent=current?'No hay referencias temporales válidas para este filtro.':'Abre el vídeo del partido para mostrar sus marcas sincronizadas.';list.append(empty);}
  for(let i=start;i<end;i++){
   const item=items[i],button=doc.createElement('button');button.type='button';button.className='vc183-marker-row';button.dataset.vc183Key=item.key;
   const time=doc.createElement('time');time.textContent=clipTime(item.time);
   const title=doc.createElement('strong');title.textContent=item.label;title.title=item.label;
   const type=doc.createElement('span');type.className='vc183-marker-tag';type.dataset.type=item.type;type.textContent=({recepcion:'recepción',colocacion:'colocación',accion:'acción'})[item.type]||item.type;
   button.append(time,title,type);list.append(button);listNodes.set(item.key,button);
  }
  const prev=$('vc183-code-prev'),next=$('vc183-code-next'),status=$('vc183-code-page'),toggle=$('vc183-code-follow');
  if(prev)prev.disabled=page===0;if(next)next.disabled=page>=pages-1;
  if(status)status.textContent=items.length?`${start+1}–${end} de ${items.length} · ${page+1}/${pages}`:'0 referencias';
  if(toggle)toggle.disabled=!items.length;
 }
 function revealObserved(current){
  if(!follow||!current||current.key!==renderedScope)return;
  const index=indexByKey.get(current.playheadKey);if(index===undefined)return;
  const catalogue=$('vc183-marker-list');if(catalogue?.contains?.(doc.activeElement))return;
  const target=Math.floor(index/pageSize);if(target!==page){page=target;renderPage(current);syncSelection(current);}
  revealRow(current.playheadKey);
 }
 function revealRow(key){
  const list=$('vc183-marker-list'),node=listNodes.get(key);
  // Scroll only the catalogue, never the outer workspace or video.
  if(!list||!node||typeof node.getBoundingClientRect!=='function'||typeof list.getBoundingClientRect!=='function')return;
  const item=node.getBoundingClientRect(),box=list.getBoundingClientRect();
  if(item.top<box.top)list.scrollTop+=item.top-box.top;else if(item.bottom>box.bottom)list.scrollTop+=item.bottom-box.bottom;
 }
 function setFollow(value){
  follow=!!value;const toggle=$('vc183-code-follow');if(toggle)toggle.setAttribute('aria-pressed',String(follow));
  const current=scope();if((current?.key??null)!==renderedScope){drawTimeline();return;}
  if(follow){revealObserved(current);syncPlayhead(current);}
 }
 function locateSelection(){
  const current=scope();if(!current||current.key!==renderedScope){drawTimeline();return false;}
  const index=indexByKey.get(current.selectedKey);if(index===undefined)return false;
  setFollow(false);const target=Math.floor(index/pageSize);if(target!==page){page=target;renderPage(current);syncSelection(current);syncPlayhead(current);}
  revealRow(current.selectedKey);
  return true;
 }
 function movePage(delta){
  const current=scope();if(!current||current.key!==renderedScope){drawTimeline();return false;}
  const next=page+delta;if(![-1,1].includes(delta)||next<0||next>=Math.ceil(state.markers.length/pageSize))return false;
  setFollow(false);page=next;renderPage(current);syncSelection(current);syncPlayhead(current);return true;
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
  const locate=$('vc183-code-locate');if(locate)locate.disabled=!item;
  if(label)label.textContent=item?`Selección: ${item.label} · ${clipTime(item.time)}`:key?'Selección sin marca visible para este filtro.':'Ninguna acción seleccionada.';
  selected={key,list,rail,item};
 }
 // The observed code is separate from the analyst's selection. Do not seek,
 // select or rebuild the catalogue on playback ticks; optional follow only
 // moves the bounded list when the observed key or its visible node changes.
 function syncPlayhead(current=scope()){
  const key=current?.key===renderedScope?current.playheadKey:'';
  let item=markersByKey.get(key),list=listNodes.get(key),rail=railNodes.get(key);
  if(observed?.key===key&&observed.list===list&&observed.rail===rail&&observed.item===item)return;
  if(observed?.key!==key||observed.list!==list||observed.item!==item){revealObserved(current);list=listNodes.get(key);}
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
 return {getMarkers,drawTimeline,syncTimeline,openMarker,movePage,setFollow,locateSelection};
}
