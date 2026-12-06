/* One build-only adapter for the independent native mutation modules.
 * No transpilation, regex rewriting of algorithms, or versioned emitted JS.
 * Only declared, dependency-injected ESM functions are embedded in the
 * existing synchronous classic closure, at their original call positions. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const ROUTES='scripts/scout-writer-routes.json';
const IDS=['action','snapshot','reset','nextSet','undo','rotateOurs','rotateOpponent','point','deleteAction','substitutionBase','substitutionPro','editRally','lineup','lineupSync','clockEnsure','clockResume','clockPause','clockElapsed','activateMatch','createProMatch','finalizePreset','saveProLineup','openSaved','deleteSaved','createMatch','renderCourt','renderActions','renderRallies','renderSets','renderEnded','renderSaved','detachActive','resolveLineup','exitArchive','saveExit','finalizeExit','manualAction'];
const DIRECT=new Set(['window','Date','Math','V6107_VERSION','SCOUT_POS','scoutSession','v680EditContext','v20577EditorStats','document','console','scoutClockRuntime','EQUIPOS','equipoActivo','SCOUT_SKILLS','equiposData','V6102_VERSION','v880OriginCoord','v880DestCoord','V880_CONTACT_SKILLS']);
const IDENT=/^[$A-Z_a-z][$\w]*$/;
export const writerMarker=id=>`/* VC2141_WRITER:${id} */`;
export const writerBegin=id=>`/* VC2141_WRITER_${id}_BEGIN */`;
export const writerEnd=id=>`/* VC2141_WRITER_${id}_END */`;
export function readWriterRoutes(root){
 const routes=JSON.parse(readFileSync(path.join(root,ROUTES),'utf8'));
 if(!Array.isArray(routes)||routes.length!==IDS.length||routes.some((r,i)=>r.id!==IDS[i]))throw Error('Invalid scout writer route inventory');
 const modules=new Map();
 return routes.map(r=>{
  if(!/^src\/features\/scouting\/engine\/native-(action|rally|rotation|lineup|editor|clock|match|view|selection|finalization)-writer\.mjs$/.test(r.source)||!IDENT.test(r.method)||r.argument&&!IDENT.test(r.argument)||!Array.isArray(r.ports)||r.ports.some(p=>!IDENT.test(p.replace(/\?$/,'')))||new Set(r.ports.map(p=>p.replace(/\?$/,''))).size!==r.ports.length||typeof r.multiline!=='boolean'||(r.async!==undefined&&r.async!==true))throw Error('Invalid scout writer route: '+r.id);
  if(!modules.has(r.source)){
   const tree=ts.createSourceFile(r.source,readFileSync(path.join(root,r.source),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
   if(tree.parseDiagnostics.length||tree.statements.some(n=>!ts.isFunctionDeclaration(n)||!n.body||!n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)))throw Error('Writer source must contain only exported functions: '+r.source);
   modules.set(r.source,tree);
  }
  const tree=modules.get(r.source),matches=tree.statements.filter(n=>n.name?.text===r.method);
  if(matches.length!==1)throw Error('Missing/duplicated scout writer: '+r.method);
  const node=matches[0],ports=r.ports.map(p=>p.replace(/\?$/,'')),signature=`export ${r.async?'async ':''}function ${r.method}(${r.argument?r.argument+',':''}{${ports.join(',')}})`;
  if(!node.getText(tree).startsWith(signature+'{'))throw Error('Writer signature differs: '+r.id);
  const body=node.body.getText(tree).slice(1,-1);
  if(r.multiline!==body.includes('\n')||(r.multiline&&!/\n[ \t]*$/.test(body)))throw Error('Writer layout differs: '+r.id);
  const args=r.ports.map(p=>{const name=p.replace(/\?$/,'');return DIRECT.has(name)?name:p.endsWith('?')?`${name}:typeof ${name}==='function'?(...args)=>${name}(...args):undefined`:`${name}:(...args)=>${name}(...args)`;}).join(',');
  // Lazy call ports preserve the host lookup time, including callbacks used
  // after saving (e.g. opening the lineup). There is no second write or retry.
  const embedded=`${writerBegin(r.id)}return (${node.getText(tree).slice(7)})(${r.argument?r.argument+',':''}{${args}});${writerEnd(r.id)}${r.multiline?body.match(/\n[ \t]*$/)[0]:''}`;
  return {...r,body,embedded};
 });
}
export function renderScoutWriterParts(root,parts){
 const routes=readWriterRoutes(root),result=parts.map(p=>({...p}));
 for(const r of routes){
  const marker=writerMarker(r.id),matches=result.filter(p=>p.text.includes(marker));
  if(matches.length!==1||matches[0].file!==r.part||matches[0].text.split(marker).length!==2)throw Error('Missing, duplicate or misplaced scout writer: '+r.id);
  matches[0].text=matches[0].text.replace(marker,()=>r.embedded);
 }
 if(result.some(p=>p.text.includes('/* VC2141_WRITER:')))throw Error('Unregistered scout writer marker');
 return result;
}

// Checked once by the prebuild gate, not on every development HTTP request.
// A writer must not quietly acquire a free DOM/host/global dependency.
export function auditScoutWriterDependencies(root){
 const files=[...new Set(readWriterRoutes(root).map(r=>path.join(root,r.source)))];
 const program=ts.createProgram(files,{allowJs:true,checkJs:true,noEmit:true,types:[],lib:['lib.es2022.d.ts'],target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext});
 const errors=program.getSemanticDiagnostics().filter(d=>[2304,2552,2584,2693,18004].includes(d.code));
 if(errors.length)throw Error('Unbound scout writer dependency: '+errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
 return {modules:files.length,routes:readWriterRoutes(root).length};
}
