// V21.32.0 · DV4 pp. 19–25: General options (reports, live score page, analysis, player video).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..','..');
test('general options validate and store safe values only',async()=>{
 const g=await import('../../src/features/scouting/engine/general-options.mjs');
 const d=g.validateGeneral(null);assert.deepEqual(d,g.generalDefaults());
 const v=g.validateGeneral({report:{evaluation:'symbol',logo:'javascript:alert(1)'},internet:{fileName:'../x.php'},analysis:{listOrder:'role',symbols:'x'},video:{fastForward:'4'}});
 assert.equal(v.report.evaluation,'symbol');assert.equal(v.report.logo,'');assert.equal(v.internet.fileName,'livescore.html');
 assert.equal(v.analysis.listOrder,'role');assert.equal(v.analysis.symbols,'different');assert.equal(v.video.fastForward,4);
 const mem=new Map(),store=g.createGeneralStore(()=>({getItem:k=>mem.get(k)??null,setItem:(k,x)=>mem.set(k,x)}));
 assert.equal(store.save(v),true);assert.equal(store.read().video.fastForward,4);
 assert.deepEqual(g.orderPlayers([{number:9,role:'Central',name:'Zoe'},{number:2,role:'Colocador',name:'Ana'},{number:5,role:'Opuesto',name:'Bea'}],'role').map(p=>p.number),[2,5,9]);
 assert.deepEqual(g.orderPlayers([{number:9,name:'Zoe'},{number:2,name:'Bea'}],'name').map(p=>p.number),[2,9]);
});
test('live score page replaces the keywords with match data and escapes them',async()=>{
 const g=await import('../../src/features/scouting/engine/general-options.mjs');
 const r=(a,b)=>({startedAt:a,endedAt:b});
 const m={opponent:'<b>CV</b> Sur',competition:'Liga',venue:'Norte',date:'2026-12-20',sets:[
  {number:1,finished:true,scoreUs:25,scoreOpponent:21,rallies:[r('2026-12-20T18:00:00Z','2026-12-20T18:00:20Z'),r('2026-12-20T18:20:00Z','2026-12-20T18:24:00Z')]},
  {number:2,finished:true,scoreUs:22,scoreOpponent:25,rallies:[]},{number:3,scoreUs:3,scoreOpponent:1}]};
 const v=g.liveScoreValues(m,{teamName:'VC',teamCode:'VCX',opponentCode:'CVS',now:new Date(2026,11,20,20,30)});
 assert.equal(v.PFINA,'1');assert.equal(v.PFINB,'1');assert.equal(v.PSET1A,'25');assert.equal(v.PSET3B,'1');assert.equal(v.PSET4A,'-');
 assert.equal(v.PTOTA,'50');assert.equal(v.PTOTB,'47');assert.equal(v.DURSET1,"24'");assert.equal(v.DURTOT,"24'");
 const html=g.fillLiveTemplate('PSQV PSET1A/PSET1B PSET10 PLLINK',v);
 assert.equal(html,'&lt;b&gt;CV&lt;/b&gt; Sur 25/21 PSET10 Elaborado con Volley Coach');
 const page=g.fillLiveTemplate(g.defaultLiveTemplate(),v);
 for(const k of g.LIVE_KEYWORDS)assert.ok(!new RegExp('\\b'+k+'\\b').test(page),k+' sin sustituir');
});
test('wired in the tools menu and the scouting video',()=>{
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/pro-console.mjs'),'utf8'),/'Opciones generales'/);
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/studio-video-console.mjs'),'utf8'),/vc21320-fast-forward/);
 const panel=fs.readFileSync(path.join(root,'src/features/scouting/workspace/general-options-panel.mjs'),'utf8');
 for(const t of ['Informe del partido','Internet','VolleyBoard','Análisis','VIS FIVB','Media Plugin','e-Scoresheet','Vídeo de jugador'])assert.ok(panel.includes(`['${t}'`),t);
});
