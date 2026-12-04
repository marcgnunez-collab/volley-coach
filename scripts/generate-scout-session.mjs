/* Canonical synchronous session factory. The classic closure still owns the
 * instance until its consumers are migrated to explicit ESM ports. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readScoutingParts,writeScoutingParts,CORE} from './assemble-legacy-scouting.mjs';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const BEGIN='/* VC2094_SESSION_BEGIN */', END='/* VC2094_SESSION_END */';
export function renderSession(root=ROOT){
 const file='src/features/match/scout-session.ts',source=readFileSync(path.join(root,file),'utf8');
 const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 if(ast.parseDiagnostics.length||ast.statements.length!==1||!ts.isFunctionDeclaration(ast.statements[0])||ast.statements[0].name?.text!=='createScoutSession')throw Error('Unexpected session declaration');
 const js=ts.transpileModule(ast.statements[0].getText(ast).replace(/^export\s+/,''),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,removeComments:true}}).outputText.trim();
 return `${BEGIN}\n${js}\n${END}`;
}
export function rewriteSession(root,source){
 const a=source.indexOf(BEGIN),b=source.indexOf(END,a);
 if(a<0||b<a||source.indexOf(BEGIN,a+1)>=0||source.indexOf(END,b+1)>=0)throw Error('Missing or duplicated session boundary');
 return source.slice(0,a)+renderSession(root)+source.slice(b+END.length);
}
export function generateSession(root=ROOT,write=false){
 const source=readScoutingParts(root),output=rewriteSession(root,source);
 if(write)writeScoutingParts(root,output);else if(source!==output||readFileSync(path.join(root,CORE),'utf8')!==output)throw Error('Generated session differs');
 return true;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');
 generateSession(ROOT,arg==='--write');console.log('Canonical scouting session verified');
}
