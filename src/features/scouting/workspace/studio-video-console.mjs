/** VC1 21.25.4. Presentation adapter for the existing match player and DVR.
 * Keep the original media elements, timeline, source buttons and capture owner.
 * Docking/undocking is not a request to stop or restart a recording. */
export function canDockDelay(active,source,context,open){
 return active&&source==='delay'&&context==='scouting'&&open;
}
export function createStudioVideoConsole(win,drawer){
 const d=win.document,$=id=>d.getElementById(id);
 const card=drawer.querySelector('.v112-video-card');
 if(!card)return {sync(){}};
 let active=false,sourceTabs=null,sourceAnchor=null,docked=null,modalAnchor=null,view='delay',scheduled=false;
 const make=(tag,label='')=>{const el=d.createElement(tag);el.textContent=label;return el;};
 const modes=make('div');modes.className='vc25-delay-views';modes.setAttribute('role','group');modes.setAttribute('aria-label','Vista de vídeo');
 const config=make('button','Configurar');config.type='button';config.setAttribute('aria-expanded','false');
 for(const [id,label] of [['delay','Delay'],['dual','Dual'],['pip','PiP']]){
  const b=make('button',label);b.type='button';b.dataset.view=id;b.onclick=()=>{view=id;applyView();};modes.append(b);
 }
 modes.append(config);
 const transport=make('div');transport.className='vc25-delay-extra';
 for(const [label,dir] of [['−1 f',-1],['+1 f',1]]){
  const b=make('button',label);b.type='button';b.title='Paso aproximado de fotograma';b.onclick=()=>win.liveDelayFrameStep?.(dir);transport.append(b);
 }
 const speed=make('select');speed.setAttribute('aria-label','Velocidad de revisión');
 for(const n of [.25,.5,.75,1,1.25,1.5,2]){const o=make('option',n+'×');o.value=String(n);speed.append(o);}speed.value='1';
 speed.onchange=()=>{if(win.liveDelaySetReviewSpeed?.(Number(speed.value))!==true)speed.value='1';};transport.append(speed);
 // DV4 p. 25: fast forward at the speed chosen in Opciones generales → Vídeo de jugador.
 const ff=make('button','⏩');ff.type='button';ff.id='vc21320-fast-forward';ff.setAttribute('aria-pressed','false');
 const ffRate=()=>{try{const n=Number(JSON.parse(win.localStorage.getItem('vc21320.general-options')||'null')?.video?.fastForward);return [2,3,4].includes(n)?n:2;}catch{return 2;}};
 ff.title='Avance rápido';ff.onclick=()=>{const v=$('live-delay-delayed');if(!v)return;const on=ff.getAttribute('aria-pressed')!=='true';try{v.playbackRate=on?ffRate():Number(speed.value)||1;}catch{return;}ff.setAttribute('aria-pressed',String(on));ff.textContent=on?`⏩ ${ffRate()}×`:'⏩';};
 transport.append(ff);
 function applyView(){if(!docked)return;docked.dataset.vc25DelayView=view;for(const b of modes.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view));}
 config.onclick=()=>{if(!docked)return;const open=docked.toggleAttribute('data-vc25-delay-config');config.setAttribute('aria-expanded',String(open));};
 const source=()=>['live','delay','local','youtube'].find(key=>$('v802-source-'+key)?.classList.contains('active'));
 function context(){try{return win.liveDelayDiagnostics?.()?.context;}catch{return null;}}
 function restore(){
  if(!docked)return;
  const modal=docked;docked=null;
  // A different native context may be opening the same dialog: do not hide it.
  if(context()==='scouting')modal.classList.remove('open');
  modal.removeAttribute('data-vc25-delay-docked');modal.removeAttribute('data-vc25-delay-view');modal.removeAttribute('data-vc25-delay-config');
  modes.remove();transport.remove();
  modalAnchor?.replaceWith(modal);modalAnchor=null;card.removeAttribute('data-vc25-delay-active');
 }
 function refresh(){
  scheduled=false;
  const modal=$('live-delay-modal'),current=source();
  if(docked&&!canDockDelay(active,current,context(),docked.classList.contains('open')))restore();
  if(!docked&&modal&&active&&current==='delay'&&modal.classList.contains('open')&&canDockDelay(active,current,context(),true)){
   const grid=modal.querySelector('.live-delay-grid'),controls=modal.querySelector('.live-delay-controls'),frame=card.querySelector('#v800-video-frame');
   // The old scouting dock may own these elements. Do not steal its player.
   if(!grid||!controls||!frame||!modal.querySelector('#live-delay-delayed'))return;
   modalAnchor=d.createComment('vc1-delay-modal');modal.before(modalAnchor);docked=modal;
   frame.after(modal);
   modal.dataset.vc25DelayDocked='';card.dataset.vc25DelayActive='';
   grid.before(modes);controls.after(transport);config.setAttribute('aria-expanded','false');applyView();
  }
  if(docked){
   const v=$('live-delay-delayed'),rate=String(v?.playbackRate||1);
   if([...speed.options].some(o=>o.value===rate))speed.value=rate;
   const available=!!v?.seekable?.length;
   for(const b of transport.querySelectorAll('button'))b.disabled=!available;
   speed.disabled=!available;
  }
 }
 function schedule(){if(scheduled)return;scheduled=true;win.requestAnimationFrame(refresh);}
 function sync(on){
  active=on;
  if(on){
   const tabs=card.querySelector('.v116-source-tabs');
   if(tabs&&tabs!==sourceTabs){
    sourceTabs=tabs;sourceAnchor=d.createComment('vc1-source-tabs');tabs.before(sourceAnchor);
    card.querySelector('.v800-card-head')?.after(tabs);tabs.dataset.vc25SourceBar='';
    tabs.addEventListener('click',sourceClick);
   }
  }else if(sourceTabs){
   sourceTabs.removeEventListener('click',sourceClick);sourceTabs.removeAttribute('data-vc25-source-bar');
   sourceAnchor?.replaceWith(sourceTabs);sourceTabs=null;sourceAnchor=null;
  }
  refresh();
 }
 function sourceClick(e){
  if(e.target.closest?.('#v802-source-local,#v802-source-youtube')){
   const details=$('vc54-video-settings');if(details)details.open=true;
  }
  schedule();
 }
 const modal=$('live-delay-modal');
 if(modal&&win.MutationObserver)new win.MutationObserver(schedule).observe(modal,{attributes:true,attributeFilter:['class']});
 for(const key of ['live','delay','local','youtube']){
  const b=$('v802-source-'+key);if(b&&win.MutationObserver)new win.MutationObserver(schedule).observe(b,{attributes:true,attributeFilter:['class']});
 }
 $('live-delay-delayed')?.addEventListener('ratechange',schedule);
 $('live-delay-delayed')?.addEventListener('progress',schedule);
 return {sync};
}
