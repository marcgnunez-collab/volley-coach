/* Explicit ownership of source files. Reject resurrected paths and dependency
 * inversion from pure domain rules to UI or storage. Existing cross-feature
 * dependencies are reported, not silently forbidden or treated as eliminated. */
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {auditArchitecture} from './audit-architecture.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const FEATURES=new Set(['scouting','match','analytics','tactical','video','training','players','reports']);
const INFRA=new Set(['storage','recovery','sync']);
function owner(file){const [,layer,sub,...rest]=file.split('/');if(layer==='features'||layer==='infrastructure')return `${layer}/${sub}`;return sub===undefined?'entry':layer;}
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.isFile()&&/\.(?:ts|mjs|js)$/.test(e.name)?[path.join(dir,e.name)]:[]);}
export function auditFeatureLayout(root=ROOT){
 root=path.resolve(root);const errors=[],manifest=JSON.parse(readFileSync(path.join(root,'scripts/feature-source-migration.json'),'utf8'));
 if(manifest.schema!=='vc-feature-source-migration/1'||!manifest.moves||typeof manifest.moves!=='object')throw Error('Invalid source ownership manifest');
 const targets=new Set();for(const [old,current] of Object.entries(manifest.moves)){
  if(!old.startsWith('src/')||!current.startsWith('src/')||path.posix.normalize(old)!==old||path.posix.normalize(current)!==current||old===current||targets.has(current)){errors.push('Invalid source migration: '+old);continue;}
  targets.add(current);
  if(existsSync(path.join(root,old)))errors.push('Obsolete source path restored: '+old);
  if(!existsSync(path.join(root,current)))errors.push('Missing canonical source: '+current);
 }
 const owners={};for(const file of walk(path.join(root,'src'))){const name=path.relative(root,file).split(path.sep).join('/'),o=owner(name);owners[o]=(owners[o]||0)+1;
  if(o.startsWith('features/')&&!FEATURES.has(o.slice(9))||o.startsWith('infrastructure/')&&!INFRA.has(o.slice(15)))errors.push('Unclassified module: '+name);
 }
 const graph=auditArchitecture(root,{includeEdges:true}),cross={};errors.push(...graph.errors);
 for(const e of graph.dependencyEdges){const a=owner(e.from),b=owner(e.to);if(a!==b){const key=a+' -> '+b;cross[key]=(cross[key]||0)+1;}
  if(a==='domain'&&b!=='domain'&&b!=='shared')errors.push('Pure domain dependency escapes domain/shared: '+e.from+' -> '+e.to);
 }
 return {errors:[...new Set(errors)].sort(),moved:Object.keys(manifest.moves).length,owners,crossOwnerEdges:cross};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=auditFeatureLayout();console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
}
