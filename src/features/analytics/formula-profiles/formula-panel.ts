import {CONTACT_GRADES} from '../../../domain/contact-statistics';
import {FORMULA_SKILLS,defaultFormulaProfile,readFormulaProfile,evaluateFormulaProfile,formatFormulaIndex,type FormulaProfile,type FormulaSkill,type IndexFormat} from '../../../domain/dv-formula-profile';
import {normalizeAnalysisMatch} from '../analysis-normalizer';
import {loadFormulaProfile,saveFormulaProfile,type FormulaScope} from './profile-storage';
type FormulaWindow=Window&{VC_SCOUT_VIDEO_BRIDGE?:{getTeamId?:()=>unknown;getMatches?:()=>unknown[];getActive?:()=>unknown}};
const labels:Record<FormulaSkill,string>={S:'Saque',R:'Recepción',A:'Ataque',B:'Bloqueo',D:'Defensa',E:'Colocación',F:'Free ball'};
export function installFormulaPanel(win:FormulaWindow):void{
 const d=win.document,host=d.getElementById('scout-analysis');if(!host||d.getElementById('vc2181-formulas'))return;
 const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{const el=d.createElement(tag);el.textContent=text;return el;};
 const panel=make('details');panel.id='vc2181-formulas';panel.className='scout-analysis-panel wide';
 panel.append(make('summary','Tablas DV4 · Eficiencia e índice IND'));
 const body=make('div'),scopeLine=make('p'),status=make('p');status.setAttribute('role','status');
 const season=make('input');season.placeholder='Ej. 2026–2027';season.maxLength=100;season.setAttribute('aria-label','Temporada del perfil');
 const match=make('select');match.setAttribute('aria-label','Partido para calcular las fórmulas');
 const side=make('select');side.setAttribute('aria-label','Equipo analizado');for(const [v,t] of [['ours','Equipo propio'],['opponent','Rival']]){const o=make('option',t);o.value=v;side.append(o);}
 const buttons=make('div');const button=(text:string,fn:()=>void)=>{const b=make('button',text);b.type='button';b.className='ghost';b.addEventListener('click',fn);buttons.append(b);return b;};
 const editor=make('div'),results=make('div');editor.style.overflowX='auto';results.style.overflowX='auto';
 let scope:FormulaScope|null=null,profile=defaultFormulaProfile(),readControls:()=>FormulaProfile|null=()=>null;
 const team=()=>String(win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??'');
 const storage={getItem:(k:string)=>win.localStorage.getItem(k),setItem:(k:string,v:string)=>win.localStorage.setItem(k,v)};
 const current=()=>!!scope&&scope.team===team()&&scope.season===season.value.trim();
 const nativeMatches=()=>{const rows=win.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.();return Array.isArray(rows)?rows.filter((x):x is {id:string|number;date?:unknown;opponent?:unknown}=>!!x&&typeof x==='object'&&['number','string'].includes(typeof (x as {id?:unknown}).id)):[];};
 function populateMatches(){const old=match.value,rows=nativeMatches();match.replaceChildren();const blank=make('option','Selecciona un partido');blank.value='';match.append(blank);for(const m of rows){const o=make('option',`${String(m.date??'')} · ${String(m.opponent??'Rival')} · ${m.id}`);o.value=String(m.id);match.append(o);}if(rows.some(m=>String(m.id)===old))match.value=old;}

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
 function invalidate(){results.replaceChildren();if(!current()){editor.replaceChildren();status.textContent='Carga un perfil para el equipo y temporada indicados.';}}
 function load(){const t=team(),s=season.value.trim();if(!t||!s){status.textContent='Indica la temporada y selecciona un equipo activo.';return;}scope={team:t,season:s};populateMatches();const r=loadFormulaProfile(storage,scope);profile=r.profile;scopeLine.textContent='Equipo: '+t+' · Perfil de temporada: '+s;status.textContent=r.status==='saved'?'Perfil local cargado.':r.status==='default'?'Valores de referencia del manual (no certificados).':'Perfil inaccesible o inválido; se muestran valores de referencia. No se ha sobrescrito.';results.replaceChildren();renderEditor();}
 function checked(){if(!current()){invalidate();return null;}const p=readControls();if(!p)status.textContent='Revisa símbolos sin duplicados, pesos −5 a 10 y factores positivos (máximo 10000).';return p;}
 function preview(){results.replaceChildren();const p=checked();if(!p)return;const id=match.value;const matches=nativeMatches();const selected=matches.filter(x=>String(x.id)===id);const m=id&&selected.length===1?selected[0]:null;if(!m){status.textContent='Selecciona un partido válido en Análisis.';return;}
  const data=normalizeAnalysisMatch(m),rows=data.rallies.filter(r=>r.closed).flatMap(r=>r.contacts).filter(c=>c.team===side.value);const table=make('table'),h=make('tr');for(const s of ['Fundamento','Total','Valorados','Sin valoración',...CONTACT_GRADES,...(p.hideEfficiency?[]:['E%']),...(p.hideIndex?[]:['IND'])])h.append(make('th',s));table.append(h);
  for(const s of FORMULA_SKILLS){const v=evaluateFormulaProfile(rows,s,p),r=make('tr');for(const x of [labels[s],v.recorded,v.rated,v.missing,...CONTACT_GRADES.map(g=>v.counts[g]),...(p.hideEfficiency?[]:[v.efficiencyPct===null?'—':v.efficiencyPct.toFixed(1)+'%']),...(p.hideIndex?[]:[formatFormulaIndex(v.index,p.format)])])r.append(make('td',String(x)));table.append(r);}
  results.append(make('p',`Vista calculada · Partido ${id} · ${side.options[side.selectedIndex].text} · perfil ${scope!.season} · solo rallies cerrados, denominador de contactos valorados.`),table);status.textContent='Cálculo actualizado con el borrador de fórmulas. No altera partidos ni informes existentes.';
 }
 button('Cargar perfil',load);button('Guardar perfil local',()=>{const p=checked();if(!p||!scope)return;if(!win.confirm('Guardar las fórmulas del perfil de temporada '+scope.season+' para este equipo?'))return;status.textContent=saveFormulaProfile(storage,scope,p)?'Perfil guardado en este dispositivo.':'No se ha podido guardar el perfil.';});button('Restaurar valores DV4 (borrador)',()=>{if(!current()){invalidate();return;}profile=defaultFormulaProfile();renderEditor();results.replaceChildren();status.textContent='Valores restaurados en borrador; guarda para conservarlos.';});button('Calcular partido seleccionado',preview);
 season.addEventListener('input',invalidate);side.addEventListener('change',()=>results.replaceChildren());match.addEventListener('change',()=>results.replaceChildren());panel.addEventListener('toggle',()=>{if(panel.open){populateMatches();invalidate();}else results.replaceChildren();});
 body.append(make('p','Tablas de referencia Professional 4.03.13. Selecciona explícitamente el perfil de temporada: aún no se asigna automáticamente a los partidos. Preferencias locales, no sincronizadas. No modifica los informes ni el historial.'),season,match,side,buttons,scopeLine,status,editor,results);panel.append(body);host.insertBefore(panel,host.firstChild);
}
