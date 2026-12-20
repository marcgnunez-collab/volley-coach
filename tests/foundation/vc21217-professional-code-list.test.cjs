'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file=require.resolve('../../216-vc20241-data-volley-layout-refinement.js');
const fixture=()=>({id:42,currentSet:2,sets:[{number:1,rallies:[{id:10,winner:'ours',actions:[{id:11,team:'ours',skill:'S',evaluation:'#',code:'7S#'}]}]},{number:2,rallies:[{id:20,winner:'opponent',actions:[{id:21,team:'opponent',skill:'A',evaluation:'#',dvInputCode:'a12AH#41',code:'R12A#'},{id:22,team:'ours',skill:'D',evaluation:'=',code:'7D='}]}]}],liveRally:{actions:[{id:23,team:'ours',skill:'R',evaluation:'+',code:'7R+'}]}});
const pure=require(file);
test('specific set filters exclude open rally of another set; skill, grade, team and search compose without changing order or data',()=>{const m=fixture(),before=JSON.stringify(m);assert.deepEqual(pure.projectStudioCodes(m,'1').map(r=>r.code),['7S#']);assert.deepEqual(pure.projectStudioCodes(m,'2').map(r=>r.code),['a12AH#41','7D=','7R+']);assert.deepEqual(pure.projectStudioCodes(m,'all','opponent','12','A','#').map(r=>r.code),['a12AH#41']);assert.equal(pure.projectStudioCodes(m,'all','ours','','D','#').length,0);assert.equal(JSON.stringify(m),before);});
test('keyboard navigation bounds selection and uses page step; empty list is safe',()=>{for(const [i,n,k,p,x] of [[-1,8,'ArrowDown',3,7],[0,8,'ArrowUp',3,0],[6,8,'PageUp',3,3],[6,8,'PageDown',3,7],[3,8,'Home',3,0],[3,8,'End',3,7],[0,0,'End',3,-1]])assert.equal(pure.nextCodeIndex(i,n,k,p),x);});
test('video requires same active record and same loaded match plus a usable native range; never seeks stale contact',()=>{const m=fixture(),calls=[];m.video={sourceKey:'file:test.mp4:100:2',syncOffset:0};let diag={match:42,fileMatchId:42,duration:90,videoLoaded:true,mediaType:'local'},range={center:12};const window={document:{readyState:'loading',addEventListener(){},getElementById(id){return id==='v780-player-video'?{currentSrc:'blob:test'}:null}},VC_PRO_SCOUTING_WORKSPACE_2023:require('../../215-vc2023-professional-scouting-workspace.js'),VC_SCOUT_VIDEO_BRIDGE:{getActive:()=>m},v780Diagnostics:()=>diag,v117OpenVideoReview:()=>calls.push('review'),VC_VIDEO_REVIEW_API:{loaded:()=>true,rangeForKey:k=>{assert.equal(k,'a:2:20:21');return range;},openAt:(t,k,opts)=>{calls.push([t,k,opts.pre,opts.post]);return true;}}};vm.runInNewContext(fs.readFileSync(file,'utf8'),{window});const api=window.VC_DV_LAYOUT_20241,rows=api.projectStudioCodes(m),ref=api.studioCodeRef(m,rows[0]);assert.ok(api.studioVideo(ref).ok);assert.deepEqual(calls,['review',[12,'a:2:20:21',8,5]]);diag.fileMatchId=9;assert.equal(api.studioVideo(ref).ok,false);diag.fileMatchId=42;range=null;assert.equal(api.studioVideo(ref).ok,false);range={center:99};assert.equal(api.studioVideo(ref).ok,false);m.sets[1].rallies[0].actions[0].skill='D';assert.equal(api.studioVideo(ref).ok,false);assert.equal(calls.length,2);assert.equal(api.studioCodeRef(m,rows[0]),null);assert.equal(api.studioCodeRef(m,rows[2]),null);});
test('professional table retains historical rotation and exact or unlinked video references without inventing timestamps',()=>{
 const m=fixture();m.rotationNo=6;m.opponentRotationNo=5;
 const r=m.sets[1].rallies[0];r.rotationBefore=2;r.opponentRotationBefore=4;
 Object.assign(r.actions[0],{opponentRotation:3,videoTime:null,dvVideoTime:0});Object.assign(r.actions[1],{videoTime:11,videoExactTime:12});
 const before=JSON.stringify(m),rows=pure.projectStudioCodes(m,'all');
 assert.deepEqual(rows.map(x=>[x.rotation,x.videoTime,x.dvVideoTime]),[[null,null,null],[3,null,0],[2,12,null],[null,null,null]]);assert.equal(JSON.stringify(m),before);
});

test('open rally reads its recorded starting rotation rather than current mutable lineup; historical editing is unavailable',()=>{
 const m=fixture();m.rotationNo=6;m.opponentRotationNo=5;
 m.liveRally.startSnapshot={rotationBefore:2,opponentRotationBefore:4};
 m.liveRally.actions.push({id:24,team:'opponent',skill:'A',evaluation:'#',code:'a10AH#'});
 const before=JSON.stringify(m),rows=pure.projectStudioCodes(m,'current').filter(r=>r.rally===null);
 assert.deepEqual(rows.map(r=>[r.team,r.rotation]),[['ours',2],['opponent',4]]);
 assert.ok(rows.every(r=>pure.studioCodeRef(m,r)===null));assert.equal(JSON.stringify(m),before);
});

// Catch an outdated browser expectation during unit CI, before launching Chromium.
test('published code list and E2E contract agree on all nine column labels and native columns control',()=>{
 const contract=require('../e2e/code-list-contract.cjs'),source=fs.readFileSync(file,'utf8');
 const definition=source.match(/columns\.className='vc2173-code-columns';for\(const \[name,title\] of (\[.*?\])\)\{/);
 assert.ok(definition,'Native column definitions must exist');
 const columns=Array.from(vm.runInNewContext(definition[1]),pair=>Array.from(pair));
 assert.deepEqual(columns.map(([name])=>name),contract.columns);
 assert.equal(columns.length,9);assert.ok(columns.every(([,title])=>title.trim()));
 assert.equal(source.split(`id="${contract.toggleId}"`).length-1,1,'One native columns button');
 assert.ok(source.includes(`id="${contract.toggleId}" aria-pressed="true"`),'Expanded columns are the default');
 assert.ok(source.includes(`byId('${contract.toggleId}').onclick=()=>byId('${contract.toggleId}').setAttribute('aria-pressed',String(!history.toggleAttribute('data-simple')))`),'The control toggles compact mode and its accessible state');
});
