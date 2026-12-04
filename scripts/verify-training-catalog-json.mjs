/* V20.7.42: verifies canonical JSON against the untouched classic catalog.
 * Does not write or alter existing club data. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import assert from 'node:assert/strict';
const ROOT=dirname(fileURLToPath(new URL('../package.json',import.meta.url)));
export const GROUP_COUNTS=Object.freeze({
 defaults:379,EJERCICIOS_PROPIOS_183:158,EJERCICIOS_PROPIOS_287_NUEVOS:215,
 LIMPIEZA_RECEPCION_V1:44,LIMPIEZA_COLOCACION_V1:22,
 LIMPIEZA_ATAQUE_V1:14,LIMPIEZA_DEFENSA_BLOQUEO_V1:14
});
export function verifyTrainingCatalog(root=ROOT){
 const json=JSON.parse(readFileSync(join(root,'src/features/training/data/training-catalog.json'),'utf8'));
 assert.equal(json.schema,'vc-training-catalog/1');
 assert.deepEqual(Object.keys(json.groups),Object.keys(GROUP_COUNTS));
 const classic=readFileSync(join(root,'vc2076-training-catalog-data.js'),'utf8');
 const lines=classic.split(/\r?\n/).filter(line=>line.startsWith('const '));
 assert.equal(lines.length,7);
 for(const [index,name] of Object.keys(GROUP_COUNTS).entries()){
  const matched=lines[index].match(/^const ([A-Za-z_][A-Za-z_0-9]*)=(\[.*\]);$/);
  assert.ok(matched,`Missing classic declaration at ${index}`);
  assert.equal(matched[1],name);
  const data=json.groups[name];
  assert.equal(Array.isArray(data),true,name);
  assert.equal(data.length,GROUP_COUNTS[name],name);
  assert.ok(data.every(value=>value&&!Array.isArray(value)&&typeof value==='object'),name);
  // The canonical data is the exact same values and insertion order, not a
  // lossy merge or a renumbered set of player-created exercise IDs.
  assert.equal(JSON.stringify(data),matched[2],`${name}: differs from stable legacy data`);
 }
 return {groups:lines.length,records:Object.values(GROUP_COUNTS).reduce((a,b)=>a+b,0)};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const result=verifyTrainingCatalog();
 console.log(`Training catalog JSON OK: ${result.groups} groups, ${result.records} records`);
}
