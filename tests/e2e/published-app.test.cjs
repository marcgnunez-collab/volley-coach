// Tests the actual published HTML/JS, not a mock DOM or copied match engine.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {serve,launch,delay,expectFullscreen}=require('./chromium.cjs');
const codeListContract=require('./code-list-contract.cjs');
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
  // V21.26.1: entering the scouting studio shows My Season with the open match; Volver continues scouting.
  await until(`document.getElementById('vc-season')?.open&&!!document.querySelector('#vc-season tr.is-active')`);
  await evaluate(`document.querySelector('#vc-season tr.is-active button').click();true`);
  await until(`!document.getElementById('vc-season').open`);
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
  // Legacy tabs belong to the alternate layout; in DV4, an explicit zones command opens the overlay.
  await until(`!!document.getElementById('vc2171-layout-complete')`);
  await evaluate(`document.getElementById('vc2171-layout-complete').click();true`);
  await until(`document.getElementById('v112-video-drawer').dataset.vc2171Layout==='complete'`);
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('v112-video-drawer'),v=document.getElementById('v800-live-video'),c=document.getElementById('v113-video-code');document.querySelector('#vc212-court-tabs button[data-studio-court="players"]').click();const players=d.dataset.studioCourt==='players';document.querySelector('#vc212-court-tabs button[data-studio-court="codes"]').click();const codes=d.dataset.studioCourt==='codes';document.querySelector('#vc212-court-tabs button[data-studio-court="zones"]').click();return players&&codes&&d.dataset.studioCourt==='zones'&&v===document.getElementById('v800-live-video')&&c===document.getElementById('v113-video-code');})()`),true);
  assert.deepEqual(await evaluate(state),initial,'Studio tabs cannot change match state');
  // The default workbench is the unified DV4 layout, independent of Elite.
  await evaluate(`window.VC_DV_LAYOUT_20241.setElite(false);document.querySelector('#vc212-court-tabs button[data-studio-court="codes"]').click();document.getElementById('vc2171-layout-dv4').click();true`);
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await until(`document.body.classList.contains('vc2171-unified')&&document.body.classList.contains('vc222-native')&&document.getElementById('v112-video-drawer')?.dataset.vc2171Layout==='dv4'&&document.getElementById('vc2171-dual-court')?.querySelectorAll('.vc2171-player').length===12&&!!document.getElementById('vc1613-board')`);
  const panels=`(()=>{const ids=['vc2171-match-control','v800-video-frame','vc212-code-history','v113-video-code'],r=ids.map(id=>document.getElementById(id).getBoundingClientRect()),overlap=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;return {visible:r.every(x=>x.width>0&&x.height>0),overlaps:ids.flatMap((id,i)=>ids.slice(i+1).filter((_,j)=>overlap(r[i],r[i+j+1])).map(other=>[id,other])),unique:document.querySelectorAll('#v113-video-code').length===1}})()`;
  // Let the viewport resize and layout observer finish before measuring.
  const settleLayout=()=>evaluate(`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))`);
  await settleLayout();
  const geometry=await evaluate(panels);
  assert.equal(geometry.visible,true,'All DV4 workbench panels are visible');
  assert.deepEqual(geometry.overlaps,[],'Native DV4 workbench panels do not overlap');
  assert.equal(await evaluate(`(()=>{const r=id=>document.getElementById(id).getBoundingClientRect(),m=r('vc2171-match-control'),v=r('v800-video-frame'),h=r('vc212-code-history'),c=r('v113-video-code');return m.bottom<=v.top+1&&v.right<=h.left+1&&v.bottom<=c.top+1&&v.height>=90;})()`),true,'Video below match control, codes at right and input below video');
  assert.equal(geometry.unique,true,'Only one native code input');
  // V21.7.19: resizing is presentation-only and reset returns to the native grid.
  const originalSizes=await evaluate(`(()=>{const v=document.getElementById('v800-video-frame').getBoundingClientRect(),h=document.getElementById('vc212-code-history').getBoundingClientRect();return [v.width,v.height,h.width];})()`);
  await evaluate(`(()=>{window.__vc21719Nodes=['v800-live-video','v113-video-code','vc1613-board','vc212-code-history'].map(id=>document.getElementById(id));document.getElementById('vc21719-adjust').click();return true;})()`);
  await until(`document.getElementById('vc21719-panel-settings').open`);
  await evaluate(`(()=>{const w=document.getElementById('vc21719-history-width'),h=document.getElementById('vc21719-control-height');w.value='38';w.dispatchEvent(new Event('input',{bubbles:true}));h.value='190';h.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`);
  await settleLayout();
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('v112-video-drawer');return d.style.getPropertyValue('--vc21719-history')==='38%'&&d.style.getPropertyValue('--vc21719-control')==='190px';})()`),true);
  assert.ok(await evaluate(`document.getElementById('vc212-code-history').getBoundingClientRect().width>${originalSizes[2]}`),'Custom width changes the native code panel');
  assert.deepEqual(await evaluate(panels),{visible:true,overlaps:[],unique:true},'Resized panels must not overlap');
  await evaluate(`(()=>{const d=document.getElementById('vc21719-panel-settings');Array.from(d.querySelectorAll('button')).find(b=>b.textContent==='Restablecer').click();Array.from(d.querySelectorAll('button')).find(b=>b.textContent==='Listo').click();return true;})()`);
  await settleLayout();
  assert.equal(await evaluate(`['v800-live-video','v113-video-code','vc1613-board','vc212-code-history'].every((id,i)=>document.getElementById(id)===window.__vc21719Nodes[i])`),true,'No native controls replaced by resizing');
  assert.deepEqual(await evaluate(state),initial,'Panel resizing cannot change the match');
  const resetSizes=await evaluate(`(()=>{const v=document.getElementById('v800-video-frame').getBoundingClientRect(),h=document.getElementById('vc212-code-history').getBoundingClientRect();return [v.width,v.height,h.width];})()`);
  assert.ok(resetSizes.every((n,i)=>Math.abs(n-originalSizes[i])<1),`Reset restores original panel sizes: before=${JSON.stringify(originalSizes)} after=${JSON.stringify(resetSizes)}`);
  // V21.7.5: explicit persistent analyst settings, not part of match state.
  await until(`!!document.getElementById('vc217-video-codes')`);
  await evaluate(`document.getElementById('vc217-video-codes').click();true`);
  await until(`document.getElementById('vc217-code-dialog')?.open&&!!document.getElementById('vc2175-save')`);
  const settingsKey=await evaluate(`'vc2175.scouting-settings.'+encodeURIComponent(window.VC_SCOUT_VIDEO_BRIDGE.getTeamId())`);
  const beforeSettings=await evaluate(`localStorage.getItem(${JSON.stringify(settingsKey)})`);
  assert.equal(await evaluate(`(()=>{const $=id=>document.getElementById(id),set=(n,v)=>{n.value=v;n.dispatchEvent(new Event('change',{bubbles:true}));};set($('vc2175-default-skill'),'S');set($('vc2175-type-S'),'Q');set($('vc2175-grade-S'),'-');set($('vc2178-auto-serve'),'serve');set($('vc21781-auto-set'),'x');$('vc21714-auto-sub').checked=true;$('vc21714-auto-sub').dispatchEvent(new Event('change',{bubbles:true}));set(document.querySelector('[data-vc2175-related="R"][data-vc2175-grade="-"]'),'!');return localStorage.getItem(${JSON.stringify(settingsKey)})===${JSON.stringify(beforeSettings)};})()`),true,'Settings remain draft until saved');
  await evaluate(`document.getElementById('vc2175-save').click();true`);
  assert.equal(await evaluate(`(()=>{const p=JSON.parse(localStorage.getItem(${JSON.stringify(settingsKey)}));return p.draft.skill==='S'&&p.draft.bySkill.S.type==='Q'&&p.draft.bySkill.S.grade==='-'&&p.compound.R['-']==='!'&&p.automaticServe==='serve'&&p.automaticSet===true&&p.automaticSubstitution===true&&window.VC_COMPOUND_PROFILE_2174.resolve(window.VC_SCOUT_VIDEO_BRIDGE.getActive(),'R','-')==='!';})()`),true,'Saved profile drives native correlation port');
  await evaluate(`document.getElementById('vc217-code-dialog').close();document.getElementById('vc217-video-codes').click();true`);
  assert.equal(await evaluate(`document.getElementById('vc2175-default-skill').value`),'S','Profile restored when reopening settings');
  assert.equal(await evaluate(`document.getElementById('vc2178-auto-serve').value`),'serve','Automatic serve restored with the profile');
  assert.equal(await evaluate(`document.getElementById('vc21781-auto-set').value`),'x','Automatic set restored with the profile');
  assert.equal(await evaluate(`document.getElementById('vc21714-auto-sub').checked`),true,'Substitution preference restored with the profile');
  assert.equal(await evaluate(`document.querySelectorAll('#vc21714-sub-suggestion').length`),1,'Single native substitution suggestion control');
  // V21.7.12: preview normalizes explicitly observed serve origins and the two-hand preference without writing contacts.
  assert.equal(await evaluate(`(()=>{const $=id=>document.getElementById(id),raw=$('vc2175-preview-code');$('vc21712-serve-origin').checked=true;$('vc21712-two-hands').checked=true;raw.value='2SQ#1';raw.dispatchEvent(new Event('input',{bubbles:true}));const serve=$('vc2175-preview-result').textContent.includes('*02SQ#~~~1~~~~~');raw.value='2EH#';raw.dispatchEvent(new Event('input',{bubbles:true}));const set=$('vc2175-preview-result').textContent.includes('*02EH#~~~~~~2~~');return serve&&set;})()`),true,'Normalization preview uses native parser and explicit preferences');
  await evaluate(`document.getElementById('vc2175-save').click();true`);
  assert.equal(await evaluate(`(()=>{const p=JSON.parse(localStorage.getItem(${JSON.stringify(settingsKey)}));return p.normalization.serveOrigin&&p.normalization.twoHands;})()`),true,'Normalization preferences are persisted');
  assert.deepEqual(await evaluate(state),initial,'Normalization preview cannot write contacts');
  const serveProfile=await evaluate(`localStorage.getItem(${JSON.stringify(settingsKey)})`);
  // V21.7.10: read-only reconstruction, manual observation and untouched match.
  await evaluate(`Array.from(document.querySelectorAll('#vc217-code-dialog button')).find(b=>b.textContent==='Reconstruir alineación por sacadores').click();true`);
  await until(`document.getElementById('vc21710-lineup')?.open`);
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('vc21710-lineup'),i=d.querySelector('input[data-turn]');if(!i)return false;i.value='7';i.dispatchEvent(new Event('input',{bubbles:true}));Array.from(d.querySelectorAll('button')).find(b=>b.textContent==='Recalcular propuesta').click();return d.textContent.includes('1/6 posiciones iniciales identificadas')&&d.querySelector('table')?.rows[1]?.cells[1]?.textContent==='7';})()`),true,'Manual observation reconstructs only the identified position');
  await evaluate(`document.getElementById('vc21710-lineup').close();document.getElementById('vc217-video-codes').click();true`);
  assert.deepEqual(await evaluate(state),initial,'Lineup reconstruction is read-only');

  await evaluate(`document.getElementById('vc217-code-dialog').close();${beforeSettings===null?`localStorage.removeItem(${JSON.stringify(settingsKey)})`:`localStorage.setItem(${JSON.stringify(settingsKey)},${JSON.stringify(beforeSettings)})`};true`);
  assert.deepEqual(await evaluate(state),initial,'Scouting preferences cannot write match data');
  // V21.7.11: extension menu prepares the visible native draft, never registers it.
  await evaluate(`(()=>{const c=document.getElementById('v113-video-code');c.value='2AH#41B';c.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('vc21711-video-extensions').click();return true;})()`);
  await until(`document.getElementById('vc21711-extensions')?.open`);
  assert.equal(await evaluate(`(()=>{const $=id=>document.getElementById(id),set=(id,v)=>{const n=$(id);n.value=v;n.dispatchEvent(new Event('change',{bubbles:true}));};set('vc21711-subtype','H');set('vc21711-players','2');set('vc21711-special','X');set('vc21711-custom','WH12');return $('v113-video-code').value==='2AH#41B'&&!$('vc21711-apply').disabled;})()`),true,'Extension selection does not change the draft before applying');
  await evaluate(`document.getElementById('vc21711-apply').click();true`);
  assert.equal(await evaluate(`document.getElementById('v113-video-code').value==='*02AH#~~~41BH2XWH12'&&!document.getElementById('vc21711-extensions').open`),true,'Native draft contains all selected extensions and zones');
  assert.deepEqual(await evaluate(state),initial,'Extension composer cannot write a contact');
  await evaluate(`(()=>{const c=document.getElementById('v113-video-code');c.value='';c.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`);
  // V21.7.3: match-control shortcuts prepare the existing dialogs, without a write.
  await until(`!!document.querySelector('#vc2171-dual-court button[data-side="ours"][data-position="p1"]:not(:disabled)')`);
  await evaluate(`document.querySelector('#vc2171-dual-court button[data-side="ours"][data-position="p1"]').click();true`);
  await until(`document.getElementById('v120-changes-modal')?.classList.contains('open')`);
  assert.deepEqual(await evaluate(`[document.getElementById('v120-change-team').value,document.getElementById('v120-change-position').value]`),['ours','p1']);
  await evaluate(`window.v120CloseChanges();true`);
  await evaluate(`document.getElementById('vc2173-timeout-rival').click();true`);
  await until(`document.getElementById('v120-event-modal')?.classList.contains('open')&&document.getElementById('v120-event-type').value==='timeout_opponent'`);
  await evaluate(`window.v120CloseEvent();document.getElementById('vc2173-events').click();true`);
  await until(`document.getElementById('vc2173-event-log')?.open`);
  await evaluate(`document.getElementById('vc2173-close-events').click();true`);
  assert.deepEqual(await evaluate(state),initial,'Preparing changes and events cannot write to the match');
  const videoHeight=await evaluate(`document.getElementById('v800-video-frame').getBoundingClientRect().height`);
  await evaluate(`document.getElementById('vc2173-video-focus').click();true`);
  await settleLayout();
  assert.equal(await evaluate(`document.getElementById('v112-video-drawer').hasAttribute('data-vc2173-focus')`),true);
  assert.ok(await evaluate(`document.getElementById('v800-video-frame').getBoundingClientRect().height`) > videoHeight,'Expanded video gains vertical space');
  await evaluate(`document.getElementById('vc2173-video-focus').click();true`);
  await settleLayout();
  assert.ok(Math.abs((await evaluate(`document.getElementById('v800-video-frame').getBoundingClientRect().height`))-videoHeight)<1,'Original video layout restored');
  const zoneState=`(()=>{const z=document.getElementById('vc1613-board'),b=document.getElementById('vc2172-zones'),v=document.getElementById('v800-video-frame').getBoundingClientRect(),r=z.getBoundingClientRect();return {pressed:b.getAttribute('aria-pressed'),zoneWidth:r.width,zoneHeight:r.height,videoWidth:v.width,videoHeight:v.height,overlap:r.width>0&&r.height>0&&r.left<v.right-1&&v.left<r.right-1&&r.top<v.bottom-1&&v.top<r.bottom-1}})()`;
  const closedZones=await evaluate(zoneState);
  assert.equal(closedZones.pressed,'false','Returning to DV4 does not open zones');
  assert.equal(closedZones.zoneWidth,0,'Zones initially hidden');
  await evaluate(`document.getElementById('vc2172-zones').click();true`);
  await until(`document.getElementById('vc2172-zones').getAttribute('aria-pressed')==='true'&&document.getElementById('vc1613-board').getBoundingClientRect().width>0`);
  await settleLayout();
  const openZones=await evaluate(zoneState);
  assert.ok(openZones.zoneHeight>0&&!openZones.overlap,'Zones visible without covering video: '+JSON.stringify(openZones));
  assert.ok(Math.abs(openZones.videoHeight-closedZones.videoHeight)<1&&Math.abs(openZones.videoWidth-closedZones.videoWidth)<1,'Zones open on demand without shrinking the video: '+JSON.stringify({closedZones,openZones}));
  await evaluate(`document.getElementById('vc2172-zones').click();true`);
  await until(`document.getElementById('vc2172-zones').getAttribute('aria-pressed')==='false'&&document.getElementById('vc1613-board').getBoundingClientRect().width===0`);
  await settleLayout();
  const restoredZones=await evaluate(zoneState);
  assert.equal(restoredZones.pressed,'false');
  assert.equal(restoredZones.zoneWidth,0);
  assert.ok(Math.abs(restoredZones.videoWidth-closedZones.videoWidth)<1&&Math.abs(restoredZones.videoHeight-closedZones.videoHeight)<1,'Closing zones restores the video geometry: '+JSON.stringify({closedZones,restoredZones}));
  // V21.7.6: two-court trajectory only prepares a native code, with unchanged geometry and match state.
  await evaluate(`(()=>{const c=document.getElementById('v113-video-code');c.value='7AH#';c.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('vc2176-open').click();return true;})()`);
  await until(`!!document.querySelector('#vc2176-trajectory button[data-vc2176-team="ours"][data-vc2176-zone="4"]:not(:disabled)')`);
  const trajectoryBefore=await evaluate(`({draft:document.getElementById('v113-video-code').value,legacy:document.getElementById('v800-code').value,updates:window.VC_1613_ZONE_BOARD.diagnostics().updates})`);
  assert.equal(trajectoryBefore.draft,'7AH#');
  for(const [side,zone,selection] of [['ours',4,'origin'],['opponent',1,'destination']]){
   const picked=await evaluate(`(()=>{const h=document.getElementById('vc2176-trajectory'),selector='button[data-vc2176-team="${side}"][data-vc2176-zone="${zone}"]',b=h.querySelector(selector);if(!b||b.disabled)return {error:'zone unavailable'};b.click();return {draft:document.getElementById('v113-video-code').value,legacy:document.getElementById('v800-code').value,updates:window.VC_1613_ZONE_BOARD.diagnostics().updates,selected:h.querySelector(selector)?.dataset.selected};})()`);
   assert.deepEqual(picked,{...trajectoryBefore,selected:selection},'Trajectory '+selection+' must not activate legacy zone handlers');
  }
  await settleLayout();
  const pathZones=await evaluate(zoneState);
  assert.ok(!pathZones.overlap&&Math.abs(pathZones.videoHeight-closedZones.videoHeight)<1&&Math.abs(pathZones.videoWidth-closedZones.videoWidth)<1,'Trajectory mode preserves video geometry');
  const appliedTrajectory=await evaluate(`(()=>{const h=document.getElementById('vc2176-trajectory'),s=h.querySelector('select');s.value='B';s.dispatchEvent(new Event('change',{bubbles:true}));const b=Array.from(h.querySelectorAll('button')).find(b=>b.textContent==='Aplicar al código');if(!b||b.disabled)return {error:'apply disabled',help:h.querySelector('span')?.textContent,preview:h.querySelector('code')?.textContent};b.click();return {draft:document.getElementById('v113-video-code').value,legacy:document.getElementById('v800-code').value,updates:window.VC_1613_ZONE_BOARD.diagnostics().updates,closed:h.hidden};})()`);
  assert.deepEqual(appliedTrajectory,{...trajectoryBefore,draft:'*07AH#41B',closed:true},'Two-court trajectory updates the visible draft only');
  assert.deepEqual(await evaluate(state),initial,'Trajectory preparation cannot write a contact');
  await evaluate(`(()=>{const c=document.getElementById('v113-video-code');c.value='';c.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('vc2172-zones').click();return true;})()`);
  await until(`document.getElementById('vc2172-zones').getAttribute('aria-pressed')==='false'`);
  // The legacy court shortcut is an explicit request and remains usable.
  await evaluate(`document.querySelector('#vc212-court-tabs button[data-studio-court="zones"]').click();true`);
  await until(`document.getElementById('vc2172-zones').getAttribute('aria-pressed')==='true'&&document.getElementById('vc1613-board').getBoundingClientRect().width>0`);
  await evaluate(`document.getElementById('vc2171-layout-dv4').click();true`);
  await until(`document.getElementById('vc2172-zones').getAttribute('aria-pressed')==='false'&&document.getElementById('vc1613-board').getBoundingClientRect().width===0`);
  assert.equal(await evaluate(`(()=>{const c=document.getElementById('v113-video-code'),old=document.getElementById('v800-code').value;c.value='7A#';c.dispatchEvent(new Event('input',{bubbles:true}));window.VC_1613_ZONE_BOARD.setMode('origin');window.VC_1613_ZONE_BOARD.applyToken('4','B');const ok=c.value.includes('4B')&&document.getElementById('v800-code').value===old;c.value='';c.dispatchEvent(new Event('input',{bubbles:true}));return ok;})()`),true,'Zone selection targets the visible native input');
  assert.deepEqual(await evaluate(state),initial,'Layout and draft selection cannot change match state');
  // The new fullscreen expands the same document. The previous floating theater
  // is a compatibility fallback, not the native studio's default click path.
  const sameNodes=`['v800-live-video','v113-video-code','vc1613-board','vc212-code-history'].every((id,i)=>document.getElementById(id)===window.__vc2171Nodes[i]&&document.querySelectorAll('#'+id).length===1)`;
  await evaluate(`(()=>{window.__vc2171Nodes=['v800-live-video','v113-video-code','vc1613-board','vc212-code-history'].map(id=>document.getElementById(id));window.__vc2171Nodes[1].value='7A#';window.__vc2171Nodes[1].dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  // Native input provides transient activation in the foreground page.
  await expectFullscreen(browser,'#vc2171-full',true);
  assert.equal(await evaluate(`(${sameNodes})&&!document.getElementById('v112-video-drawer').hasAttribute('data-vc223-float')&&document.getElementById('v113-video-code').value==='7A#'`),true,'Unified fullscreen preserves native controls and draft');
  assert.deepEqual(await evaluate(state),initial,'Fullscreen cannot change match state');
  await expectFullscreen(browser,'#vc2171-full',false);
  for(const layout of ['complete','video','court','codes','dv4']){
   await evaluate(`document.getElementById('vc2171-layout-${layout}').click();true`);
   await until(`document.getElementById('v112-video-drawer').dataset.vc2171Layout==='${layout}'`);
   assert.equal(await evaluate(`(${sameNodes})&&document.getElementById('v113-video-code').value==='7A#'`),true,'Layout '+layout+' preserves native controls and draft');
   assert.deepEqual(await evaluate(state),initial,'Layout '+layout+' cannot change match state');
  }
  await evaluate(`(()=>{const c=document.getElementById('v113-video-code');c.value='';c.dispatchEvent(new Event('input',{bubbles:true}));delete window.__vc2171Nodes;return true})()`);
  assert.deepEqual(await evaluate(panels),{visible:true,overlaps:[],unique:true},'DV4 panels restored without overlap');
  await evaluate(`window.VC_DV_LAYOUT_20241.setElite(true);true`);

  await evaluate(`(()=>{document.getElementById('v800-code').value='R7S+';document.getElementById('v857-add-code-btn').click();return true;})()`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getActive().liveRally.actions.length===1`);
  const action=await evaluate(state);assert.ok(action.code,'Native parser must retain the recorded code');
  await evaluate(`document.querySelector('#vc212-court-tabs button[data-studio-court="codes"]').click();true`);
  await until(`document.querySelectorAll('#vc212-code-list .vc212-code-row').length===1`);
  const columns=await evaluate(`[...document.querySelectorAll('#vc212-code-list .vc2173-code-columns>span')].map(x=>[x.textContent,x.title])`);
  assert.deepEqual(columns.map(([name])=>name),codeListContract.columns,'Professional code column order and labels');
  assert.ok(columns.every(([,title])=>title.trim().length>0),'Each column explains its meaning');
  assert.deepEqual(await evaluate(`Array.from(document.querySelector('.vc212-code-row').children,x=>x.tagName)`),['CODE',...Array(codeListContract.columns.length-1).fill('SPAN')],'Professional code row retains all nine cells');
  assert.equal(await evaluate(`(()=>{const row=document.querySelector('#vc212-code-list .vc212-code-row');row.click();return row.getAttribute('aria-pressed')==='true'&&!!document.getElementById('vc212-code-detail').textContent;})()`),true);
  assert.equal(await evaluate(`(()=>{const input=document.getElementById('vc212-code-search');input.value='NO_SUCH_CONTACT';input.dispatchEvent(new Event('input',{bubbles:true}));const empty=document.querySelectorAll('#vc212-code-list .vc212-code-row').length===0;input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));return empty&&document.querySelectorAll('#vc212-code-list .vc212-code-row').length===1;})()`),true);
  assert.deepEqual(await evaluate(state),action,'Code list filters and selection must not modify match state');

  // Exercise the same public commands as the match buttons, including the
  // asynchronous save coordinator. Verify real state, not just UI text.
  // Enable the previously saved profile just for the real local point and undo.
  await evaluate(`localStorage.setItem(${JSON.stringify(settingsKey)},${JSON.stringify(serveProfile)});true`);
  await evaluate(`window.v121AwardPoint('ours')`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getCurrentSet(window.VC_SCOUT_VIDEO_BRIDGE.getActive()).scoreUs===1`);
  const point=await evaluate(state);assert.deepEqual([point.us,point.op,point.rallies,point.live,point.rotation,point.server],[1,0,1,0,6,'ours']);
  await until(`document.getElementById('v113-video-code').value==='*02S'`);
  assert.equal(await evaluate(`(()=>{const input=document.getElementById('v113-video-code');return !input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));})()`),true,'Unfinished automatic serve cannot register as a contact');
  assert.deepEqual(await evaluate(state),point,'Automatic serve must not create a contact or change the score');
  await until(`document.querySelectorAll('#vc211-rally-timeline-items .vc211-mark-ours').length===1`);
  await delay(300);await evaluate(`window.v121UndoRally()`);
  await until(`window.VC_SCOUT_VIDEO_BRIDGE.getCurrentSet(window.VC_SCOUT_VIDEO_BRIDGE.getActive()).rallies.length===0`);
  const undone=await evaluate(state);assert.deepEqual([undone.us,undone.op,undone.rallies,undone.live,undone.rotation,undone.server,undone.code],[0,0,0,1,1,'opponent',action.code]);assert.deepEqual(undone.lineup,initial.lineup);
  await until(`document.getElementById('v113-video-code').value===''`);
  await evaluate(`${beforeSettings===null?`localStorage.removeItem(${JSON.stringify(settingsKey)})`:`localStorage.setItem(${JSON.stringify(settingsKey)},${JSON.stringify(beforeSettings)})`};true`);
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
  const workspaces=[['home','dashboard'],['team','jugadores'],['training','planificacion'],['matches','scout-match-mode','studio'],['studio','scout-match-mode'],['analysis','scout-analysis'],['video','scout-video-hub'],['settings','v11-management']];
  await until(`document.querySelectorAll('[data-vc17-main]').length===8`);
  // V21.26.2: Partidos leaves the sidebar; its route lands in the Scouting Studio (My Season).
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-vc17-group="matches"]')).display`),'none');
  for(const [group,view,owner=group] of workspaces){
   assert.equal(await evaluate(`window.VC17_WORKSPACE.route(${JSON.stringify(group)})`),true,group);
   await until(`document.getElementById(${JSON.stringify(view)})?.classList.contains('active')`);
   await until(`Array.from(document.querySelectorAll('[data-vc17-main][aria-current="true"]'),b=>b.dataset.vc17Main).join()===${JSON.stringify(owner)}`);
   await evaluate(`document.getElementById('vc-season')?.close();true`);
   assert.equal(await evaluate(`document.querySelectorAll('.vc17-subnav,.vc17-chevron,.vc1850-court,.vc1851-hero-art').length`),0);
  }
  const alerts=browser.events.filter(e=>e.method==='Page.javascriptDialogOpening'&&e.params.type==='alert').map(e=>e.params.message);assert.deepEqual(alerts,[],'Unexpected application alert');
 }finally{browser?.close();server?.close();}
});

