// V21.51.0 · «DV4» view: the scouting window as the DV4 manual draws it (pp. 62–65), as one more choice
// beside the existing compositions, which stay as they are. The video goes to its own window
// (Document Picture-in-Picture, which can be moved to a second screen) and comes back when it closes.
export const DV4_VIEW_KEY='vc1.scout.dv4-view.v1';
const CARD='.v112-video-card';
const css=`
body #scout-match-mode #v112-video-drawer[data-vc-dv4=on] #vc2171-roster-grid{grid-template-columns:minmax(0,1fr) minmax(170px,1.15fr) minmax(0,1fr)!important;gap:8px!important}
body #scout-match-mode #v112-video-drawer[data-vc-dv4=on] #vc2171-roster-grid ul{max-height:none!important}
body #scout-match-mode #v112-video-drawer[data-vc-dv4=on] #vc2171-roster-grid li{font-size:12px!important;min-height:22px!important}
body #scout-match-mode #v112-video-drawer[data-vc-dv4=on] #vc2171-dual-court{max-height:min(58vh,540px)!important;max-width:300px!important}
body #scout-match-mode #v112-video-drawer[data-vc-dv4=on] #vc212-code-list .vc212-code-row{min-height:22px}
#vc-dv4-video-window[hidden]{display:none!important}
`;
/** True when the browser can open a separate always-on-top window for the video. */
export function canOpenVideoWindow(win){return typeof win?.documentPictureInPicture?.requestWindow==='function';}
export function installDv4View(win,{drawer,presetGroup,floating,ensureFloating}){
 const d=win.document;
 if(!d.getElementById('vc-dv4-view-css')){const s=d.createElement('style');s.id='vc-dv4-view-css';s.textContent=css;d.head.append(s);}
 const read=()=>{try{return win.localStorage.getItem(DV4_VIEW_KEY)==='on';}catch{return false;}};
 const write=on=>{try{win.localStorage.setItem(DV4_VIEW_KEY,on?'on':'off');}catch{}};
 const make=(text,title)=>{const b=d.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);return b;};
 const dv4=make('DV4','Scouting como Data Volley 4: pista y lista de códigos, vídeo en otra ventana');
 dv4.dataset.preset='dv4';dv4.setAttribute('aria-pressed','false');presetGroup.append(dv4);
 const videoButton=make('Vídeo en ventana','Abrir el vídeo en una ventana aparte, que puedes llevar a otra pantalla');
 videoButton.id='vc-dv4-video-window';videoButton.hidden=true;presetGroup.append(videoButton);
 let pip=null,home=null;
 function setOn(on,remember=true){
  drawer.toggleAttribute('data-vc-dv4',false);if(on)drawer.dataset.vcDv4='on';
  dv4.setAttribute('aria-pressed',String(on));videoButton.hidden=!on;if(remember)write(on);
  if(on)for(const b of presetGroup.children)if(b!==dv4)b.setAttribute('aria-pressed','false');
 }
 dv4.addEventListener('click',()=>{ensureFloating();if(floating.applyPreset('dv4'))setOn(true);});
 // Any other composition leaves the DV4 view.
 presetGroup.addEventListener('click',e=>{const b=e.target.closest?.('button[data-preset]');if(b&&b!==dv4)setOn(false);});
 function bringBack(){
  const card=pip?.document?.querySelector(CARD);pip=null;
  if(card&&home?.parent?.isConnected){home.parent.insertBefore(d.adoptNode(card),home.next?.parentNode===home.parent?home.next:null);}
  home=null;videoButton.textContent='Vídeo en ventana';floating.refresh?.();
 }
 async function openVideo(){
  if(pip){pip.close();return;}
  const card=drawer.querySelector(CARD)||d.querySelector(CARD);
  if(!card)return;
  if(!canOpenVideoWindow(win)){
   // Without a separate window, the video opens as a panel of this screen.
   floating.open?.('video');videoButton.title='Este navegador no abre ventanas aparte: el vídeo se muestra como panel';return;
  }
  const w=await win.documentPictureInPicture.requestWindow({width:Math.min(960,Math.round(win.screen?.availWidth*.6)||720),height:Math.min(600,Math.round(win.screen?.availHeight*.6)||420)});
  for(const node of d.querySelectorAll('link[rel=stylesheet],style'))w.document.head.append(node.cloneNode(true));
  const own=w.document.createElement('style');own.textContent=`html,body{margin:0;height:100%;background:#0b1622}${CARD}{position:static!important;inset:auto!important;width:100%!important;height:100%!important;max-height:none!important;transform:none!important;display:flex!important;flex-direction:column}`;
  w.document.head.append(own);w.document.title='Vídeo · VC1';
  home={parent:card.parentNode,next:card.nextSibling};pip=w;
  card.removeAttribute('inert');card.removeAttribute('data-vc25-hidden');
  w.document.body.append(w.document.adoptNode(card));
  floating.refresh?.();videoButton.textContent='Cerrar ventana de vídeo';
  w.addEventListener('pagehide',bringBack,{once:true});
 }
 videoButton.addEventListener('click',()=>{void openVideo();});
 if(read())setOn(true,false);
 return {setOn,isOn:()=>drawer.dataset.vcDv4==='on',openVideo,closeVideo:()=>pip?.close()};
}
