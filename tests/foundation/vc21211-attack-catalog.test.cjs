'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require('node:path').resolve(__dirname,'../../213-vc2021-scouting-speed-pro.js'),'utf8');
const plain=v=>JSON.parse(JSON.stringify(v));
function harness(blocked=false){
 const map=new Map(),window={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:k=>{if(blocked)throw Error('blocked');return map.get(k)||null;},setItem:(k,v)=>{if(blocked)throw Error('blocked');map.set(k,v);}}};
 vm.runInNewContext(source,{window});return {api:window.VC_SCOUT_SPEED_2021,map};
}
const match={id:'match-1',status:'live'},example='X5;Tenso por 4;T;4;F\nX1;Primer tiempo;Q;3;C';
test('catalog validates and canonicalizes two-character codes, type, zone and target',()=>{
 const {api}=harness();const r=api.parseCatalog(' x5 ; Tenso por 4 ; t ; 4 ; f ');assert.deepEqual(plain(r.rows),[{code:'X5',label:'Tenso por 4',type:'T',zone:'4',target:'F'}]);
 for(const c of ['X55;bad;T;4','X5;;T;4','X5;bad;Z;4','X5;bad;T;0','X5;bad;T;4;Q','AH;bad;T;4','X5;bad;T;4\nx5;other;Q;3','3X;bad;Q;3'])assert.ok(api.parseCatalog(c).error,c);
 assert.equal(api.parseCatalog('').rows.length,0);
});
test('catalogs are isolated by match and team; failed saves leave previous definitions intact',()=>{
 const {api,map}=harness();const snapshot=JSON.stringify(match);assert.ok(api.saveCatalog(match,'ours',example).rows);assert.ok(api.saveCatalog(match,'opponent','X5;Rival;H;2').rows);
 assert.equal(api.readCatalog(match,'ours').rows[0].type,'T');assert.equal(api.readCatalog(match,'opponent').rows[0].type,'H');assert.equal(api.readCatalog({id:'match-2'},'ours').rows.length,0);
 assert.ok(api.saveCatalog(match,'ours','invalid').error);assert.equal(api.readCatalog(match,'ours').rows.length,2);assert.equal(map.size,2);assert.equal(JSON.stringify(match),snapshot);
});
test('Data Volley shorthand expands with explicit team, evaluation and destination; no invented destination',()=>{
 const {api}=harness();api.saveCatalog(match,'ours',example);api.saveCatalog(match,'opponent','X5;Rival;H;2');
 for(const [input,code] of [['12X5#5D','*12AT#X545D'],['12X5#','*12AT#X54'],['*7X1+','*07AQ+X13'],['a12X5=1B','a12AH=X521B']])assert.equal(api.expandCatalogCode(input,match).code,code,input);
 assert.ok(api.expandCatalogCode('12ZZ#',match).error);assert.ok(api.expandCatalogCode('0X5#',match).error);assert.ok(api.expandCatalogCode('a12X1+',match).error);
 for(const c of ['12AH#','a7SQ+','R12A#','7A#.4>5','5SQ1.3-5','12X5'])assert.equal(api.expandCatalogCode(c,match),null,c);
});
test('storage errors do not silently create or overwrite a catalog',()=>{
 const {api}=harness(true);assert.ok(api.saveCatalog(match,'ours',example).error);assert.ok(api.expandCatalogCode('12X5#',match).error);assert.equal(api.expandCatalogCode('12AH#',match),null);
});