test('VC1 §4.6 · real command dialog, service, setter, court and substitution editor',{timeout:150000},async()=>{
 let server,browser;
 try{
  server=await serve(site);browser=await launch();
  const {evaluate:ev,command,until}=browser;
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:920,deviceScaleFactor:1,mobile:false});
  await command('Page.navigate',{url:server.url});await until(ready);
  await ev(`(()=>{
   window.B=VC_SCOUT_VIDEO_BRIDGE;window.el=id=>document.getElementById(id);
   jugadoresEquipo.splice(0,jugadoresEquipo.length,...Array.from({length:8},(_,i)=>({id:9001+i,number:i+1,name:'Jugador '+(i+1),position:'Receptor'})));
   B.createProMatch({opponent:'Visitante',servingTeam:'opponent',rotationNo:1});
   const six=fn=>Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),fn(i)]));
   B.saveProLineup({ours:six(i=>9001+i),opponent:six(i=>'#'+(7+i)),rotationNo:1,opponentRotationNo:1,liberoAuto:false});
   window.MatchState?.sync?.('fixture');B.render();v11Navigate('match');vc52SetMode('video');VC_DV_LAYOUT_20241.setElite(true);
   window.press=(id,key)=>el(id).dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
   window.prepare=code=>{
    const bar=el('v113-video-code');bar.focus();press(bar.id,'Escape');
    if(!el('vc219-keyboard')?.open)throw Error('Esc did not open command window');
    const field=el('vc219-command');field.value=code;
    field.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));
    return field.value;
   };
   window.sendCommand=code=>{prepare(code);el('vc219-command-form').requestSubmit();return !el('vc219-keyboard').open;};
   return true;
  })()`);
  await until(`el('vc-season')?.open`);await ev(`el('vc-season').close();true`);
  await until(`el('vc2171-dual-court')?.querySelectorAll('button').length===12`);
  assert.equal(await ev(`el('vc212-code-search').focus();press('vc212-code-search','Escape');document.activeElement.id`),'v113-video-code');
  assert.equal(await ev(`el('v113-video-code').value='5SH+16';prepare('L')`),'LIST');
  assert.equal(await ev(`press('vc219-command','ArrowDown');el('vc219-suggestions').children.length`),19);
  assert.equal(await ev(`press('vc219-command','Escape');press('vc219-command','Escape');el('v113-video-code').value`),'5SH+16');
  await ev(`el('v113-video-code').value='';true`);
  assert.equal(await ev(`sendCommand('S')&&B.getActive().servingTeam==='ours'&&B.clockRunning()`),true);
  assert.equal(await ev(`sendCommand('aS')&&B.getActive().servingTeam==='opponent'`),true);
  assert.equal(await ev(`sendCommand('P5')&&sendCommand('aP10')`),true);
  assert.deepEqual(await ev(`[B.getActive().rotationNo,B.getActive().opponentRotationNo,B.getActive().events.at(-1).code]`),[5,4,'aP10']);
  assert.equal(await ev(`sendCommand('STOP')&&!B.clockRunning()&&sendCommand('STOP')&&B.clockRunning()`),true);
  assert.equal(await ev(`sendCommand('INV')&&sendCommand('ROT')&&sendCommand('UPDATE')`),true);
  const court=await ev(`(()=>{const c=el('vc2171-dual-court'),left=c.firstElementChild,right=c.lastElementChild;
    const rect=n=>n.getBoundingClientRect();return [rect(left).right<=rect(right).left,left.firstChild.dataset.side,right.firstChild.dataset.side,
    [...c.querySelectorAll('button')].every(b=>rect(b).height>10&&rect(b).bottom<=rect(c).bottom+1)];})()`);
  assert.deepEqual(court,[true,'opponent','ours',true]);
  assert.equal(await ev(`el('vc2171-dual-court').querySelector('[data-side=opponent][data-position=p3]').click();el('v120-change-team').value+' '+el('v120-change-position').value`),'opponent p3');
  await ev('v120CloseChanges();true');
  assert.equal(await ev(`sendCommand('C6.7 6.2')`),false);
  // V21.52.0 · DV4 p. 73: Enter records the substitution and the time-out, with no second window.
  assert.equal(await ev(`el('vc219-keyboard').close();sendCommand('C6.7')`),true);
  assert.equal(await ev(`B.getActive().baseLineup.ours.p6`),9007);
  assert.equal(await ev(`el('v120-changes-modal').classList.contains('open')`),false);
  assert.equal(await ev(`prepare('C7.')`),'C7.6');
  const timeouts=`(B.getActive().workflow?.events||[]).concat(B.getActive().events||[]).filter(e=>e.type==='timeout_opponent').length`;
  assert.equal(await ev(`el('vc219-keyboard').close();sendCommand('aT')&&${timeouts}`),1);
  assert.equal(await ev(`el('v120-event-modal').classList.contains('open')`),false);
  assert.equal(await ev(`sendCommand('NOTES')&&el('v119-new-match-modal').classList.contains('open')&&!!el('v119-new-opponent').value`),true);
  assert.equal(await ev(`v119CloseNewMatch();sendCommand('LIST')&&el('vc-match-roster').open&&document.querySelector('.vc-roster-list').textContent.includes('Jugador 6')`),true);
  assert.equal(await ev(`el('vc-match-roster').close();sendCommand('aLIST')&&el('vc-match-roster').open&&document.querySelector('.vc-roster-list').textContent.includes('10')`),true);
  assert.equal(await ev(`el('vc-match-roster').close();sendCommand('REPORT1')&&document.querySelector('[name=vc21170-scope]:checked').value`),'sets');
  assert.equal(await ev(`el('vc21170-match-report').close();sendCommand('VER')&&el('vc220-audit').open`),true);
  assert.equal(await ev(`el('vc220-audit').close();sendCommand('LINEUP')&&el('v119-lineup-modal').classList.contains('open')`),true);
  await ev(`v119CloseLineup();prepare('P2');B.getActive().servingTeam='ours';el('vc219-command-form').requestSubmit();true`);
  assert.match(await ev(`el('vc219-message').textContent`),/cambiado/);
  assert.deepEqual(await ev(`[B.getActive().rotationNo,B.getActive().events.filter(e=>e.type==='substitution').length,B.getActive().sets[0].rallies.length]`),[5,1,0]);
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  assert.equal(await ev(`press('vc219-command','ArrowDown');el('vc219-keyboard').scrollWidth<=el('vc219-keyboard').clientWidth+1`),true);
  assert.equal(await ev(`el('vc219-keyboard').close();window.confirm=()=>false;!sendCommand('END')&&!!B.getActive()`),true);
  const id=await ev('B.getActive().id');
  await ev(`el('vc219-keyboard').close();window.confirm=()=>true;sendCommand('END')`);
  await until('!B.getActive()');
  await until('!window.scoutV902PerformanceDiagnostics().commitBusy');
  assert.equal(await ev('window.scoutV902Flush()'),true);
  const old=await ev('performance.timeOrigin');
  await command('Page.reload',{ignoreCache:true});await until(`performance.timeOrigin!==${old}&&(${ready})`);
  await until(`VC_SCOUT_VIDEO_BRIDGE.getMatches().some(m=>m.id===${id})`);
  assert.deepEqual(await ev(`(()=>{const m=VC_SCOUT_VIDEO_BRIDGE.getMatches().find(x=>x.id===${id});
   return [m.status,m.rotationNo,m.opponentRotationNo,m.baseLineup.ours.p6,m.events.filter(e=>e.type==='note'&&e.action==='setter').map(e=>e.code),m.events.filter(e=>e.type==='substitution').length,m.sets[0].rallies.length]})()`),
   ['live',5,4,9007,['P5','aP10'],1,0]);
 }finally{browser?.close();server?.close();}
});

