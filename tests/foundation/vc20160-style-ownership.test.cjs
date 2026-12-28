const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n));
const {STYLE_SOURCES}=require('../../scripts/publication-policy.mjs');
const baseline={
 "inline-styles-01.css": "3d17d0187e0ca7e4fc88f34b4956e56998b41c04b44d409ceb043cf143a90c17",
 "inline-styles-02.css": "95527313fda5b590c7974bb44b1223ed63dd9e94bf62619a42f53e12d5ce1f4b",
 "inline-styles-03.css": "5db135b502beee4c2d1a353a00422823144a4f092d13cc3919ffdd1d8a520254",
 "inline-styles-04.css": "c414973019b8a5606be5fdf3c305cd188fed912423d37918875da2e9256fc8dd",
 "inline-styles-05.css": "6b0709be3422464450760fce312e7ec02bf8fbc82d0b725016cd5d23b63be6a4",
 "inline-styles-06.css": "b4e5f5fe000df68c9a7fc976266e5be8647cfaa8cd79c0f3405cd2dfc83f8cc2",
 "vc17-workspace.css": "eaf14038f53b687a7ee2886d5aecacfd1424f26da06c401a68dea2ed56331c9d",
 "vc19311-professional-screens.css": "659c80ca6a8d05d7507887640297b63bd9e5f9c8c7993dbefe304686fa2c847b",
 "vc2071-professional-workspaces-unified.css": "9281ddb9ce2228c07ff01aef2bf241f880ba1e8088c99785608d09c4aee40208",
 "vc20241-data-volley-layout-refinement.css": "7cc269daadbbaeec4ac93b2188fbcb3df289ad66d7c23eb531acfbbcef2392f4",
 "vc193131-scout-scoreboard-pro.css": "a808a7c72833dc6b7959fad9f0f42aa88f0cc8cc873ee652a551044c5213e285",
 "vc19316-smart-scouting.css": "5d041e2b97759990632ebed1cfd3745131cac2615022474d2bad825dcebb3ac4",
 "vc2021-scouting-speed-pro.css": "e424544e3bc2d315223eb566074b8b0e362f1b08cd8ed8e798ca61f28d750cd4",
 "vc2023-professional-scouting-workspace.css": "36d31580414f21a623baf667054b1a0b69d12853ce72fde57e74dd7d3aa41ce2",
 "vc2051-scouting-expert.css": "2be03285215fff2480a9d05658c25d58448574f8f7d7916270ceed8e4a0bbb58",
 "vc19312-video-scoreboard.css": "8adf260ecc87f58f62b58288e2a80d064613bce6f3a134bc2531b7440f8f3052",
 "vc19317-video-montage-pro.css": "52fcf579036c937f057071c22510656cdf2ad10aaa93545fa4f7cb9a0b7c168b",
 "vc2071-video-editor-unified.css": "09c1b08d2550f765271416559cf0d750196594f175591565fc439ef0f7cc75cb",
 "vc2075-video-styles-extracted.css": "d815093912c7aa343cd8906ae4b02db5b8131e129c76b78a9cd92de8d6f204d7",
 "vc2025-rally-review-pro.css": "9cd18b391f2f4118322c26b1390ad8dadc2ae3ee8ff7e558b14937c7766ba5fa",
 "vc193161-distribution-intelligence.css": "7bfd588e01b8b12d9dcd7a908c1438a78c8e8ce928686f803e687bbb704f1584",
 "vc2041-2043-tactical-intelligence.css": "2fe64cb537b9127fb2f6d45084474441c3e81c294ea95745e8214f3dfff82ae2",
 "vc19318-worksheets-reports-pro.css": "e390a61990df2c93fe683f0d21e894b5c218707e2d885150b5555542493f580a",
 "vc19319-bench-client-pro.css": "1d1cbcdc58ae6a88bc2759c236f4b17bfdb53cdf0af41e589ddba73d28f28f66",
 "vc2022-match-intelligence.css": "c80619a619a5fb8edb94f649cca350ffe45a5b507174d414eaa999e173a4664d",
 "vc2071-device-match-unified.css": "82213847bc6c985f3a36b783eeb83f0487bee995a6357aa25ddbae27b7adc078",
 "vc2040-training-pro-workflow.css": "c09aa5be668a459acba6d1cca8010d1a3dc6213d7aa714be1fd82d5bcd3d57b2",
 "vc2074-club-workspace-unified.css": "6cbe0a836c964e27eaee1016639239a5421e5ef6611df0f31220c3699751c529",
 "vc2001-sync-reliability.css": "43ef3c4e2dcd733c7b221638c2656263fb78f4294f46b1d7f63e775766f154c7",
 "vc2011-durable-sync-journal.css": "b02b2bf63e0e0fde62464f84b304372af8fb01508d794c6b93863d33bc762ee8",
 "vc2050-release-health.css": "a964e1839c2f84953d0e5b598bd7b587004e13934240cfd37843c8e35aef2725",
 "vc2071-global-reliability-unified.css": "7c51aafd2e9b775bd2bc6c34911d7f1b1bd4a407eec1086b9ee4443b6f190867",
 "vc2052-architecture-foundation.css": "2f3cb7f775faefd2229b51e63142cf12af1e9e34f4e71c125ce48577da50aae0",
 "vc2053-modular-core.css": "89c2520ae27b40c6b22481cc7bb351a04bedb781896365dab3b54b19f9202dc8",
 "vc2055-domain.css": "2f804965d4bcf02f45c4cf77e41bd0722d86a7f3d1e8381a32435ca5aad8a085"
};
test('all 35 canonical stylesheets retain their historical cascade and stable public URLs',()=>{
 const html=Buffer.from(require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'))).toString(),sandbox={self:{addEventListener(){}},URL};
 vm.runInNewContext(read('service-worker.js').toString()+'\nglobalThis.shell=SHELL;',sandbox);
 const links=[...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^"]*"/g)].map(m=>m[1]);
 assert.equal(links.length,Object.keys(STYLE_SOURCES).length);
 assert.equal(new Set(links).size,links.length);assert.deepEqual([...links].sort(),Object.keys(STYLE_SOURCES).sort());
 assert.deepEqual(links,["inline-styles-01.css", "vc2011-durable-sync-journal.css", "inline-styles-02.css", "vc17-workspace.css", "inline-styles-03.css", "vc2075-video-styles-extracted.css", "inline-styles-04.css", "vc19311-professional-screens.css", "inline-styles-05.css", "vc19312-video-scoreboard.css", "vc193131-scout-scoreboard-pro.css", "vc2071-video-editor-unified.css", "vc19316-smart-scouting.css", "inline-styles-06.css", "vc193161-distribution-intelligence.css", "vc19317-video-montage-pro.css", "vc19318-worksheets-reports-pro.css", "vc19319-bench-client-pro.css", "vc2074-club-workspace-unified.css", "vc2071-professional-workspaces-unified.css", "vc2071-global-reliability-unified.css", "vc2001-sync-reliability.css", "vc2071-device-match-unified.css", "vc2021-scouting-speed-pro.css", "vc2022-match-intelligence.css", "vc2023-professional-scouting-workspace.css", "vc20241-data-volley-layout-refinement.css", "vc2025-rally-review-pro.css", "vc2040-training-pro-workflow.css", "vc2041-2043-tactical-intelligence.css", "vc2050-release-health.css", "vc2051-scouting-expert.css", "vc2052-architecture-foundation.css", "vc2053-modular-core.css", "vc2055-domain.css"],'original stylesheet cascade order');
 for(const [name,source] of Object.entries(STYLE_SOURCES)){
  assert.equal(fs.existsSync(path.join(root,name)),false,name);
  let original=Buffer.from(require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(source,read(source).toString('utf8')));
  if(['vc17-workspace.css','inline-styles-03.css','inline-styles-04.css','vc2071-global-reliability-unified.css'].includes(name))original=Buffer.from(require('../../test-audit/fixtures/dv229-historical.cjs').retiredPresentation(name,original.toString('utf8')));
  if(name==='inline-styles-05.css')original=Buffer.from(require('../../test-audit/fixtures/dv229-historical.cjs').activeSearchStyle(original.toString('utf8')));
  if(name==='vc2071-professional-workspaces-unified.css')original=Buffer.from(require('../../test-audit/fixtures/dv229-historical.cjs').designStyle(original.toString('utf8')));
  if(name==='vc19317-video-montage-pro.css'){const trimAt=original.indexOf(Buffer.from('\n/* VC212115_MONTAGE_TRIM_BEGIN */'));assert.ok(trimAt>0);assert.equal(crypto.createHash('sha256').update(original.subarray(trimAt)).digest('hex'),'87de9567850a6a32e4f6e07bb3e5c7da47c9d93cb0fcc4e77d156e69609c5dbc','approved montage trim CSS');original=original.subarray(0,trimAt);const at=original.indexOf(Buffer.from('\n/* VC21217_MONTAGE_TIMELINE_BEGIN */'));assert.ok(at>0);assert.equal(crypto.createHash('sha256').update(original.subarray(at)).digest('hex'),'753e9eec1929518c0de25f20d694a6f4936ea9ce0978320b5f524fc5efd8a058','approved montage timeline CSS');original=original.subarray(0,at);}
  if(name==='vc193161-distribution-intelligence.css'){
   const at=original.indexOf(Buffer.from('\n/* VC2130_ROTATION_ATLAS_BEGIN */'));assert.ok(at>0);
   assert.equal(crypto.createHash('sha256').update(original.subarray(at)).digest('hex'),'6b05f5fdaa191acc9e3541347c36701ed5b4b1ae4b91fea6bf0dd1f7fcf8d877','approved rotation atlas CSS');original=original.subarray(0,at);
  }
  if(name==='vc2023-professional-scouting-workspace.css'){
   const profilesAt=original.indexOf(Buffer.from('\n/* VC222_TACTICAL_PROFILES_BEGIN */'));assert.ok(profilesAt>0);
   assert.equal(crypto.createHash('sha256').update(original.subarray(profilesAt)).digest('hex'),'bd277b7b938dbdd1b9e09a9ba7a2ee347c5c6fa7272c9da93fae1c6f3641a098','approved tactical profile CSS');original=original.subarray(0,profilesAt);
   const syncAt=original.indexOf(Buffer.from('\n/* VC221_VIDEO_SYNC_BEGIN */'));assert.ok(syncAt>0);
   assert.equal(crypto.createHash('sha256').update(original.subarray(syncAt)).digest('hex'),'03ee587758a0f1781fddfb9c46101df36e79ce6a793d9ffe8b07b6585e563ebf','approved video sync CSS');original=original.subarray(0,syncAt);
   const marker=Buffer.from('\n/* VC216_MATCH_SETUP_BEGIN */'),at=original.indexOf(marker);assert.ok(at>0);
   assert.equal(crypto.createHash('sha256').update(original.subarray(at)).digest('hex'),'48a7b48bc428087a07d1f8e7e1d6bbf5759b0e225b5fa51ee58d1fe8bd39fc4d','approved Match Setup CSS');original=original.subarray(0,at);
  }
  if(name==='vc2075-video-styles-extracted.css')original=Buffer.from(require('../../test-audit/fixtures/video-workspace-visual.cjs')(original.toString('utf8')));
  if(name==='vc20241-data-volley-layout-refinement.css'){
   // V20.16.1 adds eight match-scoped design tokens. Their literal fallbacks
   // are the previous values; undo only this explicit migration for parity.
   const tokens={'gap':'5px','radius':'3px','surface':'#eaf0f7','border':'#cad8e7','video-bg':'#101e2a','control-bg':'#fff','control-text':'#22517d','control-border':'#b6cee4'};
   const block=Object.entries(tokens).map(([k,v])=>'--vc-match-'+k+':'+v+';').join('');
   const css=original.toString('utf8').split('/* VC210_ELITE_PREVIEW_BEGIN')[0];assert.ok(css.includes('#scout-match-mode{'+block));
   let restored=css.replace(block,'');let uses=0;
   restored=restored.replace(/var\(--vc-match-([a-z-]+),([^()]+)\)/g,(_,key,fallback)=>{assert.equal(fallback,tokens[key]);uses++;return fallback;});
   assert.equal(uses,12);original=Buffer.from(restored);
  }
  assert.equal(crypto.createHash('sha256').update(original).digest('hex'),baseline[name],name);
  assert.equal(sandbox.shell.filter(n=>n==='./'+name).length,1,name);
 }
});
test('root cleanup does not hide stylesheet bytes or omit initial assets',async()=>{
 const {measure}=await import('../../scripts/architecture-budget.mjs'),metrics=measure(root);
 assert.equal(metrics.rootCssBytes,0);
 assert.equal(metrics.totalStylesheetBytes,Object.values(STYLE_SOURCES).reduce((n,f)=>n+read(f).length,0));
 // V21.53.0: rules without a class in the app, or fully overridden later, were removed.
 const before=file=>Buffer.from(require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(file,read(file).toString('utf8')));
 const removed=Object.values(STYLE_SOURCES).reduce((n,f)=>n+before(f).length-read(f).length,0);assert.ok(removed>50000);
 const elite=before(STYLE_SOURCES['vc20241-data-volley-layout-refinement.css']).toString('utf8');
 const added=Buffer.byteLength(elite.slice(elite.indexOf('/* VC210_ELITE_PREVIEW_BEGIN')));
 const setup=before(STYLE_SOURCES['vc2023-professional-scouting-workspace.css']);
 const setupAt=setup.indexOf(Buffer.from('\n/* VC216_MATCH_SETUP_BEGIN */'));assert.ok(setupAt>0);
 const design=before(STYLE_SOURCES['vc2071-professional-workspaces-unified.css']);
 const delta=design.length-Buffer.byteLength(require('../../test-audit/fixtures/dv229-historical.cjs').designStyle(design.toString('utf8')));
 const retiredDelta=['vc17-workspace.css','inline-styles-03.css','inline-styles-04.css','vc2071-global-reliability-unified.css'].reduce((sum,name)=>{const actual=before(STYLE_SOURCES[name]);return sum+actual.length-Buffer.byteLength(require('../../test-audit/fixtures/dv229-historical.cjs').retiredPresentation(name,actual.toString('utf8')));},0);
 const video=before(STYLE_SOURCES['vc2075-video-styles-extracted.css']);
 const videoDelta=video.length-Buffer.byteLength(require('../../test-audit/fixtures/video-workspace-visual.cjs')(video.toString('utf8')));
 const search=before(STYLE_SOURCES['inline-styles-05.css']);
 const searchDelta=search.length-Buffer.byteLength(require('../../test-audit/fixtures/dv229-historical.cjs').activeSearchStyle(search.toString('utf8')));
 assert.equal(metrics.totalStylesheetBytes+removed,1335059+added+setup.length-setupAt+2489+delta+retiredDelta+videoDelta+searchDelta+1436+548);
});
