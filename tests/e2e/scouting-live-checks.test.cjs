// V21.52.0 · Handbook chapters tested one by one in the published app (DV4 pp. 31–32, 71–76).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {serve,launch}=require('./chromium.cjs');
const site=path.resolve(__dirname,'../../dist');
const ready=`document.readyState==='complete'&&typeof window.VC_SCOUT_VIDEO_BRIDGE?.createProMatch==='function'&&typeof window.v121AwardPoint==='function'&&typeof window.v11Navigate==='function'&&!!document.getElementById('v113-video-code')`;

test('live scouting: command window, automatic verification and close scouting',{timeout:240000},async t=>{
 assert.ok(fs.existsSync(path.join(site,'assets')),'Build dist with npm run build before E2E');
 let server,browser;
 try{
  server=await serve(site);browser=await launch();const {command,evaluate:ev,until,events}=browser;
  await command('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  const settle=()=>ev(`new Promise(r=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))),400))`);
  await command('Page.navigate',{url:server.url});await until(ready);
  await ev(`(()=>{window.B=VC_SCOUT_VIDEO_BRIDGE;window.el=id=>document.getElementById(id);window.q=s=>document.querySelector(s);
   window.enter=code=>{const i=el('v113-video-code');i.focus();i.value=code;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));};
   window.closeAll=()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());for(const f of ['v119CloseNewMatch','v119CloseLineup','v120CloseChanges','v120CloseEvent'])try{window[f]?.()}catch{}};
   window.confirm=()=>true;
   jugadoresEquipo.splice(0,jugadoresEquipo.length,...Array.from({length:12},(_,i)=>({id:9101+i,number:i+1,name:'Live '+(i+1),position:'Receptor'})));
   const m=B.createProMatch({opponent:'Live rival',servingTeam:'ours',rotationNo:1});
   B.saveProLineup({ours:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),9101+i])),opponent:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),'#'+(i+7)])),rotationNo:1,opponentRotationNo:1,liberoAuto:false});
   window.MatchState?.sync?.('e2e-fixture');B.render();v11Navigate('scouting');return true;})()`);
  await settle();await ev('closeAll();true');await settle();
  const command_=async code=>{
   await ev(`closeAll();(()=>{const i=el('v113-video-code');i.focus();i.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));})();true`);
   await until(`!!el('vc219-keyboard')?.open`);
   await ev(`(()=>{const f=el('vc219-command');f.value=${JSON.stringify(code)};f.dispatchEvent(new Event('input',{bubbles:true}));el('vc219-command-form').requestSubmit();return 1})()`);await settle();
  };

  await t.test('the window commands open their windows or change the match (pp. 71–73)',async()=>{
   const opened=id=>`!!(el('${id}')?.open||el('${id}')?.classList.contains('open'))`;
   for(const [code,check] of [['NOTES',opened('v119-new-match-modal')],['LIST',opened('vc-match-roster')],['aLIST',opened('vc-match-roster')],['LINEUP',opened('v119-lineup-modal')],
    ['VER',opened('vc220-audit')],['REPORT',opened('vc21170-match-report')],['REPORT1',opened('vc21170-match-report')]]){
    await command_(code);assert.ok(await ev(check),code);
   }
   await command_('INV');assert.equal(await ev(`el('vc2171-dual-court').dataset.vcLeft`),'opponent','INV swaps the courts');
   await command_('aS');assert.equal(await ev(`B.getActive().servingTeam`),'opponent','aS gives the first serve to the rival');
   await command_('S');assert.equal(await ev(`B.getActive().servingTeam`),'ours');
   await command_('STOP');assert.equal(await ev(`B.clockRunning(B.getActive())`),false,'STOP pauses the clock');
   await command_('STOP');assert.equal(await ev(`B.clockRunning(B.getActive())`),true,'and starts it again');
   await ev('closeAll();true');
  });

  await t.test('T, aT, C6.7 and the double substitution C6.7 3.2 are recorded on Enter (pp. 73–74)',async()=>{
   const rows=type=>`(B.getActive().workflow?.events||[]).concat(B.getActive().events||[]).filter(e=>e.type==='${type}').length`;
   await command_('T');assert.equal(await ev(rows('timeout_ours')),1);
   await command_('aT');assert.equal(await ev(rows('timeout_opponent')),1);
   assert.equal(await ev(`!!(el('v120-event-modal')?.classList.contains('open'))`),false,'no extra window to confirm');
   await command_('C6.7');assert.equal(await ev(rows('substitution')),1);
   assert.equal(await ev(`String(B.getCurrentSet(B.getActive())?.lineup?.ours?.p6??B.getActive().workflow?.lineup?.ours?.p6??B.getActive().lineup?.ours?.p6)`),'9107');
   await command_('C4.8 5.9');assert.equal(await ev(rows('substitution')),3,'both changes of the double substitution');
   assert.equal(await ev(`!!(el('v120-changes-modal')?.classList.contains('open'))`),false);
   const counters=await ev(`[...document.querySelectorAll('#vc2171-match-control button')].map(b=>b.textContent.replace(/\\s+/g,'')).filter(t=>/^[CT]\\d\\+$/.test(t))`);
   assert.ok(counters.includes('C3+')&&counters.includes('T1+'),JSON.stringify(counters));
  });

  await t.test('the same commands work in the VC1 view',async()=>{
   await ev(`q('[data-preset=dv4]').click();true`);await settle();
   assert.equal(await ev(`el('v112-video-drawer').dataset.vcDv4`),'on');
   await command_('aT');assert.equal(await ev(`(B.getActive().workflow?.events||[]).concat(B.getActive().events||[]).filter(e=>e.type==='timeout_opponent').length`),2);
   await command_('VER');assert.ok(await ev(`!!el('vc220-audit')?.open`));
   await ev('closeAll();true');
   const {data}=await command('Page.captureScreenshot',{format:'png'});if(process.env.VC_E2E_SHOTS)fs.writeFileSync(path.join(process.env.VC_E2E_SHOTS,'vc1-view-commands.png'),Buffer.from(data,'base64'));
   await ev(`q('[data-preset=match]').click();true`);await settle();
  });

  await t.test('automatic verification checks the first rally of a new match (p. 32)',async()=>{
   await ev(`(async()=>{enter('1SM=');await new Promise(r=>setTimeout(r,80));await v121AwardPoint('ours');return 1})()`);
   await until(`!!el('vc21278-auto-verify')`,8000);
   assert.match(await ev(`el('vc21278-auto-verify').textContent`),/rally 1: 1 aviso/);
  });

  await t.test('«Guardar y salir» leaves the match; only «Abrir» opens it again (p. 76)',async()=>{
   const id=await ev('B.getActive().id');
   await command_('END');
   await until(`!B.getActive()&&!!q('.view.active')`,10000);
   await ev(`new Promise(r=>setTimeout(r,2500))`);
   assert.equal(await ev(`B.getActive()?.id??null`),null,'the studio does not resume the saved match by itself');
   await until(`[...document.querySelectorAll('button')].some(b=>b.offsetParent&&b.textContent.trim()==='Abrir')`);
   await ev(`[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.trim()==='Abrir').click();true`);
   await until(`B.getActive()?.id===${id}`);
  });
  assert.deepEqual(events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.exception?.description),[]);
 }finally{browser?.close();server?.close();}
});
