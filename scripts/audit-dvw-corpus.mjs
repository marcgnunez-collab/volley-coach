// Local, read-only audit. Supply a directory of authorized DVW files; no files
// or identifying match metadata are uploaded or embedded in this repository.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import api from '../208-vc19320-compatibility-audit.js';
const dir=process.argv[2];if(!dir)throw Error('Usage: node scripts/audit-dvw-corpus.mjs <directory>');
function files(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):e.isFile()&&/\.dvw$/i.test(e.name)?[path.join(d,e.name)]:[]);}
const seen=new Set(),results=[];
for(const f of files(dir).sort()){
 const b=fs.readFileSync(f),hash=createHash('sha256').update(b).digest('hex');if(seen.has(hash))continue;seen.add(hash);
 try{const parsed=api.parseDVW(api.decodeDVW(b)),summary=api.summarizeDVW(parsed),d=api.dvwDetails(parsed);results.push({sha256:hash,status:'read',counts:summary.counts,coverage:d.coverage,sets:d.sets.map(s=>({set:s.set,score:s.lastExplicitScore})),substitutions:parsed.records.filter(r=>r.event==='substitution').length,unattributed:parsed.records.filter(r=>r.event==='unattributed-point-effect').length});}
 catch(e){results.push({sha256:hash,status:'rejected',error:e.message});}
}
console.log(JSON.stringify({unique:results.length,read:results.filter(x=>x.status==='read').length,rejected:results.filter(x=>x.status==='rejected').length,results},null,2));
if(results.some(x=>x.status==='rejected'))process.exitCode=1;
