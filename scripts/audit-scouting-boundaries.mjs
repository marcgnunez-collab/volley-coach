/* Static lexical boundary map for the ordered classic Scouting closure.
 * Resolves symbols through TypeScript (not name matching); does not claim to
 * discover dynamic property lookups, DOM events or cross-script window calls. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readScoutingParts,CORE} from './assemble-legacy-scouting.mjs';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export function inspectBoundaries(root=ROOT){
 const source=readScoutingParts(root),dir=path.join(root,'legacy-src/scouting');
 const manifest=JSON.parse(readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const ranges=[];let offset=0;
 for(const part of manifest.parts){const length=readFileSync(path.join(dir,part.file),'utf8').length;ranges.push({file:part.file,start:offset,end:offset+length});offset+=length;}
 const file=path.join(root,CORE),opts={allowJs:true,checkJs:false,noEmit:true,noLib:true,types:[],target:ts.ScriptTarget.ES2022};
 const host=ts.createCompilerHost(opts),get=host.getSourceFile.bind(host);
 host.getSourceFile=(name,...rest)=>name===file?ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS):get(name,...rest);
 const program=ts.createProgram([file],opts,host),tree=program.getSourceFile(file),checker=program.getTypeChecker();
 if(!tree||tree.parseDiagnostics.length)throw Error('Scouting source could not be parsed');
 const block=tree.statements[0].expression.expression.expression.body;
 if(!ts.isBlock(block))throw Error('Unexpected classic scope');
 const at=p=>ranges.findIndex(r=>p>=r.start&&p<r.end);
 const owner=new Map(),edges=new Map(),counts=ranges.map(()=>0);
 const register=name=>{if(ts.isIdentifier(name)){const symbol=checker.getSymbolAtLocation(name);if(symbol){const index=at(name.getStart(tree));if(index<0)throw Error('Declaration outside source map');if(owner.has(symbol)&&owner.get(symbol)!==index)throw Error('Multiple owners for '+name.text);if(!owner.has(symbol)){owner.set(symbol,index);counts[index]++;}}}else if(ts.isObjectBindingPattern(name)||ts.isArrayBindingPattern(name)){for(const element of name.elements)if(ts.isBindingElement(element))register(element.name);}};
 for(const node of block.statements){if(ts.isFunctionDeclaration(node)||ts.isClassDeclaration(node)){if(node.name)register(node.name);}else if(ts.isVariableStatement(node)){for(const d of node.declarationList.declarations)register(d.name);}}
 function visit(node){if(ts.isIdentifier(node)){const sym=ts.isShorthandPropertyAssignment(node.parent)&&node.parent.name===node?checker.getShorthandAssignmentValueSymbol(node.parent):checker.getSymbolAtLocation(node),to=owner.get(sym),from=at(node.getStart(tree));if(to!==undefined&&from>=0&&from!==to){const key=`${from}:${to}`;if(!edges.has(key))edges.set(key,{from:ranges[from].file,to:ranges[to].file,references:0,symbols:new Set()});const edge=edges.get(key);edge.references++;edge.symbols.add(sym.name);}}ts.forEachChild(node,visit);}
 visit(block);
 const links=[...edges.values()].map(e=>({...e,symbols:[...e.symbols].sort()})).sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
 // Group mutually reachable parts; each multi-part group is a real lexical cycle.
 const graph=new Map(ranges.map(r=>[r.file,links.filter(e=>e.from===r.file).map(e=>e.to)]));
 const reach=(start)=>{const seen=new Set(),stack=[start];while(stack.length){const n=stack.pop();if(seen.has(n))continue;seen.add(n);stack.push(...graph.get(n));}return seen;};
 const reached=new Map([...graph.keys()].map(n=>[n,reach(n)])),remaining=new Set(graph.keys()),cycles=[];
 for(const n of remaining){const group=[...remaining].filter(m=>reached.get(n).has(m)&&reached.get(m).has(n));for(const m of group)remaining.delete(m);if(group.length>1)cycles.push(group);}
 return {parts:ranges.map((r,i)=>({file:r.file,ownedSymbols:counts[i],imports:graph.get(r.file).length,consumers:links.filter(e=>e.to===r.file).length})),crossPartEdges:links.length,crossPartReferences:links.reduce((n,e)=>n+e.references,0),cycles,links};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(inspectBoundaries(),null,2));
