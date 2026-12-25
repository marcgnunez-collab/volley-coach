// V21.46.0 · DV4 §2.4.1 (p. 20) «Reports»: the General options decide what the Match Report prints.
// Points per rotation, attack percentage, perfect reception, number or symbol evaluation and the logo.
// The report layout itself stays the same; the options are applied to the HTML it returns.
import {GENERAL_OPTIONS_KEY,validateGeneral} from '../scouting/engine/general-options.mjs';

// The layout's own class names stay out of the initial bundle (the layout is lazy), so this selector is built.
const TEAM=/(^|\s)v757\Wteam(\s|$)/;
const teamTables=root=>[...root.querySelectorAll('table')].filter(t=>{for(let n=t.parentElement;n&&n!==root;n=n.parentElement)if(TEAM.test(n.className||''))return true;return false;});
export function readReportOptions(storage){
 try{return validateGeneral(JSON.parse(storage?.getItem?.(GENERAL_OPTIONS_KEY)||'null')).report;}catch{return validateGeneral(null).report;}
}
/** DV grade symbols for the player evaluation («Print symbol evaluation»). */
export function gradeSymbol(value){
 const n=Number(String(value).replace(',','.'));if(!Number.isFinite(n))return value;
 return n>=8?'#':n>=7?'+':n>=6?'!':n>=5.5?'-':'=';
}
// Leaf columns of a table header: [{group,label}] in body order (name column included).
function leafColumns(table){
 const rows=[...table.querySelectorAll('thead tr')];if(!rows.length)return null;
 if(rows.length===1)return [...rows[0].cells].flatMap(th=>Array.from({length:th.colSpan||1},()=>({group:'',label:th.textContent.trim()})));
 const second=[...rows[1].cells];let k=0;const out=[];
 for(const th of rows[0].cells){
  if((th.rowSpan||1)>1){out.push({group:'',label:th.textContent.trim(),head:th});continue;}
  for(let i=0;i<(th.colSpan||1);i++){const leaf=second[k++];out.push({group:th.textContent.trim(),label:leaf?.textContent.trim()||'',head:leaf,parent:th});}
 }
 return out;
}
function dropColumns(table,test){
 const cols=leafColumns(table);if(!cols)return 0;
 const drop=new Set(cols.map((c,i)=>test(c,i,cols)?i:-1).filter(i=>i>=0));if(!drop.size)return 0;
 const rows=[...table.querySelectorAll('thead tr')];
 if(rows.length===1){let i=0;for(const th of [...rows[0].cells]){if(drop.has(i))th.remove();i+=th.colSpan||1;}}
 else for(const i of drop){const c=cols[i];if(c.parent){const n=(c.parent.colSpan||1)-1;if(n<1)c.parent.remove();else c.parent.colSpan=n;}c.head?.remove();}
 for(const tr of table.querySelectorAll('tbody tr,tfoot tr')){let i=0;for(const td of [...tr.cells]){const span=td.colSpan||1;if(span===1&&drop.has(i))td.remove();i+=span;}}
 return drop.size;
}
/** Applies the report options to Match Report HTML. Returns the HTML unchanged when nothing applies. */
export function applyReportOptions(html,opts,doc){
 if(typeof html!=='string'||!doc?.createElement)return html;
 const o=opts||{};const t=doc.createElement('template');t.innerHTML=html;const root=t.content.querySelector('.v757-report.official');if(!root)return html;
 if(o.pointsPerRotation===false)root.querySelectorAll('.phase .side .rot').forEach(n=>n.remove());
 for(const table of teamTables(root)){
  const sets=table.classList.contains('sets');
  dropColumns(table,(c,i,cols)=>{
   if(o.attackPercent===false&&c.label==='Pts%'&&(c.group==='Ataque'||sets&&cols.slice(0,i).some(x=>x.label==='Atq T')))return true;
   if(o.perfectReception===false&&c.label==='Exc%'&&(c.group==='Recepción'||sets))return true;
   return false;
  });
  if(o.evaluation==='symbol'&&!sets){const cols=leafColumns(table);const at=cols?cols.findIndex(c=>c.label==='Nota'):-1;
   if(at>=0)for(const tr of table.querySelectorAll('tbody tr')){let i=0;for(const td of tr.cells){if(i===at&&(td.colSpan||1)===1){const v=td.textContent.trim();if(/^\d+([.,]\d+)?$/.test(v))td.textContent=gradeSymbol(v);}i+=td.colSpan||1;}}}
 }
 if(o.logo&&/^data:image\/(png|jpeg|webp);base64,/.test(o.logo)){const title=root.querySelector('.v757-title');if(title){const img=doc.createElement('img');img.src=o.logo;img.alt='Logo';img.setAttribute('data-vc21460-logo','1');img.style.cssText='float:right;max-height:64px;max-width:160px;margin-left:10px';title.prepend(img);}}
 root.dataset.reportOptions=[o.pointsPerRotation===false?'noRotation':'',o.attackPercent===false?'noAttackPct':'',o.perfectReception===false?'noPerfect':'',o.evaluation==='symbol'?'symbol':''].filter(Boolean).join(' ')||'default';
 return t.innerHTML;
}
/** V21.49.0 · The own team of an imported DVW is not the active team's roster: its name and its players
 * travel inside the match, so the report reads them from there instead of showing internal numbers. */
