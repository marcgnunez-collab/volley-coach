'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const file='legacy-src/workspaces/diagnostics/231-vc2051-scouting-expert.js.part';
const api=(()=>{const module={exports:{}};vm.runInNewContext(read(file),{module});return module.exports;})();
const native=(()=>{const window={};const source=read('legacy-src/scouting/06-staff-planning-and-historical-editor.js.part').split('\n').find(line=>line.startsWith('window.scoutV680ValidateAction=function'));assert.ok(source);vm.runInNewContext(source,{window});return window.scoutV680ValidateAction;})();
const action=(skill='A',team='ours',number='7',extra={})=>({skill,team,playerNumberSnapshot:number,playerId:7,evaluation:'#',...extra});
const match=(actions=[],extra={})=>({id:42,status:'live',servingTeam:'ours',lineup:{ours:{p1:7}},liveRally:{actions},...extra});
const preview=(a,m=match(),raw='7A#',validator=native)=>api.previewWithContext(raw,m,()=>({action:a}),validator);
test('native parser and native advisory validator each run only once, preserve all input and action data',()=>{
 const m=match(),a=action('A','ours','7',{startZone:'4B',endZone:'1A',tempo:'T'}),before=JSON.stringify({m,a});let parses=0,checks=0;
 const result=api.previewWithContext('7A#',m,()=>{parses++;return {action:a};},(...args)=>{checks++;return native(...args);});
 assert.equal(parses,1);assert.equal(checks,1);assert.equal(result.state,'ok');assert.equal(result.result.state,'ok');assert.match(result.details,/origen 4B.*destino 1A.*tempo T/);assert.equal(JSON.stringify({m,a}),before);
});
test('invalid, partial, missing and completed match never run advisory validator or claim validity',()=>{
 let checks=0,parses=0;const parser=()=>{parses++;return {error:'Código desconocido'};},validator=()=>{checks++;return [];};
 for(const [code,m,state] of [['',match(),'idle'],['7',match(),'draft'],['7A#',null,'warning'],['7A#',match([],{status:'finished'}),'warning'],['7A#',match(),'error']])assert.equal(api.previewWithContext(code,m,parser,validator).state,state);
 assert.equal(checks,0);assert.equal(parses,1);
});
test('native serve, reception, lineup and trajectory warnings are visible before registering',()=>{
 assert.match(preview(action('S','opponent','7'),match(),'R7S#').warnings.join(' '),/no está al saque/);
 assert.match(preview(action('R'),match(),'7R#').warnings.join(' '),/equipo que está sacando/);
 const a=action('A','ours','7',{playerId:8,startZone:'4B',endZone:'4B'}),p=preview(a);
 assert.equal(p.state,'caution');assert.equal(p.result.state,'ok','native acceptance is unchanged');assert.match(p.warnings.join(' '),/seis visibles.*misma zona/);
});
test('same dorsal comparisons use the team and normalize leading zeros; block and opposing teams are exempt',()=>{
 assert.match(preview(action('E'),match([action('R','ours','07')]),'7E#').warnings.join(' '),/doble contacto/);
 assert.doesNotMatch(preview(action('E'),match([action('B')]),'7E#').warnings.join(' '),/doble contacto/);
 assert.doesNotMatch(preview(action('B'),match([action('A')]),'7B#').warnings.join(' '),/doble contacto/);
 assert.doesNotMatch(preview(action('A'),match([action('R','opponent')])).warnings.join(' '),/doble contacto/);
 assert.doesNotMatch(preview(action('A','ours',''),match([action('R','ours','')])).warnings.join(' '),/doble contacto/);
});
test('rally already open and same-side serve/reception are advisory; absent context does not create contacts',()=>{
 assert.match(preview(action('S'),match([action('A')]),'7S#').warnings.join(' '),/rally abierto/);
 assert.match(preview(action('R'),match([action('S','ours','9')]),'7R#').warnings.join(' '),/Saque y recepción del mismo equipo/);
 assert.doesNotMatch(preview(action('S'),match(),'7S#').warnings.join(' '),/rally abierto/);
});
test('missing or failing optional native validator degrades to caution, missing rating is not silently accepted as complete',()=>{
 for(const validator of [null,()=>{throw Error('offline');}]){const r=preview(action(),match(),'7A#',validator);assert.equal(r.state,'caution');assert.match(r.warnings.join(' '),/no disponible/);}
 assert.equal(preview(action(),match(),'7A').state,'caution');
});
test('console keeps advisory checker within native layout and preserves original register and draft engine',()=>{
 const ui=read('216-vc20241-data-volley-layout-refinement.js'),css=read('src/styles/shell/vc20241-data-volley-layout-refinement.css'),expert=read(file);
 assert.match(ui,/data-vc226-command="sequence"/);assert.match(ui,/check.open=!check.open/);assert.match(css,/\.vc2021-sequence\[open\]\{display:block!important/);
 assert.match(expert,/status.dataset.state='pending'/);assert.match(expert,/const \{result,warnings,details,state\}=previewWithContext/);
 assert.doesNotMatch(expert,/scoutPushAction\(|scoutSave\(|awardPoint\(|\.click\(\).*registr/);
});

test('compound preflight uses one read-only expansion and retains the original single-code advisory path',()=>{
 const m=match();const before=JSON.stringify(m);let compounds=0,parses=0;
 const compound=(raw,current)=>{compounds++;assert.equal(current,m);return raw==='5SQ.3-'?{codes:['*05SQ+','a03RQ-']}:raw==='5SQ.0#'?{error:'Dorsal inválido'}:null;};
 const parse=()=>{parses++;return {action:action()};};
 const pair=api.previewWithContext('5SQ.3-',m,parse,native,compound);assert.equal(pair.state,'ok');assert.match(pair.result.message,/05SQ.*03RQ/);assert.equal(parses,0);
 assert.equal(api.previewWithContext('5SQ.0#',m,parse,native,compound).state,'error');assert.equal(parses,0);
 assert.equal(api.previewWithContext('7A#.4',m,parse,native,compound).state,'ok');assert.equal(parses,1);assert.equal(compounds,3);
 assert.equal(api.previewWithContext('5SQ.3-',m,parse,native,()=>{throw Error('offline')}).state,'warning');assert.equal(parses,1);assert.equal(JSON.stringify(m),before);
});
