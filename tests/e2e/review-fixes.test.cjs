// V21.48.0 · Regressions found by using the published app: things that were on screen but could not be read or seen.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {serve,launch}=require('./chromium.cjs');
const site=path.resolve(__dirname,'../../dist');
const ready=`document.readyState==='complete'&&typeof window.VC_SCOUT_VIDEO_BRIDGE?.createProMatch==='function'&&typeof window.v11Navigate==='function'&&typeof window.v117ReviewSetSource==='function'&&!!document.getElementById('v113-video-code')`;
// Contrast of every visible text in a container against the nearest painted background.
const lowContrast=(selector,min)=>`(()=>{const nums=s=>{const m=s.match(/[\\d.]+/g).map(Number);return m.length<4?[...m,1]:m},lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const root=document.querySelector(${JSON.stringify(selector)});if(!root)return ['missing ${selector}'];const bad=[];let seen=0;
 for(const e of root.querySelectorAll('*')){if(!e.checkVisibility()||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;seen++;let bg=null;for(let n=e;n&&!bg;n=n.parentElement){const c=getComputedStyle(n),g=c.backgroundImage.match(/rgba?\\([^)]*\\)/),b=nums(c.backgroundColor);if(g&&nums(g[0])[3]>.5)bg=nums(g[0]);else if(b[3]>.5)bg=b;}
  const a=lum(nums(getComputedStyle(e).color)),b=lum(bg||[255,255,255]),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(r<${min})bad.push(e.tagName+'.'+e.className+' '+r.toFixed(2)+' '+e.textContent.trim().slice(0,40));}
 return seen?bad:['no visible text in ${selector}'];})()`;