test('VC1 §§4.2–4.7 · match sheet, roster, lineup, keyboard, historical edit and local recovery',{timeout:150000},async()=>{
 let server,browser;
 try{
  server=await serve(site);browser=await launch();
  const {evaluate:ev,command,until}=browser;
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:920,deviceScaleFactor:1,mobile:false});
  await command('Page.navigate',{url:server.url});await until(ready);
  await ev(`(()=>{
   window.B=VC_SCOUT_VIDEO_BRIDGE;window.el=id=>document.getElementById(id);
   window.q=s=>document.querySelector(s);
   jugadoresEquipo.splice(0,jugadoresEquipo.length,...Array.from({length:8},(_,i)=>({id:9001+i,number:i+1,name:'Jugador '+(i+1),position:'Receptor'})));
   window.matchSetupCount=B.getMatches().length;
   v119OpenNewMatch();el('v119-new-opponent').value='Costa Verde';q('[data-sheet=city]').value='Granollers';
   el('v119-new-serving').value='ours';q('#v119-new-match-modal .primary').click();return true;
  })()`);
  // V21.26.2: as in the VC1 prototype, each shirt opens its own palette and OK creates the match.
  await until("el('vc-match-roster')?.open");
  assert.equal(await ev("B.getMatches().length-matchSetupCount"),1);
  await ev(`el('vc-match-roster').close();true`);
  assert.equal(await ev(`B.getActive().scoutSheet.city`),'Granollers');
  assert.equal(await ev(`B.getActive().scoutSheet.oursColor`),'#101580');
  // Shirt colors are edited from Match notes; a picked swatch closes the palette.
  await ev(`el('v119-new-match-modal').vcNotes(B.getActive());q('#v119-new-match-modal .vc-shirt-button').click();true`);
  assert.equal(await ev(`el('vc-shirt-picker').open&&el('vc-shirt-picker').textContent.includes('Camiseta · Local')`),true);
  await ev(`q('#vc-shirt-picker [data-color-value="#2463eb"]').click();true`);
  assert.equal(await ev(`!el('vc-shirt-picker').open&&q('[data-sheet=oursColor]').value`),'#2463eb');
  await ev(`[...document.querySelectorAll('#v119-new-match-modal .vc-shirt-button')][1].click();q('#vc-shirt-picker [data-color-value="#16803c"]').click();q('#v119-new-match-modal .primary').click();true`);
  await ev(`el('v119-new-match-modal').vcRoster(B.getActive(),'ours',true);true`);
  await until("el('vc-match-roster')?.open");
  assert.deepEqual(await ev("[B.getMatches().length-matchSetupCount,B.getActive().scoutSheet.oursColor,B.getActive().scoutSheet.opponentColor,B.getCurrentSet(B.getActive()).scoreUs,B.getCurrentSet(B.getActive()).scoreOpponent]"),[1,'#2463eb','#16803c',0,0]);
  const id=await ev(`(()=>{
   const dlg=el('vc-match-roster');
   dlg.querySelector('footer [data-side="opponent"]').click();
   for(const n of [10,11,12,13,14,15]){
    dlg.querySelector('.vc-roster-tools button').click();
    dlg.querySelector('[data-sheet=number]').value=String(n);
    dlg.querySelector('[data-sheet=first]').value='Rival '+n;
    dlg.querySelector('.vc-roster-fields .vc-yes').click();
   }
   dlg.querySelector('footer .vc-yes').click();v11Navigate('match');vc52SetMode('video');VC_DV_LAYOUT_20241.setElite(true);
   return B.getActive().id;
  })()`);
  await until("el('vc-start-lineup')&&B.getActive().scoutSheet.rosters.opponent.length===6");
  assert.deepEqual(await ev(`(async()=>{const m=B.getActive(),set=B.getCurrentSet(m),before=[m.liveRally.actions.length,set.scoreUs];
   el('v113-video-code').value='1S#';el('v113-video-code').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await v121AwardPoint('ours');
   return [before,m.liveRally.actions.length,set.scoreUs,el('v112-video-drawer').hasAttribute('data-vc-start-pending')];})()`),[[0,0],0,0,true]);
  assert.deepEqual(await ev(`(async()=>{
   el('vc-start-lineup').click();
   for(let i=1;i<=6;i++)q('[data-side="ours"][data-shirt="'+i+'"]').click();
   await v119SaveLineup();
   const m=B.getActive(),set=B.getCurrentSet(m),notSaved=!m.workflow?.setLineups?.[String(set.number)];
   const serve=el('vc21305-lineup-serve'),mode=el('vc21305-lineup-mode');
   mode.click();const same=serve===el('vc21305-lineup-serve')&&serve.checkVisibility();mode.click();
   for(let i=1;i<=6;i++)q('[data-side="opponent"][data-shirt="'+(i+9)+'"]').click();
   // 10.5/ below is rival #10 serving to our #5. Select the rival
   // in Starting Players, independently of the initial Match Notes value.
   serve.value='opponent';
   const saved=await v119SaveLineup(),active=B.getActive(),current=B.getCurrentSet(active);
   return [notSaved,same,saved,active.servingTeam,active.workflow?.setLineups?.[String(current.number)]?.servingTeam];
  })()`),[true,true,true,'opponent','opponent']);
  await until("el('vc2171-dual-court')?.querySelectorAll('button').length===12&&!el('v112-video-drawer').hasAttribute('data-vc-start-pending')");
  assert.deepEqual(await ev(`(()=>{
   const input=el('v113-video-code');input.focus();input.value='10.5/ 2#37';input.dispatchEvent(new Event('input',{bubbles:true}));
   input.setSelectionRange(input.value.length,input.value.length);
   window.fire=(key,ctrlKey=false)=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,ctrlKey,bubbles:true,cancelable:true}));
   fire(' ',true);for(const k of 'H0X')fire(k);
   return [input.value,input.hasAttribute('data-vc-coloured'),B.getActive().liveRally.actions.length];
  })()`),['10.5/ 2#37H0X',true,0]);
  await ev("fire('Enter');true");await until("B.getActive().liveRally.actions.length===3");
  assert.equal(await ev("B.getCurrentSet(B.getActive()).scoreUs"),0);
  await ev("v121AwardPoint('ours');true");
  await until("B.getCurrentSet(B.getActive()).scoreUs===1&&q('.vc212-code-row:last-of-type')");
  const time=await ev("B.getActive().sets[0].rallies[0].actions[2].scoutMs");
  assert.deepEqual(await ev(`(()=>{
   const row=q('.vc212-code-row:last-of-type'),cols=el(${JSON.stringify(codeListContract.toggleId)});
   if(!row||!cols)throw Error('Missing native code row or columns toggle');
   const context=[...row.querySelectorAll('span')],code=row.querySelector('code');
   row.click();const ready=!el('vc-code-insert').disabled;
   cols.click();const compact=el('vc212-code-history').hasAttribute('data-simple')&&cols.getAttribute('aria-pressed')==='false'&&context.length===${codeListContract.columns.length-1}&&context.every(x=>getComputedStyle(x).display==='none')&&getComputedStyle(code).display!=='none';
   cols.click();const full=!el('vc212-code-history').hasAttribute('data-simple')&&cols.getAttribute('aria-pressed')==='true'&&context.every(x=>getComputedStyle(x).display!=='none');
   return [ready,compact,full,B.getCurrentSet(B.getActive()).scoreUs];
  })()`),[true,true,true,1]);

  // Insert first opens the compact native step. Its assistant replaces it
  // visually, and cancelling a staged insertion leaves the stored rally intact.
  await ev("el('vc-code-insert').click();true");
  await until("el('vc19315-modal').hasAttribute('data-vc-history-quick')&&!el('vc19315-modal').hidden");
  assert.deepEqual(await ev(`(()=>{
   const modal=el('vc19315-modal'),input=q('[data-vc19315-new]');
   input.value='*02AH#';input.dispatchEvent(new Event('input',{bubbles:true}));
   q('.vc-edit-wizards button:first-child').click();
   const wizard=el('vc-history-wizard');
   const onlyWizard=wizard.open&&getComputedStyle(modal).display==='none'&&modal.hasAttribute('inert');
   q('#vc-history-wizard footer button:last-child').click();
   const returned=!modal.hasAttribute('inert')&&getComputedStyle(modal).display!=='none'&&input.value==='*02AH#'&&document.activeElement===input;
   input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}));
   const staged=!modal.hasAttribute('data-vc-history-quick')&&modal.querySelectorAll('.vc19315-action').length===4;
   q('[data-vc19315-cmd="close"]').click();
   return [onlyWizard,returned,staged,B.getActive().sets[0].rallies[0].actions.length,B.getCurrentSet(B.getActive()).scoreUs];
  })()`),[true,true,true,3,1]);
  // Accepting the assistant directly prepares the same native insertion, without a second Add confirmation or durable mutation.
  await ev("el('vc-code-insert').click();true");
  await until("el('vc19315-modal').hasAttribute('data-vc-history-quick')&&!el('vc19315-modal').hidden");
  assert.deepEqual(await ev(`(()=>{
   const modal=el('vc19315-modal'),input=q('[data-vc19315-new]');
   input.value='*02AH#';input.dispatchEvent(new Event('input',{bubbles:true}));
   q('.vc-edit-wizards button:first-child').click();
   q('#vc-history-wizard footer button:nth-child(2)').click();
   const staged=!el('vc-history-wizard')&&!modal.hasAttribute('data-vc-history-quick')&&modal.querySelectorAll('.vc19315-action').length===4;
   q('[data-vc19315-cmd="close"]').click();
   return [staged,B.getActive().sets[0].rallies[0].actions.length,B.getCurrentSet(B.getActive()).scoreUs];
  })()`),[true,3,1]);
  await ev(`q('.vc212-code-row:last-of-type').click();el('vc-code-court').click();el('vc214-edit-contact').click();true`);
  await until("q('.vc-edit-wizards button:last-child')&&!el('vc19315-modal').hidden");
  assert.equal(await ev(`(()=>{
   q('.vc-edit-wizards button:last-child').click();
   if(getComputedStyle(el('vc19315-modal')).display!=='none')throw Error('Historical editor still visible behind wizard');
   const select=q('.vc-wizard-options select:nth-child(2)');select.value='2';select.dispatchEvent(new Event('change'));
   q('#vc-history-wizard footer button:nth-child(2)').click();
   q('[data-vc19315-cmd="save"]').click();return q('.vc-small-court').querySelectorAll('b').length;
  })()`),12);
  // On timeout, report the editor's own message (validation note, busy flag) so a CI failure says why the save did not close it.
  try{await until("el('vc19315-modal').hidden&&!scoutV902PerformanceDiagnostics().commitBusy");}
  catch(e){const why=await ev("JSON.stringify({hidden:el('vc19315-modal').hidden,commitBusy:scoutV902PerformanceDiagnostics().commitBusy,save:q('[data-vc19315-cmd=\"save\"]')?.disabled,text:el('vc19315-modal').innerText.slice(-600)})").catch(x=>String(x));throw Error(e.message+' editor='+why);}
  assert.equal(await ev("scoutV902Flush()"),true);
  const old=await ev('performance.timeOrigin');
  await command('Page.reload',{ignoreCache:true});await until(`performance.timeOrigin!==${old}&&(${ready})`);
  await until(`VC_SCOUT_VIDEO_BRIDGE.getMatches().some(m=>m.id===${id})`);
  assert.deepEqual(await ev(`(()=>{const m=VC_SCOUT_VIDEO_BRIDGE.getMatches().find(x=>x.id===${id}),set=m.sets[0],actions=set.rallies[0].actions;
   return [m.scoutSheet.city,m.scoutSheet.rosters.opponent.length,set.scoreUs,actions.length,actions[2].dvInputCode,actions[2].scoutMs]})()`),
   ['Granollers',6,1,3,'*02AH#~~~37~H2X',time]);
 }finally{browser?.close();server?.close();}
});
