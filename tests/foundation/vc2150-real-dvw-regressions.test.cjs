'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../../208-vc19320-compatibility-audit.js');
const base='[3DATAVOLLEYSCOUT]\nFILEFORMAT: 2.0\n[3MATCH]\nexample\n[3TEAMS]\nH;Home\nA;Away\n[3SCOUT]\n';
const row=(code,set)=>[code,'','','','','','','',set,'','','','',''].join(';');
test('legacy single terminal NUL is accepted but embedded or repeated NUL is rejected',()=>{
 const raw=base+'*07AH#\r\n';assert.deepEqual(api.parseDVW(raw+'\0'),api.parseDVW(raw));
 assert.throws(()=>api.parseDVW(base+'*07A\0H#'),/binario/);assert.throws(()=>api.parseDVW(raw+'\0\0'),/binario/);
});
test('substitutions retain explicit side and jerseys, not contacts',()=>{
 for(const [code,side] of [['*c02:10','home'],['ac02:10','away']]){const r=api.parseDVWCode(code);assert.equal(r.kind,'administrative');assert.equal(r.event,'substitution');assert.equal(r.side,side);assert.equal(r.outPlayer,2);assert.equal(r.inPlayer,10);assert.equal(r.player,null);}
 for(const code of ['*c00:10','ac02:02','ac02:xx'])assert.equal(api.parseDVWCode(code).kind,'unknown');
});
test('unattributed effects are neither player contacts nor explicit score events; V21.47 «$$» skills are contacts with no dorsal',()=>{
 const p=api.parseDVW(base+['*$$&H=','a$$&H#','*$$BH#','*p01:00'].join('\n'));
 assert.equal(p.records[0].event,'unattributed-point-effect');assert.equal(p.records[0].player,null);assert.equal(p.records[1].side,'away');assert.equal(p.records[2].kind,'contact');assert.equal(p.records[2].player,null);assert.equal(p.records[2].unknownPlayer,true);assert.equal(api.summarizeDVW(p).counts.contact,1);assert.equal(api.summarizeDVW(p).counts.point,1);
});
test('end marker uses its own set, not the next-set column',()=>{
 const p=api.parseDVW(base+[row('*07AH#',4),row('*p25:20',4),row('**4set',5)].join('\n'));const d=api.dvwDetails(p);
 assert.deepEqual(d.sets.map(s=>s.set),[4]);assert.equal(d.records.at(-1).set,4);assert.equal(d.records.at(-1).raw.split(';')[8],'5');assert.deepEqual(d.sets[0].lastExplicitScore,{home:25,away:20});assert.equal(d.segments.length,1);
});
