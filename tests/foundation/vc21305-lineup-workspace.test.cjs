'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {launch}=require('../e2e/chromium.cjs');
const {readIndexHtml}=require('../../scripts/html-source.mjs');
const {STYLE_SOURCES}=require('../../scripts/publication-policy.mjs');
const html=fs.readFileSync('src/app/html/runtime.html','utf8');
const markup=html.slice(html.indexOf('<div id="v119-lineup-modal"'),html.indexOf('<script id="v119-autonomous-pro-script"'));
const source=fs.readFileSync('inline-v20746-36-v119-autonomous-pro-script.js','utf8');
const styles=[...readIndexHtml(process.cwd()).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^\"]*"/g)].map(m=>fs.readFileSync(STYLE_SOURCES[m[1]],'utf8'));
async function mount(b){
 await b.command('Emulation.setDeviceMetricsOverride',{width:1440,height:950,deviceScaleFactor:1,mobile:false});
 await b.evaluate(`(()=>{document.body.className='v11-shell vc-design-v1 vc17-shell';document.body.innerHTML=${JSON.stringify(markup)};for(const css of ${JSON.stringify(styles)}){const s=document.createElement('style');s.textContent=css;document.head.append(s)}
 const pl=Array.from({length:9},(_,i)=>({id:101+i,number:i+1,name:'Jugador '+(i+1),role:i===6?'Líbero':i===1?'Colocador':i===2||i===4?'Central':'Receptor'}));const s={number:1,scoreUs:0,scoreOpponent:0,rallies:[]};let team='one';const m={id:12,opponent:'CV Rival',currentSet:1,status:'live',sets:[s],rotationNo:1,opponentRotationNo:1,servingTeam:'ours',baseLineup:{ours:{},opponent:{}},lineup:{ours:{},opponent:{}},lineupRoles:{ours:{},opponent:{}},libero:{},liveRally:{actions:[]}};window.saved=[];window.alerts=[];window.alert=x=>alerts.push(x);window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>m,getPlayers:()=>pl,getTeamId:()=>team,teamName:()=>'VC Barcelona',saveProLineup:p=>saved.push(p)};window.vcPlayerRole=id=>pl.find(p=>p.id===Number(id))?.role||'';
 ${source}\nwindow.fixture={m,pl,s,team:v=>{team=v}};v119OpenLineup();return true})()`);
}
test('Chromium: native lineup modes preserve the same fields, roster selection stages unique players and stale context cannot save',{timeout:60000},async()=>{const b=await launch();try{await mount(b);const ev=s=>b.evaluate(s);
 assert.equal(await ev("document.querySelector('#v119-lineup-modal .v119-modal-head').getBoundingClientRect().width>0"),true);
 assert.equal(await ev("document.getElementById('vc21305-lineup-mode')?.textContent"),'Modo clásico');
 const clickPlayer=id=>ev(`document.querySelector('[data-vc-lineup-player="${id}"]').click()`);
 await clickPlayer(101);await clickPlayer(102);await clickPlayer(101);await clickPlayer(107);
 assert.deepEqual(await ev("[...document.querySelectorAll('#v119-lineup-own select')].map(e=>e.value)"),['101','102','','','','']);
 assert.equal(await ev("document.querySelector('[data-vc-lineup-player=\"107\"]').disabled"),true);
 await ev("window.originalSelect=document.getElementById('v119-own-p1');document.getElementById('vc21305-lineup-mode').click()");
 assert.equal(await ev("document.getElementById('v119-lineup-modal').dataset.vcLineupMode"),'classic');assert.equal(await ev("document.getElementById('v119-own-p1')===originalSelect"),true);
 await ev("document.getElementById('v119-own-p1').focus();document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',altKey:true,bubbles:true,cancelable:true}))");assert.equal(await ev('document.activeElement.id'),'v119-own-p2');
 for(const id of [103,104,105,106])await clickPlayer(id);
 assert.equal(await ev('saved.length'),0);await ev("fixture.team('two');v119SaveLineup()");assert.equal(await ev('saved.length'),0);assert.match(await ev('alerts.at(-1)'),/contexto|equipo/i);
 await ev("fixture.team('one');v119OpenLineup();for(let i=1;i<=6;i++){document.getElementById('v119-own-p'+i).value=String(100+i)};document.getElementById('v119-lineup-libero').value='107';v119SaveLineup()");
 assert.equal(await ev('saved.length'),1);assert.deepEqual(await ev('saved[0].ours'),{p1:101,p2:102,p3:103,p4:104,p5:105,p6:106});assert.equal(await ev('saved[0].liberoId'),107);
 await ev('v119OpenLineup()');await b.command('Emulation.setDeviceMetricsOverride',{width:390,height:800,deviceScaleFactor:1,mobile:false});assert.equal(await ev("(()=>{const e=document.querySelector('#v119-lineup-modal .v119-modal-card');return e.getBoundingClientRect().width<=390&&e.scrollWidth<=e.clientWidth+1})()"),true);
 }finally{b.close()}});
module.exports={mount};
