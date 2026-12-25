import {createGeneralStore,validateGeneral,defaultLiveTemplate,liveScoreValues,fillLiveTemplate,LIVE_KEYWORDS} from '../engine/general-options.mjs';
import {teamCode} from '../engine/team-database.mjs';

/** DV4 §2.4 (pp. 19–25): «Opciones generales» with the eight tabs of the manual.
 * Reports, Internet (live score page), Analysis and Player video are stored and used;
 * VolleyBoard, VIS FIVB, Media Plugin and e-Scoresheet are third-party services. */
const css=`
#vc21320-general{font:13px Arial,sans-serif;color:#eee;background:#4a4a4a;border:1px solid #111;border-radius:0;padding:0;width:min(860px,97vw);max-height:94dvh}
#vc21320-general::backdrop{background:#0008}
#vc21320-general>header{background:#000;color:#fff;font-weight:700;text-align:center;padding:8px;position:relative;font-size:15px}
#vc21320-general>header button{position:absolute;right:6px;top:5px;width:24px;height:24px;border-radius:50%;background:#c00;color:#fff;border:1px solid #fff;font-weight:700;line-height:18px}
#vc21320-general [role=tablist]{display:flex;flex-wrap:wrap;gap:2px;background:#5d5d5d;padding:6px 6px 0}
#vc21320-general [role=tab]{background:#6c6c6c;color:#ddd;border:1px solid #444;border-bottom:0;padding:4px 9px;font:12px Arial,sans-serif;cursor:pointer}
#vc21320-general [role=tab][aria-selected=true]{background:#9a9a9a;color:#fff}
#vc21320-general [role=tabpanel]{padding:12px 14px;min-height:300px;max-height:62dvh;overflow:auto;background:linear-gradient(#6a6a6a,#555)}
#vc21320-general fieldset{border:1px solid #8a8a8a;margin:0 0 10px;padding:8px 10px}
#vc21320-general legend{color:#ddd;padding:0 4px}
#vc21320-general .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#vc21320-general label{display:flex;gap:6px;align-items:center;margin:4px 0}
#vc21320-general input[type=text],#vc21320-general textarea,#vc21320-general select{font:12px Arial,sans-serif;background:#fff;color:#111;border:1px solid #333;padding:3px 5px}
#vc21320-general textarea{width:100%;box-sizing:border-box;height:96px;font-family:ui-monospace,monospace}
#vc21320-general p.note{font-size:12px;color:#ddd;margin:6px 0}
#vc21320-general .na{border:1px dashed #aaa;padding:12px;background:#0002}
#vc21320-general button.dv{background:#7a7a7a;color:#fff;border:1px solid #ddd;padding:3px 12px;font:600 12px Arial,sans-serif;cursor:pointer}
#vc21320-general .logo{display:flex;gap:10px;align-items:center}
#vc21320-general .logo img{max-width:90px;max-height:60px;background:#fff}
#vc21320-general iframe{width:100%;height:190px;background:#fff;border:1px solid #222;margin-top:8px}
#vc21320-general footer{display:flex;gap:8px;justify-content:flex-end;align-items:center;background:#3a3a3a;padding:8px 10px}
#vc21320-general footer p{flex:1;margin:0;color:#cfe8cf}
#vc21320-general footer .ok{background:#1f9a32;border:2px solid #e33;color:#fff;padding:5px 26px;font-weight:700}
#vc21320-general footer .cancel{background:#666;border:2px solid #e33;color:#fff;padding:5px 18px}
`;
export function openGeneralOptions(win){
 const doc=win.document,store=createGeneralStore(()=>win.localStorage),bridge=()=>win.VC_SCOUT_VIDEO_BRIDGE;
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);if(text)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const btn=(text,fn,attrs={})=>{const b=el('button',text,{type:'button',class:'dv',...attrs});b.addEventListener('click',fn);return b;};
 let v=store.read();
 let d=doc.getElementById('vc21320-general');if(!d){d=el('dialog','',{id:'vc21320-general','aria-labelledby':'vc21320-general-title'});doc.body.append(d);}
 const check=(obj,key,title)=>{const i=el('input','',{type:'checkbox'});i.checked=!!obj[key];i.addEventListener('change',()=>{obj[key]=i.checked;});const l=el('label');l.append(i,el('span',title));return l;};
 const radios=(obj,key,name,options)=>{const box=el('div');for(const [value,title] of options){const i=el('input','',{type:'radio',name});i.checked=String(obj[key])===String(value);i.addEventListener('change',()=>{if(i.checked)obj[key]=value;});const l=el('label');l.append(i,el('span',title));box.append(l);}return box;};
 const fs=(title,...kids)=>{const f=el('fieldset');f.append(el('legend',title),...kids);return f;};
 const status=el('p','',{'aria-live':'polite'});
 const unavailable=(name,what)=>{const box=el('div','',{class:'na'});const i=el('input','',{type:'checkbox',disabled:''});const l=el('label');l.append(i,el('span',what));box.append(l,el('p',`${name} es un servicio externo de terceros que necesita su propio programa o cuenta. Volley Coach no puede conectarse a él, así que esta opción se muestra desactivada.`,{class:'note'}));return box;};

 // 1 · Informes (p. 20)
 function reports(){
  const r=v.report,logoBox=el('div','',{class:'logo'}),img=el('img','',{alt:'Logo del informe'});
  const drawLogo=()=>{logoBox.replaceChildren();if(r.logo){img.src=r.logo;logoBox.append(img,btn('Quitar',()=>{r.logo='';drawLogo();}));}else logoBox.append(el('span','Sin logo'));};
  const browse=btn('Examinar…',()=>{const f=el('input','',{type:'file',accept:'image/png,image/jpeg,image/webp'});f.addEventListener('change',()=>{const file=f.files?.[0];if(!file)return;if(file.size>280000){status.textContent='El logo debe ocupar menos de 280 KB.';return;}const rd=new win.FileReader();rd.onload=()=>{const out=validateGeneral({report:{logo:String(rd.result)}}).report.logo;if(!out){status.textContent='Usa una imagen PNG, JPG o WEBP.';return;}r.logo=out;drawLogo();};rd.readAsDataURL(file);});f.click();});
  drawLogo();
  const g=el('div','',{class:'grid'});
  g.append(el('div'),el('div'));
  g.children[0].append(fs('Incluir en el informe del partido',check(r,'pointsPerRotation','Puntos por rotación'),check(r,'attackPercent','Porcentaje de ataque'),check(r,'perfectReception','Recepción perfecta')),fs('Informe del partido · Valoración',radios(r,'evaluation','vc21320-eval',[['number','Valoración con números'],['symbol','Valoración con símbolos']])));
  g.children[1].append(fs('Informe del partido · Logo',logoBox,browse),fs('Análisis · Logo',check(r,'competitionLogo','Usar el logo de la competición si existe')));
  return g;
 }
 // 2 · Internet (pp. 21–22)
 let preview;
 function internet(){
  const n=v.internet,box=el('div');
  const ta=el('textarea','',{'aria-label':'Plantilla HTML del marcador en directo',spellcheck:'false'});ta.value=n.template||defaultLiveTemplate();ta.addEventListener('input',()=>{n.template=ta.value;});
  const file=el('input','',{type:'text','aria-label':'Nombre del archivo',value:n.fileName});file.addEventListener('input',()=>{n.fileName=file.value.trim();});
  const fileL=el('label');fileL.append(el('span','Nombre del archivo HTML: '),file);
  preview=el('iframe','',{title:'Vista previa del marcador',sandbox:'allow-same-origin'});
  const build=()=>{const m=bridge()?.getActive?.()||(bridge()?.getMatches?.()||[]).at(-1);const name=bridge()?.teamName?.()||'Equipo';return fillLiveTemplate(n.template||defaultLiveTemplate(),liveScoreValues(m,{teamName:name,teamCode:teamCode(name),opponentCode:teamCode(m?.opponent||'Rival')}));};
  const show=()=>{preview.srcdoc=build();};
  const download=()=>{const name=validateGeneral({internet:{fileName:n.fileName}}).internet.fileName;const a=el('a','',{download:name,href:'data:text/html;charset=utf-8,'+encodeURIComponent(build())});doc.body.append(a);a.click();a.remove();status.textContent=`Descargado ${name}. Súbelo a tu web para mostrar el marcador.`;};
  const bar=el('div');bar.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
  bar.append(btn('Vista previa',show),btn('Descargar HTML',download,{id:'vc21320-live-download'}),btn('Plantilla por defecto',()=>{n.template='';ta.value=defaultLiveTemplate();show();}));
  const kw=el('p','Palabras clave: '+LIVE_KEYWORDS.join(', ')+' (PSET2A, DURSET2… para cada set).',{class:'note'});
  box.append(fs('Marcador en directo · Plantilla',ta,kw,fileL,bar,preview),el('p','El programa original sube el archivo por FTP. Un navegador no puede usar FTP, así que aquí se descarga el archivo ya relleno con el resultado del partido activo para que lo subas a tu web.',{class:'note'}));
  win.setTimeout(show,0);return box;
 }
 // 4 · Análisis (p. 23)
 function analysis(){
  const a=v.analysis,g=el('div','',{class:'grid'});g.append(el('div'),el('div'));
  g.children[0].append(
   fs('Colores de los símbolos',radios(a,'symbols','vc21320-sym',[['different','Un color distinto para cada valoración'],['groups','Agrupar por efecto (punto, positivo, error)']])),
   fs('Composición de impresión',check(a,'printComposition','Durante el scouting, imprimir directamente «Análisis 1», «Análisis 2»…')),
   fs('Rotación',check(a,'currentRotation','Mostrar la rotación actual (RePág/AvPág la cambian; Ctrl+Supr la congela)')),
   fs('Clic en el rally',check(a,'clickToRally','Al hacer clic en el análisis, filtrar las acciones'))
  );
  g.children[1].append(
   fs('Orden de las listas',radios(a,'listOrder','vc21320-order',[['number','Por dorsal'],['role','Por puesto'],['name','Por nombre']])),
   fs('Distribución del ataque',check(a,'attackFromZone','Contar el ataque en la zona del atacante en la rotación, aunque la combinación salga de otra zona')),
   fs('Bloqueo',check(a,'backDirection','Usar dirección «atrás» para / y ! (la línea vuelve tras el bloqueo)')),
   fs('Combinaciones',check(a,'combinationsByCount','Ordenar las combinaciones por número de golpes'))
  );
  return g;
 }
 // 8 · Vídeo de jugador (p. 25)
 function video(){
  const g=el('div','',{class:'grid'});
  g.append(fs('Controlador de vídeo',el('p','El navegador elige el controlador de vídeo del equipo; no hace falta configurarlo.',{class:'note'})),fs('Avance rápido',radios(v.video,'fastForward','vc21320-ff',[[2,'2×'],[3,'3×'],[4,'4×']]),el('p','Lo usa el botón ⏩ del vídeo del scouting.',{class:'note'})));
  return g;
 }
 const TABS=[['Informe del partido',reports],['Internet',internet],['VolleyBoard',()=>unavailable('VolleyBoard','Enviar datos a VolleyBoard durante el scouting')],['Análisis',analysis],['VIS FIVB',()=>unavailable('VIS FIVB','Conectar con el sistema VIS de la FIVB')],['Media Plugin',()=>unavailable('Media Plugin','Gestionar partidos online de la federación')],['e-Scoresheet',()=>unavailable('e-Scoresheet','Cargar alineaciones y notas desde e-Scoresheet')],['Vídeo de jugador',video]];
 const tabs=el('div','',{role:'tablist','aria-label':'Opciones generales'}),panels=[];
 TABS.forEach(([title,make],i)=>{
  const t=el('button',title,{type:'button',role:'tab',id:'vc21320-tab-'+i,'aria-controls':'vc21320-panel-'+i,'aria-selected':String(i===0),tabindex:i?'-1':'0'});
  const p=el('div','',{role:'tabpanel',id:'vc21320-panel-'+i,'aria-labelledby':'vc21320-tab-'+i});p.append(make());p.hidden=i!==0;
  t.addEventListener('click',()=>select(i));tabs.append(t);panels.push(p);
 });
 function select(i){panels.forEach((p,j)=>{p.hidden=j!==i;tabs.children[j].setAttribute('aria-selected',String(j===i));tabs.children[j].tabIndex=j===i?0:-1;});tabs.children[i].focus();}
 tabs.addEventListener('keydown',e=>{const i=[...tabs.children].indexOf(e.target);if(i<0)return;if(e.key==='ArrowRight'){e.preventDefault();select((i+1)%TABS.length);}if(e.key==='ArrowLeft'){e.preventDefault();select((i+TABS.length-1)%TABS.length);}});
 const head=el('header'),x=el('button','×',{type:'button','aria-label':'Cerrar'});x.addEventListener('click',()=>d.close());head.append(el('span','Opciones generales',{id:'vc21320-general-title'}),x);
 const foot=el('footer'),ok=el('button','OK',{type:'button',class:'ok',id:'vc21320-ok'}),cancel=el('button','Cancelar',{type:'button',class:'cancel'});
 ok.addEventListener('click',()=>{if(store.save(v)){win.dispatchEvent(new win.CustomEvent('vc-general-options',{detail:store.read()}));d.close();}else status.textContent='No se han podido guardar las opciones.';});
 cancel.addEventListener('click',()=>d.close());foot.append(status,ok,cancel);
 d.replaceChildren(el('style',css),head,tabs,...panels,foot);d.addEventListener('keydown',e=>e.stopPropagation());
 if(!d.open)d.showModal();return d;
}

