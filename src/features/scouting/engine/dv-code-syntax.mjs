// DV4 §4.1 (pp. 49–59): reference tables of the scouting code and a positional
// explanation of one code. Read-only: it never rewrites what the analyst typed.
export const SKILL_NAMES=Object.freeze({S:'Saque',R:'Recepción',A:'Ataque',B:'Bloqueo',D:'Defensa',E:'Colocación',F:'Free ball'});
export const TYPE_NAMES=Object.freeze({H:'Alta',M:'Media',Q:'Rápida',T:'Tensa',U:'Súper',N:'Veloz',O:'Otra'});
// p. 52: what the ball type means for each skill.
export const TYPE_MEANING=Object.freeze({
 S:{H:'Saque flotante',M:'Saque en salto flotante',Q:'Saque en salto'},
 R:{H:'Sobre saque flotante',M:'Sobre saque en salto flotante',Q:'Sobre saque en salto'},
 A:{H:'Bola alta',M:'Media bola',Q:'Rápida',T:'Tensa (de cabeza)',U:'Súper',N:'Veloz',O:'Otra (personalizada)'},
 B:{H:'Sobre ataque de bola alta',M:'Sobre media bola',Q:'Sobre rápida',T:'Sobre tensa',U:'Sobre súper',N:'Sobre veloz',O:'Sobre otro tipo'},
 D:{H:'Sobre ataque de bola alta',M:'Sobre media bola',Q:'Sobre rápida',T:'Sobre tensa',U:'Sobre súper',N:'Sobre veloz',O:'Sobre otro tipo'},
 E:{H:'Para ataque de bola alta',M:'Para media bola',Q:'Para rápida',T:'Para tensa',U:'Para súper',N:'Para veloz',O:'Para otro tipo'},
 F:{H:'Alta',M:'Media',Q:'Rápida',T:'Tensa',U:'Súper',N:'Veloz',O:'Otra'}
});
// pp. 53–55: standard evaluation meaning per skill.
export const EVALUATIONS=Object.freeze({
 S:{'=':'Error: red, fuera, falta de pie o de rotación','/':'Muy positivo: la recepción rival es muy pobre','-':'Pobre: la recepción rival es positiva o perfecta','!':'Insuficiente: la recepción rival es buena','+':'Positivo: la recepción rival es pobre','#':'Punto: el rival no recibe o pierde el balón en el segundo toque'},
 R:{'=':'Error: no recibe, pierde el balón en el segundo toque o falta de rotación','/':'Muy pobre: el balón pasa al campo rival o obliga a free ball','-':'Pobre: solo permite un ataque obligado','!':'Buena: fuera de los 3 m, permite algunas combinaciones','+':'Positiva: dentro de los 3 m, permite varias combinaciones','#':'Perfecta: permite todas las combinaciones'},
 A:{'=':'Error: fuera, red, invasión','/':'Bloqueado: el rival bloquea y gana el punto','-':'Pobre: el rival defiende fácil y puede contraatacar','!':'Cubierto: bloqueado pero cubierto por el atacante','+':'Positivo: el rival defiende con dificultad y no puede atacar','#':'Punto'},
 B:{'=':'Error: bloqueo fuera, red, balón en campo propio','/':'Invasión: antena, red o invasión con el pie','-':'Pobre: no facilita una defensa fácil','!':'Insuficiente: cubierto por el rival','+':'Positivo: permite una defensa positiva','#':'Punto'},
 D:{'=':'Error: balón no defendido o fin del rally','/':'Muy pobre: el balón pasa directo al campo rival','-':'Pobre: defensa o cobertura que no permite atacar','!':'Cobertura positiva: permite atacar','+':'Positiva: defensa fácil que permite atacar','#':'Perfecta: defensa muy difícil o tras finta que permite atacar'},
 E:{'=':'Error: red, fuera, falta de colocación o invasión','/':'Muy pobre: el balón pasa al campo rival','-':'Pobre: colocación imprecisa que no facilita el ataque','!':'Personalizable','+':'Positiva: el ataque siguiente tiene bloqueo de 2 o 3','#':'Perfecta: el ataque siguiente tiene bloqueo de 1 o ninguno'},
 F:{'=':'Error: al suelo o fuera','/':'Muy pobre: el balón pasa al campo rival u obliga a free ball','-':'Pobre: solo permite un ataque obligado','!':'Suficiente: fuera de los 3 m, permite algunas combinaciones','+':'Positiva: dentro de los 3 m, permite varias combinaciones','#':'Perfecta: permite todas las combinaciones'}
});
// p. 50 / p. 58: extended code, skill type (position 13).
export const SKILL_TYPES=Object.freeze({
 A:{H:'Remate fuerte',P:'Remate suave / con efecto',T:'Finta'},
 B:{A:'Ayuda',T:'Intento'},
 R:{L:'A la izquierda',R:'A la derecha',W:'Baja',O:'De dedos',M:'Entre dos jugadores'},
 E:{1:'Una mano',2:'Dos manos',3:'Antebrazos',4:'Otra',5:'De abajo'},
 D:{S:'Sobre remate',C:'Cobertura de remate',B:'Tras bloqueo',E:'De emergencia'}
});
// Position 14: players.
export const PLAYERS=Object.freeze({
 A:{0:'Sin bloqueo',1:'Bloqueo de 1',2:'Bloqueo de 2',3:'Bloqueo de 3',4:'Bloqueo con hueco'},
 B:{0:'Sin bloqueo',1:'Bloqueo de 1',2:'Bloqueo de 2',3:'Bloqueo de 3',4:'Bloqueo con hueco'},
 R:{1:'2 receptores · recibe el izquierdo',2:'2 receptores · recibe el derecho',3:'3 receptores · izquierdo',4:'3 receptores · central',5:'3 receptores · derecho',6:'4 receptores · izquierdo',7:'4 receptores · centro-izquierdo',8:'4 receptores · centro-derecho',9:'4 receptores · derecho'}
});
// Position 15: special codes by skill and outcome (point / continue / error).
export const SPECIALS=Object.freeze({
 A:{point:{S:'Bloqueo fuera · lateral',O:'Bloqueo fuera · fondo',F:'Bloqueo al suelo',X:'Directo al suelo',N:'Toca la red'},continue:{C:'Control del bloqueo',N:'Toca la red'},error:{S:'Ataque fuera · lateral',O:'Ataque fuera · fondo',N:'Ataque a la red',I:'Toque de red',A:'Antena',Z:'Decisión arbitral'}},
 B:{error:{S:'Bloqueo fuera · lateral',O:'Bloqueo fuera · fondo',F:'Balón al suelo',X:'Entre las manos',N:'Manos · red',I:'Toque de red',A:'Antena',P:'Sin salto',T:'Error de posición',Z:'Decisión arbitral'}},
 R:{error:{U:'Imposible de jugar',X:'Error corporal',P:'Error de posición',E:'Falta de esfuerzo',Z:'Decisión arbitral'}},
 D:{error:{U:'Imposible de jugar',X:'Error corporal',P:'Error de posición',Z:'Decisión arbitral',F:'Balón al suelo',O:'Balón fuera',E:'Falta de esfuerzo'}},
 F:{error:{U:'Imposible de jugar',X:'Error corporal',P:'Error de posición',Z:'Decisión arbitral'}},
 E:{error:{U:'Imposible de atacar',I:'Toque de red',Z:'Decisión arbitral'}},
 S:{point:{N:'Toca la red'},continue:{N:'Toca la red'},error:{O:'Fuera · fondo',L:'Fuera · izquierda',R:'Fuera · derecha',N:'A la red',Z:'Decisión arbitral'}}
});
export const SET_TARGETS=Object.freeze({F:'Delante',C:'Centro',B:'Detrás',P:'Pipe',S:'Colocador'});
export const SERVE_ZONES=Object.freeze(['1','6','5','7','9']);
const outcome=(skill,grade)=>grade==='#'?'point':grade==='='||(skill==='B'&&grade==='/')?'error':'continue';
const OUTCOME_NAMES={point:'punto',continue:'continúa',error:'error'};

