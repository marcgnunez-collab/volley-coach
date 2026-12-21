/** V21.26.2 · One place for matches: the Scouting Studio with My Season.
 * Presentation over the existing V17 router. The Partidos area is hidden from the
 * sidebar; its match centre (scout-dashboard) sends the user to the Scouting Studio,
 * where My Season lists and opens the matches. Calendario and Preparación are kept as
 * extra Scouting Studio tabs. No route, view or business data is removed. */
export const STUDIO_TABS=Object.freeze([['scout-match-mode','Scouting'],['vc155-bench','Banquillo'],['competicion','Calendario'],['scout-plan','Preparación']]);
const MOVED=new Set(['competicion','scout-plan']);
/** Views of the former Partidos area that now belong to the Scouting Studio. */
export function studioOwnsView(view){return STUDIO_TABS.some(([id])=>id===view);}
export function installSingleMatchHub(win){
 const d=win.document,$=id=>d.getElementById(id);
 if(d.documentElement.dataset.vcSingleMatchHub)return false;
 d.documentElement.dataset.vcSingleMatchHub='true';
 const activeView=()=>d.querySelector('.view.active')?.id||'';
 const route=view=>{try{return win.VC17_WORKSPACE?.route?.(view,'studio')===true;}catch{return false;}};
 // The match centre is replaced by My Season inside the Scouting Studio.
 const dashboard=$('scout-dashboard');
 // Wait for a save-and-exit that lands here to finish releasing the match, so the
 // studio does not recover it as active again.
 if(dashboard)new win.MutationObserver(()=>{if(dashboard.classList.contains('active'))win.setTimeout(()=>{if(dashboard.classList.contains('active'))route('scout-match-mode');},600);}).observe(dashboard,{attributes:true,attributeFilter:['class']});
 // Calendario and Preparación show the Scouting Studio tabs and sidebar entry.
 let rewriting=false;
 function syncTabs(){
  const links=$('vc17-context-links'),view=activeView();if(!links||rewriting||!studioOwnsView(view))return;
  const current=[...links.children].map(b=>b.dataset.vc17Link).join(',');
  const wanted=STUDIO_TABS.map(([id])=>id).join(',');
  if(current!==wanted){
   rewriting=true;
   try{
    links.replaceChildren(...STUDIO_TABS.map(([id,label])=>{const b=d.createElement('button');b.type='button';b.textContent=label;b.dataset.vc17Link=id;b.className='vc17-context-link'+(id===view?' active':'');if(id===view)b.setAttribute('aria-current','page');return b;}));
    const context=$('vc17-context');if(context)context.hidden=false;
   }finally{rewriting=false;}
  }
  if(MOVED.has(view)){
   for(const node of d.querySelectorAll('[data-vc17-group]')){const on=node.dataset.vc17Group==='studio';node.classList.toggle('active',on);node.querySelector('.vc17-nav-main')?.setAttribute('aria-current',on?'true':'false');}
   const crumb=$('v11-breadcrumb');if(crumb&&crumb.textContent==='Partidos')crumb.textContent='Scouting Studio';
  }
 }
 // The V17 shell builds the context strip after boot; attach once it exists.
 let tries=0;
 (function attach(){const links=$('vc17-context-links');if(links){new win.MutationObserver(syncTabs).observe(links,{childList:true});syncTabs();return;}if(++tries<120)win.setTimeout(attach,250);})();
 for(const id of ['competicion','scout-plan','scout-match-mode','vc155-bench']){const v=$(id);if(v)new win.MutationObserver(()=>win.setTimeout(syncTabs,0)).observe(v,{attributes:true,attributeFilter:['class']});}
 syncTabs();
 return true;
}
