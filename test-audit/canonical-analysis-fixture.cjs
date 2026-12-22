'use strict';
/* Test-only source fixture: retain byte-exact historical parity without
 * requiring duplicate checked-out copies of the consolidated source modules.
 * A bundled segment is accepted only if its original hash is verified. */
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const Module=require('node:module');
const {STYLE_SOURCES}=require('../scripts/publication-policy.mjs');

const DIGESTS=Object.freeze({
 '189-vc1938-professional-data-engine.js':'e7817c935df3e86e11697dde2b722196bc61e2021f7cf4ea6f855eb39b90aa08',
 '190-vc1939-rally-search-pro.js':'b8d3166d14e46b857d7013a163132b399b951c3a0fc2e357a693fafa9c934ced',
 '230-vc2050-release-health.js':'67d575e9d58333a0b216dc0652d10edb6337fb72c1d315bbcde042ab1b81a8e0',
 '231-vc2051-scouting-expert.js':'6dbdcfd99d5708d303eed9ba21681024cf5f584d400e9033ab6f23f56ea02b01',
 '232-vc2052-architecture-foundation.js':'95716315ea56eed715df1ea5e40849f986e43ff48fae5ec3e1933e1bbbcb8661',
 '218-vc2030-confirmed-realtime.js':'4cfc626656f438fe24ffdad00e8e3b9ab77bb4b9c13da0213b8e5337793379da',
 '083-v138-realtime-mobile-runtime.js':'35bb845424e2a0ab539c650a001c21e285ca5c9f466e8f1392902df5810859cf',
 '219-vc2030-sync-status.js':'38628fc8e143754f658fe2cc193e049da1c1b7bd3d1732b64b4849183ad2fb66',
 '220-vc2031-entity-commands.js':'90f0fcef1832b84c7fd334e31c1be3ca56fc8ef0330856649b52a732cbcfb267',
 '221-vc2031-operation-pilot.js':'bc2fdbe5e5d5237d89effbb77e2680aba011e8c2f61494561e64ff1daabe2df5',
 '222-vc2032-migration-planner.js':'07918e48a6a43734dcc9f7845c7b5623f2bc5e3cd90642c58ddb8f8c3144922f',
 '223-vc2032-controlled-migration.js':'c6c55d7de59cf1c78b9b7e1442caf9bd05ce1d6f3c23142a02ede4ab3e1b85dd',
 '224-vc20321-competition-sync-diagnostics.js':'8ce766c90a35ea2ff303edf26e679d720bbcd037a538a3d803ba4b8f08c0cd8f',
 '133-vc1643-training-pro.js':'c7eaff52d7a0d3a3f07a00393d1110f48e5bc2b1a76868d38149544098119d94',
 '176-vc1920-video-connection-hub.js':'5fa94bcc9b75844ee9ad9fc5404f1f2d40d80e1f4d4ac30ad579ef16e63726a2',
 '180-vc1923-video-scout-links.js':'57bad72242a1f005bc2defeb60b9d7c34a38e00b10032ccf91b5bbfca7b15fe6',
 '139-vc1656-comparisons.js':'04d8e5cdc2720c566e9921dc994c3df64cb5bd49ff569a1fe3aabf7b720e7629',
 '140-vc1657-professional-reports.js':'fefe1471e76cf36b8ba697b5d993594545760f715035b05829b995b0fcbea081',
 '192-vc19311-professional-analysis-screens.js':'7232d4b27f69ebe9c3430a19d2114bc45e2201558bf706974b78367501018674',
 '200-vc19318-worksheets-reports-pro.js':'3828b5ea58e47a49a30edbdd538e0a61d69ca935a2273a364c83912a900a4840'
});
const SOURCES=Object.freeze({
 '189-vc1938-professional-data-engine.js':{bundle:'193-vc19312-video-scoreboard.js',prefix:'VC20717',newline:false},
 '190-vc1939-rally-search-pro.js':{bundle:'193-vc19312-video-scoreboard.js',prefix:'VC20717',newline:false},
 '230-vc2050-release-health.js':{bundle:'vc2073-diagnostics-unified.js',prefix:'VC2073',newline:true},
 '231-vc2051-scouting-expert.js':{bundle:'vc2073-diagnostics-unified.js',prefix:'VC2073',newline:true},
 '232-vc2052-architecture-foundation.js':{bundle:'vc2073-diagnostics-unified.js',prefix:'VC2073',newline:true},
 '218-vc2030-confirmed-realtime.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '083-v138-realtime-mobile-runtime.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '219-vc2030-sync-status.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '220-vc2031-entity-commands.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '221-vc2031-operation-pilot.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '222-vc2032-migration-planner.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '223-vc2032-controlled-migration.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '224-vc20321-competition-sync-diagnostics.js':{bundle:'vc20722-sync-bridge-unified.js',prefix:'VC20722',newline:false},
 '133-vc1643-training-pro.js':{bundle:'134-vc1644-training-planning.js',prefix:'VC20719',newline:false},
 '176-vc1920-video-connection-hub.js':{bundle:'181-vc1924-clip-studio-workbench.js',prefix:'VC20719',newline:false},
 '180-vc1923-video-scout-links.js':{bundle:'181-vc1924-clip-studio-workbench.js',prefix:'VC20719',newline:false},
 '139-vc1656-comparisons.js':{bundle:'138-vc1655-tactical-video.js',prefix:'VC20715',newline:false},
 '140-vc1657-professional-reports.js':{bundle:'138-vc1655-tactical-video.js',prefix:'VC20715',newline:false},
 '192-vc19311-professional-analysis-screens.js':{bundle:'193-vc19312-video-scoreboard.js',prefix:'VC20717',newline:false},
 '200-vc19318-worksheets-reports-pro.js':{bundle:'vc2075-review-tools-unified.js',prefix:'VC2075',newline:true}
});
// Integration tests exercise the current browser segment; frozen byte parity
// remains independently verified by readSource().
function readActiveAnalysisSegment(root,name){
 if(!['189-vc1938-professional-data-engine.js','190-vc1939-rally-search-pro.js'].includes(name))throw Error('Unsupported analysis segment '+name);
 const content=readRuntimeSource(root,'193-vc19312-video-scoreboard.js');
 const begin='/* VC20717_SOURCE_BEGIN:'+name+' */\n',end='\n/* VC20717_SOURCE_END:'+name+' */';
 const from=content.indexOf(begin),to=content.indexOf(end,from+begin.length);
 if(from<0||to<0)throw Error('Missing active analysis segment '+name);
 return content.slice(from+begin.length,to);
}
/* Additional test suites may pass their own frozen bundle metadata. This keeps
 * every historical SHA beside its original parity test instead of copying
 * entire source files or repeating a mutable hash in multiple registries. */
