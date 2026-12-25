// DV4 §2.4 (pp. 19–25) «General options»: reports, live score page, analysis
// preferences and player video. Stored per device.
export const GENERAL_OPTIONS_KEY='vc21320.general-options';
const bool=(v,d)=>typeof v==='boolean'?v:d;
const pick=(v,list,d)=>list.includes(v)?v:d;
export const LIST_ORDERS=['number','role','name'];
export const SYMBOL_SCHEMES=['different','groups'];
export const FAST_FORWARD=[2,3,4];
export function generalDefaults(){
 return {
  report:{pointsPerRotation:true,attackPercent:true,perfectReception:true,evaluation:'number',logo:'',competitionLogo:false},
  internet:{template:'',fileName:'livescore.html',matchLink:true},
  analysis:{symbols:'different',listOrder:'number',attackFromZone:false,backDirection:true,combinationsByCount:false,currentRotation:false,printComposition:true,clickToRally:true},
  video:{fastForward:2}
 };
}
export function validateGeneral(raw){
 const d=generalDefaults(),r=raw&&typeof raw==='object'?raw:{};
 const rep=r.report||{},net=r.internet||{},an=r.analysis||{},vid=r.video||{};
 const logo=typeof rep.logo==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(rep.logo)&&rep.logo.length<=400000?rep.logo:'';
 const file=typeof net.fileName==='string'&&/^[\w.-]{1,60}\.html?$/i.test(net.fileName)?net.fileName:d.internet.fileName;
 return {
  report:{pointsPerRotation:bool(rep.pointsPerRotation,true),attackPercent:bool(rep.attackPercent,true),perfectReception:bool(rep.perfectReception,true),evaluation:pick(rep.evaluation,['number','symbol'],'number'),logo,competitionLogo:bool(rep.competitionLogo,false)},
  internet:{template:typeof net.template==='string'&&net.template.length<=200000?net.template:'',fileName:file,matchLink:bool(net.matchLink,true)},
  analysis:{symbols:pick(an.symbols,SYMBOL_SCHEMES,'different'),listOrder:pick(an.listOrder,LIST_ORDERS,'number'),attackFromZone:bool(an.attackFromZone,false),backDirection:bool(an.backDirection,true),combinationsByCount:bool(an.combinationsByCount,false),currentRotation:bool(an.currentRotation,false),printComposition:bool(an.printComposition,true),clickToRally:bool(an.clickToRally,true)},
  video:{fastForward:pick(Number(vid.fastForward),FAST_FORWARD,2)}
 };
}
export function createGeneralStore(storage){
 return {
  read(){try{return validateGeneral(JSON.parse(storage()?.getItem(GENERAL_OPTIONS_KEY)||'null'));}catch{return validateGeneral(null);}},
  save(v){try{storage().setItem(GENERAL_OPTIONS_KEY,JSON.stringify(validateGeneral(v)));return true;}catch{return false;}}
 };
}
/** Order players for analysis tables (p. 23, «List order»). */
export function orderPlayers(players,order){
 const ROLE=['Colocador','Opuesto','Receptor','Central','Líbero','Universal'];
 const role=p=>{const i=ROLE.findIndex(r=>String(p?.role||p?.posicion||'').toLowerCase().startsWith(r.toLowerCase().slice(0,5)));return i<0?99:i;};
 const num=p=>Number(p?.number??p?.dorsal);const name=p=>String(p?.name||p?.nombre||'');
 const list=[...(Array.isArray(players)?players:[])];
 const byNum=(a,b)=>(Number.isFinite(num(a))?num(a):999)-(Number.isFinite(num(b))?num(b):999);
 if(order==='role')return list.sort((a,b)=>role(a)-role(b)||byNum(a,b));
 if(order==='name')return list.sort((a,b)=>name(a).localeCompare(name(b),'es')||byNum(a,b));
 return list.sort(byNum);
}

