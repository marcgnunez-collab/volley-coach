'use strict';
/* V21.27.0 · Los atajos para clubes grandes deben dar el mismo resultado. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const speed=require('../../237-vc2127-large-club-speed.js');
const native=(()=>{
 const text=fs.readFileSync(path.join(root,'legacy-src/training/02-local-storage-and-club-model.js.part'),'utf8'),scope={TextEncoder,TextDecoder,btoa,atob};
 vm.runInNewContext(text.slice(text.indexOf('const VC1531_PACK_PREFIX'),text.indexOf('function vc1531ReadState'))+';this.pack=vc1531Pack;this.unpack=vc1531Unpack;',scope);
 return scope;
})();
const match=(over={})=>({id:7,opponent:'Rival',sets:[{number:1,rallies:Array.from({length:400},(_,i)=>({id:i,winner:'us',note:'texto de relleno para superar el tamaño mínimo del atajo, rally '+i+' '+'x'.repeat(120)}))}],...over});

test('el compresor rápido produce los mismos bytes que V15.3.1 y se lee igual',()=>{
 let seed=11;const random=()=>(seed=Math.imul(seed,1103515245)+12345>>>0)/2**32;
 const samples=['','a','aaaaaaaaaaaa','Ñandú 🏐 é','{}'];
 for(let k=0;k<40;k++)samples.push(Array.from({length:Math.floor(random()*2000)},()=>String.fromCodePoint(32+Math.floor(random()*(k%2?6:500)))).join(''));
 // Supera las 65.536 entradas del diccionario.
 samples.push(JSON.stringify(Array.from({length:12000},(_,i)=>({id:i,x:Math.sin(i),name:'Jugadora ñ '+i%14}))));
 for(const raw of samples){const packed=speed.pack(raw);assert.equal(packed,native.pack(raw));assert.equal(native.unpack(packed),raw);}
});
test('un partido ya normalizado se reutiliza; cualquier cambio vuelve a normalizarse',()=>{
 let calls=0;const normalize=m=>{calls++;return {...JSON.parse(JSON.stringify(m)),version:2};};
 const reuse=speed.skipKnown();
 const first=reuse(match(),normalize);assert.equal(calls,1);assert.equal(first.version,2);
 reuse(first,normalize);assert.equal(calls,2);
 const again=reuse(first,normalize);assert.equal(calls,2);
 assert.deepEqual(again,first);assert.notEqual(again,first);assert.notEqual(again.sets,first.sets);
 const edited=JSON.parse(JSON.stringify(first));edited.sets[0].rallies[3].winner='opponent';
 assert.equal(reuse(edited,normalize).sets[0].rallies[3].winner,'opponent');assert.equal(calls,3);
});
test('no se reutiliza nada mientras la aplicación se está cargando',()=>{
 let calls=0;const reuse=speed.skipKnown({ready:()=>false}),normalize=m=>{calls++;return m;};
 for(let i=0;i<3;i++)reuse(match(),normalize);assert.equal(calls,3);
});
test('solo se omite un guardado idéntico que sigue en su sitio',()=>{
 const store=new Map();let writes=0;
 const write=speed.skipRepeated((key,raw)=>{writes++;store.set(key,'P'+raw);return 'compacto';},{read:key=>store.get(key)});
 const raw=(time,value)=>JSON.stringify({bibliotecaUpdatedAt:time,value,fill:'y'.repeat(70000)});
 assert.equal(write('k',raw('10:00',1)),'compacto');assert.equal(write('k',raw('10:01',1)),'compacto');assert.equal(writes,1);
 write('k',raw('10:02',2));assert.equal(writes,2);
 store.set('k','otra pestaña');write('k',raw('10:03',2));assert.equal(writes,3);
 const failing=speed.skipRepeated(()=>{throw Error('lleno');},{read:()=>null});
 assert.throws(()=>failing('k',raw('1',1)),/lleno/);
});
test('en formato normal se guarda siempre, como antes',()=>{
 let writes=0;const write=speed.skipRepeated(()=>{writes++;return 'normal';},{read:()=>'x'});
 for(let i=0;i<3;i++)write('k','z'.repeat(70000));assert.equal(writes,3);
});
