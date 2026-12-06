'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {deferDialogs,installLazyDialogs,DEFERRED_DIALOGS}=require('../../scripts/defer-dialogs.mjs');
const root=path.resolve(__dirname,'../..');
const html=require('../../scripts/html-source.mjs').readIndexHtml(root);
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
test('only the eight audited dialog roots are deferred; original HTML is otherwise byte-identical',()=>{
 const output=deferDialogs(html);
 assert.equal([...output.matchAll(/<template id="vc-lazy-/g)].length,8);
 const restored=output.replace(/<script id="vc20180-lazy-dialogs">[\s\S]*?<\/script>\n/,'').replace(/<template id="vc-lazy-[\w-]+">([\s\S]*?)<\/template>/g,'$1');
 assert.equal(restored,html);
 for(const id of DEFERRED_DIALOGS)assert.ok(output.includes(`<template id="vc-lazy-${id}"><div id="${id}"`));
 assert.match(read('vite.config.mjs'),/deferDialogs\(preserveBuildOnlyScripts\(assembleIndexHtml\(ROOT,html\)\)\)/);
 const code=output.match(/<script id="vc20180-lazy-dialogs">([\s\S]*?)<\/script>/)[1];new vm.Script(code);
});
test('missing or duplicated dialogs cannot silently produce broken HTML',()=>{
 const id=DEFERRED_DIALOGS[0];
 assert.throws(()=>deferDialogs(html.replace(`id="${id}"`,`id="broken-${id}"`)),/Missing or duplicate/);
 assert.throws(()=>deferDialogs(html.replace('</head>',`\n<div id="${id}">\n</div>\n</head>`)),/Missing or duplicate/);
 assert.throws(()=>deferDialogs(html.replace('<div class="player-modal-card compact">','<div class="player-modal-card compact"><script>bad()</script>')),/Unsafe deferred dialog/);
});
test('first use moves original nodes, repeat use retains identity, absent and malformed slots are safe',()=>{
 const nodes=new Map(),doc={getElementById:id=>nodes.get(id)||null},win={document:doc};
 const api=installLazyDialogs(win);assert.equal(installLazyDialogs(win),api);
 for(const id of DEFERRED_DIALOGS){
  const node={id,value:'default'},content={children:[node],firstElementChild:node};
  const template={tagName:'TEMPLATE',content,replaceWith(fragment){assert.equal(fragment,content);nodes.delete('vc-lazy-'+id);nodes.set(id,node);}};
  nodes.set('vc-lazy-'+id,template);
  assert.equal(api.mount(id),node);node.value='edited';assert.equal(api.mount(id).value,'edited');
 }
 assert.deepEqual(api.diagnostics().mounted,[...DEFERRED_DIALOGS]);assert.equal(api.mount('absent'),null);
 nodes.set('vc-lazy-bad',{tagName:'TEMPLATE',content:{children:[{id:'wrong'}],firstElementChild:{id:'wrong'}}});assert.equal(api.mount('bad'),null);
});
test('all original openers explicitly mount before reading form controls, with eager source fallback',()=>{
 const p=read('003-players-pro-v2-script.js'),t=read('legacy-src/training/10-calendar-library-and-templates.js.part'),s=read('legacy-src/scouting/05-statistics-presentation-and-game-plans.js.part'),r=read('006-v511-performance-suite-script.js');
 for(const [name,id] of [['abrirNuevoJugador','player-form-modal'],['editarJugador','player-form-modal'],['abrirEvaluacionJugador','player-eval-modal'],['abrirObjetivoJugador','player-goal-modal'],['abrirPerfilJugador','player-profile-modal']])assert.match(p,new RegExp(`function ${name}\\([^)]*\\)\\{\\s*window\\.VC_LAZY_DIALOGS_20180\\?\\.mount\\('${id}'\\)`));
 assert.match(t,/function abrirModalPlantillas\([^)]*\)\{window\.VC_LAZY_DIALOGS_20180\?\.mount\('templates-modal'\)/);
 assert.match(r,/function abrirValoracionEjercicio\(id\)\{window\.VC_LAZY_DIALOGS_20180\?\.mount\('exercise-rating-modal'\)/);
 for(const n of ['640','650'])assert.ok(s.includes(`window.scoutV${n}OpenDrill=function(kind,encoded){window.VC_LAZY_DIALOGS_20180?.mount('scout-v${n}-drill-modal');`));
});
