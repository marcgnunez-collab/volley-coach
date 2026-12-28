'use strict';
// V21.54.0: Configuración only keeps what a coach uses, Scouting has a single
// button bar and the match list lives only in My Season.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=require('../../scripts/html-source.mjs').readIndexHtml(root);
test('Configuración keeps copies, cloud and match review, without the technical panels',()=>{
 for(const kept of ['scoutV892OpenRecoveryCenter()','abrirCloud()','vc1532ShowCloudDiagnostic()','vc16158OpenAudit()',"v11Navigate('players')"])assert.ok(html.includes(kept),kept);
 for(const id of ['vc2050-release-health','vc2052-foundation','vc20563-club-pilot','vc60-diagnostics'])assert.ok(!html.includes('<section id="'+id+'"'),id);
 const entry=read('src/vc2055-entry.ts');
 for(const name of ['mountShadowPanel','mountCommittedPanel','mountObservablePanel','mountRuntimeHealthPanel','mountRallyShadowPanel'])assert.ok(!entry.includes(name),name);
});
test('Scouting has one button bar: the second one is not built any more',()=>{
 const source=read('legacy-src/workspaces/club/203-vc193191-unified-workspace.js.part');
 assert.ok(!source.includes('vc193191-match'));assert.ok(!source.includes('MATCH_ROUTES'));
});
test('the match list lives only in My Season; the old address is just a redirect',()=>{
 assert.equal((html.match(/id="scout-dashboard"/g)||[]).length,1);
 const view=read('src/features/scouting/views/dashboard.html');
 assert.match(view,/Abriendo My Season…/);assert.doesNotMatch(view,/<button|onclick/);
 assert.ok(!fs.existsSync(path.join(root,'legacy-src/workspaces/match/165-vc1851-match-center-pro.js.part')));
});
