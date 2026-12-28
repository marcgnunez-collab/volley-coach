/* V21.57.0 — «Según el partido» in the training calendar: what failed in a match and
 * exercises of the library to work on it. Reads the scouting; writes only the chosen
 * training, through the save() of the training core. */
import {normalizeAnalysisMatch} from '../../analytics/analysis-normalizer';
import {asList,asRecord} from '../../../domain/model';
import {findMatchFocus,suggestExercises,addToPlan,type FocusExercise,type FocusPlan,type FocusSection,type FocusSkill,type MatchFocus} from '../match-focus';

interface Plan extends FocusPlan {id:number;fecha:string;realizado?:boolean;historialId?:unknown;}
// Shared lexical state of the classic training core (002-core-training).
declare const baseDeDatos:FocusExercise[];
declare const planificacion:Plan[];
declare const historial:Plan[];
declare const sesionActual:number[];
declare const meta:{objetivo?:string;planificacionId?:number|null;seccionesEjercicios?:Record<string,string>};
declare const EQUIPOS:Record<string,{nombre:string}>;
declare const equipoActivo:string;
declare let semanaBase:Date;
declare function save():void;
declare function renderPlanificacion():void;
declare function renderizarSesion():void;
declare function cargarMeta():void;
declare function snapshotEjercicioCompleto(e:FocusExercise):FocusExercise;
declare function seccionNaturalEjercicio(e:FocusExercise):string;
declare function fechaLocalISO(d?:Date):string;

