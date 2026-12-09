'use strict';
/* V20.7.37 · index.html ya no embebe CSS: protege el resultado de la extracción. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {cascade}=require('../../test-audit/inline-css.cjs');
const root=require('node:path').resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const CRITICAL=['vc59-startup-style','v118-first-paint-style'];

test('index.html only keeps the two critical first-paint styles inline',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 const ids=[...html.matchAll(/<style\b([^>]*)>/g)].map(m=>(m[1].match(/\bid="([^"]+)"/)||[])[1]);
 assert.deepEqual(ids,CRITICAL,'No añadas CSS inline a index.html: crea o amplía una hoja .css');
});

test('every extracted stylesheet exists, is linked in order and is precached offline',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),sw=read('service-worker.js');
 const files=Object.keys(require('../../scripts/publication-policy.mjs').STYLE_SOURCES).filter(f=>/^inline-styles-\d+\.css$/.test(f)).sort();
 assert.ok(files.length>=1);
 // V21.4.9 adds an optional UI cache revision to the existing extraction version.
 const linked=[...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="\.\/(inline-styles-\d+\.css)\?v=[\d.]+(?:&amp;ui=[\d.]+)?"/g)].map(m=>m[1]);
 assert.deepEqual(linked,files,'las hojas deben enlazarse todas y en orden numérico');
 for(const f of files)assert.ok(fs.existsSync(path.join(root,require('../../scripts/publication-policy.mjs').STYLE_SOURCES[f])),f);
 for(const f of files)assert.ok(sw.includes(`'./${f}'`),f+' debe estar en el precaché del service worker');
});

test('extracted blocks keep unique ids and a stable cascade',()=>{
 const c=cascade();
 assert.equal(new Set(c.order).size,c.order.length,'ids de estilo duplicados');
 assert.deepEqual(c.order.slice(0,2),CRITICAL);
 assert.ok(c.order.length>=160);
 for(const id of c.order)assert.ok(c.css[id].trim().length>0,id+' está vacío');
});

test('no extracted stylesheet is served from a subfolder (published URLs remain stable)',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 assert.doesNotMatch(html,/href="\.\/[^"/]+\/inline-styles-/);
});
