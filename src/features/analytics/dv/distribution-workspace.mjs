// V21.43.0 · DV4 pp. 130–138: the windows of part 4 that differ from the standard parameter
// window: Chart Analysis (selections, function wizard, graph wizard), Setter call settings,
// Last Hits / Action details filters, and Screen Composition (saved window layouts).
import {MAX_CHART_SELECTIONS,CHART_DETAILS} from './distribution-engine.mjs';
import {chartSVG,defaultChartOptions} from './distribution-views.mjs';
import {STAT_FUNCTIONS,wizardFormula} from './worksheet-engine.mjs';
import {BALL_TYPES,GRADES} from './analysis-engine.mjs';

export const CHART_TYPES=Object.freeze([['bars','Histograma'],['hbars','Barras'],['lines','Líneas'],['pie','Tarta']]);
const FORMATS=[['count','Acciones'],['eff','Eficiencia'],['ind','Índice'],...[...GRADES].reverse().flatMap(g=>[['count'+g,'Acciones '+g],['pct'+g,'Acciones '+g+'%']])];
export function defaultChartParams(){return {kind:'chart',team:'ours',chart:{selections:[],detail:'team',type:'bars',options:defaultChartOptions()}};}

/** Chart Analysis window (p. 135): up to six selections, the object of the function and the graph type. */
export function chartParamsDialog(x,initial,savedItem){
 const {doc,el}=x;const p=JSON.parse(JSON.stringify(initial?.chart?initial:defaultChartParams()));
 const d=x.dialog('Chart analysis - '+(savedItem?.name||'Sin título'),'vc21400-params');
 const rows=[];const grid=el(doc,'div',{class:'box',style:'display:grid;grid-template-columns:auto 1fr 1fr;gap:4px 6px;align-items:center'},el(doc,'small',{text:'Selección'}),el(doc,'small',{text:'Función'}),el(doc,'small',{text:'Nombre en la leyenda'}));
 for(let i=0;i<MAX_CHART_SELECTIONS;i++){const cur=p.chart.selections[i]||{};
  const f=el(doc,'input',{type:'text',value:cur.formula||'','aria-label':'Función '+(i+1),'data-vc21403-sel':String(i),placeholder:'=N("*AR#")'});
  const l=el(doc,'input',{type:'text',value:cur.label||'','aria-label':'Nombre '+(i+1)});
  const q=el(doc,'button',{type:'button',title:'Asistente','data-vc21403-wizard':String(i),onclick:()=>chartWizardDialog(x,team.value,(formula,label)=>{f.value=formula;if(!l.value)l.value=label;})},(i+1)+' ?');
  rows.push({f,l});grid.append(q,f,l);}
 const team=el(doc,'select',{'aria-label':'Equipo'},el(doc,'option',{value:'ours',selected:p.team==='ours'?true:null},x.teamName('ours')),el(doc,'option',{value:'opponent',selected:p.team==='opponent'?true:null},x.teamName('opponent')));
 const detail=el(doc,'select',{'aria-label':'Análisis sobre'},...CHART_DETAILS.map(([k,l])=>el(doc,'option',{value:k,selected:p.chart.detail===k?true:null},l)));
 const type=el(doc,'div',{class:'opts v',role:'radiogroup','aria-label':'Tipo de gráfico'},...CHART_TYPES.map(([k,l])=>el(doc,'label',{},el(doc,'input',{type:'radio',name:'vc21403-type',value:k,checked:p.chart.type===k?true:null}),' '+l)));
 const err=el(doc,'div',{class:'err',role:'alert'});
 const read=()=>({kind:'chart',team:team.value,chart:{selections:rows.map(r=>({formula:r.f.value.trim(),label:r.l.value.trim()})).filter(r=>r.formula),detail:detail.value,type:d.querySelector('input[name="vc21403-type"]:checked')?.value||'bars',options:p.chart.options||defaultChartOptions()}});
 const ok=q=>{if(!q.chart.selections.length){err.textContent='Escribe al menos una función (usa ? para el asistente).';return false;}return true;};
 d.append(el(doc,'div',{class:'cols'},el(doc,'div',{class:'left'},el(doc,'div',{class:'box'},el(doc,'small',{text:'Objeto de la función'}),el(doc,'label',{style:'display:flex;gap:6px;margin:4px 0'},'Equipo ',team),el(doc,'label',{style:'display:flex;gap:6px'},'Análisis sobre ',detail)),el(doc,'div',{class:'box'},el(doc,'small',{text:'Tipo de gráfico'}),type)),el(doc,'div',{class:'right'},grid)),err,
  el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21400-process':'1',onclick:()=>{const q=read();if(!ok(q))return;d.close();x.openResult(q,savedItem);}},'Procesar'),
   el(doc,'button',{type:'button',class:'sv',onclick:()=>{const q=read();if(!ok(q))return;x.openSave(q,savedItem,item=>{d.close();x.openResult(q,item);});}},'Guardar'),
   el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
/** Statistical function wizard (p. 135): team, player, skill, rotation, set, ball type, attack line, format. */
export function chartWizardDialog(x,team,done){
 const {doc,el}=x;const d=x.dialog('Asistente de funciones estadísticas','vc21403-fwizard');
 const sel=(label,opts,value)=>el(doc,'select',{'aria-label':label},...opts.map(([k,l])=>el(doc,'option',{value:k,selected:k===value?true:null},l)));
 const teamSel=sel('Equipo',[['*',x.teamName('ours')],['a',x.teamName('opponent')]],team==='opponent'?'a':'*');
 const player=el(doc,'input',{type:'text',placeholder:'Equipo (vacío) o dorsal','aria-label':'Jugador',style:'width:120px'});
 const skill=sel('Fundamento',STAT_FUNCTIONS,'AR');
 const rot=sel('Rotación',[['','Ignorar'],...[1,6,5,4,3,2].map(r=>['P'+r,'P'+r])],'');
 const set=sel('Set',[['','Ignorar'],...[1,2,3,4,5].map(n=>['S'+n,'Set '+n])],'');
 const ball=sel('Tipo de balón',[['','Ignorar'],...BALL_TYPES.map(([k,l])=>[k,k+' · '+l])],'');
 const line=sel('Línea de ataque',[['','Ignorar'],['FR','Primera línea'],['BR','Zaguero']],'');
 const fmt=el(doc,'select',{'aria-label':'Formato',size:'10'},...FORMATS.map(([k,l])=>el(doc,'option',{value:k,selected:k==='count'?true:null},l)));
 const out=el(doc,'input',{type:'text',readonly:true,'aria-label':'Función',style:'width:100%'});
 const name=()=>STAT_FUNCTIONS.find(s=>s[0]===skill.value)?.[1]||'';
 const build=()=>{const f=fmt.value;const grade=/^(count|pct)(.)$/.exec(f)?.[2]||'';const value=f.startsWith('pct')?'pct':f==='eff'?'eff':f==='ind'?'ind':'count';
  out.value=wizardFormula({fn:skill.value,team:teamSel.value,player:player.value.replace(/\D/g,''),type:ball.value,grade,value,filters:[rot.value,set.value,line.value]});};
 d.addEventListener('change',build);d.addEventListener('input',build);build();
 const lab=(t,c)=>el(doc,'label',{style:'display:flex;flex-direction:column;gap:2px;margin-bottom:6px'},el(doc,'small',{text:t}),c);
 d.append(el(doc,'div',{class:'cols'},el(doc,'div',{class:'left'},lab('Equipo',teamSel),lab('Jugador',player),lab('Fundamento',skill),lab('Rotación',rot),lab('Set',set)),
  el(doc,'div',{class:'right',style:'display:flex;gap:10px'},el(doc,'div',{class:'box'},lab('Tipo de balón',ball),lab('Línea de ataque',line)),el(doc,'div',{class:'box'},lab('Formato',fmt)))),
  el(doc,'div',{style:'padding:6px 14px'},lab('Función',out)),
  el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21403-fwizard-ok':'1',onclick:()=>{const f=fmt.selectedOptions[0]?.textContent||'';done(out.value,`${name()}${player.value?' '+player.value:''} (${f})`);d.close();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
/** Graph options (p. 136): six steps with a live preview: style, display, titles, grid, legend, data labels. */
export function chartOptionsDialog(x,w,data,done){
 const {doc,el}=x;const o={...defaultChartOptions(),...(w.params.chart.options||{}),type:w.params.chart.type};const d=x.dialog('Asistente del gráfico','vc21403-gwizard');
 const steps=['Estilo','Visualización','Títulos','Cuadrícula','Leyenda','Etiquetas'];let step=0;
 const tabs=el(doc,'div',{class:'vc21403-tabs',role:'tablist',style:'display:flex;gap:2px;padding:6px 10px 0'});
 const pane=el(doc,'div',{class:'box',style:'min-width:230px;max-width:240px'});const preview=el(doc,'div',{class:'vc21403-chart',style:'zoom:.62'});
 const ck=(k,l)=>{const i=el(doc,'input',{type:'checkbox',checked:o[k]?true:null});i.addEventListener('change',()=>{o[k]=i.checked;paint();});return el(doc,'label',{style:'display:flex;padding:3px 0'},i,' '+l);};
 const radios=(k,opts)=>el(doc,'div',{class:'opts v'},...opts.map(([v,l])=>{const i=el(doc,'input',{type:'radio',name:'vc21403-g-'+k,value:v,checked:o[k]===v?true:null});i.addEventListener('change',()=>{o[k]=v;paint();});return el(doc,'label',{},i,' '+l);}));
 const txt=(k,l)=>{const i=el(doc,'input',{type:'text',value:o[k]||'','aria-label':l});i.addEventListener('input',()=>{o[k]=i.value;paint();});return el(doc,'label',{style:'display:flex;flex-direction:column;margin:3px 0'},el(doc,'small',{text:l}),i);};
 const panes=[()=>[el(doc,'small',{text:'Estilo del gráfico'}),radios('type',CHART_TYPES),radios('style',[['rect','Rectángulos'],['cyl','Cilindros'],['pyr','Pirámides']])],
  ()=>[el(doc,'small',{text:'Fondo'}),radios('background',[['gradient','Degradado'],['white','Blanco']]),ck('view3d','Ver en 3D')],
  ()=>[txt('title','Título del gráfico'),txt('catTitle','Título del eje de categorías (X)'),ck('rotateNames','Girar los nombres'),txt('valTitle','Título del eje de valores (Y)')],
  ()=>[el(doc,'small',{text:'Eje de categorías (X)'}),ck('gridCat','Cuadrícula principal'),el(doc,'small',{text:'Eje de valores (Y)'}),ck('gridVal','Cuadrícula principal'),ck('gridSecondary','Cuadrícula secundaria')],
  ()=>[ck('legend','Mostrar la leyenda'),el(doc,'small',{text:'Posición'}),radios('legendPos',[['bottom','Abajo'],['top','Arriba'],['right','Derecha'],['left','Izquierda']])],
  ()=>[el(doc,'small',{text:'Etiquetas de datos'}),radios('labels',[['none','Ninguna'],['value','Mostrar el valor'],['label','Mostrar la etiqueta'],['both','Etiqueta y valor']])]];
 const back=el(doc,'button',{type:'button',onclick:()=>{if(step>0){step--;draw();}}},'< Atrás'),next=el(doc,'button',{type:'button',onclick:()=>{if(step<5){step++;draw();}}},'Siguiente >');
 function paint(){preview.replaceChildren(chartSVG(doc,data,o));}
 function draw(){tabs.replaceChildren(...steps.map((t,i)=>el(doc,'button',{type:'button',role:'tab','aria-selected':i===step?'true':'false',style:i===step?'background:#8f2524;color:#fff':'',onclick:()=>{step=i;draw();}},(i+1)+'. '+t)));pane.replaceChildren(...panes[step]());back.disabled=step===0;next.disabled=step===5;paint();}
 d.append(tabs,el(doc,'div',{style:'display:flex;gap:10px;padding:10px;align-items:flex-start'},pane,preview),
  el(doc,'footer',{},el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar'),back,next,el(doc,'button',{type:'button',class:'go','data-vc21403-gwizard-ok':'1',onclick:()=>{const {type,...rest}=o;done(type,rest);d.close();}},'Finalizar')));
 draw();d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
/** Setter calls settings (p. 134): court change, middle blocker movement, line up calls. */
export function setterSettingsDialog(x,w,done){
 const {doc,el}=x;const o=w.opts;const d=x.dialog('Ajustes','vc21403-ssettings');
 const ck=(k,l)=>{const i=el(doc,'input',{type:'checkbox',checked:o[k]?true:null});i.addEventListener('change',()=>{o[k]=i.checked;});return el(doc,'label',{style:'display:flex;padding:3px 0'},i,' '+l);};
 d.append(el(doc,'div',{class:'box',style:'margin:12px;min-width:300px;background:#b8403f;color:#fff'},el(doc,'button',{type:'button',onclick:()=>{o.flip=!o.flip;done();}},'⇅ Cambio de campo'),ck('movement','Dibujar el movimiento del central'),ck('lineUp','Alinear las llamadas')),
  el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21403-ssettings-ok':'1',onclick:()=>{d.close();done();}},'Ok')));
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
/** Filters of Last Hits (team) and Action details (team, rotation, set), p. 137–138. */
export function simpleFilterDialog(x,params,done){
 const {doc,el}=x;const p={...params};const d=x.dialog({lastHits:'Last Hits',actionDetails:'Action details',searchStats:'Búsqueda por estadística',searchRotations:'Búsqueda por rotación'}[p.kind]||'Filtro','vc21400-params');
 const sel=(label,opts,value)=>el(doc,'select',{'aria-label':label},...opts.map(([k,l])=>el(doc,'option',{value:k,selected:String(k)===String(value)?true:null},l)));
 const team=sel('Equipo',[...(p.kind==='actionDetails'?[['all','Los dos equipos']]:[]),['ours',x.teamName('ours')],['opponent',x.teamName('opponent')]],p.team);
 const rot=sel('Rotación',[['0','Todas'],...[1,6,5,4,3,2].map(r=>[String(r),'P'+r])],p.rotation||0),set=sel('Set',[['0','Todos'],...[1,2,3,4,5].map(n=>[String(n),'Set '+n])],p.set||0);
 const lab=(t,c)=>el(doc,'label',{style:'display:flex;gap:8px;align-items:center;margin:4px 0'},el(doc,'small',{text:t,style:'min-width:70px'}),c);
 d.append(el(doc,'div',{class:'box',style:'margin:12px;min-width:300px'},lab('Equipo',team),...(['actionDetails','searchStats'].includes(p.kind)?[lab('Rotación',rot)]:[]),...(['actionDetails','searchStats','searchRotations'].includes(p.kind)?[lab('Set',set)]:[])),
  el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21400-process':'1',onclick:()=>{d.close();done({...p,team:team.value,rotation:Number(rot.value)||0,set:Number(set.value)||0});}},'Procesar'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
// ── Screen Composition (p. 137): the open analysis windows, their order and size, by name.
export function createCompositionStore(storage,team){
 const key='vc21430.compositions.'+String(team||'default');
 const read=()=>{try{const v=JSON.parse(storage?.getItem?.(key)||'[]');return Array.isArray(v)?v.filter(c=>c&&c.id&&typeof c.name==='string'&&Array.isArray(c.windows)):[];}catch{return [];}};
 const write=l=>{try{storage?.setItem?.(key,JSON.stringify(l));return true;}catch{return false;}};
 return {list:read,
  save(name,windows,id){const n=String(name||'').trim();if(!n)return {error:'Escribe el nombre de la composición.'};if(!windows.length)return {error:'No hay análisis abiertos en la pantalla.'};
   const l=read();const item={id:id||('c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)),name:n.slice(0,80),windows:JSON.parse(JSON.stringify(windows))};
   const i=l.findIndex(x=>x.id===item.id);if(i>=0)l[i]=item;else l.push(item);return write(l)?{ok:true,item}:{error:'No se ha podido guardar.'};},
  rename(id,name){const l=read();const c=l.find(x=>x.id===id);if(!c||!String(name||'').trim())return false;c.name=String(name).trim().slice(0,80);return write(l);},
  remove(id){return write(read().filter(x=>x.id!==id));}};
}
