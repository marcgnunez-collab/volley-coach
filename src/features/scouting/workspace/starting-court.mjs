/** The V119 fields are authoritative in both classic and court views. */
export function installLineupCourt(win,{make,button,nameOf,numberOf}){
 const $=id=>win.document.getElementById(id),modal=$('v119-lineup-modal');
 if(!modal)return;
 modal.vcCourt=(m,players)=>{
  const panel=$('vc21305-lineup-roster'),grid=modal.querySelector('.v119-lineup-grid');
  const sides=['ours','opponent'],rosters=m.scoutSheet?.rosters,original=JSON.stringify(rosters);
  const six=[1,2,3,4,5,6],set=m.sets?.find(s=>String(s.number)===String(m.currentSet));
  const initial=!m.dvImport&&!set?.finished&&!Number(set?.scoreUs)&&!Number(set?.scoreOpponent)&&!set?.rallies?.length&&!m.liveRally?.actions?.length;
  const ours=rosters?.ours||players.map(p=>({...p,role:p.role||p.position}));
  const away=rosters?.opponent||win.VC_SCOUT_VIDEO_BRIDGE.rivalTeams?.().find(t=>t.name===m.opponent)?.players||[];
  const cells=make('div','','vc-start-center'),columns=[],feedback=make('small','','vc-start-feedback'),setterStatus=make('div','','vc-start-setters');
  panel.classList.add('vc-start');panel.replaceChildren();
  modal.classList.add('vc-sheet');modal.querySelector('h2').textContent='Starting Players · Set '+m.currentSet;
  // Keep the original presets and libero controls accessible in their own foldouts.
  for(const [id,title] of [['v136-lineup-presetbar','Plantillas del equipo'],['v16027-dual-setup','Opciones de líberos y centrales']]){
   const node=$(id);if(!node||node.closest('details'))continue;
   const box=make('details');box.append(make('summary',title));node.before(box);box.append(node);
   if(id==='v16027-dual-setup'){
    if(box.previousElementSibling?.tagName==='LABEL')box.append(box.previousElementSibling);
    if($('v119-libero-centrals'))box.append($('v119-libero-centrals'));
   }
  }
  const target=(s,n)=>$('v119-'+(s==='ours'?'own':'rival')+'-p'+n);
  const rotation=s=>$(s==='ours'?'v119-lineup-rotation':'v119-lineup-rival-rotation');
  const value=(s,p)=>s==='ours'?String(p.id):'#'+p.number+' '+nameOf(p);
  const number=(s,n)=>s==='ours'?players.find(p=>String(p.id)===target(s,n).value)?.number:numberOf(target(s,n).value);
  let dragged=null;
  function paint(){
   for(const cell of cells.querySelectorAll('[data-spot]')){
    const {side,spot}=cell.dataset;cell.textContent=number(side,spot)||'·';
    cell.dataset.next=String(six.find(i=>!target(side,i).value)===+spot);
    cell.dataset.setter=String(+rotation(side).value===+spot);
    cell.title='P'+spot+' · '+(number(side,spot)||'Sin asignar');
   }
   for(const col of columns)for(const b of col.querySelectorAll('[data-shirt]')){
    const n=six.find(n=>Number(number(b.dataset.side,n))===+b.dataset.shirt);
    b.setAttribute('aria-pressed',String(!!n));b.lastChild.textContent=n?'P'+n:'';
   }
   setterStatus.textContent='Colocador local · P'+rotation('ours').value+'   |   Colocador rival · P'+rotation('opponent').value;
  }
  function assign(s,n,p){
   if(!n){feedback.textContent='Los 6 puestos están ocupados. Arrastra sobre una casilla o pulsa Supr para liberar una.';return;}
   if(!p||!p.number){feedback.textContent='Asigna un dorsal válido en la lista de jugadores.';return;}
   if(/l[ií]bero/i.test(p.role)){feedback.textContent='El líbero no puede ocupar P1–P6.';return;}
   if(s==='ours'&&[$('v119-lineup-libero')?.value,$('v16027-second-libero')?.value].includes(String(p.id))){feedback.textContent='Ese jugador está configurado como líbero.';return;}
   const other=six.find(i=>s==='ours'?target(s,i).value===String(p.id):+number(s,i)===+p.number);
   if(other&&other!==n){feedback.textContent='Ese '+(s==='ours'?'jugador':'dorsal')+' ya está en P'+other;return;}
   target(s,n).value=value(s,p);
   if(s==='opponent')$('v119-rival-role-p'+n).value=p.role||'';
   if(/colocador|setter/i.test(p.role))rotation(s).value=String(n);
   feedback.textContent='';win.v119RefreshCentrals?.();paint();
  }
  for(const s of sides){
   const list=s==='ours'?ours:away,col=make('section','','vc-start-list'),head=make('h3',s==='ours'?win.VC_SCOUT_VIDEO_BRIDGE.teamName():m.opponent);
   head.style.background=m.scoutSheet?.[s+'Color']||(s==='ours'?'#11137d':'#dc1220');col.append(head);
   const area=make('div','','vc-start-players');col.append(area);columns.push(col);
   for(const p of list){
    const b=button('',e=>{if(e.detail<2)assign(s,six.find(i=>!target(s,i).value),p);});
    b.dataset.side=s;b.dataset.shirt=p.number;b.draggable=true;
    b.append(make('b',p.number),make('span',nameOf(p)),make('small'));
    b.onkeydown=e=>{
     if(e.key!==' ')return;
     const pos=six.find(i=>+number(s,i)===+p.number);
     if(pos){e.preventDefault();rotation(s).value=String(pos);paint();}
    };
    b.ondragstart=e=>{dragged={s,p};e.dataTransfer.setData('text/plain',p.number);};
    b.ondragend=()=>{dragged=null;};area.append(b);
   }
   if(!list.length)area.append(make('p','Sin convocatoria. Usa el modo clásico para introducir dorsales.'));
   const half=make('div','','vc-start-half'),field=make('div','','vc-start-six');
   field.style.background=head.style.background;
   for(const n of s==='ours'?[1,6,5,2,3,4]:[4,3,2,5,6,1]){
    const cell=button('',()=>{rotation(s).value=String(n);paint();});
    cell.dataset.side=s;cell.dataset.spot=String(n);cell.setAttribute('aria-label',(s==='ours'?'Local':'Visitante')+' P'+n);
    cell.ondragover=e=>{if(dragged?.s===s)e.preventDefault();};
    cell.ondrop=e=>{e.preventDefault();if(dragged?.s===s)assign(s,n,dragged.p);};
    let typed='',last=0;
    function enterNumber(){
     if(!typed)return;
     const p=list.find(p=>+p.number===+typed);
     if(p)assign(s,n,p);else feedback.textContent='Dorsal fuera de la convocatoria';
     typed='';paint();
    }
    cell.onblur=enterNumber;
    cell.onkeydown=e=>{
     const arrows={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3};
     if(Object.hasOwn(arrows,e.key)){
      e.preventDefault();enterNumber();
      const dest=[...field.children].indexOf(cell)+arrows[e.key];field.children[(dest+6)%6].focus();return;
     }
     if(/^\d$/.test(e.key)){
      e.preventDefault();const now=Date.now();typed=(now-last>1500?'':typed)+e.key;last=now;
      cell.textContent=typed;
      if(typed.length===2||!list.some(p=>String(p.number).startsWith(typed)&&String(p.number)!==typed))enterNumber();
      return;
     }
     if(e.key==='Enter'&&typed){e.preventDefault();enterNumber();return;}
     if(e.key==='Escape'&&typed){e.preventDefault();e.stopPropagation();typed='';paint();return;}

     if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();typed='';target(s,n).value='';if(s==='opponent')$('v119-rival-role-p'+n).value='';paint();}
    };
    field.append(cell);
   }
   const arrows=make('div','','vc-start-arrows');
   for(const dir of [-1,1]){const label=dir===1?'Rotar adelante':'Rotar atrás',b=button(dir===1?'↻':'↺',()=>{
    for(const fields of [six.map(i=>target(s,i)),...(s==='opponent'?[six.map(i=>$('v119-rival-role-p'+i))]:[])]){
     const old=fields.map(f=>f.value);fields.forEach((f,i)=>{f.value=old[(i+dir+6)%6];});
    }
    rotation(s).value=String((+rotation(s).value+5-dir)%6+1);win.v119RefreshCentrals?.();paint();
   });b.title=label;b.setAttribute('aria-label',label);arrows.append(b);}
   half.append(field,arrows);cells.append(half);
  }
  const setup=make('div','','vc-start-setup'),serveLabel=make('label','','vc-start-serve'),serve=make('select');
  serve.id='vc21305-lineup-serve';serve.setAttribute('aria-label','Equipo que inicia al saque');
  serve.append(new win.Option('Saque local','ours'),new win.Option('Saque visitante','opponent'));serve.value=m.servingTeam==='opponent'?'opponent':'ours';serve.disabled=!initial;
  serveLabel.append(make('span','Primer saque'),serve);setup.append(setterStatus,serveLabel);$('vc21305-start-setup')?.remove();setup.id='vc21305-start-setup';panel.before(setup);cells.append(feedback);
  panel.append(columns[0],cells,columns[1]);
  $('vc21305-lineup-tools').querySelector('span').textContent='Selecciona, arrastra o teclea el dorsal. Flechas para moverte. Espacio marca al colocador. Supr libera la casilla.';
  modal.onchange=paint;grid.oninput=paint;paint();
  modal.vcCheck=()=>{
   if(JSON.stringify(m.scoutSheet?.rosters)!==original){win.alert('Vuelve a abrir la alineación. La convocatoria ha cambiado.');return false;}
   const rival=six.map(n=>number('opponent',n)).filter(Boolean).map(Number);
   if(m.scoutSheet&&initial&&(rival.length!==6||rival.some(n=>!n))){win.alert('Debes asignar exactamente seis jugadores rivales.');return false;}
   if(new Set(rival).size!==rival.length){win.alert('Hay dorsales rivales repetidos.');return false;}
   const ownIds=six.map(n=>target('ours',n).value).filter(Boolean);
   if(ownIds.length!==6||new Set(ownIds).size!==6){win.alert('Asigna seis jugadores distintos en tu alineación inicial (P1–P6).');return false;}
   if(ownIds.some(id=>/l[ií]bero/i.test(ours.find(p=>String(p.id)===id)?.role||''))){win.alert('Un líbero no puede ocupar P1–P6 en la alineación inicial.');return false;}
   if(rosters&&ownIds.some(id=>!ours.some(p=>String(p.id)===id))){win.alert('Revisa los seis jugadores convocados.');return false;}
   const rivalLib=six.find(n=>/l[ií]bero/i.test($('v119-rival-role-p'+n)?.value||''));
   if(rivalLib){win.alert('El líbero rival no puede ocupar P'+rivalLib+' en la alineación inicial.');return false;}
   if(!['ours','opponent'].includes(serve.value)){win.alert('Selecciona el equipo que inicia al saque.');return false;}
   return true;
  };
 };
}
