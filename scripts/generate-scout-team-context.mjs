/* Generate the synchronous classic compatibility surface from one typed domain
 * module. No dynamic execution or additional browser requests. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readScoutingParts,writeScoutingParts,CORE} from './assemble-legacy-scouting.mjs';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const BEGIN='/* VC2091_TEAM_CONTEXT_BEGIN */', END='/* VC2091_TEAM_CONTEXT_END */';
export const names=['scoutContextMatches','scoutContextActiveId','scoutContextFind','scoutContextSet','scoutContextOpenId'];
export function renderTeamContext(root=ROOT){
 const file='src/features/match/scout-team-context.ts',source=readFileSync(path.join(root,file),'utf8');
 const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 if(ast.parseDiagnostics.length||ast.statements.length!==names.length||ast.statements.some((n,i)=>!ts.isFunctionDeclaration(n)||n.name?.text!==names[i]||!n.body))throw Error('Unexpected team context declaration');
 const plain=ast.statements.map(n=>n.getText(ast).replace(/^export\s+/, '')).join('\n');
 const js=ts.transpileModule(plain,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,removeComments:true}}).outputText.trim();
 const virtual=path.join(root,'src/domain/__vc2091_check.js');
 const opts={target:ts.ScriptTarget.ES2022,allowJs:true,checkJs:true,noEmit:true,types:[],lib:['lib.es2022.d.ts']};
 const host=ts.createCompilerHost(opts),get=host.getSourceFile.bind(host);
 host.getSourceFile=(name,...rest)=>name===virtual?ts.createSourceFile(name,js,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS):get(name,...rest);
 const errors=ts.createProgram([virtual],opts,host).getSemanticDiagnostics().filter(d=>[2304,2552,2584,2693].includes(d.code));
 if(errors.length)throw Error('Unexpected external team context dependency: '+errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
 return `${BEGIN}\n${js}\n${END}`;
}
export function rewriteTeamContext(root,source){
 const a=source.indexOf(BEGIN),b=source.indexOf(END,a);
 if(a<0||b<a||source.indexOf(BEGIN,a+1)>=0||source.indexOf(END,b+1)>=0)throw Error('Missing or duplicated team context boundary');
 return source.slice(0,a)+renderTeamContext(root)+source.slice(b+END.length);
}
export function generateTeamContext(root=ROOT,write=false){
 const source=readScoutingParts(root),output=rewriteTeamContext(root,source);
 if(write)writeScoutingParts(root,output);else if(source!==output||readFileSync(path.join(root,CORE),'utf8')!==output)throw Error('Generated team context differs');
 return names.length;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');
 console.log(`${generateTeamContext(ROOT,arg==='--write')} canonical team context functions verified`);
}
