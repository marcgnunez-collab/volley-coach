// Architecture regression guard. Byte counts are exact; global names and initial
// gzip are static proxies, not measured browser heap or actual network traffic.
import {readIndexHtml} from './html-source.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import ts from 'typescript';
import {CLASSIC_BUILD_SOURCES,renderClassicAsset} from './build-classic-assets.mjs';
import {STYLE_SOURCES} from './publication-policy.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.name).sort();}
function nestedStyles(dir,relative){
 const base=path.join(dir,relative);if(!fs.existsSync(base))return [];
 return fs.readdirSync(base,{withFileTypes:true}).flatMap(e=>e.isDirectory()?nestedStyles(dir,path.join(relative,e.name)):e.isFile()&&e.name.endsWith('.css')?[path.join(relative,e.name)]:[]);
}
function globalNames(dir,names){
 const found=new Set();
 function binding(n){if(ts.isIdentifier(n))found.add(n.text);else if(ts.isObjectBindingPattern(n)||ts.isArrayBindingPattern(n))for(const e of n.elements)if(ts.isBindingElement(e))binding(e.name);}
 for(const name of names){const tree=ts.createSourceFile(name,fs.readFileSync(path.join(dir,name),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  for(const s of tree.statements){if(ts.isVariableStatement(s))for(const d of s.declarationList.declarations)binding(d.name);else if((ts.isFunctionDeclaration(s)||ts.isClassDeclaration(s))&&s.name)found.add(s.name.text);}
  function visit(n){if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(n.left)&&ts.isIdentifier(n.left.expression)&&['window','globalThis'].includes(n.left.expression.text))found.add(n.left.name.text);ts.forEachChild(n,visit);}
  visit(tree);
 }
 return found.size;
}
function initialAssets(dir,html){
 const names=new Set();
 for(const m of html.matchAll(/<(script|link)\b[^>]*>/gi)){
  const tag=m[0];if(m[1].toLowerCase()==='link'&&!/\brel=["'](?:stylesheet|modulepreload)["']/i.test(tag)&&!(/\brel=["']preload["']/i.test(tag)&&/\bas=["'](?:script|style)["']/i.test(tag)))continue;
  const src=tag.match(/\b(?:src|href)=["']([^"']+)["']/i)?.[1];if(!src||!src.startsWith('./'))continue;
  const name=src.slice(2).split(/[?#]/)[0];if(!name||name.includes('..')||!fs.existsSync(path.join(dir,name))&&!(Object.hasOwn(CLASSIC_BUILD_SOURCES,name)&&fs.existsSync(path.join(dir,CLASSIC_BUILD_SOURCES[name])))&&!(Object.hasOwn(STYLE_SOURCES,name)&&fs.existsSync(path.join(dir,STYLE_SOURCES[name]))))continue;
  if(/\.(?:m?js|css)$/.test(name))names.add(name);
 }
 return [...names].sort();
}
export function measure(dir){
 const names=files(dir),js=names.filter(n=>n.endsWith('.js')&&n!=='service-worker.js'),css=names.filter(n=>n.endsWith('.css'));
 const size=n=>fs.statSync(path.join(dir,n)).size, sum=list=>list.reduce((v,n)=>v+size(n),0);
 const canonicalStyles=[...nestedStyles(dir,'src/styles'),...nestedStyles(dir,'assets')];
 const html=readIndexHtml(dir),initial=initialAssets(dir,html);
 // Follow static ESM dependencies of the fingerprinted initial entry. Dynamic
 // imports are intentionally excluded; service worker precache is separate.
 const pending=[...initial],seen=new Set(initial);
 while(pending.length){const name=pending.pop();if(!/^assets\/.*\.js$/.test(name))continue;
  const tree=ts.createSourceFile(name,fs.readFileSync(path.join(dir,name),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  for(const s of tree.statements){if(!((ts.isImportDeclaration(s)||ts.isExportDeclaration(s))&&s.moduleSpecifier&&ts.isStringLiteralLike(s.moduleSpecifier)))continue;
   const spec=s.moduleSpecifier.text;if(!spec.startsWith('.'))continue;const dep=path.posix.normalize(path.posix.join(path.posix.dirname(name),spec));
   if(!seen.has(dep)&&fs.existsSync(path.join(dir,dep))){seen.add(dep);pending.push(dep);}
  }
 }
 return {rootClassicFiles:js.length,rootClassicBytes:sum(js),rootCssBytes:sum(css),totalStylesheetBytes:sum(css)+sum(canonicalStyles),indexBytes:size('index.html'),assembledHtmlBytes:Buffer.byteLength(html),classicGlobalNames:globalNames(dir,js),initialLocalAssetCount:seen.size,initialLocalGzipBytes:gzipSync(Buffer.from(html)).length+[...seen].reduce((n,f)=>n+gzipSync(fs.existsSync(path.join(dir,f))?fs.readFileSync(path.join(dir,f)):Object.hasOwn(STYLE_SOURCES,f)?fs.readFileSync(path.join(dir,STYLE_SOURCES[f])):renderClassicAsset(dir,f)).length,0)};
}
export function checkBudget(metrics,limits){return Object.entries(limits).flatMap(([key,limit])=>!Number.isSafeInteger(limit)||!Number.isSafeInteger(metrics[key])||metrics[key]>limit?[`${key}: ${metrics[key]} > ${limit} (or invalid metric)`]:[]);}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const mode=process.argv[2];if(!['--source','--dist','--measure-source'].includes(mode))throw Error('Use --source or --dist');
 const scope=mode==='--dist'?'dist':'source',metrics=measure(scope==='dist'?path.join(ROOT,'dist'):ROOT);
 console.log(JSON.stringify({scope,metrics},null,2));
 if(mode!=='--measure-source'){
  const budget=JSON.parse(fs.readFileSync(path.join(ROOT,'scripts/architecture-budget.json'),'utf8'));
  if(budget.schema!=='vc-architecture-budget/1')throw Error('Invalid architecture budget');
  const limits=budget[scope];if(!limits||Object.keys(metrics).some(key=>!Object.hasOwn(limits,key)))throw Error('Incomplete budget');
  const errors=checkBudget(metrics,limits);
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,`\n### Architecture budget · ${scope}\n| Metric | Actual | Maximum |\n|---|---:|---:|\n${Object.keys(metrics).map(k=>`| ${k} | ${metrics[k]} | ${limits[k]} |`).join('\n')}\n`);
  if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
 }
}
