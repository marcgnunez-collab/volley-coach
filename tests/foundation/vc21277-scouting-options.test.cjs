'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const settings=import('../../src/features/scouting/engine/scouting-settings.mjs');

test('legacy profiles get independent regulation and sync defaults',async()=>{
 const {settingsDefaults,validateSettings}=await settings;
 const old=settingsDefaults();delete old.regulation;delete old.sync;old.draft.bySkill.S.type='Q';
 const restored=validateSettings(old);
 assert.deepEqual(restored.regulation.indoor,{court:6,roster:14,substitutions:6,sets:5,points:25,decider:15,invert:false});
 assert.deepEqual(restored.regulation.beach,{court:2,roster:2,sets:3,points:21,decider:15});
 assert.equal(restored.sync.key,'F12');assert.equal(restored.sync.attackGap,3.2);
 assert.deepEqual(restored.draft,old.draft);
 restored.sync.advance=false;assert.equal(validateSettings(old).sync.advance,true);
});
test('damaged sections fail closed and modified options round trip per team',async()=>{
 const {settingsDefaults,validateSettings,createScoutingSettings}=await settings;
 for(const damage of [p=>p.regulation=null,p=>delete p.regulation.beach,p=>p.regulation.indoor.court=15,
  p=>p.regulation.indoor.invert=1,p=>p.regulation.beach.sets=2,p=>p.regulation.indoor.substitutions=-1,
  p=>p.sync=null,p=>p.sync.key='Enter',p=>p.sync.enabled='yes',p=>p.sync.serveAttack=0,p=>p.sync.setGap=NaN]){
  const p=settingsDefaults();damage(p);assert.equal(validateSettings(p),null);
 }
 const memory=new Map(),store=createScoutingSettings(()=>({getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}));
 const p=settingsDefaults();p.sync.key='F8';p.regulation.beach.points=18;
 assert.ok(store.save('A',p,null).profile);assert.deepEqual(store.read('A').profile,p);
 assert.deepEqual(store.read('B').profile,settingsDefaults());
});
test('custom gap follows reception and dig independently of the attack lead',async()=>{
 const {estimateSmartTime,SMART_TIME_DEFAULTS}=await import('../../src/features/video/smart-time.mjs');
 const actions=[...'SREADEA'].map((skill,i)=>({skill,team:i>0&&i<4?'opponent':'ours'}));
 const result=estimateSmartTime(actions,10,90,{...SMART_TIME_DEFAULTS,setGap:0.6});
 assert.deepEqual(result.rows.map(r=>r.time),[10,10,10.6,13,13,13.6,16.2]);
 assert.equal(result.end,19.2);
});
test('alignment stages the selected contact and advances only on a matching saved mark',async()=>{
 const {installAlignment}=await import('../../src/features/video/runtime/code-alignment.mjs');
 const events={},action={id:4},match={id:1,sets:[{number:1,rallies:[{id:2,actions:[action]}]}]};
 let advanced=0,staged=0;
 const panel={getClientRects:()=>[{}],querySelector:()=>({}),alignmentTarget:()=>({si:0,ri:0,ai:0,rallyId:2,actionId:4,saved:advance=>{if(advance)advanced++;}})};
 const modal={querySelector:s=>({click:()=>{if(s.includes('cmd'))staged++;}})};
 const document={addEventListener:(k,fn)=>events[k]=fn,removeEventListener:k=>delete events[k],querySelectorAll:()=>[],getElementById:id=>id==='vc2177-review-sequence'?panel:modal};
 const win={document,MutationObserver:class{observe(){}disconnect(){}},VC_SCOUT_VIDEO_BRIDGE:{getActive:()=>match,getTeamId:()=>1},
  VC_SCOUTING_EDITOR_19315:{exactMark:()=>({time:3,sourceKey:'file'}),openNative:()=>({ok:true})}};
 installAlignment(win,()=>({key:'F8',advance:true}));
 const press=key=>events.keydown({key,preventDefault(){},stopImmediatePropagation(){}});
 press('F12');assert.equal(staged,0);press('F8');assert.equal(staged,1);assert.equal(advanced,0);
 Object.assign(action,{videoExactTime:3,videoExactSourceKey:'file'});
 events['vc19315:edited']({detail:{matchId:'1',set:1,rallyId:'2'}});assert.equal(advanced,1);
});
test('review queue accepts the saved revision but never advances across video changes',()=>{
 const actions=[{id:11,team:'ours',skill:'S',code:'7SQ+'},{id:12,team:'opponent',skill:'R',code:'a3RQ-'}];
 const match={id:1,currentSet:1,updatedAt:'v1',video:{sourceKey:'file:one'},sets:[{number:1,rallies:[{id:2,actions}]}]};
 const host={append(panel){this.panel=panel;}},player={currentSrc:'blob:one'},calls=[];
 const document={readyState:'loading',addEventListener(){},body:{classList:{contains:()=>false}},
  getElementById:id=>id==='vc-review-pro-bar'?host:id==='v780-player-video'?player:null,
  createElement:()=>({setAttribute(){},addEventListener(){},append(){}})};
 const window={document,VC_SCOUT_VIDEO_BRIDGE:{getActive:()=>match,getTeamId:()=>1},
  VC_PRO_SCOUTING_WORKSPACE_2023:require('../../215-vc2023-professional-scouting-workspace.js'),
  v780Diagnostics:()=>({match:1,fileMatchId:1,videoLoaded:true,mediaType:'local',duration:90}),
  v117OpenVideoReview(){},VC_VIDEO_REVIEW_API:{loaded:()=>true,rangeForKey:()=>({center:5}),openAt:(t,k)=>{calls.push(k);return true;}}};
 require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../../216-vc20241-data-volley-layout-refinement.js'),'utf8'),{window});
 const api=window.VC_DV_LAYOUT_20241,rows=api.projectStudioCodes(match,'all');
 api.startReviewSequence(match,rows,api.studioCodeRef(match,rows[0]));
 const first=host.panel.alignmentTarget();
 match.updatedAt='v2';actions[0].videoExactTime=4;first.saved(false);
 assert.equal(host.panel.alignmentTarget().ai,0);
 const again=host.panel.alignmentTarget();
 match.updatedAt='v3';actions[0].videoExactTime=5;again.saved(true);
 assert.equal(host.panel.alignmentTarget().ai,1);
 assert.deepEqual(calls,['a:1:2:11','a:1:2:12']);
 player.currentSrc='blob:two';assert.equal(host.panel.alignmentTarget(),null);
});
test('eight accessible tabs, draft cancellation, persistence and narrow viewport',async()=>{
 const {launch}=require('../e2e/chromium.cjs'),path=require('node:path');
 const modules=new Map();function url(file){if(modules.has(file))return modules.get(file);const src=fs.readFileSync(file,'utf8').replace(/(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,(_,a,spec,z)=>a+url(path.resolve(path.dirname(file),spec))+z);const result='data:text/javascript;base64,'+Buffer.from(src).toString('base64');modules.set(file,result);return result;}
 const entry=url(path.resolve(__dirname,'../../src/features/scouting/workspace/pro-console.mjs'));let b;
 try{
  b=await launch();
  await b.evaluate(`(async()=>{document.body.innerHTML='<div id="v112-video-drawer"><div class="v800-video-actions"></div><input id="v113-video-code"></div>';const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});window.fixtureMatch={id:1};window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>fixtureMatch,getTeamId:()=> 'A'};const mod=await import(${JSON.stringify(entry)});mod.installProConsole(window);document.getElementById('vc217-video-codes').click();return true;})()`);
  const run=expression=>b.evaluate(`(()=>{const $=id=>document.getElementById(id),d=$('vc217-code-dialog'),tabs=d.querySelectorAll('[role=tab]');${expression}})()`);
  assert.equal(await run('return tabs.length'),8);
  assert.equal(await run("return d.querySelectorAll('select[id^=vc2175-type-]').length"),7);
  assert.equal(await run("tabs[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));return document.activeElement===tabs[1]"),true);
  const names=['predeterminado','general','avanzado','reglamento','seguridad','sincronizar','verificacion','tablas'];
  for(const width of [1000,360]){
   await b.command('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:1,mobile:false});
   for(const [i,name] of names.entries()){
    assert.equal(await run(`tabs[${i}].click();const p=$(tabs[${i}].getAttribute('aria-controls'));return !p.hidden&&tabs[${i}].getAttribute('aria-selected')==='true'&&d.querySelectorAll('[role=tabpanel]:not([hidden])').length===1&&d.scrollWidth<=d.clientWidth+1`),true,name);
    if(width===1000&&process.env.VC_OPTIONS_PREVIEW){
     const shot=await b.command('Page.captureScreenshot',{format:'png'});
     fs.writeFileSync(path.join(process.env.VC_OPTIONS_PREVIEW,'0'+(i+1)+'-'+name+'.png'),Buffer.from(shot.data,'base64'));
    }
   }
  }
  assert.equal(await run("tabs[3].click();$('vc21277-indoor-points').value='19';d.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return d.open"),false);
  assert.equal(await run("$('vc217-video-codes').click();return $('vc21277-indoor-points').value"),'25');
  assert.equal(await run("$('vc21277-indoor-points').value='19';$('vc2175-save').click();return d.open"),false);
  assert.equal(await run("$('vc217-video-codes').click();return $('vc21277-indoor-points').value"),'19');
 }finally{b?.close();}
});
