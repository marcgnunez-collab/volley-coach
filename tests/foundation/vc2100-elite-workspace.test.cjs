'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const source=fs.readFileSync(path.join(root,'216-vc20241-data-volley-layout-refinement.js'),'utf8');
function fixture(stored){
 const classes=new Set(['active']),bodyClasses=new Set(),props=new Map(),storage=new Map(),listeners=new Map();
 if(stored)storage.set('vc20241.suggestedWorkspace',JSON.stringify(stored));
 const classList=set=>({contains:x=>set.has(x),toggle:(x,on)=>on?set.add(x):set.delete(x),remove:x=>set.delete(x)});
 const view={classList:classList(classes),style:{setProperty:(k,v)=>props.set(k,v)}};
 const button={setAttribute(k,v){this[k]=v}},select={};
 const panel={contains:()=>false,attrs:new Set(),setAttribute(k){this.attrs.add(k)},removeAttribute(k){this.attrs.delete(k)}};
 const nodes={'scout-match-mode':view,'v113-video-code-panel':panel};
 const document={readyState:'loading',body:{classList:classList(bodyClasses)},getElementById:id=>nodes[id]??null,querySelector:()=>null,
 querySelectorAll:s=>s==='[data-vc20241-elite]'?[button]:s==='[data-vc20241-width]'?[select]:[],addEventListener:(k,fn)=>listeners.set(k,fn)};
 const window={document,matchMedia:()=>({matches:true}),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
 vm.runInNewContext(source,{window});const api=window.VC_DV_LAYOUT_20241;api.boot();
 return {api,classes,bodyClasses,props,storage,listeners,button,select,panel,nodes};
}
test('Elite is opt-in and old preferences remain valid',()=>{
 const a=fixture({leftHidden:false,right:'compact',sourceOpen:true});
 assert.equal(a.api.diagnostics().settings.elite,false);assert.equal(a.api.diagnostics().settings.panelWidth,380);
 assert.equal(a.api.diagnostics().settings.right,'compact');assert.equal(a.api.diagnostics().settings.leftHidden,false);
 assert.equal(a.bodyClasses.has('vc210-elite'),false);assert.equal(a.select.disabled,true);
});
test('Elite button, width selection and maximum video keep one native panel',()=>{
 const a=fixture();
 const element={matches:()=>false,hasAttribute:k=>k==='data-vc20241-elite'};
 a.listeners.get('click')({target:{closest:()=>element},preventDefault(){},stopImmediatePropagation(){}});
 assert.equal(a.button['aria-pressed'],'true');assert.equal(a.bodyClasses.has('vc210-elite'),true);
 a.listeners.get('change')({target:{matches:()=>true,value:'460'}});
 assert.equal(a.props.get('--vc-elite-panel-width'),'460px');assert.equal(a.select.value,'460');
 assert.equal(a.api.setPanelWidth(1),380);assert.equal(a.api.setPanelWidth('460'),380);
 a.api.setPanelWidth(460);a.api.setRight('hidden');assert.equal(a.select.disabled,true);assert.ok(a.panel.attrs.has('inert'));
 a.api.setRight('full');assert.equal(a.select.disabled,false);assert.ok(!a.panel.attrs.has('inert'));
 const b=fixture(JSON.parse(a.storage.get('vc20241.suggestedWorkspace')));assert.equal(b.api.diagnostics().settings.elite,true);assert.equal(b.props.get('--vc-elite-panel-width'),'460px');
 a.classes.delete('active');a.api.sync();assert.equal(a.bodyClasses.has('vc210-elite'),false);
 a.classes.add('active');a.api.sync();assert.equal(a.bodyClasses.has('vc210-elite'),true);
 a.api.setElite(false);assert.equal(a.button['aria-pressed'],'false');assert.equal(a.bodyClasses.has('vc210-elite'),false);
});
test('Elite styling is scoped, keeps the native player and has a narrow layout',()=>{
 const css=fs.readFileSync(path.join(root,'src/styles/shell/vc20241-data-volley-layout-refinement.css'),'utf8').split('/* VC210_ELITE_PREVIEW_BEGIN — opt-in, scoped to native video workspace. */')[1].split('/* Studio is the default')[0];
 const postcss=require('postcss');const tree=postcss.parse(css);
 tree.walkRules(rule=>{assert.ok(rule.selector.includes('#scout-match-mode'));assert.ok(rule.selector.includes('vc210-elite')||rule.selector==='#scout-match-mode .vc210-width-label');});
 assert.match(css,/min-width:1051px/);assert.match(css,/max-width:1050px/);assert.match(css,/var\(--vc-elite-panel-width,380px\)/);
 assert.match(css,/aspect-ratio:16\/9/);assert.match(css,/not\(\.vc1644-theater\)/);
 const html=require('../../scripts/html-source.mjs').readIndexHtml(root);
 for(const id of ['v800-live-video','v802-local-video','v113-video-code','v113-video-code-panel'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))??[]).length,1,id);
});

test('both release workflows run the same complete compatibility suite',()=>{
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 assert.equal(pkg.scripts['test:compatibility'],'node --test test-audit/v2012-multi-device-validation.test.cjs test-audit/v2001-sync-engine-reliability.test.cjs test-audit/v2011-durable-sync-journal.test.cjs test-audit/v19320-compatibility-final-audit.test.cjs');
 for(const name of ['volley-coach-recovery.yml','publicar-vite-fuente.yml']){
  const workflow=fs.readFileSync(path.join(root,'.github/workflows',name),'utf8');
  assert.match(workflow,/run: npm run test:compatibility/);
  assert.match(workflow,/run: npm run test:e2e/);
  assert.match(workflow,/npm run test:browser-recovery/);
 }
});


