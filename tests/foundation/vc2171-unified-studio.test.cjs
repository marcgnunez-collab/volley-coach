'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const source=fs.readFileSync(path.join(root,'src/features/scouting/workspace/unified-studio.mjs'),'utf8');
const css=fs.readFileSync(path.join(root,'src/styles/shell/vc20241-data-volley-layout-refinement.css'),'utf8');
test('Native compact layout is the safe fallback for invalid presets',async()=>{
 const {studioLayout}=await import('../../src/features/scouting/workspace/unified-studio.mjs');
 for(const name of ['dv4','complete','video','court','codes'])assert.equal(studioLayout(name),name);
 for(const name of [undefined,null,'unknown',{},'__proto__'])assert.equal(studioLayout(name),'dv4');
});
test('studio uses native media and draft, a single browser fullscreen and existing action dispatch',()=>{
 assert.match(source,/documentElement\.requestFullscreen\(\)/);
 assert.match(source,/anchor\.replaceWith\(el\)/);
 assert.match(source,/controlSnapshot\?\.\(m,players\)/);
 assert.match(source,/historical\?\.nativeRoster/);
 assert.match(source,/runAction\?\.\(action\)/);
 assert.doesNotMatch(source,/createElement\(['"](?:video|iframe)['"]\)|\.save\(|\.replaceMatches\(|\.innerHTML\s*=/);
 assert.match(source,/\['vc217-dvw','vc217-youtube','vc217-video-codes'\]/);
 assert.match(css,/'control control control control history' 'own code rival undo history'/);
 assert.match(css,/\[data-vc2171-layout=dv4\][\s\S]*?\.v113-video-points\{display:contents!important\}/);
 assert.match(css,/@media\(max-width:640px\)/);
});
test('video-first DV4 keeps native controls and places zones on demand without replacing the video',()=>{
 assert.match(source,/data-vc2172-zones/);
 assert.match(source,/function setZones\(open\)/);
 assert.match(source,/--vc2172-height/);
 assert.match(css,/'control control control control history' 'video video video video history' 'own code rival undo history'/);
 assert.match(css,/\[data-vc2172-zones\] #vc1613-board\{display:block!important;grid-area:control!important/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.doesNotMatch(source,/if\(layout==='dv4'\)setLayout\('complete'\)/);
});
test('court shortcuts prepare only a confirmed current position; reject stale and missing contexts',async()=>{
 const {courtChangeKind}=await import('../../src/features/scouting/workspace/unified-studio.mjs');
 const api=require('../../215-vc2023-professional-scouting-workspace.js');
 const ours=[{pos:'p1',id:'11',base:'11',number:'7',observed:true,isLib:false},{pos:'p5',id:'19',base:'12',number:'18',observed:true,isLib:true}];
 const opponent=[{pos:'p2',id:'#8',base:'#8',number:'8',observed:true,isLib:false}];
 const s={id:'1',set:'1',score:'10 – 9',rotation:'1',opponentRotation:'4',serving:'Propio',canChange:true,ours,opponent};
 const kind=(now,team,pos)=>courtChangeKind(s,now,team,pos,api.canOpenChange);
 assert.equal(kind(s,'ours','p1'),'sub');assert.equal(kind(s,'opponent','p2'),'sub');assert.equal(kind(s,'ours','p5'),'lib');
 for(const patch of [{id:'2'},{set:'2'},{score:'11 – 9'},{rotation:'2'},{opponentRotation:'5'},{serving:'Rival'},{canChange:false}])assert.equal(kind({...s,...patch},'ours','p1'),null);
 assert.equal(kind({...s,ours:[{...ours[0],id:'20'}]},'ours','p1'),null);assert.equal(kind({...s,ours:[{...ours[0],observed:false}]},'ours','p1'),null);assert.equal(kind(s,'ours','p3'),null);assert.equal(kind(s,'bad','p1'),null);
 assert.match(source,/armGuard\('v120-changes-modal',snap\)/);assert.match(source,/snapshotKey\(snap\)===quickGuard.key/);
});
test('match event history combines real change and workflow records, deduplicates UID, preserves missing fields',async()=>{
 const {matchEventRows}=await import('../../src/features/scouting/workspace/unified-studio.mjs');
 const a={uid:'one',type:'substitution',team:'ours',setNumber:1,scoreUs:0,scoreOpponent:1,outLabel:'A',inLabel:'B',createdAt:'2026-01-01T10:00:00Z'};
 const b={uid:'two',type:'timeout_opponent',setNumber:1,scoreUs:4,scoreOpponent:5,createdAt:'2026-01-01T10:05:00Z'};
 const m={events:[a,{type:'timeout_ours',dvSourceLine:100,setNumber:2},{type:'unknown'}],workflow:{events:[b,a]}};const before=JSON.stringify(m),rows=matchEventRows(m);
 assert.deepEqual(rows.map(x=>x.type),['timeout_opponent','substitution','timeout_ours']);assert.equal(rows[1].detail,'A → B');assert.equal(rows[1].score,'0–1');assert.equal(rows[2].time,null);assert.equal(rows[2].score,'—');assert.equal(JSON.stringify(m),before);
 const historical={events:[{...a,dvSourceLine:11,uid:'x'},{...a,dvSourceLine:12,uid:'y'}]};assert.deepEqual(matchEventRows(historical).map(x=>x.sourceLine),[12,11]);
});

test('Chromium: one collapsible source menu reuses native actions and clears stale match projections',{timeout:60000},async()=>{
 const {launch,clickNative}=require('../e2e/chromium.cjs');
 const {STYLE_SOURCES}=require('../../scripts/publication-policy.mjs');
 const {readIndexHtml}=require('../../scripts/html-source.mjs');
 const styles=[...readIndexHtml(root).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^\"]*"/g)].map(m=>fs.readFileSync(path.join(root,STYLE_SOURCES[m[1]]),'utf8'));
 // Use the real ES modules with inlined relative imports, avoiding network or a built app.
 const moduleUrl=file=>'data:text/javascript;base64,'+Buffer.from(fs.readFileSync(file,'utf8').replace(/(from\s+['"])(\.[^'"]+)(['"])/g,(_,a,relative,b)=>a+moduleUrl(path.resolve(path.dirname(file),relative))+b)).toString('base64');
 const entry=moduleUrl(path.join(root,'src/features/scouting/workspace/unified-studio.mjs'));let browser;
 try{
  browser=await launch();const {command,evaluate,until}=browser;
  await until(`document.readyState==='complete'&&!!document.body`);
  await command('Emulation.setDeviceMetricsOverride',{width:1150,height:800,deviceScaleFactor:1,mobile:false});
  const markup='<body class="v11-shell vc-design-v1 vc222-native vc212-studio vc20241-workspace"><main id="v11-main"><section id="scout-match-mode" class="view active"><div id="v800-shell" data-vc52-mode="video"><div id="v800-live"><button id="vc217-dvw">Importar DVW</button><button id="vc217-youtube">YouTube</button><button id="vc217-video-codes">Códigos PRO</button></div><div id="v112-video-drawer" data-studio-native><div class="v112-video-card"><video id="test-native-video"></video></div><aside id="v113-video-code-panel"><div class="v113-video-points"><button class="ours">Pts</button><button class="undo">Undo</button><button class="rival">Pts</button></div><div class="v113-video-code-entry"><div class="v113-video-code-row"><input id="v113-video-code" value="7AH#"></div><div id="v113-video-code-status"></div></div></aside><section id="vc212-code-history"></section></div></div></section></main></body>';
  await evaluate(`(async()=>{document.documentElement.innerHTML=${JSON.stringify('<head></head>'+markup)};for(const css of ${JSON.stringify(styles)}){const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}const main=document.querySelector('#v11-main');main.style.setProperty('position','static','important');main.style.setProperty('margin','0','important');main.style.setProperty('width','100%','important');const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}});window.fixture={match:{opponent:'Rival'},snap:{id:'1',set:'1',score:'10 – 9',serving:'Propio',rotation:'1',opponentRotation:'4',ours:[],opponent:[],canChange:true},imports:0};fixture.native=document.getElementById('vc217-dvw');fixture.video=document.getElementById('test-native-video');fixture.input=document.getElementById('v113-video-code');fixture.native.addEventListener('click',()=>fixture.imports++);window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>fixture.match,getPlayers:()=>[],teamName:()=>'Equipo'};window.VC_PRO_SCOUTING_WORKSPACE_2023={controlSnapshot:()=>fixture.snap};const mod=await import(${JSON.stringify(entry)});window.fixture.install=mod.installUnifiedStudio;return mod.installUnifiedStudio(window);})()`);
  assert.equal(await evaluate(`document.getElementById('vc21207-source-menu').open`),false);
  assert.equal(await evaluate(`fixture.native.checkVisibility()`),false);
  assert.equal(await evaluate(`document.getElementById('vc217-dvw')===fixture.native&&fixture.native.parentElement.id==='vc2171-sources'&&document.querySelectorAll('#vc217-dvw').length===1`),true);
  await evaluate(`document.getElementById('vc21207-source-summary').addEventListener('click',e=>{fixture.trustedClick=e.isTrusted&&navigator.userActivation.isActive},{once:true});true`);
  await clickNative(browser,'#vc21207-source-summary');
  assert.equal(await evaluate('fixture.trustedClick'),true);
  assert.equal(await evaluate(`document.getElementById('vc21207-source-menu').open`),true);
  assert.equal(await evaluate(`fixture.native.checkVisibility()`),true);
  await evaluate(`fixture.native.click()`);assert.equal(await evaluate('fixture.imports'),1);
  await evaluate(`fixture.native.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))`);
  assert.equal(await evaluate(`!document.getElementById('vc21207-source-menu').open&&document.activeElement.id==='vc21207-source-summary'`),true);
  assert.equal(await evaluate(`fixture.install(window)`),false);
  await command('Emulation.setDeviceMetricsOverride',{width:1600,height:900,deviceScaleFactor:1,mobile:false});
  await evaluate(`(()=>{const s=document.getElementById('vc2173-layout-select');s.value='desktop';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  assert.equal(await evaluate(`document.getElementById('v112-video-drawer').hasAttribute('data-vc124-desktop')&&document.getElementById('vc2173-layout-select').value==='desktop'`),true);
  assert.equal(await evaluate(`document.getElementById('test-native-video')===fixture.video&&document.getElementById('v113-video-code')===fixture.input&&fixture.input.value==='7AH#'`),true);
  assert.match(await evaluate(`getComputedStyle(document.getElementById('v112-video-drawer')).gridTemplateAreas`),/video video video video control/);
  await evaluate(`(()=>{const s=document.getElementById('vc2173-layout-select');s.value='dv4';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  assert.equal(await evaluate(`document.getElementById('v112-video-drawer').hasAttribute('data-vc124-desktop')`),false);
  await evaluate(`(()=>{const s=document.getElementById('vc2173-layout-select');s.value='floating';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await until(`document.getElementById('v112-video-drawer').hasAttribute('data-vc25-floating')`);
  assert.equal(await evaluate(`document.getElementById('test-native-video')===fixture.video&&document.getElementById('v113-video-code')===fixture.input&&fixture.input.value==='7AH#'`),true);
  await evaluate(`document.getElementById('vc25-match-preset').click()`);
  assert.equal(await evaluate(`(()=>{const a=document.querySelector('[data-vc25-header=scoreboard]'),b=document.querySelector('[data-vc25-header=codes]');return ['x','w'].every(k=>a.style.getPropertyValue('--vc25-'+k)===b.style.getPropertyValue('--vc25-'+k))})()`),true);
  assert.equal(await evaluate(`document.querySelectorAll('[data-vc25-header=video]').length`),1);
  assert.equal(await evaluate(`document.querySelectorAll('[data-vc25-header]').length===4&&document.querySelectorAll('[data-vc25-panel]').length===4`),true);
  assert.equal(await evaluate(`(()=>{const h=[...document.querySelectorAll('[data-vc25-header]')].map(e=>{const p=k=>parseInt(e.style.getPropertyValue('--vc25-'+k));return {x:p('x'),y:p('y'),w:p('w'),h:p('h')+parseInt(document.querySelector('[data-vc25-panel='+e.dataset.vc25Header+']').style.getPropertyValue('--vc25-h'))}});return h.every((r,i)=>h.slice(i+1).every(s=>r.x+r.w<=s.x||s.x+s.w<=r.x||r.y+r.h<=s.y||s.y+s.h<=r.y))})()`),true);
  assert.equal(await evaluate(`(()=>{const rail=document.getElementById('vc-match-rail'),tools=[...document.querySelectorAll('#vc-team-row .vc-team-tools,#vc-rotation-row .vc-team-tools')];return getComputedStyle(rail).position==='static'&&rail.scrollWidth<=rail.clientWidth+1&&tools.length===4&&tools.every(t=>getComputedStyle(t).display==='flex'&&t.scrollWidth<=t.clientWidth+1&&t.querySelectorAll('button').length===3)})()`),true);
  // A named composition is local presentation metadata, not a second media or scoring owner.
  await evaluate(`document.querySelector('#vc25-window-rail button[aria-label="Guardar o cargar composiciones"]').click()`);
  await until(`document.getElementById('vc25-compositions').open`);
  assert.equal(await evaluate(`(()=>{const d=document.getElementById('vc25-compositions');d.querySelector('input').value='Mi scouting';d.querySelector('button[aria-label="Guardar composición con este nombre"]').click();return JSON.parse(JSON.parse(localStorage.getItem('vc1.scout.compositions.v1.v258')).raw)[0].name})()`),'Mi scouting');
  await evaluate(`document.getElementById('vc25-compositions').close()`);

  await evaluate(`document.querySelector('[data-vc25-header=video] button[aria-label^=Maximizar]').click()`);
  assert.equal(await evaluate(`document.querySelectorAll('[data-vc25-panel]:not([data-vc25-hidden])').length===1&&!fixture.video.closest('[data-vc25-panel]').hasAttribute('inert')`),true);
  await evaluate(`document.querySelector('[data-vc25-header=video] button[aria-label^=Restaurar]').click()`);
  assert.equal(await evaluate(`document.querySelectorAll('[data-vc25-panel]:not([data-vc25-hidden])').length===4`),true);
  await evaluate(`document.querySelector('[data-vc25-header=video] button[aria-label^=Cerrar]').click()`);
  assert.equal(await evaluate(`fixture.video.closest('[data-vc25-panel]').hasAttribute('data-vc25-hidden')`),true);
  await evaluate(`document.querySelector('[data-vc25-restore=video]').click()`);
  assert.equal(await evaluate(`fixture.video.closest('[data-vc25-panel]').hasAttribute('data-vc25-hidden')`),false);
  await evaluate(`(()=>{const h=document.querySelector('[data-vc25-header=video]');const before=parseInt(h.style.getPropertyValue('--vc25-x'));h.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));return parseInt(h.style.getPropertyValue('--vc25-x'))>before})()` ).then(v=>assert.equal(v,true));
  assert.equal(await evaluate(`JSON.parse(JSON.parse(localStorage.getItem('vc1.scout.desktop.v1.v258')).raw).version`),2);
  await evaluate(`(()=>{const s=document.getElementById('vc2173-layout-select');s.value='dv4';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  assert.equal(await evaluate(`!document.querySelector('[data-vc25-panel]')&&!document.querySelector('[data-vc25-header]')&&fixture.video===document.getElementById('test-native-video')`),true);
  await evaluate(`fixture.match=null`);
  await until(`document.querySelector('#vc2171-match-head').dataset.unavailable==='true'&&[...document.querySelectorAll('#vc2171-match-commands button')].every(b=>b.disabled)`);
  assert.equal(await evaluate(`document.querySelector('#vc2171-match-head').textContent`),'Sin partido disponible');
  await evaluate(`fixture.match={opponent:'Nuevo rival'};fixture.snap={...fixture.snap,id:'2',score:'0 – 0'}`);
  await until(`document.querySelector('#vc2171-match-head').textContent.includes('Nuevo rival')&&!document.getElementById('vc2172-zones').disabled`);
  assert.equal(await evaluate(`document.getElementById('test-native-video')===fixture.video&&document.getElementById('v113-video-code')===fixture.input&&fixture.input.value==='7AH#'`),true);
  await evaluate(`document.getElementById('scout-match-mode').classList.remove('active')`);
  await until(`fixture.native.parentElement.id==='v800-live'`);
  await evaluate(`document.getElementById('scout-match-mode').classList.add('active')`);
  await until(`fixture.native.parentElement.id==='vc2171-sources'`);
  assert.equal(await evaluate(`document.querySelectorAll('#vc21207-source-menu').length===1&&document.querySelectorAll('#vc217-dvw').length===1&&!document.getElementById('vc21207-source-menu').open`),true);
 }finally{browser?.close();}
});

test('professional desktop resolves to the same native studio and exposes stable panel identities',async()=>{const {DESKTOP_PANELS,DESKTOP_LAYOUTS,resolveDesktopLayout,desktopSplit}=await import('../../src/features/scouting/workspace/desktop-layout.mjs');assert.deepEqual(resolveDesktopLayout('desktop'),{selected:'desktop',native:'dv4',desktop:true});assert.deepEqual(resolveDesktopLayout('__proto__'),{selected:'dv4',native:'dv4',desktop:false});assert.equal(new Set(DESKTOP_LAYOUTS.map(x=>x[0])).size,DESKTOP_LAYOUTS.length);assert.equal(new Set(Object.values(DESKTOP_PANELS).map(x=>x.selector)).size,4);assert.deepEqual(['compact','standard','wide'].map(desktopSplit),[30,35,42]);assert.ok(Object.isFrozen(DESKTOP_PANELS));assert.match(css,/'video video video video control' 'video video video video history'/);});

test('native floating geometry validates stored states and stays within the desktop',async()=>{const {defaultFloatingLayout,fitFloatingRect,decodeFloatingLayout,floatingRect}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');const b={w:1200,h:650};const a=defaultFloatingLayout(b);assert.deepEqual(Object.keys(a),['video','scoreboard','codes','scouting']);for(const v of Object.values(a))assert.ok(v.rect.x+v.rect.w<=b.w&&v.rect.y+v.rect.h<=b.h);assert.deepEqual(fitFloatingRect({x:999,y:-30,w:900,h:600},{w:500,h:300}),{x:0,y:0,w:500,h:300});assert.deepEqual(decodeFloatingLayout('invalid',b),a);const narrow=defaultFloatingLayout({w:600,h:310});assert.ok(narrow.video.rect.x+narrow.video.rect.w<=narrow.scoreboard.rect.x);assert.ok(narrow.scoreboard.rect.y+narrow.scoreboard.rect.h<=narrow.codes.rect.y);const c=decodeFloatingLayout(JSON.stringify({version:1,windows:{video:{rect:{x:25,y:50,w:450,h:300},mode:'min',dock:'bad',z:999999}}}),b);assert.equal(c.video.mode,'min');assert.equal(c.video.dock,'float');assert.equal(c.video.z,3);assert.deepEqual(floatingRect({...c.video,max:true},b,[280,160]),{x:0,y:0,w:1200,h:650});});

test('professional video docking only accepts an open native scouting delay dialog',async()=>{
 const {canDockDelay}=await import('../../src/features/scouting/workspace/studio-video-console.mjs');
 assert.equal(canDockDelay(true,'delay','scouting',true),true);
 for(const args of [[false,'delay','scouting',true],[true,'live','scouting',true],[true,'local','scouting',true],[true,'delay','training',true],[true,'delay','scouting',false]])assert.equal(canDockDelay(...args),false);
 const {desktopSplit}=await import('../../src/features/scouting/workspace/desktop-layout.mjs');
 assert.deepEqual(['standard','balanced','scout'].map(desktopSplit),[35,50,65]);
 const {panelDimensions}=await import('../../src/features/scouting/workspace/studio-panel-sizing.mjs');
 assert.equal(panelDimensions({history:65},650).history,'42%');
 assert.equal(panelDimensions({history:65},650,65).history,'65%');
 assert.match(source,/selectedLayout='floating'/);
 assert.match(css,/'video video video video code' 'video video video video status'/);
});

test('Chromium: native Delay console docks one player, switches perspective and restores without stopping capture',{timeout:60000},async()=>{
 const {launch}=require('../e2e/chromium.cjs');const b=await launch();
 try{
  const code=fs.readFileSync(path.join(root,'src/features/scouting/workspace/studio-video-console.mjs'),'utf8');
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');
  await b.evaluate(`(async()=>{
   document.body.innerHTML='<div id="v112-video-drawer"><div class="v112-video-card"><div class="v800-card-head"></div><details><div class="v116-source-selector"><div class="v116-source-tabs"><button id="v802-source-live" class="active">Live</button><button id="v802-source-delay">Delay</button></div></div></details><div id="v800-video-frame"><video id="native-local"></video></div></div></div><div id="origin"><div id="live-delay-modal"><div class="live-delay-card"><div class="live-delay-grid"><section><video id="live-delay-live"></video></section><section><video id="live-delay-delayed"></video></section></div><div class="live-delay-controls"></div></div></div></div>';
   const el=id=>document.getElementById(id);let stopped=0,context='scouting';window.stopLiveDelay=()=>stopped++;
   window.liveDelayDiagnostics=()=>({context});const modal=el('live-delay-modal'),video=el('live-delay-delayed'),tabs=el('v802-source-delay').parentNode;
   const {createStudioVideoConsole}=await import(${JSON.stringify(url)});
   const api=createStudioVideoConsole(window,el('v112-video-drawer'));
   window.fixture={api,modal,video,tabs,stopped:()=>stopped,changeContext:c=>{context=c},delay:()=>{el('v802-source-live').classList.remove('active');el('v802-source-delay').classList.add('active');modal.classList.add('open');api.sync(true)},live:()=>{el('v802-source-delay').classList.remove('active');el('v802-source-live').classList.add('active');api.sync(true)}};
   api.sync(true);fixture.delay();return true;
  })()`);
  assert.equal(await b.evaluate("fixture.modal.hasAttribute('data-vc25-delay-docked')&&fixture.modal.closest('.v112-video-card')!==null&&fixture.video===document.getElementById('live-delay-delayed')&&document.querySelectorAll('#live-delay-delayed').length===1"),true);
  await b.evaluate("document.querySelector('.vc25-delay-views [data-view=pip]').click()");
  assert.equal(await b.evaluate("fixture.modal.dataset.vc25DelayView"),'pip');
  await b.evaluate("fixture.live()");
  assert.equal(await b.evaluate("fixture.modal.parentNode.id==='origin'&&!fixture.modal.classList.contains('open')&&fixture.stopped()===0&&fixture.video===document.getElementById('live-delay-delayed')"),true);
  await b.evaluate("fixture.delay();fixture.api.sync(false)");
  assert.equal(await b.evaluate("fixture.modal.parentNode.id==='origin'&&fixture.tabs.closest('details')!==null&&fixture.stopped()===0"),true);
  await b.evaluate("fixture.changeContext('training');fixture.delay()");
  assert.equal(await b.evaluate("fixture.modal.parentNode.id==='origin'&&fixture.modal.classList.contains('open')"),true);
 }finally{b.close();}
});

test('professional floating mode is default, and only a valid explicit choice is restored',async()=>{
 const {preferredDesktopLayout,DESKTOP_MODE_KEY}=await import('../../src/features/scouting/workspace/desktop-layout.mjs');
 assert.equal(preferredDesktopLayout(null),'floating');
 assert.equal(preferredDesktopLayout({getItem(){throw Error('blocked')}}),'floating');
 for(const id of ['desktop','dv4','floating','video','complete','court','codes'])assert.equal(preferredDesktopLayout({getItem:key=>key===DESKTOP_MODE_KEY?id:null}),id);
 assert.equal(preferredDesktopLayout({getItem:()=> '__proto__'}),'floating');
});
test('all seven compositions (V21.51 adds DV4) use non-overlapping in-bounds windows, with appropriate visible tools',async()=>{
 const {defaultFloatingLayout,FLOATING_PRESETS}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 for(const b of [{w:600,h:310},{w:760,h:420},{w:1130,h:510},{w:1550,h:820}]){
  for(const [preset] of FLOATING_PRESETS){const states=defaultFloatingLayout(b,preset),open=Object.values(states).filter(s=>s.mode==='open').map(s=>s.rect);
   assert.equal(open.length,preset==='scout'||preset==='dv4'?3:preset==='only-video'?1:4);
   for(const [i,r] of open.entries()){assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=b.w&&r.y+r.h<=b.h);for(const q of open.slice(i+1))assert.ok(r.x+r.w<=q.x||q.x+q.w<=r.x||r.y+r.h<=q.y||q.y+q.h<=r.y,preset+' overlaps at '+JSON.stringify(b));}
  }
 }
});
test('relative layouts retain geometry, visibility, stacking, docking and migrate v1 preferences',async()=>{
 const {defaultFloatingLayout,encodeFloatingLayout,decodeFloatingLayout,readFloatingCompositions,compositionName}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 const a={w:1400,h:700},b={w:1000,h:500};const states=defaultFloatingLayout(a);states.video.rect={x:70,y:35,w:700,h:350};states.codes.mode='min';states.scouting.dock='bottom';states.scoreboard.max=true;
 const saved=encodeFloatingLayout(states,a),loaded=decodeFloatingLayout(JSON.stringify(saved),b);
 assert.equal(saved.version,2);assert.deepEqual(loaded.video.rect,{x:50,y:25,w:500,h:250});assert.equal(loaded.codes.mode,'min');assert.equal(loaded.scouting.dock,'bottom');assert.equal(loaded.scoreboard.max,true);
 assert.deepEqual(decodeFloatingLayout(JSON.stringify({version:1,windows:states}),a),states);
 const input=[{name:' Mi composición ',layout:saved},{name:'Mi composición',layout:saved},{name:'',layout:saved},{name:'Invalid',layout:{version:9}}];
 assert.deepEqual(readFloatingCompositions(JSON.stringify(input)),[{name:'Mi composición',layout:saved}]);assert.deepEqual(readFloatingCompositions('no JSON'),[]);assert.equal(compositionName('x'.repeat(60)).length,48);
});

test('desktop preference storage uses tab fallback when quota blocks local saves, clears it on recovery',async()=>{
 const {readDesktopPreference,writeDesktopPreference}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
 const localStorage=store(),sessionStorage=store(),win={localStorage,sessionStorage};
 const key='layout';assert.equal(writeDesktopPreference(win,key,'old'),'local');
 const blocked={localStorage:{getItem:localStorage.getItem,setItem(){throw Error('quota');}},sessionStorage};
 assert.equal(writeDesktopPreference(blocked,key,'new'),'session');
 assert.deepEqual(readDesktopPreference(blocked,key),{raw:'new',scope:'session'});
 assert.equal(writeDesktopPreference(win,key,'recovered'),'local');
 assert.deepEqual(readDesktopPreference(win,key),{raw:'recovered',scope:'local'});
 assert.equal(writeDesktopPreference({},key,'not retained'),'memory');
 assert.deepEqual(readDesktopPreference({},key),{raw:null,scope:'memory'});
});

test('native insert step changes only presentation and returns to the full editor after staging',async()=>{
 const {setHistoricalInsertStep}=await import('../../src/features/scouting/workspace/historical-assistant.mjs');
 const title={textContent:'Editor original'},insert={textContent:'Insertar antes'},attrs=new Set();
 const modal={hidden:false,toggleAttribute(k,v){if(v)attrs.add(k);else attrs.delete(k);},querySelector(sel){return sel==='[data-vc19315-title]'?title:insert;}};
 const work={selected:1,insertBefore:true,draft:[{code:'*02AH#'},{code:'*03DH+'}]};
 const before=JSON.stringify(work);
 assert.equal(setHistoricalInsertStep(modal,work,'Editor original'),true);
 assert.equal(attrs.has('data-vc-history-quick'),true);
 assert.match(title.textContent,/contacto 2/);assert.equal(insert.textContent,'Aceptar');
 assert.equal(JSON.stringify(work),before);
 work.insertBefore=false;assert.equal(setHistoricalInsertStep(modal,work,'Editor original'),false);
 assert.equal(attrs.has('data-vc-history-quick'),false);
 assert.equal(title.textContent,'Editor original');assert.equal(insert.textContent,'Insertar antes');
 modal.hidden=true;work.insertBefore=true;assert.equal(setHistoricalInsertStep(modal,work,'Editor original'),false);
});

test('desktop preference database migrates past layouts and restores after Web Storage quota failure',async()=>{
 const {createDesktopPreferenceStore}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 const db=new Map(),backend={get:async k=>db.get(k),put:async(k,v)=>db.set(k,v)};
 const map=new Map(),sessionStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const blocked={getItem:()=>null,setItem(){throw Error('quota');}};
 const win={localStorage:blocked,sessionStorage};
 const key='layout';sessionStorage.setItem('vc1.desktop.session.'+key,'old');
 const current=createDesktopPreferenceStore(win,backend);
 assert.equal((await current.load(key)).scope,'indexeddb');
 assert.equal(db.get(key).raw,'old');
 assert.equal(await current.save(key,'new'),'indexeddb');
 const cold=createDesktopPreferenceStore({localStorage:blocked},backend);
 assert.deepEqual([(await cold.load(key)).raw,(await cold.load(key)).scope],['new','indexeddb']);
 // If the durable database fails, the newest fallback is recovered instead
 // of silently rolling back to the last durable snapshot.
 const offline=createDesktopPreferenceStore(win,{get:async()=>{throw Error('blocked');},put:async()=>{throw Error('blocked');}});
 assert.equal(await offline.save(key,'tab-only'),'session');
 assert.equal((await createDesktopPreferenceStore(win,backend).load(key)).raw,'tab-only');
 assert.equal(db.get(key).raw,'tab-only');
 assert.equal(await createDesktopPreferenceStore({}, {put:async()=>{throw Error('blocked');}}).save(key,'memory'),'memory');
});

test('desktop layout restore does not overwrite a newer write while the database is opening',async()=>{
 const {createDesktopPreferenceStore}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 let release;const data=new Map(),backend={get:()=>new Promise(r=>release=r),put:async(k,v)=>data.set(k,v)};
 const mem=new Map(),localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const p=createDesktopPreferenceStore({localStorage},backend);
 const loading=p.load('layout');assert.equal(await p.save('layout','chosen by user'),'indexeddb');
 release({version:1,stamp:1,raw:'obsolete'});
 assert.equal((await loading).raw,'chosen by user');
 assert.equal(data.get('layout').raw,'chosen by user');
});

test('Chromium: isolated desktop preferences survive reload with both Web Storage writes blocked',{timeout:60000},async()=>{
 const {serve,launch}=require('../e2e/chromium.cjs');const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'vc-desktop-pref-'));let b,server;
 try{
  fs.copyFileSync(path.join(root,'src/features/scouting/workspace/floating-desktop.mjs'),path.join(dir,'desktop.mjs'));
  fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><meta charset="utf-8"><title>Desktop preference fixture</title>');
  server=await serve(dir);b=await launch();
  const url=server.url+'desktop.mjs';
  const create=`const {createDesktopPreferenceStore}=await import(${JSON.stringify(url)});const blocked={getItem:()=>null,setItem:()=>{throw Error('quota')}};const p=createDesktopPreferenceStore({indexedDB:window.indexedDB,setTimeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),localStorage:blocked,sessionStorage:blocked});`;
  await b.command('Page.navigate',{url:server.url});await b.until('document.readyState==="complete"&&location.protocol==="http:"');
  assert.equal(await b.evaluate(`(async()=>{${create}return await p.save('test-composition','saved geometry')})()`),'indexeddb');
  const before=await b.evaluate('performance.timeOrigin');
  await b.command('Page.reload',{ignoreCache:true});await b.until(`performance.timeOrigin!==${before}&&document.readyState==="complete"`);
  assert.equal(await b.evaluate(`(async()=>{${create}const r=await p.load('test-composition');return r.scope+':'+r.raw})()`),'indexeddb:saved geometry');
 }finally{b?.close();server?.close();fs.rmSync(dir,{recursive:true,force:true});}
});

test('maximized desktop shows only one panel without changing other window modes',async()=>{
 const {visibleFloatingWindows,defaultFloatingLayout}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 const states=defaultFloatingLayout({w:1200,h:650});
 states.codes.mode='min';states.video.max=true;
 const before=JSON.stringify(states);
 assert.deepEqual(visibleFloatingWindows(states),['video']);
 assert.equal(JSON.stringify(states),before);
 states.video.max=false;
 assert.deepEqual(visibleFloatingWindows(states),['video','scoreboard','scouting']);
});

test('Match Control is the default, with aligned full-height right column and more code-list room',async()=>{
 const {defaultFloatingLayout,FLOATING_PRESETS}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 const b={w:1300,h:480},layout=defaultFloatingLayout(b);
 assert.equal(FLOATING_PRESETS[0][0],'match');
 assert.deepEqual(layout,defaultFloatingLayout(b,'match'));
 const control=layout.scoreboard.rect,codes=layout.codes.rect,video=layout.video.rect;
 assert.equal(control.x,codes.x);assert.equal(control.w,codes.w);
 assert.equal(codes.y+codes.h,b.h);assert.equal(control.y+control.h+8,codes.y);
 assert.ok(codes.h>defaultFloatingLayout(b,'video').codes.rect.h);
 assert.ok(video.w>control.w);
});
