/* Canonical ordered classic sources. Retain the single global lexical scope,
 * hoisting, legacy override order and byte-exact browser asset. */
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const DIR='legacy-src/training';
export const CORE='002-core-training-v150-monolithic.js';
function manifest(root){
 const m=JSON.parse(readFileSync(path.join(root,DIR,'manifest.json'),'utf8'));
 if(m.schema!=='vc-training-source/1'||m.output!==CORE||!Array.isArray(m.parts)||m.parts.length<2||m.parts[0].anchor!==null)throw Error('Invalid training source manifest');
 const files=m.parts.map(p=>p.file),anchors=m.parts.slice(1).map(p=>p.anchor);
 if(new Set(files).size!==files.length||files.some(f=>!/^\d{2}-[a-z0-9-]+\.js\.part$/.test(f))||new Set(anchors).size!==anchors.length||anchors.some(a=>!/^[$\w]+$/.test(a)))throw Error('Invalid training source part');
 return m;
}
function boundaries(source,m){
 const tree=ts.createSourceFile(CORE,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 if(tree.parseDiagnostics.length)throw Error('Invalid training syntax');
 const names=n=>ts.isFunctionDeclaration(n)?[n.name?.text]:ts.isVariableStatement(n)?n.declarationList.declarations.map(d=>d.name.getText(tree)):[];
 const offsets=[0];for(const p of m.parts.slice(1)){
  const found=tree.statements.filter(n=>names(n).includes(p.anchor));
  if(found.length!==1)throw Error('Missing/duplicated training anchor '+p.anchor);
  const at=found[0].getFullStart();if(at<=offsets.at(-1))throw Error('Training source order differs: '+p.anchor);offsets.push(at);
 }
 return [...offsets,source.length];
}
export function readTrainingParts(root=ROOT){
 const m=manifest(root),dir=path.join(root,DIR),expected=new Set(['manifest.json',...m.parts.map(p=>p.file)]),found=readdirSync(dir);
 if(found.length!==expected.size||found.some(f=>!expected.has(f)))throw Error('Unregistered or missing training source part');
 const parts=m.parts.map(p=>readFileSync(path.join(dir,p.file),'utf8')),source=parts.join(''),cuts=boundaries(source,m);
 for(let i=0;i<parts.length;i++)if(parts[i]!==source.slice(cuts[i],cuts[i+1]))throw Error('Training part boundary differs: '+m.parts[i].file);
 return source;
}
export function writeTrainingParts(root,source){
 const m=manifest(root),cuts=boundaries(source,m);
 for(let i=0;i<m.parts.length;i++)writeFileSync(path.join(root,DIR,m.parts[i].file),source.slice(cuts[i],cuts[i+1]),'utf8');
 writeFileSync(path.join(root,CORE),source,'utf8');return m.parts.length;
}
export function assembleTraining(root=ROOT,write=false){
 const source=readTrainingParts(root),file=path.join(root,CORE);
 if(write)writeFileSync(file,source,'utf8');else if(readFileSync(file,'utf8')!==source)throw Error('Generated training bundle differs: edit legacy-src/training, then npm run generate:training-source');
 return {parts:manifest(root).parts.length,bytes:Buffer.byteLength(source)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv[2];if(!['--check','--write'].includes(arg))throw Error('Use --check or --write');console.log(JSON.stringify(assembleTraining(ROOT,arg==='--write')));
}
