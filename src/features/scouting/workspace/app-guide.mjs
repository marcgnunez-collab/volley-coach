// In-app handbook (DV4 §12.6, p. 163): every chapter of the Data Volley 4 manual,
// its status in Volley Coach and where it is. «Hecho» = works; «Parcial» = works with
// limits written in the note; «Guardado» = setting stored, not yet applied;
// «No en navegador» / «Servicio externo» = cannot be done by a web app.
export const STATUS=Object.freeze(['Hecho','Parcial','Guardado','No en navegador','Servicio externo']);
const S='Scouting',H='Scouting → Herramientas',MS='Scouting → My Season',A='Análisis',CP='Scouting → Códigos Pro+';
export const GUIDE=Object.freeze([
 // 2 · Primer uso y temporada
 ['2.3','8–10','Temporada activa, nueva temporada y organizar temporadas','Hecho',MS+' → Temporada activa / Nueva temporada / Organizar temporadas','No se renombra ni borra una temporada con scoutings.'],
 ['2.3.3','11–14','Base de equipos: códigos, jugadores, líbero, nuevo, clonar, borrar, imprimir, exportar e importar','Hecho',MS+' → Equipos, o '+H+' → Base de equipos','El código del jugador no lleva año. Exporta en JSON propio.'],
 ['2.3.4','15–19','Tablas: efectos de punto, índice, correlaciones, eficiencia, combinaciones y llamadas','Hecho',CP+' → Tablas',''],
 ['2.4.1','20','Opciones del informe del partido: puntos por rotación, % de ataque, recepción perfecta, nota en número o símbolo y logo','Hecho',H+' → Opciones generales → Informe del partido','Desde V21.46.0 se aplican al Match Report (vista previa, PDF, imagen e impresión) y el logo también a los análisis impresos.'],
 ['2.4.2','21–22','Marcador en directo con plantilla HTML y palabras clave','Parcial',H+' → Opciones generales → Internet','Se descarga el HTML; el navegador no puede subirlo por FTP.'],
 ['2.4.3','22','VolleyBoard','Servicio externo',H+' → Opciones generales → VolleyBoard',''],
 ['2.4.4','23','Opciones de análisis (colores, orden, distribución, «atrás», combinaciones, rotación, imprimir composición, clic en rally)','Hecho',H+' → Opciones generales → Análisis','Desde V21.46.0 se aplican al calcular cada análisis. «Imprimir composición» añade «Imprimir análisis 1, 2…» en '+A+' → menú rojo → Impresiones.'],
 ['2.4.5','24','Media Plugin (federaciones)','Servicio externo',H+' → Opciones generales → Media Plugin',''],
 ['2.4.6','24–25','e-Scoresheet','Servicio externo',H+' → Opciones generales → e-Scoresheet',''],
 ['2.4.7','25','Vídeo de jugador: avance rápido 2×/3×/4×','Hecho',H+' → Opciones generales → Vídeo de jugador; botón ⏩ del vídeo',''],
 ['2.5.1','26–27','Opciones de scouting: fundamento, tipo y efecto por defecto','Hecho',H+' → Opciones de scouting → Scouting predeterminado',''],
 ['2.5.2','28–29','Normalización, saque automático, colocación automática, bloqueo predeterminado y modificación automática del código compuesto','Hecho',H+' → Opciones de scouting → Scouting general','La modificación automática actúa en el editor de la lista cuando la tabla de compuestos da una única equivalencia.'],
 ['2.5.3','29','Avanzado: alineación automática y menú de código extendido','Hecho',H+' → Opciones de scouting → Scouting avanzado; la pregunta sale tras cada side-out','Los dorsales respondidos rellenan «Reconstruir alineación».'],
 ['2.5.4','30','Reglamento: sets, puntos, cambios y tiempos','Hecho',H+' → Opciones de scouting → Reglamento',''],
 ['2.5.7','31–32','Verificación automática del rally','Hecho',H+' → Opciones de scouting → Verificación de datos',''],
 ['2.6','32–35','Reasignación del teclado y atajos predefinidos','Hecho',H+' → Reasignación del teclado',''],
 // 3 · Vídeo
 ['3.1','36–38','Captura: fuente, calidad, carpeta, grabar por tiempo','Hecho',H+' → Vídeo · Captura','Cámaras IP por RTSP: no en navegador.'],
 ['3.1.2','38','Programar la captura (inicio y fin), empezar ahora, detener','Hecho',H+' → Vídeo · Captura → Iniciar programación',''],
 ['3.1','38','Repetición con retardo y últimos 4 rallies','Hecho',H+' → Vídeo · Captura → Repetición',''],
 ['3.1.3','38–43','Capturadoras AverMedia','Parcial',H+' → Vídeo · Captura','Funcionan las que el equipo reconoce como cámara; los programas de la marca no.'],
 ['3.2','44–46','Streaming: transmitir y abrir','Hecho',H+' → Vídeo · Streaming','Ver con VLC: no en navegador.'],
 ['3.3','46–47','Convertir y unir vídeos en cola','Hecho',H+' → Vídeo · Convertir','Va a velocidad real.'],
 ['3.4','47','Carpeta de destino de vídeos','Parcial',H+' → Vídeo · Captura → Carpeta de destino','Importar desde Data Video: no disponible.'],
 // 4 · Scouting
 ['4.1','49–55','Código principal: equipo, dorsal, fundamento, tipo y valoración','Hecho',S+' → barra de código; botón «Sintaxis»',''],
 ['4.1.2','56–57','Combinaciones, llamadas, zonas, subzonas y conos','Hecho',S+' → «Sintaxis» → Zonas y conos; '+H+' → Opciones de scouting → Scouting general → Dirección del ataque por conos','Con la casilla marcada, la dirección del ataque desde esas zonas se guarda como cono (>C).'],
 ['4.1.3','58–59','Código extendido: tipo de golpe, jugadores y especiales','Hecho',S+' → Ctrl+Espacio o clic derecho en el código',''],
 ['4.2–4.3','59–61','Crear partido, datos del encuentro y alineaciones','Hecho',MS+' → New Match',''],
 ['4.4','62–64','Ventana de control del partido','Hecho',S,''],
 ['4.5','65–70','Lista de códigos: insertar, modificar, borrar (Supr), direcciones y coordenadas','Hecho',S+' → lista de códigos',''],
 ['4.5.3','71','Verificar códigos (VER)','Hecho',S+' → VER',''],
 ['4.6','71–72','Ventana de comandos: notas, lineup, update, report','Hecho',S+' → botones del panel',''],
 ['4.8','74','Asignar punto y deshacer el fin de rally','Hecho',S+' → teclas de punto; Deshacer',''],
 ['4.9','74–75','Cambios y tiempos muertos con límite del reglamento','Hecho',S+' → Cambios / Tiempo',''],
 ['4.10–4.11','75','Cerrar set, partido y scouting con comprobación','Hecho',S+' → Salir',''],
 ['4.12','76','Entrenamiento (Practice) y Alt+F','Hecho',MS+' → New Match → base de rivales → Entrenamiento (Practice); Alt+F vuelve a la pista',''],
 // 5–8 · Clientes
 ['5.1–5.4','77–84','Cliente web de banquillo: análisis, últimos rallies, directo, marcador y mensajes','Parcial','Banquillo (en otro dispositivo con la misma cuenta)','Usa la sincronización de la cuenta, no una IP local.'],
 ['5.2','79','Cliente web para prensa','Parcial','Compartir informes en PDF',''],
 ['5.5','84–86','Configuración de red en el pabellón','No en navegador','—','La app se conecta por internet.'],
 ['6','87–89','Data Volley Client','Parcial','Mismo equipo y cuenta en otro ordenador',''],
 ['7','90–92','Reader','Servicio externo','—','La app ya se abre en cualquier dispositivo.'],
 ['8','93–100','Player App: enviar partido o síntesis a jugadores','Parcial',MS+' → Síntesis → Compartir',''],
 // 9 · Partido y análisis
 ['9.1.1','101','Abrir y modificar un scout','Hecho',MS+' → Abrir',''],
 ['9.1.2','101','Exportar scout DVW','Hecho',MS+' → DVW','Formato .leg (DV2): no.'],
 ['9.1.3','102','Live score y ventana web','Parcial',H+' → Internet · Ventana web',''],
 ['9.1.4','102–106','Abrir vídeo, atajos, dibujar, cortar clip, alinear códigos y Smart Time','Hecho','Video Studio; atajos Espacio, −/+, Mayús+F9/F10/F11, Mayús+R, Mayús+F',''],
 ['9.2–9.3','106','Importar y borrar partidos','Hecho',MS+' → Importar / Eliminar',''],
 ['9.4','107–108','Filtrar partidos por fase, competición y equipo','Hecho',MS+' → filtros',''],
 ['9.5','109–112','Ventana de análisis: equipo, jugador, fundamento, rotación, set, fase, tipo de balón, zona de ataque, primera transición, filtro de códigos (7 reglas, AND/OR/fórmula) y filtro avanzado','Hecho',A+' → menú rojo → Análisis por jugador / fundamento / rotación → Nuevo…','Rehecho en V21.40.0 según el manual.'],
 ['9.5.1','113–114','Guardar análisis con carpeta y atajo, organizar, modificar, imprimir y exportar a Excel','Hecho',A+' → ventana de parámetros → Guardar; menú ☰ del análisis; Organizar análisis','Los guardados salen en el submenú de cada análisis.'],
 ['9.5.2–9.5.3','114–117','Análisis por jugador, fundamento y rotación con Ind, Eff, BP y pS; clic en la celda para ver las acciones','Hecho',A+' → menú rojo → Análisis por jugador / fundamento / rotación','Estadísticas generales (p. 116–117): '+A+' → menú rojo → Estadísticas generales; con varios partidos, media, desviación, mínimo y máximo.'],
 ['9.5.4–9.5.5','117–124','Zone Chart (elementos a ver, zona clásica o atacante objetivo, rotación ±) y Directions Chart (una pista o por combinación/rotación, ajustes, conos, tipo de ataque)','Hecho',A+' → menú rojo → Zone Chart / Directions Chart','Rehecho en V21.41.0. Guardar imagen crea un SVG.'],
 ['9.5.6–9.5.7','124–126','Análisis de puntos (break points por saque, ataque, bloqueo y errores del rival; % BP y % pSO) y Análisis de combinaciones (combinaciones en columnas)','Hecho',A+' → menú rojo → Análisis de puntos / Análisis de combinaciones','Rehecho en V21.42.0. Clic en una celda para ver sus jugadas.'],
 ['9.5.8','126–130','Worksheet: hoja de 18×40 con fórmulas estadísticas, matemáticas y macros, asistente fx, Work Up por jugador o rotación, formato, Excel e impresión','Hecho',A+' → menú rojo → Worksheet → Nuevo…','Rehecho en V21.42.0. Doble clic en una celda calculada para ver sus jugadas.'],
 ['9.5.9–9.5.10','130–134','Distribución consecutiva (jugada a jugada por rotación, con recepción, zona, marcador y combinación) y Distribución de llamadas (pistas por llamada con el recorrido del central y % C, F, B, P, S, −)','Hecho',A+' → menú rojo → Distribución consecutiva / Distribución de llamadas','Rehecho en V21.43.0. Ajustes de llamadas: cambio de campo, movimiento del central y alinear llamadas.'],
 ['9.5.11','135–136','Chart Analysis: hasta 6 funciones con asistente, por equipo, jugadores, rotaciones o sets; histograma, barras, líneas o tarta y asistente del gráfico en 6 pasos','Hecho',A+' → menú rojo → Chart Analysis → Nuevo…','Rehecho en V21.43.0. ☰ → Opciones del gráfico.'],
 ['9.5.12','137','Composición de pantalla: guarda los análisis abiertos, su orden y tamaño, y los vuelve a abrir','Hecho',A+' → menú rojo → Composición de pantalla','Botón derecho sobre una composición: abrir, actualizar, renombrar o borrar.'],
 ['9.5.13–9.5.14','137–138','Last Hits (últimas 4 valoraciones de cada fundamento por jugador) y Action details (códigos de cada rally en una línea, por marcador)','Hecho',A+' → menú rojo → Last Hits / Action details','Rehecho en V21.43.0. Con un partido abierto.'],
 ['9.6.1–9.6.4','139–142','Búsqueda libre (fila de código T N Fu Ti ± Cmb ZI ZF), por estadística, por rotación y avanzada; filtros Set / Rotación / a Rotación, duración de los clips, ver en vídeo, añadir al montaje y guardar','Hecho',A+' → menú rojo → Jugadas → Búsqueda libre / por estadística / por rotación / avanzada','Rehecho en V21.44.0. Doble clic o Intro sobre un código lo modifica en el editor de Scouting y se guarda en el scout (V21.46.0); solo en el scouting abierto.'],
 ['9.6.5','142–148','Montaje: montajes con carpetas, cola de análisis (búsquedas, guardados, «preguntar al procesar», vídeo, imagen), tiempo de los clips, Timeline (ocultar, cámara lenta, de interés, texto, inicio y fin, clonar, mover) y exportar como síntesis','Hecho',A+' → menú rojo → Jugadas → Montaje','Rehecho en V21.44.0. Exportar necesita el vídeo del partido cargado y sincronizado; luego se abre el exportador de vídeo. Importar .mon de Data Video 2007: no.'],
 ['9.7','148–152','Impresiones: Informe del partido, FIVB P2 y Play by Play (partido o sets elegidos), Secuencia de impresión (análisis guardados en orden) y Composición de impresión (hoja A4 vertical u horizontal con cuadrícula, análisis nuevos o guardados y textos que se mueven y cambian de tamaño)','Hecho',A+' → menú rojo → Impresiones','Rehecho en V21.45.0. El informe se abre en el centro de impresión con el tipo y los sets ya elegidos. No hay elección de idioma.'],
 ['10','153–154','Análisis histórico de varios partidos y de rivales','Hecho',A+' → Partidos (Ctrl o Mayús para elegir varios partidos); también Temporada → Histórico Pro','Con varios partidos, cada análisis del menú rojo es histórico.'],
 ['11','155–156','Archivo de síntesis con filtros y compartir','Hecho',MS+' → Síntesis, o '+H+' → Archivo de síntesis',''],
 // 12 · Herramientas
 ['12.1','157','Organizar análisis guardados','Hecho',A+' → menú rojo → Organizar análisis; Composición de pantalla → composiciones guardadas',''],
 ['12.2','158–159','Convertir combinaciones y llamadas entre catálogos','Hecho','Importar DVW → inspector → conversión',''],
 ['12.3','159–162','Validación de plantillas oficiales','Servicio externo','—','Necesita los datos de la federación.'],
 ['12.4','162','Cerrar todos los análisis','Hecho',A+' → menú rojo → Cerrar todos los análisis (Alt+T)','Ctrl+T lo reserva el navegador para abrir pestañas, por eso es Alt+T.'],
 ['12.5','162','Configurar impresora','Hecho','Diálogo de impresión del navegador',''],
 ['12.6','163','Manual dentro de la app','Hecho',H+' → Manual de la app',''],
 ['12.7','163–164','Idioma','Parcial','—','La app está en español.'],
 // 13 · Apéndice
 ['13','165–189','Ejemplos de saque, scout, compuestos, combinaciones, llamadas y worksheets','Hecho','Pruebas automáticas de la app',''],
].map(([section,pages,fn,status,where,note])=>Object.freeze({section,pages,fn,status,where,note})));
export function guideSummary(rows=GUIDE){const out=Object.fromEntries(STATUS.map(s=>[s,0]));for(const r of rows)out[r.status]++;return out;}
export function searchGuide(q,rows=GUIDE){const t=String(q||'').trim().toLowerCase();return t?rows.filter(r=>[r.section,r.pages,r.fn,r.where,r.note].join(' ').toLowerCase().includes(t)):[...rows];}
export function openGuide(win){
 const doc=win.document,el=(t,x='',a={})=>{const n=doc.createElement(t);if(x)n.textContent=x;for(const [k,v] of Object.entries(a))n.setAttribute(k,v);return n;};
 let d=doc.getElementById('vc21370-guide');if(!d){d=el('dialog','',{id:'vc21370-guide','aria-labelledby':'vc21370-guide-title'});doc.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());}
 const q=el('input','',{type:'search',placeholder:'Buscar función, página o menú','aria-label':'Buscar en el manual'}),table=el('table'),sum=el('p');
 const draw=()=>{const rows=searchGuide(q.value);table.replaceChildren();const h=el('tr');for(const x of ['Apartado','Págs.','Función','Estado','Dónde está','Nota'])h.append(el('th',x));table.append(h);for(const r of rows){const tr=el('tr','',{'data-status':r.status});for(const x of [r.section,r.pages,r.fn,r.status,r.where,r.note])tr.append(el('td',x));table.append(tr);}const s=guideSummary(rows);sum.textContent=STATUS.map(k=>`${k}: ${s[k]}`).join(' · ');};
 q.addEventListener('input',draw);
 const close=el('button','Cerrar',{type:'button'});close.addEventListener('click',()=>d.close());
 const wrap=el('div','',{class:'wrap'});wrap.append(table);
 d.replaceChildren(el('style',`#vc21370-guide{width:min(1100px,97vw);max-height:92dvh;padding:0;border:1px solid #111;background:#4a4a4a;color:#eee;font:13px Arial,sans-serif}#vc21370-guide::backdrop{background:#0008}#vc21370-guide header{background:#000;color:#fff;font-weight:700;text-align:center;padding:8px;font-size:15px}#vc21370-guide .bar{display:flex;gap:10px;align-items:center;padding:8px 12px;background:#5d5d5d}#vc21370-guide input{flex:1;padding:4px 6px}#vc21370-guide .wrap{max-height:70dvh;overflow:auto;padding:0 12px 10px}#vc21370-guide table{width:100%;border-collapse:collapse;background:#fff;color:#111;font-size:12px}#vc21370-guide th{position:sticky;top:0;background:#d8d8d8;text-align:left;padding:4px 6px}#vc21370-guide td{padding:3px 6px;border-top:1px solid #ddd;vertical-align:top}#vc21370-guide tr[data-status=Hecho] td:nth-child(4){color:#1a7a2a;font-weight:700}#vc21370-guide tr[data-status=Parcial] td:nth-child(4),#vc21370-guide tr[data-status=Guardado] td:nth-child(4){color:#9a6400;font-weight:700}#vc21370-guide tr[data-status="No en navegador"] td:nth-child(4),#vc21370-guide tr[data-status="Servicio externo"] td:nth-child(4){color:#777}#vc21370-guide p{margin:0;padding:6px 12px}#vc21370-guide button{background:#7a7a7a;color:#fff;border:1px solid #ddd;padding:3px 12px}`),el('header','Manual de la app · funciones de Data Volley 4 en Volley Coach',{id:'vc21370-guide-title'}),(()=>{const b=el('div','',{class:'bar'});b.append(q,close);return b;})(),sum,wrap);
 draw();if(!d.open)d.showModal();q.focus();return d;
}
