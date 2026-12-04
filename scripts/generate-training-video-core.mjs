// Canonical synchronous compatibility output. No browser globals or eval.
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readTrainingParts,writeTrainingParts} from './assemble-legacy-training.mjs';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const training='002-core-training-v150-monolithic.js',video='026-v720-clip-studio-module.js';
const t='src/features/training/session-core.ts',v='src/features/video/clip-read-core.ts';
const route=(file,name,method,args,deps=[])=>({file,name,method,args,deps,source:file===training?t:v});
export const routes=[
 route(training,'fundamentosConMinutos','minutesByFundamental','lista,normalizarFundamentos'),
 route(training,'normalizarSeccionEntreno','normalizeSection','slug,e,MAPA_SECCIONES_LEGACY,SECCIONES_ENTRENO,normalizarFundamentos',['naturalSection']),
 route(training,'seccionNaturalEjercicio','naturalSection','e,normalizarFundamentos'),
 route(training,'combinarNotasEntreno','combineNotes','...partes'),
 route(training,'normalizarNotasEntreno','normalizeNotes','notas,calentamiento',['combineNotes']),
 route(training,'normalizarTextoPlan','normalizePlanText','v'),
 route(training,'buscarPlanCompatibleSesion','findCompatiblePlan','planificacion,fecha,preferidoId,sesionActual,meta.objetivo',['normalizePlanText']),
 route(training,'fundamentosSesion','uniqueSessionFundamentals','h.ejercicios,normalizarFundamentos'),
 route(video,'fmt','formatClipTime','s'),route(video,'rallyStartMs','rallyStartMs','r'),
 route(video,'rallyEndMs','rallyEndMs','r',['rallyStartMs']),route(video,'mapped','mapClipTime','x?.syncOffset,ms'),
 route(video,'normalizeRange','normalizeClipRange','start,end,()=>video()?.duration')
];
function ast(file,source,kind){const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,kind);if(tree.parseDiagnostics.length)throw Error('Parse error: '+file);return tree;}
export function renderRoute(root,r,id){
 const tree=ast(r.source,readFileSync(path.join(root,r.source),'utf8'),ts.ScriptKind.TS);
 if(tree.statements.some(ts.isImportDeclaration))throw Error('Unexpected dependency: '+r.source);
 const source=[...r.deps,r.method].map(name=>{const nodes=tree.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);if(nodes.length!==1)throw Error('Missing function '+name);return nodes[0].getText(tree).replace(/^export /,'');}).join('\n');
 const body=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,removeComments:true}}).outputText.trim();
 return `/* VC2083_GENERATED_${id}_BEGIN */\nreturn (()=>{\n${body}\nreturn ${r.method}(${r.args});\n})();\n/* VC2083_GENERATED_${id}_END */`;
}
export function rewrite(root,file,source,initial=false){
 const tree=ast(file,source,ts.ScriptKind.JS),changes=[];
 for(const r of routes.filter(r=>r.file===file)){
  const nodes=[];function visit(n){if(ts.isFunctionDeclaration(n)&&routes.some(x=>x.file===file&&x.name===n.name?.text)){if(n.name.text===r.name)nodes.push(n);return;}ts.forEachChild(n,visit);}visit(tree);
  const expected=file===video&&r.name!=='normalizeRange'?2:1;
  if(nodes.length!==expected)throw Error('Unexpected route count '+r.name);
  nodes.forEach((n,i)=>{
   const id=r.name+'_'+i,end=n.body.end-1,begin=`/* VC2083_GENERATED_${id}_BEGIN */`,finish=`/* VC2083_GENERATED_${id}_END */`;
   const from=n.body.getStart(tree)+1;
   const marker=initial?`/* VC20761_ADAPTER:${file===training?'VC_TRAINING_SESSION_20761':'VC_CLIP_READ_20761'}:${r.method} */`:begin;
   const start=source.indexOf(marker,from);
   if(start<from||start>=end||(!initial&&!source.slice(start,end).endsWith(finish)))throw Error('Missing generated boundary '+id);
   const before=source.slice(start,end),historic=initial?before.replace(/^.*?\/\* VC20761_ADAPTER_END \*\//s,''):null;
   if(initial&&historic===before)throw Error('Missing adapter end '+id);
   changes.push({id,start,end,before,after:renderRoute(root,r,id),historic});
  });
 }
 let output=source;for(const c of changes.sort((a,b)=>b.start-a.start))output=output.slice(0,c.start)+c.after+output.slice(c.end);
 ast(file,output,ts.ScriptKind.JS);return {output,changes};
}
export function generateTrainingVideo(root=ROOT,write=false){let count=0;for(const file of [training,video]){const source=file===training?readTrainingParts(root):readFileSync(path.join(root,file),'utf8'),{output,changes}=rewrite(root,file,source);if(write){if(file===training)writeTrainingParts(root,output);else writeFileSync(path.join(root,file),output);}else if(output!==source||readFileSync(path.join(root,file),'utf8')!==source)throw Error('Generated training/video differs: '+file);count+=changes.length;}return count;}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');console.log(`${generateTrainingVideo(ROOT,arg==='--write')} canonical training/video routes verified`);
}
