import {boardPoint,boardPosition,courtPoint,pointToken,preciseZones,preparePreciseEdit,validatePreciseDraft} from '../engine/precise-court.mjs';
/** Extends the protected historical editor; only stages per-row draft fields. */
export function installPreciseCourt(win){
 const d=win.document;
 function mount(host,work){
  const item=work?.draft?.[work.selected],old=work?.original?.[item?.originIndex];if(!host||!item||!old)return;
  const zones=preciseZones(old),other=old.team==='ours'?'opponent':'ours';
  const tagged=(p,team)=>courtPoint(p)?{...courtPoint(p),team}:null;
  let points=item.preciseCourt?JSON.parse(JSON.stringify(item.preciseCourt)):{start:tagged(old.startCoordinate,old.team),end:tagged(old.endCoordinate,other),contact:tagged(old.contactCoordinate,old.team),deviation:tagged(old.deviationCoordinate,old.deviationCoordinate?.team)};
  let mode=zones.path?'start':'contact';
  const make=(tag,text)=>{const e=d.createElement(tag);e.textContent=text;return e;};
  const root=make('section','');root.setAttribute('aria-label','Coordenadas precisas');root.style.cssText='display:grid;gap:8px;margin-top:12px;padding:8px;border:1px solid #71869b;border-radius:6px;';
  const title=make('strong','Coordenadas precisas · DV4');const help=make('p',zones.path?`Marca origen ${zones.origin||'—'} y destino ${zones.destination||'—'}. Ctrl + clic para desvío de ataque.`:`Marca el contacto en la zona ${zones.contact||'—'} de su equipo.`);
  const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 180 360');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-label','Pista doble, rival arriba y propio abajo');svg.style.cssText='width:100%;max-width:240px;aspect-ratio:1/2;display:block;margin:auto;cursor:crosshair;touch-action:manipulation;';
  const status=make('p','');status.setAttribute('role','status');const controls=make('div','');controls.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
  const button=(label,fn)=>{const b=make('button',label);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn();});controls.append(b);return b;};
  const modes=zones.path?[['start','Origen'],['end','Destino'],...(old.skill==='A'?[['deviation','Desvío (Ctrl)']]:[])]:[['contact','Contacto']];
  const modeButtons=modes.map(([key,label])=>[key,button(label,()=>{mode=key;render();})]);
  const stage=button('Aplicar coordenadas al borrador',()=>{const result=preparePreciseEdit(old,item,points);if(result.error){status.textContent=result.error;return;}item.preciseCourt=JSON.parse(JSON.stringify(points));status.textContent='Coordenadas preparadas. Pulsa Guardar y recalcular para confirmar.';});
  if(old.skill==='A')button('Sin desvío',()=>{points.deviation=null;render();});
  button('Descartar edición de coordenadas',()=>{delete item.preciseCourt;points={start:tagged(old.startCoordinate,old.team),end:tagged(old.endCoordinate,other),contact:tagged(old.contactCoordinate,old.team),deviation:tagged(old.deviationCoordinate,old.deviationCoordinate?.team)};render();});
  function shape(tag,attrs,text){const el=d.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text)el.textContent=text;svg.append(el);return el;}
  function render(){
   svg.replaceChildren();shape('rect',{x:0,y:0,width:180,height:180,fill:'#603943'});shape('rect',{x:0,y:180,width:180,height:180,fill:'#234c70'});
   for(let j=0;j<6;j++)for(let i=0;i<3;i++){shape('rect',{x:i*60,y:j*60,width:60,height:60,fill:'none',stroke:'#9db6c9','stroke-width':.8});const p=boardPoint((i+.5)/3,(j+.5)/6);shape('text',{x:i*60+30,y:j*60+33,fill:'#dbe9f5','font-size':11,'text-anchor':'middle'},pointToken(p)?.[0]);}
   shape('line',{x1:0,y1:180,x2:180,y2:180,stroke:'#fff','stroke-width':3});
   const keys=zones.path?['start','deviation','end']:['contact'],positions=keys.map(key=>({key,p:boardPosition(points[key]?.team,points[key])})).filter(x=>x.p);
   if(positions.length>1)shape('polyline',{points:positions.map(({p})=>`${p.u*180},${p.v*360}`).join(' '),fill:'none',stroke:'#f5d378','stroke-width':2.5});
   for(const {key,p} of positions)shape('circle',{cx:p.u*180,cy:p.v*360,r:5,fill:key==='deviation'?'#faad55':'#f5d378',stroke:'#fff'});
   for(const [key,b] of modeButtons)b.setAttribute('aria-pressed',String(mode===key));
   const plan=preparePreciseEdit(old,item,points);stage.disabled=!!plan.error;
   status.textContent=(plan.error||'Listo para aplicar al borrador.')+' '+keys.filter(k=>points[k]).map(k=>`${k}: ${pointToken(points[k])}`).join(' · ');
  }
  svg.addEventListener('click',event=>{event.stopPropagation();const r=svg.getBoundingClientRect();if(!r.width||!r.height)return;const p=boardPoint((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);if(!p)return;const key=event.ctrlKey&&old.skill==='A'?'deviation':mode;points[key]=p;if(key==='start')mode='end';render();});
  root.append(title,help,svg,controls,status);host.append(root);render();
 }
 win.VC_PRECISE_COURT_21718=Object.freeze({mount,validate:validatePreciseDraft});
}
