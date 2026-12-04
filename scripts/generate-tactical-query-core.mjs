/* One canonical tactical registry: compile the pure ESM module for synchronous
 * classic consumers, without a late replacement or an extra request. */
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const FILE='011-v5115-pdf-rosters-script.js';
export const SOURCE='src/features/tactical/scout-tactical-query.ts';
export const NAMES=Object.freeze(['scoutV640ActionRowsByRally','scoutV640DistributionEvents','scoutV640FilterAttacks','scoutV650Attacks','scoutV640FilterDistribution','scoutV650FilterSetter','scoutV650FilterAttacker']);
const START='/* VC209_TACTICAL_CORE_BEGIN */',END='/* VC209_TACTICAL_CORE_END */';
export function renderCore(root=ROOT){
 const src=readFileSync(path.join(root,SOURCE),'utf8');
 const tree=ts.createSourceFile(SOURCE,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 if(tree.parseDiagnostics.length)throw Error('Invalid tactical source');
 const declarations=[],exports=[];
 for(const n of tree.statements){
  if(ts.isImportDeclaration(n)){if(!n.importClause?.isTypeOnly)throw Error('Unexpected runtime tactical dependency');continue;}
  if(ts.isExportDeclaration(n)||ts.isExportAssignment(n))throw Error('Unexpected tactical export');
  if(n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){
   if(!ts.isFunctionDeclaration(n)||!n.name)throw Error('Unexpected exported declaration');exports.push(n.name.text);
  }
  declarations.push(n.getText(tree).replace(/^export\s+/,''));
 }
 if(exports.length!==NAMES.length||NAMES.some(n=>!exports.includes(n)))throw Error('Tactical public contract differs');
 const result=ts.transpileModule(declarations.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,removeComments:true},reportDiagnostics:true});
 if(result.diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error))throw Error('Cannot compile tactical core');
 const js=result.outputText.trim();
 // The generated implementation is a closed read-only library: reject unbound
 // identifiers (including accidentally introduced browser or storage access).
 const virtual=path.join(root,'src/domain/__tactical_generated.js');
 const opts={target:ts.ScriptTarget.ES2022,allowJs:true,checkJs:true,noEmit:true,types:[],lib:['lib.es2022.d.ts']};
 const host=ts.createCompilerHost(opts),get=host.getSourceFile.bind(host);
 host.getSourceFile=(name,...rest)=>name===virtual?ts.createSourceFile(name,js,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS):get(name,...rest);
 const errors=ts.createProgram([virtual],opts,host).getSemanticDiagnostics().filter(d=>[2304,2552,2584,2693].includes(d.code));
 if(errors.length)throw Error('Unbound tactical dependency: '+errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
 return `${START}\nconst vc209TacticalCore=(()=>{\n${js}\nreturn Object.freeze({${NAMES.join(',')}});\n})();\n${END}`;
}
export function rewrite(root=ROOT,source=readFileSync(path.join(root,FILE),'utf8')){
 const a=source.indexOf(START),b=source.indexOf(END);
 if(a<0||b<a||source.indexOf(START,a+START.length)>=0||source.indexOf(END,b+END.length)>=0)throw Error('Missing or duplicated tactical core boundary');
 for(const n of NAMES){const expected=`/* VC20713_FN_BEGIN:${n} */\nconst ${n}=vc209TacticalCore.${n};\n/* VC20713_FN_END:${n} */`;if(!source.includes(expected))throw Error('Tactical alias differs: '+n);}
 return source.slice(0,a)+renderCore(root)+source.slice(b+END.length);
}
export function generate(root=ROOT,write=false){const file=path.join(root,FILE),before=readFileSync(file,'utf8'),after=rewrite(root,before);if(write)writeFileSync(file,after);else if(before!==after)throw Error('Generated tactical core differs; run npm run generate:tactical-core');return {routes:NAMES.length,bytes:Buffer.byteLength(renderCore(root))};}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(!['--check','--write'].includes(process.argv[2]))throw Error('Use --check or --write');console.log(JSON.stringify(generate(ROOT,process.argv[2]==='--write')));}
