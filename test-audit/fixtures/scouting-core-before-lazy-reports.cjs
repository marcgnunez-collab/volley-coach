'use strict';
// Reconstruct the frozen V20.7.49 native core from V20.7.50. Only the bounded
// PDF adapter, two exact await lines and the exact V20.7.53 summary bridge
// are permitted exceptions to its digest.
const assert=require('node:assert/strict');

const recordAdapters={
  "function scoutNormalizeRally(r){": "/* VC20760_normalizeRally_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_RECORDS_20760:null;if(typed?.VERSION==='20.7.60'&&typed.pureOnly===true&&typeof typed.normalizeRally==='function')return typed.normalizeRally(r,{nowId:()=>Date.now(),now:scoutNow,normalizeLineup:scoutNormalizeLineup,normalizeLibero:scoutNormalizeLibero,normalizeRoles:scoutNormalizeRoles,normalizeAction:scoutNormalizeAction,videoReady:v20553RallyVideoReady,videoBounds:v20553SelectRallyVideoBounds});/* VC20760_normalizeRally_END */",
  "function scoutNormalizeSet(s,i=0){": "/* VC20760_normalizeSet_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_RECORDS_20760:null;if(typed?.VERSION==='20.7.60'&&typed.pureOnly===true&&typeof typed.normalizeSet==='function')return typed.normalizeSet(s,i,{now:scoutNow,normalizeRally:scoutNormalizeRally});/* VC20760_normalizeSet_END */",
  "function scoutNormalizeMatch(m){": "/* VC20760_normalizeMatch_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_RECORDS_20760:null;if(typed?.VERSION==='20.7.60'&&typed.pureOnly===true&&typeof typed.normalizeMatch==='function')return typed.normalizeMatch(m,{nowId:()=>Date.now(),now:scoutNow,localDate:fechaLocalISO,normalizeSet:scoutNormalizeSet,normalizeLineup:scoutNormalizeLineup,normalizeRoles:scoutNormalizeRoles,normalizeLibero:scoutNormalizeLibero,emptySet:scoutEmptySet,normalizeAction:scoutNormalizeAction,clone:scoutClone});/* VC20760_normalizeMatch_END */",
  "function v902MutationState(m){": "/* VC20760_mutationState_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_RECORDS_20760:null;if(typed?.VERSION==='20.7.60'&&typed.pureOnly===true&&typeof typed.mutationState==='function')return typed.mutationState(m,scoutSet(m));/* VC20760_mutationState_END */",
  "function v902IsActionOnly(prev,next){": "/* VC20760_isActionOnly_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_RECORDS_20760:null;if(typed?.VERSION==='20.7.60'&&typed.pureOnly===true&&typeof typed.isActionOnly==='function')return typed.isActionOnly(prev,next);/* VC20760_isActionOnly_END */",
  "function v902IsCritical(prev,next){": "/* VC20760_isCritical_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_RECORDS_20760:null;if(typed?.VERSION==='20.7.60'&&typed.pureOnly===true&&typeof typed.isCritical==='function')return typed.isCritical(prev,next);/* VC20760_isCritical_END */",
  "function scoutClockRecordedMax(m){": "/* VC20760_clockRecordedMax_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_RECORDS_20760:null;if(typed?.VERSION==='20.7.60'&&typed.pureOnly===true&&typeof typed.clockRecordedMax==='function')return typed.clockRecordedMax(m);/* VC20760_clockRecordedMax_END */"
};
// The independent V20.8.0 bodies are kept as test fixtures, not runtime assets.
// Restoring them before the previous exact adapter checks preserves every frozen
// historical digest, including all untouched native mutation/writer bytes.
const oldFallbacks=require('./scout-fallbacks-v2080.json');
// Reverse only the explicitly migrated session binding references for historical
// byte-level regression checks. Behavior tests run the real new source.
function restoreWorkspaceBoundary(core){
 const stub="\n\n/* VC2095_WORKSPACE_PORT_BEGIN */\nconst scoutWorkspaceInstaller=window.VC_SCOUT_WORKSPACE_INSTALL_2095;\nif(typeof scoutWorkspaceInstaller!=='function')throw new Error('Missing Scouting workspace module');\nscoutWorkspaceInstaller({$85:(...args)=>$85(...args), SCOUT_POS, VC_POS_META, a85:(...args)=>a85(...args), esc85:(...args)=>esc85(...args), scoutActive:(...args)=>scoutActive(...args), scoutElapsed:(...args)=>scoutElapsed(...args), scoutNow:(...args)=>scoutNow(...args), scoutPlayer:(...args)=>scoutPlayer(...args), scoutSave:(...args)=>scoutSave(...args), scoutSet:(...args)=>scoutSet(...args), scoutV6100FmtMs:(...args)=>scoutV6100FmtMs(...args), scoutV690EnsureMatch:(...args)=>scoutV690EnsureMatch(...args), scoutV690RenderWorkflow:(...args)=>scoutV690RenderWorkflow(...args), v850CurrentStageRate:(...args)=>v850CurrentStageRate(...args), v850ScoreContext:(...args)=>v850ScoreContext(...args), vcApplyAutoLibero:(...args)=>vcApplyAutoLibero(...args), vcEnsureProMatch:(...args)=>vcEnsureProMatch(...args), vcHasRole:(...args)=>vcHasRole(...args), vcPlayerRole:(...args)=>vcPlayerRole(...args)})/* VC2095_WORKSPACE_PORT_END */;";
 if(!core.includes('/* VC2095_WORKSPACE_PORT_BEGIN */'))return core;
 assert.equal(core.split(stub).length,2,'exact workspace extraction boundary');
 const source=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../src/features/scouting/workspace/install-scout-workspace.mjs'),'utf8');
 const header="/* V20.9.5: independent workspace installer. Existing window/DOM adapters remain. */\nexport function installScoutWorkspace({$85,SCOUT_POS,VC_POS_META,a85,esc85,scoutActive,scoutElapsed,scoutNow,scoutPlayer,scoutSave,scoutSet,scoutV6100FmtMs,scoutV690EnsureMatch,scoutV690RenderWorkflow,v850CurrentStageRate,v850ScoreContext,vcApplyAutoLibero,vcEnsureProMatch,vcHasRole,vcPlayerRole}) {\n";
 assert.ok(source.startsWith(header)&&source.endsWith('}\n'));
 return core.replace(stub,source.slice(header.length,-2));
}
function restoreSessionBindings(core){
 if(core.includes('/* V21.17.0 — one official report markup'))for(const row of require('./vc21170-scout-report-history.json')){assert.equal(core.split(row.active).length,2,'Exact approved Match Report change');core=core.replace(row.active,()=>row.original);}
 core=require('./scout-writers-v2140.cjs').restoreNativeWriters(core);
 core=restoreWorkspaceBoundary(core);
 const begin='/* VC2094_SESSION_BEGIN */',end='/* VC2094_SESSION_END */';
 const a=core.indexOf(begin),b=core.indexOf(end,a);
 if(a<0){assert.ok(!core.includes(end));return core;}
 assert.ok(b>a&&core.indexOf(begin,a+1)<0&&core.indexOf(end,b+1)<0);
 const init='const scoutSession=createScoutSession(scoutContextMatches(equiposData?.[equipoActivo]?.scoutingMatches,scoutNormalizeMatch),scoutContextActiveId(equiposData?.[equipoActivo]?.scoutingActiveId));';
 assert.equal(core.slice(b+end.length+1,b+end.length+1+init.length),init);
 const before='let scoutingMatches=scoutContextMatches(equiposData?.[equipoActivo]?.scoutingMatches,scoutNormalizeMatch);\nlet scoutingActiveId=scoutContextActiveId(equiposData?.[equipoActivo]?.scoutingActiveId);';
 core=core.slice(0,a)+before+core.slice(b+end.length+1+init.length);
 assert.equal((core.match(/scoutSession\.scouting(?:Matches|ActiveId)\b/g)||[]).length,134,'exact session reference migration');
 assert.equal(core.split('scoutingMatches:scoutSession.scoutingMatches}').length,2,'exact shorthand migration');
 return core.replace('scoutingMatches:scoutSession.scoutingMatches}','scoutingMatches}').replaceAll('scoutSession.scoutingMatches','scoutingMatches').replaceAll('scoutSession.scoutingActiveId','scoutingActiveId');
}
function restoreTeamContext(core){
 const begin='/* VC2091_TEAM_CONTEXT_BEGIN */',end='/* VC2091_TEAM_CONTEXT_END */\n';
 const a=core.indexOf(begin),b=core.indexOf(end,a);
 if(a<0){assert.ok(!core.includes(end),'unpaired team context');return core;}
 assert.ok(b>a&&core.indexOf(begin,a+1)<0&&core.indexOf(end,b+1)<0,'exact team context boundaries');
 core=core.slice(0,a)+core.slice(b+end.length);
 for(const {before,after,count} of require('./scout-team-context-v2090.json')){
  assert.equal(core.split(after).length-1,count,'exact team context callsites');
  core=core.replaceAll(after,before);
 }
 assert.doesNotMatch(core,/scoutContext(?:Matches|ActiveId|Find|Set|OpenId)\(/);
 return core;
}
function restoreCommandLanes(core){
 const old=require('./scout-command-lanes-v2091.json');
 for(const id of ['DIRECT','REGISTER']){
  const begin=`/* VC2092_COMMAND_${id}_BEGIN */`,end=`/* VC2092_COMMAND_${id}_END */`;
  const a=core.indexOf(begin),b=core.indexOf(end,a);
  if(a<0){assert.ok(!core.includes(end),'unpaired command boundary');continue;}
  assert.ok(b>a&&core.indexOf(begin,a+1)<0&&core.indexOf(end,b+1)<0,'exact command boundary: '+id);
  const prefix=id==='REGISTER'?'  v20575RegistrationStats.native++;\n':'';
  assert.equal(core.slice(a-prefix.length,a),prefix,'exact command prefix');
  core=core.slice(0,a-prefix.length)+old[id]+core.slice(b+end.length);
 }
 assert.ok(!core.includes('/* VC2092_COMMAND_'),'unknown command boundary');return core;
}
// Restore only the six explicitly migrated regions; all original writer bytes
// remain covered by the same historical digest.
function restoreRallyCore(core){
 const old=require('./scout-rally-core-v2092.json');
 const begin='/* VC2093_RALLY_BEGIN */',end='/* VC2093_RALLY_END */';
 const a=core.indexOf(begin),b=core.indexOf(end,a);
 if(a<0){assert.ok(!core.includes(end),'unpaired rally core');return core;}
 assert.ok(b>a&&core.indexOf(begin,a+1)<0&&core.indexOf(end,b+1)<0,'exact rally core boundaries');
 assert.equal(core.slice(b+end.length,b+end.length+2),'\n\n');
 core=core.slice(0,a)+old.controller+core.slice(b+end.length+2);
 const busy='let v857CodeBusy=false;';assert.equal(core.split(busy).length,2);core=core.replace(busy,old.busy);
 for(const [name,line] of Object.entries(old.score)){
  const start=`/* VC2093_SCORE_${name}_BEGIN */`,finish=`/* VC2093_SCORE_${name}_END */`;
  const a=core.indexOf(start),b=core.indexOf(finish,a);
  assert.ok(a>=0&&b>a&&core.indexOf(start,a+1)<0&&core.indexOf(finish,b+1)<0,'exact score rule boundaries '+name);
  const lo=core.lastIndexOf('\n',a)+1,hi=core.indexOf('\n',b);
  assert.ok(core.slice(lo,a).startsWith('function '+name+'('));assert.equal(core.slice(b+finish.length,hi),'}');
  core=core.slice(0,lo)+line+core.slice(hi);
 }
 assert.ok(!core.includes('/* VC2093_'),'unknown rally core boundary');return core;
}
function restoreHistoricFallbacks(core){
 core=restoreTeamContext(restoreCommandLanes(restoreRallyCore(restoreSessionBindings(core))));
 for(const [name,old] of Object.entries(oldFallbacks)){
  const begin=`/* VC2081_GENERATED_${name}_BEGIN */`,end=`/* VC2081_GENERATED_${name}_END */`;
  const a=core.indexOf(begin),b=core.indexOf(end,a);
  if(a<0){assert.ok(!core.includes(end),'unpaired generated fallback');continue;}
  assert.ok(b>a&&core.indexOf(begin,a+1)<0&&core.indexOf(end,b+1)<0,'exact generated fallback boundaries: '+name);
  core=core.slice(0,a)+old+core.slice(b+end.length);
 }
 assert.ok(!core.includes('/* VC2081_GENERATED_'),'unknown generated fallback');return core;
}
function stripRecordAdapters(core){
 core=restoreHistoricFallbacks(core);
 for(const [signature,adapter] of Object.entries(recordAdapters)){
  if(core.includes(adapter)){assert.equal(core.split(signature+adapter).length,2,"exact V20.7.60 record adapter");core=core.replace(signature+adapter,signature);}
 }
 assert.ok(!core.includes("/* VC20760_"),"no unknown record adapter");return core;
}

const matchStateAdapters={
  "function scoutEmptyLineup(){": "/* VC20759_emptyLineup_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_MATCH_STATE_20759:null;if(typed?.VERSION==='20.7.59'&&typed.pureOnly===true&&typeof typed.emptyLineup==='function'){try{return typed.emptyLineup()}catch(_){}}/* VC20759_emptyLineup_END */",
  "function scoutNormalizeLineup(raw){": "/* VC20759_normalizeLineup_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_MATCH_STATE_20759:null;if(typed?.VERSION==='20.7.59'&&typed.pureOnly===true&&typeof typed.normalizeLineup==='function'){try{return typed.normalizeLineup(raw)}catch(_){}}/* VC20759_normalizeLineup_END */",
  "function scoutNormalizeRoles(raw){": "/* VC20759_normalizeRoles_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_MATCH_STATE_20759:null;if(typed?.VERSION==='20.7.59'&&typed.pureOnly===true&&typeof typed.normalizeRoles==='function'){try{return typed.normalizeRoles(raw)}catch(_){}}/* VC20759_normalizeRoles_END */",
  "function scoutNormalizeLibero(raw){": "/* VC20759_normalizeLibero_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_MATCH_STATE_20759:null;if(typed?.VERSION==='20.7.59'&&typed.pureOnly===true&&typeof typed.normalizeLibero==='function'){try{return typed.normalizeLibero(raw)}catch(_){}}/* VC20759_normalizeLibero_END */",
  "function scoutActionCount(m){": "/* VC20759_actionCount_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_MATCH_STATE_20759:null;if(typed?.VERSION==='20.7.59'&&typed.pureOnly===true&&typeof typed.actionCount==='function'){try{return typed.actionCount(m)}catch(_){}}/* VC20759_actionCount_END */",
  "function scoutCurrentRallySnapshot(m){": "/* VC20759_rallySnapshot_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_MATCH_STATE_20759:null;if(typed?.VERSION==='20.7.59'&&typed.pureOnly===true&&typeof typed.rallySnapshot==='function'){try{return typed.rallySnapshot(m,scoutSet(m),scoutClone)}catch(_){}}/* VC20759_rallySnapshot_END */"
};
function stripMatchStateAdapters(core){
 core=stripRecordAdapters(core);
 for(const [signature,adapter] of Object.entries(matchStateAdapters)){
  if(core.includes(adapter)){assert.equal(core.split(signature+adapter).length,2,"exact V20.7.59 state adapter");core=core.replace(signature+adapter,signature);}
 }
 assert.ok(!core.includes("/* VC20759_"),"no unknown state adapter");return core;
}

const analyticsAdapters={
 "function scoutBuildPlayerStats(m,team='ours'){": "/* VC20754_playerStats_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.playerStats==='function'){try{return typed.playerStats(m,team,scoutActionRows(m,true),{positions:SCOUT_POS,skills:Object.keys(SCOUT_SKILLS),player:scoutPlayer,playerName:scoutPlayerName,key:scoutPlayerKey,label:scoutActionPlayerLabel})}catch(_){}}/* VC20754_playerStats_END */",
 "function scoutSkillMetric(st,skill){": "/* VC20754_skillMetric_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.skillMetric==='function'){try{return typed.skillMetric(st,skill)}catch(_){}}/* VC20754_skillMetric_END */",
 "function scoutSequenceRows(m,team='ours'){": "/* VC20754_sequenceRows_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.sequenceRows==='function'){try{return typed.sequenceRows(m,team,scoutActionPlayerLabel)}catch(_){}}/* VC20754_sequenceRows_END */",
 "function scoutSequenceSummary(m,team){": "/* VC20754_sequenceSummary_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.sequenceSummary==='function'){try{return typed.sequenceSummary(scoutSequenceRows(m,team))}catch(_){}}/* VC20754_sequenceSummary_END */",
 "function scoutDistributionRows(m,team,evalFilter=''){": "/* VC20754_distribution_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.distribution==='function'){try{return typed.distribution(scoutSequenceRows(m,team),evalFilter)}catch(_){}}/* VC20754_distribution_END */",
 "function scoutTacticalRotationProfiles(m,team='ours'){": "/* VC20754_rotationProfiles_BEGIN */const typed=typeof window!=='undefined'?window.VC_SCOUT_ANALYTICS_20754:null;if(typed?.VERSION==='20.7.54'&&typed.readOnly===true&&typeof typed.rotationProfiles==='function'){try{return typed.rotationProfiles(scoutSequenceRows(m,team),team,SCOUT_POS)}catch(_){}}/* VC20754_rotationProfiles_END */"
};
function stripAnalyticsAdapters(core){
 core=stripMatchStateAdapters(core);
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

module.exports.stripMatchStateAdapters=stripMatchStateAdapters;

module.exports.stripRecordAdapters=stripRecordAdapters;

module.exports.restoreHistoricFallbacks=restoreHistoricFallbacks;

module.exports.restoreRallyCore=restoreRallyCore;

module.exports.restoreSessionBindings=restoreSessionBindings;
