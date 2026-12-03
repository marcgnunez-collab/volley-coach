'use strict';
// Reconstruct the frozen V20.7.49 native core from V20.7.50. Only the bounded
// PDF adapter, two exact await lines and the exact V20.7.53 summary bridge
// are permitted exceptions to its digest.
const assert=require('node:assert/strict');

const analyticsAdapters={
 "function scoutBuildPlayerStats(m,team='ours'){": "/* VC20754_playerStats_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.playerStats==='function'){try{return typed.playerStats(m,team,scoutActionRows(m,true),{positions:SCOUT_POS,skills:Object.keys(SCOUT_SKILLS),player:scoutPlayer,playerName:scoutPlayerName,key:scoutPlayerKey,label:scoutActionPlayerLabel})}catch(_){}}/* VC20754_playerStats_END */",
 "function scoutSkillMetric(st,skill){": "/* VC20754_skillMetric_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.skillMetric==='function'){try{return typed.skillMetric(st,skill)}catch(_){}}/* VC20754_skillMetric_END */",
 "function scoutSequenceRows(m,team='ours'){": "/* VC20754_sequenceRows_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.sequenceRows==='function'){try{return typed.sequenceRows(m,team,scoutActionPlayerLabel)}catch(_){}}/* VC20754_sequenceRows_END */",
 "function scoutSequenceSummary(m,team){": "/* VC20754_sequenceSummary_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.sequenceSummary==='function'){try{return typed.sequenceSummary(scoutSequenceRows(m,team))}catch(_){}}/* VC20754_sequenceSummary_END */",
 "function scoutDistributionRows(m,team,evalFilter=''){": "/* VC20754_distribution_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.distribution==='function'){try{return typed.distribution(scoutSequenceRows(m,team),evalFilter)}catch(_){}}/* VC20754_distribution_END */",
 "function scoutTacticalRotationProfiles(m,team='ours'){": "/* VC20754_rotationProfiles_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.rotationProfiles==='function'){try{return typed.rotationProfiles(scoutSequenceRows(m,team),team,SCOUT_POS)}catch(_){}}/* VC20754_rotationProfiles_END */"
};
function stripAnalyticsAdapters(core){
 for(const [signature,adapter] of Object.entries(analyticsAdapters)){
  if(core.includes(adapter)){assert.equal(core.split(signature+adapter).length,2,"exact V20.7.54 read-only adapter");core=core.replace(signature+adapter,signature);}
 }
 assert.ok(!core.includes("/* VC20754_"),"no unknown analytics adapter");return core;
}
function stripSummaryAdapter(core){
 core=stripAnalyticsAdapters(core);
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

module.exports.stripAnalyticsAdapters=stripAnalyticsAdapters;
