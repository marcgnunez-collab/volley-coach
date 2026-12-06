/* V20.7.62 — validate actual Vite output, not the pre-write bundler snapshot. */
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const ts=createRequire(import.meta.url)('typescript');
import {fileURLToPath} from 'node:url';
import {STATIC_EXT,excludedFromPublication,CANONICAL_ASSET_SOURCES} from './publication-policy.mjs';
import {readPublishedCanonicalAsset} from './compact-stylesheet.mjs';
import {CLASSIC_BUILD_SOURCES,renderClassicAsset} from './build-classic-assets.mjs';
import {deferDialogs,externalizeDialogMarkup} from './defer-dialogs.mjs';
import {readIndexHtml} from './html-source.mjs';
import {REPORT_FILE,stripReportLayout} from './generate-report-video-adapters.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
function files(dir){return existsSync(dir)?readdirSync(dir,{withFileTypes:true}):[];}
export function auditPublishedAssets(root=ROOT,dist=path.join(root,'dist')){
 root=path.resolve(root);dist=path.resolve(dist);
 const errors=[],read=name=>readFileSync(path.join(root,name)),built=name=>readFileSync(path.join(dist,name));
 const manifest=JSON.parse(read('scripts/retained-legacy-assets.json'));
 const retired=new Set(manifest.groups.flatMap(group=>group.files));
 const expected=new Set(files(root).filter(e=>e.isFile()&&STATIC_EXT.test(e.name)&&!excludedFromPublication(e.name,retired)).map(e=>e.name));
 [...Object.keys(CANONICAL_ASSET_SOURCES),...Object.keys(CLASSIC_BUILD_SOURCES)].forEach(name=>expected.add(name));
 const entries=files(dist),actual=new Set(entries.filter(e=>e.isFile()).map(e=>e.name));
 for(const name of expected)if(!actual.has(name))errors.push('Missing published asset: '+name);
 for(const name of actual)if(!expected.has(name))errors.push('Unexpected published asset: '+name);
 for(const e of entries)if(!e.isFile()&&!(e.isDirectory()&&e.name==='assets'))errors.push('Unexpected publication entry: '+e.name);
 for(const name of expected){
  if(!actual.has(name)||['index.html','service-worker.js'].includes(name))continue;
  try{
   const source=name===REPORT_FILE?Buffer.from(stripReportLayout(read(name).toString('utf8'),read('src/features/reports/match-report-layout.mjs').toString('utf8'))):Object.hasOwn(CLASSIC_BUILD_SOURCES,name)?renderClassicAsset(root,name):Object.hasOwn(CANONICAL_ASSET_SOURCES,name)?readPublishedCanonicalAsset(root,name):read(name);
   if(!source.equals(built(name)))errors.push('Published bytes differ: '+name);
  }catch(error){errors.push(name+': '+error.message);}
 }
 // Deferred modules are ordinary static build assets, not a second source.
 // Require their exact content and their empty, correctly mapped placeholders.
 if(actual.has('index.html'))try{
  const deferred=externalizeDialogMarkup(deferDialogs(readIndexHtml(root))),html=built('index.html').toString('utf8');
  const expectedSlots=[...deferred.html.matchAll(/<template id="vc-lazy-[\w-]+" data-vc-src="[^"<>]+"><\/template>/g)].map(m=>m[0]);
  const actualSlots=[...html.matchAll(/<template id="vc-lazy-[\w-]+" data-vc-src="[^"<>]+"><\/template>/g)].map(m=>m[0]);
  if(expectedSlots.join('\n')!==actualSlots.join('\n'))errors.push('Deferred dialog placeholders differ from source');
  for(const [name,source] of deferred.assets){
   if(!existsSync(path.join(dist,name)))errors.push('Missing deferred dialog module: '+name);
   else if(!built(name).equals(Buffer.from(source)))errors.push('Deferred dialog module bytes differ: '+name);
   if([...html.matchAll(/<(?:script|link)\b[^>]*>/gi)].some(m=>m[0].includes(`"./${name}"`)))errors.push('Deferred dialog module loaded eagerly: '+name);
  }
 }catch(error){errors.push('Deferred dialog publication: '+error.message);}
 const assets=files(path.join(dist,'assets'));
 if(assets.some(e=>!e.isFile()))errors.push('Unexpected nested generated asset directory');
 const generated=assets.filter(e=>e.isFile()).map(e=>'assets/'+e.name);
 if(!generated.some(n=>/^assets\/index-[\w-]+\.js$/.test(n)))errors.push('Missing fingerprinted Vite entry');
 const local=(url,owner)=>{
  if(!url.startsWith('./'))return;
  const relative=url.slice(2).split(/[?#]/,1)[0];
  const target=path.resolve(dist,relative);
  if(!relative||!target.startsWith(dist+path.sep)||!existsSync(target)||!statSync(target).isFile())errors.push(owner+': unresolved local asset '+url);
 };
 // Inspect the emitted JS itself, not just HTML and the shell. A missing
 // relative chunk must fail publication even when its importing entry exists.
 for(const name of generated.filter(n=>n.endsWith('.js'))){
  const ast=ts.createSourceFile(name,built(name).toString('utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  for(const diagnostic of ast.parseDiagnostics)errors.push(name+': invalid generated JavaScript: '+ts.flattenDiagnosticMessageText(diagnostic.messageText,' '));
  function visit(node){
   let spec;
   if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier&&ts.isStringLiteralLike(node.moduleSpecifier))spec=node.moduleSpecifier.text;
   if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword&&node.arguments[0]&&ts.isStringLiteralLike(node.arguments[0]))spec=node.arguments[0].text;
   if(spec?.startsWith('.')){
    const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(name),spec.split(/[?#]/,1)[0]));
    if(resolved.startsWith('../')||resolved==='..')errors.push(name+': generated dependency escapes publication '+spec);
    else local('./'+resolved,name);
   }
   ts.forEachChild(node,visit);
  }
  visit(ast);
 }
 for(const name of ['index.html','recuperacion.html'])if(actual.has(name)){
  const html=built(name).toString('utf8');
  if(html.includes('<!--vc-html:'))errors.push(name+': unresolved HTML source slots');
  for(const m of html.matchAll(/\b(?:src|href|poster)\s*=\s*["'](\.\/[^"']+)["']/gi))local(m[1],name);
  for(const m of html.matchAll(/\burl\(\s*["']?(\.\/[^"')\s]+)["']?\s*\)/gi))local(m[1],name);
 }
 for(const name of actual)if(name.endsWith('.css'))for(const m of built(name).toString('utf8').matchAll(/\burl\(\s*["']?(\.\/[^"')\s]+)["']?\s*\)/gi))local(m[1],name);
 if(actual.has('manifest.webmanifest'))for(const icon of JSON.parse(built('manifest.webmanifest')).icons??[])local(icon.src,'manifest.webmanifest');
 let shell=[];
 if(actual.has('service-worker.js'))try{
  const code=built('service-worker.js').toString('utf8'),sandbox={self:{addEventListener(){}},URL};
  vm.runInNewContext(code+'\n;globalThis.__files=SHELL;',sandbox,{timeout:1500});
  shell=Array.from(sandbox.__files);
  if(new Set(shell).size!==shell.length)errors.push('Duplicate precache entry');
  for(const entry of shell){if(typeof entry!=='string'||!entry.startsWith('./'))errors.push('Invalid precache entry: '+entry);else local(entry,'service-worker.js');}
  for(const name of generated.filter(n=>/\.(?:js|css)$/.test(n)))if(!shell.includes('./'+name))errors.push('Generated asset not precached: '+name);
  const version=JSON.parse(read('package.json')).version;
  if(!code.includes(`const CACHE_NAME='volley-coach-v${version}';`))errors.push('Service worker release does not match package.json');
  if(code.includes('VC2054_VITE_PRECACHE_INSERTION'))errors.push('Unresolved Vite precache marker');
 }catch(error){errors.push('Service worker audit: '+error.message);}
 return {errors,rootFiles:actual.size,generatedFiles:generated.length,precached:shell.length};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=auditPublishedAssets();console.log(JSON.stringify(result,null,2));if(result.errors.length)process.exitCode=1;
}
