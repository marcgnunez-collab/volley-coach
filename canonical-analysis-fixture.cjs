'use strict';
/* Test-only source fixture: retain byte-exact historical parity without
 * requiring a second deployed or checked-out copy of these two pure modules.
 * A bundled segment is accepted only if it matches the frozen original hash. */
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

const BUNDLE='193-vc19312-video-scoreboard.js';
const DIGESTS=Object.freeze({
 '189-vc1938-professional-data-engine.js':'e7817c935df3e86e11697dde2b722196bc61e2021f7cf4ea6f855eb39b90aa08',
 '190-vc1939-rally-search-pro.js':'b8d3166d14e46b857d7013a163132b399b951c3a0fc2e357a693fafa9c934ced'
});
function readSource(root,name){
 const file=path.resolve(root,name);
 if(fs.existsSync(file))return fs.readFileSync(file,'utf8');
 // Every non-retired name must still fail normally on absence.
 if(!Object.hasOwn(DIGESTS,name)||path.dirname(file)!==path.resolve(root))
  return fs.readFileSync(file,'utf8');
 const contents=fs.readFileSync(path.join(root,BUNDLE),'utf8');
 const begin='/* VC20717_SOURCE_BEGIN:'+name+' */\n';
 const end='\n/* VC20717_SOURCE_END:'+name+' */';
 const first=contents.indexOf(begin),last=contents.indexOf(end,first+begin.length);
 if(first<0||last<=first)throw Error('Missing immutable bundled source '+name);
 const body=contents.slice(first+begin.length,last);
 const digest=createHash('sha256').update(body).digest('hex');
 if(digest!==DIGESTS[name])throw Error('Bundled source checksum changed: '+name);
 return body;
}
module.exports={readSource,DIGESTS};
