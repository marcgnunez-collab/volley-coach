/** One positional mask builder for both typed and classic Rally Search owners.
 * Blank cells mean unconstrained; applying changes only the existing code filter. */
export function createFreeSearchWizard(){
 const slots=[
  ['side','Equipo','*|Propio,a|Rival'],['jersey','Dorsal (1–999 o máscara)',''],
  ['skill','Fundamento','S|Saque,R|Recepción,E|Colocación,A|Ataque,B|Bloqueo,D|Defensa,F|Freeball,C|Control'],
  ['hit','Tipo de golpe','H,M,Q,T,U,N,O'],['grade','Valoración','#,+,!,-,/,='],
  ['combo','Combinación / llamada',''],['target','Objetivo','F,C,B,P,S'],
  ['origin','Origen','1,2,3,4,5,6,7,8,9'],['end','Destino','1,2,3,4,5,6,7,8,9'],
  ['subzone','Subzona destino','A,B,C,D'],['subtype','Subtipo DV',''],
  ['players','Jugadores (código DV)','0,1,2,3,4,5,6,7,8,9'],['special','Especial',''],['custom','Personalizado (prefijo)','']
 ] as const;
 const lengths:Record<string,number>={jersey:3,combo:2,subtype:1,special:1,custom:5};
 const render=()=>`<details class="vc1939-advanced vc1939-wizard" data-vc1939-wizard><summary>Wizard · búsqueda por casillas</summary><p>Construye una máscara nueva. Las casillas vacías no restringen la búsqueda. No modifica el scout ni los demás filtros.</p><div class="vc1939-grid">${slots.map(([key,label,options])=>`<label>${label}${options?`<select data-vc1939-slot="${key}"><option value="">Cualquiera</option>${options.split(',').map(o=>{const [v,l]=o.split('|');return `<option value="${v}">${l||v}</option>`}).join('')}</select>`:`<input data-vc1939-slot="${key}" maxlength="${lengths[key]}" autocomplete="off" spellcheck="false" placeholder="Cualquiera">`}</label>`).join('')}</div><div class="vc1939-actions"><button type="button" data-vc1939-wizard-apply>Aplicar máscara</button><button type="button" data-vc1939-wizard-reset>Vaciar casillas</button></div><p data-vc1939-wizard-status role="status" aria-live="polite"></p></details>`;
 const build=(values:Record<string,unknown>):{code:string;error?:never}|{code?:never;error:string}=>{
  const v:Record<string,string>={};
  for(const [key,label,options] of slots){const raw=String(values[key]??'').trim();const value=key==='side'?raw.toLowerCase():raw.toUpperCase().replace(/~/g,'?');
   const pattern:Record<string,RegExp>={jersey:/^(?:\d{1,3}|[\d?]{2})$/,combo:/^[A-Z?][A-Z0-9?]$/,subtype:/^[A-Z0-9?]$/,special:/^[A-Z?]$/,custom:/^[A-Z0-9?]{1,5}$/};
   if(value&&(options?!options.split(',').some(o=>o.split('|')[0]===value):!pattern[key]?.test(value)))return {error:'Valor no válido: '+label};
   v[key]=value;
  }
  if(/^0+$/.test(v.jersey))return {error:'El dorsal debe ser mayor que cero.'};
  if(v.combo&&v.skill&&!['A','E'].includes(v.skill))return {error:'La combinación o llamada requiere ataque o colocación.'};
  if(!Object.values(v).some(x=>x&&/[^?]/.test(x)))return {code:''};
  const jersey=/^\d$/.test(v.jersey)?v.jersey.padStart(2,'0'):v.jersey||'??';
  const head=(v.side||'?')+jersey+(v.skill||'?')+(v.hit||'?')+(v.grade||'?');
  const tail=[v.combo||'~~',v.target||'~',v.origin||'~',v.end||'~',v.subzone||'~',v.subtype||'~',v.players||'~',v.special||'~',v.custom];
  return {code:tail.some(x=>/[^?~]/.test(x))?head+tail.join(''):head};
 };
 const handle=(button:HTMLElement):{handled:boolean;code?:string}=>{
  const apply=button.hasAttribute('data-vc1939-wizard-apply'),reset=button.hasAttribute('data-vc1939-wizard-reset');if(!apply&&!reset)return {handled:false};
  const box=button.closest<HTMLElement>('[data-vc1939-wizard]');if(!box)return {handled:true};
  const controls=Array.from(box.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-vc1939-slot]'));
  const status=box.querySelector('[data-vc1939-wizard-status]');
  if(reset){for(const c of controls)c.value='';if(status)status.textContent='Casillas vacías. La búsqueda activa no ha cambiado.';return {handled:true};}
  const result=build(Object.fromEntries(controls.map(c=>[c.dataset.vc1939Slot,c.value])));
  if(result.error!==undefined){if(status)status.textContent=result.error;return {handled:true};}
  if(status)status.textContent=result.code?'Máscara aplicada: '+result.code:'Filtro de código eliminado.';
  return {handled:true,code:result.code};
 };
 return {render,build,handle};
}
