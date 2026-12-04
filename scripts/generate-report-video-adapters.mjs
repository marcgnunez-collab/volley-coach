/* V20.7.49 — reproducible classic compatibility output from canonical ESM.
 * --check is read-only. The published Vite PDF asset omits the generated
 * report block, which is installed by the ESM domain entry instead. */
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const ts=createRequire(import.meta.url)('typescript');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const LAZY_REPORT_FILE='vc20750-report-layout.mjs';
export const REPORT_FILE='011-v5115-pdf-rosters-script.js';
export const TIMELINE_FILE='179-vc1923-video-timeline-model.js';
const REPORT_START='/* VC2078_SCOUT_REPORT_LAYOUT_BEGIN: exact V7.5.7 HTML bodies, read-only. */';
const REPORT_END='/* VC2078_SCOUT_REPORT_LAYOUT_END */';
const REPORT_EXPORT='export const reportLayout=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages});\nexport {v2079CreateReportHelpers as createReportHelpers};\n';
const TIMELINE_EXPORT='export {VERSION,matchStart,recordingStart,windows,wallAtScoutMs,mediaTime,scoutMsAtMediaTime,liveKeys,staleClips};\n';
function moduleBody(source,tail){
 assert.ok(source.startsWith('/* V20.7.49 · Canonical')&&source.endsWith(tail),'Unexpected canonical module boundary');
 const headerEnd=source.indexOf('*/\n');
 assert.ok(headerEnd>=0,'Missing canonical module header');
 return source.slice(headerEnd+3,source.length-tail.length);
}
function reportBounds(source){
 const start=source.indexOf(REPORT_START),end=source.indexOf(REPORT_END,start);
 assert.ok(start>=0&&end>start,'Missing report generation boundaries');
 assert.equal(source.indexOf(REPORT_START,start+1),-1,'Duplicated start marker');
 assert.equal(source.indexOf(REPORT_END,end+1),-1,'Duplicated end marker');
 return {start,end:end+REPORT_END.length};
}
export function renderReportBlock(source){
 const body=moduleBody(source,REPORT_EXPORT);
 return REPORT_START+'\n;(()=>{\n"use strict";\n'+body+
  'window.VC_SCOUT_REPORT_LAYOUT_2078=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages});\n})();\n'+REPORT_END;
}
export function renderClassicTimeline(source){
 return '/* Volley Coach V19.2.3 · A single clock for REC and scouting.\n * Pure, source-aware mapping; no media, DOM, cloud or match mutations.\n */\n'+
  "(function(root,factory){\n  'use strict';\n  const api=factory();\n  if(typeof module==='object'&&module.exports)module.exports=api;\n  if(root)root.VC_VIDEO_TIMELINE_1923=api;\n})(typeof globalThis!=='undefined'?globalThis:this,function(){\n  'use strict';\n"+
  moduleBody(source,TIMELINE_EXPORT)+
  '  return Object.freeze({VERSION,matchStart,recordingStart,windows,wallAtScoutMs,mediaTime,scoutMsAtMediaTime,liveKeys,staleClips});\n});\n';
}
export function stripReportLayout(source,canonical){
 const {start,end}=reportBounds(source);
 assert.equal(source.slice(start,end),renderReportBlock(canonical),'Classic report block differs from canonical ESM');
 return source.slice(0,start)+'/* VC20749_REPORT_LAYOUT_COMPILED_ESM */'+source.slice(end);
}
// Only these dependency-free calculations are copied into the self-contained
// lazy report and its classic fallback. No extra network request or globals.
export function renderReportRates(source){
 const ast=ts.createSourceFile('statistical-rates.ts',source,ts.ScriptTarget.ESNext,true);
 const names=['roundWholePercent','attackNetPoints'];
 const declarations=names.map(name=>{
  const matches=ast.statements.filter(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name);
  assert.equal(matches.length,1,`Missing or duplicated canonical rate: ${name}`);
  return matches[0].getText(ast).replace(/^export /,'');
 });
 return ts.transpileModule(declarations.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,removeComments:true}}).outputText.trimEnd();
}
export function refreshReportRates(report,source){
 const begin='/* VC20752_SHARED_RATES_BEGIN */',end='/* VC20752_SHARED_RATES_END */';
 const a=report.indexOf(begin),b=report.indexOf(end);
 assert.ok(a>=0&&b>a&&report.indexOf(begin,a+1)<0&&report.indexOf(end,b+1)<0,'Invalid shared rates boundaries');
 return report.slice(0,a+begin.length)+'\n'+renderReportRates(source)+'\n'+report.slice(b);
}
export function generateAdapters(root=ROOT,write=false){
 const read=name=>readFileSync(path.join(root,name),'utf8');
 const report=read(REPORT_FILE),{start,end}=reportBounds(report);
 const reportSource='src/features/reports/match-report-layout.mjs';
 const previous=read(reportSource),canonicalReport=refreshReportRates(previous,read('src/domain/statistical-rates.ts'));
 if(write)writeFileSync(path.join(root,reportSource),canonicalReport,'utf8');
 else assert.equal(previous,canonicalReport,'Report shared rates differ from canonical TypeScript');
 const block=renderReportBlock(canonicalReport);
 const expectedReport=report.slice(0,start)+block+report.slice(end);
 const expectedTimeline=renderClassicTimeline(read('src/features/video/timeline-core.mjs'));
 for(const [name,expected] of [[REPORT_FILE,expectedReport],[TIMELINE_FILE,expectedTimeline],[LAZY_REPORT_FILE,canonicalReport]]){
  if(write)writeFileSync(path.join(root,name),expected,'utf8');
  else assert.equal(read(name),expected,`${name} differs from its ESM source; run node scripts/generate-report-video-adapters.mjs --write`);
 }
 return {reportBytes:Buffer.byteLength(block),timelineBytes:Buffer.byteLength(expectedTimeline)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length>1||args.some(a=>a!=='--check'&&a!=='--write'))throw Error('Use --check or --write');
 const result=generateAdapters(ROOT,args[0]==='--write');
 console.log(`Canonical report/video adapters OK: ${result.reportBytes} + ${result.timelineBytes} bytes`);
}
