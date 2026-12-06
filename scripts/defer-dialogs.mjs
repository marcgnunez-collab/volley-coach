/* V20.18: a bounded, synchronous first-use DOM mount. No fetch, no timers,
 * no storage. The assembled source remains the compatibility reference. */
export const DEFERRED_DIALOGS=Object.freeze([
 'player-form-modal','player-profile-modal','player-eval-modal','player-goal-modal',
 'exercise-rating-modal','templates-modal','scout-v640-drill-modal','scout-v650-drill-modal'
]);
// Self-contained so the exact browser implementation can be embedded and tested.
export function installLazyDialogs(win){
 const doc=win.document;
 if(win.VC_LAZY_DIALOGS_20180)return win.VC_LAZY_DIALOGS_20180;
 const mounted=new Set();
 const mount=id=>{
  const existing=doc.getElementById(id);if(existing)return existing;
  const template=doc.getElementById('vc-lazy-'+id);
  if(!template||template.tagName!=='TEMPLATE'||template.content.children.length!==1||template.content.firstElementChild.id!==id)return null;
  const node=template.content.firstElementChild;
  // Moving the original nodes (not cloning) preserves form defaults and IDs.
  template.replaceWith(template.content);mounted.add(id);return node;
 };
 const api=Object.freeze({mount,diagnostics:()=>Object.freeze({mounted:[...mounted]})});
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
