// Single compiler boundary for legacy fragments. These snippets are injected
// inside existing functions/IIFEs, not emitted as standalone modules.
import ts from 'typescript';
export function compileCompatFragment(source){
 const tree=ts.createSourceFile('fragment.ts',source,ts.ScriptTarget.ES2022,true,ts.ScriptKind.TS);
 if(tree.parseDiagnostics.length||ts.isExternalModule(tree))throw Error('Compatibility fragment must be a dependency-free script');
 const result=ts.transpileModule(source,{fileName:'fragment.ts',compilerOptions:{
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,removeComments:true,
  alwaysStrict:false, moduleDetection:ts.ModuleDetectionKind.Legacy
 },reportDiagnostics:true});
 const errors=(result.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
 if(errors.length)throw Error(errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('\n'));
 const emitted=ts.createSourceFile('fragment.js',result.outputText,ts.ScriptTarget.ES2022,true,ts.ScriptKind.JS);
 if(emitted.parseDiagnostics.length||ts.isExternalModule(emitted))throw Error('Compiler emitted a non-classic fragment');
 // Do not silently remove arbitrary directives or change strictness. A compiler
 // change must fail closed rather than inject a module header into a function.
 if(emitted.statements.some((s,i)=>i===0&&ts.isExpressionStatement(s)&&ts.isStringLiteral(s.expression)&&s.expression.text==='use strict'))throw Error('Unexpected strict-mode prologue in compatibility fragment');
 return result.outputText;
}