test('Elite presets restore native panel, keep user width overrides and ignore inactive views',()=>{
 const a=fixture();let focused=0;a.nodes['v113-video-code']={focus(){focused++}};
 assert.equal(a.api.setPreset('hidden'),true);assert.equal(a.api.diagnostics().settings.right,'hidden');assert.ok(a.panel.attrs.has('inert'));
 assert.equal(a.api.focusCode(),true);assert.equal(focused,1);assert.ok(!a.panel.attrs.has('inert'));
 assert.equal(a.api.setPreset('compact'),true);assert.equal(a.api.diagnostics().settings.panelWidth,320);
 assert.equal(a.api.setPreset('full'),true);assert.equal(a.api.diagnostics().settings.panelWidth,460);
 a.api.setPanelWidth(380);assert.equal(a.api.diagnostics().settings.panelWidth,380);
 assert.equal(a.api.setPreset('invalid'),false);a.classes.delete('active');assert.equal(a.api.setPreset('hidden'),false);
 assert.equal(a.api.diagnostics().settings.right,'full');
});
test('Elite rally projection is chronological, bounded, and does not fabricate results or mutate match',()=>{
 const a=fixture(),m={id:1,sets:[{number:1,rallies:[{winner:'ours'},{winner:'opponent'},{winner:'other'}]},{number:2,rallies:[]},{rallies:Array.from({length:102},()=>({winner:'ours'}))}],liveRally:{actions:[{code:'A#'}]}};
 const before=JSON.stringify(m),data=JSON.parse(JSON.stringify(a.api.projectTimeline(m)));
 assert.deepEqual(data[0],{number:1,total:3,marks:[{index:1,winner:'ours'},{index:2,winner:'opponent'},{index:3,winner:'unknown'}]});
 assert.equal(data[1].total,0);assert.equal(data[2].number,null);assert.equal(data[2].marks.length,100);assert.equal(data[2].marks[0].index,3);
 assert.equal(JSON.stringify(m),before);assert.equal(a.api.projectTimeline(null).length,0);
});

test('Studio floating panel clamps to viewport including oversized panels',()=>{
 const {api}=fixture();const p=api.clampPanel(900,-20,330,300,1000,700);assert.equal(p.x,670);assert.equal(p.y,0);
 const small=api.clampPanel(40,40,400,500,320,240);assert.equal(small.x,0);assert.equal(small.y,0);
});

test('Studio code list contains the complete current set, in chronological order, and pending contacts',()=>{
 const {api}=fixture();const actions=Array.from({length:105},(_,i)=>({code:`${i}A#`,team:'ours',playerNumberSnapshot:i,startZone:'4B',endZone:'5D'}));
 const match={id:1,currentSet:2,sets:[{number:1,rallies:[{winner:'opponent',actions:[{code:'R7S+',team:'opponent'}]}]},{number:2,rallies:[{winner:'ours',actions}]}],liveRally:{actions:[{raw:'7R+',team:'ours'}]}};
 const before=JSON.stringify(match),rows=api.projectStudioCodes(match);assert.equal(rows.length,106);assert.equal(rows[0].code,'0A#');assert.equal(rows[104].ordinal,105);assert.equal(rows[105].rally,null);assert.equal(rows[105].winner,'pending');assert.equal(rows[105].code,'7R+');assert.equal(JSON.stringify(match),before);
 const all=api.projectStudioCodes(match,'all','opponent');assert.equal(all.length,1);assert.equal(all[0].set,1);assert.equal(all[0].winner,'opponent');assert.equal(api.projectStudioCodes(match,'current','all','5d').length,105);
});
test('Studio code list does not invent team, code, result or zone for incomplete records',()=>{
 const {api}=fixture();const match={currentSet:1,sets:[{number:1,rallies:[{actions:[null,{skill:'A',team:'other',number:7}]}]}]};const rows=api.projectStudioCodes(match);
 assert.equal(rows.length,1);assert.equal(rows[0].ordinal,2);assert.equal(rows[0].team,'unknown');assert.equal(rows[0].winner,'unknown');assert.equal(rows[0].code,'');assert.equal(rows[0].start,'');assert.equal(api.projectStudioCodes(null).length,0);
});

test('Fullscreen panel preferences are independent and malformed coordinates are rejected',()=>{
 const {api}=fixture();const x=api.normalizeFloating({code:{x:120,y:-5,width:900,hidden:true,min:false},court:{x:'3',y:42,width:100,min:true}});
 assert.equal(x.code.x,120);assert.equal(x.code.y,0);assert.equal(x.code.width,560);assert.equal(x.code.hidden,true);
 assert.equal(x.court.x,null);assert.equal(x.court.y,42);assert.equal(x.court.width,240);assert.equal(x.court.min,true);assert.equal(x.court.hidden,false);
 assert.equal(api.normalizeFloating(null).code.width,350);assert.equal(api.normalizeFloating(null).court.width,310);
});

test('V21.2.5: five independent panels retain only bounded presentation preferences',()=>{
 const {api}=fixture();const x=api.normalizeFloating({score:{x:24,y:70,width:270,locked:true,opacity:.75},players:{x:20,y:90,width:260,opacity:9},history:{hidden:false,min:true,opacity:-3}});
 assert.equal(x.score.x,24);assert.equal(x.score.locked,true);assert.equal(x.score.opacity,.75);
 assert.equal(x.players.opacity,1);assert.equal(x.history.opacity,.65);assert.equal(x.history.hidden,false);assert.equal(x.history.min,true);
 assert.equal(x.code.width,350);assert.equal(api.normalizeFloating(null).history.hidden,true);
 assert.equal(Object.keys(x).length,5);
});
