'use strict';
// V21.55.0: screens show plain Spanish titles, without old version numbers.
// What the buttons do is checked in a browser: tests/e2e/simple-screens.test.cjs.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const walk=dir=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);
const files=[...fs.readdirSync(root).filter(n=>/^(\d{3}-|inline-).*\.js$/.test(n)),...walk('legacy-src'),...walk('src')].filter(n=>/\.(js|part|html|ts|mjs)$/.test(n));
// Text between tags, in pages and in templates; comments are not on screen.
const texts=name=>[...read(name).replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g,'').matchAll(/<(?:small|span|h[1-6]|p|b|strong|em|title|div)\b[^<>]*>([^<>\n]{1,200})</g)].map(m=>m[1]);
test('no title shows an old version number',()=>{
 const found=files.flatMap(name=>texts(name).filter(t=>/\bV(?:\d+\.\d+|\$\{(?:[\w.]*\.)?VERSION\})/.test(t)).map(t=>name+': '+t));
 assert.deepEqual(found,[]);
});
test('section titles are in Spanish',()=>{
 const english=/PROFESSIONAL|WORKSPACE|INTELLIGENCE|PERFORMANCE CENTER|DEVELOPMENT|SEARCH PRO|TEAM MANAGEMENT|PLAYER (?:PROFILE|REPORT|DETAIL|FOCUS)/;
 const found=files.flatMap(name=>texts(name).filter(t=>english.test(t)).map(t=>name+': '+t));
 assert.deepEqual(found,[]);
});
test('Club: a saved «live» or «finished» match is shown in Spanish, any other status as saved',()=>{
 const source=read('legacy-src/workspaces/club/205-vc193192-club-desk.js.part');
 const status=vm.runInNewContext('('+source.match(/STATUS=(\{[^}]+\})/)[1]+')');
 assert.equal(status.finished,'Finalizado');assert.equal(status.live,'Sin finalizar');
 assert.doesNotMatch(source,/multiclub|\.status\s*=[^=]/);
});
