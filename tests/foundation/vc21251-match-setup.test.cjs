'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const colors=()=>import('../../src/features/scouting/workspace/match-setup-colors.mjs');
const roster=()=>import('../../src/features/scouting/workspace/match-setup-validation.mjs');
test('color defaults and custom colors remain canonical; invalid persisted colors are safe',async()=>{
 const {matchColorValues,MATCH_COLORS}=await colors();
 assert.deepEqual(matchColorValues(null),{oursColor:'#101580',opponentColor:'#dd141c'});
 assert.deepEqual(matchColorValues({oursColor:'#00AA88',opponentColor:'url(bad)'}),{oursColor:'#00aa88',opponentColor:'#dd141c'});
 assert.equal(new Set(MATCH_COLORS.map(row=>row[1])).size,MATCH_COLORS.length);
});
test('only a synchronous explicit color confirmation permits a single native creation',async()=>{
 const {createColorApproval}=await colors(),gate=createColorApproval();
 assert.equal(gate.take(),false);
 assert.deepEqual(gate.run(()=>[gate.take(),gate.take()]),[true,false]);
 assert.equal(gate.take(),false);
 assert.throws(()=>gate.run(()=>{throw Error('writer rejected');}),/writer rejected/);
 assert.equal(gate.take(),false);
 gate.run(()=>gate.clear());assert.equal(gate.take(),false);
});
test('a roster accepts each side independently without imposing the lineup rules',async()=>{
 const {validateMatchRoster}=await roster(),own=[{id:101,number:'01',first:'Local'}];
 const value={ours:own,opponent:[{number:'1',first:'Rival'}]};
 const before=JSON.stringify(value);
 assert.equal(validateMatchRoster(value,[{id:101}]),'');
 assert.equal(JSON.stringify(value),before);
 assert.equal(validateMatchRoster({ours:[],opponent:[]},[]),'');
});
test('invalid numbers, duplicate shirts, duplicate identities and missing own players are rejected',async()=>{
 const {validateMatchRoster}=await roster(),p={id:101,number:'01',first:'Local'},ids=[{id:101},{id:102}];
 const check=(ours,opponent=[])=>validateMatchRoster({ours,opponent},ids);
 assert.match(check([p,{...p,id:102,number:'1'}]),/duplicado/);
 assert.match(check([p,{...p,number:'2'}]),/repetido/);
 assert.match(check([{...p,id:999}]),/base de datos/);
 assert.match(check([p],[{number:'0',first:'Rival'}]),/dorsal inválido/);
 assert.match(check([p],[{number:'3',first:' '}]),/falta el nombre/);
 assert.match(check([p],[{number:'4',first:'Uno'},{number:'04',first:'Dos'}]),/duplicado/);
});
