import {createHash} from 'node:crypto';
/* V20.18.1: first-use DOM mount and build-only content-addressed modules.
 * No timers or storage writes. The assembled source is the compatibility reference. */
export const DEFERRED_DIALOGS=Object.freeze([
 'player-form-modal','player-profile-modal','player-eval-modal','player-goal-modal',
 'exercise-rating-modal','templates-modal','scout-v640-drill-modal','scout-v650-drill-modal'
]);
// Self-contained so the exact browser implementation can be embedded and tested.
export function installLazyDialogs(win,importer=url=>import(url)){
 const doc=win.document;
 if(win.VC_LAZY_DIALOGS_20180)return win.VC_LAZY_DIALOGS_20180;
 const mounted=new Set(),pending=new Map(),loaded=new Set(),attempts=new Map();
 let intent=0;
 const mount=id=>{
  const existing=doc.getElementById(id);if(existing)return existing;
  const template=doc.getElementById('vc-lazy-'+id);
  if(!template||template.tagName!=='TEMPLATE'||template.content.children.length!==1||template.content.firstElementChild.id!==id)return null;
  const node=template.content.firstElementChild;
  // Moving the original nodes (not cloning) preserves form defaults and IDs.
  template.replaceWith(template.content);mounted.add(id);return node;
 };
 // Published templates may be empty placeholders. Load one content-addressed
 // module per area, validate all its roots off-DOM, and preserve the sync path
 // for source mode and subsequent opens. No data writers are invoked here.
 const load=(url)=>{
  if(loaded.has(url))return Promise.resolve();
  if(pending.has(url))return pending.get(url);
  const attempt=attempts.get(url)||0;
  const target=new URL(url,doc.baseURI);
  if(attempt)target.searchParams.set('retry',String(attempt));
  const job=Promise.resolve().then(()=>importer(target.href)).then(module=>{
   const templates=[...doc.querySelectorAll('template[data-vc-src]')].filter(t=>t.dataset.vcSrc===url);
   const payload=module.default;
   if(!payload||typeof payload!=='object'||Array.isArray(payload)||!templates.length||Object.keys(payload).length!==templates.length)throw Error('Invalid deferred dialog group');
   const prepared=templates.map(template=>{
    const id=template.id.slice('vc-lazy-'.length),markup=payload[id];
    if(!Object.prototype.hasOwnProperty.call(payload,id)||typeof markup!=='string'||/<script\b|<template\b/i.test(markup))throw Error('Invalid deferred dialog: '+id);
    const staging=doc.createElement('template');staging.innerHTML=markup;
    if(staging.content.children.length!==1||staging.content.firstElementChild.id!==id||staging.content.firstElementChild.tagName!=='DIV')throw Error('Unexpected deferred dialog root: '+id);
    return [template,staging];
   });
   for(const [template,staging] of prepared){template.content.appendChild(staging.content);delete template.dataset.vcSrc;}
   loaded.add(url);
  }).catch(error=>{attempts.set(url,attempt+1);throw error;}).finally(()=>pending.delete(url));
  pending.set(url,job);return job;
 };
 // A new open supersedes an older pending one. A team, match/filter or view
 // change must not open an old dialog when the network response finally arrives.
 const defer=(id,reopen,context=()=>null)=>{
  const serial=++intent,template=doc.getElementById('vc-lazy-'+id),url=template?.dataset?.vcSrc;
  if(!url)return false;
  if(!/^\.\/assets\/vc-dialogs-[a-z]+-[a-f0-9]{16}\.js$/.test(url))throw Error('Invalid deferred asset URL');
  const view=doc.querySelector('.view.active'),before=context();
  const current=()=>{try{return serial===intent&&view===doc.querySelector('.view.active')&&Object.is(before,context());}catch(_){return false;}};
  load(url).then(()=>{
   if(!current())return;
   if(!mount(id))throw Error('Deferred dialog not mounted: '+id);
   reopen();
  }).catch(error=>{
   if(current()){win.console?.warn('Volley Coach: deferred dialog unavailable',error);win.alert?.('No se ha podido abrir esta ventana. Comprueba la conexión e inténtalo de nuevo.');}
  });
  return true;
 };
 const api=Object.freeze({mount,defer,diagnostics:()=>Object.freeze({mounted:[...mounted],loadedGroups:[...loaded],pendingGroups:[...pending.keys()]})});
 win.VC_LAZY_DIALOGS_20180=api;return api;
}
export function deferDialogs(html){
 // This transform is deliberately limited to audited, top-level dialogs.
 // Exact root boundaries are required; do not silently defer partial markup.
 for(const id of DEFERRED_DIALOGS){
  const start=new RegExp(`^<div id="${id}"[^>]*>`, 'gm');
  const hits=[...html.matchAll(start)];if(hits.length!==1)throw Error('Missing or duplicate deferred dialog: '+id);
  const at=hits[0].index,openEnd=at+hits[0][0].length;
  const singleLine=html.slice(openEnd).split(/\r?\n/,1)[0];
  const end=singleLine.endsWith('</div>')?openEnd+singleLine.length:(()=>{
   const close=/^<\/div>[ \t]*(?=\r?$)/gm;close.lastIndex=openEnd;const m=close.exec(html);
   if(!m)throw Error('Missing deferred dialog end: '+id);return m.index+m[0].length;
  })();
  const body=html.slice(at,end);
  if(/<script\b|<template\b|^<div id=/im.test(body.slice(hits[0][0].length)))throw Error('Unsafe deferred dialog: '+id);
  html=html.slice(0,at)+`<template id="vc-lazy-${id}">${body}</template>`+html.slice(end);
 }
 const marker='</head>';if(html.split(marker).length!==2)throw Error('Missing unique head for lazy dialogs');
 return html.replace(marker,`<script id="vc20180-lazy-dialogs">(${installLazyDialogs.toString()})(window);</script>\n${marker}`);
}

// Build-only network partition. The original source and the V20.18.0 eager
// template transform remain the reference, so no generated HTML enters Git.
export const DIALOG_GROUPS=Object.freeze({
 players:Object.freeze(['player-form-modal','player-profile-modal','player-eval-modal','player-goal-modal']),
 training:Object.freeze(['exercise-rating-modal','templates-modal']),
 tactical:Object.freeze(['scout-v640-drill-modal','scout-v650-drill-modal'])
});
export function externalizeDialogMarkup(html){
 const assets=new Map();
 for(const [group,ids] of Object.entries(DIALOG_GROUPS)){
  const payload={},tags=new Map();
  for(const id of ids){
   const pattern=new RegExp(`<template id="vc-lazy-${id}">([\\s\\S]*?)<\\/template>`,'g');
   const matches=[...html.matchAll(pattern)];
   if(matches.length!==1||!matches[0][1].startsWith(`<div id="${id}"`))throw Error('Missing deferred source: '+id);
   tags.set(id,matches[0][0]);payload[id]=matches[0][1];
  }
  const source='export default '+JSON.stringify(payload)+';\n';
  const hash=createHash('sha256').update(source).digest('hex').slice(0,16);
  const name=`assets/vc-dialogs-${group}-${hash}.js`;
  assets.set(name,source);
  for(const [id,tag] of tags)html=html.replace(tag,`<template id="vc-lazy-${id}" data-vc-src="./${name}"></template>`);
 }
 return {html,assets};
}
