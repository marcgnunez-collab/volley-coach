// Read-only gate. Prevent accidental copies or unregistered suites in the root.
import {readIndexHtml,readHtmlManifest} from './html-source.mjs';
import {deferDialogs} from './defer-dialogs.mjs';
import {readdirSync,readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CLASSIC_BUILD_SOURCES,renderClassicAsset} from './build-classic-assets.mjs';
import {LAZY_SOURCES,STYLE_SOURCES} from './publication-policy.mjs';
import {releaseChanges} from './release-version.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export function auditRepository(root=ROOT){
 const errors=[],read=n=>JSON.parse(readFileSync(path.join(root,n),'utf8'));
 const names=readdirSync(root,{withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.name);
 const entries=read('scripts/legacy-root-inventory.json');
 const suites=read('scripts/foundation-suites.json');
 const inventory=new Set(entries.files);
 if(entries.schema!=='vc-legacy-root/1'||inventory.size!==entries.files.length||entries.files.some(n=>typeof n!=='string'||path.basename(n)!==n))errors.push('Invalid root runtime inventory');
 const config=new Set(['.gitignore','.gitattributes','README.md','package.json','package-lock.json','tsconfig.json','vite.config.mjs','vite.domain.config.mjs']);
 for(const name of names)if(!inventory.has(name)&&!config.has(name))errors.push('Unclassified root file: '+name);
 for(const name of inventory)if(!existsSync(path.join(root,name)))errors.push('Missing inventoried runtime file: '+name);
 for(const [name,source] of Object.entries(LAZY_SOURCES)){
  if(existsSync(path.join(root,name)))errors.push('Duplicate lazy asset in root: '+name);
  if(!existsSync(path.join(root,source)))errors.push('Missing canonical lazy asset: '+source);
 }
 const styleTargets=new Set(Object.values(STYLE_SOURCES));
 if(styleTargets.size!==Object.keys(STYLE_SOURCES).length)errors.push('Duplicate canonical stylesheet source');
 for(const [name,source] of Object.entries(STYLE_SOURCES)){
  if(!/^[\w.-]+\.css$/.test(name)||!source.startsWith('src/styles/')||path.posix.normalize(source)!==source||path.posix.basename(source)!==name)errors.push('Invalid canonical stylesheet mapping: '+name);
  if(existsSync(path.join(root,name)))errors.push('Duplicate stylesheet in root: '+name);
  if(!existsSync(path.join(root,source)))errors.push('Missing canonical stylesheet: '+source);
 }
 function checkStyles(dir){
  if(!existsSync(dir))return;
  for(const entry of readdirSync(dir,{withFileTypes:true})){
   const target=path.join(dir,entry.name);
   if(entry.isDirectory())checkStyles(target);
   else if(entry.isFile()&&entry.name.endsWith('.css')&&!styleTargets.has(path.relative(root,target).split(path.sep).join('/')))errors.push('Unregistered stylesheet: '+path.relative(root,target).split(path.sep).join('/'));
  }
 }
 checkStyles(path.join(root,'src/styles'));
 for(const [name,source] of Object.entries(CLASSIC_BUILD_SOURCES)){
  if(existsSync(path.join(root,name)))errors.push('Duplicate build-only classic asset in root: '+name);
  if(!existsSync(path.join(root,source)))errors.push('Missing build-only classic source: '+source);
  else try{renderClassicAsset(root,name);}catch(e){errors.push('Invalid build-only classic source: '+source+': '+e.message);}
 }
 const discovered=readdirSync(path.join(root,'tests/foundation'),{withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.name);
 if(!Array.isArray(suites)||new Set(suites).size!==suites.length||suites.some(n=>typeof n!=='string'||!/^vc[\w.-]+\.test\.cjs$/.test(n)))errors.push('Invalid foundation suite manifest');
 for(const n of suites)if(!discovered.includes(n))errors.push('Missing foundation suite: '+n);
 for(const n of discovered)if(!suites.includes(n))errors.push('Unregistered foundation file: '+n);
 try{readHtmlManifest(root);const html=readIndexHtml(root);if(existsSync(path.join(root,'scripts/defer-dialogs.mjs')))deferDialogs(html);}catch(e){errors.push('Invalid HTML source: '+e.message);}
 try{for(const c of releaseChanges(root).changes)errors.push('Release identifier mismatch: '+c.name);}catch(e){errors.push(e.message);}
 return {errors,rootFiles:names.length,legacyRuntime:inventory.size,foundationSuites:suites.length};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=auditRepository();console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
}
