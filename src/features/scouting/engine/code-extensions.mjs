/** DV4 Professional 4.1.3–4.1.4, pp.58–59. Draft-only adapter for the native fixed slots.
 * Do not interpret catalogue shortcuts, native modifiers, compound expressions or X automation. */
const entries=s=>s.split(';').filter(Boolean).map(x=>{const [value,label]=x.split(':');return {value,label};});
const hits={A:'H:Remate fuerte;P:Remate suave / top spin;T:Finta',B:'A:Asistencia;T:Intento',R:'L:Izquierda;R:Derecha;W:Baja;O:De dedos;M:Entre receptores',D:'S:Ante remate;C:Cobertura;B:Tras bloqueo;E:Emergencia'};
const reception='1:2 receptores · izquierda;2:2 receptores · derecha;3:3 receptores · izquierda;4:3 receptores · centro;5:3 receptores · derecha;6:4 receptores · izquierda;7:4 receptores · centro izquierda;8:4 receptores · centro derecha;9:4 receptores · derecha';
const blockers='0:Sin bloqueo;1:Bloqueo de 1;2:Bloqueo de 2;3:Bloqueo de 3';
const errors={A:'S:Fuera lateral;O:Fuera largo;N:Red;I:Toque de red;Z:Decisión arbitral',B:'S:Fuera lateral;O:Fuera largo;F:Balón al suelo;X:Entre manos;N:Manos / red;I:Toque de red;P:Sin salto;Z:Decisión arbitral',R:'U:Injugable;X:Error corporal;P:Error de posición;Z:Decisión arbitral',E:'U:No se puede atacar;I:Toque de red;Z:Decisión arbitral',S:'O:Fuera largo;L:Fuera izquierda;R:Fuera derecha;N:Red;Z:Decisión arbitral'};
export function extensionOptions(skill,grade){
 const error=grade==='=',point=grade==='#',continuation=['+','!','-'].includes(grade);
 const special=error?(errors[skill]||(['D','F'].includes(skill)?errors.R:'')):skill==='A'?(point?'S:Block out lateral;O:Block out largo;F:Bloqueo al suelo;X:Directo al suelo;N:Balón toca la red (let)':continuation?'C:Control de bloqueo;N:Balón toca la red (let)':''):skill==='S'&&(point||continuation)?'N:Balón toca la red (let)':'';
 return {subtype:entries(hits[skill]||''),players:entries(skill==='R'?reception:skill==='B'||skill==='A'&&point?blockers+';4:Hueco en bloqueo':skill==='A'?blockers:''),special:entries(special)};
}
const allowed=(options,v)=>v===''||options.some(o=>o.value===v);
const fields=['combo','target','origin','dest','subzone','subtype','players','special','custom'];
export function readExtensionDraft(raw){
 const m=String(raw??'').trim().match(/^([*a]?)(\d{1,2})([SREABDF])([HMQTUNO~])([#+!\-/=])(.*)$/i);
 if(!m||Number(m[2])<1)return null;
 const skill=m[3].toUpperCase(),type=m[4].toUpperCase(),grade=m[5],tail=m[6].toUpperCase();
 if(['S','R'].includes(skill)&&!['H','M','Q','~'].includes(type))return null;
 const data={head:(m[1].toLowerCase()==='a'?'a':'*')+m[2].padStart(2,'0')+skill+type+grade,skill,grade,...Object.fromEntries(fields.map(k=>[k,'']))};
 // Interpret omitted trailing optional positions without inventing fields.
 const fixedTail=tail.length>=3&&tail.length<9&&(tail.includes('~')||skill==='E'&&/^[A-Z][A-Z0-9][FCBPS]/.test(tail))?tail.padEnd(9,'~'):tail;
 const fixed=fixedTail.match(/^([A-Z][A-Z0-9]|~~)([FCBPS~])([1-9~])([1-9~])([A-D~])([A-Z1-5~])([0-9~])([A-Z~])([A-Z0-9]{0,5})$/);
 if(fixed)fields.forEach((k,i)=>data[k]=fixed[i+1].replace(/~/g,''));
 else if(tail){const pair=tail.match(/^([1-9])([1-9])([A-D]?)$/),contact=tail.match(/^([1-9])([A-D]?)$/);if(pair&&['S','A','R','D'].includes(skill)){[,data.origin,data.dest,data.subzone]=pair;}else if(contact&&['R','E','B','D','F'].includes(skill)){[,data.dest,data.subzone]=contact;}else return null;}
 const options=extensionOptions(skill,grade);
 // Unsupported pre-existing fields must never disappear when editing.
 if((data.subzone&&!data.dest)||!['subtype','players','special'].every(k=>allowed(options[k],data[k])))return null;
 return data;
}
export function buildExtensionDraft(base,patch){
 if(!base||!patch)return null;const options=extensionOptions(base.skill,base.grade);
 const values={...base};for(const k of ['subtype','players','special','custom']){if(Object.hasOwn(patch,k))values[k]=patch[k];}
 if(!['subtype','players','special'].every(k=>allowed(options[k],values[k]))||typeof values.custom!=='string'||!/^[A-Z0-9]{0,5}$/.test(values.custom))return null;
 const tail=fields.slice(0,-1).map(k=>values[k]||(k==='combo'?'~~':'~')).join('')+values.custom;
 return base.head+tail;
}

// §4.7. The handbook's short attack has both observed zones. A bare
// player/grade is left to the user's defaults, as are catalogue shortcuts.
export function quickContact(token){
 const compact=token.match(/^([*a]?\d{1,2})(A[HMQTUNO]?)?([#+!=/\-])([1-9]{2}[A-D]?)([HPT][0-4][SOFXNC])?$/i);
 if(compact){
  const [,player,skill,grade,zones,suffix]=compact;
  if(!skill&&grade!=='#')return null;
  const start=player+(skill||'AH')+(skill?.length===1?'~':'')+grade+zones;
  const base=readExtensionDraft(start);
  if(!base)return null;
  if(suffix)[base.subtype,base.players,base.special]=suffix.toUpperCase();
  const code=buildExtensionDraft(base,{});
  if(!code)return null;
  return {base,code:!suffix&&skill?token:code,head:token.slice(0,token.length-(suffix?.length||0))};
 }
 const base=readExtensionDraft(token);
 return base?{base,code:token,head:''}:null;
}
export function selectedContact(value,caret){
 const parts=[...value.matchAll(/\S+/g)];
 const token=parts.find(m=>m.index<=caret&&caret<=m.index+m[0].length);
 if(!token)return null;
 const parsed=quickContact(token[0]);
 return parsed?{...parsed,start:token.index,end:token.index+token[0].length}:null;
}
export function applyQuickFields(value,selected,patch){
 const code=buildExtensionDraft(selected.base,patch);
 if(!code)return null;
 const {start,end,head}=selected;
 const fields={...selected.base,...patch};
 const suffix=fields.subtype+fields.players+fields.special;
 const replacement=head&&suffix.length===3?head+suffix:code;
 return {code,value:value.slice(0,start)+replacement+value.slice(end),caret:start+replacement.length};
}