function readRuntimeSource(root,name){
 if(name==='index.html')return require('../scripts/html-source.mjs').readIndexHtml(root);
 const file=path.resolve(root,name);
 if(fs.existsSync(file))return fs.readFileSync(file,'utf8');
 if(Object.hasOwn(STYLE_SOURCES,name))return fs.readFileSync(path.join(root,STYLE_SOURCES[name]),'utf8');
 const {CLASSIC_BUILD_SOURCES,renderClassicAsset}=require('../scripts/build-classic-assets.mjs');
 if(path.dirname(file)===path.resolve(root)&&Object.hasOwn(CLASSIC_BUILD_SOURCES,name)&&fs.existsSync(path.join(root,CLASSIC_BUILD_SOURCES[name])))return renderClassicAsset(root,name).toString('utf8');
 return fs.readFileSync(file,'utf8');
}
function readSource(root,name,additionalSource){
 if(name==='index.html')return require('../scripts/html-source.mjs').readIndexHtml(root);
 const file=path.resolve(root,name);
 if(fs.existsSync(file))return fs.readFileSync(file,'utf8');
 if(Object.hasOwn(STYLE_SOURCES,name))return fs.readFileSync(path.join(root,STYLE_SOURCES[name]),'utf8');
 const {CLASSIC_BUILD_SOURCES}=require('../scripts/build-classic-assets.mjs');
 if(Object.hasOwn(CLASSIC_BUILD_SOURCES,name)&&fs.existsSync(path.join(root,CLASSIC_BUILD_SOURCES[name])))return readRuntimeSource(root,name);
 // Every non-retired name must still fail normally on absence.
 const source=SOURCES[name]||additionalSource;
 const expected=Object.hasOwn(DIGESTS,name)?DIGESTS[name]:source?.digest;
 if(!source||path.dirname(file)!==path.resolve(root)||
  !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(name)||
  !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(source.bundle||'')||
  !/^VC[0-9]+$/.test(source.prefix||'')||
  !/^[a-f0-9]{64}$/.test(expected||''))
  return fs.readFileSync(file,'utf8');
 const contents=readRuntimeSource(root,source.bundle);
 const begin='/* '+source.prefix+'_SOURCE_BEGIN:'+name+' */\n';
 const end='\n/* '+source.prefix+'_SOURCE_END:'+name+' */';
 const first=contents.indexOf(begin),last=contents.indexOf(end,first+begin.length);
 if(first<0||last<=first)throw Error('Missing immutable bundled source '+name);
 let body=contents.slice(first+begin.length,last)+(source.newline?'\n':'');
 if(name==='025-v710-video-analysis-module.js'&&source.bundle==='026-v720-clip-studio-module.js'&&source.prefix==='VC20710'){
  body=require('./fixtures/training-video-historic.cjs').restoreHistoricTrainingVideo(body);
 }
 // V21.21.20: the live subscriber distinguishes navigation from mutation.
 // Restore only the approved expression for the immutable V20.7.22 fixture.
 if(name==='083-v138-realtime-mobile-runtime.js'){
  // V21.27.0: canal en vivo que se recupera al volver y avisos con su versión exacta.
  body=require('./fixtures/vc2127-realtime-channel.json')[name].reduce((source,row)=>{
   if(source.split(row.active).length!==2)throw Error('Unexpected change in approved realtime channel');
   return source.replace(row.active,()=>row.original);
  },body);
  const active="if(d?.reason!=='team:changed'&&!fastApplying&&window.VC_SYNC_RECEIVING_CLOUD!==true)";
  if(body.split(active).length!==2)throw Error('Unexpected change in approved realtime navigation guard');
  body=body.replace(active,'if(!fastApplying&&window.VC_SYNC_RECEIVING_CLOUD!==true)');
 }
 body=require('./fixtures/dv229-historical.cjs').workspace(name,body);
 const digest=createHash('sha256').update(body).digest('hex');
 if(digest!==expected)throw Error('Bundled source checksum changed: '+name);
 return body;
}
/* Execute the immutable bundled original as an isolated CommonJS module. This
 * is a test adapter only: no file is restored or emitted into Vite's dist. */
