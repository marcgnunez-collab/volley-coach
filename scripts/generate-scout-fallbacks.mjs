/* Canonical synchronous Scouting implementations. Startup and later calls
 * use the same generated code, without window bridges or a second maintained
 * implementation. No dynamic eval in the browser. */
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createRequire} from 'node:module';
import {readScoutingParts,writeScoutingParts} from './assemble-legacy-scouting.mjs';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const CORE='021-core-scouting-v150-monolithic.js';
const state='src/features/match/scout-match-state.ts',records='src/features/match/scout-record-normalization.ts';
const summary='src/features/analytics/scout-match-summary.ts',players='src/features/analytics/scout-player-statistics.ts',tactics='src/features/tactical/scout-tactical-sequences.ts',rates='src/domain/statistical-rates.ts';
const rateDeps=['roundWholePercent','wholePercent'];
// Explicit dependency closure, including all clock and native normalization ports.
// A missing declaration or an unexpected free variable is rejected at generation.
export const routes=Object.freeze([
 ['scoutEmptyLineup','emptyLineup','20759',state,[],''],
 ['scoutNormalizeLineup','normalizeLineup','20759',state,['positions','emptyLineup'],'raw'],
 ['scoutNormalizeRoles','normalizeRoles','20759',state,['positions'],'raw'],
 ['scoutNormalizeLibero','normalizeLibero','20759',state,['arr'],'raw'],
 ['scoutActionCount','actionCount','20759',state,['arr'],'m'],
 ['scoutCurrentRallySnapshot','rallySnapshot','20759',state,[],'m,scoutSet(m),scoutClone'],
 ['scoutNormalizeRally','normalizeRally','20760',records,['arr'],'r,{nowId:()=>Date.now(),now:scoutNow,normalizeLineup:scoutNormalizeLineup,normalizeLibero:scoutNormalizeLibero,normalizeRoles:scoutNormalizeRoles,normalizeAction:scoutNormalizeAction,videoReady:v20553RallyVideoReady,videoBounds:v20553SelectRallyVideoBounds}'],
 ['scoutNormalizeSet','normalizeSet','20760',records,['arr'],'s,i,{now:scoutNow,normalizeRally:scoutNormalizeRally}'],
 ['scoutNormalizeMatch','normalizeMatch','20760',records,['arr','normalizeEvent','normalizeLiveRally'],'m,{nowId:()=>Date.now(),now:scoutNow,localDate:fechaLocalISO,normalizeSet:scoutNormalizeSet,normalizeLineup:scoutNormalizeLineup,normalizeRoles:scoutNormalizeRoles,normalizeLibero:scoutNormalizeLibero,emptySet:scoutEmptySet,normalizeAction:scoutNormalizeAction,clone:scoutClone}'],
 ['v902MutationState','mutationState','20760',records,['arr'],'m,scoutSet(m)'],
 ['v902IsActionOnly','isActionOnly','20760',records,['sameCheckpoint'],'prev,next'],
 ['v902IsCritical','isCritical','20760',records,['sameCheckpoint'],'prev,next'],
 ['scoutClockRecordedMax','clockRecordedMax','20760',records,['arr'],'m'],
 ['scoutAnalysis','summarizeScoutMatch','20753',summary,['emptySkill','emptyRotations','recordRotation'],'scoutAllRallies(m),Object.keys(SCOUT_SKILLS)',[...rateDeps,'isPerfect','isPositiveReception','isDirectError']],
 ['scoutBuildPlayerStats','buildScoutPlayerStats','20754',players,['list','empty','safeKey'],"m,team,scoutActionRows(m,true),{positions:SCOUT_POS,skills:Object.keys(SCOUT_SKILLS),player:scoutPlayer,playerName:scoutPlayerName,key:scoutPlayerKey,label:scoutActionPlayerLabel}"],
 ['scoutSkillMetric','scoutPlayerSkillMetric','20754',players,['empty','safeKey'],'st,skill',[...rateDeps,'attackNetPoints','tenthPercent','attackRate']],
 ['scoutSequenceRows','scoutTacticalSequenceRows','20754',tactics,['list'],'m,team,scoutActionPlayerLabel'],
 ['scoutSequenceSummary','summarizeTacticalSequences','20754',tactics,[],'scoutSequenceRows(m,team)',rateDeps],
 ['scoutDistributionRows','filterTacticalDistribution','20754',tactics,[],'scoutSequenceRows(m,team),evalFilter'],
 ['scoutTacticalRotationProfiles','scoutRotationProfiles','20754',tactics,[],'scoutSequenceRows(m,team),team,SCOUT_POS']
]);
function ast(name,source,kind=ts.ScriptKind.TS){const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);if(tree.parseDiagnostics.length)throw Error('Cannot parse '+name);return tree;}
function declarations(root,file,names){
 const tree=ast(file,readFileSync(path.join(root,file),'utf8'));
 for(const n of tree.statements.filter(ts.isImportDeclaration))if(![summary,players,tactics].includes(file)||path.posix.normalize(path.posix.join(path.posix.dirname(file),n.moduleSpecifier.text+'.ts'))!==rates)throw Error(file+': unsupported compatibility dependency');
 return names.map(name=>{
  const found=tree.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name||ts.isVariableStatement(n)&&n.declarationList.declarations.length===1&&n.declarationList.declarations[0].name.getText(tree)===name);
  if(found.length!==1)throw Error(file+': expected one declaration '+name);
  return found[0].getText(tree).replace(/^export\s+/,'');
 }).join('\n');
}
export function renderFallback(root,route){
 const [native,method,,file,deps,args,shared=[]]=route;
 const source=(shared.length?declarations(root,rates,shared)+'\n':'')+declarations(root,file,[...deps,method]);
 const virtual=path.join(root,'src/domain/__vc2081_generated_check.ts');
 const opts={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,noEmit:true,types:[],lib:['lib.es2022.d.ts']};
 // Type aliases/interfaces are intentionally not copied into JS. Only check
 // emitted JS for unbound runtime identifiers; types are checked in the source.
 const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,removeComments:true}}).outputText.trim();
 const jsVirtual=virtual.replace(/\.ts$/,'.js');
 const jsOpts={...opts,allowJs:true,checkJs:true,strict:false};
 const jsHost=ts.createCompilerHost(jsOpts),getJs=jsHost.getSourceFile.bind(jsHost);
 jsHost.getSourceFile=(name,...rest)=>name===jsVirtual?ast(name,js,ts.ScriptKind.JS):getJs(name,...rest);
 const diagnostics=ts.createProgram([jsVirtual],jsOpts,jsHost).getSemanticDiagnostics().filter(d=>[2304,2552,2584,2693].includes(d.code));
 if(diagnostics.length)throw Error(file+': '+diagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
 return `/* VC2081_GENERATED_${native}_BEGIN */\nreturn (()=>{\n${js}\nreturn ${method}(${args});\n})();\n/* VC2081_GENERATED_${native}_END */`;
}
export function rewriteFallbacks(root=ROOT,source=readFileSync(path.join(root,CORE),'utf8')){
 const tree=ast(CORE,source,ts.ScriptKind.JS),changes=[];
 for(const route of routes){
  const [native]=route;
  const found=[];function visit(n){if(ts.isFunctionDeclaration(n)&&n.name?.text===native)found.push(n);ts.forEachChild(n,visit);}visit(tree);
  if(found.length!==1||!found[0].body)throw Error('Missing/duplicated native function '+native);
  const node=found[0],end=node.body.end-1,start=node.body.getStart(tree)+1;
  const begin=`/* VC2081_GENERATED_${native}_BEGIN */`,finish=`/* VC2081_GENERATED_${native}_END */`;
  const previous=source.slice(start,end);
  if(!previous.startsWith(begin)||!previous.endsWith(finish)||previous.indexOf(begin,begin.length)>=0||previous.indexOf(finish)!==previous.length-finish.length)throw Error('Missing exact generated boundary '+native);
  changes.push({native,start,end,before:source.slice(start,end),after:renderFallback(root,route)});
 }
 let output=source;for(const c of changes.sort((a,b)=>b.start-a.start))output=output.slice(0,c.start)+c.after+output.slice(c.end);
 return {output,changes};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);if(args.length!==1||!['--write','--check'].includes(args[0]))throw Error('Use --write or --check');
 const file=path.join(ROOT,CORE),source=readScoutingParts(ROOT),{output,changes}=rewriteFallbacks(ROOT,source);
 if(args[0]==='--write')writeScoutingParts(ROOT,output);else if(source!==readFileSync(file,'utf8')||source!==output)throw Error('Generated scout fallbacks differ; run node scripts/generate-scout-fallbacks.mjs --write');
 console.log(`${changes.length} canonical synchronous scout fallbacks verified`);
}