export function importedReportContext(m,ctx){
 const dv=m?.dvImport,roster=Array.isArray(dv?.nativeRoster)?dv.nativeRoster:[];if(!ctx||!roster.length)return ctx;
 const names=new Map(roster.map(p=>['ours:'+p.id,p]));
 const named=players=>Array.isArray(players)?players.map(st=>{const p=names.get(st?.key);return p?{...st,number:p.number,label:`#${p.number} · ${p.name}`}:st;}).sort((a,b)=>(Number(/#(\d+)/.exec(a.label)?.[1])||9999)-(Number(/#(\d+)/.exec(b.label)?.[1])||9999)):players;
 const out={...ctx},full=ctx.scoutV61010FullStats,team=ctx.EQUIPOS?.[ctx.equipoActivo];
 if(typeof ctx.reportPlayers==='function')out.reportPlayers=(...a)=>named(ctx.reportPlayers(...a));
 if(typeof full==='function')out.scoutV61010FullStats=(...a)=>{const r=full(...a);return r&&{...r,players:named(r.players)};};
 if(team&&dv.ownTeam)out.EQUIPOS={...ctx.EQUIPOS,[ctx.equipoActivo]:{...team,nombre:String(dv.ownTeam)}};
 return out;
}
/** Wraps the report layout so every Match Report (preview, PDF, image, print) uses the options. The layout
 * is loaded lazily, so the wrap also happens when it is set later. */
function wrap(win,cur){
 if(!cur||cur.vc21460||typeof cur.officialHTML!=='function')return cur;
 const base=cur.officialHTML;
 return Object.freeze({...cur,vc21460:true,officialHTML:(m,given)=>{const ctx=importedReportContext(m,given),html=base(m,ctx);if(['p2','play'].includes(ctx?.reportOptions?.kind))return html;try{return applyReportOptions(html,readReportOptions(win.localStorage),win.document);}catch{return html;}}});
}
export function installReportOptions(win){
 if(!win||win.__vc21460ReportOptions)return false;
 let stored=wrap(win,win.VC_SCOUT_REPORT_LAYOUT_2078);
 try{Object.defineProperty(win,'VC_SCOUT_REPORT_LAYOUT_2078',{configurable:true,enumerable:true,get:()=>stored,set:v=>{stored=wrap(win,v);}});}
 catch{win.VC_SCOUT_REPORT_LAYOUT_2078=stored;return false;}
 win.__vc21460ReportOptions=true;return true;
}
