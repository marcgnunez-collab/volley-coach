import {SMART_TIME_DEFAULTS,estimateSmartTime} from '../smart-time.mjs';
/** Review-only Smart Time. Uses the existing source guard and transport; never a match writer. */
export function smartTimeContext(win){
 const doc=win.document,m=win.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),team=win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.(),d=win.v780Diagnostics?.(),v=doc.getElementById('v780-player-video');
 const identity=d?.mediaType==='youtube'?d.youtubeId:v?.currentSrc||v?.src;
 const context=win.VC_PRO_SCOUTING_WORKSPACE_2023?.syncContext?.(m,d,identity,!!doc.body?.classList.contains('v117-review-stream-mode'));
 if(!m||team==null||!context||context.recording||!win.VC_VIDEO_REVIEW_API?.loaded?.())return null;
 return {m,team:String(team),context,d,v};
}
export function smartTimeRallies(m){
 const rows=[];for(const [si,s] of (m?.sets||[]).entries())for(const [ri,r] of (s?.rallies||[]).entries())if(r?.id!=null&&s.number!=null&&Array.isArray(r.actions)&&r.actions.length)rows.push({key:JSON.stringify([s.number,r.id]),label:`Set ${s.number} · Rally ${ri+1}`,r,si,ri});
 const counts=new Map();for(const row of rows)counts.set(row.key,(counts.get(row.key)||0)+1);return rows.filter(row=>counts.get(row.key)===1);
}
export function smartTimeFingerprint(ctx,row){return ctx&&row?JSON.stringify([ctx.team,ctx.context.token,row.key,row.r]):null;}
export function mountSmartTime(win,preferences=()=>null){
 const d=win.document,$=id=>d.getElementById(id),host=$('scout-video-hub')?.querySelector('.v780-video-panel'),tools=host?.querySelector('.v780-sync-actions');if(!host||!tools)return false;
 if($('vc21717-open'))return true;
 const make=(tag,text='',attrs={})=>{const el=d.createElement(tag);el.textContent=text;for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
 const button=(label,fn)=>{const b=make('button',label,{type:'button',class:'ghost'});b.addEventListener('click',fn);return b;};
 const panel=make('section','',{id:'vc21717-panel',class:'vc221-panel','aria-label':'Smart Time'});panel.hidden=true;panel.style.cssText='padding:10px;border:1px solid #52718d;border-radius:6px;';
 const choice=make('select','',{id:'vc21717-rally'}),anchor=make('input','',{id:'vc21717-anchor',type:'number',min:'0',step:'0.001',placeholder:'Segundos'}),msg=make('p','',{role:'status','aria-live':'polite'}),output=make('div');let proposal=null,anchorFingerprint=null;
 const label=(title,input)=>{const l=make('label',title,{class:'vc1611-field'});l.append(input);return l;};
 const fields={};for(const [key,value] of Object.entries(SMART_TIME_DEFAULTS)){fields[key]=make('input','',{type:'number',min:'0',max:'60',step:'0.1'});fields[key].value=String(value);}
 const prefs=make('div');for(const [key,title] of [['serveAttack','Saque → primer ataque (s)'],['attackGap','Ataques sucesivos (s)'],['setLead','Colocación antes del ataque (s)'],['endGap','Final después del último ataque/bloqueo (s)']])prefs.append(label(title,fields[key]));
 const invalidate=()=>{proposal=null;output.replaceChildren();};
 const read=()=>{const ctx=smartTimeContext(win),row=ctx&&smartTimeRallies(ctx.m).find(x=>x.key===choice.value);return {ctx,row,fingerprint:smartTimeFingerprint(ctx,row)};};
 let loadedPreferences;
 const refresh=()=>{
  const sync=preferences();loadedPreferences=JSON.stringify(sync);
  for(const key of ['serveAttack','attackGap','endGap'])if(sync)fields[key].value=String(sync[key]);
  if(sync)fields.setLead.value=String(Math.min(1,sync.serveAttack,sync.attackGap));
  invalidate();const ctx=smartTimeContext(win);choice.replaceChildren(make('option','Selecciona un rally',{value:''}));anchor.value='';anchorFingerprint=null;if(!ctx){msg.textContent='Carga el vídeo local o YouTube asociado al partido activo. REC y directo no se incluyen en esta fase.';return;}for(const row of smartTimeRallies(ctx.m))choice.append(make('option',row.label,{value:row.key}));msg.textContent='Selecciona un rally y sitúa el vídeo en el lanzamiento del saque.';};
 const capture=()=>{const {ctx,row}=read();invalidate();if(!ctx||!row||ctx.d.mediaType==='local'&&(ctx.v?.seeking||Number(ctx.v?.readyState)<2)){msg.textContent='Selecciona un rally y espera a que el fotograma esté cargado.';return;}win.v780StopPlaylist?.();const fresh=read();if(fresh.fingerprint!==smartTimeFingerprint(ctx,row)||!Number.isFinite(fresh.ctx?.d.currentTime)){msg.textContent='El contexto o tiempo no es válido.';return;}anchor.value=String(Math.round(fresh.ctx.d.currentTime*1000)/1000);anchorFingerprint=fresh.fingerprint;msg.textContent='Referencia manual capturada. Pulsa Calcular.';};
 const seek=(time)=>{const {ctx,fingerprint}=read();if(!proposal||!fingerprint||fingerprint!==proposal.fingerprint||!Number.isFinite(ctx.d.currentTime)){invalidate();msg.textContent='El rally o la fuente ha cambiado. Calcula otra vez.';return;}win.v780StopPlaylist?.();const fresh=read();if(fresh.fingerprint!==fingerprint||!Number.isFinite(fresh.ctx?.d.currentTime)||typeof win.v780Jump!=='function'){invalidate();msg.textContent='La fuente ha cambiado o el reproductor no está disponible.';return;}win.v780Jump(time-fresh.ctx.d.currentTime);msg.textContent=`Posición de revisión: ${time.toFixed(3)} s. No se ha guardado ningún tiempo.`;};
 const calculate=()=>{invalidate();
  const sync=preferences();
  if(JSON.stringify(sync)!==loadedPreferences){refresh();msg.textContent='Las preferencias han cambiado. Selecciona de nuevo el rally.';return;}
  if(sync&&!sync.enabled){msg.textContent='Activa Smart Time en Opciones de scouting → Sincronizar.';return;}
  const {ctx,row,fingerprint}=read();if(!ctx||!row||anchor.value===''||Object.values(fields).some(f=>f.value==='')){msg.textContent='Selecciona un rally, referencia y parámetros completos.';return;}if(!fingerprint||anchorFingerprint!==fingerprint){msg.textContent='La referencia pertenece a otro contexto. Vuelve a capturarla o introdúcela de nuevo.';return;}const p=Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,Number(f.value)])),result=estimateSmartTime(row.r.actions,Number(anchor.value),ctx.context.duration,sync?.custom?{...p,setGap:sync.setGap}:p);if(result.error){msg.textContent=result.error;return;}proposal={fingerprint,result};msg.textContent='Estimación para revisión. No sustituye tiempos originales.';const list=make('ol');for(const r of result.rows){const li=make('li',`${r.code} · ${r.time.toFixed(3)} s · ${r.provenance==='manual-anchor'?'Referencia manual':'Estimado'} `);li.append(button('Ir al vídeo',()=>seek(r.time)));list.append(li);}if(result.end!==null){const li=make('li',`Fin estimado · ${result.end.toFixed(3)} s `);li.append(button('Ir al vídeo',()=>seek(result.end)));list.append(li);}else list.append(make('li','Final no estimado: no termina en ataque o bloqueo.'));output.append(list);};
 for(const field of [choice,anchor,...Object.values(fields)])field.addEventListener('input',()=>{invalidate();if(field===choice){anchor.value='';anchorFingerprint=null;}else if(field===anchor)anchorFingerprint=read().fingerprint;msg.textContent='Pulsa Calcular para actualizar la propuesta.';});
 panel.append(make('h3','Smart Time · previsualización'),make('p','Los cambios aquí duran hasta actualizar. El intervalo personalizado tras recepción o defensa tiene prioridad sobre el adelanto de colocación. El ancla corresponde al lanzamiento del saque. No guarda contactos ni marcas de vídeo.'),label('Rally',choice),label('Referencia manual (segundos de vídeo)',anchor),button('Capturar posición del vídeo',capture),prefs,button('Calcular',calculate),button('Actualizar lista',refresh),button('Cerrar',()=>{panel.hidden=true;invalidate();}),msg,output);host.append(panel);
 const open=button('Smart Time',()=>{panel.hidden=false;refresh();panel.scrollIntoView?.({block:'nearest'});});open.id='vc21717-open';tools.append(open);return true;
}
