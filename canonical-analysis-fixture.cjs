'use strict';
/* Test-only source fixture: retain byte-exact historical parity without
 * requiring duplicate checked-out copies of the consolidated source modules.
 * A bundled segment is accepted only if its original hash is verified. */
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

const DIGESTS=Object.freeze({
 '189-vc1938-professional-data-engine.js':'e7817c935df3e86e11697dde2b722196bc61e2021f7cf4ea6f855eb39b90aa08',
 '190-vc1939-rally-search-pro.js':'b8d3166d14e46b857d7013a163132b399b951c3a0fc2e357a693fafa9c934ced',
 '230-vc2050-release-health.js':'67d575e9d58333a0b216dc0652d10edb6337fb72c1d315bbcde042ab1b81a8e0',
 '231-vc2051-scouting-expert.js':'95c024c0177ea212f2fcdbe41ac833498cd7f3f4672057d2ebc5dbef1e22ae46',
 '232-vc2052-architecture-foundation.js':'95716315ea56eed715df1ea5e40849f986e43ff48fae5ec3e1933e1bbbcb8661'
});
const SOURCES=Object.freeze({
 '189-vc1938-professional-data-engine.js':{bundle:'193-vc19312-video-scoreboard.js',prefix:'VC20717',newline:false},
 '190-vc1939-rally-search-pro.js':{bundle:'193-vc19312-video-scoreboard.js',prefix:'VC20717',newline:false},
 '230-vc2050-release-health.js':{bundle:'vc2073-diagnostics-unified.js',prefix:'VC2073',newline:true},
 '231-vc2051-scouting-expert.js':{bundle:'vc2073-diagnostics-unified.js',prefix:'VC2073',newline:true},
 '232-vc2052-architecture-foundation.js':{bundle:'vc2073-diagnostics-unified.js',prefix:'VC2073',newline:true}
});
function readSource(root,name){
 const file=path.resolve(root,name);
 if(fs.existsSync(file))return fs.readFileSync(file,'utf8');
 // Every non-retired name must still fail normally on absence.
 if(!Object.hasOwn(SOURCES,name)||path.dirname(file)!==path.resolve(root))
  return fs.readFileSync(file,'utf8');
 const source=SOURCES[name];
 const contents=fs.readFileSync(path.join(root,source.bundle),'utf8');
 const begin='/* '+source.prefix+'_SOURCE_BEGIN:'+name+' */\n';
 const end='\n/* '+source.prefix+'_SOURCE_END:'+name+' */';
 const first=contents.indexOf(begin),last=contents.indexOf(end,first+begin.length);
 if(first<0||last<=first)throw Error('Missing immutable bundled source '+name);
 const body=contents.slice(first+begin.length,last)+(source.newline?'\n':'');
 const digest=createHash('sha256').update(body).digest('hex');
 if(digest!==DIGESTS[name])throw Error('Bundled source checksum changed: '+name);
 return body;
}
module.exports={readSource,DIGESTS};
