'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {browserSource,fixture}=require('../../test-audit/fixtures/vc21170-report-harness.cjs');
const {launch}=require('../e2e/chromium.cjs');
function setup(){const window={fixture:fixture()};vm.runInNewContext(browserSource(),{window});return window.VC_PRINT_WORKSPACE_21173;}
test('unique native report identities preserve original references, chronology and labels',()=>{const api=setup(),a={...fixture(),id:12},b={...fixture(),id:'historical-id',opponent:'Otro rival'},rows=[a,b],before=JSON.stringify(rows);const choices=api.matchChoices(rows);assert.deepEqual(Array.from(choices,c=>c.id),['12','historical-id']);assert.equal(choices[1].match,b);assert.match(choices[1].label,/Otro rival/);assert.equal(api.resolveMatch(rows,'12'),a);assert.equal(api.resolveMatch(rows,'historical-id'),b);assert.equal(JSON.stringify(rows),before);});
test('ambiguous and missing references never fall back to another report',()=>{const api=setup(),a=fixture(),b={...a,id:'71'},c={...a,id:72},invalid={id:'72',sets:null};assert.equal(api.resolveMatch([a,b,c],71,()=>c),null);assert.equal(api.resolveMatch([a,c,invalid],72),null);assert.equal(api.resolveMatch([a,c],999,()=>a),null);assert.equal(api.resolveMatch([a,c],undefined,()=>c),c);assert.equal(api.resolveMatch([a,c],undefined,()=>({id:3})),null);assert.equal(api.matchChoices([null,{id:'',sets:[]},{id:NaN,sets:[]},{id:{},sets:[]}]).length,0);});
test('Chromium: switch the existing print workspace, fence output until explicit match open, preserve source data',async()=>{
 let browser;
 try{
  const a=fixture(),b={...fixture(),id:'second-match',opponent:'Rival segundo',sets:fixture().sets.slice(0,1)};
  browser=await launch();
  await browser.evaluate(`window.fixture=${JSON.stringify(a)};window.rows=${JSON.stringify([a,b])};\n`+browserSource()+`\nwindow.openReport=id=>window.VC_PRINT_WORKSPACE_21173.open(id,{scoutArr,scoutSession:{get scoutingMatches(){return window.rows}},scoutExportMatch,esc,EQUIPOS,equipoActivo,v21170ReportHTML,v21172ReportPages,scoutSafeFilename,scoutDownloadBlob,v757DownloadJsPDF,v757Canvas,v20750EnsureReportLayout});`);
  await browser.evaluate('openReport(71)');try{await browser.until(`document.querySelector('[data-report="html"]')?.disabled===false`,10000);}catch(e){throw Error(e.message+' · '+await browser.evaluate(`document.querySelector('.vc21170-status')?.textContent`));}
  const before=await browser.evaluate('JSON.stringify(window.rows)');
  await browser.evaluate(`(()=>{const s=document.querySelector('#vc212013-report-match');s.value='second-match';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  assert.equal(await browser.evaluate(`document.querySelector('[data-report="html"]').disabled`),true);assert.equal(await browser.evaluate(`document.querySelector('#vc21170-match-report').dataset.reportMatch`),'71');
  await browser.evaluate(`document.querySelector('[data-report="switch-match"]').click()`);await browser.until(`document.querySelector('#vc21170-match-report')?.dataset.reportMatch==='second-match'&&document.querySelector('[data-report="html"]')?.disabled===false`);
  assert.equal(await browser.evaluate(`document.querySelectorAll('#vc21170-match-report').length`),1);assert.equal(await browser.evaluate(`document.querySelectorAll('[data-report-set]').length`),1);assert.match(await browser.evaluate(`document.querySelector('#vc21170-match-report header p').textContent`),/Rival segundo/);assert.equal(await browser.evaluate('JSON.stringify(window.rows)'),before);
 }finally{browser?.close();}
});
