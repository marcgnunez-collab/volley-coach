'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const postcss=require('postcss');
const {gzipSync}=require('node:zlib');
const root=path.resolve(__dirname,'../..');
const {STYLE_SOURCES,canonicalSourcePath,CANONICAL_ASSET_SOURCES}=require('../../scripts/publication-policy.mjs');
const {compactStylesheet,readPublishedCanonicalAsset}=require('../../scripts/compact-stylesheet.mjs');
const {CLASSIC_BUILD_SOURCES}=require('../../scripts/build-classic-assets.mjs');

// A separate, read-only verifier: output must be an ordered subsequence of the
// original declaration/at-rule stream. Only earlier identical declarations
// in the same selector/conditional context may be absent. No changed values.
function stream(css){
 const result=[];
 function walk(container,context='',safe=true,selector=''){
  let ordinal=0;
  for(const node of container.nodes??[]){
   if(node.type==='comment')continue;
   if(node.type==='atrule'){
    const next=context+'/'+(++ordinal)+':'+node.name+':'+node.params;
    result.push({key:JSON.stringify(['at-start',next,node.raws.params?.raw??null]),eligible:false});
    if(node.nodes)walk(node,next,safe&&['media','supports','container'].includes(node.name.toLowerCase()),'');
    result.push({key:JSON.stringify(['at-end',next]),eligible:false});
   }else if(node.type==='rule'){
    const sel=JSON.stringify([node.selector,node.raws.selector?.raw??null]);
    const plain=node.nodes.length>0&&node.nodes.every(n=>n.type==='decl');
    if(plain)walk(node,context,safe,sel);
    else{
     // Preserve nested/empty rules and rules containing comments verbatim as
     // an ordered declaration structure; they are not candidates for pruning.
     result.push({key:JSON.stringify(['rule-start',context,sel]),eligible:false});
     walk(node,context,false,sel);
     result.push({key:JSON.stringify(['rule-end',context,sel]),eligible:false});
    }
   }else if(node.type==='decl'){
    const key=JSON.stringify(['declaration',context,selector,node.prop,node.raws.value?.raw??node.value,node.important===true,node.raws.important??null,node.prop.startsWith('--')?node.raws.between:null]);
    result.push({key,eligible:safe&&!!selector&&/^[a-zA-Z][\w-]*$/.test(node.prop)&&!node.raws.before?.trim()&&/^\s*:\s*$/.test(node.raws.between??':')});
   }else throw Error('Unhandled CSS node '+node.type);
  }
 }
 walk(postcss.parse(css));return result;
}
function verifySubsequence(source,output,name){
 const original=stream(source),actual=stream(output),later=new Set();let i=actual.length-1;
 for(let j=original.length-1;j>=0;j--){const item=original[j];if(i>=0&&item.key===actual[i].key){later.add(item.key);i--;continue;}
  assert.ok(item.eligible&&later.has(item.key),name+': lost or changed CSS '+item.key.slice(0,200));
 }
 assert.equal(i,-1,name+': added or reordered CSS');
}

test('all 35 published CSS files preserve the ordered cascade and reduce actual payload',()=>{
 let sourceBytes=0,publishedBytes=0,sourceGzip=0,publishedGzip=0,duplicates=0;
 for(const [name,file] of Object.entries(STYLE_SOURCES)){
  const original=fs.readFileSync(path.join(root,file),'utf8'),result=compactStylesheet(original,name);
  verifySubsequence(original,result.css,name);
  assert.equal(compactStylesheet(original,name).css,result.css,'deterministic '+name);
  assert.equal(readPublishedCanonicalAsset(root,name).toString('utf8'),result.css);
  assert.ok(result.publishedBytes<=result.sourceBytes,name);
  sourceBytes+=result.sourceBytes;publishedBytes+=result.publishedBytes;
  sourceGzip+=gzipSync(original).length;publishedGzip+=gzipSync(result.css).length;
  duplicates+=result.stats.duplicateDeclarations;
 }
 assert.ok(sourceBytes-publishedBytes>=20000,{sourceBytes,publishedBytes});
 assert.ok(sourceGzip-publishedGzip>=10000,{sourceGzip,publishedGzip});
 assert.ok(duplicates>=50,duplicates);
 assert.equal(Object.keys(STYLE_SOURCES).length,35);
});
test('compaction retains fallbacks, importance, custom values, comments within declarations, keyframes and conditional boundaries',()=>{
 const source=`/*! copyright */\n/* removable note */\n.a { color:red; color:red; color:blue!important; display:-webkit-box; display:flex; --spaced:  a  b; background:url("data:image/svg+xml;foo,bar"); content:"/* literal */"; }\n@media (min-width: 700px) { .a { color:green; } }\n.a { color:red; }\n@keyframes test { from { opacity:0; } from { opacity:0; } to { opacity:1; } }\n@layer test { .a { color:orange; } .a { color:orange; } }\n.b { color:/* keep */ red; }`;
 const result=compactStylesheet(source);
 verifySubsequence(source,result.css,'synthetic');
 assert.equal(result.stats.duplicateDeclarations,2);
 assert.match(result.css,/copyright/);assert.doesNotMatch(result.css,/removable note/);
 assert.match(result.css,/color:blue!important/);assert.match(result.css,/display:-webkit-box;display:flex/);
 assert.match(result.css,/--spaced:  a  b/);assert.match(result.css,/data:image\/svg\+xml;foo,bar/);
 assert.match(result.css,/\/\* literal \*\//);assert.match(result.css,/\/\* keep \*\//);
 assert.equal((result.css.match(/opacity:0/g)||[]).length,2);
 assert.equal((result.css.match(/color:orange/g)||[]).length,2);
 assert.throws(()=>compactStylesheet('.a { color:red;'),/Unclosed block/);
});
test('one canonical source resolver covers published CSS, lazy files, build-only classic and ordinary assets',()=>{
 for(const [name,source] of Object.entries(CANONICAL_ASSET_SOURCES)){
  assert.equal(canonicalSourcePath(name,CLASSIC_BUILD_SOURCES),source);assert.ok(fs.existsSync(path.join(root,source)),name);
 }
 for(const [name,source] of Object.entries(CLASSIC_BUILD_SOURCES))assert.equal(canonicalSourcePath(name,CLASSIC_BUILD_SOURCES),source);
 assert.equal(canonicalSourcePath('index.html',CLASSIC_BUILD_SOURCES),'index.html');
 assert.equal(canonicalSourcePath('toString',CLASSIC_BUILD_SOURCES),'toString');
});
