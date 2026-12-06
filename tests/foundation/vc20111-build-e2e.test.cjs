'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
test('Vite compiles the canonical domain source once and never refreshes the versioned fallback by default',async()=>{
 const {useCanonicalDomainEntry}=await import('../../scripts/canonical-domain-entry.mjs');
 const source=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),built=useCanonicalDomainEntry(source);
 const original=source.match(/<script id="vc2055-domain"[^>]+><\/script>/)[0];
 const replacement=built.match(/<script id="vc2055-domain"[^>]+><\/script>/)[0];
 assert.match(replacement,/src="\.\/src\/vc2055-entry\.ts"/);assert.notEqual(original,replacement);
 assert.equal(built.replace(replacement,original),source,'nothing else in HTML is changed');
 assert.throws(()=>useCanonicalDomainEntry(source.replace(original,'')),/exactly one/);
 assert.throws(()=>useCanonicalDomainEntry(source+original),/exactly one/);
 const pkg=JSON.parse(read('package.json'));
 assert.equal(pkg.scripts.build,'vite build');
 assert.doesNotMatch(pkg.scripts['build:domain'],/publish-domain/);
 assert.match(pkg.scripts['build:domain:legacy'],/publish-domain/);
 assert.match(pkg.scripts['test:foundation'],/build:domain && npm run build/);
 assert.match(read('vite.config.mjs'),/useCanonicalDomainEntry\(preserved\)/);
});
test('one compiler emits classic fragments without compiler-dependent strict or module prologues',async()=>{
 const {compileCompatFragment}=await import('../../scripts/compile-compat-fragment.mjs');
 const js=compileCompatFragment('function add(a: number, b: number): number { return a + b; }');
 assert.doesNotMatch(js,/use strict|\bexport\b|\bimport\b/);assert.equal(vm.runInNewContext(js+'\nadd(4,5)'),9);
 assert.throws(()=>compileCompatFragment('export const invalid = 1'),/dependency-free/);
 assert.throws(()=>compileCompatFragment('function broken('),/dependency-free/);
 const scripts=fs.readdirSync(path.join(root,'scripts')).filter(n=>n.startsWith('generate-')&&n.endsWith('.mjs'));
 const users=scripts.filter(n=>read('scripts/'+n).includes('compileCompatFragment'));
 assert.equal(users.length,8);for(const n of scripts)assert.doesNotMatch(read('scripts/'+n),/ts\.transpileModule\(/);
});
test('registry covers every compatibility stage and every fully generated file is annotated',async()=>{
 const {checks,verifyGeneratedAttributes}=await import('../../scripts/verify-generated.mjs');
 const expected=['generate-report-video-adapters.mjs','generate-scout-fallbacks.mjs','assemble-legacy-scouting.mjs','generate-training-video-core.mjs','generate-tactical-query-core.mjs','generate-scout-team-context.mjs','generate-scout-command-core.mjs','generate-scout-rally-core.mjs','generate-scout-session.mjs','generate-scout-workspace.mjs','generate-training-menu.mjs','assemble-legacy-training.mjs','assemble-workspace-sources.mjs','generate-training-workflow.mjs'];
 assert.deepEqual(checks,expected);
 // V20.14.4 retired the four remaining training/video outputs from Git.
 const trackedGenerated=['vc2055-domain-core.mjs'];
 assert.equal(verifyGeneratedAttributes(root),trackedGenerated.length);
 assert.deepEqual([...read('.gitattributes').matchAll(/^\/([^\s]+) linguist-generated=true$/gm)].map(m=>m[1]),trackedGenerated);
 for(const name of trackedGenerated)assert.ok(fs.existsSync(path.join(root,name)),name);
 assert.ok(checks.every(n=>fs.existsSync(path.join(root,'scripts',n))));
 assert.doesNotMatch(read('.gitattributes'),/^\/011-.*linguist-generated=true$/m,'hybrid PDF source remains reviewable');
 assert.doesNotMatch(read('.gitattributes'),/^\/026-.*linguist-generated=true$/m,'clip output is build-only');
});
test('budget measures real bytes, classic global names and initial static imports, and rejects growth',async()=>{
 const {measure,checkBudget}=await import('../../scripts/architecture-budget.mjs');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-budget-'));
 try{
  const write=(n,s)=>fs.writeFileSync(path.join(dir,n),s);fs.mkdirSync(path.join(dir,'assets'));
  write('index.html','<link rel="stylesheet" href="./style.css"><script src="./classic.js?v=1"></script><script type="module" src="./assets/index.js"></script>');
  write('style.css','body{color:black}');write('classic.js','const x=1;window.test=()=>x;');write('assets/index.js','import "./dependency.js";import("./lazy.js");');write('assets/dependency.js','export const y=1;');write('assets/lazy.js','export const z=2;');
  const baseline=measure(dir);assert.equal(baseline.rootClassicFiles,1);assert.equal(baseline.classicGlobalNames,2);assert.equal(baseline.initialLocalAssetCount,4);assert.deepEqual(checkBudget(baseline,baseline),[]);
  write('extra.js','let extra=42;');const grown=measure(dir);assert.ok(checkBudget(grown,baseline).some(x=>x.startsWith('rootClassicBytes:')));assert.ok(checkBudget(grown,baseline).some(x=>x.startsWith('classicGlobalNames:')));
  assert.ok(checkBudget({},baseline).length>0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('both main CI paths require budget and real published browser scenario before approval',()=>{
 for(const name of ['publicar-vite-fuente.yml','volley-coach-recovery.yml']){
  const workflow=read('.github/workflows/'+name);for(const command of ['npm run test:foundation','git diff --exit-code HEAD','npm run audit:budget','npm run test:e2e','npm run test:browser-recovery'])assert.ok(workflow.includes(command),name+': '+command);
 }
 assert.ok(read('tests/e2e/published-app.test.cjs').includes("path.join(root,'dist')"));
 assert.match(read('tests/e2e/published-app.test.cjs'),/performance.timeOrigin!==/);
});
