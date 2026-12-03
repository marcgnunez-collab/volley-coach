
/* Volley Coach V15.3.1 · recuperación de scoutings desde CSV con guardado local compacto.
   No sustituye motores de sincronización ni modifica registros preexistentes. */
(()=>{
'use strict';
if(window.VC_CSV_SCOUT_RECOVERY_1528)return;
const val=(v)=>String(v??'').trim();
const noAccent=(v)=>val(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s-]+/g,'_');
const arr=v=>Array.isArray(v)?v:[];
function csvRows(text,delimiter){
 const out=[];let row=[],field='',quoted=false;
 text=String(text||'').replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){
   if(ch==='"'&&text[i+1]==='"'){field+='"';i++}
   else if(ch==='"')quoted=false;
   else field+=ch;
  }else if(ch==='"'&&field==='')quoted=true;
  else if(ch===delimiter){row.push(field);field=''}
  else if(ch==='\n'||ch==='\r'){
   if(ch==='\r'&&text[i+1]==='\n')i++;
   row.push(field);field='';if(row.some(x=>val(x)!==''))out.push(row);row=[];
  }else field+=ch;
 }
 if(quoted)throw Error('CSV incorrecto: comillas sin cerrar');
 row.push(field);if(row.some(x=>val(x)!==''))out.push(row);
 return out;
}
function detect(text){
 const a=csvRows(text,','),b=csvRows(text,';');
 const recognized=x=>{const h=(x[0]||[]).map(noAccent);return h.filter(k=>['rally','set','code','codigo','fundamento','skill','match_id','rival','opponent','fecha','date'].includes(k)).length};
 if(recognized(b)>recognized(a))return {rows:b,delimiter:';'};
 if(recognized(a)>recognized(b))return {rows:a,delimiter:','};
 return (b[0]?.length||0)>(a[0]?.length||0)?{rows:b,delimiter:';'}:{rows:a,delimiter:','};
}
function score(text){
 const found=val(text).match(/(\d{1,3})\s*[-–—:]\s*(\d{1,3})/);
 return found?{us:Number(found[1]),opponent:Number(found[2])}:null;
}
function num(v){const t=val(v);if(t==='')return null;const n=Number(t);return Number.isFinite(n)?n:null}
function teamValue(v){return /^(?:opponent|oponente|rival|contrario|away)$/i.test(val(v))?'opponent':'ours'}
function skillValue(v){const x=noAccent(v);const map={s:'S',saque:'S',servicio:'S',serve:'S',r:'R',recepcion:'R',reception:'R',e:'E',colocacion:'E',colocador:'E',set:'E',setting:'E',a:'A',ataque:'A',attack:'A',b:'B',bloqueo:'B',block:'B',d:'D',defensa:'D',dig:'D',f:'F',freeball:'F',c:'C',cobertura:'C',coverage:'C'};return map[x]||null}
function codeParts(code){
 const m=val(code).match(/^(R)?(\d{1,3})([SREABDFC])([#+!\-\/=])/i);
 return m?{team:m[1]?'opponent':'ours',number:Number(m[2]),skill:m[3].toUpperCase(),evaluation:m[4]}:null;
}
function build(text,name='scouting.csv'){
 if(String(text).length>20*1024*1024)throw Error('El CSV es demasiado grande (máximo 20 MB)');
 const {rows,delimiter}=detect(text);
 if(rows.length<2)throw Error('El archivo no contiene filas de acciones');
 const heads=rows[0].map(noAccent),pos=Object.fromEntries(heads.map((x,i)=>[x,i]));
 const has=(...keys)=>keys.some(k=>pos[k]!=null);
 if(!has('set')||!has('rally')||!has('fundamento','skill','codigo','code'))throw Error('Se necesita un CSV de acciones de Volley Coach (columnas set, rally y fundamento/código). Los CSV estadísticos no permiten reconstruir partidos.');
 const get=(r,...keys)=>{for(const key of keys)if(pos[key]!=null&&val(r[pos[key]])!=='')return val(r[pos[key]]);return''};
 let accepted=0,rejected=0,knownScores=0,unknownWinners=0;
 const matches=new Map(),time=new Date().toISOString(),uniqueId=()=>Date.now()+Math.floor(Math.random()*1000000);
 for(let n=1;n<rows.length;n++){
  const r=rows[n];if(r.every(x=>!val(x)))continue;
  const setNo=num(get(r,'set'))||0,rallyNo=num(get(r,'rally'))||0;
  const c=get(r,'code','codigo');const parts=codeParts(c);
  const skill=skillValue(get(r,'skill','fundamento'))||parts?.skill;
  if(!Number.isSafeInteger(setNo)||setNo<1||setNo>20||!Number.isSafeInteger(rallyNo)||rallyNo<1||rallyNo>1000||!skill){rejected++;continue}
  const evalRaw=get(r,'evaluation','valoracion'),evaluation=/^[#+!\-\/=]$/.test(evalRaw)?evalRaw:(parts?.evaluation||'!');
  const mId=get(r,'match_id'),date=get(r,'date','fecha')||new Date().toISOString().slice(0,10),opponent=get(r,'opponent','rival')||'Rival (CSV)';
  const key=mId?'id:'+mId:'meta:'+date+':'+opponent;
  if(!matches.has(key))matches.set(key,{sourceId:mId,date,opponent,competition:get(r,'competicion','competition'),sets:new Map(),rows:0});
  const m=matches.get(key);
  if(!m.sets.has(setNo))m.sets.set(setNo,new Map());
  const set=m.sets.get(setNo);
  if(!set.has(rallyNo))set.set(rallyNo,{rows:[],number:rallyNo,before:null,after:null,serving:null,rot:1,oppRot:1});
  const rally=set.get(rallyNo),b=score(get(r,'marcador_antes','score_before'));
  const pair=score(get(r,'marcador_despues','score_after'));
  const us=num(get(r,'score_us')),opp=num(get(r,'score_opponent'));
  const after=pair||(us!=null&&opp!=null?{us,opponent:opp}:null);
  if(b)rally.before=b;
  if(after){rally.after=after;knownScores++}
  const serving=get(r,'saque_antes','serving','serving_before');if(serving)rally.serving=teamValue(serving);
  rally.rot=num(get(r,'rotacion_nuestra','rotation','rotacion'))||rally.rot;
  rally.oppRot=num(get(r,'rotacion_rival','opponent_rotation'))||rally.oppRot;
  const playerId=num(get(r,'player_id'));
  const display=get(r,'player','jugador','player_name','player_label');
  const number=num(get(r,'player_number'))??parts?.number??num(display.match(/\d{1,3}/)?.[0]);
  const action={id:uniqueId()+accepted,seq:rally.rows.length+1,team:teamValue(get(r,'equipo_accion','team')),
   playerId,playerLabel:display||'',playerNameSnapshot:get(r,'player_name')||display,
   playerNumberSnapshot:number??'',skill,evaluation,code:c||'',startZone:get(r,'start_zone','zona_origen'),endZone:get(r,'end_zone','zona_destino'),
   phase:get(r,'phase','fase_vc')||'',attackTempo:get(r,'attack_tempo','tempo_ataque')||'',createdAt:get(r,'created_at')||time,
   scoutMs:num(get(r,'scout_ms','tiempo_scout'))||0,videoTime:num(get(r,'video_seconds','video_time')),videoSource:get(r,'video_source')};
  if(!has('team','equipo_accion')&&parts?.team)action.team=parts.team;
  rally.rows.push(action);accepted++;m.rows++;
 }
 if(accepted===0)throw Error('No se ha reconocido ninguna acción válida. Verifica que sea un CSV de acciones, no de estadísticas.');
 const converted=[];
 for(const m of matches.values()){
  const sets=[];for(const [sNo,rMap] of [...m.sets.entries()].sort((a,b)=>a[0]-b[0])){
   let prev={us:0,opponent:0};const rallies=[];
   for(const [rNo,r] of [...rMap.entries()].sort((a,b)=>a[0]-b[0])){
    const before=r.before||{...prev},after=r.after||{...before};
    const dUs=after.us-before.us,dOp=after.opponent-before.opponent;
    if(!(dUs===1&&dOp===0)&&!(dUs===0&&dOp===1))unknownWinners++;
    const winner=(dOp===1&&dUs===0)?'opponent':'ours';
    rallies.push({id:uniqueId()+rNo,setNumber:sNo,servingBefore:r.serving||'ours',rotationBefore:r.rot,opponentRotationBefore:r.oppRot,
     scoreBefore:before,scoreAfter:after,winner,actions:r.rows,startedAt:time,endedAt:time});
    prev=after;
   }
   sets.push({number:sNo,scoreUs:prev.us,scoreOpponent:prev.opponent,finished:false,winner:null,rallies,startedAt:time});
  }
  converted.push({id:uniqueId(),date:m.date,opponent:m.opponent,competition:m.competition,status:'finished',currentSet:sets.at(-1)?.number||1,sets,createdAt:time,updatedAt:time,liveRally:{id:uniqueId(),actions:[],startedAt:time},_csvSourceName:name,_csvSourceMatchId:m.sourceId});
 }
 return {matches:converted,info:{file:name,delimiter,rows:rows.length-1,actions:accepted,rejected,knownScores,unknownWinners,completeScores:unknownWinners===0}};
}
function bind(){
 const bar=document.getElementById('vc1527-bar');
 if(!bar||document.getElementById('vc1528-csv-open'))return;
 const trigger=document.createElement('button');trigger.id='vc1528-csv-open';trigger.className='primary';trigger.type='button';trigger.textContent='Recuperar desde CSV';
 const input=document.createElement('input');input.id='vc1528-csv-file';input.type='file';input.accept='.csv,text/csv';input.hidden=true;
 trigger.onclick=()=>input.click();bar.append(trigger,input);
 input.onchange=async()=>{
  const f=input.files?.[0];if(!f)return;
  try{if(f.size>20*1024*1024)throw Error('Tamaño máximo: 20 MB');const text=await f.text();const parsed=build(text,f.name);preview(parsed)}
  catch(err){alert('No se puede recuperar este CSV: '+String(err?.message||err))}
  finally{input.value=''}
 };
}
let prepared=null,importing=false;
function preview(data){
 prepared=data;let target=document.getElementById('vc1528-preview');
 if(!target){target=document.createElement('div');target.id='vc1528-preview';target.style.cssText='margin:12px 16px;padding:13px;border:1px solid #d4e0e9;border-radius:9px;background:#f4f8fb;font:13px Arial';document.getElementById('vc1527-body')?.before(target)}
 const i=data.info;
 target.innerHTML='';
 const title=document.createElement('strong');title.textContent='Vista previa: '+i.file;
 const summary=document.createElement('p');summary.textContent=`${data.matches.length} partido(s), ${i.actions} acciones, ${i.rejected} filas omitidas. Separador: ${i.delimiter===';'?'punto y coma':'coma'}.`;
 const warning=document.createElement('p');warning.style.color='#875416';warning.textContent=i.completeScores?'Se han podido identificar los ganadores de los rallies a partir de las puntuaciones. Revisa igualmente el resultado.':`Advertencia: ${i.unknownWinners} rally(s) sin marcador suficiente para deducir el ganador. Se importarán las acciones y se dejará el resultado pendiente de revisión; el CSV no contiene alineaciones ni sustituciones completas.`;
 const listing=document.createElement('ul');for(const m of data.matches){const x=document.createElement('li');x.textContent=`${m.date} · ${m.opponent} · ${m.sets.length} sets · ${m.sets.reduce((n,s)=>n+s.rallies.reduce((a,r)=>a+r.actions.length,0),0)} acciones`;listing.append(x)}
 const confirm=document.createElement('button');confirm.type='button';confirm.className='primary';confirm.textContent='Importar como nuevos scoutings al equipo seleccionado';confirm.onclick=()=>void commit();
 const cancel=document.createElement('button');cancel.type='button';cancel.className='ghost';cancel.textContent='Cancelar';cancel.style.marginLeft='8px';cancel.onclick=()=>{prepared=null;target.remove()};
 target.append(title,summary,warning,listing,confirm,cancel);
}
async function commit(){
 if(importing||!prepared)return;
 const api=window.VC_MANAGE_SCOUTS_1527;
 if(!api?.importCSVMatches)throw Error('Gestión de scoutings no disponible');
 const team=document.getElementById('vc1527-team')?.value;
 if(!team)return alert('Selecciona un equipo antes de importar');
 if(!confirm(`¿Importar ${prepared.matches.length} partido(s) al equipo ${team}? No se modificará ningún partido existente.`))return;
 importing=true;
 try{
  const count=await api.importCSVMatches(team,prepared.matches);
  document.getElementById('vc1528-preview')?.remove();prepared=null;
  await api.refresh?.();alert(`${count} scouting(s) importados como registros nuevos. Revisa puntuación y alineaciones antes de utilizar sus estadísticas.`);
 }catch(e){alert('Importación no completada: '+String(e?.message||e))}
 finally{importing=false}
}
const legacyOpen=()=>{
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(bind,0),{once:true});else setTimeout(bind,0);
};
legacyOpen();
const observer=new MutationObserver(()=>{if(document.getElementById('vc1527-bar')&&!document.getElementById('vc1528-csv-open'))bind()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>observer.observe(document.body,{childList:true,subtree:true}),{once:true});
else observer.observe(document.body,{childList:true,subtree:true});
window.VC_CSV_SCOUT_RECOVERY_1528={version:'15.2.8',parse:build};
})();

