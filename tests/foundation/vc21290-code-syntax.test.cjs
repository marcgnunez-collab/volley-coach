'use strict';
// V21.29.0: DV4 §4.1 code syntax (pp. 49–59).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const load=()=>import('../../src/features/scouting/engine/dv-code-syntax.mjs');
test('positions are read as in the handbook chart',async()=>{
 const {explainCode}=await load();
 const r=explainCode('a12AH#X5~45~H2S');
 assert.deepEqual(r.rows.map(x=>[x.pos,x.value]),[['1','a'],['2–3','12'],['4','A'],['5','H'],['6','#'],['7–8','X5'],['10','4'],['11','5'],['13','H'],['14','2'],['15','S']]);
 assert.deepEqual(r.warnings,[]);
 assert.equal(explainCode('5SQ=').rows[0].meaning,'Equipo local');
 assert.match(explainCode('5SQ=').rows.at(-1).meaning,/^Error/);
 assert.equal(explainCode('*07EH#~~~~~~2~~').rows.at(-1).meaning,'Dos manos');
 assert.ok(explainCode('hola').error);
});
test('values that do not fit the tables are flagged',async()=>{
 const {explainCode}=await load();
 assert.match(explainCode('9RT#').warnings[0],/scouting estándar/);
 assert.match(explainCode('3AQ-~~~~~~~~X').warnings[0],/continúa/);
 assert.deepEqual(explainCode('3AQ=~~~~~~~~A').warnings,[]);
 assert.match(explainCode('4BH#~~~~5').warnings[0],/zonas de red/);
 assert.match(explainCode('7SM#~~~2').warnings[0],/1, 6, 5, 7 o 9/);
 assert.deepEqual(explainCode('4BH/~~~~~~~~I').warnings,[]);
 assert.match(explainCode('5AH#~~~~~~~~~ABCDEF').warnings[0],/5 caracteres/);
});
test('the window offers the chart, explainer, evaluations and courts',()=>{
 const ui=fs.readFileSync('src/features/scouting/workspace/code-syntax-panel.mjs','utf8');
 for(const s of ["'Código principal'","'Código avanzado'","'Código extendido'","'Personalizado'","'Analizar un código'","'Valoraciones'","'Zonas y conos'","'Desde zona 4 / 5'"])assert.ok(ui.includes(s),s);
 const pc=fs.readFileSync('src/features/scouting/workspace/pro-console.mjs','utf8');
 assert.match(pc,/vc21290-video-syntax/);assert.match(pc,/vc21290-direct-syntax/);
});
