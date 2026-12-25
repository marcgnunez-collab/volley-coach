/* Volley Coach V19.3.20 - Compatibility & Final Audit.
 * Structured DVW inspection and historical projection. The converter is pure;
 * persistence belongs exclusively to the protected exchange writer.
 */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC_COMPAT_AUDIT_19320=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='21.6.0',MAX_DVW=8*1024*1024,MAX_LINES=120000;
 const arr=x=>Array.isArray(x)?x:[];
 const str=x=>String(x??'').trim();
 const esc=x=>str(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const EVALS=new Set(['#','+','!','-','/','=']);
 const SKILLS=new Set(['S','R','E','A','B','D','F','C']);
 const zone=x=>x===null||x===undefined||str(x)===''?true:/^Z?[1-9][A-D]?$/i.test(str(x));
 // The normalized main code is team + jersey + skill + type + evaluation.
 // Short historical codes without type are accepted, but no type is inferred.
 function parseDVWCode(raw){
  const code=str(raw),base={code,kind:'unknown',side:null,player:null,skill:null,skillType:null,evaluation:null,suffix:null,homeScore:null,awayScore:null,rotation:null};
  const side=c=>c==='*'?'home':'away';
  let m=code.match(/^([*a])p\s*(\d{1,3}):(\d{1,3})(?:~*)$/);
  if(m)return {...base,kind:'point',side:side(m[1]),homeScore:Number(m[2]),awayScore:Number(m[3])};
  m=code.match(/^([*a])z([1-6])(?:>LUp)?(?:~*)$/i);
  if(m)return {...base,kind:'rotation',side:side(m[1].toLowerCase()),rotation:Number(m[2])};
  m=code.match(/^([*a])(\d{1,2})([SREABDF])([A-Z~]?)([#+!\-/=])(.*)$/);
  if(m&&Number(m[2])>0)return {...base,kind:'contact',side:side(m[1]),player:Number(m[2]),skill:m[3],skillType:m[4]&&m[4]!=='~'?m[4]:null,evaluation:m[5],suffix:m[6]};
  // DV4 «$$» = unknown player (e.g. an unattributed block): a contact with no dorsal.
  m=code.match(/^([*a])\$\$([SREABDF])([A-Z~]?)([#+!\-/=])(.*)$/);
  if(m)return {...base,kind:'contact',side:side(m[1]),player:null,unknownPlayer:true,skill:m[2],skillType:m[3]&&m[3]!=='~'?m[3]:null,evaluation:m[4],suffix:m[5]};
  if(/^([*a])\d{1,2}[SREABDFC]/.test(code))return {...base,kind:'incomplete',side:side(code[0])};
  if(/^\*\*[1-5]set(?:~*)$/i.test(code))return {...base,kind:'administrative'};
  m=code.match(/^([*a])c(\d{2}):(\d{2})(?:~*)$/);
  if(m&&Number(m[2])>0&&Number(m[3])>0&&m[2]!==m[3])return {...base,kind:'administrative',side:side(m[1]),event:'substitution',outPlayer:Number(m[2]),inPlayer:Number(m[3])};
  m=code.match(/^([*a])\$\$&H([#=])(?:~*)$/);
  if(m)return {...base,kind:'administrative',side:side(m[1]),event:'unattributed-point-effect',evaluation:m[2]};
  if(/^[*a][PpzT]/.test(code))return {...base,kind:'administrative',side:side(code[0])};
  return base;
 }
 function parseDVW(input){
  // Legacy text exports may end with a single C-string terminator.
  // Strip only this exact suffix; embedded NUL or repeated NUL is invalid.
  const source=String(input??'');
  const text=source.endsWith('\0')?source.slice(0,-1):source;
  if(source.length>MAX_DVW)throw Error('Archivo demasiado grande para inspección DVW (8 MB).');
  if(text.includes('\0'))throw Error('Contenido binario: no corresponde a un DVW de texto reconocido.');
  const lines=text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/);
  if(lines.length>MAX_LINES)throw Error('Demasiadas líneas para inspección segura.');
  const sections=Object.create(null),records=[];let current='';
  for(const [i,line] of lines.entries()){
   const tag=line.trim().match(/^\[([\w-]{1,55})\]$/);
   if(tag){current=tag[1].toUpperCase();if(!sections[current])sections[current]=[];continue;}
   if(current&&line.trim()){
    sections[current].push(line);
    if(current==='3SCOUT')records.push({line:i+1,...parseDVWCode(line.split(';',1)[0]),raw:line});
   }
  }
  if(!sections['3DATAVOLLEYSCOUT']||!sections['3MATCH']||!sections['3TEAMS']){
   throw Error('No se reconocen las secciones mínimas [3DATAVOLLEYSCOUT], [3MATCH] y [3TEAMS].');
  }
  return {sections,records};
 }
 function summarizeDVW(parsed){
  const {sections,records}=parsed;
  const teams=arr(sections['3TEAMS']).slice(0,2).map(row=>str(row.split(';')[1])).filter(Boolean);
  const counts={contact:0,point:0,rotation:0,administrative:0,incomplete:0,unknown:0};
  const bySkill=Object.fromEntries(['S','R','E','A','B','D','F'].map(k=>[k,{home:0,away:0}]));
  for(const r of records){counts[r.kind]++;if(r.kind==='contact')bySkill[r.skill][r.side]++;}
  const warnings=[];
  if(!records.length)warnings.push('No se ha encontrado la sección [3SCOUT] con contactos.');
  if(teams.length<2)warnings.push('Falta el nombre de uno o ambos equipos.');
  if(counts.unknown+counts.incomplete)warnings.push(`${counts.unknown+counts.incomplete} líneas no convertidas: se conservan íntegras.`);
  return {format:'dvw',version:VERSION,sections:Object.keys(sections),teams,scoutLines:records.length,
   recognizedContacts:counts.contact,unclassified:counts.unknown+counts.incomplete,counts,bySkill,
   codesSample:records.slice(0,12).map(r=>r.code),warnings,readOnly:true,importable:false,
   note:'Lectura estructurada; puntos y rotaciones explícitos. No reconstruye sets, alineaciones, vídeo ni partidos VC.'};
 }
 function inspectDVW(input){return summarizeDVW(parseDVW(input));}
 function dvwCSV(parsed,csvRows){
  if(typeof csvRows!=='function')throw Error('Exportador CSV seguro no disponible.');
  return csvRows([['source_line','kind','side','player_number','skill','skill_type','evaluation','home_score','away_score','rotation','original_code','unmapped_suffix','original_row'],
   ...parsed.records.map(r=>[r.line,r.kind,r.side,r.player,r.skill,r.skillType,r.evaluation,r.homeScore,r.awayScore,r.rotation,r.code,r.suffix,r.raw])]);
 }
 // DVW 2.0 positional columns, as documented by OpenVolley readers.
 // Unknown or absent fields stay null. Never use a scout-clock value as video time.
 const field=v=>{const s=str(v);return !s||/^(?:~+|\*+|-1|-1-1)$/u.test(s)?null:s;};
 const integer=(v,min,max)=>{const s=field(v);return s!==null&&/^\d+$/.test(s)&&Number(s)>=min&&Number(s)<=max?Number(s):null;};
 const number=(v,min,max)=>{const s=field(v);return s!==null&&/^\d+(?:\.\d+)?$/.test(s)&&Number(s)>=min&&Number(s)<=max?Number(s):null;};
 function dvwRow(record){
  const f=record.raw.split(';'),code=record.code;
  const lineup=(start)=>Array.from({length:6},(_,i)=>integer(f[start+i],1,99));
  const full=record.kind==='contact'&&/^([*a])(?:\d{2}|\$\$)[SREABDF][A-Z~][#+!\-/=]/.test(code)&&code.length>=12;
  const token=full&&/^[A-Z0-9]{2}$/.test(code.slice(6,8))?code.slice(6,8):null;
  const z=v=>/^[1-9]$/.test(v||'')?v:null;
  // End-set rows can carry the NEXT set number in column 8. The
  // explicit marker names the completed set; preserve the raw column.
  const ended=code.match(/^\*\*([1-5])set(?:~*)$/i);
  return {...record,set:ended?Number(ended[1]):integer(f[8],1,5),pointPhase:field(f[1]),attackPhase:field(f[2]),
   clock:field(f[7]),homeSetterPosition:integer(f[9],1,6),awaySetterPosition:integer(f[10],1,6),
   videoFileNumber:integer(f[11],1,9999),videoTime:number(f[12],0,1e8),
   homeLineup:f.length>=26?lineup(14):null,awayLineup:f.length>=26?lineup(20):null,
   coordinates:{start:field(f[4]),middle:field(f[5]),end:field(f[6])},
   attackCode:full&&record.skill==='A'?token:null,setterCall:full&&record.skill==='E'?token:null,
   setType:full&&record.skill==='E'&&/^[FCBPS]$/.test(code[8])?code[8]:null,
   startZone:full?z(code[9]):null,endZone:full?z(code[10]):null,endSubzone:full&&/^[A-D]$/.test(code[11])?code[11]:null};
 }
 function dvwDetails(parsed){
  const sections=parsed.sections,records=parsed.records.map(dvwRow);
  const teams=arr(sections['3TEAMS']).slice(0,2).map((raw,i)=>({side:i?'away':'home',id:field(raw.split(';')[0]),name:field(raw.split(';')[1]),raw}));
  const players=['H','V'].flatMap((key,i)=>arr(sections['3PLAYERS-'+key]).map(raw=>{
   const f=raw.split(';');return {side:i?'away':'home',number:integer(f[1],1,99),id:field(f[8]),surname:field(f[9]),name:field(f[10]),nickname:field(f[11]),role:field(f[12]),startingPositions:Array.from({length:5},(_,i)=>integer(f[3+i],1,6)),raw};
  }));
  const videos=arr(sections['3VIDEO']).map(raw=>{const m=raw.match(/^Camera(\d+)=(.*)$/i);return {camera:m?integer(m[1],0,9999):null,reference:m?field(m[2]):null,raw};});
  const catalogs={attacks:arr(sections['3ATTACKCOMBINATION']).map(raw=>({code:field(raw.split(';')[0]),description:field(raw.split(';')[4]),raw})),calls:arr(sections['3SETTERCALL']).map(raw=>({code:field(raw.split(';')[0]),raw}))};
  // Only consecutive records with an explicit equal set can be grouped. A point
  // closes the segment; gaps, a set boundary or a new set cannot inherit a winner.
  const segments=[];let pending=[],active=null,lastScore=null,lastSet=null;
  function flush(point=null){
   if(!pending.length)return;
   const score=point?{home:point.homeScore,away:point.awayScore}:null;
   let scoreConsistent=null;
   if(point&&lastScore&&lastSet===active){scoreConsistent=score.home-lastScore.home===(point.side==='home'?1:0)&&score.away-lastScore.away===(point.side==='away'?1:0);}
   segments.push({set:active,firstLine:pending[0].line,lastLine:pending.at(-1).line,lines:pending.map(r=>r.line),contacts:pending.filter(r=>r.kind==='contact').length,winner:point?.side??null,scoreAfter:score,scoreConsistent,complete:!!point});
   if(point){lastScore=score;lastSet=active;}else{lastScore=null;lastSet=null;}
   pending=[];
  }
  for(const r of records){
   if(r.set===null||/^\*\*[1-5]set(?:~*)$/i.test(r.code)){flush();active=null;lastScore=null;lastSet=null;continue;}
   if(r.set!==active){flush();active=r.set;lastScore=null;lastSet=null;}
   pending.push(r);if(r.kind==='point')flush(r);
  }flush();
  const sets=[...new Set(records.map(r=>r.set).filter(x=>x!==null))].sort((a,b)=>a-b).map(set=>{
   const rows=records.filter(r=>r.set===set),groups=segments.filter(r=>r.set===set);
   return {set,contacts:rows.filter(r=>r.kind==='contact').length,explicitPoints:rows.filter(r=>r.kind==='point').length,segments:groups.length,unclosed:groups.filter(r=>!r.complete).length,lastExplicitScore:groups.filter(r=>r.complete).at(-1)?.scoreAfter??null};
  });
  const coverage={contacts:records.filter(r=>r.kind==='contact').length,withSet:records.filter(r=>r.kind==='contact'&&r.set!==null).length,withVideo:records.filter(r=>r.kind==='contact'&&r.videoTime!==null&&r.videoFileNumber!==null).length,withLineups:records.filter(r=>r.kind==='contact'&&[r.homeLineup,r.awayLineup].every(l=>l&&l.every(n=>n!==null)&&new Set(l).size===6)).length,unassignedRows:records.filter(r=>r.set===null).length,scoreWarnings:segments.filter(s=>s.scoreConsistent===false).length};
  return {format:'vc-dvw-exchange/2',readOnly:true,importable:false,teams,players,videos,catalogs,sets,segments,coverage,records,sections};
 }
 // Native historical projection. Pure: no club roster writes, clocks, network or storage.
 // Only complete, explicitly scored sets can enter the native archive.
 function nativeDVW(parsed,ownSide,dateOrder){
  if(!['home','away'].includes(ownSide))throw Error('Selecciona el equipo analizado (local o visitante).');
  const d=dvwDetails(parsed), warnings=[],failures=[];
  if(d.coverage.contacts>5000||d.records.length>15000)throw Error('El DVW excede el límite de conversión nativa; puede inspeccionarse sin importar.');
  const own=ownSide==='home',other=own?'away':'home',team=s=>s===ownSide?'ours':'opponent';
  const meta=arr(parsed.sections['3MATCH'])[0]?.split(';')||[];
  const rawDate=str(meta[0]),dateParts=rawDate.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/),yearFirst=rawDate.match(/^(\d{4})[/.\-](\d{1,2})[/.\-](\d{1,2})$/);
  let iso=null;
  if(yearFirst)iso=`${yearFirst[1]}-${yearFirst[2].padStart(2,'0')}-${yearFirst[3].padStart(2,'0')}`;
  else if(dateParts){
   const [,a,b,y]=dateParts,ambiguous=+a<=12&&+b<=12&&+a!==+b;
   if(ambiguous&&!['DMY','MDY'].includes(dateOrder))throw Error(`Fecha ambigua (${rawDate}): selecciona DD/MM/AAAA o MM/DD/AAAA.`);
   const mdy=+b>12||(ambiguous&&dateOrder==='MDY');
   iso=`${y}-${(mdy?a:b).padStart(2,'0')}-${(mdy?b:a).padStart(2,'0')}`;
  }
  if(!iso||!Number.isFinite(Date.parse(iso+'T00:00:00Z'))||new Date(iso+'T00:00:00Z').toISOString().slice(0,10)!==iso)throw Error('Fecha DVW ausente o inválida.');
  if(d.teams.length!==2||d.teams.some(t=>!t.name))throw Error('Se requieren dos equipos identificados.');
  const keyText=JSON.stringify([parsed.sections['3MATCH'],parsed.sections['3TEAMS'],parsed.sections['3SET'],parsed.sections['3PLAYERS-H'],parsed.sections['3PLAYERS-V'],parsed.sections['3ATTACKCOMBINATION'],parsed.sections['3SETTERCALL'],parsed.sections['3VIDEO'],d.records.map(r=>r.raw)]);
  // Two independent 32-bit accumulators, 48-bit numeric match identity; the
  // full fingerprint is stored separately so edited copies remain detectable.
  let h=2166136261,g=0x9e3779b9;for(let i=0;i<keyText.length;i++){const c=keyText.charCodeAt(i);h=Math.imul(h^c,16777619);g=Math.imul(g^c,2246822519);}
  const fingerprint=(h>>>0).toString(16).padStart(8,'0')+(g>>>0).toString(16).padStart(8,'0')+':'+keyText.length;
  const id=3000000000000000+(h>>>0)*65536+((g>>>0)&65535),stamp=iso+'T00:00:00.000Z';
  // Historical identities deliberately cannot be mistaken for ordinary roster
  // IDs. Dorsal alone is not sufficient evidence for linking a club athlete.
  const historicalId=n=>4000000000000000+((h>>>0)*1024+((g>>>0)&1023))*100+n;
  const lookup=new Map();for(const p of d.players){if(!p.number)continue;const k=p.side+':'+p.number;if(lookup.has(k))failures.push('Dorsal duplicado: '+k);lookup.set(k,p);}
  const person=(s,n)=>lookup.get(s+':'+n),name=(s,n)=>{const p=person(s,n);return [p?.name,p?.surname].filter(Boolean).join(' ')||`Jugador ${n}`;};
  const label=(s,n)=>n?`#${n} · ${name(s,n)}`:'';
  const lineups=r=>{const a=own?r.homeLineup:r.awayLineup,b=own?r.awayLineup:r.homeLineup;return {ours:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),a?.[i]?historicalId(a[i]):null])),opponent:Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),label(other,b?.[i])]))};};
  const score=(h,a)=>own?{us:h,opponent:a}:{us:a,opponent:h};
  const rots=r=>({rotationBefore:own?r.homeSetterPosition:r.awaySetterPosition,opponentRotationBefore:own?r.awaySetterPosition:r.homeSetterPosition});
  const declared=arr(parsed.sections['3SET']).map(raw=>{const f=raw.split(';'),m=str(f[4]).match(/^(\d+)\s*-\s*(\d+)$/);return /^true$/i.test(f[0])&&m?{home:+m[1],away:+m[2]}:null;});
  const sets=[],events=[],unmapped=d.records.filter(r=>r.kind==='unknown'||r.kind==='incomplete');let seq=0,converted=0,videoRefs=0,missingLineups=0,missingPlayers=0;
  const nextId=()=>id+(++seq);
  const ended=new Set(d.records.filter(r=>/^\*\*[1-5]set(?:~*)$/i.test(r.code)).map(r=>r.set));
  if(unmapped.length)warnings.push(`${unmapped.length} registros sin interpretación; se conservan en el origen, no se cuentan como acciones.`);
  if(d.records.some(r=>r.set===null&&['contact','point'].includes(r.kind)))failures.push('Existen contactos o puntos sin set explícito.');
  for(const s of d.sets){
   const n=s.set,rows=d.records.filter(r=>r.set===n);let before=score(0,0),pending=[],lastWinner=null;const rallies=[];
   for(const r of rows){
    if(r.kind==='contact'){pending.push(r);continue;}
    if(r.event==='substitution'||/^[*a]T(?:~*)$/.test(r.code)){
     const isSub=r.event==='substitution',t=team(r.side),out=r.outPlayer,incoming=r.inPlayer;
     events.push({id:nextId(),type:isSub?'substitution':t==='ours'?'timeout_ours':'timeout_opponent',team:t,setNumber:n,scoreUs:before.us,scoreOpponent:before.opponent,outPlayerId:isSub&&t==='ours'?historicalId(out):null,inPlayerId:isSub&&t==='ours'?historicalId(incoming):null,outLabel:isSub?label(r.side,out):'',inLabel:isSub?label(r.side,incoming):'',createdAt:stamp,videoTime:null,dvSourceLine:r.line,dvVideoTime:r.videoTime});continue;
    }
    if(r.kind!=='point')continue;
    const after=score(r.homeScore,r.awayScore),winner=team(r.side);
    if(after.us-before.us!==(winner==='ours'?1:0)||after.opponent-before.opponent!==(winner==='opponent'?1:0))failures.push(`Set ${n}, línea ${r.line}: discontinuidad del marcador.`);
    const first=pending[0]||r,serve=pending.find(a=>a.skill==='S'),serving=serve?team(serve.side):lastWinner;
    if(!serving)failures.push(`Set ${n}, línea ${r.line}: saque inicial no identificado.`);
    if(lastWinner&&serve&&serving!==lastWinner)failures.push(`Set ${n}, línea ${r.line}: saque incompatible con punto anterior.`);
    const rotation=rots(first);if(!rotation.rotationBefore||!rotation.opponentRotationBefore)failures.push(`Set ${n}, línea ${r.line}: rotación no identificada.`);
    const lineup=lineups(first);if(!first.homeLineup?.every(Boolean)||!first.awayLineup?.every(Boolean))missingLineups++;
    const rid=nextId(),actions=pending.map((a,i)=>{const t=team(a.side),aid=nextId();converted++;if(a.videoTime!==null)videoRefs++;if(!a.unknownPlayer&&!person(a.side,a.player))missingPlayers++;const who=a.unknownPlayer?'$$':a.player;
     const phase=serving?(t===serving?'K2':'K1'):'';
     const isServe=a.skill==='S'||a.skill==='R';
     return {id:aid,uid:`dvw_${id}_${aid}`,seq:i+1,team:t,playerId:t==='ours'&&!a.unknownPlayer?historicalId(a.player):null,playerLabel:t==='opponent'&&!a.unknownPlayer?label(a.side,a.player):'',playerNameSnapshot:a.unknownPlayer?'Jugador desconocido':name(a.side,a.player),playerNumberSnapshot:a.player,...(a.unknownPlayer?{dvUnknownPlayer:true}:{}),skill:a.skill,evaluation:a.evaluation,code:`${t==='opponent'?'R':''}${who}${a.skill}${a.evaluation}`,phase,rotation:rotation.rotationBefore,opponentRotation:rotation.opponentRotationBefore,startZone:a.startZone?'Z'+a.startZone:'',endZone:a.endZone?'Z'+a.endZone+(a.endSubzone||''):'',dvStartZone:a.startZone||'',dvEndZone:a.endZone||'',dvEndSubzone:a.endSubzone||'',dvInputCode:a.code,dvHitType:a.skillType||'',dvSourceActionId:null,dvPointPhase:t===serving?'Breakpoint':'Sideout',dvAttackPhase:a.skill==='A'?({r:'Reception',p:'Transition breakpoint',s:'Transition sideout'}[a.attackPhase]||''):'',dvRawPointPhase:a.pointPhase,dvRawAttackPhase:a.attackPhase,attackCode:a.attackCode||'',setterCall:a.setterCall||'',dvSetType:a.setType||'',attackTempo:a.skill==='A'?a.skillType||'':'',setTempo:a.skill==='E'?a.skillType||'':'',serveType:isServe?({H:'F',M:'JF',Q:'JP'}[a.skillType]||''):'',createdAt:stamp,scoutMs:0,videoTime:null,videoAction:null,dvVideoTime:a.videoTime,dvVideoFileNumber:a.videoFileNumber,dvCoordinates:a.coordinates,dvClock:a.clock,dvSourceLine:a.line};
    });
    rallies.push({id:rid,setNumber:n,servingBefore:serving,...rotation,lineupBefore:lineup,baseLineupBefore:lineup,scoreBefore:before,scoreAfter:after,winner,actions,startedAt:stamp,endedAt:stamp,scoutStartMs:0,scoutEndMs:0,videoStart:null,videoEnd:null,dvSourceLine:r.line});
    before=after;lastWinner=winner;pending=[];
   }
   if(pending.length)failures.push(`Set ${n}: ${pending.length} contactos sin punto de cierre.`);
   const expected=declared[n-1];if(!rallies.length||!ended.has(n)||!expected||JSON.stringify(score(expected.home,expected.away))!==JSON.stringify(before)||Math.abs(before.us-before.opponent)<2)failures.push(`Set ${n}: cierre o parcial declarado incompatible.`);
   sets.push({number:n,scoreUs:before.us,scoreOpponent:before.opponent,finished:true,winner:before.us>before.opponent?'ours':'opponent',rallies,startedAt:stamp,endedAt:stamp});
  }
  if(!sets.length||sets.some((s,i)=>s.number!==i+1)||declared.filter(Boolean).length!==sets.length)failures.push('Secuencia de sets incompleta.');
  const wins=sets.filter(s=>s.winner==='ours').length,losses=sets.length-wins;
  const declaredWins=d.teams.map(t=>integer(t.raw.split(';')[2],0,5));
  if(declaredWins[own?0:1]!==wins||declaredWins[own?1:0]!==losses||wins===losses||Math.max(wins,losses)<2)failures.push('Resultado de partido incompatible con la cabecera.');
  if(converted!==d.coverage.contacts)failures.push('No se han convertido todos los contactos reconocidos.');
  if(!converted)failures.push('No hay contactos importables.');
  if(failures.length)throw Error(`DVW no importable: ${[...new Set(failures)].slice(0,8).join(' ')}`);
  if(missingLineups)warnings.push(`${missingLineups} rallies con alineación incompleta.`);
  if(missingPlayers)warnings.push(`${missingPlayers} contactos con dorsal sin ficha; se conserva el dorsal.`);
  if(videoRefs)warnings.push(`${videoRefs} referencias de vídeo conservadas; requieren vincular el archivo antes de reproducir.`);
  const last=sets.at(-1),lastR=last.rallies.at(-1),ownTeam=d.teams[own?0:1],rival=d.teams[own?1:0];
  const match={id,date:iso,opponent:rival.name,competition:str(meta[3]),status:'finished',currentSet:last.number,servingTeam:lastR.winner,rotationNo:lastR.rotationBefore,opponentRotationNo:lastR.opponentRotationBefore,lineup:lastR.lineupBefore,baseLineup:lastR.lineupBefore,sets,events,liveRally:{id:nextId(),actions:[],startedAt:stamp,scoutStartMs:0},createdAt:stamp,updatedAt:stamp,endedAt:stamp,clockStartedAt:stamp,clockAccumulatedMs:0,dvImport:{sourceDate:rawDate,schema:'vc-dvw-native/1',fingerprint,ownSide,ownTeam:ownTeam.name,teams:d.teams,players:d.players,nativeRoster:d.players.filter(p=>p.side===ownSide&&p.number).map(p=>({id:historicalId(p.number),number:p.number,name:name(p.side,p.number),dvRole:p.role})),catalogs:d.catalogs,videos:d.videos,unmapped:unmapped.map(r=>({line:r.line,code:r.code})),sourceSections:parsed.sections,warnings}};
  if(JSON.stringify(match).length>1750000)throw Error('El partido convertido supera el tamaño seguro de importación local; se conserva la opción de inspección.');
  return {match,warnings,contacts:converted,rallies:sets.reduce((n,s)=>n+s.rallies.length,0),sets:sets.map(s=>`${s.scoreUs}-${s.scoreOpponent}`),events:events.length};
 }
 function dvwDetailedCSV(details,csvRows){
  if(typeof csvRows!=='function')throw Error('Exportador CSV seguro no disponible.');
  const header=['line','set','kind','side','player','skill','skill_type','evaluation','attack_code','setter_call','set_type','start_zone','end_zone','end_subzone','home_setter_position','away_setter_position','video_file_number','video_time','home_score','away_score',...Array.from({length:6},(_,i)=>'home_p'+(i+1)),...Array.from({length:6},(_,i)=>'away_p'+(i+1)),'original_code','original_row'];
  return csvRows([header,...details.records.map(r=>[r.line,r.set,r.kind,r.side,r.player,r.skill,r.skillType,r.evaluation,r.attackCode,r.setterCall,r.setType,r.startZone,r.endZone,r.endSubzone,r.homeSetterPosition,r.awaySetterPosition,r.videoFileNumber,r.videoTime,r.homeScore,r.awayScore,...(r.homeLineup||Array(6).fill(null)),...(r.awayLineup||Array(6).fill(null)),r.code,r.raw])]);
 }
 function matchDVProjection(match){
  // Export explicit native metadata without guessing the home/away mapping or
  // forcing the Volley Coach grade/tempo vocabulary into a foreign code.
  const records=[],rallies=[];
  const copy=v=>v==null?null:JSON.parse(JSON.stringify(v));
  for(const [si,s] of arr(match?.sets).entries())for(const [ri,r] of arr(s?.rallies).entries()){
   rallies.push({set:s.number??si+1,rally:ri+1,id:r?.id??null,winner:r?.winner??null,scoreBefore:copy(r?.scoreBefore),scoreAfter:copy(r?.scoreAfter),rotationBefore:r?.rotationBefore??null,opponentRotationBefore:r?.opponentRotationBefore??null,lineupBefore:copy(r?.lineupBefore)});
   for(const a of arr(r?.actions)){
   if(!a)continue;
   records.push({set:s.number??si+1,rally:ri+1,side:a.team??null,player:a.playerNumberSnapshot??null,skill:a.skill??null,evaluation:a.evaluation??null,
    attackCode:a.attackCode??null,setterCall:a.setterCall??null,tempo:a.attackTempo||a.setTempo||null,setType:a.dvSetType??null,
    startZone:a.dvStartZone||a.startZone||null,endZone:a.dvEndZone||a.endZone||null,endSubzone:a.dvEndSubzone||null,endCone:a.dvEndCone??a.endCone??null,code:a.code??null,dvInputCode:a.dvInputCode??null,dvHitType:a.dvHitType??null,videoTime:a.videoTime??null,videoExactTime:a.videoExactTime??null,videoSourceKey:a.videoSourceKey??null,videoSource:a.videoSource??null,scoutMs:a.scoutMs??null,dvVideoTime:a.dvVideoTime??null,dvVideoFileNumber:a.dvVideoFileNumber??null,dvCoordinates:copy(a.dvCoordinates)});
  }}
  return {format:'vc-dv-metadata/2',matchId:match?.id??null,opponent:match?.opponent??null,records,rallies,readOnly:true};
 }
 function inspectExchange(input){
  const data=typeof input==='string'?JSON.parse(input):input;
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('La copia debe ser un objeto JSON.');
  const isVcx=data.type==='volley-coach-exchange',isBackup=!!data.match||Array.isArray(data.matches);
  if(!isVcx&&!isBackup)throw Error('El JSON no es un intercambio VCX ni una copia de scouting reconocida.');
  const matches=arr(data.matches).length?data.matches:data.match?[data.match]:[];
  if(matches.length>5000)throw Error('La copia supera el límite de auditoría de partidos.');
  return {format:isVcx?'vcx':'json',matchCount:matches.length,scheme:str(data.schema)||null,
   matches:matches.slice(0,500).map(x=>({id:str(x?.id),sets:arr(x?.sets).length,opponent:str(x?.opponent)})),
   warnings:matches.length>500?['Solo se muestran los primeros 500 partidos del archivo.']:[],
   readOnly:true,importable:'requiere el importador existente y su validación de seguridad'};
 }
 function inspectCSV(text){
  const lines=String(text||'').replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);
  if(lines.length>MAX_LINES)throw Error('Demasiadas líneas para previsualizar el CSV.');
  const header=str(lines[0]||'');
  const delim=(header.match(/;/g)||[]).length>(header.match(/,/g)||[]).length?';':',';
  // The header is enough for a safe coverage inspection; never pretend this is a full CSV parser.
  const names=header.split(delim).map(x=>x.replace(/^"|"$/g,'').trim());
  const structured=['match_id','set','rally','skill','evaluation'].every(k=>names.includes(k));
  return {format:'csv',delimiter:delim,estimatedRows:Math.max(0,lines.length-1),columns:names.slice(0,70),
   structured,readOnly:true,importable:false,
   warnings:structured?['El CSV de acciones permite análisis, pero no recupera un partido completo en Volley Coach.']:['Columnas insuficientes para identificar un CSV de acciones Volley Coach.']};
 }
 function auditMatch(match){
  if(!match||typeof match!=='object')return {present:false,sets:0,rallies:0,contacts:0,issues:[{kind:'missing-match',detail:'No hay scouting seleccionado'}],coverage:{}};
  const issues=[],counters={sets:0,rallies:0,contacts:0,closed:0,unknownWinner:0,unknownServe:0,missingPlayer:0,missingEvaluation:0,invalidZone:0,missingVideo:0,duplicateAction:0};
  const bySkill=Object.fromEntries([...SKILLS].map(k=>[k,0]));
  const seenSet=new Set();
  for(const [si,set] of arr(match.sets).entries()){
   if(!set)continue;counters.sets++;
   const setId=str(set.number||si+1);
   if(seenSet.has(setId))issues.push({kind:'duplicate-set',detail:`Set ${setId} repetido`});seenSet.add(setId);
   const rallyIDs=new Set();
   for(const [ri,r] of arr(set.rallies).entries()){
    if(!r)continue;counters.rallies++;
    if(str(r.id)){if(rallyIDs.has(str(r.id)))issues.push({kind:'duplicate-rally',detail:`Set ${setId}, rally ${ri+1}: ID repetido`});rallyIDs.add(str(r.id));}
    if(r.winner==='ours'||r.winner==='opponent')counters.closed++;else counters.unknownWinner++;
    if(!['ours','opponent'].includes(r.servingBefore))counters.unknownServe++;
    const ids=new Set();
    for(const [ai,a] of arr(r.actions).entries()){
     if(!a)continue;counters.contacts++;
     if(!str(a.playerId||a.playerNameSnapshot||a.playerLabel||a.playerNumberSnapshot))counters.missingPlayer++;
     if(!EVALS.has(str(a.evaluation)))counters.missingEvaluation++;
     for(const field of ['startZone','endZone','contactZone','setTarget'])if(!zone(a[field]))counters.invalidZone++;
     if(str(a.id)){if(ids.has(str(a.id)))counters.duplicateAction++;ids.add(str(a.id));}
     if(SKILLS.has(str(a.skill).toUpperCase()))bySkill[str(a.skill).toUpperCase()]++;
    }
   }
  }
  if(counters.unknownWinner)issues.push({kind:'unknown-winner',detail:`${counters.unknownWinner} rallies sin ganador explícito`});
  if(counters.unknownServe)issues.push({kind:'unknown-serve',detail:`${counters.unknownServe} rallies sin saque explícito`});
  if(counters.invalidZone)issues.push({kind:'invalid-zone',detail:`${counters.invalidZone} zonas no reconocidas`});
  if(counters.duplicateAction)issues.push({kind:'duplicate-action',detail:`${counters.duplicateAction} IDs de acciones repetidos dentro de un rally`});
  return {present:true,matchId:str(match.id),opponent:str(match.opponent),...counters,bySkill,issues,
   coverage:{closedRallies:counters.rallies?Number((100*counters.closed/counters.rallies).toFixed(1)):null,
    evaluatedActions:counters.contacts?Number((100*(counters.contacts-counters.missingEvaluation)/counters.contacts).toFixed(1)):null}};
 }
 const CAPABILITIES=[
  ['Scouting y edición de contactos','implementado','Editor y código rápido; probar con partido real'],
  ['Distribución consecutiva y llamadas','implementado','Datos explícitos, filtros y rallies asociados'],
  ['Análisis por zonas y rotaciones','implementado','Seis zonas y cuadrantes codificados'],
  ['Hojas estadísticas personalizables','implementado','Plantillas y fórmulas locales'],
  ['Montaje y exportación de clips','parcial','WebM condicionado por navegador y fuente local'],
  ['Bench Client y datos en directo','parcial','No hay validación PC–móvil con Supabase real'],
  ['Importación y exportación VCX','implementado','Formato propio; copia de seguridad antes de importar'],
  ['Importación de archivos Data Volley .dvw','parcial','Importación histórica de partidos con marcador y cierre explícitos; vídeo y registros no interpretados conservados como referencias'],
  ['Exportación nativa DV4/2007 .dvw','no implementado','Se puede recuperar el DVW original sin cambios, no generar uno nuevo'],
  ['Exportación VIS de competición','no implementado','Requiere especificación y validación'],
  ['Compatibilidad vídeo entre dispositivos','no verificado','Las referencias de vídeo no transfieren necesariamente los archivos'],
  ['Sincronización y recuperación multiclub','no verificado','Requiere pruebas reales de permisos y conflictos']
 ];
 function decodeDVW(buffer){
  const bytes=new Uint8Array(buffer);
  if(bytes.length>MAX_DVW)throw Error('El DVW supera 8 MB.');
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch(_){
   try{return new TextDecoder('windows-1252').decode(bytes)}catch(_2){throw Error('No se ha podido decodificar el archivo como texto.')}}
 }
 // DVW conversion is deliberately a copy-only operation. No club or match writer.
 // Binary strings retain every original byte outside the selected code/table fields.
 function conversionText(buffer){const bytes=new Uint8Array(buffer);if(bytes.length>MAX_DVW)throw Error('El DVW supera 8 MB.');let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));return raw;}
 function conversionEncoding(raw){const declared=raw.match(/\[3MATCH\]\s*[^\r\n]+/i)?.[0].split(';')[8]?.trim().toUpperCase();if(declared&&/UTF-?8/.test(declared))return 'utf8';if(declared&&/1252|ANSI|LATIN|ISO-8859/.test(declared))return 'legacy';try{new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));return 'utf8';}catch{return 'legacy';}}
 const conversionKinds={attacks:'3ATTACKCOMBINATION',calls:'3SETTERCALL'};
 function conversionCatalog(parsed,kind){const result=new Map();for(const raw of arr(parsed.sections[conversionKinds[kind]])){const code=raw.split(';')[0].trim();if(!(kind==='calls'?/^K[A-Z0-9]$/:/^[A-Z][A-Z0-9]$/).test(code)||result.has(code))throw Error('Catálogo inválido o duplicado: '+code);result.set(code,raw);}return result;}
 function conversionPlan(source,target){
  const a=parseDVW(source.replace(/^\xEF\xBB\xBF/,'')),b=parseDVW(target.replace(/^\xEF\xBB\xBF/,''));
  if(!a.sections['3SCOUT']?.length)throw Error('El archivo de origen no tiene acciones.');
  const mode=p=>{const f=p.sections['3MATCH']?.[0]?.split(';')||[];const modes=[...new Set(f.slice(10,12).filter(x=>/^[ZC]$/.test(x)))];return modes.length===1?modes[0]:'';};
  if(mode(a)!==mode(b)||!mode(a))throw Error('La codificación de direcciones no coincide o es desconocida. No se convierte zonas a conos.');
  const result={};for(const kind of Object.keys(conversionKinds)){
   const from=conversionCatalog(a,kind),to=conversionCatalog(b,kind),used=new Map(),skill=kind==='attacks'?'A':'E';
   for(const r of a.records){if(r.kind!=='contact'||r.skill!==skill)continue;const code=r.code,token=code.slice(6,8);if(r.suffix&&/^[A-Z][A-Z0-9]/.test(r.suffix)&&!(kind==='calls'&&r.suffix[0]!=='K')&&!/^([*a])\d{2}[AE][A-Z~][#+!\-/=]/.test(code))throw Error('Formato abreviado no convertible: línea '+r.line);if(/^([*a])\d{2}[AE][A-Z~][#+!\-/=]/.test(code)&&/^[A-Z][A-Z0-9]$/.test(token)&&(kind==='attacks'||token[0]==='K')){if(code.length<12)throw Error('Código abreviado: línea '+r.line+'. No se puede convertir con seguridad.');used.set(token,(used.get(token)||0)+1);}}
   if(used.size&&!to.size)throw Error('El catálogo destino no contiene '+kind+'.');
   result[kind]={source:[...new Set([...from.keys(),...used.keys()])].map(code=>({code,raw:from.get(code)||'',count:used.get(code)||0,suggested:to.has(code)?code:''})),target:[...to].map(([code,raw])=>({code,raw}))};
  }return result;
 }
 function convertDVW(source,target,associations){
  const plan=conversionPlan(source,target),maps={},targetRows={};let changed=0;
  for(const kind of Object.keys(conversionKinds)){
   const allowed=new Set(plan[kind].target.map(r=>r.code)),provided=associations?.[kind]||{};maps[kind]=new Map();
   if(!provided||typeof provided!=='object'||Array.isArray(provided))throw Error('Asociaciones inválidas.');
   for(const [code,dest] of Object.entries(provided)){if(!plan[kind].source.some(x=>x.code===code)||!allowed.has(dest))throw Error('Asociación inválida: '+code+' → '+dest);maps[kind].set(code,dest);}
   for(const r of plan[kind].source)if(r.count&&!maps[kind].has(r.code))throw Error('Falta asociar '+r.code+' ('+r.count+' acciones).');
   targetRows[conversionKinds[kind]]=plan[kind].target.map(r=>r.raw);
  }
  if(conversionEncoding(source)!==conversionEncoding(target)&&Object.values(targetRows).flat().some(r=>/[^\x00-\x7f]/.test(r)))throw Error('Las codificaciones de texto no coinciden. Usa catálogos con la misma codificación.');
  const parts=source.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g).filter(Boolean),out=[],seen=new Set();let section='',skip=false;
  for(const part of parts){const line=part.replace(/(?:\r\n|\r|\n)$/,''),ending=part.slice(line.length),tag=line.replace(/^\xEF\xBB\xBF/,'').trim().match(/^\[([\w-]+)\]$/);
   if(tag){section=tag[1].toUpperCase();skip=Object.hasOwn(targetRows,section);out.push(part);if(skip){if(seen.has(section)||!ending)throw Error('Sección de catálogo repetida o incompleta.');seen.add(section);for(const row of targetRows[section])out.push(row+ending);}continue;}
   if(skip)continue;
   if(section==='3SCOUT'){const m=line.match(/^([*a]\d{2}([AE])[A-Z~][#+!\-/=])([A-Z][A-Z0-9])([^;]{4,})(;.*)?$/);if(m){const dest=maps[m[2]==='A'?'attacks':'calls'].get(m[3]);if(dest&&dest!==m[3]){out.push(m[1]+dest+line.slice(8)+ending);changed++;continue;}}}
   out.push(part);
  }
  if(seen.size!==2)throw Error('Faltan secciones originales de catálogos.');const text=out.join('');const after=parseDVW(text.replace(/^\xEF\xBB\xBF/,''));const before=parseDVW(source.replace(/^\xEF\xBB\xBF/,''));
  if(after.records.length!==before.records.length)throw Error('La conversión ha alterado el número de registros.');
  for(let i=0;i<before.records.length;i++){const x=before.records[i],y=after.records[i],kind=x.skill==='A'?'attacks':x.skill==='E'?'calls':null;const dest=kind&&maps[kind].get(x.code.slice(6,8));const expected=dest?x.raw.slice(0,6)+dest+x.raw.slice(8):x.raw;if(y.raw!==expected)throw Error('Registro no conservado: '+x.line);}
  return {text,changed};
 }
 function conversionUI(plan,associations={}){const describe=(raw,kind)=>decodeDVW(Uint8Array.from(raw.split(';')[kind==='attacks'?4:2]||'',c=>c.charCodeAt(0)).buffer);return Object.keys(conversionKinds).map(kind=>`<h4>${kind==='attacks'?'Combinaciones de ataque':'Llamadas del colocador'}</h4><div class="vc2133-map"><div><table><thead><tr><th>Origen</th><th>N</th><th>Asociación → destino</th></tr></thead><tbody>${plan[kind].source.map(r=>`<tr><td><strong>${esc(r.code)}</strong> ${esc(describe(r.raw,kind))}</td><td>${r.count}</td><td><select data-vc2133-kind="${kind}" data-vc2133-code="${esc(r.code)}"><option value="">${r.count?'Sin asociar':'Sin uso'}</option>${plan[kind].target.map(t=>`<option value="${esc(t.code)}" ${t.code===(associations[kind]?.[r.code]??r.suggested)?'selected':''}>${esc(t.code)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div><div><table><thead><tr><th>Destino</th><th>Descripción</th></tr></thead><tbody>${plan[kind].target.map(t=>`<tr><td>${esc(t.code)}</td><td>${esc(describe(t.raw,kind))}</td></tr>`).join('')}</tbody></table></div></div>`).join('');}
 function downloadBlob(blob,filename,win){
  const url=win.URL.createObjectURL(blob),a=win.document.createElement('a');
  a.href=url;a.download=filename;win.document.body.appendChild(a);a.click();a.remove();
  win.setTimeout(()=>win.URL.revokeObjectURL(url),2000);
 }
 function exportJSON(data,filename,win){downloadBlob(new win.Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}),filename,win);}
 // V20.5.0.3: the eleven legacy CSS names never existed in repository history;
 // their dead HTML/SW references were removed. Do not report them as deployed 404s.
 const assetIssues=[];
 function getMatch(win){try{return win.MatchState?.getActive?.()||win.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||win.VC_SCOUT_CORE?.getActive?.()||null}catch(_){return null}}
 function renderDVW(external){
  const result=external.result,details=external.details,rows=details.records;
  const fmt=v=>v==null?'—':esc(v);
  const table=rows.slice(0,100).map(r=>`<tr><td>${r.line}</td><td>${fmt(r.kind)}</td><td>${fmt(r.side)}</td><td>${fmt(r.player)}</td><td>${fmt(r.skill)} ${fmt(r.skillType)}</td><td>${fmt(r.evaluation)}</td><td>${r.kind==='point'?`${r.homeScore}:${r.awayScore}`:fmt(r.rotation)}</td><td>${fmt(r.set)}</td><td>${fmt(r.videoTime)}</td><td><code>${esc(r.code)}</code></td></tr>`).join('');
  return `<article class="vc19320-inspect"><strong>Data Volley · ${esc(external.filename)}</strong><p>${esc(result.teams.join(' / ')||'Equipos no identificados')}</p>
   <div class="vc19320-stats"><span><b>${result.counts.contact}</b>Contactos</span><span><b>${result.counts.point}</b>Puntos explícitos</span><span><b>${result.counts.rotation}</b>Rotaciones</span><span><b>${result.unclassified}</b>Sin interpretar</span></div>
   <div class="vc19320-actions"><button type="button" data-vc2128-csv>CSV de registros</button><button type="button" data-vc2128-json>JSON estructurado</button><button type="button" data-vc223-details>JSON profesional</button><button type="button" data-vc223-csv>CSV profesional</button><button type="button" data-vc2128-original>Descargar DVW original</button></div>
   <div class="vc19320-actions"><label>Equipo analizado <select data-vc216-side><option value="">Seleccionar local o visitante</option><option value="home">${esc(details.teams[0]?.name||'Local')}</option><option value="away">${esc(details.teams[1]?.name||'Visitante')}</option></select></label><label>Formato de fecha (${esc(external.parsed.sections['3MATCH']?.[0]?.split(';')[0]||'—')}) <select data-vc216-date><option value="">Automático si no es ambiguo</option><option value="DMY">DD/MM/AAAA</option><option value="MDY">MM/DD/AAAA</option></select></label><button type="button" data-vc216-preview>Preparar importación nativa</button></div><p>Los jugadores se conservan como identidades históricas independientes de la plantilla del club. El vídeo no se abre automáticamente.</p><details class="vc2133-conversion"><summary>Convertir combinaciones y llamadas · DV4</summary><p>Selecciona un DVW con el catálogo de destino. El original y los partidos guardados permanecen intactos.</p><label>Catálogo destino <input type="file" accept=".dvw" data-vc2133-target></label> <strong data-vc2133-target-name></strong><div data-vc2133-maps></div><div class="vc19320-actions"><button type="button" data-vc2133-save>Guardar asociaciones</button><label>Cargar asociaciones <input type="file" accept=".json" data-vc2133-load></label><button type="button" data-vc2133-convert>Convertir y descargar copia DVW</button></div><p data-vc2133-status role="status"></p></details>${renderDetails(details)}<p>Primeras ${Math.min(rows.length,100)} de ${rows.length} líneas; las descargas incluyen todas. No se asigna local/visitante a tu club automáticamente.</p>
   <div class="vc19320-table"><table><thead><tr><th>Línea</th><th>Tipo</th><th>Equipo</th><th>Dorsal</th><th>Fundamento / tipo</th><th>Valoración</th><th>Puntos / rot.</th><th>Set</th><th>Vídeo (s)</th><th>Código</th></tr></thead><tbody>${table}</tbody></table></div>
   <details><summary>Cobertura y metadatos</summary><pre>${esc(JSON.stringify(result,null,2))}</pre></details></article>`;
 }
 function renderDetails(d){
  const c=d.coverage,fmt=v=>v==null?'—':esc(v);
  const setRows=d.sets.map(s=>`<tr><td>${s.set}</td><td>${s.contacts}</td><td>${s.explicitPoints}</td><td>${s.unclosed}</td><td>${s.lastExplicitScore?`${s.lastExplicitScore.home}:${s.lastExplicitScore.away}`:'—'}</td></tr>`).join('');
  const playerRows=d.players.slice(0,100).map(p=>`<tr><td>${esc(p.side)}</td><td>${fmt(p.number)}</td><td>${fmt(p.name)} ${fmt(p.surname)}</td><td>${fmt(p.role)}</td><td>${esc(p.startingPositions.map(x=>x??'—').join(' / '))}</td></tr>`).join('');
  const rallyRows=d.segments.slice(0,100).map(r=>`<tr><td>${r.set}</td><td>${r.firstLine}–${r.lastLine}</td><td>${r.contacts}</td><td>${fmt(r.winner)}</td><td>${r.scoreAfter?`${r.scoreAfter.home}:${r.scoreAfter.away}`:'—'}</td><td>${r.scoreConsistent===false?'Revisar':r.scoreConsistent===true?'Coherente':'Sin comprobar'}</td></tr>`).join('');
  const cats=[...d.catalogs.attacks.map(x=>({kind:'Ataque',...x})),...d.catalogs.calls.map(x=>({kind:'Llamada',...x}))].slice(0,100).map(x=>`<tr><td>${esc(x.kind)}</td><td>${fmt(x.code)}</td><td>${fmt(x.description)}</td></tr>`).join('');
  return `<h4>Intercambio profesional · cobertura de datos</h4><p>Contactos con set: ${c.withSet}/${c.contacts} · Con referencia de vídeo: ${c.withVideo}/${c.contacts} · Dos alineaciones completas: ${c.withLineups}/${c.contacts}. Filas sin set: ${c.unassignedRows}. Discrepancias entre puntos consecutivos: ${c.scoreWarnings}.</p>
  <details open><summary>Sets y últimos tanteos explícitos</summary><div class="vc19320-table"><table><thead><tr><th>Set</th><th>Contactos</th><th>Puntos</th><th>Segmentos sin cierre</th><th>Último tanteo leído</th></tr></thead><tbody>${setRows}</tbody></table></div></details>
  <details><summary>Plantillas (${d.players.length})</summary><div class="vc19320-table"><table><thead><tr><th>Equipo</th><th>Dorsal</th><th>Nombre</th><th>Rol DV</th><th>Posición inicial sets 1–5</th></tr></thead><tbody>${playerRows}</tbody></table></div></details>
  <details><summary>Fuentes de vídeo (${d.videos.length})</summary><p>Referencias originales; no se abren ni se vinculan automáticamente.</p><div class="vc19320-table"><table><thead><tr><th>Cámara</th><th>Referencia DVW</th></tr></thead><tbody>${d.videos.slice(0,100).map(v=>`<tr><td>${fmt(v.camera)}</td><td>${fmt(v.reference)}</td></tr>`).join('')}</tbody></table></div></details>
  <details><summary>Catálogos (${d.catalogs.attacks.length} ataques · ${d.catalogs.calls.length} llamadas)</summary><div class="vc19320-table"><table><thead><tr><th>Tipo</th><th>Código</th><th>Descripción</th></tr></thead><tbody>${cats}</tbody></table></div></details>
  <details><summary>Segmentos de rally (${d.segments.length})</summary><p>Agrupación por set explícito y punto registrado; no es una reconstrucción certificada del partido. Primeros 100.</p><div class="vc19320-table"><table><thead><tr><th>Set</th><th>Líneas</th><th>Contactos</th><th>Ganador</th><th>Tanteo</th><th>Continuidad</th></tr></thead><tbody>${rallyRows}</tbody></table></div></details>`;
 }
 function renderSummary(win,box,external){
  const a=auditMatch(getMatch(win));
  const status=a.present?`<div class="vc19320-stats"><span><b>${a.sets}</b> Sets</span><span><b>${a.rallies}</b> Rallies</span><span><b>${a.contacts}</b> Contactos</span><span><b>${a.issues.length}</b> Avisos</span></div>`:'<p>No hay un scouting activo. Abre un partido para auditarlo.</p>';
  const features=CAPABILITIES.map(([name,state,detail])=>`<tr><td>${esc(name)}</td><td><span class="vc19320-status" data-state="${esc(state)}">${esc(state)}</span></td><td>${esc(detail)}</td></tr>`).join('');
  const ext=external?.parsed?renderDVW(external):external?`<article class="vc19320-inspect"><strong>Archivo analizado · ${esc(external.filename||'')}</strong><pre>${esc(JSON.stringify(external.result,null,2))}</pre></article>`:'';
  box.innerHTML=`<div class="vc19320-head"><div><span>V21.6.0 · DATA VOLLEY EXCHANGE PROFESSIONAL</span><h3>Centro de compatibilidad Data Volley</h3><p>Inspección sin escritura. Importación nativa mediante confirmación protegida.</p></div><button type="button" data-vc19320-refresh>Actualizar</button></div>
   ${status}<div class="vc19320-actions"><button type="button" data-vc19320-export>Descargar informe JSON</button>${a.present?'<button type="button" data-vc2128-native>Metadatos DV del partido VC (JSON)</button>':''}<label class="vc19320-file">Abrir DVW / VCX / CSV <input type="file" accept=".dvw,.vcx,.json,.csv,.txt" data-vc19320-file hidden></label></div>
   <p class="vc19320-note">TXT de códigos y CSV no son exportaciones nativas DVW. Los DVW completos y coherentes pueden importarse tras seleccionar el equipo y confirmar la copia de seguridad.</p>
   <div class="vc19320-table"><table><thead><tr><th>Funcionalidad</th><th>Estado</th><th>Observación</th></tr></thead><tbody>${features}</tbody></table></div>
   <details><summary>Recursos estáticos pendientes (${assetIssues.length})</summary><p>Los 11 enlaces CSS históricos inexistentes se retiraron en V20.5.0.3 tras comprobar el historial de GitHub. Usa Gestión → Integridad de instalación para verificar los archivos publicados.</p></details>${ext}<p class="vc19320-statusline" role="status"></p>`;
 }
 function mount(dialog,win=typeof window==='undefined'?null:window){
  if(!dialog||!win||dialog.querySelector('#vc19320-compat'))return false;
  const body=dialog.querySelector('.v152-exchange-body')||dialog;
  const section=win.document.createElement('section');section.id='vc19320-compat';section.className='vc19320-compat';
  body.appendChild(section);let external=null,readToken=0,conversion=null,conversionToken=0;
  const refresh=()=>{conversionToken++;conversion=null;renderSummary(win,section,external);};
  const mapping=()=>{const result={attacks:{},calls:{}};for(const el of section.querySelectorAll('[data-vc2133-kind]'))if(el.value)result[el.dataset.vc2133Kind][el.dataset.vc2133Code]=el.value;return result;};
  const conversionStatus=msg=>{const n=section.querySelector('[data-vc2133-status]');if(n)n.textContent=msg;};
  section.addEventListener('click',e=>{
   if(e.target.closest('[data-vc2133-save], [data-vc2133-convert]')){
    try{if(!conversion)throw Error('Selecciona el catálogo de destino.');const assoc=mapping();if(e.target.closest('[data-vc2133-save]'))exportJSON({format:'vc-dvw-associations/1',...assoc},'VolleyCoach_asociaciones.json',win);else{const r=convertDVW(conversion.source,conversion.target,assoc);downloadBlob(new win.Blob([Uint8Array.from(r.text,c=>c.charCodeAt(0))],{type:'application/octet-stream'}),external.filename.replace(/\.dvw$/i,'')+'_convertido.dvw',win);conversionStatus(r.changed+' códigos modificados. Original intacto.');}}catch(err){conversionStatus(str(err?.message));}return;
   }
   if(e.target.closest('[data-vc216-preview]')){
    try{if(!external?.parsed)return;const side=section.querySelector('[data-vc216-side]')?.value;
     const dateOrder=section.querySelector('[data-vc216-date]')?.value;const result=nativeDVW(external.parsed,side,dateOrder);dialog.dispatchEvent(new win.CustomEvent('vc-dvw-native-preview',{detail:{filename:external.filename,result}}));
     section.querySelector('.vc19320-statusline').textContent='Previsualización preparada. Confirma arriba para guardar.';
    }catch(err){dialog.dispatchEvent(new win.CustomEvent('vc-dvw-native-clear'));section.querySelector('.vc19320-statusline').textContent=str(err?.message);}
    return;
   }
   if(e.target.closest('[data-vc223-details], [data-vc223-csv]')){
    try{if(!external?.details)return;const base=external.filename.replace(/\.dvw$/i,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,80)||'scouting';
     if(e.target.closest('[data-vc223-details]'))exportJSON(external.details,base+'_profesional.json',win);
     else downloadBlob(new win.Blob([dvwDetailedCSV(external.details,win.VC_EXCHANGE_SAFETY_1633?.csvRows)],{type:'text/csv;charset=utf-8'}),base+'_profesional.csv',win);
    }catch(err){section.querySelector('.vc19320-statusline').textContent=str(err?.message);}
    return;
   }
   const exportKind=['csv','json','original','native'].find(k=>e.target.closest(`[data-vc2128-${k}]`));
   if(exportKind){
    try{
     if(exportKind==='native'){const match=getMatch(win);if(!match)throw Error('No hay partido activo.');exportJSON(matchDVProjection(match),'VolleyCoach_metadatos_DV.json',win);}
     else if(external?.parsed){
      const base=external.filename.replace(/\.dvw$/i,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,80)||'scouting';
      if(exportKind==='csv')downloadBlob(new win.Blob([dvwCSV(external.parsed,win.VC_EXCHANGE_SAFETY_1633?.csvRows)],{type:'text/csv;charset=utf-8'}),base+'_registros.csv',win);
      if(exportKind==='json')exportJSON({format:'vc-dvw-inspection/1',summary:external.result,...external.parsed},base+'_inspeccion.json',win);
      if(exportKind==='original')downloadBlob(external.original,base+'.dvw',win);
     }
    }catch(err){section.querySelector('.vc19320-statusline').textContent=str(err?.message);}
    return;
   }
   if(e.target.closest('[data-vc19320-refresh]')){dialog.dispatchEvent(new win.CustomEvent('vc-dvw-native-clear'));refresh();return;}
   if(e.target.closest('[data-vc19320-export]')){
    const report={version:VERSION,generatedAt:new Date().toISOString(),match:auditMatch(getMatch(win)),
     compatibility:CAPABILITIES.map(([name,state,detail])=>({name,state,detail})),missingAssetsInPackagedZIP:assetIssues,
     inspectedFile:external?{filename:external.filename,result:external.result}:null};
    try{exportJSON(report,`VolleyCoach_Auditoria_${VERSION}.json`,win)}catch(err){section.querySelector('.vc19320-statusline').textContent=`No se pudo descargar: ${str(err?.message)}`;}
   }
  });
  async function inspectFile(f){
   const token=++readToken;external=null;dialog.dispatchEvent(new win.CustomEvent('vc-dvw-native-clear'));refresh();
   const line=section.querySelector('.vc19320-statusline');
   if(f.size>MAX_DVW){line.textContent='Archivo demasiado grande para inspección (máximo 8 MB).';return;}
   try{
    let next;
    if(/\.dvw$/i.test(f.name)){
     const parsed=parseDVW(decodeDVW(await f.arrayBuffer()));
     next={filename:f.name,result:summarizeDVW(parsed),parsed,details:dvwDetails(parsed),original:f};
    }else if(/\.(vcx|json)$/i.test(f.name))next={filename:f.name,result:inspectExchange(await f.text())};
    else if(/\.(csv|txt)$/i.test(f.name))next={filename:f.name,result:inspectCSV(await f.text())};
    else throw Error('Solo DVW, VCX, JSON y CSV/TXT.');
    if(token!==readToken)return;external=next;refresh();
   }catch(err){if(token!==readToken)return;external=null;refresh();section.querySelector('.vc19320-statusline').textContent=`Archivo rechazado sin modificar datos: ${str(err?.message)}`;}
  }
  section.addEventListener('change',e=>{
   if(e.target.closest('[data-vc2133-target], [data-vc2133-load]')){const el=e.target,f=el.files?.[0],source=external;el.value='';if(!f)return;const isTarget=el.hasAttribute('data-vc2133-target'),previous=conversion,token=++conversionToken;if(isTarget){conversion=null;section.querySelector('[data-vc2133-maps]').innerHTML='';section.querySelector('[data-vc2133-target-name]').textContent='';}void (async()=>{try{if(f.size>MAX_DVW)throw Error('Archivo demasiado grande.');if(isTarget){const a=conversionText(await source.original.arrayBuffer()),b=conversionText(await f.arrayBuffer()),plan=conversionPlan(a,b);if(source!==external||token!==conversionToken||!el.isConnected)return;conversion={source:a,target:b,plan};section.querySelector('[data-vc2133-target-name]').textContent=f.name;section.querySelector('[data-vc2133-maps]').innerHTML=conversionUI(plan);conversionStatus('Revisa las asociaciones de ambos catálogos.');}else{if(!previous)throw Error('Selecciona primero el catálogo destino.');const x=JSON.parse(await f.text());if(x.format!=='vc-dvw-associations/1')throw Error('Formato de asociaciones incorrecto.');if(previous!==conversion||token!==conversionToken||!el.isConnected)return;for(const kind of Object.keys(conversionKinds))for(const [a,b] of Object.entries(x[kind]||{})){if(!previous.plan[kind].source.some(r=>r.code===a)||!previous.plan[kind].target.some(r=>r.code===b))throw Error('Asociación incompatible: '+a+' → '+b);}section.querySelector('[data-vc2133-maps]').innerHTML=conversionUI(previous.plan,x);conversionStatus('Asociaciones cargadas.');}}catch(err){if(source===external&&token===conversionToken)conversionStatus(str(err?.message));}})();return;}
   if(e.target.closest('[data-vc216-side], [data-vc216-date]')){dialog.dispatchEvent(new win.CustomEvent('vc-dvw-native-clear'));return;}
   const input=e.target.closest('[data-vc19320-file]');if(!input)return;
   const f=input.files?.[0];input.value='';if(f)void inspectFile(f);
  });
  // The main exchange chooser can hand off a DVW without invoking the match writer.
  section.addEventListener('vc-dvw-preview',e=>{if(e.detail){void inspectFile(e.detail);section.scrollIntoView?.({block:'start'});}});
  refresh();return true;
 }
 function boot(win){const dialog=win.document.getElementById('v152-exchange-modal');if(dialog)mount(dialog,win)}
 if(typeof window!=='undefined'){
  if(window.document.readyState==='loading')window.document.addEventListener('DOMContentLoaded',()=>boot(window),{once:true});else boot(window);
 }
 return Object.freeze({VERSION,conversionText,conversionPlan,convertDVW,parseDVWCode,parseDVW,summarizeDVW,dvwCSV,dvwDetails,nativeDVW,dvwDetailedCSV,matchDVProjection,inspectDVW,inspectExchange,inspectCSV,decodeDVW,auditMatch,assetIssues,CAPABILITIES,mount});
});
