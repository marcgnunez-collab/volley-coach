import {mountHistoricalAssistant} from './historical-assistant.mjs';
import {boardPoint,boardPosition,courtPoint,pointToken,preciseZones,preparePreciseEdit,validatePreciseDraft} from '../engine/precise-court.mjs';
/** Extends the protected historical editor; only stages per-row draft fields. */
export function installPreciseCourt(win){
 const d=win.document;
 function mount(host,work){
  const item=work?.draft?.[work.selected],old=work?.original?.[item?.originIndex];if(!host||!item||!old)return;
  const zones=preciseZones(old),other=old.team==='ours'?'opponent':'ours';
  const tagged=(p,team)=>courtPoint(p)?{...courtPoint(p),team}:null;
  const originalPoints=()=>({start:tagged(old.startCoordinate,old.team),end:tagged(old.endCoordinate,other),contact:tagged(old.contactCoordinate,old.team),deviation:tagged(old.deviationCoordinate,old.deviationCoordinate?.team)});
  let points=item.preciseCourt?JSON.parse(JSON.stringify(item.preciseCourt)):originalPoints();
  let mode=zones.path?'start':'contact',flipped=false;
  const make=(tag,text,attrs={})=>{const e=d.createElement(tag);e.textContent=text;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const root=make('section','',{'aria-label':'Coordenadas precisas VC1','data-vc-precise-court':'',class:'vc-precise-editor'});
  const current=()=>root.isConnected!==false&&work.draft[work.selected]===item&&work.original[item.originIndex]===old;
  const title=make('h3','VC1 · ROTACIÓN Y DIRECCIÓN',{class:'vc-precise-title'});
  const body=make('div','',{class:'vc-precise-workspace'}),details=make('div','',{class:'vc-precise-details'}),court=make('div','',{class:'vc-precise-board-pane'});
  const code=make('code',old.code||'',{'data-vc-precise-code':''});
  const label=make('p','Contacto original · '+(old.team==='ours'?'Local':'Visitante'),{class:'vc-precise-label'});
  const help=make('p',zones.path?`Marca origen ${zones.origin||'—'} y destino ${zones.destination||'—'}. ${old.skill==='A'?'Ctrl + clic para desvío de ataque.':''}`:`Marca el contacto en la zona ${zones.contact||'—'} de su equipo.`);
  const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 180 360');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','img');svg.setAttribute('data-vc-precise-board','');
  const status=make('p','',{'role':'status',class:'vc-precise-status'}),controls=make('div','',{class:'vc-precise-controls'}),actions=make('div','',{class:'vc-precise-actions'});
  const table=make('div','',{class:'vc-precise-points'});
  const button=(container,label,fn,attrs={})=>{const b=make('button',label,attrs);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!current()){status.textContent='El contacto ha cambiado. Selecciona de nuevo la acción.';return;}fn();});container.append(b);return b;};
  const modes=zones.path?[['start','Origen'],['end','Destino'],...(old.skill==='A'?[['deviation','Desvío (Ctrl)']]:[])]:[['contact','Contacto']];
  const modeButtons=modes.map(([key,label])=>[key,button(controls,label,()=>{mode=key;render();})]);
  const flip=button(court,'Girar pista 180°',()=>{flipped=!flipped;render();},{'data-vc-precise-flip':'','aria-pressed':'false'});
  const top=make('p','',{class:'vc-precise-side'}),bottom=make('p','',{class:'vc-precise-side'});
  const stage=button(actions,'Aplicar coordenadas al borrador',()=>{const result=preparePreciseEdit(old,item,points);if(result.error){status.textContent=result.error;return;}item.preciseCourt=JSON.parse(JSON.stringify(points));status.textContent='Coordenadas preparadas. Pulsa Guardar y recalcular para confirmar.';},{'data-vc-precise-stage':''});
  if(old.skill==='A')button(actions,'Sin desvío',()=>{points.deviation=null;render();});
  button(actions,'Descartar edición de coordenadas',()=>{delete item.preciseCourt;points=originalPoints();render();},{'data-vc-precise-discard':''});
  function shape(tag,attrs,text){const el=d.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text)el.textContent=text;svg.append(el);return el;}
  const fromDisplay=(u,v)=>boardPoint(flipped?1-u:u,flipped?1-v:v);
  function toDisplay(team,p){const pos=boardPosition(team,p);return pos&&flipped?{u:1-pos.u,v:1-pos.v}:pos;}
  const names={start:'Origen',end:'Destino',deviation:'Desvío',contact:'Contacto'};
  function render(){
   svg.replaceChildren();flip.setAttribute('aria-pressed',String(flipped));top.textContent=flipped?'LOCAL':'VISITANTE';bottom.textContent=flipped?'VISITANTE':'LOCAL';svg.setAttribute('aria-label',`Pista doble, ${top.textContent.toLowerCase()} arriba, ${bottom.textContent.toLowerCase()} abajo`);
   shape('rect',{x:0,y:0,width:180,height:360,fill:'#e3c69d',stroke:'#26384c','stroke-width':2});
   for(let j=0;j<12;j++)for(let i=0;i<6;i++){
    const p=fromDisplay((i+.5)/6,(j+.5)/12),token=pointToken(p);shape('rect',{x:i*30,y:j*30,width:30,height:30,fill:'none',stroke:'#fff','stroke-width':.5,'data-vc-precise-subzone':token});shape('text',{x:i*30+15,y:j*30+18,fill:'#374151','font-size':9,'text-anchor':'middle'},token);
   }
   for(let j=0;j<6;j++)for(let i=0;i<3;i++)shape('rect',{x:i*60,y:j*60,width:60,height:60,fill:'none',stroke:'#fff','stroke-width':1.4});
   shape('line',{x1:0,y1:180,x2:180,y2:180,stroke:'#26384c','stroke-width':3});
   const keys=zones.path?['start','deviation','end']:['contact'],positions=keys.map(key=>({key,p:toDisplay(points[key]?.team,points[key])})).filter(x=>x.p);
   if(positions.length>1)shape('polyline',{points:positions.map(({p})=>`${p.u*180},${p.v*360}`).join(' '),fill:'none',stroke:'#1556a4','stroke-width':2.8});
   for(const {key,p} of positions){shape('circle',{cx:p.u*180,cy:p.v*360,r:6,fill:key==='deviation'?'#ad650f':'#1556a4',stroke:'#fff','stroke-width':1.5});shape('text',{x:p.u*180,y:p.v*360+3,fill:'#fff','font-size':8,'text-anchor':'middle'},key==='start'?'O':key==='end'?'D':key==='deviation'?'X':'C');}
   for(const [key,b] of modeButtons)b.setAttribute('aria-pressed',String(mode===key));
   table.replaceChildren();for(const key of keys){const p=points[key],observed=courtPoint(p),row=make('div','',{class:'vc-precise-point'});row.append(make('strong',names[key]),make('span',observed&&['ours','opponent'].includes(p.team)?`${p.team==='ours'?'Local':'Visitante'} · ${pointToken(observed)} · ${observed.x.toFixed(2)}, ${observed.y.toFixed(2)}`:p?'Punto no válido':'Sin marcar'));table.append(row);}
   const plan=preparePreciseEdit(old,item,points);stage.disabled=!!plan.error;
   status.textContent=plan.error||'Listo para aplicar al borrador.';
  }
  svg.addEventListener('click',event=>{event.stopPropagation();if(!current()){status.textContent='El contacto ha cambiado. Selecciona de nuevo la acción.';return;}const r=svg.getBoundingClientRect();if(!r.width||!r.height)return;const p=fromDisplay((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);if(!p)return;const key=event.ctrlKey&&old.skill==='A'?'deviation':mode;points[key]=p;if(key==='start')mode='end';render();});
  details.append(label,code,help,controls,table,status,actions);court.append(top,svg,bottom);body.append(details,court);root.append(title,body);host.append(root);render();
 }
 function trace(host,a){
  if(!a)return;
  const other=a.team==='ours'?'opponent':'ours';
  const points=[boardPosition(a.team,a.startCoordinate),boardPosition(a.deviationCoordinate?.team,a.deviationCoordinate),boardPosition(other,a.endCoordinate)];
  const path=points[0]&&points[2]?points.filter(Boolean):[boardPosition(a.team,a.contactCoordinate)].filter(Boolean);
  if(!path.length)return;
  const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 100 200');svg.setAttribute('preserveAspectRatio','none');
  // The compact sheet shows the home team above the net.
  const xy=path.map(({u,v})=>[(1-u)*100,(1-v)*200]);
  const line=d.createElementNS(ns,'polyline');line.setAttribute('points',xy.join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#080810');line.setAttribute('stroke-width','3');svg.append(line);
  for(const [x,y] of xy){const c=d.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r','4');c.setAttribute('fill','#ffe15c');c.setAttribute('stroke','#000');svg.append(c);}
  host.append(svg);
 }
 win.VC_PRECISE_COURT_21718=Object.freeze({mount,trace,assistant:mountHistoricalAssistant,validate:validatePreciseDraft});
}
