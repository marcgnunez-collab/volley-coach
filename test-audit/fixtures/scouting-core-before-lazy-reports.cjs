'use strict';
// Reconstruct the frozen V20.7.49 native core from V20.7.50. Only the bounded
// PDF adapter, two exact await lines and the exact V20.7.53 summary bridge
// are permitted exceptions to its digest.
const assert=require('node:assert/strict');
function stripSummaryAdapter(core){
 // Remove only the exact, read-only summary adapter; retain the frozen writer digest.
 const summary=";/* VC20753_SUMMARY_BEGIN */const summary=typeof window!=='undefined'?window.VC_SCOUT_MATCH_SUMMARY_20753:null;if(summary?.VERSION==='20.7.53'&&summary.readOnly===true&&summary.canonicalReferences===true&&typeof summary.summarize==='function'){try{return summary.summarize(rallies,Object.keys(SCOUT_SKILLS))}catch(_){}}/* VC20753_SUMMARY_END */const ";
 if(core.includes('/* VC20753_SUMMARY_BEGIN */')){
  assert.equal(core.split(summary).length,2,'exact V20.7.53 read-only summary adapter');
  core=core.replace(summary,',');
 }
 return core;
}
module.exports=function scoutingCoreBeforeLazyReports(core){
 core=stripSummaryAdapter(core);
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

module.exports.stripSummaryAdapter=stripSummaryAdapter;
