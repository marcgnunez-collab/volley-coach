/* One canonical command algorithm for synchronous classic startup and ESM.
 * The native parser/writer are supplied by the existing owner; never retry a write. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readScoutingParts,writeScoutingParts,CORE} from './assemble-legacy-scouting.mjs';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const routes=Object.freeze([
 {id:'DIRECT',file:'src/features/scouting/engine/scout-direct-action-lane.ts',name:'dispatchNativeDirectAction',call:`return dispatchNativeDirectAction({action,expectedMatch:m,expectedSet:s,port:{
    current:()=>{
      const open=current();
      if(!open){v20576DirectStats.rejected++;alert('El partido o set ha cambiado. Vuelve a registrar la acción.');}
      return {match:m,set:s,open};
    },
    push(candidate){v20576DirectStats.native++;v20576DirectStats.nativePushes++;return scoutPushAction(candidate);}
  }});`},
 {id:'REGISTER',file:'src/features/scouting/engine/scout-registration-lane.ts',name:'registerNativeScoutingAction',call:`return registerNativeScoutingAction({raw,match:m,before,port:{
    parse:()=>v857PrepareNativeOnce(raw,m),isCurrent:stillCurrent,
    push:action=>scoutPushAction(action),countAfter:()=>v857LiveCount(m),
    lastAction:()=>scoutArr(m.liveRally?.actions).slice(-1)[0]
  }});`}
]);
export function renderCommand(root,route){
 const text=readFileSync(path.join(root,route.file),'utf8');
 const tree=ts.createSourceFile(route.file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 const declarations=tree.statements.filter(ts.isFunctionDeclaration);
 if(tree.parseDiagnostics.length||declarations.length!==1||declarations[0].name?.text!==route.name||!declarations[0].body||tree.statements.some(n=>!ts.isFunctionDeclaration(n)&&!ts.isInterfaceDeclaration(n)&&!ts.isTypeAliasDeclaration(n)))throw Error('Unexpected command declarations: '+route.file);
 const js=ts.transpileModule(declarations[0].getText(tree).replace(/^export\s+/,''),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,removeComments:true}}).outputText.trim();
 const virtual=path.join(root,'src/domain/__command_check.js'),opts={target:ts.ScriptTarget.ES2022,allowJs:true,checkJs:true,noEmit:true,types:[],lib:['lib.es2022.d.ts']};
 const host=ts.createCompilerHost(opts),get=host.getSourceFile.bind(host);
 host.getSourceFile=(name,...rest)=>name===virtual?ts.createSourceFile(name,js,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS):get(name,...rest);
 const errors=ts.createProgram([virtual],opts,host).getSemanticDiagnostics().filter(d=>[2304,2552,2584,2693].includes(d.code));
 if(errors.length)throw Error('Unbound command dependency: '+errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
 return `/* VC2092_COMMAND_${route.id}_BEGIN */\n${js}\n  ${route.call}\n/* VC2092_COMMAND_${route.id}_END */`;
}
export function rewriteCommands(root,source){
 for(const route of routes){
  const begin=`/* VC2092_COMMAND_${route.id}_BEGIN */`,end=`/* VC2092_COMMAND_${route.id}_END */`;
  const a=source.indexOf(begin),b=source.indexOf(end,a);
  if(a<0||b<a||source.indexOf(begin,a+1)>=0||source.indexOf(end,b+1)>=0)throw Error('Missing or duplicated command boundary: '+route.id);
  source=source.slice(0,a)+renderCommand(root,route)+source.slice(b+end.length);
 }
 return source;
}
export function generateCommands(root=ROOT,write=false){
 const source=readScoutingParts(root),output=rewriteCommands(root,source);
 if(write)writeScoutingParts(root,output);else if(source!==output||readFileSync(path.join(root,CORE),'utf8')!==output)throw Error('Generated commands differ');
 return routes.length;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');
 console.log(`${generateCommands(ROOT,arg==='--write')} canonical command routes verified`);
}
