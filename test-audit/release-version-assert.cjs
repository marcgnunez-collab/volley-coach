'use strict';
const assert=require('node:assert/strict');

// Release numbers are compared numerically, not restricted to a major series.
function parseRelease(value){
 assert.ok(typeof value==='string' && /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?![\s\S])/.test(value), 'Invalid release: '+value);
 const parts=value.split('.').map(Number);
 assert.ok(parts.every(Number.isSafeInteger), 'Invalid release component: '+value);
 return parts;
}
function assertReleaseAtLeast(actual,minimum){
 const a=parseRelease(actual), b=parseRelease(minimum);
 for(let i=0;i<3;i++){
  if(a[i]>b[i])return;
  if(a[i]<b[i])assert.fail(`Release ${actual} must be at least ${minimum}`);
 }
}
module.exports={assertReleaseAtLeast};