// ---- Live score page (p. 21–22): keywords replaced with the match data. ----
export const LIVE_KEYWORDS=['PCOMP','PSITE','PTIME','PCODA','PCODB','PSQH','PSQV','PFINA','PFINB','DURTOT','PSET1A','PSET1B','PTOTA','PTOTB','DURSET1','PLLINK'];
export function defaultLiveTemplate(){
 const sets=[1,2,3,4,5];
 return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta http-equiv="refresh" content="30"><title>PSQH - PSQV</title>
<style>body{font:14px Arial,sans-serif;margin:16px}table{border-collapse:collapse}th{background:#2f6fd6;color:#fff;padding:3px 10px}td{padding:3px 10px;text-align:center}td.t{text-align:left}small{color:#555}</style></head>
<body><h2>PCOMP</h2><p>PSITE - PTIME</p>
<table><tr><th></th><th></th>${sets.map(n=>`<th>Set ${n}</th>`).join('')}<th>Tot</th></tr>
<tr><td class="t">(PCODA) PSQH</td><td><b>PFINA</b></td>${sets.map(n=>`<td>PSET${n}A</td>`).join('')}<td>PTOTA</td></tr>
<tr><td class="t">(PCODB) PSQV</td><td><b>PFINB</b></td>${sets.map(n=>`<td>PSET${n}B</td>`).join('')}<td>PTOTB</td></tr>
<tr><td></td><td></td>${sets.map(n=>`<td><small>DURSET${n}</small></td>`).join('')}<td><small>DURTOT</small></td></tr></table>
<p>PLLINK</p></body></html>`;
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const mins=ms=>Number.isFinite(ms)&&ms>0?Math.round(ms/60000)+"'":'';
/** Set duration from its first rally start to its last rally end (ISO times). */
export function setDurationMs(s){
 const r=Array.isArray(s?.rallies)?s.rallies:[],t=x=>Date.parse(String(x||''));
 const a=t(r[0]?.startedAt),b=t(r[r.length-1]?.endedAt);return Number.isFinite(a)&&Number.isFinite(b)&&b>a?b-a:0;
}
/** Values for the keywords from a native match. The «home» team is the active team. */
export function liveScoreValues(m,{teamName='Equipo',teamCode='',opponentCode='',now=new Date()}={}){
 const sets=(Array.isArray(m?.sets)?m.sets:[]).filter(s=>Number.isInteger(Number(s?.number)));
 const v={PCOMP:m?.competition||m?.scoutSheet?.competition||'',PSITE:[m?.venue||m?.scoutSheet?.venue||'',m?.date||''].filter(Boolean).join(' '),PTIME:now.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}),PCODA:teamCode,PCODB:opponentCode,PSQH:teamName,PSQV:m?.opponent||'Rival',PLLINK:'Elaborado con Volley Coach'};
 let fa=0,fb=0,ta=0,tb=0,dur=0;
 for(let n=1;n<=5;n++){
  const s=sets.find(x=>Number(x.number)===n),a=Number(s?.scoreUs),b=Number(s?.scoreOpponent),has=s&&Number.isFinite(a)&&Number.isFinite(b)&&(a+b>0||s.finished);
  v['PSET'+n+'A']=has?String(a):'-';v['PSET'+n+'B']=has?String(b):'-';
  const d=setDurationMs(s);
  v['DURSET'+n]=has?mins(d):'';dur+=has?d:0;
  if(has){ta+=a;tb+=b;if(s.finished){if(a>b)fa++;else if(b>a)fb++;}}
 }
 Object.assign(v,{PFINA:String(fa),PFINB:String(fb),PTOTA:String(ta),PTOTB:String(tb),DURTOT:mins(dur)});
 return v;
}
/** Replace keywords; longest first so PSET1A wins over PSET1. Values are HTML-escaped. */
export function fillLiveTemplate(template,values){
 const keys=Object.keys(values).sort((a,b)=>b.length-a.length);
 const re=new RegExp(keys.map(k=>k.replace(/[^A-Z0-9]/g,'')).join('|'),'g');
 return String(template||defaultLiveTemplate()).replace(re,k=>esc(values[k]));
}
