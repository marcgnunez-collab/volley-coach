/* Source graph audit: resolve imports using the project's TypeScript resolver;
 * report runtime vs type-only edges, cycles and module ownership. No writes. */
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createRequire} from 'node:module';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.isFile()&&/\.(?:ts|mjs|js)$/.test(e.name)?[path.join(dir,e.name)]:[]);}
export function auditArchitecture(root=ROOT,{includeEdges=false}={}){
 root=path.resolve(root);
 const src=path.join(root,'src'),relative=p=>path.relative(root,p).replaceAll(path.sep,'/');
 const config=JSON.parse(readFileSync(path.join(root,'tsconfig.json'),'utf8'));
 const options=ts.convertCompilerOptionsFromJson(config.compilerOptions,root).options;
 const files=walk(src).sort(),fileSet=new Set(files),edges=[],errors=[],external=[],dynamic=[];
 for(const file of files){
  const ast=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  function record(spec,typeOnly,kind){
   if(!spec.startsWith('.')){external.push({from:relative(file),specifier:spec});return;}
   const resolved=ts.resolveModuleName(spec,file,options,ts.sys).resolvedModule?.resolvedFileName;
   if(!resolved||!existsSync(resolved)){errors.push(relative(file)+': unresolved '+spec);return;}
   if(!fileSet.has(path.resolve(resolved))){errors.push(relative(file)+': dependency escapes src: '+spec);return;}
   edges.push({from:relative(file),to:relative(resolved),kind,typeOnly});
  }
  function visit(n){
   if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteralLike(n.moduleSpecifier)){
    const clause=ts.isImportDeclaration(n)?n.importClause:undefined;
    const bindings=clause?.namedBindings;
    const named=ts.isImportDeclaration(n)?(bindings&&ts.isNamedImports(bindings)?bindings.elements:undefined):(n.exportClause&&ts.isNamedExports(n.exportClause)?n.exportClause.elements:undefined);
    const typeOnly=!!(n.isTypeOnly||clause?.isTypeOnly||(!clause?.name&&named?.length&&named.every(e=>e.isTypeOnly)));
    record(n.moduleSpecifier.text,typeOnly,ts.isImportDeclaration(n)?'import':'export');
   }
   if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword){
    const arg=n.arguments[0];if(arg&&ts.isStringLiteralLike(arg))record(arg.text,false,'dynamic');else dynamic.push(relative(file));
   }
   ts.forEachChild(n,visit);
  }
  visit(ast);
 }
 const nodes=files.map(relative),graph=new Map(nodes.map(n=>[n,[]]));
 for(const e of edges)if(!e.typeOnly)graph.get(e.from).push(e.to);
 const visited=new Set(),active=new Set(),cycles=[],stack=[];
 function dfs(n){if(active.has(n)){cycles.push([...stack.slice(stack.indexOf(n)),n]);return;}if(visited.has(n))return;visited.add(n);active.add(n);stack.push(n);for(const d of graph.get(n))dfs(d);stack.pop();active.delete(n);}
 nodes.forEach(dfs);
 for(const cycle of cycles)errors.push("Runtime dependency cycle: "+cycle.join(" -> "));
 const reachable=new Set();function reach(n){if(reachable.has(n)||!graph.has(n))return;reachable.add(n);for(const d of graph.get(n))reach(d);}
 reach('src/vc2055-entry.ts');reach('src/vc2054-entry.ts');
 const eagerGraph=new Map(nodes.map(n=>[n,[]]));
 for(const e of edges)if(!e.typeOnly&&e.kind!=='dynamic')eagerGraph.get(e.from).push(e.to);
 const eager=new Set();function reachEager(n){if(eager.has(n)||!eagerGraph.has(n))return;eager.add(n);for(const d of eagerGraph.get(n))reachEager(d);}
 reachEager('src/vc2055-entry.ts');reachEager('src/vc2054-entry.ts');
 const ownership={};for(const file of nodes){const section=file.split('/').length>2?file.split('/')[1]:'entry';ownership[section]=(ownership[section]||0)+1;}
 return {...(includeEdges?{dependencyEdges:edges}:{}),errors:[...new Set(errors)].sort(),modules:nodes.length,edges:edges.length,runtimeEdges:edges.filter(e=>!e.typeOnly).length,typeEdges:edges.filter(e=>e.typeOnly).length,cycles,external,dynamic:[...new Set(dynamic)].sort(),ownership,eagerModules:eager.size,lazyOnly:nodes.filter(n=>reachable.has(n)&&!eager.has(n)),notRuntimeReachable:nodes.filter(n=>!reachable.has(n))};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=auditArchitecture();console.log(JSON.stringify(result,null,2));if(result.errors.length)process.exitCode=1;
}