/** Explains a code position by position (DV4 p. 50). Returns {error} or {team,player,skill,rows,warnings}. */
export function explainCode(raw){
 const code=String(raw??'').trim();
 const m=code.match(/^([*aA])?(\d{1,2})([SREABDF])([HMQTUNO~])?([#+!\-/=~])?(.*)$/i);
 if(!m)return {error:'Escribe un código de contacto: equipo, dorsal, fundamento… por ejemplo 5SQ= o a7AT#.'};
 const team=m[1]?.toLowerCase()==='a'?'a':'*',player=m[2].padStart(2,'0'),skill=m[3].toUpperCase(),type=(m[4]||'~').toUpperCase(),grade=m[5]||'~';
 const tail=m[6].replace(/\s/g,'~'),at=i=>tail[i]&&tail[i]!=='~'?tail[i].toUpperCase():'';
 const rows=[],warnings=[];
 const row=(pos,field,value,meaning,ok=true)=>{rows.push({pos,field,value,meaning,ok});if(!ok)warnings.push(`${field} «${value}»: ${meaning}`);};
 row('1','Equipo',team,team==='a'?'Equipo visitante':'Equipo local');
 row('2–3','Dorsal',player,'Jugador número '+Number(player));
 row('4','Fundamento',skill,SKILL_NAMES[skill]);
 if(type!=='~'){const t=TYPE_MEANING[skill]?.[type];row('5','Tipo',type,t||'No se usa en el scouting estándar',!!t);}
 if(grade!=='~')row('6','Valoración',grade,EVALUATIONS[skill][grade]);
 const combo=(tail.slice(0,2).replace(/~/g,'')).toUpperCase();
 if(combo)row('7–8',skill==='E'?'Llamada del colocador':'Combinación',combo,skill==='E'?'Llamada de la lista del equipo':skill==='A'?'Combinación de la lista del equipo':'Solo en ataque y colocación',['A','E'].includes(skill));
 const target=at(2);if(target)row('9','Objetivo',target,SET_TARGETS[target]||'Usa F, C, B, P o S',skill==='E'&&!!SET_TARGETS[target]);
 const start=at(3);if(start){const ok=/^[1-9]$/.test(start)&&(!['S','R'].includes(skill)||SERVE_ZONES.includes(start));row('10','Zona de salida',start,ok?'Zona '+start:skill==='S'||skill==='R'?'El saque sale de las zonas 1, 6, 5, 7 o 9':'Usa una zona de 1 a 9',ok);}
 const end=at(4);if(end){const ok=skill==='B'?['2','3','4'].includes(end):/^[1-9]$/.test(end);row('11',skill==='E'?'Zona de colocación':'Zona de llegada',end,ok?'Zona '+end:skill==='B'?'El bloqueo usa las zonas de red 4, 3 o 2':'Usa una zona de 1 a 9',ok);}
 const sub=at(5);if(sub)row('12','Subzona',sub,/^[A-D]$/.test(sub)?'Subzona '+sub:'Usa A, B, C o D',/^[A-D]$/.test(sub));
 const st=at(6);if(st){const t=SKILL_TYPES[skill]?.[st];row('13','Tipo de golpe',st,t||'No definido para '+SKILL_NAMES[skill].toLowerCase(),!!t);}
 const pl=at(7);if(pl){const t=PLAYERS[skill]?.[pl];row('14','Jugadores',pl,t||'No definido para '+SKILL_NAMES[skill].toLowerCase(),!!t);}
 const sp=at(8);if(sp){const kind=outcome(skill,grade),t=SPECIALS[skill]?.[kind]?.[sp];row('15','Código especial',sp,t||`No existe en ${SKILL_NAMES[skill].toLowerCase()} con resultado de ${OUTCOME_NAMES[kind]}`,!!t);}
 const custom=tail.slice(9).replace(/~+$/,'');
 if(custom){if(custom.length>5)row('16–20','Personalizado',custom,'Máximo 5 caracteres',false);else row('16–20','Personalizado',custom,'Caracteres libres para buscar después');}
 return {team,player:Number(player),skill,rows,warnings};
}
