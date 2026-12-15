'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {launch}=require('../e2e/chromium.cjs');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const source=read('legacy-src/workspaces/analytics/097-vc156-historical-pro-runtime.js.part');
const pdf=read('011-v5115-pdf-rosters-script.js'),presentation=pdf.slice(0,pdf.indexOf('/* VC20718_SCOUT_PRESENTATION_END */'));
const scouting=read('legacy-src/scouting/03-player-analysis-and-pdf.js.part');
const skillSource=read('legacy-src/scouting/10-action-migration-and-statistics.js.part');
const helpers=[...['scoutActionRows','scoutPlayerKey','scoutEmptySkillStat'].map(n=>scouting.match(new RegExp('^function '+n+'\\(.*$', 'm'))[0]),skillSource.slice(skillSource.indexOf('function scoutV6109Skill('),skillSource.indexOf('function scoutV6109PointMetrics('))].join('\n');
function installFixture(){
 const f=window.VC_SCOUT_PRESENTATION_20718.functions,scoutArr=x=>Array.isArray(x)?x:[],SCOUT_SKILLS={S:'S',R:'R',A:'A',B:'B',D:'D',E:'E',F:'F'};
 const scoutActionPlayerLabel=a=>a.team==='ours'?'#'+a.playerId+' · Propio':a.playerLabel;
 const scoutV630EmptyStat=(key,label,team)=>f.scoutV630EmptyStat(key,label,team,{SCOUT_SKILLS,scoutEmptySkillStat});
 const scoutV630Aggregate=(rows,team,key,label)=>f.scoutV630Aggregate(rows,team,key,label,{scoutEmptySkillStat,scoutV630EmptyStat});
 const scoutV61010Skill=(st,skill)=>f.scoutV61010Skill(st,skill,{scoutV6109Skill}),scoutV61010Pct=(a,b)=>f.scoutV61010Pct(a,b,{});
 const fixture={team:'club-A',matches:[],periodMatches:null};window.fixture=fixture;
 window.VC_SCOUT_VIDEO_BRIDGE={getTeamId:()=>fixture.team};
 window.VC_V151_SEASON={matches:()=>fixture.periodMatches??fixture.matches,players:()=>[{key:'ours:7',label:'Jugador 7'}]};
 window.VC_SCOUT_REPORT_BRIDGE={teamName:()=>fixture.team,actionRows:(m,live)=>scoutActionRows(m,live),fullStats:(m,team,live)=>f.scoutV61010FullStats(m,team,live,{scoutActionRows,scoutActionPlayerLabel,scoutEmptySkillStat,scoutPlayerKey,scoutV630Aggregate,scoutV630EmptyStat}),reception:st=>f.scoutV61010Reception(st,{scoutV61010Pct,scoutV61010Skill}),attack:st=>f.scoutV61010Attack(st,{scoutV61010Pct,scoutV61010Skill}),skill:scoutV61010Skill,pointMetrics:(m,team,key,rows)=>f.scoutV61010PointImpact(rows,team,key,{scoutArr,scoutPlayerKey,scoutV61010TerminalLoss:a=>f.scoutV61010TerminalLoss(a,{})}),rallies:(m,team,filters)=>f.scoutV61010Rallies(m,team,filters,{scoutArr})};
}
function match(id,date,opponent,grades,oppGrades=['#'],status='finished'){
 const action=(team,skill,evaluation)=>({team,skill,evaluation,playerId:team==='ours'?7:null,playerLabel:team==='opponent'?'#7 · Rival':''});
 const rallies=grades.map((grade,i)=>({winner:grade==='#'?'ours':'opponent',servingBefore:'opponent',rotationBefore:2,opponentRotationBefore:5,scoreBefore:{us:0,opponent:0},scoreAfter:{us:1,opponent:0},actions:[action('opponent','S','+'),action('ours','R',i?'!':'#'),action('ours','A',grade)]}));
 rallies.push(...oppGrades.map(grade=>({winner:grade==='#'?'opponent':'ours',servingBefore:'ours',rotationBefore:3,opponentRotationBefore:6,scoreBefore:{us:0,opponent:0},scoreAfter:{us:0,opponent:1},actions:[action('ours','S','+'),action('opponent','R','+'),action('opponent','A',grade)]})));
 return {id,date,opponent,status,sets:[{number:1,finished:true,scoreUs:25,scoreOpponent:20,rallies}],liveRally:{actions:[action('ours','A','#')]}};
}
const fixtureMatches=[match(1,'2026-01-01','A',['#']),match(2,'2026-02-01','B',['#','/','=','-','-','-','-','-','-']),match(3,'2026-03-01','<img src=x onerror=alert(1)>',['#','#'],['=']),match(4,'2026-04-01','A',['#'],['#'],'live')];
const envSource=`const EQUIPOS={'club-A':{nombre:'Club A'}},equipoActivo='club-A',scoutArr=x=>Array.isArray(x)?x:[];\n${presentation}\n${helpers}\n(${installFixture.toString()})();\nwindow.fixture.matches=${JSON.stringify(fixtureMatches)};`;
function setup(){const window={},document={readyState:'loading',getElementById(){return null},addEventListener(){}};vm.runInNewContext(envSource+'\n'+source,{window,document});return {api:window.VC_V156_HISTORY,fixture:window.fixture};}
const plain=x=>JSON.parse(JSON.stringify(x));
test('multi-match selection is unique, chronological, reversible, custom and non-mutating',()=>{const {api,fixture}=setup(),m=fixture.matches,before=JSON.stringify(m);const ids=x=>plain(x.map(v=>v.id));assert.deepEqual(ids(api.resolveSelection(m)),[4,3,2,1]);assert.deepEqual(ids(api.resolveSelection(m,['3','1','3','missing'],'asc')),[1,3]);assert.deepEqual(ids(api.resolveSelection(m,['3','1','3','missing'],'custom')),[3,1]);assert.deepEqual(ids(api.resolveSelection(m,[])),[]);assert.deepEqual(ids(api.resolveSelection([...m,{...m[0]}],null,'asc')),[2,3,4]);assert.deepEqual(plain(api.moveSelection(['3','1','2'],'1',-1)),['1','3','2']);assert.deepEqual(plain(api.moveSelection(['3','1','2'],'3',-1)),['3','1','2']);assert.equal(JSON.stringify(m),before);});
test('accumulated percentages are ratios of sums and exclude live contacts',()=>{const {api,fixture}=setup(),m=fixture.matches,before=JSON.stringify(m),a=api.stats(m[0]),b=api.stats(m[1]),total=api.aggregate([a,b]);assert.equal(a.attPtsPct,100);assert.equal(b.att,9);assert.equal(total.att,10);assert.equal(total.attPts,2);assert.equal(total.attPtsPct,20);assert.equal(total.attErr,1);assert.equal(total.attBlk,1);assert.equal(total.attEff,0);assert.equal(total.recPct,20);assert.equal(api.aggregate([]).attEff,null);assert.equal(JSON.stringify(m),before);});
test('opponents are total-only and evaluated in their own phase, never pooled by jersey number',()=>{const {api,fixture}=setup(),m=fixture.matches,op=api.stats(m[0],'ours:7','opponent');assert.equal(op.att,1);assert.equal(op.attPts,1);assert.equal(op.k1w,1);assert.equal(op.k2w,0);assert.equal(op.k1,1);assert.equal(op.k2,1);assert.deepEqual(plain(op),plain(api.stats(m[0],'','opponent')));const t=api.aggregate([api.stats(m[0],'','opponent'),api.stats(m[2],'','opponent')]);assert.equal(t.att,2);assert.equal(t.attPts,1);assert.equal(t.attErr,1);assert.equal(t.attEff,0);assert.throws(()=>api.stats(m[0],'','invalid'),/inválido/);});
test('unknown serving and winner are not converted into side-out or break-point samples',()=>{const {api,fixture}=setup(),m=structuredClone(fixture.matches[0]);m.sets[0].rallies[0].servingBefore=null;m.sets[0].rallies[1].winner=null;const r=api.stats(m);assert.equal(r.k1,0);assert.equal(r.k2,0);assert.equal(r.sideout,null);assert.equal(r.breakPct,null);});
test('historical projection restores exact previously approved workspace and rejects unrelated alterations',()=>{const reverse=require('../../test-audit/fixtures/dv229-historical.cjs');const sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');assert.equal(sha(reverse.workspace('097-vc156-historical-pro-runtime.js',source)),'036038f250eceda82a27ac1e4b7fa06fa1aaf92d13ea50440938fd6ea60c6e1f');assert.throws(()=>reverse.workspace('097-vc156-historical-pro-runtime.js',source.replace("VERSION='21.18.2'","VERSION='damaged'")),/Unexpected change/);});
const browser=[process.env.VC_CHROMIUM,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium-browser'].find(x=>x&&fs.existsSync(x)&&spawnSync(x,['--version'],{timeout:5000}).status===0);
test('real Chromium: existing historical tab, match selection, ordering, totals, filter and team isolation, CSV safety',{skip:!browser,timeout:90000},async()=>{let driver;try{
 const check=`(()=>{const out=document.getElementById('status');try{const $=id=>document.getElementById(id),ok=(v,label)=>{if(!v)throw Error(label)},ids=()=>[...$('v156-matches').querySelectorAll('[data-v156-open]')].map(e=>e.getAttribute('data-v156-open')).join(','),change=(id,value)=>{const e=$(id);e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}))};const before=JSON.stringify(window.fixture.matches);ok(document.querySelectorAll('#v156-history').length===1,'one existing panel');ok(ids()==='3,2,1','finished-only default and descending');ok(!document.querySelector('#v156-history img'),'opponent names escaped');$('v156-select-none').click();ok(ids()==='','explicit empty');ok($('v156-selected-total').textContent.includes('Selecciona al menos'),'empty result');for(const id of ['1','2']){$('v156-select-matches').querySelector('[data-v156-select="'+id+'"]').click()}ok(ids()==='2,1','two selected');ok($('v156-selected-total').textContent.includes('20% (2/10)'),'weighted attacks');change('v156-order','asc');ok(ids()==='1,2','chronological');$('v156-select-matches').querySelector('[data-v156-move="2"][data-direction="-1"]').click();ok(ids()==='2,1'&&$('v156-order').value==='custom','custom order');change('v156-player','ours:7');ok($('v156-player').value==='ours:7','player selection');change('v156-scope-team','opponent');ok($('v156-player').disabled&&$('v156-player').value===''&&$('v156-to-report').disabled,'opponent total only');ok($('v156-players').textContent.includes('sin análisis individual'),'no rival player aggregation');ok($('v156-selected-total').textContent.includes('100% (2/2)'),'opponent total');change('v156-rival','A');ok(ids()==='1','rival filter');change('v156-rival','');ok(ids()==='2,1','return to selected set');ok(JSON.stringify(window.fixture.matches)===before,'source unchanged');window.fixture.team='club-B';window.fixture.matches=[{...window.fixture.matches[0],opponent:'=FORMULA'},{...window.fixture.matches[2],id:5}];window.VC_V156_HISTORY.render();ok(ids()==='5,1'&&$('v156-scope-team').value==='ours'&&!$('v156-player').disabled,'team change resets selection and scope');let csv='';window.Blob=class{constructor(parts){csv=parts.join('')}};URL.createObjectURL=()=> 'blob:test';URL.revokeObjectURL=()=>{};HTMLAnchorElement.prototype.click=function(){};$('v156-export').click();ok(csv.includes(String.fromCharCode(34,39)+'=FORMULA'+String.fromCharCode(34))&&csv.includes('"ambito";"jugador";"partido"'),'csv scope and escaped formula');out.textContent='OK';}catch(e){out.textContent='FAIL: '+e.message;}})();`;
 // The browser runs on about:blank: no localhost navigation, network, live account or external data.
 driver=await launch();await driver.until("document.readyState==='complete'&&!!document.body");
 const result=await driver.evaluate(`(()=>{document.body.innerHTML='<div id="v151-season-root"><nav class="v151-tabs"></nav></div><div id="status">NOT_RUN</div>';\n${envSource}\n${source}\n${check}\nreturn document.getElementById('status').textContent;})()`);assert.equal(result,'OK');
 }finally{driver?.close();}});

const analysisSource=read('legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part');
const engineSource=read('legacy-src/workspaces/analytics/189-vc1938-professional-data-engine.js.part');
const worksheetSource=read('legacy-src/workspaces/reports/200-vc19318-worksheets-reports-pro.js.part');
const worksheet=require('../../legacy-src/workspaces/reports/200-vc19318-worksheets-reports-pro.js.part');
const tacticalSource=read('legacy-src/workspaces/tactical/206-vc193195-professional-tactical-tables.js.part');
const tactical=require('../../legacy-src/workspaces/tactical/206-vc193195-professional-tactical-tables.js.part');
const analysis=require('../../legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part');
const engine=require('../../legacy-src/workspaces/analytics/189-vc1938-professional-data-engine.js.part');
test('historical analysis context resolves selected native records in order, never silently expands after launch, and is club-scoped',()=>{
 const {api,fixture}=setup();assert.equal(api.analysisContext(),null);const before=JSON.stringify(fixture.matches);
 const context=api.beginAnalysis();assert.equal(context.historical,true);assert.equal(context.team,'ours');assert.deepEqual(plain(context.matches.map(m=>m.id)),[3,2,1]);assert.equal(context.matches[0],fixture.matches[2]);
 fixture.matches.push(match(8,'2026-05-01','New',['#']));assert.deepEqual(plain(api.analysisContext().matches.map(m=>m.id)),[3,2,1]);
 fixture.periodMatches=[fixture.matches[0]];assert.deepEqual(plain(api.analysisContext().matches.map(m=>m.id)),[1]);
 fixture.periodMatches=[];assert.equal(api.analysisContext().matches.length,0);fixture.periodMatches=null;fixture.team='club-B';assert.equal(api.analysisContext(),null);
 fixture.matches.pop();assert.equal(JSON.stringify(fixture.matches),before);api.beginAnalysis();api.endAnalysis();assert.equal(api.analysisContext(),null);
});
test('historical projection uses canonical original match IDs and closed contacts; no synthetic scouting or player mixing',()=>{
 const m1=match(1,'2026-01-01','A',['#']),m2=match(2,'2026-02-01','B',['#','/','=','-','-','-','-','-','-']);m2.sets[0].rallies.push({id:'open',actions:[{team:'ours',skill:'A',evaluation:'#'}]});
 const before=JSON.stringify([m1,m2]),context={historical:true,team:'ours',matches:[m2,m1]},p=analysis.historicalProjection(engine,context);
 assert.deepEqual([...new Set(p.base.rallies.map(r=>r.matchId))],['2','1']);assert.equal(new Set(p.base.rallies.map(r=>r.key)).size,p.base.rallies.length);assert.equal(p.base.contacts.filter(c=>c.skill==='A').length,10);assert.equal(analysis.attackEff(p.base.contacts).eff,0);
 for(const c of p.base.contacts){const m=context.matches.find(m=>String(m.id)===c.source.matchId);assert.ok(m);assert.equal(m.sets[c.source.setIndex].rallies[c.source.rallyIndex].actions[c.source.actionIndex].evaluation,c.evaluation);}
 const opp=analysis.historicalProjection(engine,{...context,team:'opponent'});assert.equal(opp.base.contacts.filter(c=>c.skill==='A').length,2);assert.ok(opp.base.contacts.every(c=>c.team==='opponent'));assert.equal(JSON.stringify([m1,m2]),before);assert.throws(()=>analysis.historicalProjection(engine,{...context,matches:[m1,m1]}),/ambigua/);
 const points=analysis.pointSummary([{closed:true,serving:'ours',winner:null},{closed:true,serving:'opponent',winner:'ours'}],'ours',true);assert.equal(points.k1.pct,100);assert.equal(points.k2.n,0);assert.equal(points.k2.pct,null);
});
test('real Chromium: one analysis workspace, historical context and original single-match controls restored on exit',{skip:!browser,timeout:90000},async()=>{let driver;try{
 const ts=require('typescript');const modules={};for(const n of ['statistical-rates','contact-statistics','dv-reference-statistics'])modules['./'+n]=ts.transpileModule(read('src/domain/'+n+'.ts'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const reference=`(()=>{const sources=${JSON.stringify(modules)},loaded={};function load(n){if(loaded[n])return loaded[n].exports;const m=loaded[n]={exports:{}};new Function('module','exports','require',sources[n])(m,m.exports,load);return m.exports;}window.VC_ANALYSIS_OPERATIONS_20525={reference:load('./dv-reference-statistics').summarizeDVReference};})();`;
 const fixtureDOM='<div id="v151-season-root"><nav class="v151-tabs"></nav></div><div id="scout-analysis"><div id="vc157-studio"><button id="vc157-official">PDF</button><div class="vc157-toolbar"><div class="vc157-filterbar"><select id="vc157-match"><option>1</option></select><button id="vc157-refresh-matches">refresh</button></div></div></div></div>';
 const check=`(()=>{const $=id=>document.getElementById(id),q=s=>document.querySelector(s),ok=(v,label)=>{if(!v)throw Error(label)},change=(id,v)=>{const e=$(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};try{const before=JSON.stringify(window.fixture.matches);window.VC_V156_HISTORY.render();$('v156-select-none').click();for(const id of ['1','2'])q('[data-v156-select="'+id+'"]').click();$('v156-analyze').click();ok($('vc19310-match-label').textContent.includes('2 partidos'),'selection in shared analysis');ok(document.querySelectorAll('#vc19310-workspace').length===1,'one workspace');ok($('vc157-match').disabled&&$('vc157-official').disabled,'native single-match controls guarded');ok(!q('[data-vc193194-group="reports"]').disabled,'historical charts enabled');q('[data-vc193194-group="reports"]').click();ok(!q('[data-vc19310-space="worksheets"]').disabled,'historical worksheet enabled');q('[data-vc19310-space="worksheets"]').click();ok(q('.vc2140-sheet')&&q('.vc2140-sheet header').textContent.includes('2 partidos'),'historical scope label');ok(q('[data-vc19318-act="grid-rally-mode"]').disabled&&q('[data-vc19318-act="grid-save"]').disabled,'unsupported historical tools guarded');q('[data-vc19318-act="grid-example"]').click();ok(q('[data-cell="B2"]').textContent==='10','weighted worksheet count');q('[data-vc19318-act="grid-select"][data-cell="H1"]').click();$('vc2140-expression').value='=STAT("CURRENT","A","ATTACK_RATE")';q('[data-vc19318-act="grid-apply"]').click();ok(q('[data-cell="H1"]').textContent==='20','historical formula applied');const token=q('.vc2146-rules input[readonly]').value;ok(token.startsWith('H:'),'stable historical token shown');q('[data-vc19318-act="grid-select"][data-cell="H2"]').click();$('vc2140-expression').value='=STAT("CURRENT","A","N","","","2","","'+token+'")';q('[data-vc19318-act="grid-apply"]').click();ok(q('[data-cell="H2"]').textContent==='10','historical player and reference rotation formula');q('[data-vc19310-space="charts"]').click();q('[data-vc19310-space="worksheets"]').click();ok(q('[data-cell="H1"]').textContent==='20','worksheet state kept when switching views');q('[data-vc19310-space="charts"]').click();window.confirm=()=>true;ok(q('[data-chart-field="group"]').value==='match','historical detail defaults to match');q('[data-vc19318-act="chart-process"]').click();ok(q('.vc2150-plot')&&q('.vc2150-table tbody').rows.length===2,'two original match rows');ok(!q('[data-vc19318-act="chart-rally-mode"]'),'ambiguous video disabled');q('[data-vc19318-act="chart-modify"]').click();const group=q('[data-chart-field="group"]');group.value='total';group.dispatchEvent(new Event('change',{bubbles:true}));q('[data-vc19318-act="chart-process"]').click();ok(q('.vc2150-table tbody').rows.length===1&&q('.vc2150-table tbody').textContent.includes('10'),'aggregate graph');q('[data-vc193194-group="skills"]').click();ok($('vc19310-body').textContent.includes('10 / 10'),'10 accumulated attempts');ok($('vc19310-body').textContent.includes('TOTAL EQUIPO'),'team totals');ok($('vc19310-body').textContent.includes('ID 7 · 2 partido(s)'),'stable historical player row');ok(!q('.vc19310-evidence'),'no ambiguous evidence');q('[data-vc19310-command="refresh"]').click();ok($('vc19310-body').textContent.includes('10 / 10'),'refresh');q('[data-vc21181="edit"]').click();ok(window.VC_V156_HISTORY.analysisContext()===null,'edit leaves context');change('v156-scope-team','opponent');$('v156-analyze').click();q('[data-vc193194-group="skills"]').click();ok($('vc19310-body').textContent.includes('2 / 2'),'opponent totals');const changeRotation=v=>{const el=q('[data-vc21182-rotation]');el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));};changeRotation('3');ok($('vc19310-body').textContent.includes('2 / 2'),'own R3 selects rival attacks');changeRotation('6');ok($('vc19310-body').textContent.includes('0 / 0'),'rival R6 is not own R6');changeRotation('3');q('[data-vc193194-group="overview"]').click();ok(q('.vc193195-directions-svg'),'existing direction renderer');ok($('vc19310-body').textContent.includes('2 ataques'),'directions same sample');q('[data-vc193194-group="reports"]').click();q('[data-vc19318-act="chart-process"]').click();ok(q('.vc2150-table tbody').rows.length===2,'opponent chart');changeRotation('6');ok([...q('.vc2150-table tbody').rows].every(r=>r.cells[3].textContent==='0'),'reference rotation for rival graph');q('[data-vc21181="exit"]').click();ok(window.VC_V156_HISTORY.analysisContext()===null,'exit context');ok(!$('vc157-match').disabled&&!$('vc157-official').disabled&&!q('[data-vc193194-group="reports"]').disabled,'single-match controls restored');q('[data-vc193194-group="reports"]').click();q('[data-vc19310-space="charts"]').click();ok(q('[data-chart-field="group"]').value==='rotation','historical configuration not leaked to individual chart');ok(JSON.stringify(window.fixture.matches)===before,'original source unchanged');change('v156-scope-team','ours');window.fixture.matches[0].dvImport={ownSide:'home',teams:[{side:'home',id:'DV-TEAM'}]};window.VC_V156_HISTORY.render();ok($('v156-analyze').disabled&&$('v156-export').disabled,'mixed identities blocked');ok($('v156-warning').textContent.includes('mismo equipo'),'explicit incompatibility');ok(!$('v156-matches').textContent,'no stale totals');$('v156-select-none').click();q('[data-v156-select="1"]').click();ok(!$('v156-analyze').disabled&&$('v156-player').disabled,'DVW selection and individual legacy guard');ok($('v156-players').textContent.includes('Fundamentos'),'canonical player route');return 'OK';}catch(e){return 'FAIL: '+e.stack;}})()`;
 driver=await launch();await driver.until("document.readyState==='complete'&&!!document.body");
 const result=await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(fixtureDOM)};\n${envSource}\n${source}\n${engineSource}\n${reference}\n${tacticalSource}\n${worksheetSource}\nwindow.VC_ANALYSIS_MAIN_1937={selectContext:()=>({match:window.fixture.matches[0],team:'ours'})};window.v11Navigate=target=>document.getElementById('scout-analysis').classList.toggle('active',target==='analysis');\n${analysisSource}\nreturn ${check};})()`);assert.equal(result,'OK');
 }finally{driver?.close();}});


test('reference rotation selects own R3 rather than rival R6; direction coverage and counts use the same sample',()=>{
 const m1=match(1,'2026-01-01','A',['#'],['#']),m2=match(2,'2026-02-01','B',['#'],['=']),m3=match(3,'2026-03-01','C',['#'],['#']);
 for(const m of [m1,m2,m3])Object.assign(m.sets[0].rallies[1].actions.at(-1),{startZone:'4',endZone:'1A'});
 m2.sets[0].rallies[1].rotationBefore=4;m3.sets[0].rallies[1].rotationBefore=null;
 const context={historical:true,team:'opponent',matches:[m1,m2,m3]},before=JSON.stringify(context),project=referenceRotation=>analysis.historicalProjection(engine,{...context,referenceRotation});
 const r3=project('3'),r6=project('6'),all=project('');assert.equal(r3.base.contacts.filter(c=>c.skill==='A').length,1);assert.equal(r6.base.contacts.length,0);assert.equal(all.base.contacts.filter(c=>c.skill==='A').length,3);
 assert.equal(r3.base.rallies[0].ownRotation,3);assert.equal(r3.base.rallies[0].rivalRotation,6);assert.equal(r3.base.contacts.find(c=>c.skill==='A').source.matchId,'1');
 const dir=tactical.directionModel(r3,'opponent',{skill:'A'});assert.equal(dir.stats.total,1);assert.equal(dir.coverage.zone,1);assert.equal(dir.stats.kills,1);assert.match(tactical.directionSVG(dir.list,tactical.DEFAULT,'A'),/Z4 → Z1A/);
 assert.equal(analysis.rotationReport(all.base.rallies,'opponent',true,true)[2].n,1);assert.equal(analysis.rotationReport(all.base.rallies,'opponent',true,true)[5].n,0);assert.throws(()=>project('9'),/inválida/);assert.equal(JSON.stringify(context),before);
});
test('real Chromium: 30 matches and 12 players, one full-stat and rally read per match per render; edits are fresh',{skip:!browser,timeout:90000},async()=>{let driver;try{
 const many=Array.from({length:30},(_,i)=>match(i+1,'2026-01-'+String(i+1).padStart(2,'0'),'Rival '+i,['#']));
 const check=`(()=>{const b=window.VC_SCOUT_REPORT_BRIDGE,full=b.fullStats,rallies=b.rallies,counts={full:0,rallies:0};b.fullStats=(...args)=>{counts.full++;return full(...args)};b.rallies=(...args)=>{counts.rallies++;return rallies(...args)};window.fixture.matches=${JSON.stringify(many)};window.VC_V151_SEASON.players=()=>Array.from({length:12},(_,i)=>({key:'ours:'+(i+1),label:'Jugador '+(i+1)}));window.VC_V156_HISTORY.render();const first={...counts};const total=()=>document.getElementById('v156-selected-total').textContent;if(!total().includes('100% (30/30)'))throw Error('initial total');window.fixture.matches[0].sets[0].rallies[0].actions.at(-1).evaluation='=';counts.full=counts.rallies=0;window.VC_V156_HISTORY.render();if(!total().includes('29/30'))throw Error('stale cache');return {first,second:counts};})()`;
 driver=await launch();await driver.until("document.readyState==='complete'&&!!document.body");const result=await driver.evaluate(`(()=>{document.body.innerHTML='<div id="v151-season-root"><nav class="v151-tabs"></nav></div>';\n${envSource}\n${source}\nreturn ${check};})()`);assert.deepEqual(result,{first:{full:30,rallies:30},second:{full:30,rallies:30}});
 }finally{driver?.close();}});

test('historical DVW identity uses original player code and team code, not generated IDs, names or shirts',()=>{
 function imported(id,ownSide,number,code,teamCode='TEAM',nativeId=4000000000000000+id){
  const m=match(id,'2026-01-01','Rival',['#']);const other=ownSide==='home'?'away':'home';
  m.dvImport={ownSide,teams:[{side:ownSide,id:teamCode},{side:other,id:'OTHER'}],players:[{side:ownSide,number,id:code,name:'Alex',surname:'Test'},{side:other,number,id:code,name:'Rival'}],nativeRoster:[{id:nativeId,number,name:'Alex Test'}]};
  for(const a of m.sets[0].rallies[0].actions.filter(a=>a.team==='ours'))Object.assign(a,{playerId:nativeId,playerNumberSnapshot:number});return m;
 }
 const a=imported(11,'home',7,'P001'),b=imported(12,'away',9,'P001'),c=imported(13,'home',7,'P002'),d=imported(14,'home',7,'');
 const e=imported(15,'home',7,'P003');e.dvImport.players.push({side:'home',number:8,id:'P003'});
 const f=imported(16,'home',7,'P004');f.sets[0].rallies[0].actions.at(-1).playerNumberSnapshot=9;
 const matches=[a,b,c,d,e,f],ctx={historical:true,team:'ours',scopeKey:'club-A',matches},before=JSON.stringify(matches);
 const p=analysis.historicalProjection(engine,ctx),contacts=p.base.contacts.filter(c=>c.skill==='A'),groups=analysis.historicalPlayerGroups(ctx,contacts);
 assert.equal(contacts.length,6);assert.equal(groups.length,3);const x=groups.find(g=>g.code==='P001');assert.equal(x.contacts.length,2);assert.deepEqual([...x.numbers],[7,9]);assert.equal(x.matches.size,2);assert.match(x.label,/Código DV P001/);assert.equal(groups.find(g=>g.code==='P002').contacts.length,1);assert.equal(groups.find(g=>g.key==='unknown').contacts.length,3);assert.equal(groups.reduce((sum,g)=>sum+g.contacts.length,0),contacts.length);
 assert.deepEqual(analysis.historicalPlayerGroups({...ctx,team:'opponent'},contacts),[]);
 assert.throws(()=>analysis.historicalProjection(engine,{...ctx,matches:[a,imported(19,'away',7,'P001','DIFFERENT')]}),/mismo equipo/);
 assert.throws(()=>analysis.historicalProjection(engine,{...ctx,matches:[a,match(20,'2026-01-01','Rival',['#'])]}),/equivalencia explícita/);
 assert.equal(JSON.stringify(matches),before);
});
test('native historical identity stays within the team archive and never falls back to shirt or display name',()=>{
 const a=match(1,'2026-01-01','A',['#']),b=match(2,'2026-02-01','B',['#']),c=match(3,'2026-03-01','C',['#']),d=match(4,'2026-04-01','D',['#']);
 for(const [m,id,no] of [[a,101,7],[b,101,8],[c,102,7],[d,null,7]]){m.teamIdV136='club-A';Object.assign(m.sets[0].rallies[0].actions.at(-1),{playerId:id,playerNameSnapshot:'Same name',playerNumberSnapshot:no});}
 const ctx={historical:true,team:'ours',scopeKey:'club-A',matches:[a,b,c,d]},p=analysis.historicalProjection(engine,ctx),groups=analysis.historicalPlayerGroups(ctx,p.base.contacts.filter(c=>c.skill==='A'));
 assert.equal(groups.find(g=>g.code==='101').contacts.length,2);assert.equal(groups.find(g=>g.code==='102').contacts.length,1);assert.equal(groups.find(g=>g.key==='unknown').contacts.length,1);
 assert.throws(()=>analysis.historicalProjection(engine,{...ctx,matches:[a,{...b,teamIdV136:'club-B'}]}),/otro equipo/);
 const changed={...p.base.contacts.find(c=>c.skill==='A'),nativeId:'not-original'};assert.equal(analysis.historicalPlayerGroups(ctx,[changed])[0].key,'unknown');
});

 test('historical chart uses selected order, weighted totals, original rally identities and explicit export scope',()=>{
 const a=match(1,'2026-01-01','A',['#']),b=match(2,'2026-02-01','<script>x</script>',['#','/','=','-','-','-','-','-','-']);
 const ctx={historical:true,team:'ours',matches:[b,a],referenceRotation:'2'},p=analysis.historicalProjection(engine,ctx),before=JSON.stringify(p),series=[{mode:'stat',skill:'A',metric:'ATTACK_RATE'}],config={group:'match',type:'line',series};
 const result=worksheet.chartModel(config,p,ctx.team,ctx);assert.deepEqual(result.rows.map(r=>r.id),['2','1']);assert.deepEqual(result.rows.map(r=>r.values[0].value),[11.1,100]);
 const total=worksheet.chartModel({...config,group:'total'},p,ctx.team,ctx);assert.equal(total.rows[0].values[0].value,20);
 assert.ok(result.rows[0].values[0].rallies.every(k=>p.base.rallies.find(r=>r.key===k)?.matchId==='2'));
 const html=worksheet.chartReportHTML(result,{},ctx);assert.match(html,/Rotación del equipo seleccionado: R2/);assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);assert.match(worksheet.chartCSV(result,ctx),/Selección ordenada/);
 assert.throws(()=>worksheet.chartModel({...config,group:'player'},p,ctx.team,ctx),/no compatible/);assert.throws(()=>worksheet.chartModel({...config,series:[{...series[0],player:'7'}]},p,ctx.team,ctx),/no compatible/);
 const empty=worksheet.chartModel(config,{base:{rallies:[],contacts:[]}},ctx.team,ctx);assert.ok(empty.rows.every(r=>r.values[0].value===null));
 assert.throws(()=>worksheet.chartModel(config,p,ctx.team,{...ctx,matches:[a]}),/fuera de la selección/);assert.equal(JSON.stringify(p),before);
 });

test('historical worksheet reuses the formula evaluator: weighted totals, cells, sets, phases and original evidence',()=>{
 const a=match(1,'2026-01-01','A',['#']),b=match(2,'2026-02-01','B',['#','/','=','-','-','-','-','-','-']);
 const ctx={historical:true,team:'ours',matches:[b,a]},p=analysis.historicalProjection(engine,ctx),before=JSON.stringify(p);
 const cells={A1:'=STAT("CURRENT","A","N")',A2:'=STAT("OURS","A","POINT")',A3:'=STAT("CURRENT","A","ATTACK_RATE")',A4:'=STAT("CURRENT","A","ATTACK_EFF")',A5:'=A2/A1*100',B1:'=STAT("CURRENT","A","N","#","1","","K1")',B2:'=RALLY("CURRENT","N")',B3:'=SUM(A1:A2)',B4:'=STAT("CURRENT","A","ATTACK_RATE","","2")',B5:'=<*$SA#>'};
 const e=worksheet.evaluateSheet(cells,p,ctx.team,ctx);assert.deepEqual(Object.values(e.results).map(x=>x.value??x.error),[10,2,20,0,20,2,12,12,'#N/A',2]);
 assert.equal(e.evidence.A1.length,10);assert.deepEqual(new Set(e.evidence.A1.map(k=>p.base.rallies.find(r=>r.key===k).matchId)),new Set(['1','2']));
 assert.equal(JSON.stringify(p),before);const filtered=analysis.historicalProjection(engine,{...ctx,referenceRotation:'3'});assert.equal(worksheet.evaluateSheet(cells,filtered,ctx.team,ctx).results.A1.value,0);
 const opp={...ctx,team:'opponent'};assert.equal(worksheet.evaluateSheet({A1:cells.A1},analysis.historicalProjection(engine,opp),'opponent',opp).results.A1.value,2);
});
test('historical worksheet rejects unsupported sides and match-local identities without false zero or macro',()=>{
 const ctx={historical:true,team:'ours',matches:[match(1,'2026-01-01','A',['#'])]},p=analysis.historicalProjection(engine,ctx);
 const cells={A1:'=STAT("OPPONENT","A","N")',A2:'=STAT("CURRENT","A","N","","","2")',A3:'=STAT("CURRENT","A","N","","","","","7")',A4:'=STAT("CURRENT","AR","N")',A5:'=MACRO("DATE","CURRENT")',A6:'=RALLY("CURRENT","N","","2")',A7:'=RALLY("OPPONENT","N")',A8:'=A1+1',A9:'=STAT("CURRENT","A","N","","","","","","","X5")',A10:'=<a$SA#>'};
 const e=worksheet.evaluateSheet(cells,p,ctx.team,ctx);assert.deepEqual(Object.values(e.results).map(x=>x.error??x.value),['#SCOPE!',1,'#SCOPE!','#N/A','#SCOPE!',1,'#SCOPE!','#SCOPE!','#N/A','#SCOPE!']);
 assert.equal(worksheet.evaluateSheet({A1:cells.A1},p,'ours').results.A1.value,0,'single-match semantics unchanged');
 const state={};worksheet.render({space:'worksheets',state,ctx,projection:p,win:{}});let msg='';const action=worksheet.handleClick({button:{dataset:{vc19318Act:'grid-save'}},state,node:{},ctx,projection:p,win:{},status:x=>msg=x});assert.equal(action.handled,true);assert.match(msg,/pendiente/);
});

test('worksheet builds the rally lookup once per evaluation and reuses it across independent formulas',()=>{
 const ctx={historical:true,team:'ours',matches:[match(1,'2026-01-01','A',['#']),match(2,'2026-02-01','B',['='])]},p=analysis.historicalProjection(engine,ctx);let reads=0;
 const base={contacts:p.base.contacts,get rallies(){reads++;return p.base.rallies;}};
 const result=worksheet.evaluateSheet({A1:'=STAT("CURRENT","A","N")',A2:'=STAT("CURRENT","A","POINT")',A3:'=STAT("CURRENT","A","N","#")',A4:'=STAT("CURRENT","R","N")',A5:'=STAT("CURRENT","S","N")'}, {base},ctx.team,ctx);
 assert.equal(result.results.A1.value,2);assert.equal(result.results.A3.value,1);assert.equal(result.results.A4.value,2);assert.equal(reads,1);
});

test('historical worksheet selects original DVW player codes across changed shirts and home/away sides, never same-shirt strangers',()=>{
 function imported(id,ownSide,number,code){const m=match(id,'2026-01-01','Rival',['#']);const nativeId=4000000000000000+id;
  m.dvImport={ownSide,teams:[{side:ownSide,id:'TEAM'}],players:[{side:ownSide,number,id:code,name:'Same name'}],nativeRoster:[{id:nativeId,number}]};
  for(const a of m.sets[0].rallies[0].actions.filter(a=>a.team==='ours'))Object.assign(a,{playerId:nativeId,playerNumberSnapshot:number});return m;
 }
 const a=imported(31,'home',7,'P001'),b=imported(32,'away',9,'P001'),c=imported(33,'home',7,'P002'),d=imported(34,'home',7,'');
 const ctx={historical:true,team:'ours',scopeKey:'club-A',matches:[a,b,c,d]},p=analysis.historicalProjection(engine,ctx),cat=p.historicalPlayers();
 assert.equal(cat,p.historicalPlayers(),'catalogue cached only within projection');assert.equal(cat.length,2);
 const t=cat.find(g=>g.code==='P001').token,u=cat.find(g=>g.code==='P002').token;
 const f=token=>`=STAT("CURRENT","A","N","","","","","${token}")`,cells={A1:f(t),A2:f(u),A3:f(t+'|'+u),A4:f('7'),A5:f('H:unknown'),A6:'=STAT("CURRENT","A","N")'};
 const e=worksheet.evaluateSheet(cells,p,ctx.team,ctx);assert.deepEqual(Object.values(e.results).map(x=>x.value??x.error),[2,1,3,'#SCOPE!','#SCOPE!',4]);
 assert.deepEqual(new Set(e.evidence.A1.map(k=>p.base.rallies.find(r=>r.key===k).matchId)),new Set(['31','32']));
 const filtered=analysis.historicalProjection(engine,{...ctx,referenceRotation:'6'});assert.equal(worksheet.evaluateSheet({A1:f(t)},filtered,'ours',ctx).results.A1.value,0,'known player remains selectable with no contacts in chosen rotation');
 const opp={...ctx,team:'opponent'};assert.equal(worksheet.evaluateSheet({A1:f(t)},analysis.historicalProjection(engine,opp),'opponent',opp).results.A1.error,'#SCOPE!');
 const html=worksheet.render({space:'worksheets',state:{},ctx,projection:p,win:{}}).html;assert.match(html,/Identidades históricas verificadas \(2\)/);assert.ok(html.includes(t));
});

test('historical worksheet applies reference rotation, same-rally rules and real per-match attack adapter without crossing matches',()=>{
 const dist=require('../../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
 const a=match(41,'2026-01-01','A',['#']),b=match(42,'2026-02-01','B',['=']);
 a.sets[0].rallies[0].actions.splice(2,0,{team:'ours',skill:'E',evaluation:'+',setterCall:'K1',playerId:8});
 Object.assign(a.sets[0].rallies[0].actions.at(-1),{attackCombo:'X5'});
 b.sets[0].rallies[0].actions[1].skill='D';Object.assign(b.sets[0].rallies[0].actions.at(-1),{attackCombo:'X6'});
 b.sets[0].rallies[0].rotationBefore=4;
 const calls=[],ctx={historical:true,team:'ours',scopeKey:'club-A',matches:[a,b],attackEntries:(p,t,m)=>{calls.push(String(m.id));assert.ok(p.base.rallies.every(r=>r.matchId===String(m.id)));return dist.dvAttackEntries(p,t,m);}};
 const p=analysis.historicalProjection(engine,ctx);
 const formula=(skill='A',rotation='',combo='',call='',rec='',relation='',mask='',rules='',logic='')=>'=STAT('+['CURRENT',skill,'N','','',rotation,'','','',combo,call,rec,'',relation,mask,rules,logic].map(x=>'"'+x+'"').join(',')+')';
 const cells={A1:formula('A','2|4'),A2:formula('A','6'),A3:formula('AR'),A4:formula('TR'),A5:formula('A','','X5','K1','positive'),A6:formula('A','','','','','previous','*E+'),A7:formula('A','','','','','included','aS+'),A8:formula('A','','','','','','','included:*R#:::|included:*E+:::','AND'),A9:formula('A','','','','','','','included:*07A#:::','AND'),A10:'=RALLY("CURRENT","N","","4")'};
 const e=worksheet.evaluateSheet(cells,p,'ours',ctx);assert.deepEqual(Object.values(e.results).map(x=>x.value??x.error),[2,0,1,1,1,1,2,1,'#SCOPE!',1]);assert.deepEqual(calls,['41','42'],'attack entries generated once per original match across independent formula filters');
 const opp={...ctx,team:'opponent'},q=analysis.historicalProjection(engine,opp);assert.deepEqual(Object.values(worksheet.evaluateSheet({A1:formula('A','3'),A2:formula('A','6'),A3:'=RALLY("CURRENT","N","","3")'},q,'opponent',opp).results).map(x=>x.value),[2,0,2]);
});

test('historical wizard serializes long stable identities and refuses incompatible scope, macro and shirt rules',()=>{
 const t='H:'+ 'X'.repeat(100),u='H:'+ 'Y'.repeat(100);
 const f=worksheet.buildWizardFormula('stat',{skill:'A',player:t+'|'+u,rotation:'2|4'},true);
 assert.equal(f,`=STAT("CURRENT","A","N","","","2|4","","${t}|${u}")`);
 assert.throws(()=>worksheet.buildWizardFormula('stat',{skill:'A',player:t},false),/#ARG!/);
 for(const options of [{side:'OPPONENT'},{syntax:'dv4'},{player:'7'},{rules:'included:*07A#:::',logic:'AND'}])assert.throws(()=>worksheet.buildWizardFormula('stat',options,true),/#SCOPE!/);
 assert.throws(()=>worksheet.buildWizardFormula('macro',{macro:'DATE'},true),/#SCOPE!/);
 assert.throws(()=>worksheet.buildWizardFormula('rally',{side:'OURS'},true),/#SCOPE!/);
 assert.equal(worksheet.buildWizardFormula('math',{fn:'SUM',from:'A1',to:'A2'},true),'=SUM(A1:A2)');
});

test('historical formula wizard uses a single editor, verified player selection and no rival player/macro controls',()=>{
 const ctx={historical:true,team:'ours',scopeKey:'club-A',matches:[match(1,'2026-01-01','A',['#'])]},projection=analysis.historicalProjection(engine,ctx),state={};
 worksheet.render({space:'worksheets',state,ctx,projection,win:{}});
 const act=(name,context=ctx,p=projection)=>worksheet.handleClick({button:{dataset:{vc19318Act:name}},state,node:{querySelector:()=>null},ctx:context,projection:p,win:{},status:()=>{}});
 assert.equal(act('grid-wizard-stat').repaint,true);
 const html=worksheet.render({space:'worksheets',state,ctx,projection,win:{}}).html;
 assert.equal((html.match(/class="vc2140-sheet"/g)||[]).length,1);assert.match(html,/select multiple size="3" data-wiz="player"/);assert.match(html,/Rotación del equipo seleccionado/);assert.doesNotMatch(html,/data-vc19318-act="grid-wizard-macro"/);assert.doesNotMatch(html,/data-wiz="syntax"/);
 const rival={...ctx,team:'opponent'},rp=analysis.historicalProjection(engine,rival),r=worksheet.render({space:'worksheets',state,ctx:rival,projection:rp,win:{}}).html;
 assert.doesNotMatch(r,/data-wiz="player"/);assert.match(r,/Rivales: solo totales de equipo/);assert.equal(act('grid-wizard-macro',rival,rp).repaint,undefined);
 assert.equal(act('grid-wizard-math').repaint,true);const math=worksheet.render({space:'worksheets',state,ctx,projection,win:{}}).html;assert.doesNotMatch(math,/data-rule-row/);assert.match(math,/data-wiz="fn"/);
});

test('real Chromium: Worksheet wizard preview and insertion, rule table isolation, compact sticky grid on desktop and mobile',{skip:!browser,timeout:90000},async()=>{let driver;try{
 const ctx={historical:true,team:'ours',scopeKey:'club-A',matches:[match(1,'2026-01-01','A',['#']),match(2,'2026-02-01','B',['#','-'])]},projection=analysis.historicalProjection(engine,ctx),token=projection.historicalPlayers()[0].token;
 const css=read('src/styles/shell/vc20241-data-volley-layout-refinement.css');
 const check=`(()=>{const q=s=>document.querySelector(s),ok=(v,label)=>{if(!v)throw Error(label)},state={},ctx=${JSON.stringify(ctx)},projection=${JSON.stringify(projection)},token=${JSON.stringify(token)};const contactsByKey=new Map(projection.base.contacts.map(c=>[c.key,c]));for(const r of projection.base.rallies)r.contacts=r.contacts.map(c=>contactsByKey.get(c.key)||c);projection.historicalPlayers=()=>[{token,label:'Jugador 7',name:'Jugador 7',contacts:projection.base.contacts.filter(c=>c.team==='ours')}];
 const api=window.VC_WORKSHEETS_19318,root=q('#scout-analysis'),paint=()=>{root.innerHTML=api.render({space:'worksheets',ctx,projection,state,win:window}).html;};let status='';root.addEventListener('click',e=>{const b=e.target.closest('[data-vc19318-act]');if(!b)return;const result=api.handleClick({button:b,state,node:root,ctx,projection,win:window,status:x=>status=x});if(result.repaint)paint();});paint();
 const click=act=>q('[data-vc19318-act="'+act+'"]').click(),cell=id=>q('[data-cell="'+id+'"]'),set=(k,v)=>q('[data-wiz="'+k+'"]').value=v;
 ok(q('.vc2140-toolbar').firstElementChild.textContent==='Procesar','process first');ok(q('.vc2147-menu')&&!q('.vc2147-menu').open,'structure menu collapsed');ok(q('.vc2140-scroll thead th[data-axis-selected=true]').textContent==='A','column selection');ok(q('.vc2140-scroll tbody th[data-axis-selected=true]').textContent==='1','row selection');
 click('grid-wizard-stat');ok(q('.vc2142-wizard'),'wizard open');set('player',token);set('rotation','2');q('.vc2142-wizard .vc2146-rules').open=true;const row=q('.vc2142-wizard [data-rule-row]');row.querySelector('[data-rule="mask"]').value='*R#';row.querySelector('[data-rule="relation"]').value='previous';click('grid-wizard-preview');ok(q('.vc2142-preview').textContent.endsWith(' → 2'),'rule preview counted exact filtered actions: '+q('.vc2142-preview').textContent);ok(cell('A1').textContent.trim()==='','preview is read-only');click('grid-wizard-insert');ok(cell('A1').textContent==='2','formula inserted');ok(q('#vc2140-expression').value.includes('previous:*R#'),'rule read from wizard not identity catalogue');
 cell('A2').click();click('grid-wizard-stat');click('grid-wizard-rally');set('rallyMetric','N');click('grid-wizard-insert');ok(cell('A2').textContent==='5','rally count');cell('A3').click();click('grid-wizard-stat');click('grid-wizard-math');set('fn','SUM');set('from','A1');set('to','A2');click('grid-wizard-insert');ok(cell('A3').textContent==='7','math reference');
 ok(q('.vc2140-scroll thead th[data-axis-selected=true]').textContent==='A'&&q('.vc2140-scroll tbody th[data-axis-selected=true]').textContent==='3','selected axes update');click('grid-undo');ok(cell('A3').textContent.trim()==='','undo inserted formula');click('grid-redo');ok(cell('A3').textContent==='7','redo inserted formula');
 q('#vc2140-expression').value='draft';click('grid-wizard-stat');ok(!q('.vc2142-wizard')&&status.includes('Aplica primero'),'protect unapplied draft');q('#vc2140-expression').value='=SUM(A1:A2)';click('grid-wizard-stat');set('player',token);const rule=q('.vc2142-wizard [data-rule-row]');rule.querySelector('[data-rule="mask"]').value='*07A#';rule.querySelector('[data-rule="relation"]').value='included';click('grid-wizard-insert');ok(status.includes('#SCOPE!')&&cell('A3').textContent==='7','numbered rule blocked without mutation');click('grid-wizard-close');
 return 'OK';})()`;
 driver=await launch();await driver.until("document.readyState==='complete'&&!!document.body");await driver.command('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 const result=await driver.evaluate(`(()=>{document.body.innerHTML='<div id="scout-analysis" class="vc19310-active"></div>';const style=document.createElement('style');style.textContent=${JSON.stringify(css)};document.head.append(style);${worksheetSource}\nreturn ${check};})()`);assert.equal(result,'OK');
 const layout=`(()=>{const q=s=>document.querySelector(s),style=s=>getComputedStyle(q(s)),scroll=q('.vc2140-scroll');scroll.scrollLeft=150;scroll.scrollTop=100;return {headerTop:style('.vc2140-scroll thead th').top,rowTop:style('.vc2140-scroll tbody th').top,rowLeft:style('.vc2140-scroll tbody th').left,active:style('.vc2140-scroll th[data-axis-selected=true]').backgroundColor,gridWidth:scroll.scrollWidth,viewport:scroll.clientWidth};})()`;
 const desktop=await driver.evaluate(layout);assert.deepEqual([desktop.headerTop,desktop.rowTop,desktop.rowLeft,desktop.active],['0px','auto','0px','rgb(23, 109, 204)']);
 await driver.command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});const mobile=await driver.evaluate(layout);assert.ok(mobile.gridWidth>mobile.viewport,'table scrolls horizontally on mobile');assert.ok(mobile.viewport<=390,'grid stays inside viewport');
 }finally{driver?.close();}});