/** DV4 §9.1.3.2 (p. 102): web page window inside the app, e.g. to check the live score page.
 * Only https addresses; many sites forbid being shown inside another page, then use «Abrir en pestaña». */
export function safeWebUrl(raw){
 try{const u=new URL(String(raw||'').trim());return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function openWebWindow(win){
 const doc=win.document,el=(t,x='',a={})=>{const n=doc.createElement(t);if(x)n.textContent=x;for(const [k,v] of Object.entries(a))n.setAttribute(k,v);return n;};
 let d=doc.getElementById('vc21340-web');if(!d){d=el('dialog','',{id:'vc21340-web','aria-label':'Ventana web'});doc.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());}
 const key='vc21340.web-url',input=el('input','',{type:'url',placeholder:'https://…','aria-label':'Dirección web',value:(()=>{try{return win.localStorage.getItem(key)||'';}catch{return '';}})()});
 const frame=el('iframe','',{title:'Página web',sandbox:'allow-scripts allow-forms allow-popups',referrerpolicy:'no-referrer'}),msg=el('span','',{'aria-live':'polite'});
 const go=()=>{const u=safeWebUrl(input.value);if(!u){msg.textContent='Escribe una dirección que empiece por https://';return;}try{win.localStorage.setItem(key,u);}catch{}frame.src=u;msg.textContent='Si la página no se ve, la web no permite mostrarse dentro de otra: usa «Abrir en pestaña».';};
 const b=(t,f)=>{const x=el('button',t,{type:'button'});x.addEventListener('click',f);return x;};
 const bar=el('div');bar.append(input,b('Abrir',go),b('Abrir en pestaña',()=>{const u=safeWebUrl(input.value);if(u)win.open(u,'_blank','noopener');}),b('Cerrar',()=>d.close()));
 d.replaceChildren(el('style','#vc21340-web{width:min(980px,96vw);height:min(720px,90dvh);padding:0;border:1px solid #111;background:#4a4a4a;color:#eee;font:13px Arial,sans-serif}#vc21340-web header{background:#000;color:#fff;font-weight:700;text-align:center;padding:7px}#vc21340-web>div{display:flex;gap:6px;padding:6px;align-items:center}#vc21340-web input{flex:1;padding:4px}#vc21340-web iframe{width:100%;height:calc(100% - 100px);border:0;background:#fff}#vc21340-web p{margin:0;padding:2px 8px;font-size:12px}'),el('header','Ventana web'),bar,frame,el('p'));d.querySelector('p').append(msg);
 if(!d.open)d.showModal();if(input.value)go();return d;
}
