import {CONTACT_GRADES} from '../../../domain/contact-statistics';
import {FORMULA_SKILLS,defaultFormulaProfile,readFormulaProfile,formatFormulaIndex,type FormulaProfile,type FormulaSkill,type IndexFormat} from '../../../domain/dv-formula-profile';
import {calculateSkillStatistics,SKILL_LABELS} from '../skill-statistics/skill-statistics';
import type {Rotation} from '../../../domain/model';
import {normalizeAnalysisMatch} from '../analysis-normalizer';
import {loadFormulaProfile,saveFormulaProfile,type FormulaScope} from './profile-storage';
type FormulaWindow=Window&{VC_SCOUT_VIDEO_BRIDGE?:{getTeamId?:()=>unknown;getMatches?:()=>unknown[];getActive?:()=>unknown}};
const labels=SKILL_LABELS;
export function installFormulaPanel(win:FormulaWindow):void{
 const d=win.document,host=d.getElementById('scout-analysis');if(!host||d.getElementById('vc2181-formulas'))return;
 const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{const el=d.createElement(tag);el.textContent=text;return el;};
 const panel=make('details');panel.id='vc2181-formulas';panel.className='scout-analysis-panel wide';
 panel.append(make('summary','Tablas DV4 · Eficiencia e índice IND'));
 const body=make('div'),scopeLine=make('p'),status=make('p');status.setAttribute('role','status');
 const season=make('input');season.placeholder='Ej. 2026–2027';season.maxLength=100;season.setAttribute('aria-label','Temporada del perfil');
 const match=make('select');match.setAttribute('aria-label','Partido para calcular las fórmulas');
 const side=make('select');side.setAttribute('aria-label','Equipo analizado');for(const [v,t] of [['ours','Equipo propio'],['opponent','Rival']]){const o=make('option',t);o.value=v;side.append(o);}
 const filters=make('div');
 const selectFilter=(label:string,options:readonly (readonly [string,string])[])=>{const wrapper=make('label',label+' '),control=make('select');control.setAttribute('aria-label',label);for(const [v,t] of options){const o=make('option',t);o.value=v;control.append(o);}wrapper.append(control);filters.append(wrapper);return control;};
 const setFilter=selectFilter('Set',[['','Todos los sets']]);
 const rotation=selectFilter('Rotación',[['','Todas las rotaciones'],...Array.from({length:6},(_,i)=>[String(i+1),'P'+(i+1)] as const)]);
 const skill=selectFilter('Fundamento',[['','Todos los fundamentos'],...FORMULA_SKILLS.map(s=>[s,labels[s]] as const)]);
 const display=selectFilter('Valoraciones',[['both','Cantidad y porcentaje'],['count','Cantidad'],['percent','Porcentaje']]);
 const buttons=make('div');const button=(text:string,fn:()=>void)=>{const b=make('button',text);b.type='button';b.className='ghost';b.addEventListener('click',fn);buttons.append(b);return b;};
 const editor=make('div'),results=make('div');editor.style.overflowX='auto';results.style.overflowX='auto';
 let scope:FormulaScope|null=null,profile=defaultFormulaProfile(),readControls:()=>FormulaProfile|null=()=>null;
 const team=()=>String(win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??'');
 const storage={getItem:(k:string)=>win.localStorage.getItem(k),setItem:(k:string,v:string)=>win.localStorage.setItem(k,v)};
 const current=()=>!!scope&&scope.team===team()&&scope.season===season.value.trim();
 const nativeMatches=()=>{const rows=win.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.();return Array.isArray(rows)?rows.filter((x):x is {id:string|number;date?:unknown;opponent?:unknown}=>!!x&&typeof x==='object'&&['number','string'].includes(typeof (x as {id?:unknown}).id)):[];};
 function populateMatches(){const old=match.value,rows=nativeMatches();match.replaceChildren();const blank=make('option','Selecciona un partido');blank.value='';match.append(blank);for(const m of rows){const o=make('option',`${String(m.date??'')} · ${String(m.opponent??'Rival')} · ${m.id}`);o.value=String(m.id);match.append(o);}if(rows.some(m=>String(m.id)===old))match.value=old;populateSets();}
 function selectedMatch(){const found=nativeMatches().filter(m=>String(m.id)===match.value);return match.value&&found.length===1?found[0]:null;}
 function populateSets(){const previous=setFilter.value,m=selectedMatch();setFilter.replaceChildren();const blank=make('option','Todos los sets');blank.value='';setFilter.append(blank);if(!m)return;const sets=[...new Set(normalizeAnalysisMatch(m).rallies.map(r=>r.set))].sort((a,b)=>a-b);for(const n of sets){const o=make('option','Set '+n);o.value=String(n);setFilter.append(o);}if(sets.some(n=>String(n)===previous))setFilter.value=previous;}

 function renderEditor(){
  editor.replaceChildren();const table=make('table');const head=make('tr');for(const s of ['Fundamento','Positivos','Negativos',...CONTACT_GRADES,'Factor'])head.append(make('th',s));table.append(head);
  const fields=new Map<FormulaSkill,{pos:HTMLInputElement;neg:HTMLInputElement;weights:HTMLInputElement[];factor:HTMLInputElement}>();
  const input=(row:HTMLTableRowElement,value:string,aria:string,numeric=false)=>{const td=make('td'),i=make('input');i.value=value;i.setAttribute('aria-label',aria);i.style.width=numeric?'64px':'88px';if(numeric){i.type='number';i.step='any';}else i.maxLength=6;td.append(i);row.append(td);return i;};
  for(const s of FORMULA_SKILLS){const row=make('tr'),r=profile.rules[s];row.append(make('th',labels[s]));const pos=input(row,r.efficiency.positive,labels[s]+' positivos'),neg=input(row,r.efficiency.negative,labels[s]+' negativos');const weights=CONTACT_GRADES.map(g=>input(row,String(r.weights[g]),labels[s]+' peso '+g,true));const factor=input(row,String(r.factor),labels[s]+' factor',true);fields.set(s,{pos,neg,weights,factor});table.append(row);}editor.append(table);
  const format=make('select');format.setAttribute('aria-label','Formato IND');for(const [v,t] of [['integer','Entero'],['decimal','Decimal'],['percent','Porcentaje (factor explícito)']]){const o=make('option',t);o.value=v;format.append(o);}format.value=profile.format;
  const check=(text:string,checked:boolean)=>{const label=make('label'),c=make('input');c.type='checkbox';c.checked=checked;label.append(c,d.createTextNode(text));editor.append(label);return c;};
  editor.append(make('span','Formato IND: '),format);const he=check(' Ocultar eficiencia ',profile.hideEfficiency),hi=check(' Ocultar IND ',profile.hideIndex);
  readControls=()=>{const p=defaultFormulaProfile();p.hideEfficiency=he.checked;p.hideIndex=hi.checked;p.format=format.value as IndexFormat;for(const s of FORMULA_SKILLS){const f=fields.get(s)!;if([...f.weights,f.factor].some(i=>!i.value.trim()))return null;p.rules[s]={efficiency:{positive:f.pos.value.trim(),negative:f.neg.value.trim()},weights:Object.fromEntries(CONTACT_GRADES.map((g,i)=>[g,Number(f.weights[i].value)])) as FormulaProfile['rules'][FormulaSkill]['weights'],factor:Number(f.factor.value)};}return readFormulaProfile(p);};
 }
 function invalidate(){results.replaceChildren();if(!current()){scope=null;readControls=()=>null;editor.replaceChildren();status.textContent='Carga un perfil para el equipo y temporada indicados.';}}
 function load(){const t=team(),s=season.value.trim();if(!t||!s){status.textContent='Indica la temporada y selecciona un equipo activo.';return;}scope={team:t,season:s};populateMatches();const r=loadFormulaProfile(storage,scope);profile=r.profile;scopeLine.textContent='Equipo: '+t+' · Perfil de temporada: '+s;status.textContent=r.status==='saved'?'Perfil local cargado.':r.status==='default'?'Valores de referencia del manual (no certificados).':'Perfil inaccesible o inválido; se muestran valores de referencia. No se ha sobrescrito.';results.replaceChildren();renderEditor();}
 function checked(){if(!current()){invalidate();return null;}const p=readControls();if(!p)status.textContent='Revisa símbolos sin duplicados, pesos −5 a 10 y factores positivos (máximo 10000).';return p;}
 function preview(){results.replaceChildren();const p=checked();if(!p)return;const m=selectedMatch();if(!m){status.textContent='Selecciona un partido válido en Análisis.';return;}
  const data=normalizeAnalysisMatch(m),set=setFilter.value?Number(setFilter.value):null;
  if(set!==null&&!data.rallies.some(r=>r.set===set)){status.textContent='El set seleccionado ya no está disponible.';return;}
  const sideValue=side.value;if(sideValue!=='ours'&&sideValue!=='opponent')return;
  const report=calculateSkillStatistics(data,{team:sideValue,set,rotation:rotation.value?Number(rotation.value) as Rotation:null,skill:skill.value?skill.value as FormulaSkill:null},p);
  const table=make('table'),caption=make('caption','Análisis por fundamento · '+(set===null?'Todos los sets':'Set '+set)+' · '+(rotation.value?'P'+rotation.value:'Todas las rotaciones'));table.append(caption);
  const h=make('tr'),head=make('thead');for(const s of ['Fundamento',...(p.hideIndex?[]:['IND']),...(p.hideEfficiency?[]:['E%']),'Total','Valorados','Sin valoración',...CONTACT_GRADES,'Positivos (perfil)','Negativos (perfil)']){const th=make('th',s);th.scope='col';h.append(th);}head.append(h);table.append(head);
  const pct=(v:number|null)=>v===null?'—':v.toFixed(1)+'%';
  const value=(n:number,rate:number|null)=>display.value==='count'?String(n):display.value==='percent'?pct(rate):n+' · '+pct(rate);
  const tbody=make('tbody');for(const v of report.rows){const r=make('tr'),name=make('th',labels[v.skill]);name.scope='row';r.append(name);for(const x of [...(p.hideIndex?[]:[formatFormulaIndex(v.index,p.format)]),...(p.hideEfficiency?[]:[pct(v.efficiencyPct)]),v.recorded,v.rated,v.missing,...CONTACT_GRADES.map(g=>value(v.counts[g],v.gradePercentages[g])),value(v.positiveCount,v.positivePct),value(v.negativeCount,v.negativePct)])r.append(make('td',String(x)));tbody.append(r);}table.append(tbody);
  results.append(make('p',`Vista calculada · Partido ${m.id} · ${side.options[side.selectedIndex].text} · perfil ${scope!.season} · solo rallies cerrados, denominador de contactos valorados.`),make('p',`${report.rallies} rallies · ${report.recorded} contactos de los fundamentos seleccionados · ${report.rated} valorados · ${report.missing} sin valoración. ${report.unknownRotationRallies} rallies sin rotación conocida (excluidos si filtras por rotación). ${report.unknownTeamContacts} contactos sin equipo y ${report.otherSkillContacts} de otros fundamentos/códigos excluidos.`),table,make('p','Positivos y negativos corresponden a los símbolos del perfil de eficiencia, no a una positividad universal. — indica ausencia de muestra; no se sustituye por cero. No se combinan porcentajes de fundamentos distintos.'));
  if(data.issues.some(i=>['duplicate-set','duplicate-rally','duplicate-action'].includes(i.type)))results.append(make('p','Aviso: se han detectado identificadores duplicados en el scouting; revisa el partido antes de interpretar el resultado.'));
  status.textContent='Cálculo actualizado con el borrador de fórmulas. No altera partidos ni informes existentes.';
 }
 button('Cargar perfil',load);button('Guardar perfil local',()=>{const p=checked();if(!p||!scope)return;if(!win.confirm('Guardar las fórmulas del perfil de temporada '+scope.season+' para este equipo?'))return;status.textContent=saveFormulaProfile(storage,scope,p)?'Perfil guardado en este dispositivo.':'No se ha podido guardar el perfil.';});button('Restaurar valores DV4 (borrador)',()=>{if(!current()){invalidate();return;}profile=defaultFormulaProfile();renderEditor();results.replaceChildren();status.textContent='Valores restaurados en borrador; guarda para conservarlos.';});button('Calcular partido seleccionado',preview);
 season.addEventListener('input',invalidate);for(const f of [side,setFilter,rotation,skill,display])f.addEventListener('change',()=>results.replaceChildren());match.addEventListener('change',()=>{setFilter.value='';populateSets();results.replaceChildren();});editor.addEventListener('input',()=>results.replaceChildren());editor.addEventListener('change',()=>results.replaceChildren());panel.addEventListener('toggle',()=>{if(panel.open){populateMatches();invalidate();}else results.replaceChildren();});
 body.append(make('p','Tablas de referencia Professional 4.03.13. Selecciona explícitamente el perfil de temporada: aún no se asigna automáticamente a los partidos. Preferencias locales, no sincronizadas. No modifica los informes ni el historial.'),season,match,side,filters,buttons,scopeLine,status,editor,results);panel.append(body);host.insertBefore(panel,host.firstChild);
}
