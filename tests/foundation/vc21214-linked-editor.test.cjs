'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path'),root=path.resolve(__dirname,'../..');
const moduleBox={exports:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'legacy-src/workspaces/scouting/196-vc19315-scouting-editor-pro.js.part'),'utf8'),{module:moduleBox});
const editor=moduleBox.exports;
const plain=x=>JSON.parse(JSON.stringify(x));
function pair(first='S',second='R',aGrade='+',bGrade='-'){
 const raw=first==='S'?'5SQ1.3-5':'5AH.3'+second+bGrade;
 return [{id:15,team:'ours',skill:first,evaluation:aGrade,code:`5${first}${aGrade}.1>5~Q`,dvInputCode:`*05${first}Q${aGrade}15`,dvHitType:'Q',dvCompoundInput:raw,createdAt:'now',scoutMs:30,videoExactTime:3.5,startZone:'1',endZone:'5',unknownMetadata:'keep'},
 {id:16,team:'opponent',skill:second,evaluation:bGrade,code:`R3${second}${bGrade}.1>5`,dvInputCode:`a03${second}Q${bGrade}15`,dvHitType:'Q',dvCompoundInput:raw,sourceActionId:15,createdAt:'now2',scoutMs:45,videoTime:4,contactZone:'5'}];
}
const win={VC_SCOUT_CORE:{parse:(code,match,old)=>{const m=code.match(/^(R?)(\d+)([SREABDF])([#+!\-/=])/);return m?{action:{team:m[1]?'opponent':'ours',skill:m[3],evaluation:m[4],code,dvHitType:'',startZone:'',endZone:'',scoutMs:999}}:{error:'invalid'};}}};
test('linked reception correction previews complementary serve without writes; confirms both native and DV grades and preserves evidence',()=>{
 const original=pair(),before=JSON.stringify(original),draft=editor.draftFrom(original);draft[1].code='R3R#.1>5';
 const preview=editor.linkedPreview(win,{},original,draft,1);assert.equal(preview.target,0);assert.deepEqual(plain(preview.options),[{grade:'-',code:'5S-.1>5~Q',display:'*05SQ-15'}]);assert.equal(draft[0].code,original[0].code);
 assert.ok(editor.stageLinked(win,{},original,draft,1,'-').ok);const saved=editor.validateDraft(win,{},original,draft);assert.ok(saved.actions,saved.error);
 const a=saved.actions[0],b=saved.actions[1];assert.equal(a.evaluation,'-');assert.equal(a.dvInputCode,'*05SQ-15');assert.equal(b.evaluation,'#');assert.equal(b.dvInputCode,'a03RQ#15');
 for(const field of ['dvHitType','dvCompoundInput','id','startZone','endZone','scoutMs','videoExactTime','unknownMetadata','createdAt'])assert.equal(a[field],original[0][field],field);
 assert.equal(b.sourceActionId,15);assert.equal(b.videoTime,4);assert.equal(b.contactZone,'5');assert.equal(JSON.stringify(original),before);
});
test('ambiguous inverse requires explicit observed reception grade; no inferred undefined grade',()=>{
 const original=pair(),draft=editor.draftFrom(original);const p=editor.linkedPreview(win,{},original,draft,0);assert.deepEqual(plain(p.options.map(x=>x.grade)),['!','-']);assert.ok(editor.stageLinked(win,{},original,draft,0,'#').error);assert.equal(draft[1].code,original[1].code);assert.ok(editor.stageLinked(win,{},original,draft,0,'!').ok);
 const def=pair('A','D','+','-'),d=editor.draftFrom(def);d[1].code='R3D+.1>5';assert.ok(editor.linkedPreview(win,{},def,d,1).error);
 const block=pair('A','B','+','-'),bd=editor.draftFrom(block);bd[1].code='R3B#.1>5';assert.equal(editor.linkedPreview(win,{},block,bd,1).options[0].grade,'/');
});
test('links reject historical unmarked, same team, stale identity, deleted/reordered, changed technical fields and mismatched source ids',()=>{
 for(const change of [o=>delete o[0].dvCompoundInput,o=>o[1].team='ours',o=>o[1].sourceActionId=88,o=>o[1].id=o[0].id]){const original=pair();change(original);assert.ok(editor.linkedPreview(win,{},original,editor.draftFrom(original),0).error);}
 const o=pair();for(const edit of [d=>d.reverse(),d=>d.pop(),d=>d[1].originId=999,d=>d[1].code='R4R-.1>5',d=>d[0].advanced={serveType:'JF'},d=>d[1].code='R3R-.1>6']){const d=editor.draftFrom(o);edit(d);assert.ok(editor.linkedPreview(win,{},o,d,0).error);}
});
test('list editing uses existing editor and rejects stale contact, wrong match, pending rally and ambiguous set',()=>{
 let m={id:1,currentSet:1,sets:[{number:1,rallies:[{id:2,actions:pair()}]}],liveRally:{actions:[{code:'5S#'}]}};let opens=0;
 const window={document:{readyState:'loading',addEventListener(){}},VC_SCOUT_VIDEO_BRIDGE:{getActive:()=>m},VC_SCOUTING_EDITOR_19315:{openNative:(w,match,si,ri,ai)=>{opens++;assert.equal(match,m);assert.deepEqual([si,ri,ai],[0,0,1]);return {ok:true};}}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'216-vc20241-data-volley-layout-refinement.js'),'utf8'),{window});const api=window.VC_DV_LAYOUT_20241;
 const rows=api.projectStudioCodes(m),ref=api.studioCodeRef(m,rows[1]);assert.ok(ref);assert.ok(api.openStudioCode(ref).ok);assert.equal(opens,1);assert.equal(api.studioCodeRef(m,rows[2]),null);
 m.sets[0].rallies[0].actions[1].contactZone='6';assert.ok(api.openStudioCode(ref).error);m={...m,id:99};assert.ok(api.openStudioCode(ref).error);assert.equal(opens,1);m.sets.push(m.sets[0]);assert.equal(api.studioCodeRef(m,rows[1]),null);
});
