import {teamCode,playerCode,duplicateCodes,addRival,cloneRival,removeRival,exportTeams,importTeams,rivalKey} from '../engine/team-database.mjs';

/** DV4 §2.3.3 (pp. 11–14) «Base de equipos»: team list with code, player list with
 * automatic codes, New, Clone, Delete, Print, Export, Export all and Import.
 * The active team's roster stays in its own team profile; rivals are saved
 * through VC_SCOUT_VIDEO_BRIDGE.saveRivalTeams. */
const ROLES=['','Colocador','Receptor','Central','Opuesto','Líbero','Universal'];
const css=`
#vc21310-teams{font:13px system-ui,sans-serif;color:#111;background:#f2f2f2;border:1px solid #111;border-radius:0;padding:0;width:min(980px,97vw);max-height:92dvh}
#vc21310-teams::backdrop{background:#0008}
#vc21310-teams>header{background:#000;color:#fff;font-weight:700;text-align:center;padding:8px;position:relative}
#vc21310-teams>header button{position:absolute;right:6px;top:4px;width:26px;height:26px;border-radius:50%;background:#c00;color:#fff;border:0;font-weight:700}
#vc21310-teams .cols{display:grid;grid-template-columns:minmax(260px,1fr) 2fr;gap:10px;padding:10px}
#vc21310-teams .bar{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
#vc21310-teams button.dv{background:#7a1fa2;color:#fff;border:1px solid #2a0a38;padding:4px 12px;font-weight:600}
#vc21310-teams button.dv.ghost{background:#666}
#vc21310-teams table{border-collapse:collapse;width:100%;background:#fff}
#vc21310-teams th{background:#d8d8d8;text-align:left;padding:3px 6px;border-bottom:1px solid #888}
#vc21310-teams td{padding:2px 6px;border-bottom:1px solid #e2e2e2}
#vc21310-teams tr[aria-selected=true] td{background:#0a64d8;color:#fff}
#vc21310-teams td input,#vc21310-teams td select{width:100%;box-sizing:border-box;border:1px solid #bbb;padding:2px 4px}
#vc21310-players td:nth-child(1){width:56px}#vc21310-players td:nth-child(3){white-space:nowrap;font-family:ui-monospace,monospace}#vc21310-players td:nth-child(5){white-space:nowrap;width:64px}#vc21310-players td:nth-child(5) b{margin-right:6px}
#vc21310-teams .dup{color:#c00;font-weight:700}
#vc21310-teams footer{display:flex;gap:8px;align-items:center;justify-content:flex-end;background:#bdbdbd;padding:8px}
#vc21310-teams footer p{flex:1;margin:0}
@media print{body>*:not(#vc21310-print){display:none!important}#vc21310-print{display:block!important}}
`;
export function openTeamDatabase(win){
 const doc=win.document,bridge=()=>win.VC_SCOUT_VIDEO_BRIDGE;
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const btn=(text,fn,cls='dv',attrs={})=>{const b=el('button',text,{type:'button',class:cls,...attrs});b.addEventListener('click',fn);return b;};
 let d=doc.getElementById('vc21310-teams');if(!d){d=el('dialog','',{id:'vc21310-teams','aria-labelledby':'vc21310-teams-title'});doc.body.append(d);}
 const own=()=>({own:true,name:bridge()?.teamName?.()||'Equipo',players:(bridge()?.getPlayers?.()||[]).map(p=>({number:String(p.number??p.dorsal??''),name:[p.nombre||p.name||p.first,p.apellidos||p.surname].filter(Boolean).join(' '),role:p.posicion||p.role||'',libero:/l[ií]bero/i.test(String(p.posicion||p.role||''))}))});
 let rivals=(bridge()?.rivalTeams?.()||[]).map(t=>({...t,players:(t.players||[]).map(p=>({...p}))})),selected=0,dirty=false;
 const status=el('p','',{'aria-live':'polite',id:'vc21310-status'});
 const teamsTable=el('table','',{id:'vc21310-team-list'}),playersBox=el('div');
 const all=()=>[own(),...rivals];
 function drawTeams(){
  teamsTable.replaceChildren();const h=el('tr');h.append(el('th','Código'),el('th','Equipo'),el('th','Jug.'));teamsTable.append(h);
  all().forEach((t,i)=>{const tr=el('tr','',{'aria-selected':String(i===selected)});tr.append(el('td',teamCode(t.name)),el('td',t.name+(t.own?' (activo)':'')),el('td',String(t.players.length)));tr.addEventListener('click',()=>{selected=i;drawTeams();drawPlayers();});teamsTable.append(tr);});
 }
 function drawPlayers(){
  const t=all()[selected];playersBox.replaceChildren();if(!t)return;
  const dups=duplicateCodes(t.players);
  const head=el('h3',`${teamCode(t.name)} · ${t.name}`);
  const table=el('table','',{id:'vc21310-players'}),h=el('tr');for(const x of ['Dorsal','Nombre','Código','Rol','Id'])h.append(el('th',x));table.append(h);
  t.players.forEach((p,i)=>{
   const tr=el('tr'),code=playerCode(p),codeCell=el('td',code||'—',dups.has(code)?{class:'dup',title:'Código repetido: cámbialo en el nombre'}:{}),idCell=el('td',/l[ií]bero/i.test(p.role||'')||p.libero?'L':'');
   if(t.own){tr.append(el('td',p.number),el('td',p.name),codeCell,el('td',p.role||''),idCell);}
   else{
    const num=el('input','',{value:p.number,maxlength:'2','aria-label':'Dorsal'}),name=el('input','',{value:p.name,maxlength:'80','aria-label':'Nombre'}),role=el('select','',{'aria-label':'Rol'});
    for(const r of ROLES)role.append(el('option',r||'—',{value:r}));role.value=ROLES.includes(p.role)?p.role:'';
    const sync=()=>{p.number=num.value.replace(/\D/g,'').slice(0,2);p.name=name.value;p.role=role.value;dirty=true;status.textContent='Cambios sin guardar.';const c=playerCode(p);codeCell.textContent=c||'—';idCell.textContent=p.role==='Líbero'?'L':'';};
    num.addEventListener('input',sync);name.addEventListener('input',sync);role.addEventListener('change',sync);
    const del=btn('×',()=>{t.players.splice(i,1);dirty=true;drawPlayers();drawTeams();},'dv ghost',{'aria-label':'Quitar jugador'});
    const c1=el('td'),c2=el('td'),c4=el('td');c1.append(num);c2.append(name);c4.append(role);const c5=el('td');c5.append(idCell.textContent?el('b','L'):'',del);
    tr.append(c1,c2,codeCell,c4,c5);
   }
   table.append(tr);
  });
  const bar=el('div','',{class:'bar'});
  if(!t.own)bar.append(btn('Añadir jugador',()=>{t.players.push({name:'',number:'',role:''});dirty=true;drawPlayers();drawTeams();}));
  bar.append(btn('Imprimir',()=>printRoster(t),'dv ghost'),btn('Exportar',()=>download(`${teamCode(t.name)}.json`,exportTeams([t])),'dv ghost'));
  playersBox.append(head,bar,table,el('p',t.own?'La plantilla del equipo activo se edita en su ficha de equipo.':'El código de cada jugador se forma con las tres primeras letras del apellido y del nombre. Si dos coinciden, aparecen en rojo.'));
  if(dups.size)status.textContent='Hay códigos de jugador repetidos: '+[...dups].join(', ');
 }
 function download(name,text){const a=el('a','',{download:name,href:'data:application/json;charset=utf-8,'+encodeURIComponent(text)});doc.body.append(a);a.click();a.remove();status.textContent=`Descargado ${name}.`;}
 function printRoster(t){
  const frame=el('iframe','',{'aria-hidden':'true'});frame.style.cssText='position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  frame.srcdoc='<!doctype html><html lang="es"><head><meta charset="utf-8"><title>'+esc(t.name)+'</title><style>body{font:12px system-ui;margin:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 6px;text-align:left}th{background:#eee}</style></head><body><h1>'+esc(teamCode(t.name)+' · '+t.name)+'</h1><table><tr><th>Dorsal</th><th>Nombre</th><th>Código</th><th>Rol</th><th>Id</th></tr>'+t.players.map(p=>'<tr><td>'+esc(p.number)+'</td><td>'+esc(p.name)+'</td><td>'+esc(playerCode(p))+'</td><td>'+esc(p.role)+'</td><td>'+(p.role==='Líbero'||p.libero?'L':'')+'</td></tr>').join('')+'</table></body></html>';
  frame.addEventListener('load',()=>{try{frame.contentWindow.focus();frame.contentWindow.print();}catch{status.textContent='No se ha podido abrir la impresión.';}win.setTimeout(()=>frame.remove(),60000);},{once:true});
  doc.body.append(frame);
 }
 function apply(r,msg){if(r.error){status.textContent=r.error;return false;}rivals=r.list.map(t=>({...t,players:(t.players||[]).map(p=>({...p}))}));dirty=true;status.textContent=r.warning||msg;drawTeams();drawPlayers();return true;}
 const bar=el('div','',{class:'bar'});
 bar.append(
  btn('Nuevo',()=>{const n=win.prompt('Nombre del equipo nuevo');if(n==null)return;if(apply(addRival(rivals,n),'Equipo añadido. Pulsa Guardar.')){selected=all().length-1;drawTeams();drawPlayers();}},'dv',{id:'vc21310-new'}),
  btn('Clonar',()=>{const t=all()[selected];if(!t)return;const n=win.prompt(`Nombre del equipo clonado de ${t.name}`);if(n==null)return;const r=t.own?addRival(rivals,n):cloneRival(rivals,t.name,n);if(t.own&&!r.error)r.list[r.list.length-1].players=t.players.map(p=>({name:p.name,number:p.number,role:p.role}));apply(r,'Equipo clonado. Pulsa Guardar.');}),
  btn('Eliminar',()=>{const t=all()[selected];if(!t||t.own){status.textContent='El equipo activo no se elimina desde aquí.';return;}if(!win.confirm(`¿Eliminar ${t.name} de la base de equipos?`))return;apply(removeRival(rivals,t.name),'Equipo eliminado. Pulsa Guardar.');selected=0;drawTeams();drawPlayers();}),
  btn('Exportar todo',()=>download('equipos.json',exportTeams(all())),'dv ghost'),
  btn('Importar',()=>{const input=el('input','',{type:'file',accept:'application/json,.json'});input.addEventListener('change',async()=>{const f=input.files?.[0];if(!f)return;const r=importTeams(rivals.filter(t=>rivalKey(t.name)!==rivalKey(own().name)),await f.text(),name=>win.confirm(`${name} ya está en la base. ¿Sobrescribirlo?`));if(r.error){status.textContent=r.error;return;}apply(r,`Importados ${r.added}, sobrescritos ${r.replaced}, sin importar ${r.skipped}. Pulsa Guardar.`);});input.click();},'dv ghost')
 );
 const save=btn('Guardar',()=>{
  const clean=rivals.map(t=>({...t,players:t.players.filter(p=>String(p.name||'').trim()||String(p.number||'').trim())}));
  for(const t of clean){const nums=t.players.map(p=>p.number).filter(Boolean);if(new Set(nums).size!==nums.length){status.textContent=`${t.name}: hay dorsales repetidos.`;return;}}
  const out=bridge()?.saveRivalTeams?.(clean);if(!out){status.textContent='No se ha podido guardar la base de equipos.';return;}
  rivals=out.map(t=>({...t,players:(t.players||[]).map(p=>({...p}))}));dirty=false;status.textContent='Base de equipos guardada.';drawTeams();drawPlayers();
 },'dv',{id:'vc21310-save'});
 const close=btn('Cerrar',()=>{if(dirty&&!win.confirm('Hay cambios sin guardar. ¿Cerrar igualmente?'))return;d.close();},'dv ghost');
 const head=el('header'),x=el('button','×',{type:'button','aria-label':'Cerrar'});x.addEventListener('click',()=>close.click());head.append(el('span',['Base de equipos',win.VC_SEASONS_21310?.active?.()].filter(Boolean).join(' · '),{id:'vc21310-teams-title'}),x);
 const left=el('div');left.append(bar,teamsTable);
 const cols=el('div','',{class:'cols'});cols.append(left,playersBox);
 const foot=el('footer');foot.append(status,save,close);
 d.replaceChildren(el('style',css),head,cols,foot);d.addEventListener('keydown',e=>e.stopPropagation());
 drawTeams();drawPlayers();if(!d.open)d.showModal();return d;
}
