'use strict';
// Ensayo de un partido con dos dispositivos reales (dos navegadores con su propio
// disco) y una nube de mentira: cortes, recargas, apagones y relevo. Tras cada
// tropiezo, los dos dispositivos y la nube tienen que tener el mismo partido.
const test=require('node:test');
const assert=require('node:assert/strict');
const {fakeCloud}=require('./fake-cloud.cjs');
const {openDevice}=require('./match-device.cjs');

const RIVAL='Rival ensayo',CODE='1SM+ a8RM- 4';
// «1F 25-0 ooo… | 2 3-1 ooro +3»: sets, marcador, quién ganó cada rally y acciones del rally en curso.
const SUMMARY=`(m=>m?(m.status==='finished'?'fin ':'')+m.sets.map(s=>s.number+(s.finished?'F':'')+' '+s.scoreUs+'-'+s.scoreOpponent+' '+s.rallies.map(r=>(r.winner==='ours'?'o':'r')+(r.actions.length===3?'':r.actions.length)).join('')).join(' | ')+' +'+(m.liveRally?.actions||[]).length:'sin partido')`;
const summary=eval(SUMMARY);
const pause=ms=>new Promise(r=>setTimeout(r,ms));

const NEW_MATCH=`(async()=>{
 jugadoresEquipo.splice(0,jugadoresEquipo.length,...Array.from({length:12},(_,i)=>({id:9101+i,number:i+1,name:'Jugador '+(i+1),position:'Receptor'})));
 guardarEquipoEnMemoria();guardarEstadoLocalSinCloud();
 B.createProMatch({opponent:'${RIVAL}',servingTeam:'ours',rotationNo:1});
 const six=value=>Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),value(i)]));
 B.saveProLineup({ours:six(i=>9101+i),opponent:six(i=>'#'+(i+7)),rotationNo:1,opponentRotationNo:1,liberoAuto:false});
 MatchState?.sync?.('e2e');B.render();return 1})()`;

test('un partido entero sobrevive a cortes, recargas, apagones y relevo entre dispositivos',{timeout:420000},async t=>{
 const cloud=await fakeCloud(),a=await openDevice('A',cloud),b=await openDevice('B',cloud);
 t.after(()=>{a.close();b.close();cloud.close();});
 await Promise.all([a.start(),b.start()]);

 const match=`B.getMatches().find(m=>m.opponent==='${RIVAL}')`;
 const seen=d=>d.ev(`${SUMMARY}(${match})`);
 const stored=()=>summary(cloud.cloud.row?.state?.equiposData?.infantil?.scoutingMatches?.find(m=>m.opponent===RIVAL));
 const everywhere=async(label,want,ms=45000)=>{
  const end=Date.now()+ms;let got;
  do{got={A:await seen(a),nube:stored(),B:await seen(b)};if(Object.values(got).every(x=>x===want))return;await pause(300);}while(Date.now()<end);
  assert.deepEqual(got,{A:want,nube:want,B:want},label);
 };
 const openMatch=d=>d.ev(`(async()=>{B.activateMatch(${match}.id);v11Navigate('scouting');await tick(1200);closeAll();return 1})()`);
 const rally=async d=>{await d.ev(`closeAll();type('${CODE}');true`);await d.until(`${match}.liveRally.actions.length===3`);};
 const point=async(d,winner)=>{await rally(d);await d.ev(`v121AwardPoint('${winner}')`);};
 const points=async(d,winners)=>{for(const w of winners)await point(d,w==='o'?'ours':'opponent');};

 await a.ev('tick(1500)');await a.ev(NEW_MATCH);await openMatch(a);
 const first='o'.repeat(25);await points(a,first);
 await a.until(`el('vc-dv-set-close')?.open`);
 await a.ev(`el('vc-dv-set-close').querySelector('[data-answer=yes]').click()`);
 await a.until(`el('vc-dv-set-close').querySelector('[data-answer=skip]')`);
 await a.ev(`el('vc-dv-set-close').querySelector('[data-answer=skip]').click()`);
 await a.ev(`(async()=>{closeAll();v121OpenNewSet();el('v121-set-review-lineup').checked=false;await v121StartNewSet();await tick(500);closeAll();return 1})()`);
 const set=(score,rallies,live=0)=>`1F 25-0 ${first} | 2 ${score} ${rallies} +${live}`;
 await everywhere('cambio de set',set('0-0',''));

 await points(a,'or');await rally(a);await a.reload();await a.ev('tick(1500)');
 await everywhere('recarga a mitad de jugada',set('1-1','or',3));
 await openMatch(a);await a.ev(`v121AwardPoint('ours')`);

 await a.network(false);await points(a,'oo');await rally(a);
 a.kill();await a.start();await a.ev('VC_MATCH_RECOVERY.done.then(()=>1)');
 assert.equal(await seen(a),set('4-1','orooo',3),'apagón sin Internet: abre con todo lo anotado');
 await openMatch(a);await a.ev(`v121AwardPoint('opponent')`);
 await a.network(true);await everywhere('vuelve Internet',set('4-2','orooor'));

 // A se queda sin red con un punto sin enviar; B sigue el partido y llega más lejos.
 await a.network(false);await point(a,'opponent');
 await openMatch(b);await points(b,'ooo');
 await a.network(true);await everywhere('relevo al otro dispositivo',set('7-2','orooorooo'));

 let score=7,rallies='orooorooo';
 for(const mode of ['error','lost']){
  await openMatch(a);cloud.mode('A',mode);
  // La jugada abierta llega a la nube antes de cerrar el punto, y la respuesta no vuelve.
  await rally(a);await a.ev('tick(1200)');await a.ev(`v121AwardPoint('ours')`);await a.ev('tick(1500)');cloud.mode('A','ok');
  await everywhere('nube con fallo: '+mode,set(++score+'-2',rallies+='o'),90000);
 }

 await a.ev(`window.confirm=()=>true;window.alert=()=>{};(async()=>{await scoutV6102FinalizeAndExit();return 1})()`);
 await everywhere('final del partido','fin '+set(score+'-2',rallies));
 a.kill();await a.start();await a.ev('tick(3000)');
 await everywhere('apagón después del final','fin '+set(score+'-2',rallies));
 assert.deepEqual([...a.errors(),...b.errors()],[]);
});
