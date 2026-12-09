'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const engine=()=>import('../../src/features/scouting/engine/pro-draft.mjs');
const video=()=>import('../../src/features/video/runtime/youtube-link.mjs');
test('short DV drafting supplies explicit configured defaults, preserves away and complete code',async()=>{
 const {defaults,normalizeDraft}=await engine(),c=defaults();
 assert.deepEqual(normalizeDraft('7#',c),{code:'*07AH#',added:['fundamento','tipo'],passThrough:false});
 c.skill='R';c.bySkill.R={type:'Q',grade:'-'};
 assert.equal(normalizeDraft('a7',c).code,'a07RQ-');
 assert.equal(normalizeDraft('12S#',c).code,'*12SH#');
 assert.equal(normalizeDraft('a12SQ=',c).code,'a12SQ=');
 for(const input of ['5SQ1.3-5','a3Q.4#','12X5#5D','K1#3A','R7R+.6A','12AH#41B','12A#.4B>5D::K1~T'])assert.equal(normalizeDraft(input,c).code,input);
 assert.ok(normalizeDraft('00A#',c).error);assert.ok(normalizeDraft('1ST+',c).error);assert.ok(normalizeDraft('x'.repeat(161),c).error);
});
test('preview delegates to native parser, preserves both compound contacts and never writes',async()=>{
 const {defaults,previewDraft}=await engine(),c=defaults(),match={status:'live',liveRally:{actions:[]}},before=JSON.stringify(match);
 let parsed=0;const action={code:'*07AH#',team:'ours',playerNumberSnapshot:7,skill:'A',evaluation:'#',validationWarnings:[]};
 const ports={match,parse:(code,m)=>{assert.equal(m,match);parsed++;return {action:{...action,code}}},compound:()=>null};
 assert.equal(previewDraft('7#',c,ports).actions[0].code,'*07AH#');assert.equal(parsed,1);
 const other={...action,team:'opponent',skill:'D',evaluation:'-'};
 const pair=previewDraft('7AH.12D#',c,{...ports,compound:()=>({codes:['*07AH-','a12DH#'],actions:[action,other]})});assert.equal(pair.actions.length,2);assert.equal(parsed,1);
 assert.ok(previewDraft('7#',c,{...ports,set:{finished:true}}).error);
 assert.ok(previewDraft('7#',c,{...ports,parse:()=>({error:'Dorsal inexistente'})}).error);
 assert.deepEqual(previewDraft('7#',c,{...ports,validate:()=>['Aviso de rotación']}).actions[0].warnings,['Aviso de rotación']);
 assert.equal(JSON.stringify(match),before);
});
test('YouTube watch, short, live and embed links resolve only trusted video IDs',async()=>{
 const {youtubeVideoId}=await video(),id='dQw4w9WgXcQ';
 for(const url of [id,`https://www.youtube.com/watch?v=${id}&t=20`, `https://youtu.be/${id}`,`https://m.youtube.com/live/${id}`,`https://www.youtube-nocookie.com/embed/${id}`,`https://www.youtube.com/shorts/${id}`])assert.equal(youtubeVideoId(url),id);
 for(const url of ['https://evilyoutube.com/watch?v='+id,'https://youtube.com.evil.example/watch?v='+id,'https://youtube.com@evil.example/watch?v='+id,'https://www.youtube.com/playlist?list=ABC','javascript:alert(1)','https://youtube.com/watch?v=x'])assert.equal(youtubeVideoId(url),null);
});

test('native YouTube loader ignores stale API and player callbacks after match switch',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const source=fs.readFileSync(require('node:path').resolve(__dirname,'../../040-v800-match-mode-module.js'),'utf8');
 const start=source.indexOf('window.v802LoadYouTube=async function(){'),end=source.indexOf('window.v802Jump=',start);
 assert.ok(start>=0&&end>start);let active={id:1},team='club1',saved=0,players=[],alerts=[];let resolve;
 const api=new Promise(r=>resolve=r),media={youtubeRequest:0};
 const context={window:{},media,match:()=>active,br:()=>({getTeamId:()=>team}),$:()=>({value:'dQw4w9WgXcQ'}),parseYoutubeId:x=>x,
  setSourceUi(){},destroyYoutube(){media.youtubeRequest++},ensureYoutubeApi:()=>api,resetYoutubeContainer(){},
  YT:{Player:function(_,opts){players.push(opts);}},saveMediaPreference(){saved++},refreshMediaStatus(){},clearInterval(){},setInterval(){return 1},alert:x=>alerts.push(x)};
 vm.runInNewContext(source.slice(start,end),context);
 const first=context.window.v802LoadYouTube();active={id:2};resolve();await first;assert.equal(players.length,0);assert.equal(saved,0);
 await context.window.v802LoadYouTube();assert.equal(players.length,1);team='club2';players[0].events.onReady();players[0].events.onError({data:100});assert.equal(saved,0);assert.equal(alerts.length,0);
 await context.window.v802LoadYouTube();players[1].events.onReady();assert.equal(saved,1);
});