type Host=Window&{VC_SCOUT_VIDEO_BRIDGE?:{getMatches?:()=>unknown[]}};
const LABELS:Record<FocusSkill,readonly [title:string,failure:string]>={
 R:['Recepción','recepciones malas o falladas'],S:['Saque','saques fallados'],A:['Ataque','ataques fallados o bloqueados'],
 B:['Bloqueo','bloqueos fallados'],D:['Defensa','defensas falladas'],E:['Colocación','colocaciones malas o falladas'],
 K1:['Punto tras recibir','puntos perdidos cuando sacaba el rival']
};
const STAGE_LABELS:Record<FocusSection,string>={tecnica:'Técnica',especifico:'Específico',aplicado:'Juego aplicado',juego:'Juego real'};
const percent=(f:{failed:number;total:number})=>Math.round(100*f.failed/f.total);
const shiftDate=(days:number)=>{const d=new Date();d.setDate(d.getDate()+days);return fechaLocalISO(d);};
const day=(iso:string)=>/^\d{4}-\d{2}-\d{2}/.test(iso)?new Date(iso.slice(0,10)+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'}):'Sin fecha';

const STYLE=`#vc2156-match-training{width:min(760px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);padding:0;border:1px solid #cbd8e5;border-radius:14px;background:#f5f8fc;color:#172b43;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 18px 50px #0b1c3059}
#vc2156-match-training[open]{display:flex;flex-direction:column}
#vc2156-match-training::backdrop{background:#0b1c3080}
#vc2156-match-training *{box-sizing:border-box}
#vc2156-match-training header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 18px;background:#fff;border-bottom:1px solid #d5e0eb}
#vc2156-match-training h2{margin:0;padding:0;border:0;font:700 17px/1.3 inherit;font-family:inherit;color:#172b43}
#vc2156-match-training .mt-body{padding:16px 18px;overflow:auto;display:grid;gap:12px;align-content:start}
#vc2156-match-training label.mt-field{display:grid;gap:4px;font-weight:600;font-size:13px;min-width:0}
#vc2156-match-training select,#vc2156-match-training input[type=date]{width:100%;min-height:44px;margin:0;padding:8px 10px;border:1px solid #8ba0b5;border-radius:8px;background:#fff;color:#172b43;font:inherit;font-weight:500}
#vc2156-match-training section{background:#fff;border:1px solid #d5e0eb;border-radius:12px;padding:14px}
#vc2156-match-training h3{margin:0;padding:0;border:0;font:700 16px/1.35 inherit;font-family:inherit;color:#172b43}
#vc2156-match-training p{margin:4px 0 0;color:#40566d;font-size:14px}
#vc2156-match-training .mt-row{display:flex;align-items:center;gap:8px;margin-top:8px;border-top:1px solid #e4ebf2;padding-top:8px}
#vc2156-match-training .mt-row label{flex:1;min-width:0;min-height:44px;display:flex;align-items:center;gap:12px;margin:0;cursor:pointer}
#vc2156-match-training .mt-row input{flex:none;width:20px;height:20px;margin:0;accent-color:#1f66c1}
#vc2156-match-training .mt-row span{min-width:0;overflow-wrap:anywhere}
#vc2156-match-training .mt-row b,#vc2156-match-training .mt-row small{display:block}
#vc2156-match-training .mt-row small{color:#40566d;font-size:12.5px}
#vc2156-match-training button{min-height:44px;min-width:44px;margin:0;padding:8px 14px;border:1px solid #8ba0b5;border-radius:8px;background:#fff;color:#1b4f8f;font:600 14px/1.2 inherit;font-family:inherit;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer}
#vc2156-match-training footer{display:flex;flex-wrap:wrap;align-items:end;gap:10px;padding:12px 18px;border-top:1px solid #d5e0eb;background:#fff}
#vc2156-match-training footer .mt-field{flex:1 1 170px}
#vc2156-match-training button.mt-save{background:#1f5fb4;border-color:#1f5fb4;color:#fff}
#vc2156-match-training button:disabled{background:#e4ebf2;border-color:#cbd8e5;color:#51667c;cursor:default}
#vc2156-match-training [hidden]{display:none!important}
#vc2156-match-training :focus-visible{outline:3px solid #f0a02c;outline-offset:2px}
@media(min-width:761px){#planificacion .planning-toolbar{grid-template-columns:auto 1fr auto auto}}
#vc2156-open{min-height:44px}
#vc2156-saved{grid-column:1/-1;margin:0;color:#1d6b45;font-size:14px;font-weight:600}
#vc2156-saved:empty{display:none}
@media(max-width:560px){#vc2156-match-training footer .mt-save{flex:1 1 100%}}`;

export function installMatchTraining(win:Host):boolean{
 const d=win.document,toolbar=d.querySelector('#planificacion .planning-toolbar');
 if(!toolbar||d.getElementById('vc2156-open'))return false;
 const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',className='')=>{const el=d.createElement(tag);el.textContent=text;if(className)el.className=className;return el;};
 const button=(text:string,run:()=>void,className='')=>{const b=make('button',text,className);b.type='button';b.addEventListener('click',run);return b;};
 const field=(text:string,control:HTMLElement)=>{const l=make('label',text,'mt-field');l.append(control);return l;};
 const option=(value:string,text:string)=>{const o=make('option',text);o.value=value;return o;};

 const open=button('Según el partido',()=>show(),'ghost');open.id='vc2156-open';
 const saved=make('p');saved.id='vc2156-saved';saved.setAttribute('role','status');
 toolbar.querySelector('.planning-quick-create')?.before(open);if(!open.isConnected)toolbar.append(open);
 toolbar.append(saved);

 const dialog=make('dialog');dialog.id='vc2156-match-training';dialog.setAttribute('aria-labelledby','vc2156-title');
 const title=make('h2','Del partido al entrenamiento');title.id='vc2156-title';
 const header=make('header');header.append(title,button('Cerrar',()=>dialog.close()));
 const match=make('select'),results=make('div'),body=make('div','','mt-body');
 const matchField=field('Partido',match);results.style.cssText='display:grid;gap:12px';results.setAttribute('aria-live','polite');body.append(matchField,results);
 const target=make('select'),date=make('input');date.type='date';
 const dateField=field('Día',date),footer=make('footer'),add=button('',()=>store(),'mt-save');
 footer.append(field('Guardar en',target),dateField,add);
 dialog.append(header,body,footer);d.head.append(make('style',STYLE));d.body.append(dialog);

 let matches:Record<string,unknown>[]=[],focuses:MatchFocus[]=[];
 const chosen=new Map<string,{exercise:FocusExercise;checked:boolean;focus:number}>();
 const selection=()=>[...chosen.values()].filter(c=>c.checked);
 function refresh(){
  const n=selection().length;dateField.hidden=target.value!=='new';
  add.textContent=n?`Añadir ${n} ${n===1?'ejercicio':'ejercicios'}`:'Elige algún ejercicio';
  add.disabled=!n||target.value==='new'&&!date.value;
 }
 match.addEventListener('change',analyse);target.addEventListener('change',refresh);date.addEventListener('input',refresh);
 dialog.addEventListener('close',()=>open.focus());

 function show(){
  saved.textContent='';
  matches=(win.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()??[]).flatMap(m=>{const row=asRecord(m);
   return row&&asList(row.sets).some(s=>asList(asRecord(s)?.rallies).length)?[row]:[];})
   .sort((a,b)=>String(b.date??'').localeCompare(String(a.date??''))||Number(b.id)-Number(a.id));
  match.replaceChildren(...matches.map((m,i)=>option(String(i),`${day(String(m.date??''))} · ${String(m.opponent||'Rival')}`)));
  matchField.hidden=!matches.length;
  const today=shiftDate(0),limit=shiftDate(7);
  const pending=planificacion.filter(p=>!p.realizado&&!p.historialId&&p.fecha>=today&&p.fecha<=limit).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  target.replaceChildren(option('new','Entrenamiento nuevo'),...pending.map(p=>option(String(p.id),`${day(p.fecha)} · ${p.objetivo||'Sin objetivo'}`)));
  target.value=String(pending.find(p=>!p.ejercicios?.length)?.id??'new');
  date.min=today;date.value=shiftDate(1);
  analyse();dialog.showModal();
 }
 function analyse(){
  chosen.clear();results.replaceChildren();
  const index=Number(match.value),current=matches[index];
  footer.hidden=!current;
  if(!current){results.append(make('p','Todavía no hay partidos con scouting en este equipo. Cuando registres uno, aquí verás qué falló y con qué ejercicios trabajarlo.'));return;}
  focuses=findMatchFocus(normalizeAnalysisMatch(current),matches.slice(index+1,index+6).map(normalizeAnalysisMatch));
  footer.hidden=!focuses.length;
  if(!focuses.length)results.append(make('p','Ningún fundamento falló más de lo normal en este partido, o hay muy pocas acciones registradas para saberlo.'));
  const since=shiftDate(-14),recent=new Set([...historial,...planificacion].filter(p=>p.fecha>=since).flatMap(p=>(p.ejercicios??[]).map(e=>e.id)));
  const suggestions=suggestExercises(baseDeDatos,focuses,recent);
  focuses.forEach((focus,i)=>{
   const [name,failure]=LABELS[focus.skill],box=make('section'),r=focus.rotation;
   box.append(make('h3',name+(r?` · rotación ${r.number}`:'')));
   const facts=[`${focus.failed} de ${focus.total} ${failure} (${percent(focus)}\u00a0%).`];
   if(r)facts.push(`En la rotación ${r.number}: ${r.failed} de ${r.total} (${percent(r)}\u00a0%).`);
   if(focus.previousPct!==null)facts.push(`En los partidos anteriores: ${focus.previousPct}\u00a0%.`);
   box.append(make('p',facts.join(' ')));
   if(!suggestions[i].length)box.append(make('p','No hay más ejercicios de esto en tu biblioteca.'));
   // Only the main failure starts selected: three exercises, not a whole session.
   suggestions[i].forEach((stage,s)=>box.append(row(`${i}:${s}`,i,STAGE_LABELS[stage.section],stage.options)));
   results.append(box);
  });
  refresh();
 }
 function row(key:string,focus:number,stage:string,options:readonly FocusExercise[]){
  const line=make('div','','mt-row'),label=make('label'),check=make('input'),text=make('span'),name=make('b'),detail=make('small');
  const entry={exercise:options[0],checked:focus===0,focus};chosen.set(key,entry);
  check.type='checkbox';check.checked=entry.checked;check.addEventListener('change',()=>{entry.checked=check.checked;refresh();});
  const paint=()=>{const e=entry.exercise,minutes=Number(e.tiempo)||0;name.textContent=e.nombre||'Ejercicio';detail.textContent=[stage,minutes?minutes+' min':'',e.objetivo].filter(Boolean).join(' · ');};
  text.append(name,detail);label.append(check,text);line.append(label);paint();
  if(options.length>1){const other=button('Otro',()=>{entry.exercise=options[(options.indexOf(entry.exercise)+1)%options.length];paint();});other.setAttribute('aria-label','Proponer otro ejercicio de '+stage);line.append(other);}
  return line;
 }
 function store(){
  const picked=selection();if(!picked.length)return;
  const objective=[...new Set(picked.map(c=>{const f=focuses[c.focus];return LABELS[f.skill][0]+(f.rotation?` en rotación ${f.rotation.number}`:'');}))].join(' + ');
  const items=picked.map(c=>({exercise:snapshotEjercicioCompleto(c.exercise),section:seccionNaturalEjercicio(c.exercise)}));
  const now=new Date().toISOString();
  let index=planificacion.findIndex(p=>String(p.id)===target.value);
  if(index<0){
   index=planificacion.push({id:Date.now(),fecha:date.value,equipo:EQUIPOS[equipoActivo].nombre,jugadores:'',objetivo:'',duracionObjetivo:'',intensidad:'Media',calentamiento:'',notas:'',notasBloques:{},ejercicios:[],seccionesEjercicios:{},realizado:false,historialId:null,creadoDesdePlanificacion:true,creadoEn:Date.now()} as Plan)-1;
  }
  const plan=planificacion[index],before=plan.ejercicios?.length??0,next=addToPlan(plan,items,objective,now);
  planificacion[index]=next;
  // The open session rewrites its own training on save(): give it the same exercises.
  if(Number(meta.planificacionId)===Number(next.id)){
   for(const {exercise,section} of items)if(!sesionActual.includes(exercise.id)){sesionActual.push(exercise.id);(meta.seccionesEjercicios??={})[String(exercise.id)]=section;}
   meta.objetivo||=objective;cargarMeta();renderizarSesion();
  }
  save();semanaBase=new Date(next.fecha+'T12:00:00');renderPlanificacion();
  const added=next.ejercicios.length-before;
  dialog.close();
  saved.textContent=`${added} ${added===1?'ejercicio añadido':'ejercicios añadidos'} al entrenamiento del ${day(next.fecha)}.`;
 }
 return true;
}