function requireFrozenSource(root,name){
 if(!Object.hasOwn(SOURCES,name))throw Error('Unregistered legacy Node fixture '+name);
 const filename=path.resolve(root,name);
 const source=readSource(root,name);
 const original=new Module(filename,module);
 original.filename=filename;
 original.paths=Module._nodeModulePaths(path.dirname(filename));
 wireRuntimeDependencies(original,root);
 original._compile(source,filename);
 return original.exports;
}
// Scoped to fixture modules only; never monkey-patch the global Node loader.
function wireRuntimeDependencies(mod,root){
 const nativeRequire=mod.require.bind(mod);
 const {CLASSIC_BUILD_SOURCES}=require('../scripts/build-classic-assets.mjs');
 mod.require=specifier=>{
  const name=typeof specifier==='string'&&specifier.startsWith('./')?specifier.slice(2):null;
  if(name&&Object.hasOwn(CLASSIC_BUILD_SOURCES,name))return requireRuntimeSource(root,name);
  return nativeRequire(specifier);
 };
}
function requireRuntimeSource(root,name){
 const {CLASSIC_BUILD_SOURCES}=require('../scripts/build-classic-assets.mjs');
 if(!Object.hasOwn(CLASSIC_BUILD_SOURCES,name))throw Error('Unregistered build-only runtime '+name);
 const filename=path.resolve(root,name),original=new Module(filename,module);
 original.filename=filename;original.paths=Module._nodeModulePaths(path.dirname(filename));
 wireRuntimeDependencies(original,root);
 original._compile(readRuntimeSource(root,name),filename);
 return original.exports;
}
module.exports={readActiveAnalysisSegment,requireRuntimeSource,readRuntimeSource,readSource,requireFrozenSource,DIGESTS};
