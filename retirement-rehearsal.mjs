/* V20.7.31: repeatable isolated rehearsal. NEVER deletes source-tree assets.
 * A passing test suite is not permission for a production retirement: PWA,
 * video/Delay/Live and rollback still require real-device validation. */
import {cpSync,existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const source=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const metadata=JSON.parse(readFileSync(path.join(source,'scripts/retained-legacy-assets.json'),'utf8'));
if(metadata.policy!=='KEEP_UNTIL_MIGRATION_FINISHED')throw Error('Retirement protection policy is missing');
const candidates=metadata.groups.flatMap(group=>group.files);
if(candidates.length!==101||new Set(candidates).size!==101||
 candidates.some(name=>path.basename(name)!==name||!/^[\w.-]+$/.test(name)))
 throw Error('Unexpected retirement manifest; no rehearsal performed');
const found=candidates.filter(name=>existsSync(path.join(source,name)));
if(found.length!==78||found.some(name=>!statSync(path.join(source,name)).isFile()))
 throw Error('Source does not contain the 78 protected originals');

const sandbox=mkdtempSync(path.join(tmpdir(),'volley-retirement-'));
const clone=path.join(sandbox,'project');
const env={...process.env,VC_RETIREMENT_SIMULATION:'1'};
let success=false;
try{
 cpSync(source,clone,{recursive:true});
 for(const name of found){
  if(!existsSync(path.join(clone,name)))throw Error('Missing copied original '+name);
  unlinkSync(path.join(clone,name));
 }
 if(candidates.some(name=>existsSync(path.join(clone,name))))
  throw Error('The sandbox still has retirement candidates');
 console.log('RETIREMENT SANDBOX: 78 historical files removed from the disposable clone only.');
 execFileSync('npm',['run','test:foundation'],{cwd:clone,env,stdio:'inherit'});
 const audits=readdirSync(path.join(clone,'test-audit'))
  .filter(name=>name.endsWith('.test.cjs')).sort()
  .map(name=>path.join('test-audit',name));
 execFileSync(process.execPath,['--test',...audits],{cwd:clone,env,stdio:'inherit'});
 success=true;
}finally{
 if(path.dirname(clone)!==sandbox||!path.basename(sandbox).startsWith('volley-retirement-'))
  throw Error('Refusing to clean an unexpected temporary directory');
 rmSync(sandbox,{recursive:true,force:true});
 if(found.some(name=>!existsSync(path.join(source,name))))
  throw Error('Safety alert: a protected source asset is missing');
 console.log('SOURCE TREE: 78 originals intact. Temporary rehearsal removed.');
}
if(success)console.log('RETIREMENT REHEARSAL PASS: compatibility verified; deletion still NOT authorized.');
