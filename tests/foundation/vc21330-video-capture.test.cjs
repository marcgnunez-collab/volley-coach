// V21.33.0 · DV4 pp. 36–48: capture, programmed capture, last 4 rallies, streaming and convert.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..','..');
test('capture plans: duration, programme, errors',async()=>{
 const c=await import('../../src/features/video/capture-plan.mjs');
 const now=new Date(2026,11,24,20,0,0);
 const r=c.planCapture({mode:'record',duration:'01:30',now});assert.equal(r.stopAt-r.startAt,90*60000);
 assert.match(c.planCapture({mode:'record',duration:'00:00',now}).error,/hh:mm/);
 const p=c.planCapture({mode:'program',start:'20:30',end:'22:00',now});assert.equal(p.startAt-now.getTime(),30*60000);assert.equal(p.stopAt-p.startAt,90*60000);
 const n=c.planCapture({mode:'program',start:'23:30',end:'00:30',now});assert.equal(n.stopAt-n.startAt,60*60000);
 assert.match(c.planCapture({mode:'program',start:'25:00',end:'1',now}).error,/HH:MM/);
 assert.equal(c.fmtClock(3723000),'01:02:03');
 assert.equal(c.recordingName({opponent:'CV Sur Ávila',date:'2026-12-20'},now),'VC_2026-12-20_2000_CV_Sur_Avila.webm');
 assert.equal(c.pickMime(t=>t==='video/webm'),'video/webm');assert.equal(c.presetById('x').id,'hd');
 assert.deepEqual(c.QUALITY_PRESETS.map(q=>q.width),[848,1280,1920,1920]);
});
test('last 4 rallies map to rewind seconds of the delayed video',async()=>{
 const c=await import('../../src/features/video/capture-plan.mjs');
 const now=Date.parse('2026-12-24T20:10:00Z'),iso=s=>new Date(now-s*1000).toISOString();
 const m={sets:[{number:1,rallies:[{winner:'ours',startedAt:iso(400),endedAt:iso(390)},{winner:'opponent',startedAt:iso(60),endedAt:iso(50)}]},{number:2,rallies:[{winner:'ours',startedAt:iso(30),endedAt:iso(20)},{startedAt:iso(5)}]}]};
 const l=c.lastRallyReplays(m,{now,delay:6,buffer:120});
 assert.deepEqual(l.map(x=>[x.index,x.set,x.available]),[[1,2,true],[2,1,true],[3,1,false]]);
 assert.equal(l[0].seconds,26);assert.equal(l[0].length,10);assert.equal(l[2].seconds,null);
});
test('convert keeps only video files and names the output safely',async()=>{
 const v=await import('../../src/features/video/convert-panel.mjs');
 const p=v.convertPlan([{name:'a.mp4',type:'video/mp4',size:10},{name:'b.txt',type:'text/plain',size:5},{name:'c.MOV',type:'',size:3},null],'fhd');
 assert.deepEqual(p.files.map(f=>f.name),['a.mp4','c.MOV']);assert.equal(p.bytes,13);assert.equal(p.width,1920);
 assert.equal(v.outputName('mi vídeo.mp4'),'mi_v_deo.webm');assert.equal(v.outputName(''),'VC_video.webm');
});
test('video menu in the scouting tools',()=>{
 const pc=fs.readFileSync(path.join(root,'src/features/scouting/workspace/pro-console.mjs'),'utf8');
 for(const t of ['Vídeo · Captura','Vídeo · Streaming','Vídeo · Convertir'])assert.ok(pc.includes(t),t);
 const cap=fs.readFileSync(path.join(root,'src/features/video/capture-panel.mjs'),'utf8');
 for(const t of ['Iniciar grabación','Iniciar programación','Empezar ahora','¿Detener la captura?','vc21330-rec-badge'])assert.ok(cap.includes(t),t);
});
