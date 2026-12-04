/* V20.7.47: JSON is the canonical editable source; classic boot data is generated.
 * --check (default) is read-only. --write explicitly refreshes the derived file.
 * No club data, database or saved state is accessed. */
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {GROUP_COUNTS} from './verify-training-catalog-json.mjs';
const ROOT=dirname(fileURLToPath(new URL('../package.json',import.meta.url)));
const HEADER='/* V20.7.6 · Literal training catalog, loaded synchronously before the training core.\n * No setters, IndexedDB, Supabase or app writers live here. */\n';
export function renderClassicTrainingCatalog(value){
 assert.ok(value&&value.schema==='vc-training-catalog/1'&&value.groups,'Invalid training catalog schema');
 assert.deepEqual(Object.keys(value.groups),Object.keys(GROUP_COUNTS),'Invalid group names or order');
 return HEADER+Object.entries(GROUP_COUNTS).map(([name,count])=>{
  const rows=value.groups[name];
  assert.ok(Array.isArray(rows)&&rows.length===count&&rows.every(row=>row&&typeof row==='object'&&!Array.isArray(row)),`Invalid catalog group: ${name}`);
  return `const ${name}=${JSON.stringify(rows)};\n`;
 }).join('');
}
export function generateTrainingCatalog(root=ROOT,write=false){
 const value=JSON.parse(readFileSync(join(root,'src/features/training/data/training-catalog.json'),'utf8'));
 const expected=renderClassicTrainingCatalog(value);
 const target=join(root,'vc2076-training-catalog-data.js');
 if(write)writeFileSync(target,expected,'utf8');
 else assert.equal(readFileSync(target,'utf8'),expected,'Classic catalog is out of sync. Run node scripts/generate-training-catalog.mjs --write and review the diff.');
 return {groups:Object.keys(GROUP_COUNTS).length,bytes:Buffer.byteLength(expected)};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const args=process.argv.slice(2);
 if(args.length>1||args.some(a=>a!=='--check'&&a!=='--write'))throw Error('Use --check or --write');
 const result=generateTrainingCatalog(ROOT,args[0]==='--write');
 console.log(`Canonical training catalog OK: ${result.groups} groups, ${result.bytes} bytes`);
}
