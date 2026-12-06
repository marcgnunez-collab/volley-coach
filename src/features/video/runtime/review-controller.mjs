/* Video Studio controller. Receives its host and ports explicitly; no new media or storage owners. */
export function createVideoReviewController({root,doc,state,$,feedback,normalizeMarkers,clipTime,renderTimelineIfChanged}){
 function getMarkers(){
  const rows=root.VC_VIDEO_REVIEW_API?.timeline?.()||[],range=root.VC_SCOUT_CLIPS_PRO?.rangeForRow;
  if(typeof range!=='function')return [];
  return normalizeMarkers(rows,row=>range(row));
 }
 function drawTimeline(){
  const filter=$('vc183-mark-filter')?.value||'all';
  const items=getMarkers().filter(x=>filter==='all'||x.type===filter);
  state.markers=items;
  const count=$('vc183-mark-count'),label=`${items.length} referencias con tiempo`;if(count&&count.textContent!==label)count.textContent=label;
  const rail=$('vc183-marker-rail'),list=$('vc183-marker-list');if(!rail||!list)return;
  renderTimelineIfChanged(rail,list,filter,items,()=>{
   rail.replaceChildren();list.replaceChildren();
   if(!items.length){const empty=doc.createElement('p');empty.className='vc183-empty';empty.textContent='No hay referencias temporales para este filtro. Selecciona un partido y sincroniza el vídeo.';list.append(empty);return}
   const max=Math.max(1,items[items.length-1].time);let lastPos=-100;
   for(const item of items.slice(0,250)){
    const pos=Math.max(0,Math.min(100,item.time/max*100));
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
  });
 }
 function openMarker(key){
  const item=state.markers.find(x=>x.key===String(key));if(!item)return false;
  const player=root.VC_SMART_VIDEO_CORE;
  if(typeof player?.playKey==='function')return player.playKey(item.key);
  if(typeof root.v780Select==='function')root.v780Select(item.key);
  if(!root.v780Diagnostics?.().videoLoaded){feedback('Selecciona el archivo correspondiente antes de reproducir este momento.',true);return false}
  if(typeof root.v780OpenAt==='function')return root.v780OpenAt(item.time,item.key,{pre:0,post:5})!==false;
  feedback('La reproducción vinculada no está disponible.',true);return false;
 }
 return {getMarkers,drawTimeline,openMarker};
}
