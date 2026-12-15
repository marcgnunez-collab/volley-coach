'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const source=read('legacy-src/workspaces/app/143-vc1700-professional-workspace.js.part');
const model=require('../../legacy-src/workspaces/app/170-vc1900-unified-workflow.js.part');
const shell=require('../../legacy-src/workspaces/app/143-vc1700-professional-workspace.js.part');
const css=read('src/styles/shell/vc2071-professional-workspaces-unified.css');
const analysis=read('legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part');
const views=new Set([...model.GROUPS.flatMap(g=>[g.defaultView,...g.items.map(x=>x[0])])]);
test('eight work areas own each native destination exactly once',()=>{
 assert.deepEqual(model.GROUPS.map(g=>g.id),['home','team','training','matches','studio','analysis','video','settings']);
 const routes=model.GROUPS.flatMap(g=>g.items.length?g.items.map(x=>x[0]):[g.defaultView]);
 assert.equal(routes.length,new Set(routes).size);assert.ok(shell.useNavigationModel(model));
 assert.equal(views.size,19);for(const view of views)assert.equal(shell.resolveRoute(view).view,view);
 assert.equal(model.VIEW_GROUP['scout-match-mode'],'studio');assert.equal(model.VIEW_GROUP['vc155-bench'],'studio');
 assert.equal(model.VIEW_GROUP['scout-plan'],'matches');assert.equal(model.VIEW_GROUP['v11-reports'],'analysis');
 for(const legacy of ['scouting','scout-workspace-v900','coding','codificacion','scouting-pro','match'])assert.equal(shell.resolveRoute(legacy).view,'scout-match-mode');
 assert.equal(shell.resolveRoute('scouting').mode,'visual');assert.equal(shell.resolveRoute('studio').mode,null);
 assert.equal(shell.resolveRoute('video').view,'scout-video-hub');assert.equal(shell.resolveRoute('management').view,'v11-management');
});
test('sidebar renders only main routes, with native footer retained but not duplicated',()=>{
 const a=source.indexOf('function makeSidebar(doc)'),b=source.indexOf('function makeTopbar(doc)',a);
 const footer={classList:{add(){}}},wrapper={},aside={querySelector:()=>footer,replaceChildren(x){assert.equal(x,wrapper)},appendChild(x){assert.equal(x,footer)}};
 const result=vm.runInNewContext(source.slice(a,b)+'\nmakeSidebar(doc)',{doc:{getElementById:()=>aside,createElement:()=>wrapper},GROUPS:model.GROUPS,navIcon:()=>'<svg/>'});
 assert.equal(result,true);assert.equal((wrapper.innerHTML.match(/data-vc17-main=/g)||[]).length,8);
 assert.doesNotMatch(wrapper.innerHTML,/data-vc17-view|vc17-chevron|vc17-subnav/);assert.equal(footer.hidden,true);
 assert.match(source,/const nav=meta.items.length>1\?meta.items:\[\]/);assert.match(source,/\$\('vc17-context'\).hidden=!nav.length/);
});
test('presence is still a separate live signal, not a successful sync claim',()=>{
 const doc={getElementById:()=>null};
 assert.equal(shell.presenceCount({VC_SYNC_PRO:{connectedDevices:()=>[{deviceId:'a'},{deviceId:'b'},{deviceId:'a'}]}},doc),2);
 assert.equal(shell.presenceCount({VC_DEVICE_SYNC:{diagnostics:()=>({realtimeState:'CONNECTING'})}},doc),null);
 assert.equal(shell.cloudSummary('Nube pendiente · cambios locales').kind,'warn');
 assert.match(source,/id="vc17-peer-label" hidden/);assert.match(source,/root\.VC_SYNC_PRO\.open\(\)/);
 assert.match(source,/\['matches','studio'\]\.includes\(VIEW_GROUP\[prior\]\)/);
});
test('shared filters and tables are adopted by actual analysis renderers without changing data attributes',()=>{
 assert.match(analysis,/class="vc-ds-field"[^\n]*class="vc-ds-control" data-vc19310-filter/);
 assert.match(analysis,/class="vc-ds-control" data-vc2130-filter/);
 // Historical Video has two legitimate tables (matches and actions).
 // Verify the individual renderers, not only a global count which breaks on additions.
 for(const name of ['historicalActionView','historicalVideoView','reportTable','tableHtml']){
  const start=analysis.indexOf(' function '+name+'(');assert.ok(start>=0,name+' renderer');
  const end=analysis.indexOf('\n function ',start+1);const body=analysis.slice(start,end<0?undefined:end);
  assert.equal((body.match(/<table class="vc-ds-table">/g)||[]).length,1,name+' uses one shared table');
  assert.match(body,/class="vc19310-scroll vc-ds-table-scroll"/);
 }
 assert.equal((analysis.match(/<table class="vc-ds-table">/g)||[]).length,4);
 assert.match(analysis,/class="vc-ds-button" type="button" data-vc193194-action="open-video" disabled/);
 for(const cls of ['field','control','filterbar','table','table-scroll'])assert.ok(css.includes('body.v11-shell.vc-design-v1 .vc-ds-'+cls));
 assert.match(css,/\.vc-ds-table\s+thead th/);assert.match(css,/\.vc-ds-control:disabled/);
});
