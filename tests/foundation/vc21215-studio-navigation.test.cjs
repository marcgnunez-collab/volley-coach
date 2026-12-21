'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function fixture(){
 const active=new Set(['active']),live=new Set(),video=new Set();const modes=[],calls=[];
 const classList=s=>({contains:x=>s.has(x),toggle:(x,on)=>on?s.add(x):s.delete(x)});
 const nodes={'scout-match-mode':{classList:classList(active)},'v800-live':{classList:classList(live)},'v800-shell':{dataset:{vc52Mode:'video'},classList:classList(video)},'vc212-full':{click(){calls.push('fullscreen')}}};
 const document={readyState:'loading',getElementById:id=>nodes[id]||null,addEventListener(){},querySelectorAll:()=>[]};
 const window={document,vc52SetMode(mode){modes.push(mode);nodes['v800-shell'].dataset.vc52Mode=mode;return true},scoutOpenLineup(){calls.push('lineup')},v120OpenChanges(){calls.push('changes')},v841OpenCheatSheet(){calls.push('cheatsheet')}};
 vm.runInNewContext(read('215-vc2023-professional-scouting-workspace.js'),{window});
 return {api:window.VC_PRO_SCOUTING_WORKSPACE_2023,window,nodes,active,live,modes,calls};
}
test('Studio exposes five groups and retains original match, review, video and safety commands',()=>{
 const {api}=fixture();assert.deepEqual(Array.from(api.MENUS,m=>m.name),['Partido','Scouting','Revisión','Estadísticas','Paneles']);
 const ids=new Set(api.MENUS.flatMap(m=>m.items.map(x=>x[0])));
 for(const id of ['open','new','save','backup','recovery','lineup','changes','rotation','event','newset','finishset','result','focus','court','history','advanced','rallyedit','codes','cheatsheet','macros','source','delay','review','note','intelligence','analysis','home','balanced','bigvideo','bigcode','closeall','fullscreen','direct','visual','reviewmode','statsmode'])assert.ok(ids.has(id),id);
 assert.match(api.markup(),/SCOUTING STUDIO/);
});
test('Studio group commands reuse the original mode router and fullscreen control',()=>{
 const f=fixture();for(const id of ['direct','visual','reviewmode','statsmode','home','fullscreen'])assert.equal(f.api.runAction(id),true,id);
 assert.deepEqual(f.modes,['directo','visual','revisar','analizar','video']);assert.deepEqual(f.calls,['fullscreen']);
 for(const id of ['lineup','changes','cheatsheet'])assert.equal(f.api.runAction(id),true);
 assert.deepEqual(f.calls,['fullscreen','lineup','changes','cheatsheet']);
 f.live.add('hidden');assert.equal(f.api.runAction('reviewmode'),false);assert.equal(f.api.runAction('fullscreen'),false);
 f.active.delete('active');assert.equal(f.api.runAction('lineup'),false);assert.equal(f.api.runAction('unknown'),false);
});
test('both legacy navigation aliases enter the same video workspace; direct mode stays explicit',()=>{
 const active=new Set(['active']),video=new Set(),routes=[];const cl=s=>({contains:x=>s.has(x),toggle:(x,on)=>on?s.add(x):s.delete(x)});
 const nodes={'scout-match-mode':{classList:cl(active)},'v800-shell':{classList:cl(video),dataset:{}}};
 const document={readyState:'loading',getElementById:id=>nodes[id]||null,querySelectorAll:()=>[],addEventListener(){}};
 const window={v11Navigate(target){routes.push(target)},v112ToggleVideo(on){video[on?'add':'delete']('v112-video-open')}};
 vm.runInNewContext(read('114-vc16052-scouting-unificado.js'),{window,document});
 window.v11Navigate('scouting');assert.equal(nodes['v800-shell'].dataset.vc52Mode,'video');
 window.v11Navigate('match');assert.equal(nodes['v800-shell'].dataset.vc52Mode,'video');assert.deepEqual(routes,['match','match']);
 window.vc52SetMode('directo');assert.equal(nodes['v800-shell'].dataset.vc52Mode,'directo');assert.equal(video.has('v112-video-open'),false);
});

test('Paneles menu sends window and preset requests to the native manager, with fallback for older layouts',()=>{
 const f=fixture(),actions=[];f.window.CustomEvent=class{constructor(type,options){this.type=type;Object.assign(this,options);}};
 f.nodes['v112-video-drawer']={dispatchEvent(e){assert.equal(e.type,'vc:desktop-command');assert.equal(e.cancelable,true);actions.push(e.detail);return false;}};
 for(const id of ['desktop','showvideo','showscore','showbar','balanced','bigvideo','bigcode'])assert.equal(f.api.runAction(id),true,id);
 assert.deepEqual(actions,['desktop','showvideo','showscore','showbar','balanced','bigvideo','bigcode']);
 f.nodes['v112-video-drawer'].dispatchEvent=()=>true;
 f.window.VC_MATCH_WORKSPACE_193196={setLayout(value){actions.push(value);return true;}};
 assert.equal(f.api.runAction('balanced'),true);assert.equal(actions.at(-1),'balanced');assert.equal(f.api.runAction('showvideo'),false);
});