test('review fixes: readable code list, visible code input, readable plan and titles, opened video on screen',{timeout:180000},async t=>{
 assert.ok(fs.existsSync(path.join(site,'assets')),'Build dist with npm run build before E2E');
 let server,browser;
 try{
  server=await serve(site);browser=await launch();const {command,evaluate,until}=browser;
  const size=(width,height)=>command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const settle=()=>evaluate(`new Promise(r=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))),400))`);
  await size(1440,900);
  await command('Page.navigate',{url:server.url});await until(ready);
  await evaluate(`(()=>{const b=window.VC_SCOUT_VIDEO_BRIDGE;
   jugadoresEquipo.splice(0,jugadoresEquipo.length,...Array.from({length:6},(_,i)=>({id:9001+i,number:i+1,name:'E2E Player '+(i+1),position:'Receptor'})));
   const m=b.createProMatch({opponent:'E2E rival',servingTeam:'opponent',rotationNo:1});
   b.saveProLineup({ours:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),9001+i])),opponent:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),'#'+(i+7)])),rotationNo:1,opponentRotationNo:1,liberoAuto:false});
   const skills=['S','R','E','A','B'];
   b.getCurrentSet(m).rallies.push(...Array.from({length:24},(_,r)=>({id:7000+r,winner:r%2?'ours':'opponent',rotationBefore:1,opponentRotationBefore:1,servingBefore:'opponent',scoreBefore:{us:(r-1)>>1<0?0:(r-1)>>1,opponent:r>>1},scoreAfter:{us:r>>1,opponent:(r+1)>>1},
    actions:skills.map((skill,i)=>({id:80000+r*10+i,team:i%2?'opponent':'ours',playerId:9001+i,playerNumber:i+1,opponentNumber:String(i+7),skill,evaluation:'+',...(i%2?{playerLabel:'#'+(i+7),code:'R'+(i+7)+skill+'+'}:{code:'*0'+(i+1)+'SH+'}),zone:'1',scoutMs:r*1000+i}))})));
   window.MatchState?.sync?.('e2e-fixture');b.render();window.v11Navigate('scouting');return true;})()`);
  const closeSeason=async()=>{await settle();await evaluate(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());true`);await settle();};
  await closeSeason();

  await t.test('code list rows keep a readable height and the list scrolls',async()=>{
   await until(`document.querySelectorAll('#vc212-code-list .vc212-code-row').length>=100`);await settle();
   for(const [w,h] of [[1440,900],[1920,1080]]){
    await size(w,h);await settle();
    const list=await evaluate(`(()=>{const l=document.getElementById('vc212-code-list'),r=[...l.querySelectorAll('.vc212-code-row')].map(x=>x.getBoundingClientRect().height);return {min:Math.min(...r),scrolls:l.scrollHeight>l.clientHeight};})()`);
    assert.ok(list.min>=17,`${w}x${h}: shortest row is ${list.min}px`);assert.equal(list.scrolls,true);
   }
  });

  await t.test('the code input stays wide enough to read on phone and tablet',async()=>{
   for(const [w,h] of [[390,844],[820,1180],[1024,768]]){
    await size(w,h);await settle();
    const box=await evaluate(`(()=>{const i=document.getElementById('v113-video-code'),r=i.getBoundingClientRect();return {width:r.width,right:r.right,shown:i.checkVisibility()};})()`);
    assert.equal(box.shown,true);assert.ok(box.width>=140,`${w}x${h}: input is ${box.width}px`);assert.ok(box.right<=w,`${w}x${h}: input leaves the screen`);
   }
   await size(1440,900);await settle();
  });

  await t.test('match plan, bench and analysis titles are readable',async()=>{
   await evaluate(`(()=>{const m=window.VC_SCOUT_VIDEO_BRIDGE.getActive();m.status='finished';window.v11Navigate('match-prep');showView('scout-plan');scoutV660Generate();return true;})()`);
   await until(`!!document.querySelector('#scout-v660-body .scout-v660-rec')`);await settle();
   assert.deepEqual(await evaluate(lowContrast('#scout-v660-body',4)),[]);
   assert.deepEqual(await evaluate(lowContrast('#scout-v660-kpis',4)),[]);
   await evaluate(`window.v11Navigate('bench');true`);await settle();
   assert.deepEqual(await evaluate(lowContrast('.vc1720-head',4)),[]);
   assert.deepEqual(await evaluate(lowContrast('.vc155-hero',4)),[]);
   await evaluate(`window.v11Navigate('analysis');true`);await settle();
   assert.deepEqual(await evaluate(lowContrast('#vc21400-dv .m',4)),[]);
  });

  await t.test('a video opened in Video Studio replaces the stopped camera notice',async()=>{
   await evaluate(`window.v11Navigate('video');window.v117ReviewSetSource('live');true`);await settle();
   await evaluate(`(async()=>{const c=document.createElement('canvas');c.width=64;c.height=48;const x=c.getContext('2d'),parts=[],r=new MediaRecorder(c.captureStream(25),{mimeType:'video/webm'});r.ondataavailable=e=>parts.push(e.data);const done=new Promise(k=>r.onstop=k);r.start();for(let i=0;i<12;i++){x.fillStyle=i%2?'red':'blue';x.fillRect(0,0,64,48);await new Promise(k=>setTimeout(k,50));}r.stop();await done;
    const d=new DataTransfer();d.items.add(new File(parts,'partido.webm',{type:'video/webm'}));const i=document.getElementById('v780-file');i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
   await until(`document.getElementById('v780-player-video').readyState>=2`,15000);
   await evaluate(`new Promise(r=>setTimeout(()=>r(true),1800))`);// longer than the 1.5 s camera refresh
   assert.deepEqual(await evaluate(`({source:window.VC_V117_PRO.reviewSource(),video:document.getElementById('v780-player-video').checkVisibility(),notice:document.getElementById('v780-video-empty').checkVisibility()})`),{source:'local',video:true,notice:false});
   // The YouTube button has the same path out of the camera view, with one dialog only.
   assert.deepEqual(await evaluate(`(()=>{window.v117ReviewSetSource('live');document.getElementById('v782-youtube-button').click();return {source:window.VC_V117_PRO.reviewSource(),dialogs:document.querySelectorAll('#v782-youtube-url').length};})()`),{source:'youtube',dialogs:1});
  });

  await t.test('V21.49.0 · matches packed by an earlier version open intact and are saved in the smaller format',async()=>{
   const old=fs.readFileSync(path.resolve(__dirname,'../foundation/fixtures/vc1531-lzw-codec.txt'),'utf8');
   await evaluate(`guardarEquipoEnMemoria();guardarEstadoLocalSinCloud();true`);
   const saved=await evaluate(`(()=>{const v=localStorage.getItem('volleyCoachStateV43'),raw=v.startsWith('VC-')?VC_STORAGE_QUOTA_1531.unpack(v):v;return JSON.stringify(JSON.parse(raw).equiposData.infantil.scoutingMatches);})()`);
   assert.ok(JSON.parse(saved)[0].sets[0].rallies.length>=24);
   // A page of the same site without the app, so that nothing saves on the way out.
   const packed=await evaluate(`(()=>{const v=localStorage.getItem('volleyCoachStateV43'),raw=v.startsWith('VC-')?VC_STORAGE_QUOTA_1531.unpack(v):v;return new Function(${JSON.stringify(old)}+';return vc1531Pack;')()(raw);})()`);
   await command('Page.navigate',{url:server.url+'favicon-48.png'});await until(`location.pathname.endsWith('favicon-48.png')&&document.readyState==='complete'`);
   await evaluate(`localStorage.setItem('volleyCoachStateV43',${JSON.stringify(packed)});true`);
   await command('Page.navigate',{url:server.url});await until(ready);
   await until(`localStorage.getItem('volleyCoachStateV43').startsWith('VC-LZW16-1:#D1:')`);
   const after=await evaluate(`(()=>{const v=localStorage.getItem('volleyCoachStateV43');return {size:v.length,matches:JSON.stringify(JSON.parse(VC_STORAGE_QUOTA_1531.unpack(v)).equiposData.infantil.scoutingMatches)};})()`);
   const sets=x=>JSON.parse(x).map(m=>[m.id,m.opponent,m.status,m.lineup,m.sets.map(s=>[s.scoreUs,s.scoreOpponent,s.rallies.map(r=>[r.id,r.winner,r.actions.map(a=>[a.id,a.code,a.skill,a.evaluation,a.playerId])])])]);
   assert.deepEqual(sets(after.matches),sets(saved));
   assert.ok(after.size<packed.length/2,after.size+' against '+packed.length);
  });

  await t.test('V21.49.0 · a finished match is reopened, corrected and finished again from My Season, and counts as played',async()=>{
   const press=label=>evaluate(`(()=>{const b=[...document.querySelectorAll('#vc-season button')].find(x=>x.textContent.trim()===${JSON.stringify(label)});if(!b)return false;b.click();return true;})()`);
   await evaluate(`window.v11Navigate('scouting');true`);await closeSeason();// the first visit opens the list by itself
   const id=await evaluate(`(()=>{window.confirm=()=>true;const b=window.VC_SCOUT_VIDEO_BRIDGE,m=b.getMatches()[0],s=m.sets[0];Object.assign(s,{finished:true,winner:'ours',scoreUs:25,scoreOpponent:20});m.status='finished';b.replaceMatches(b.getMatches(),null);guardarEquipoEnMemoria();window.VC_SEASON_MATCHES.open();return String(m.id);})()`);
   const played=()=>evaluate(`(()=>{renderCompetition();return document.getElementById('match-kpi-played').textContent;})()`);
   assert.equal(await played(),'1');
   assert.equal(await press('Reabrir'),true);
   await until(`String(window.VC_SCOUT_VIDEO_BRIDGE.getActive()?.id)===${JSON.stringify(id)}&&window.VC_SCOUT_VIDEO_BRIDGE.getActive().status==='live'&&!document.getElementById('vc-season').open`);
   assert.equal(await played(),'0');
   assert.equal(await evaluate(`window.VC_SCOUT_VIDEO_BRIDGE.getActive().sets[0].rallies.length`),24);
   await settle();await evaluate(`window.VC_SEASON_MATCHES.open()`);
   assert.equal(await press('Finalizar'),true);
   await until(`window.VC_SCOUT_VIDEO_BRIDGE.getMatches()[0].status==='finished'`);
   assert.equal(await played(),'1');
  });
 }finally{browser?.close();server?.close();}
});
