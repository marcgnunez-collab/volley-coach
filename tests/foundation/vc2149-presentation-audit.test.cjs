'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),postcss=require('postcss');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const {STYLE_SOURCES}=require('../../scripts/publication-policy.mjs');
const {readIndexHtml}=require('../../scripts/html-source.mjs');
const {retiredPresentation}=require('../../test-audit/fixtures/dv229-historical.cjs');
const retired=/\.(?:vc17-subnav|vc17-chevron|vc1850-court|vc1851-hero-art)(?![\w-])/;
test('all 35 canonical styles parse and no longer contain the retired selectors',()=>{
 assert.equal(Object.keys(STYLE_SOURCES).length,35);
 for(const [name,file] of Object.entries(STYLE_SOURCES))postcss.parse(read(file),{from:file}).walkRules(rule=>assert.doesNotMatch(rule.selector,retired,name));
});
test('decorative assets are absent from the published home/match bundle; all original actions and IDs remain',async()=>{
 const cases=['dashboard/164-vc1850-home-dashboard.js','match/165-vc1851-match-center-pro.js'];
 for(const name of cases){const s=read('legacy-src/workspaces/'+name+'.part');const old=retiredPresentation(path.basename(name),s);const re=/<div class="(?:vc1850-court|vc1851-hero-art)" aria-hidden="true"><img src="data:image\/webp;base64,[A-Za-z0-9+/=]+" alt="" loading="lazy" decoding="async"><\/div>/g;
  assert.equal([...old.matchAll(re)].length,1);assert.equal(old.replace(re,'<!-- VC2149 retired decorative artwork -->'),s);assert.doesNotMatch(s,re);
 }
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');const bundle=renderClassicAsset(root,'166-vc1860-training-planner.js').toString('utf8');assert.doesNotMatch(bundle,/class="(?:vc1850-court|vc1851-hero-art)"/);assert.equal((bundle.match(/VC2149 retired decorative artwork/g)||[]).length,2);
});
test('all canonical work areas resolve to actual native view IDs, without duplicate destinations',()=>{
 const {GROUPS}=require('../../legacy-src/workspaces/app/170-vc1900-unified-workflow.js.part');const html=readIndexHtml(root);const destinations=GROUPS.flatMap(g=>g.items.length?g.items.map(i=>i[0]):[g.defaultView]);
 assert.equal(GROUPS.length,8);assert.equal(destinations.length,19);assert.equal(new Set(destinations).size,19);
 for(const id of destinations){const matches=[...html.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)].filter(m=>new RegExp('\\bid="'+id+'"').test(m[0])&&/\bclass="[^"]*\bview\b/.test(m[0]));assert.equal(matches.length,1,id+' native view');}
});
test('shared palette meets 4.5:1 for normal text on intended surfaces',()=>{
 const css=read(STYLE_SOURCES['vc2071-professional-workspaces-unified.css']);const tokens=Object.fromEntries([...css.matchAll(/--vc-ui-([\w-]+):\s*(#[\da-f]{6});/g)].map(m=>[m[1],m[2]]));
 function lum(hex){assert.match(hex,/^#[a-f0-9]{6}$/);const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;}
 for(const [fg,bg] of [['ink','bg'],['ink','surface'],['muted','surface'],['muted','bg'],['blue','surface'],['surface','blue'],['surface','navy'],['success','surface'],['danger','surface'],['warning','surface']]){const [a,b]=[lum(tokens[fg]),lum(tokens[bg])].sort((a,b)=>b-a);assert.ok((a+.05)/(b+.05)>=4.5,fg+' / '+bg);}
});
