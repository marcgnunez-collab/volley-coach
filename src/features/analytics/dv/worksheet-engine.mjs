// V21.42.0 · DV4 §9.5.8 (pp. 126–130): worksheet with statistical, mathematical and
// macro functions, formula wizard data and Work Up (develop a cell by player or rotation).
// Pure: evaluates over analysis contacts and saved matches, never writes match data.
import {parsePattern,summarize,GRADES} from './analysis-engine.mjs';
import {pointCause} from './chart-engine.mjs';

export const COLS=18,ROWS=40;
export const colName=i=>String.fromCharCode(65+i);
export const cellId=(c,r)=>colName(c)+(r+1);
export function parseRef(ref){const m=/^([A-Z])(\d{1,3})$/.exec(String(ref||'').toUpperCase());if(!m)return null;return {c:m[1].charCodeAt(0)-65,r:Number(m[2])-1};}
export function emptySheet(name='Sin título'){return {schema:1,name,cells:{},workUps:{},notes:'',orientation:'portrait'};}
export const STAT_FUNCTIONS=Object.freeze([
 ['WON','Rally ganado'],['LOST','Rally perdido'],['WONUE','Rally ganado por error del rival'],['LOSTUE','Rally perdido por error propio'],
 ['S','Saque'],['R','Recepción'],['A','Ataque'],['AR','Ataque tras recepción'],['AT','Transición'],['B','Bloqueo'],['D','Defensa'],['F','Free ball'],['E','Colocación']
]);
export const MATH_FUNCTIONS=Object.freeze([['SQR','Cuadrado'],['SQRT','Raíz cuadrada'],['SUM','Suma'],['AVERAGE','Media'],['DEV','Desviación típica'],['ABS','Valor absoluto'],['LN','Logaritmo natural'],['MIN','Mínimo'],['MAX','Máximo']]);
export const MACRO_FUNCTIONS=Object.freeze([
 ['TEAM','Nombre del equipo'],['PLAYER','Nombre del jugador (por dorsal)'],['SETSPLAYED','Sets jugados por el jugador'],['SETTER','Colocador en (rotación inicial del set)'],
 ['SETSCORE','Marcador del set'],['SETLABEL','Etiqueta del set'],['WONSETS','Sets ganados'],['SEASON','Temporada*'],['COMPETITION','Competición*'],['PHASE','Fase*'],
 ['MATCHN','Partido n.º*'],['DATE','Fecha*'],['TIME','Hora*'],['CITY','Ciudad*'],['HALL','Pabellón*'],['REFEREES','Árbitros*']
]);
/** Wizard: statistical function → formula text. */
export function wizardFormula({fn,team='*',player='',type='',grade='',value='count',filters=[]}){
 const side=team==='a'?'a':'*',f=filters.filter(Boolean).join(' ');
 if(['WON','LOST','WONUE','LOSTUE'].includes(fn))return `=${fn}("${side}"${f?`,"${f}"`:''})`;
 const skill=fn==='AR'||fn==='AT'?'A':fn;const sub=fn==='AR'||fn==='AT'?[fn]:[];
 const pattern=side+(player?String(player).padStart(2,'0'):'')+skill+(type||'')+(grade||'');
 const fl=[...sub,...filters].filter(Boolean).join(' ');const name=value==='eff'?'EFF':value==='ind'?'IND':value==='pct'?'PCT':'N';
 return `=${name}("${pattern}"${fl?`,"${fl}"`:''})`;
}
// ── Tokenizer / parser.
function tokenize(src){
 const out=[];let i=0;const s=String(src);
 while(i<s.length){const ch=s[i];
  if(/\s/.test(ch)){i++;continue;}
  if(ch==='"'){let j=i+1,v='';while(j<s.length&&s[j]!=='"')v+=s[j++];if(s[j]!=='"')throw Error('Falta cerrar las comillas.');out.push({t:'str',v});i=j+1;continue;}
  const num=/^\d+(?:[.,]\d+)?/.exec(s.slice(i));if(num){out.push({t:'num',v:Number(num[0].replace(',','.'))});i+=num[0].length;continue;}
  const id=/^\$?[A-Za-z][A-Za-z0-9]*/.exec(s.slice(i));if(id){out.push({t:'id',v:id[0].toUpperCase()});i+=id[0].length;continue;}
  if('+-*/^(),:;%'.includes(ch)){out.push({t:ch===';'?',':ch});i++;continue;}
  throw Error('Carácter no válido: '+ch);
 }
 return out;
}
function parse(src){
 const tk=tokenize(src);let i=0;const peek=()=>tk[i],eat=t=>{if(tk[i]?.t!==t)throw Error('Se esperaba «'+t+'».');return tk[i++];};
 const expr=()=>{let l=term();while(peek()&&(peek().t==='+'||peek().t==='-')){const op=tk[i++].t,r=term();l={op,l,r};}return l;};
 const term=()=>{let l=power();while(peek()&&(peek().t==='*'||peek().t==='/')){const op=tk[i++].t,r=power();l={op,l,r};}return l;};
 const power=()=>{let l=unary();while(peek()?.t==='^'){i++;l={op:'^',l,r:unary()};}return l;};
 const unary=()=>{if(peek()?.t==='-'){i++;return {op:'neg',l:unary()};}if(peek()?.t==='+'){i++;return unary();}let a=atom();if(peek()?.t==='%'){i++;a={op:'/',l:a,r:{num:100}};}return a;};
 const atom=()=>{const t=tk[i++];if(!t)throw Error('Fórmula incompleta.');
  if(t.t==='num')return {num:t.v};if(t.t==='str')return {str:t.v};
  if(t.t==='('){const e=expr();eat(')');return e;}
  if(t.t==='id'){
   if(peek()?.t==='('){i++;const args=[];if(peek()?.t!==')'){do{args.push(arg());}while(peek()?.t===','&&++i);}eat(')');return {fn:t.v,args};}
   if(/^[A-Z]\d{1,3}$/.test(t.v)){if(peek()?.t===':'){i++;const b=eat('id').v;return {range:[t.v,b]};}return {ref:t.v};}
   if(t.v==='$P'||t.v==='$R')return {placeholder:t.v};
   throw Error('Nombre desconocido: '+t.v);
  }
  throw Error('Fórmula no válida.');};
 const arg=()=>expr();
 const e=expr();if(i<tk.length)throw Error('Sobra texto en la fórmula.');return e;
}
// ── Statistical context.
function applyFilters(list,filters){
 const toks=String(filters||'').toUpperCase().split(/[\s,]+/).filter(Boolean);
 return list.filter(c=>toks.every(t=>{let m;
  if(t==='AR'||t==='AT')return c.sub===t;if(t==='BP'||t==='SO')return c.phase===t;
  if(t==='FR'||t==='BR'){const front=['2','3','4'].includes(String(c.start));return c.start?(t==='FR'?front:!front):false;}
  if((m=/^S([1-5])$/.exec(t)))return c.set===Number(m[1]);if((m=/^P([1-6])$/.exec(t)))return c.rotation===Number(m[1]);
  return true;}));
}
function patternContacts(ctx,pattern,filters){
 const p=parsePattern(pattern);if(!p)throw Error('Código no válido: '+pattern);
 const side=p.team==='a'?'opponent':p.team==='*'?'ours':null;
 return applyFilters(ctx.contacts.filter(c=>(!side||c.team===side)&&(p.number===null||c.number===p.number)&&(!p.skill||c.skill===p.skill)&&(!p.type||c.type===p.type)&&(!p.evaluation||c.evaluation===p.evaluation)&&(!p.combo||c.combo===p.combo)&&(!p.start||c.start===p.start)&&(!p.end||c.end===p.end)),filters);
}
function rallies(ctx){if(!ctx._r){const m=new Map();for(const c of ctx.contacts)if(!m.has(c.rally))m.set(c.rally,c);ctx._r=[...m.values()];}return ctx._r;}
function rallyFn(ctx,fn,side,filters){
 const team=side==='a'?'opponent':'ours',other=team==='ours'?'opponent':'ours';
 const list=rallies(ctx).filter(c=>applyFilters([{...c,team,phase:c.rally.servingBefore===team?'BP':'SO',rotation:team==='ours'?Number(c.rally.rotationBefore):Number(c.rally.opponentRotationBefore)}],filters).length);
 const won=list.filter(c=>c.rally.winner===team),lost=list.filter(c=>c.rally.winner===other);
 if(fn==='WON')return won;if(fn==='LOST')return lost;
 if(fn==='WONUE')return won.filter(c=>['errAttack','errOther'].includes(pointCause(c.rallyContacts,team)));
 return lost.filter(c=>['errAttack','errOther'].includes(pointCause(c.rallyContacts,other)));
}
const str=v=>v===null||v===undefined?'':String(v);
const numv=v=>{if(typeof v==='number')return v;if(v===''||v===null||v===undefined)return 0;const n=Number(String(v).replace(',','.'));if(!Number.isFinite(n))throw Error('«'+v+'» no es un número.');return n;};
function macro(ctx,fn,args){
 const single=ctx.matches.length===1?ctx.matches[0]:null;
 const sheetM=single?.scoutSheet||{};
 switch(fn){
  case 'TEAM':return str(args[0])==='a'?(single?single.opponent||'Rival':'Rivales'):ctx.teamName||'Equipo';
  case 'PLAYER':{const n=numv(args[0]),side=str(args[1])==='a'?'opponent':'ours';return ctx.contacts.find(c=>c.team===side&&c.number===n)?.name||'';}
  case 'SETSPLAYED':{const n=numv(args[0]),side=str(args[1])==='a'?'opponent':'ours';return new Set(ctx.contacts.filter(c=>c.team===side&&c.number===n).map(c=>c.matchId+':'+c.set)).size;}
  case 'SETTER':{const set=numv(args[0]),side=str(args[1])==='a'?'opponent':'ours';const s=single?.sets?.find(x=>x.number===set);const r=s?.rallies?.[0];return r?Number(side==='ours'?r.rotationBefore:r.opponentRotationBefore)||'':'';}
  case 'SETSCORE':{const s=single?.sets?.find(x=>x.number===numv(args[0]));return s?`${s.scoreUs}-${s.scoreOpponent}`:'';}
  case 'SETLABEL':return 'Set '+numv(args[0]);
  case 'WONSETS':{const side=str(args[0])==='a'?'opponent':'ours';return ctx.matches.reduce((n,m)=>n+(m.sets||[]).filter(s=>side==='ours'?s.scoreUs>s.scoreOpponent:s.scoreOpponent>s.scoreUs).length,0);}
  case 'SEASON':return single?str(single.season||sheetM.season):'';case 'COMPETITION':return single?str(single.competition||sheetM.competition):'';
  case 'PHASE':return single?str(single.phase||sheetM.phase):'';case 'MATCHN':return single?str(single.matchNumber||sheetM.matchNumber):'';
  case 'DATE':return single?str(single.date).slice(0,10):'';case 'TIME':return single?str(single.time||sheetM.time||str(single.clockStartedAt).slice(11,16)):'';
  case 'CITY':return single?str(single.city||sheetM.city):'';case 'HALL':return single?str(single.venue||sheetM.venue||sheetM.hall):'';
  case 'REFEREES':return single?str(single.referees||sheetM.referees):'';
 }
 return undefined;
}
// ── Evaluation.
export function evaluateSheet(sheet,ctx){
 const grid=expand(sheet,ctx);
 const values={},errors={},evidence={},state={};
 const get=id=>{
  if(id in values)return values[id];if(state[id]==='busy'){errors[id]='Referencia circular.';return 0;}
  const cell=grid.cells[id];const raw=cell?.v;
  if(raw===undefined||raw===null||raw===''){return '';}
  if(typeof raw!=='string'||!raw.startsWith('=')){const n=Number(String(raw).replace(',','.'));values[id]=String(raw).trim()!==''&&Number.isFinite(n)&&/^-?\d+([.,]\d+)?$/.test(String(raw).trim())?n:raw;return values[id];}
  state[id]='busy';
  try{const ev=[];values[id]=node(parse(raw.slice(1)),cell.bind||{},ev);if(ev.length)evidence[id]=ev;}catch(e){errors[id]=e.message;values[id]='#ERR';}
  state[id]='done';return values[id];
 };
 const range=([a,b])=>{const x=parseRef(a),y=parseRef(b);if(!x||!y)throw Error('Rango no válido.');const out=[];for(let r=Math.min(x.r,y.r);r<=Math.max(x.r,y.r);r++)for(let c=Math.min(x.c,y.c);c<=Math.max(x.c,y.c);c++){const v=get(cellId(c,r));if(v!==''&&typeof v==='number')out.push(v);}return out;};
 const node=(n,bind,ev)=>{
  if('num' in n)return n.num;if('str' in n)return n.str;if(n.ref)return get(n.ref);if(n.range)throw Error('Un rango solo va dentro de una función.');
  if(n.placeholder)return n.placeholder==='$P'?bind.player??'':bind.rotation??'';
  if(n.op){const a=node(n.l,bind,ev);if(n.op==='neg')return -numv(a);const b=node(n.r,bind,ev);
   if(n.op==='+')return numv(a)+numv(b);if(n.op==='-')return numv(a)-numv(b);if(n.op==='*')return numv(a)*numv(b);if(n.op==='^')return numv(a)**numv(b);
   if(n.op==='/'){const d=numv(b);return d===0?null:numv(a)/d;}}
  if(n.fn){const fn=n.fn;
   const flat=()=>n.args.flatMap(a=>a.range?range(a.range):[numv(node(a,bind,ev))]);
   const sub=v=>String(v).replace(/\$P/g,String(bind.player??'').padStart(2,'0')).replace(/\$R/g,String(bind.rotation??''));
   const args=()=>n.args.map(a=>a.range?null:node(a,bind,ev));
   switch(fn){
    case 'SUM':return flat().reduce((a,b)=>a+b,0);case 'AVERAGE':{const v=flat();return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;}
    case 'DEV':{const v=flat();if(!v.length)return null;const m=v.reduce((a,b)=>a+b,0)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length);}
    case 'MIN':{const v=flat();return v.length?Math.min(...v):null;}case 'MAX':{const v=flat();return v.length?Math.max(...v):null;}
    case 'SQR':return numv(args()[0])**2;case 'SQRT':{const x=numv(args()[0]);return x<0?null:Math.sqrt(x);}case 'ABS':return Math.abs(numv(args()[0]));
    case 'LN':{const x=numv(args()[0]);return x>0?Math.log(x):null;}
    case 'N':case 'EFF':case 'IND':case 'PCT':{const [pat,fl]=args();const pattern=sub(str(pat)),filters=sub(str(fl));const list=patternContacts(ctx,pattern,filters);ev.push(...list);
     if(fn==='N')return list.length;const s=summarize(list,ctx.profile);
     if(fn==='PCT'){const p=parsePattern(pattern);const base=patternContacts(ctx,pattern.replace(/[#+!\-/=]/,''),filters);return base.length&&p?.evaluation?100*list.length/base.length:null;}
     return fn==='EFF'?s.eff:s.ind;}
    case 'WON':case 'LOST':case 'WONUE':case 'LOSTUE':{const [side,fl]=args();const list=rallyFn(ctx,fn,sub(str(side)),sub(str(fl)));ev.push(...list);return list.length;}
   }
   const m=macro(ctx,fn,args().map(x=>typeof x==='string'?sub(x):x));if(m!==undefined)return m;
   throw Error('Función desconocida: '+fn);
  }
  throw Error('Fórmula no válida.');
 };
 for(const id of Object.keys(grid.cells))get(id);
 return {grid,values,errors,evidence};
}
/** Work Up (p. 130): repeat a cell for each player or rotation, vertically or horizontally, with labels. */
export function workUpList(w,ctx){
 if(w.by==='rotation')return (w.list?.length?w.list:[1,6,5,4,3,2]).map(Number);
 const side=w.team==='a'?'opponent':'ours';
 const seen=[...new Set(ctx.contacts.filter(c=>c.team===side&&c.number!==null).map(c=>c.number))].sort((a,b)=>a-b);
 return w.list?.length?w.list.map(Number).filter(n=>seen.includes(n)||true):seen;
}
// Copies made by Work Up move their relative cell references along, like a spreadsheet fill.
export function shiftRefs(v,dc,dr){
 if(typeof v!=='string'||v[0]!=='='||(!dc&&!dr))return v;
 return v.replace(/"[^"]*"|\b([A-Z])(\d{1,3})\b/g,(m,c,r)=>{if(!c)return m;const nc=c.charCodeAt(0)-65+dc,nr=Number(r)+dr;return nc>=0&&nc<COLS&&nr>=1?String.fromCharCode(65+nc)+nr:m;});
}
export function expand(sheet,ctx){
 const cells=JSON.parse(JSON.stringify(sheet.cells||{}));const out={cells,origin:{}};
 const ids=Object.keys(sheet.workUps||{}).sort((a,b)=>{const x=parseRef(a),y=parseRef(b);return y.r-x.r||y.c-x.c;});
 for(const id of ids){const w=sheet.workUps[id],at=parseRef(id);if(!at||!cells[id])continue;
  const items=workUpList(w,ctx);if(!items.length)continue;const vertical=w.dir!=='h';const extra=items.length-1;
  // Make room: shift the cells after the work up (column/row only, or whole rows/columns).
  if(extra>0){const moved={};for(const [k,v] of Object.entries(cells)){const p=parseRef(k);if(!p)continue;
    const after=vertical?(p.r>at.r&&(w.move==='row'||p.c===at.c||(w.macro&&p.c===at.c-1))):(p.c>at.c&&(w.move==='row'||p.r===at.r||(w.macro&&p.r===at.r-1)));
    const np=after?(vertical?{c:p.c,r:p.r+extra}:{c:p.c+extra,r:p.r}):p;if(np.r<ROWS*4&&np.c<COLS)moved[cellId(np.c,np.r)]=v;}
   for(const k of Object.keys(cells))delete cells[k];Object.assign(cells,moved);}
  const base=sheet.cells[id];
  items.forEach((it,i)=>{const p=vertical?{c:at.c,r:at.r+i}:{c:at.c+i,r:at.r};const k=cellId(p.c,p.r);
   cells[k]={...base,v:shiftRefs(base.v,vertical?0:i,vertical?i:0),bind:w.by==='rotation'?{rotation:it}:{player:it}};out.origin[k]=id;
   if(w.macro){const lp=vertical?{c:at.c-1,r:p.r}:{c:p.c,r:at.r-1};if(lp.c>=0&&lp.r>=0){const side=w.team==='a'?'opponent':'ours';
    cells[cellId(lp.c,lp.r)]={v:w.by==='rotation'?'P'+it:`${it} ${ctx.contacts.find(c=>c.team===side&&c.number===it)?.name||''}`.trim(),f:{b:true}};}}
  });
 }
 return out;
}
export function formatValue(v,f={}){
 if(v===null||v===undefined)return '';if(typeof v!=='number')return String(v);
 const dec=Number.isInteger(f.dec)?f.dec:(Number.isInteger(v)?0:1);
 return (f.pct?v:v).toFixed(dec).replace('.',',')+(f.pct?'%':'');
}
export function sheetToXLS(sheet,result){
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let maxR=0,maxC=0;for(const k of Object.keys(result.grid.cells)){const p=parseRef(k);if(p){maxR=Math.max(maxR,p.r);maxC=Math.max(maxC,p.c);}}
 const rows=[];for(let r=0;r<=maxR;r++){const tds=[];for(let c=0;c<=maxC;c++){const id=cellId(c,r),f=result.grid.cells[id]?.f||{};const v=result.values[id];
  tds.push(`<td style="${f.b?'font-weight:bold;':''}${f.i?'font-style:italic;':''}${f.bg?'background:'+esc(f.bg)+';':''}${f.color?'color:'+esc(f.color)+';':''}${f.align?'text-align:'+esc(f.align)+';':''}">${esc(formatValue(v,f))}</td>`);}rows.push('<tr>'+tds.join('')+'</tr>');}
 return `<html><head><meta charset="utf-8"></head><body><table><caption>${esc(sheet.name)}</caption>${rows.join('')}</table></body></html>`;
}
export function createWorksheetStore(storage,team){
 const key='vc21420.worksheets.'+String(team||'default');
 const read=()=>{try{const v=JSON.parse(storage?.getItem?.(key)||'[]');return Array.isArray(v)?v.filter(x=>x&&x.id&&x.sheet&&typeof x.sheet.cells==='object'):[];}catch{return [];}};
 const write=l=>{try{storage?.setItem?.(key,JSON.stringify(l));return true;}catch{return false;}};
 return {list:read,save(sheet,id){const name=String(sheet?.name||'').trim();if(!name)return {error:'Escribe el nombre de la hoja.'};const l=read();const item={id:id||('w'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)),sheet:JSON.parse(JSON.stringify({...sheet,name:name.slice(0,80)}))};const i=l.findIndex(x=>x.id===item.id);if(i>=0)l[i]=item;else l.push(item);return write(l)?{ok:true,item}:{error:'No se ha podido guardar.'};},remove(id){return write(read().filter(x=>x.id!==id));}};
}
export {GRADES};
