'use strict';
// Reconstruct the frozen V20.7.49 native core from V20.7.50. Only the bounded
// PDF adapter and two exact await lines are permitted exceptions to its digest.
const assert=require('node:assert/strict');
module.exports=function scoutingCoreBeforeLazyReports(core){
 const marker='/* V20.7.50 — only the two async PDF paths need the lazy layout. */';
 const start=core.indexOf(marker),end=core.indexOf('async function v757Canvas(',start);
 assert.ok(start>=0&&end>start,'bounded report loader');
 assert.equal(core.indexOf(marker,start+1),-1,'single adapter');
 const native=core.slice(0,start)+core.slice(end);
 const awaited='    await v20750EnsureReportLayout();\n';
 assert.equal(native.split(awaited).length,3,'exactly two PDF entry points await the loader');
 assert.ok(native.includes(awaited+'    const canvas=await v757Canvas(v757OfficialHTML(m)'));
 assert.ok(native.includes(awaited+'    const pages=v757ProPages(m)'));
 return native.replaceAll(awaited,'');
};
