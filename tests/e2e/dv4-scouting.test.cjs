// V21.51.0 · Scouting as the DV4 manual describes it (pp. 26–27, 65, 74–75), checked in the published app.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {serve,launch}=require('./chromium.cjs');
const site=path.resolve(__dirname,'../../dist');
const ready=`document.readyState==='complete'&&typeof window.VC_SCOUT_VIDEO_BRIDGE?.createProMatch==='function'&&typeof window.v121AwardPoint==='function'&&typeof window.v11Navigate==='function'&&!!document.getElementById('v113-video-code')`;

test('DV4 scouting: short codes, set close confirmation, **Nset, undo end rally, code list after reopening',{timeout:240000},async t=>{
 assert.ok(fs.existsSync(path.join(site,'assets')),'Build dist with npm run build before E2E');
 let server,browser;
 try{
  server=await serve(site);browser=await launch();const {command,evaluate:ev,until}=browser;
  await command('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  const settle=()=>ev(`new Promise(r=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))),400))`);
  const helpers=`window.B=VC_SCOUT_VIDEO_BRIDGE;window.el=id=>document.getElementById(id);window.q=s=>document.querySelector(s);
   window.enter=code=>{const i=el('v113-video-code');i.focus();i.value=code;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));};
   window.closeDialogs=()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close());`;
  await command('Page.navigate',{url:server.url});await until(ready);
  await ev(`(()=>{${helpers}
   jugadoresEquipo.splice(0,jugadoresEquipo.length,...Array.from({length:9},(_,i)=>({id:9001+i,number:i+1,name:'DV Player '+(i+1),position:'Receptor'})));
   const m=B.createProMatch({opponent:'DV rival',servingTeam:'ours',rotationNo:1});
   B.saveProLineup({ours:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),9001+i])),opponent:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),'#'+(i+7)])),rotationNo:1,opponentRotationNo:1,liberoAuto:false});
   window.MatchState?.sync?.('e2e-fixture');B.render();v11Navigate('scouting');return true;})()`);
  await settle();await ev('closeDialogs();true');await settle();

  await t.test('a bare player number becomes the default skill, type and grade (p. 27)',async()=>{
   await ev(`enter('1SM+ a8RM- 4');true`);
   await until(`B.getActive().liveRally.actions.length===3`);
   assert.deepEqual(await ev(`(()=>{const a=B.getActive().liveRally.actions.at(-1);return [a.team,a.skill,a.evaluation,a.playerNumberSnapshot??a.playerNumber];})()`),['ours','A','+',4]);
   await ev(`v121AwardPoint('ours')`);await until(`B.getCurrentSet(B.getActive()).scoreUs===1`);
  });

  await t.test('the last point asks to close the set; No undoes the end rally (p. 75)',async()=>{
   for(let i=0;i<23;i++){await ev(`(async()=>{enter('1SM#');await new Promise(r=>setTimeout(r,60));await v121AwardPoint('ours');return 1})()`);}
   await until(`B.getCurrentSet(B.getActive()).scoreUs===24`);
   await ev(`(async()=>{enter('1SM#');await new Promise(r=>setTimeout(r,60));await v121AwardPoint('ours');return 1})()`);
   await until(`el('vc-dv-set-close')?.open`);
   assert.match(await ev(`el('vc-dv-set-close').textContent`),/set 1/i);
   await ev(`el('vc-dv-set-close').querySelector('[data-answer=no]').click();true`);
   await until(`!el('vc-dv-set-close').open&&!B.getActive().sets[0].finished&&B.getActive().sets[0].scoreUs===24`);
  });

  await t.test('Yes asks the set minutes and writes **1set in the code list (p. 75)',async()=>{
   await ev(`(async()=>{closeDialogs();enter('1SM#');await new Promise(r=>setTimeout(r,60));await v121AwardPoint('ours');return 1})()`);
   await until(`el('vc-dv-set-close')?.open`);
   await ev(`el('vc-dv-set-close').querySelector('[data-answer=yes]').click();true`);
   await until(`el('vc-dv-set-minutes')?.checkVisibility()`);
   await ev(`(()=>{const i=el('vc-dv-set-minutes');i.value='22';el('vc-dv-set-close').querySelector('[data-answer=minutes]').click();return 1})()`);
   await until(`!el('vc-dv-set-close').open&&B.getActive().sets[0].finished&&B.getActive().sets[0].durationMinutes===22`);
   await ev(`closeDialogs();B.render?.();true`);await settle();
   await until(`[...document.querySelectorAll('#vc212-code-list .vc-code-auto')].some(x=>x.textContent.trim()==='**1set')`);
  });

  await t.test('Ctrl+A undoes the end rally and gives its codes back to the bar (p. 74)',async()=>{
   await ev(`(async()=>{closeDialogs();if(!B.getCurrentSet(B.getActive())||B.getCurrentSet(B.getActive()).finished)await (window.scoutNextSet?.()||null);return 1})()`);
   await settle();await ev('closeDialogs();true');
   const before=await ev(`(()=>{const s=B.getCurrentSet(B.getActive());return [s.number,s.scoreUs,s.finished];})()`);
   assert.equal(before[2],false,'a second set is open');
   await ev(`(async()=>{enter('1SM+ a8RM- 4');await new Promise(r=>setTimeout(r,100));await v121AwardPoint('ours');return 1})()`);
   await until(`B.getCurrentSet(B.getActive()).scoreUs===${before[1]+1}`);
   await ev(`(()=>{const i=el('v113-video-code');i.value='';i.focus();i.dispatchEvent(new KeyboardEvent('keydown',{key:'a',code:'KeyA',ctrlKey:true,bubbles:true,cancelable:true}));return 1})()`);
   await until(`B.getCurrentSet(B.getActive()).scoreUs===${before[1]}&&el('v113-video-code').value.trim().split(/\\s+/).length===3`);
   assert.equal(await ev(`B.getActive().liveRally.actions.length`),0,'the codes go to the bar, not to the live rally');
   await ev(`(async()=>{enter(el('v113-video-code').value);await new Promise(r=>setTimeout(r,100));await v121AwardPoint('ours');return 1})()`);
   await until(`B.getCurrentSet(B.getActive()).scoreUs===${before[1]+1}`);
  });

  await t.test('after reopening the page the code list shows the last code (p. 65)',async()=>{
   for(let i=0;i<10;i++){await ev(`(async()=>{enter('1SM+ a8RM- 4');await new Promise(r=>setTimeout(r,60));await v121AwardPoint('ours');return 1})()`);}
   await ev('scoutV902Flush?.()').catch(()=>0);await settle();
   const old=await ev('performance.timeOrigin');
   await command('Page.reload',{ignoreCache:true});await until(`performance.timeOrigin!==${old}&&(${ready})`);
   await ev(`(()=>{${helpers}v11Navigate('scouting');return 1})()`);await settle();await ev('closeDialogs();true');await settle();
   await until(`document.querySelectorAll('#vc212-code-list .vc212-code-row').length>20`);await settle();
   const pos=await ev(`(()=>{const l=el('vc212-code-list'),rows=[...l.querySelectorAll('.vc212-code-row')],last=rows.at(-1).getBoundingClientRect(),box=l.getBoundingClientRect();return {scrolls:l.scrollHeight>l.clientHeight,lastTop:last.top,boxTop:box.top,boxBottom:box.bottom};})()`);
   assert.equal(pos.scrolls,true);
   assert.ok(pos.lastTop>=pos.boxTop&&pos.lastTop<=pos.boxBottom,`last code at ${pos.lastTop}, list ${pos.boxTop}–${pos.boxBottom}`);
  });

  await t.test('the DV4 view is one more choice; its video opens in its own window and comes back',async()=>{
   await ev(`q('[data-preset=dv4]').click();true`);await settle();
   const view=await ev(`(()=>{const box=s=>q(s).getBoundingClientRect();const c=box('#vc212-code-history'),m=box('#vc2171-match-control');
    return {on:el('v112-video-drawer').dataset.vcDv4,video:q('.v112-video-card').hasAttribute('data-vc25-hidden'),button:el('vc-dv4-video-window').checkVisibility(),codesRight:c.left>=m.right,codesTaller:c.height>m.height};})()`);
   assert.deepEqual(view,{on:'on',video:true,button:true,codesRight:true,codesTaller:true});
   const at=await ev(`(()=>{const b=el('vc-dv4-video-window').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];})()`);
   for(const type of ['mousePressed','mouseReleased'])await command('Input.dispatchMouseEvent',{type,x:at[0],y:at[1],button:'left',clickCount:1});
   await until(`!!documentPictureInPicture.window?.document.querySelector('.v112-video-card')&&!document.querySelector('.v112-video-card')`);
   await ev(`VC_DV4_VIEW_21510.closeVideo();true`);
   await until(`!!el('v112-video-drawer').querySelector('.v112-video-card')`);
   await ev(`q('[data-preset=match]').click();true`);await settle();
   assert.deepEqual(await ev(`[el('v112-video-drawer').dataset.vcDv4??null,q('.v112-video-card').hasAttribute('data-vc25-hidden'),el('vc-dv4-video-window').checkVisibility()]`),[null,false,false],'Match Control stays as it was');
  });
 }finally{browser?.close();server?.close();}
});
