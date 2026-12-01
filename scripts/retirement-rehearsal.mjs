/* Isolated retirement/rollback rehearsal. NEVER removes the checked-out tree.
 * V20.7.35 clean source is independently recoverable from V20.7.34 COMPLETE. */
import {cpSync,existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,unlinkSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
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
const staged=metadata.retirementPhase==='STAGED_CLEAN_SOURCE';
const ledger=staged?metadata.rollbackSha256||{}:{};
const recoveredNames=staged?Object.keys(ledger):found;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
if(!(staged?[0,78]:[78]).includes(found.length)||
 found.some(name=>!statSync(path.join(source,name)).isFile())||
 (staged&&(recoveredNames.length!==78||recoveredNames.some(name=>!candidates.includes(name)))))
 throw Error('Retirement state or immutable 78-file rollback ledger is inconsistent');
if(staged)for(const name of found)
 if(digest(readFileSync(path.join(source,name)))!==ledger[name])
  throw Error('Protected source file differs from frozen rollback ledger: '+name);

// Optional proof that a separately stored COMPLETE ZIP can restore the exact
// original bytes. No archive is ever unpacked into the user's source tree.
const options=process.argv.slice(2);
if(options.length>1||options.some(value=>!value.startsWith('--rollback-zip=')))
 throw Error('Usage: npm run audit:retirement:simulate -- --rollback-zip=/absolute/COMPLETE.zip');
let rollback=null;
if(options.length){
 rollback=path.resolve(options[0].slice('--rollback-zip='.length));
 const archiveMatch=path.basename(rollback).match(/^Volley_Coach_V(\d+\.\d+\.\d+)_COMPLETO\.zip$/);
 if(!archiveMatch||(staged&&archiveMatch[1]!==metadata.rollbackSourceVersion)||
  !existsSync(rollback)||!statSync(rollback).isFile())
  throw Error('Rollback must be the independently saved pre-retirement COMPLETE ZIP');
 // CRC-check the entire archive, not just the assets recovered below.
 execFileSync('unzip',['-tqq',rollback],{stdio:'pipe'});
 const entries=execFileSync('unzip',['-Z','-1',rollback],{encoding:'utf8'}).trim().split('\n');
 const unique=new Set(entries);
 if(entries.length<600||unique.size!==entries.length||
  entries.some(name=>name.startsWith('/')||name.split('/').includes('..'))||
  ['index.html','service-worker.js','package.json','manifest.webmanifest'].some(name=>!unique.has(name))||
  recoveredNames.some(name=>!unique.has(name)))
  throw Error('Incomplete or unsafe rollback archive; no files removed');
 for(const name of recoveredNames){
  const inZip=execFileSync('unzip',['-p',rollback,name],{maxBuffer:16*1024*1024});
  const expected=staged?ledger[name]:digest(readFileSync(path.join(source,name)));
  if(digest(inZip)!==expected)
   throw Error('Independent rollback bytes differ from source: '+name);
 }
 console.log('ROLLBACK ARCHIVE: full CRC and all 78 original SHA-256 values verified.');
}

const sandbox=mkdtempSync(path.join(tmpdir(),'volley-retirement-'));
const clone=path.join(sandbox,'project');
const env={...process.env};
if(found.length)env.VC_RETIREMENT_SIMULATION='1';
else delete env.VC_RETIREMENT_SIMULATION;
let success=false;
try{
 cpSync(source,clone,{recursive:true});
 for(const name of found){
  if(!existsSync(path.join(clone,name)))throw Error('Missing copied original '+name);
  unlinkSync(path.join(clone,name));
 }
 if(candidates.some(name=>existsSync(path.join(clone,name))))
  throw Error('The sandbox still has retirement candidates');
 console.log('RETIREMENT SANDBOX: '+found.length+' files removed from the disposable clone only; 78 absent total.');
 execFileSync('npm',['run','test:foundation'],{cwd:clone,env,stdio:'inherit'});
 const audits=readdirSync(path.join(clone,'test-audit'))
  .filter(name=>name.endsWith('.test.cjs')).sort()
  .map(name=>path.join('test-audit',name));
 execFileSync(process.execPath,['--test',...audits],{cwd:clone,env,stdio:'inherit'});
 if(rollback){
  for(const name of recoveredNames){
   const original=execFileSync('unzip',['-p',rollback,name],{maxBuffer:16*1024*1024});
   writeFileSync(path.join(clone,name),original);
   const expected=staged?ledger[name]:digest(readFileSync(path.join(source,name)));
   if(digest(readFileSync(path.join(clone,name)))!==expected)
    throw Error('Restored file differs from original: '+name);
  }
  const realEnv={...process.env};
  delete realEnv.VC_RETIREMENT_SIMULATION;
  console.log('ROLLBACK RESTORED: all 78 historical files recovered inside the disposable clone.');
  execFileSync('npm',['run','test:foundation'],{cwd:clone,env:realEnv,stdio:'inherit'});
  execFileSync(process.execPath,['--test',...audits],{cwd:clone,env:realEnv,stdio:'inherit'});
 }
 success=true;
}finally{
 if(path.dirname(clone)!==sandbox||!path.basename(sandbox).startsWith('volley-retirement-'))
  throw Error('Refusing to clean an unexpected temporary directory');
 rmSync(sandbox,{recursive:true,force:true});
 if(found.some(name=>!existsSync(path.join(source,name))))
  throw Error('Safety alert: a protected source asset is missing');
 console.log('SOURCE TREE: '+found.length+' original candidates retained, '+(78-found.length)+
  ' already retired; checked-out tree unchanged. Temporary rehearsal removed.');
}
if(success)console.log('RETIREMENT REHEARSAL PASS: compatibility verified; deletion still NOT authorized.');
if(success&&rollback)console.log('INDEPENDENT ROLLBACK PASS: recovered files and complete suite verified.');
