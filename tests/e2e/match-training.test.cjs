// V21.57.0 · From a scouted match to a saved training, in the published app.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {serve,launch}=require('./chromium.cjs');
const site=path.resolve(__dirname,'../../dist');
const ready=`document.readyState==='complete'&&!!window.VC_SCOUT_VIDEO_BRIDGE&&!!document.getElementById('vc2156-open')&&baseDeDatos.length>0`;

test('the calendar proposes exercises for what failed and saves them in a training',{timeout:120000},async()=>{
 assert.ok(fs.existsSync(path.join(site,'assets')),'Build dist with npm run build before E2E');
 let server,browser;
 try{
  server=await serve(site);browser=await launch();const {command,evaluate:ev,until,events}=browser;
  const size=(width,height,mobile)=>command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile});
  const shot=async name=>{if(!process.env.VC_E2E_SHOTS)return;const {data}=await command('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.VC_E2E_SHOTS,name+'.png'),Buffer.from(data,'base64'));};
  await size(1280,800,false);await command('Page.navigate',{url:server.url});await until(ready);
  const click=`document.getElementById('vc2156-open').click()`,text=sel=>ev(`document.querySelector('#vc2156-match-training ${sel}')?.textContent`);
  await ev(`window.q=s=>document.querySelector('#vc2156-match-training '+s);showView('planificacion',botonVista('planificacion'));${click}`);
  assert.match(await text('.mt-body'),/Todavía no hay partidos con scouting/);
  assert.equal(await ev(`q('footer').hidden`),true);await ev(`q('header button').click()`);

  // Reception fails in rotation 3; serve is correct; another, older match for reference.
  await ev(`(()=>{let id=1;const rally=(rotation,actions,winner)=>({id:id++,winner,servingBefore:'opponent',rotationBefore:rotation,opponentRotationBefore:1,actions:actions.map(([skill,evaluation])=>({id:id++,team:'ours',skill,evaluation,code:skill+evaluation}))});
   const match=(mid,date,opponent,bad)=>({id:mid,date,opponent,status:'finished',sets:[{number:1,rallies:[...Array.from({length:8},(_,i)=>rally(3,[['R',i<bad?'=':'+']],i<bad?'opponent':'ours')),...Array.from({length:20},(_,i)=>rally(1+i%2,[['R',i<4?'-':'#'],['A',i<9?'=':'#']],i<9?'opponent':'ours'))]}]});
   VC_SCOUT_VIDEO_BRIDGE.replaceMatches([match(501,'2026-12-12','Rival viejo',2),match(502,'2026-12-19','Rival nuevo',6)],null);return true;})()`);
  await ev(click);
  assert.match(await ev(`q('select').selectedOptions[0].textContent`),/Rival nuevo/);
  assert.match(await text('.mt-body'),/Recepción · rotación 3/);
  assert.match(await text('.mt-body'),/10 de 28 recepciones malas o falladas \(36\s%\)\. En la rotación 3: 6 de 8 \(75\s%\)\. En los partidos anteriores: 21\s%/);
  assert.equal(await ev(`document.querySelectorAll('#vc2156-match-training .mt-row').length`),6);
  assert.equal(await text('.mt-save'),'Añadir 3 ejercicios');await shot('match-training');
  const first=await text('.mt-row b');await ev(`q('.mt-row button').click()`);assert.notEqual(await text('.mt-row b'),first);
  await size(390,844,true);
  assert.ok(await ev(`(()=>{const r=q('footer').getBoundingClientRect();return r.bottom<=innerHeight&&r.right<=innerWidth&&q('.mt-body').scrollWidth<=q('.mt-body').clientWidth})()`),'fits a phone');
  await shot('match-training-phone');await ev(`q('header button').click()`);await shot('calendar-phone');await ev(click);await size(1280,800,false);

  // A new training, leaving the session being edited alone.
  await ev(`q('.mt-save').click()`);
  const plan=await ev(`(()=>{const p=planificacion.at(-1);return {n:planificacion.length,ids:p.ejercicios.map(e=>e.id),objetivo:p.objetivo,sections:Object.keys(p.seccionesEjercicios).length,open:sesionActual.length}})()`);
  assert.equal(plan.n,1);assert.equal(plan.ids.length,3);assert.equal(plan.sections,3);assert.equal(plan.open,0);
  assert.match(plan.objetivo,/Recepción en rotación 3|Ataque/);
  assert.match(await ev(`document.getElementById('vc2156-saved').textContent`),/^3 ejercicios añadidos al entrenamiento del /);
  assert.ok(await ev(`document.getElementById('week-grid').textContent.includes(planificacion[0].objetivo)`),'visible in the calendar');
  await shot('match-training-saved');

  // The training open in the editor keeps the new exercises after its own autosave.
  await ev(`usarPlan(planificacion[0].id);showView('planificacion',botonVista('planificacion'));${click};q('footer select').value=String(planificacion[0].id);q('footer select').dispatchEvent(new Event('change'));q('.mt-save').click();save()`);
  assert.deepEqual(await ev(`[planificacion.length,planificacion[0].ejercicios.length,sesionActual.length]`),[1,6,6]);
  await command('Page.reload');await until(ready);
  assert.equal(await ev(`planificacion[0].ejercicios.length`),6,'saved');
  assert.deepEqual(events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.exception?.description),[]);
 }finally{browser?.close();server?.close();}
});
