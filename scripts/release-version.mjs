// The package version is authoritative. Generate only the designated release identifiers;
// do not rewrite historic module/API versions or touch club data.
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export function releaseChanges(root=ROOT){
 const read=name=>readFileSync(path.join(root,name),'utf8');
 const version=JSON.parse(read('package.json')).version;
 if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Invalid release version');
 const changes=[];
 const update=(name,pattern,replacement,count)=>{
  const existing=changes.find(c=>c.name===name);
  const before=existing?.after??read(name);const hits=[...before.matchAll(pattern)];
  if(hits.length!==count)throw Error(`${name}: expected ${count} release markers, found ${hits.length}`);
  const after=before.replace(pattern,replacement);
  if(before!==after){if(existing)existing.after=after;else changes.push({name,after});}
 };
 // Do not change any dependency's own version in the lockfile.
 const lock=JSON.parse(read('package-lock.json'));
 if(lock.name!=='volley-coach'||lock.packages?.['']?.name!=='volley-coach')throw Error('Unexpected lockfile identity');
 if(lock.version!==version||lock.packages[''].version!==version){lock.version=version;lock.packages[''].version=version;changes.push({name:'package-lock.json',after:JSON.stringify(lock,null,2)+'\n'});}
 update('service-worker.js',/const CACHE_NAME='volley-coach-v\d+\.\d+\.\d+';/g,`const CACHE_NAME='volley-coach-v${version}';`,1);
 update('src/app/html/head.html',/(002-core-training-v150-monolithic\.js\?v=20\.7\.6&amp;rev=)\d+\.\d+\.\d+/g,(_,p)=>p+version,1);
 update('src/app/html/runtime.html',/(002-core-training-v150-monolithic\.js\?v=20\.7\.6&amp;rev=)\d+\.\d+\.\d+/g,(_,p)=>p+version,1);
 update('src/app/html/head.html',/(021-core-scouting-v150-monolithic\.js\?v=20\.7\.0&amp;rev=)\d+\.\d+\.\d+/g,(_,p)=>p+version,1);
 update('src/app/html/runtime.html',/(021-core-scouting-v150-monolithic\.js\?v=20\.7\.0&amp;rev=)\d+\.\d+\.\d+/g,(_,p)=>p+version,1);
 update('src/app/html/runtime.html',/(011-v5115-pdf-rosters-script\.js\?v=16\.0\.2\.1&amp;rev=)\d+\.\d+\.\d+/g,(_,p)=>p+version,1);
 update('src/app/html/runtime.html',/(193-vc19312-video-scoreboard\.js\?v=19\.3\.14&amp;rev=)\d+\.\d+\.\d+/g,(_,p)=>p+version,1);
 update('scripts/retained-legacy-assets.json',/("updatedIn"\s*:\s*")\d+\.\d+\.\d+(\")/g,(_,a,b)=>a+version+b,1);
 return {version,changes};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);if(args.length&&!(args.length===1&&args[0]==='--write'))throw Error('Usage: release-version.mjs [--write]');
 const {version,changes}=releaseChanges();
 if(args[0]==='--write'){for(const c of changes)writeFileSync(path.join(ROOT,c.name),c.after);console.log(`Release ${version}: ${changes.length} synchronized files`);}
 else if(changes.length){console.error('Release identifiers out of sync:',changes.map(x=>x.name).join(', '));process.exitCode=1;}
 else console.log(`Release ${version}: identifiers consistent`);
}
