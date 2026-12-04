/* One synchronous implementation for live point/undo and native score rules.
 * Domain code is generated from TS; the original scoring writer is injected.
 * No eval, extra network request, alternate writer or retry after dispatch. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readScoutingParts,writeScoutingParts,CORE} from './assemble-legacy-scouting.mjs';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const domain='src/features/match/';
function declarations(root,file,names){
 const full=path.join(root,domain+file+'.ts');
 const ast=ts.createSourceFile(full,readFileSync(full,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 if(ast.parseDiagnostics.length)throw Error('Invalid source: '+file);
 return names.map(name=>{
  const matches=ast.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name&&n.body);
  if(matches.length!==1)throw Error('Missing/duplicated declaration: '+name);
  return matches[0].getText(ast).replace(/^export\s+/,'');
 }).join('\n');
}
function emit(root,source){
 const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,removeComments:true}}).outputText.trim();
 const virtual=path.join(root,'src/domain/__vc2093_check.js');
 const opts={target:ts.ScriptTarget.ES2022,allowJs:true,checkJs:true,noEmit:true,types:[],lib:['lib.es2022.d.ts']};
 const host=ts.createCompilerHost(opts),get=host.getSourceFile.bind(host);
 host.getSourceFile=(name,...rest)=>name===virtual?ts.createSourceFile(name,js,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS):get(name,...rest);
 const errors=ts.createProgram([virtual],opts,host).getSemanticDiagnostics().filter(d=>[2304,2552,2584,2693].includes(d.code));
 if(errors.length)throw Error('Unexpected free dependency: '+errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
 return js;
}
export const scoreRoutes=Object.freeze([
 ['scoutSetTarget',['nativeSetTarget'],'return nativeSetTarget(setNo);'],
 ['scoutSetHasWinner',['nativeSetTarget','nativeSetHasWinner'],'return nativeSetHasWinner(s);'],
 ['scoutSetsScore',['nativeCountWonSets'],'return nativeCountWonSets(m);'],
 ['scoutRotateTeamLineup',['nativeRotateValues'],"const l=scoutNormalizeLineup(lineup),key=team==='opponent'?'opponent':'ours',vals=SCOUT_POS.map(p=>l[key][p]),rotated=nativeRotateValues(vals,dir);SCOUT_POS.forEach((p,i)=>l[key][p]=rotated[i]);return l;"],
 ['vcRotateBase',['nativeRotateValues'],"vcEnsureProMatch(m);const vals=SCOUT_POS.map(p=>m.baseLineup.ours[p]),rot=nativeRotateValues(vals,dir);SCOUT_POS.forEach((p,i)=>m.baseLineup.ours[p]=rot[i]);SCOUT_POS.forEach(p=>m.lineupRoles.ours[p]=m.baseLineup.ours[p]?vcPlayerRole(m.baseLineup.ours[p]):'');"]
]);
function scoreBody(root,[name,names,call]){
 const js=emit(root,declarations(root,'scout-native-score-rules',names));
 // Keep the five historical functions on one line for consumers of the legacy shell.
 return `/* VC2093_SCORE_${name}_BEGIN */return (()=>{${js.replace(/\n\s*/g,' ')} ${call}})();/* VC2093_SCORE_${name}_END */`;
}
function controllerBody(root){
 const js=emit(root,declarations(root,'scout-rally-command-lane',['validFrame','sameMatch','verified','executeNativeRallyCommand'])+'\n'+declarations(root,'scout-rally-controller',['createLiveRallyController']));
 return `/* VC2093_RALLY_BEGIN */
function v2093CreateRallyController(port){
${js}
return createLiveRallyController(port);
}
const v857AwardBase=window.scoutAwardPoint;
const v857UndoBase=window.scoutUndoRally;
const v2093RallyController=v2093CreateRallyController({
 selectedMatch:()=>v857SelectedMatch()||scoutActive(),activeMatch:()=>scoutActive(),
 selectedSet:m=>v857Set(m),activeSet:m=>scoutSet(m),score:s=>v857Score(s),rallies:s=>v857RallyCount(s),
 nativePoint:w=>v857AwardBase(w),nativeUndo:()=>v857UndoBase(),
 status:(message,level)=>v857Status(message,level),refresh:()=>v857Refresh(),
 scheduleUnlock:callback=>setTimeout(callback,120),logError:(...args)=>console.error(...args)
});
window.VC_RALLY_CONTROLLER_DIAGNOSTICS_20580=()=>v2093RallyController.diagnostics();
window.scoutAwardPoint=function(winner){return v2093RallyController.awardPoint(winner)};
window.scoutUndoRally=function(){return v2093RallyController.undoRally()};
/* VC2093_RALLY_END */`;
}
function replace(source,begin,end,output){
 const a=source.indexOf(begin),b=source.indexOf(end,a);
 if(a<0||b<a||source.indexOf(begin,a+1)>=0||source.indexOf(end,b+1)>=0)throw Error('Missing/duplicated boundary '+begin);
 return source.slice(0,a)+output+source.slice(b+end.length);
}
export function rewriteRallyCore(root,source){
 for(const route of scoreRoutes){const name=route[0];source=replace(source,`/* VC2093_SCORE_${name}_BEGIN */`,`/* VC2093_SCORE_${name}_END */`,scoreBody(root,route));}
 return replace(source,'/* VC2093_RALLY_BEGIN */','/* VC2093_RALLY_END */',controllerBody(root));
}
export function generateRallyCore(root=ROOT,write=false){
 const source=readScoutingParts(root),output=rewriteRallyCore(root,source);
 if(write)writeScoutingParts(root,output);else if(source!==output||readFileSync(path.join(root,CORE),'utf8')!==output)throw Error('Generated rally core differs');
 return scoreRoutes.length+1;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');
 console.log(`${generateRallyCore(ROOT,arg==='--write')} canonical rally/score blocks verified`);
}
