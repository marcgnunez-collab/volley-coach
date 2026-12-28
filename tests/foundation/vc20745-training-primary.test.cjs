'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createContext,runInContext}=require('node:vm');
const path=require('node:path');
const native=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),'002-core-training-v150-monolithic.js');
const start=native.indexOf('function filtrarEjercicios(){');
const end=native.indexOf('\nfunction reiniciarSesionActual(',start);
assert.ok(start>=0&&end>start,'training filter is present');
const source=native.slice(start,end);
const fixtures=[
 {id:1,nombre:'Recepción 6x6',descripcion:'Partido',objetivo:'K1',fundamentos:['Recepción'],nivel:'Avanzado',escuela:'Propia',favorito:true,tipo:'Juego',material:'Balones',sector:'t'},
 {id:2,nombre:'Ataque rápido',descripcion:'Tempo',objetivo:'Central',fundamentos:['Ataque'],nivel:'Intermedio',escuela:'Italia',favorito:false,tipo:'Analítico',material:'Red',sector:'r'},
 {id:3,nombre:'Defensa y control',descripcion:'Técnica',objetivo:'Baja',fundamentos:['Defensa','Control'],nivel:'Intermedio',escuela:'Propia',favorito:true,tipo:'',material:'Conos',sector:'t'},
];
function execute(bridge,search='recep'){
 const rendered=[];
 const elements={buscar:{value:search},escuela:{value:''},nivel:{value:''},tipo:{value:''},favoritos:{value:''},'contenedor-principal':{innerHTML:''}};
 const ctx={baseDeDatos:fixtures,$:id=>elements[id],renderConteoBiblioteca(){},actualizarEtiquetaFundamentosFiltro(){},getFundamentosFiltro(){return []},seccionDestinoSesion:null,normalizarFundamentos:e=>e.fundamentos,coincideFiltroSeccionDestino:e=>e.sector==='t',renderizar(rows){rendered.push(Array.from(rows));},window:{VC_TRAINING_FILTER_20744:bridge}};
 createContext(ctx);runInContext(source+'\nfiltrarEjercicios();',ctx,{timeout:1000});
 return {rendered,elements};
}
function validBridge(filter){return {VERSION:'20.7.44',pureOnly:true,filter,noteFailure(){this.failures=(this.failures||0)+1;}}}
test('typed library filter is the primary computation, not a second shadow pass',()=>{
 let calls=0;
 const bridge=validBridge((rows,filters)=>{calls++;assert.equal(filters.query,'recep');return [rows[1],rows[2]];});
 const r=execute(bridge);
 assert.equal(calls,1);
 assert.deepEqual(r.rendered[0].map(x=>x.id),[2,3], 'typed result is authoritative when available');
 assert.equal(bridge.failures,undefined);
});
test('missing typed bridge retains exact native filtering for classic/offline builds',()=>{
 const r=execute(undefined);
 assert.deepEqual(r.rendered[0].map(x=>x.id),[1]);
});
test('exception or non-array return cannot prevent native training-library recovery',()=>{
 const broken=validBridge(()=>{throw Error('test failure');});
 assert.deepEqual(execute(broken).rendered[0].map(x=>x.id),[1]);
 assert.equal(broken.failures,1);
 const invalid=validBridge(()=>null);
 assert.deepEqual(execute(invalid).rendered[0].map(x=>x.id),[1]);
 assert.equal(invalid.failures,1);
});
test('filtering is read-only and has no access to storage writers',()=>{
 const snapshot=JSON.stringify(fixtures);
 execute(validBridge(rows=>rows));
 assert.equal(JSON.stringify(fixtures),snapshot);
 assert.doesNotMatch(source,/\b(?:indexedDB|supabase|localStorage|fetch|guardarEstadoLocalSinCloud|save\s*\()\b/i);
});
