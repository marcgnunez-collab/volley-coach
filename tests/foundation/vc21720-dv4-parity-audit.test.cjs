'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=n=>fs.readFileSync(path.join(root,`docs/parity/dv4-functional-${n}.csv`),'utf8');
const api=()=>import('../../scripts/audit-dv4-parity.mjs');
test('CSV preserves quoted semicolons, escaped quotes, BOM and multiline fields',async()=>{
 const {parseLedger}=await api();assert.deepEqual(parseLedger('\uFEFFa;b\r\n"x;y";"a""b\nnext"\r\n'),[['a','b'],['x;y','a"b\nnext']]);
 for(const source of ['a;"unterminated','"a"text;b','a"b;c'])assert.throws(()=>parseLedger(source));
});
test('all 135 baseline identities survive, and no DV4 equivalence is certified by source tests alone',async()=>{
 const {auditParity}=await api(),r=auditParity(root);assert.deepEqual(r.errors,[]);assert.equal(r.total,135);assert.equal(r.certifiedEquivalent,0);assert.equal(Object.values(r.counts).reduce((a,b)=>a+b,0),135);assert.equal(r.items.find(x=>x.id==='DV4-029').lastDelivery,'V21.7.17');assert.equal(r.items.find(x=>x.id==='DV4-079').lastDelivery,'V21.7.17');
});
test('gate rejects a shifted field, duplicate ID, changed identity and unsupported equivalence claim',async()=>{
 const {inspectParity}=await api(),base=read('baseline'),tracker=read('tracker');
 for(const [text,pattern] of [
  [tracker.replace('V21.7.17;vc21717','V21.7.17;unexpected;vc21717'),/expected 11 fields/],
  [tracker.replace('DV4-002;','DV4-001;'),/duplicate DV4-001/],
  [tracker.replace('Inicio y selección de temporada','Different function'),/Changed baseline identity/],
  [tracker.replace(';Pendiente;V21.7.7',';Validada;V21.7.7'),/Unverified equivalence claim/],
  [tracker.replace(';Base localizada;',';Terminada;'),/Unrecognized status/]
 ])assert.match(inspectParity(base,text).errors.join('\n'),pattern);
});
