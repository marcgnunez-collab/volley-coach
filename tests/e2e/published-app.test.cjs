// Tests the actual published HTML/JS, not a mock DOM or copied match engine.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {serve,launch,delay}=require('./chromium.cjs');
const root=path.resolve(__dirname,'../..');
const site=path.join(root,'dist');
const ready=`document.readyState==='complete'&&typeof window.VC_SCOUT_VIDEO_BRIDGE?.createProMatch==='function'&&typeof window.v121AwardPoint==='function'&&typeof window.v121UndoRally==='function'&&typeof window.v11Navigate==='function'&&typeof window.VC_RALLY_WRITER_20555?.create==='function'`;
const state=`(()=>{const b=window.VC_SCOUT_VIDEO_BRIDGE,m=b.getActive(),s=b.getCurrentSet(m);return {id:m.id,us:s.scoreUs,op:s.scoreOpponent,rotation:m.rotationNo,server:m.servingTeam,rallies:s.rallies.length,live:m.liveRally.actions.length,code:m.liveRally.actions[0]?.code??null,lineup:m.baseLineup.ours}})()`;
test('published app: create match, register a real quick code, award and undo a point, persist and reopen, navigate', {timeout:180000},async()=>{
 assert.ok(fs.existsSync(path.join(site,'index.html')),'Build dist with npm run build before E2E');
 assert.ok(fs.existsSync(path.join(site,'assets')),'E2E must use Vite dist');
 let server,browser;
 try{
  server=await serve(site);browser=await launch();const {command,evaluate,until}=browser;
  const nav=await command('Page.navigate',{url:server.url});assert.ok(!nav.errorText,nav.errorText);
  await until(ready);
  // The actual published DOM starts without the eight optional dialog roots.
  const deferred=['player-form-modal','player-profile-modal','player-eval-modal','player-goal-modal','exercise-rating-modal','templates-modal','scout-v640-drill-modal','scout-v650-drill-modal'];
  assert.deepEqual(await evaluate(`(${JSON.stringify(deferred)}).map(id=>[!!document.getElementById(id),document.getElementById('vc-lazy-'+id)?.tagName])`),deferred.map(()=>[false,'TEMPLATE']));
  assert.equal(await evaluate(`document.querySelectorAll('template[data-vc-src]').length`),8);
  assert.equal(await evaluate(`Array.from(document.querySelectorAll('template[data-vc-src]')).every(t=>!t.content.children.length)`),true);
  const playerGroup=await evaluate(`document.getElementById('vc-lazy-player-form-modal').dataset.vcSrc`);
  const trainingGroup=await evaluate(`document.getElementById('vc-lazy-templates-modal').dataset.vcSrc`);
  assert.match(playerGroup,/vc-dialogs-players-[a-f0-9]{16}\.js$/);
  assert.match(trainingGroup,/vc-dialogs-training-[a-f0-9]{16}\.js$/);
  const loadedGroups=()=>evaluate(`window.VC_LAZY_DIALOGS_20180.diagnostics().loadedGroups`);
  assert.deepEqual(await loadedGroups(),[],'No dialog groups loaded at initial page boot');
  await evaluate(`window.v11Navigate('players');true`);
  await evaluate(`abrirNuevoJugador();true`);
  await until(`document.getElementById('player-form-modal')?.classList.contains('open')`);
  assert.equal(await evaluate(`(()=>{abrirNuevoJugador();const node=document.getElementById('player-form-modal');if(!node?.classList.contains('open'))return false;cerrarPlayerModal('player-form-modal');abrirNuevoJugador();const same=node===document.getElementById('player-form-modal');cerrarPlayerModal('player-form-modal');return same&&!document.getElementById('vc-lazy-player-form-modal');})()`),true);

  assert.deepEqual(await loadedGroups(),[playerGroup],'Player group loaded once before reload');

  // Synthetic roster only in the temporary, disconnected browser profile.
  const id=await evaluate(`(()=>{const b=window.VC_SCOUT_VIDEO_BRIDGE;
   jugadoresEquipo.splice(0,jugadoresEquipo.length,...Array.from({length:6},(_,i)=>({id:9001+i,number:i+1,name:'E2E Player '+(i+1),position:'Receptor'})));
   const m=b.createProMatch({opponent:'E2E offline rival',servingTeam:'opponent',rotationNo:1});
   b.saveProLineup({ours:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),9001+i])),opponent:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),'#'+(i+7)])),rotationNo:1,opponentRotationNo:1,liberoAuto:false});
   window.MatchState?.sync?.('e2e-fixture');b.render();window.v11Navigate('match');return m.id;})()`);
  assert.ok(Number.isFinite(id));
  await until(`window.MatchState?.getActive?.()?.id===${id}`);
  await until(`document.getElementById('v800-code')&&document.getElementById('v857-add-code-btn')`);
  const initial=await evaluate(state);assert.deepEqual([initial.us,initial.op,initial.rallies,initial.live,initial.rotation,initial.server],[0,0,0,0,1,'opponent']);
  // The Elite preference must be reversible without replacing video nodes or touching match state.
  await until(`typeof window.VC_DV_LAYOUT_20241?.setElite==='function'&&!!document.querySelector('[data-vc20241-elite]')`);
  assert.equal(await evaluate(`(()=>{const api=window.VC_DV_LAYOUT_20241,view=document.getElementById('scout-match-mode'),video=document.getElementById('v800-live-video');api.setElite(true);api.setPanelWidth(460);const ok=document.body.classList.contains('vc210-elite')&&view.style.getPropertyValue('--vc-elite-panel-width')==='460px';api.setElite(false);api.setPanelWidth(380);return ok&&!document.body.classList.contains('vc210-elite')&&video===document.getElementById('v800-live-video');})()`),true);
  assert.deepEqual(await evaluate(state),initial,'Changing visual preference cannot change match state');
  // Exercise the real Elite toolbar without replacing the live player or court.
  await evaluate(`window.vc52SetMode('video');window.VC_DV_LAYOUT_20241.setElite(true);true`);
  await until(`!!document.querySelector('[data-vc20241-preset="hidden"]')`);
  assert.equal(await evaluate(`(()=>{const video=document.getElementById('v800-live-video'),code=document.getElementById('v113-video-code');document.querySelector('[data-vc20241-preset="hidden"]').click();const hidden=document.getElementById('v113-video-code-panel').hasAttribute('inert');document.querySelector('[data-vc20241-focus]').click();const restored=!document.getElementById('v113-video-code-panel').hasAttribute('inert');document.querySelector('[data-vc20241-preset="compact"]').click();const compact=window.VC_DV_LAYOUT_20241.diagnostics().settings.panelWidth===320;document.querySelector('[data-vc20241-preset="full"]').click();return hidden&&restored&&compact&&window.VC_DV_LAYOUT_20241.diagnostics().settings.panelWidth===460&&video===document.getElementById('v800-live-video')&&code===document.getElementById('v113-video-code');})()`),true);
  assert.deepEqual(await evaluate(state),initial,'Elite presets cannot change match state');
  await until(`document.body.classList.contains('vc212-studio')&&!!document.getElementById('vc212-court-tabs')`);
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('v112-video-drawer'),v=document.getElementById('v800-live-video'),c=document.getElementById('v113-video-code');document.querySelector('[data-studio-court="players"]').click();const players=d.dataset.studioCourt==='players';document.querySelector('[data-studio-court="codes"]').click();const codes=d.dataset.studioCourt==='codes';document.querySelector('[data-studio-court="zones"]').click();return players&&codes&&d.dataset.studioCourt==='zones'&&v===document.getElementById('v800-live-video')&&c===document.getElementById('v113-video-code');})()`),true);
  assert.deepEqual(await evaluate(state),initial,'Studio tabs cannot change match state');
  // The default workbench is a native three-column layout, independent of Elite.
  await evaluate(`window.VC_DV_LAYOUT_20241.setElite(false);true`);
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await until(`document.body.classList.contains('vc222-native')&&document.getElementById('vc1613-board')?.getBoundingClientRect().width>0`);
  assert.equal(await evaluate(`(()=>{const rect=id=>document.getElementById(id).getBoundingClientRect(),v=rect('v800-video-frame'),z=rect('vc1613-board'),h=rect('vc212-code-history'),c=rect('v113-video-code');return v.width>0&&z.width>0&&h.width>0&&v.right<=z.left+1&&z.right<=h.left+1&&c.top>=Math.max(v.bottom,z.bottom,h.bottom)-1&&document.querySelectorAll('#v113-video-code').length===1;})()`),true,'Native workbench panels do not overlap');
  assert.equal(await evaluate(`(()=>{const c=document.getElementById('v113-video-code'),old=document.getElementById('v800-code').value;c.value='7A#';c.dispatchEvent(new Event('input',{bubbles:true}));window.VC_1613_ZONE_BOARD.setMode('origin');window.VC_1613_ZONE_BOARD.applyToken('4','B');const ok=c.value.includes('4B')&&document.getElementById('v800-code').value===old;c.value='';c.dispatchEvent(new Event('input',{bubbles:true}));return ok;})()`),true,'Zone selection targets the visible native input');
  assert.deepEqual(await evaluate(state),initial,'Layout and draft selection cannot change match state');
  // Fullscreen tools reuse the existing input and court, independently of visibility.
  await evaluate(`(()=>{window.__vc223Nodes=['v800-live-video','v113-video-code','vc1613-board'].map(id=>document.getElementById(id));document.getElementById('vc212-full').click();return true})()`);
  await until(`document.getElementById('v112-video-drawer').hasAttribute('data-vc223-float')&&document.getElementById('vc1613-board').parentElement.id==='vc223-court-body'`);
  await until(`!!document.querySelector('#vc223-players-body #vc54-court-slot .v800-court-card')&&!!document.querySelector('#vc223-score-current .v113-video-score')&&!!document.querySelector('#vc223-history-body #vc212-code-history')`);
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('v112-video-drawer'),score=document.getElementById('vc223-score-panel'),bar=score.querySelector('.vc223-float-bar'),before=score.getBoundingClientRect().x;bar.querySelector('[data-vc223-lock]').click();bar.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));const locked=score.getBoundingClientRect().x===before;bar.querySelector('[data-vc223-lock]').click();bar.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));const moved=score.getBoundingClientRect().x>before;bar.querySelector('[data-vc223-reset]').click();return locked&&moved&&!!d.querySelector('#vc225-quickbar #v113-video-number')&&document.querySelectorAll('#v113-video-number').length===1&&document.getElementById('vc212-full').getBoundingClientRect().width>0;})()`),true,'Scoreboard moves independently, lock works and native roster inputs are reused');
  await until(`document.getElementById('v112-video-drawer').hasAttribute('data-vc226-console')&&document.getElementById('vc226-console-tools').offsetWidth>0`);
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('v112-video-drawer'),v=document.getElementById('v800-video-frame'),c=document.getElementById('v113-video-code-panel'),code=document.getElementById('v113-video-code'),r=c.getBoundingClientRect(),vr=v.getBoundingClientRect(),dr=d.getBoundingClientRect();return r.width>=dr.width-12&&r.bottom>=dr.bottom-8&&r.top>=vr.bottom-1&&vr.height>dr.height*.5&&code.getBoundingClientRect().width>100&&document.querySelectorAll('#v113-video-code').length===1;})()`),true,'Docked console fills the bottom without covering the video');
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('v112-video-drawer'),v=document.getElementById('v800-video-frame'),p=document.getElementById('v113-video-code-panel'),c=document.getElementById('v113-video-code'),h=v.getBoundingClientRect().height,old=c.value;document.getElementById('vc226-video-only').click();const hidden=p.hasAttribute('data-vc223-hidden')&&v.getBoundingClientRect().height>h;document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyK',altKey:true,bubbles:true,cancelable:true}));return hidden&&!p.hasAttribute('data-vc223-hidden')&&document.activeElement===c&&c.value===old&&d.style.getPropertyValue('--vc226-reserve')!=='0px';})()`),true,'Video-only is reversible and Alt+K restores the same draft');
  assert.deepEqual(await evaluate(state),initial,'Presentation preferences cannot change the active match');
  assert.equal(await evaluate(`(()=>{const court=document.getElementById('vc223-court-panel'),code=document.getElementById('v113-video-code-panel'),c=document.getElementById('v113-video-code'),old=document.getElementById('v800-code').value;court.querySelector('[data-vc223-minimize]').click();const separate=court.hasAttribute('data-vc223-min')&&!code.hasAttribute('data-vc223-min');court.querySelector('[data-vc223-minimize]').click();document.getElementById('vc223-toggle-code').click();c.value='7A#';c.dispatchEvent(new Event('input',{bubbles:true}));window.VC_1613_ZONE_BOARD.setMode('origin');window.VC_1613_ZONE_BOARD.applyToken('4','B');const hidden=code.hasAttribute('data-vc223-hidden')&&!court.hasAttribute('data-vc223-hidden')&&c.value.includes('4B')&&document.getElementById('v800-code').value===old;document.getElementById('vc223-toggle-code').click();c.value='';c.dispatchEvent(new Event('input',{bubbles:true}));return separate&&hidden;})()`),true,'Floating controls are independent and hidden code retains the zone draft');
  assert.equal(await evaluate(`(()=>{const court=document.getElementById('vc223-court-panel'),code=document.getElementById('v113-video-code-panel'),x=code.getBoundingClientRect().x,w=court.offsetWidth;court.querySelector('.vc223-float-bar').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));court.querySelector('[data-vc223-resize]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));const saved=JSON.parse(localStorage.getItem('vc223.fullscreenPanels')),ok=saved.court.x!==null&&saved.court.width===326&&court.offsetWidth>w&&code.getBoundingClientRect().x===x;court.querySelector('[data-vc223-reset]').click();return ok;})()`),true,'Moving and resizing the court does not move the code panel');
  await evaluate(`document.getElementById('vc212-full').click();true`);
  await until(`!document.getElementById('v112-video-drawer').hasAttribute('data-vc223-float')&&!!document.getElementById('vc1613-board').closest('#v113-video-code-panel')`);
  assert.equal(await evaluate(`(()=>{const ok=['v800-live-video','v113-video-code','vc1613-board'].every((id,i)=>document.getElementById(id)===window.__vc223Nodes[i]);delete window.__vc223Nodes;return ok})()`),true,'Fullscreen exit restores the original controls');
  assert.deepEqual(await evaluate(state),initial,'Floating tools cannot change match state');
  await evaluate(`window.VC_DV_LAYOUT_20241.setElite(true);true`);

  await evaluate(`(()=>{document.getElementById('v800-code').value='R7S+';document.getElementById('v857-add-code-btn').click();return true;})()`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getActive().liveRally.actions.length===1`);
  const action=await evaluate(state);assert.ok(action.code,'Native parser must retain the recorded code');
  await evaluate(`document.querySelector('[data-studio-court="codes"]').click();true`);
  await until(`document.querySelectorAll('#vc212-code-list .vc212-code-row').length===1`);
  assert.equal(await evaluate(`(()=>{const row=document.querySelector('#vc212-code-list .vc212-code-row');row.click();return row.getAttribute('aria-pressed')==='true'&&!!document.getElementById('vc212-code-detail').textContent;})()`),true);
  assert.equal(await evaluate(`(()=>{const input=document.getElementById('vc212-code-search');input.value='NO_SUCH_CONTACT';input.dispatchEvent(new Event('input',{bubbles:true}));const empty=document.querySelectorAll('#vc212-code-list .vc212-code-row').length===0;input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));return empty&&document.querySelectorAll('#vc212-code-list .vc212-code-row').length===1;})()`),true);
  assert.deepEqual(await evaluate(state),action,'Code list filters and selection must not modify match state');

  // Exercise the same public commands as the match buttons, including the
  // asynchronous save coordinator. Verify real state, not just UI text.
  await evaluate(`window.v121AwardPoint('ours')`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getCurrentSet(window.VC_SCOUT_VIDEO_BRIDGE.getActive()).scoreUs===1`);
  const point=await evaluate(state);assert.deepEqual([point.us,point.op,point.rallies,point.live,point.rotation,point.server],[1,0,1,0,6,'ours']);
  await until(`document.querySelectorAll('#vc211-rally-timeline-items .vc211-mark-ours').length===1`);
  await delay(300);await evaluate(`window.v121UndoRally()`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getCurrentSet(window.VC_SCOUT_VIDEO_BRIDGE.getActive()).rallies.length===0`);
  const undone=await evaluate(state);assert.deepEqual([undone.us,undone.op,undone.rallies,undone.live,undone.rotation,undone.server,undone.code],[0,0,0,1,1,'opponent',action.code]);assert.deepEqual(undone.lineup,initial.lineup);
  await until(`document.querySelectorAll('#vc211-rally-timeline-items .vc211-mark').length===0`);
  await evaluate(`window.VC_DV_LAYOUT_20241.setElite(false);window.VC_DV_LAYOUT_20241.setPanelWidth(380);true`);
  await delay(300);await evaluate(`window.v121AwardPoint('ours')`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getCurrentSet(window.VC_SCOUT_VIDEO_BRIDGE.getActive()).scoreUs===1`);
  await until(`window.scoutV902PerformanceDiagnostics().commitBusy===false`);
  assert.equal(await evaluate(`window.scoutV902Flush()`),true,'Real local save must complete');
  const oldTimeOrigin=await evaluate('performance.timeOrigin');
  await command('Page.reload',{ignoreCache:true});await until(`performance.timeOrigin!==${oldTimeOrigin}&&(${ready})`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getMatches().some(m=>m.id===${id})`);
  const saved=await evaluate(`(()=>{const m=window.VC_SCOUT_VIDEO_BRIDGE.getMatches().find(m=>m.id===${id}),s=m.sets[0];return [s.scoreUs,s.scoreOpponent,s.rallies.length,s.rallies[0]?.actions.length,s.rallies[0]?.actions[0]?.code]})()`);
  assert.deepEqual(saved,[1,0,1,1,action.code]);
  // A full reload creates a new lazy-dialog runtime. Its diagnostic Set is
  // per document, not a count of all modules ever downloaded or cached.
  assert.deepEqual(await loadedGroups(),[],'Reload resets per-document dialog diagnostics');
  assert.equal(await evaluate(`document.getElementById('vc-lazy-player-form-modal')?.dataset.vcSrc`),playerGroup);
  await evaluate(`window.v11Navigate('training');true`);await until(`document.getElementById('entrenamiento')?.classList.contains('active')`);
  await evaluate(`abrirModalPlantillas();true`);await until(`document.getElementById('templates-modal')?.classList.contains('open')`);
  assert.equal(await evaluate(`(()=>{abrirModalPlantillas();const node=document.getElementById('templates-modal');const open=node?.classList.contains('open');cerrarModalPlantillas();return !!open&&!document.getElementById('vc-lazy-templates-modal');})()`),true);
  assert.equal(await evaluate(`(()=>{const e=baseDeDatos[0];if(!e)return false;abrirValoracionEjercicio(e.id);const node=document.getElementById('exercise-rating-modal');const open=node?.classList.contains('open');cerrarValoracionEjercicio();return !!open&&document.getElementById('rating-exercise-id').value===String(e.id);})()`),true);

  assert.deepEqual(await loadedGroups(),[trainingGroup],'Only Training was opened after reload');
  // Verify that both groups can coexist in the same document, independently
  // of whether the browser or service worker has cached the module bytes.
  await evaluate(`window.v11Navigate('players');true`);
  await evaluate(`abrirNuevoJugador();true`);
  await until(`document.getElementById('player-form-modal')?.classList.contains('open')`);
  await evaluate(`cerrarPlayerModal('player-form-modal');true`);
  assert.deepEqual(await loadedGroups(),[trainingGroup,playerGroup],'Both groups loaded in the current document');
  await evaluate(`window.v11Navigate('video');true`);await until(`document.getElementById('scout-video-hub')?.classList.contains('active')`);
  // V21.4.9: verify the eight primary routes on the actual compiled app.
  const workspaces=[['home','dashboard'],['team','jugadores'],['training','planificacion'],['matches','scout-dashboard'],['studio','scout-match-mode'],['analysis','scout-analysis'],['video','scout-video-hub'],['settings','v11-management']];
  await until(`document.querySelectorAll('[data-vc17-main]').length===8`);
  for(const [group,view] of workspaces){
   assert.equal(await evaluate(`window.VC17_WORKSPACE.route(${JSON.stringify(group)})`),true,group);
   await until(`document.getElementById(${JSON.stringify(view)})?.classList.contains('active')`);
   assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('[data-vc17-main][aria-current="true"]'),b=>b.dataset.vc17Main)`),[group]);
   assert.equal(await evaluate(`document.querySelectorAll('.vc17-subnav,.vc17-chevron,.vc1850-court,.vc1851-hero-art').length`),0);
  }
  const alerts=browser.events.filter(e=>e.method==='Page.javascriptDialogOpening'&&e.params.type==='alert').map(e=>e.params.message);assert.deepEqual(alerts,[],'Unexpected application alert');
 }finally{browser?.close();server?.close();}
});
