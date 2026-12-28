// V21.55.0 · Simpler screens: only the basics on view, one way into each place, nothing covered.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {serve,launch}=require('./chromium.cjs');
const site=path.resolve(__dirname,'../../dist');
const ready=`document.readyState==='complete'&&typeof window.VC_SCOUT_VIDEO_BRIDGE?.createProMatch==='function'&&typeof window.v11Navigate==='function'&&typeof window.v117ReviewSetSource==='function'`;
const shown=selector=>`!!document.querySelector(${JSON.stringify(selector)})?.checkVisibility()`;

test('simple screens',{timeout:180000},async t=>{
 assert.ok(fs.existsSync(path.join(site,'assets')),'Build dist with npm run build before E2E');
 let server,browser;
 try{
  server=await serve(site);browser=await launch();const {command,evaluate,until}=browser;
  const size=(width,height)=>command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const settle=(ms=400)=>evaluate(`new Promise(r=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))),${ms}))`);
  const closeAll=async()=>{await settle(900);await evaluate(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());true`);await settle();};
  const go=async view=>{await evaluate(`window.v11Navigate(${JSON.stringify(view)});true`);await closeAll();};
  const press=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click();true`);
  await size(1365,700);await command('Page.navigate',{url:server.url});await until(ready);

  await t.test('camera: the picture and the basics are on view, the QR and the rest wait behind a button',async()=>{
   await go('video');
   const s=await evaluate(`(()=>{const r=q=>document.querySelector(q)?.getBoundingClientRect();return {live:${shown('#vc1920-start')},qr:document.getElementById('vc1920-remote')?.open,more:document.querySelector('.vc1845-more')?.open,page:document.documentElement.scrollHeight};})()`);
   assert.equal(s.live,true);assert.equal(s.qr||false,false);assert.equal(s.more,false);
   assert.ok(s.page<1300,`the camera screen is ${s.page}px tall`);
   await press('.vc1845-more>summary');await settle();
   assert.equal(await evaluate(`document.querySelector('.vc1845-more').open`),true);
  });

  await t.test('home: empty cards take one line and there are two shortcuts',async()=>{
   await go('dashboard');
   const s=await evaluate(`(()=>({heights:['.vc1850-match-hero','.vc1850-training-feature'].map(q=>document.querySelector(q).getBoundingClientRect().height),shortcuts:[...document.querySelectorAll('.vc1850-shortcut-grid strong')].map(e=>e.textContent)}))()`);
   for(const h of s.heights)assert.ok(h<90,`empty card is ${h}px tall`);
   assert.deepEqual(s.shortcuts,['Scouting en directo','Cámara + Delay']);
  });

  await t.test('home: Ver partidos opens the match list and Nuevo partido opens New Match',async()=>{
   await press('[data-vc1850-action="go-activity"]');await until(`!!document.getElementById('vc-season')?.open`);await closeAll();
   await go('dashboard');await press('[data-vc1850-action="new-match"]');
   await until(shown('#v119-new-match-modal'));
   assert.equal(await evaluate(`!!document.getElementById('vc-season')?.open`),false);
   await evaluate(`document.getElementById('v119-new-match-modal').classList.remove('open');true`);
  });

  await t.test('home: Programar opens the calendar match form',async()=>{
   await go('dashboard');await press('[data-vc1850-action="open-match"]');
   await until(shown('#match-modal'));
   await evaluate(`window.cerrarPartidoModal();true`);
  });

  await t.test('club: one row of tabs and Spanish match status, saved data untouched',async()=>{
   await evaluate(`(()=>{const m=window.VC_SCOUT_VIDEO_BRIDGE.createProMatch({opponent:'E2E rival',servingTeam:'opponent',rotationNo:1});m.status='live';window.guardarEquipoEnMemoria?.();return true;})()`);
   await go('players');await evaluate(`document.querySelector('[data-vc193192-action="refresh"]').click();true`);await settle();
   const s=await evaluate(`(()=>({text:document.querySelector('#jugadores').innerText,tabs:document.querySelectorAll('[data-vc193192-tab]').length,list:document.querySelector('.vc193192-compact-list').innerText,manager:${shown('#jugadores .players-pro-shell')},status:window.VC_SCOUT_VIDEO_BRIDGE.getActive().status}))()`);
   assert.equal(s.tabs,0);assert.equal(s.manager,true);assert.match(s.list,/Sin finalizar/);assert.equal(s.status,'live');
   assert.doesNotMatch(s.text,/multiclub|\bfinished\b|\blive\b/);
  });

  await t.test('the + button sits in the top bar, over no other button, and still opens its menu',async()=>{
   for(const [w,h] of [[1365,700],[820,1180],[390,844]]){
    await size(w,h);
    for(const view of ['dashboard','players','video','management']){
     await go(view);
     const s=await evaluate(`(()=>{const q=document.querySelector('#quick-actions-trigger'),r=q.getBoundingClientRect();const over=[...document.querySelectorAll('button,a,select,input')].filter(e=>!q.parentElement.contains(e)&&e.checkVisibility({visibilityProperty:true,opacityProperty:true})).filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.left<r.right-1&&b.right>r.left+1&&b.top<r.bottom-1&&b.bottom>r.top+1}).map(e=>e.id||e.textContent.trim().slice(0,30));return {over,left:r.left,right:r.right,bottom:r.bottom};})()`);
     assert.deepEqual(s.over,[],`${view} ${w}px`);assert.ok(s.left>=0&&s.right<=w&&s.bottom<90,`${view} ${w}px: ${JSON.stringify(s)}`);
    }
    await press('#quick-actions-trigger');await settle();
    const menu=await evaluate(`(()=>{const items=[...document.querySelectorAll('#quick-actions-menu button')].filter(e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true}));return items.map(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(x)});})()`);
    assert.ok(menu.length===7&&menu.every(Boolean),`${w}px menu: ${JSON.stringify(menu)}`);
    await press('#quick-actions-trigger');await settle();
   }
  });
 }finally{browser?.close();server?.close();}
});
