'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){file=path.resolve(__dirname,'../..',file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(m,m.exports,s=>{assert.ok(s.startsWith('.'));return load(path.resolve(path.dirname(file),s+'.ts'));});return m.exports;}
const {calculateSkillStatistics}=load('src/features/analytics/skill-statistics/skill-statistics.ts');
const {normalizeAnalysisMatch}=load('src/features/analytics/analysis-normalizer.ts');
const {defaultFormulaProfile,FORMULA_SKILLS}=load('src/domain/dv-formula-profile.ts');
const {CONTACT_GRADES}=load('src/domain/contact-statistics.ts');
const a=(team,skill,evaluation)=>({team,skill,evaluation});
const rally=(rotationBefore,opponentRotationBefore,actions,winner='ours')=>({rotationBefore,opponentRotationBefore,actions,winner});
const base={team:'ours',set:null,rotation:null,skill:null};
const calc=(match,f={},p=defaultFormulaProfile())=>calculateSkillStatistics(normalizeAnalysisMatch(match),{...base,...f},p);
const fixture=()=>({id:42,sets:[{number:1,rallies:[rally(1,6,[...CONTACT_GRADES.map(g=>a('ours','A',g)),a('ours','A',null),a('opponent','A','#'),a('ours','C','#'),a(null,'A','#')]),rally(2,1,[a('ours','R','#'),a('opponent','S','=')]),rally(null,2,[a('ours','R','+')]),rally(1,6,[a('ours','A','#')],null)]},{number:2,rallies:[rally(1,5,[a('ours','A','#'),a('opponent','A','=')])]}],liveRally:{actions:[a('ours','A','#')]}});
test('seven fundamentals, six grades, rated denominator, coverage and no mutation',()=>{const m=fixture(),before=JSON.stringify(m),r=calc(m),attack=r.rows.find(x=>x.skill==='A');assert.deepEqual(r.rows.map(x=>x.skill),FORMULA_SKILLS);assert.deepEqual(CONTACT_GRADES.map(g=>attack.counts[g]),[2,1,1,1,1,1]);assert.equal(attack.rated,7);assert.equal(attack.recorded,8);assert.equal(attack.missing,1);assert.equal(attack.gradePercentages['#'],200/7);assert.equal(attack.positivePct,200/7);assert.equal(attack.negativePct,200/7);assert.equal(r.recorded,10);assert.equal(r.rated,9);assert.equal(r.missing,1);assert.equal(r.unknownTeamContacts,1);assert.equal(r.otherSkillContacts,1);assert.equal(r.unknownRotationRallies,1);assert.equal(JSON.stringify(m),before);});
test('set and team-specific rotations, unknown excluded only on rotation selection',()=>{const m=fixture();assert.equal(calc(m,{set:1,rotation:1,skill:'A'}).rated,6);assert.equal(calc(m,{set:2,rotation:1,skill:'A'}).rated,1);assert.equal(calc(m,{team:'opponent',rotation:6,skill:'A'}).rated,1);assert.equal(calc(m,{team:'opponent',rotation:5,skill:'A'}).rows[0].counts['='],1);assert.equal(calc(m,{rotation:2,skill:'R'}).recorded,1);assert.equal(calc(m,{skill:'R'}).recorded,2);});
test('profile drives signs, efficiency and IND without recalculating other definitions',()=>{const p=defaultFormulaProfile();p.rules.A.efficiency={positive:'#+',negative:'='};p.rules.A.weights['#']=2;p.rules.A.factor=2;const row=calc(fixture(),{set:1,rotation:1,skill:'A'},p).rows[0];assert.equal(row.positiveCount,2);assert.equal(row.negativeCount,1);assert.equal(row.efficiencyPct,100/6);assert.equal(row.index,4);});
test('empty and unrated samples retain null rates, filters reject invalid inputs',()=>{const m=fixture();const empty=calc(m,{set:99,skill:'A'}).rows[0];assert.equal(empty.recorded,0);assert.equal(empty.efficiencyPct,null);assert.equal(empty.gradePercentages['#'],null);const only=calc({sets:[{rallies:[rally(1,2,[a('ours','E',null)])]}]},{skill:'E'}).rows[0];assert.equal(only.missing,1);assert.equal(only.positivePct,null);for(const f of [{rotation:7},{set:0},{skill:'C'},{team:'unknown'}])assert.throws(()=>calc(m,f),/Filtro/);});

test('all player, skill and rotation views reconcile to the same team totals',()=>{
 const action=(id,num,skill,evaluation,team='ours',extra={})=>({team,skill,evaluation,playerId:id,playerNumberSnapshot:num,playerNameSnapshot:'Mismo nombre',...extra});
 const m={id:42,sets:[{number:1,rallies:[rally(1,6,[action(11,7,'A','#'),action(12,7,'A','='),action(11,7,'R','+'),action(null,null,'A',null),action(null,9,'A','#','opponent',{opponentPlayerUid:'r1'})]),rally(2,5,[action(11,7,'A','/'),action(12,7,'A','#'),action(11,7,'F','#'),action(null,9,'A','+','opponent',{opponentPlayerUid:'r2'})]),rally(null,4,[action(11,7,'A','+')]),rally(1,1,[action(11,7,'A','=')],null)]}],liveRally:{actions:[action(11,7,'A','=')]}};
 const data=normalizeAnalysisMatch(m),p=defaultFormulaProfile(),before=JSON.stringify(m),report=calculateSkillStatistics(data,base,p);
 for(const view of ['player','skill-player','rotation-team','rotation-player'])for(const splitRotation of [false,true]){
  const r=calculateSkillStatistics(data,base,p,{view,splitRotation,match:m});assert.equal(r.recorded,report.recorded);assert.equal(r.rated,report.rated);assert.equal(r.missing,report.missing);
  for(const s of FORMULA_SKILLS)for(const g of CONTACT_GRADES)assert.equal(r.rows.filter(x=>x.skill===s).reduce((n,x)=>n+x.counts[g],0),report.rows.find(x=>x.skill===s).counts[g]);
 }
 const players=calculateSkillStatistics(data,{...base,skill:'A'},p,{view:'player',match:m});assert.equal(players.unidentifiedContacts,1);assert.deepEqual(players.rows.map(x=>x.playerKey),['id:11','id:12','unidentified']);assert.notEqual(players.rows[0].playerLabel,players.rows[1].playerLabel);assert.equal(players.rows[0].rated,3);assert.equal(players.rows[0].counts['/'],1);assert.equal(players.rows[2].missing,1);
 const bySkill=calculateSkillStatistics(data,base,p,{view:'skill-player',match:m});assert.deepEqual(bySkill.rows.map(x=>x.skill),['R','A','A','A','F']);
 const byRot=calculateSkillStatistics(data,{...base,skill:'A'},p,{view:'rotation-player',match:m});assert.deepEqual(byRot.rows.map(x=>x.rotation),[1,1,1,2,2,null]);assert.equal(byRot.rows.at(-1).counts['+'],1);
 const emptyRotation=calculateSkillStatistics(data,{...base,skill:'A'},p,{view:'rotation-team'});assert.deepEqual(emptyRotation.rows.map(x=>x.rotation),[1,2,3,4,5,6,null]);assert.equal(emptyRotation.rows[2].efficiencyPct,null);
 const rival=calculateSkillStatistics(data,{...base,team:'opponent',skill:'A',rotation:5},p,{view:'rotation-player',match:m});assert.deepEqual(rival.rows.map(x=>[x.playerKey,x.rotation,x.counts['+']]),[['uid:r2',5,1]]);
 assert.equal(JSON.stringify(m),before);assert.throws(()=>calculateSkillStatistics(data,base,p,{view:'player',match:{id:'another'}}),/mismo partido/);
});
test('identity rules shared with boxscore and existing panel reused',()=>{
 const {identifyScoutingPlayer}=load('src/shared/scouting-player-identity.ts');const {inspectPlayerBoxscore}=load('src/features/players/player-boxscore.ts');
 const actions=[{team:'ours',playerId:21,playerNumberSnapshot:'4',playerNameSnapshot:'A',skill:'A',evaluation:'#'},{team:'ours',playerNumberSnapshot:'5',skill:'A',evaluation:'='},{team:'ours',skill:'A',evaluation:'+'}];const m={id:1,currentSet:1,sets:[{number:1,rallies:[rally(1,2,actions)]}]};
 const old=inspectPlayerBoxscore(m,{team:'ours',scope:'match',rotation:null});const r=calculateSkillStatistics(normalizeAnalysisMatch(m),{...base,skill:'A'},defaultFormulaProfile(),{view:'player',match:m});assert.deepEqual(r.rows.map(x=>x.playerKey),old.players.map(x=>x.key));assert.deepEqual(actions.map(a=>identifyScoutingPlayer(a,'ours').key),['id:21','num:5','unidentified']);
 const ui=fs.readFileSync(path.resolve(__dirname,'../../src/features/analytics/formula-profiles/formula-panel.ts'),'utf8');assert.equal((ui.match(/panel\.id='vc2181-formulas'/g)||[]).length,1);assert.ok(ui.includes('match:m'));assert.ok(ui.includes('rotation-player'));
});

test('DV4 reception code filter: adjacent versus whole rally, same team, no duplicate attacks',()=>{
 const m={id:42,sets:[{number:1,rallies:[rally(1,6,[a('ours','R','#'),a('ours','A','#'),a('opponent','D','+'),a('ours','A','='),a('ours','R','+')]),rally(2,5,[a('ours','R','+'),a('ours','E','#'),a('ours','A','/'),a('ours','A',null)]),rally(1,6,[a('opponent','R','#'),a('ours','A','+')]),rally(1,6,[a('ours','R',null),a('ours','A','#')]),rally(1,6,[a('ours','R','#'),a('ours','A','#')],null)]},{number:2,rallies:[rally(1,6,[a('ours','R','#'),a('ours','A','#')])]}]};
 const before=JSON.stringify(m),f=(relation,grades=['#','+'],extra={})=>({set:1,skill:'A',reception:{relation,grades},...extra});
 const previous=calc(m,f('previous'));assert.equal(previous.recorded,1);assert.equal(previous.rows[0].counts['#'],1);assert.equal(previous.matchingRallies,1);assert.equal(previous.excludedByReception,5);
 const following=calc(m,f('successive'));assert.equal(following.recorded,1);assert.equal(following.rows[0].counts['='],1);
 const included=calc(m,f('included'));assert.equal(included.recorded,4);assert.equal(included.rated,3);assert.equal(included.missing,1);assert.equal(included.matchingRallies,2);
 const absent=calc(m,f('not-included'));assert.equal(absent.recorded,2);assert.equal(absent.recorded+included.recorded,calc(m,{set:1,skill:'A'}).recorded);
 assert.equal(calc(m,f('previous',[])).recorded,2);assert.equal(calc(m,f('included',['+'],{rotation:2})).recorded,2);
 assert.equal(calc(m,f('included',['#'],{set:2})).recorded,1);
 const data=normalizeAnalysisMatch(m);for(const view of ['player','skill-player','rotation-team','rotation-player']){const result=calculateSkillStatistics(data,{...base,...f('included')},defaultFormulaProfile(),{view,match:m});assert.equal(result.recorded,included.recorded);assert.equal(result.rated,included.rated);}
 assert.equal(JSON.stringify(m),before);
 for(const reception of [{relation:'unknown',grades:[]},{relation:'included',grades:['x']},{relation:'included',grades:['#','#']}])assert.throws(()=>calc(m,{skill:'A',reception}),/Filtro de recepción/);
 assert.throws(()=>calc(m,{skill:'R',reception:{relation:'included',grades:[]}}),/Filtro de recepción/);
});
test('DV4 reception filter respects rival team, rotation and custom formula profile',()=>{
 const m={id:1,sets:[{number:1,rallies:[rally(1,6,[a('opponent','R','#'),a('opponent','A','#'),a('ours','R','#'),a('opponent','A','='),a('opponent','R','+')]),rally(2,5,[a('opponent','R','+'),a('opponent','A','+')])]}]};
 const p=defaultFormulaProfile();p.rules.A.efficiency={positive:'#',negative:'='};
 const f={team:'opponent',skill:'A',rotation:6,reception:{relation:'included',grades:['#']}};const r=calc(m,f,p);assert.equal(r.recorded,2);assert.equal(r.rows[0].efficiencyPct,0);assert.equal(calc(m,{...f,reception:{relation:'previous',grades:['#']}}).recorded,1);
 const ui=fs.readFileSync(path.resolve(__dirname,'../../src/features/analytics/formula-profiles/formula-panel.ts'),'utf8');assert.ok(ui.includes('Ataque condicionado por recepción'));assert.ok(ui.includes('receptionGrade.disabled=pointView()||!active'));
});

// Independent oracle: count original records directly, without calling the
// production normalizer, tally, grade rules or statistics engine.
function assertRawCounts(records,match){
 const p=defaultFormulaProfile(),data=normalizeAnalysisMatch(match),before=JSON.stringify(match);
 // Deliberately non-default, asymmetric rule; compute the expected rate from raw counts.
 p.rules.A.efficiency={positive:'#+',negative:'/='};p.rules.A.weights['#']=3;p.rules.A.factor=2.5;
 const {summarizeDVReference}=load('src/domain/dv-reference-statistics.ts');
 const {attackEfficiency}=load('src/domain/statistics.ts');
 const {evaluateAnalysisContacts}=load('src/features/analytics/analysis-operations.ts');
 const {inspectPlayerBoxscore}=load('src/features/players/player-boxscore.ts');
 const sets=[null,...new Set(records.map(r=>r.set))];let comparisons=0;
 for(const team of ['ours','opponent'])for(const set of sets)for(const rotation of [null,1,2,3,4,5,6]){
  const expected=records.filter(r=>r.team===team&&(set===null||r.set===set)&&(rotation===null||r.rotation===rotation));
  const filter={...base,team,set,rotation};
  const total=calculateSkillStatistics(data,filter,p);
  assert.equal(total.recorded,expected.length,JSON.stringify(filter));
  for(const view of ['team','player','skill-player','rotation-team','rotation-player']){
   const actual=view==='team'?total:calculateSkillStatistics(data,filter,p,{view,match,splitRotation:true});
   assert.equal(actual.recorded,expected.length,view);assert.equal(actual.rated,expected.length,view);
   for(const skill of FORMULA_SKILLS){
    const source=expected.filter(r=>r.skill===skill),rows=actual.rows.filter(r=>r.skill===skill);
    for(const grade of CONTACT_GRADES){assert.equal(rows.reduce((n,r)=>n+r.counts[grade],0),source.filter(r=>r.evaluation===grade).length,JSON.stringify({filter,view,skill,grade}));comparisons++;}
    const pos=source.filter(r=>p.rules[skill].efficiency.positive.includes(r.evaluation)).length,neg=source.filter(r=>p.rules[skill].efficiency.negative.includes(r.evaluation)).length;
    const weighted=source.reduce((n,r)=>n+p.rules[skill].weights[r.evaluation],0);
    assert.equal(rows.reduce((n,r)=>n+r.numerator,0),pos-neg);
    assert.equal(rows.reduce((n,r)=>n+r.weighted,0),weighted);
    if(view==='team'){
     assert.equal(rows[0].efficiencyPct,source.length?100*(pos-neg)/source.length:null);
     assert.equal(rows[0].index,source.length?weighted/source.length*p.rules[skill].factor:null);
     const ref=summarizeDVReference(source,skill,p.rules[skill].efficiency);assert.equal(ref.numerator,pos-neg);assert.equal(ref.referencePct,source.length?Math.round(1000*(pos-neg)/source.length)/10:null);
    }
   }
  }
  const attack=expected.filter(r=>r.skill==='A'),n=attack.length,k=attack.filter(r=>r.evaluation==='#').length,e=attack.filter(r=>r.evaluation==='=').length,b=attack.filter(r=>r.evaluation==='/').length;
  const summary=attackEfficiency(expected),legacy=evaluateAnalysisContacts(expected,'A');
  assert.deepEqual([summary.attempts,summary.kills,summary.errors,summary.blocked],[n,k,e,b]);assert.equal(summary.efficiencyPct,n?Math.round((k-e-b)/n*100):null);
  assert.deepEqual([legacy.rated,legacy.kills,legacy.errors,legacy.blocked],[n,k,e,b]);assert.equal(legacy.efficiency,n?Math.round(1000*(k-e-b)/n)/10:null);
  if(set===null){const box=inspectPlayerBoxscore(match,{team,scope:'match',rotation});for(const [field,value] of Object.entries({attempts:n,kills:k,errors:e,blocked:b}))assert.equal(box.players.reduce((sum,r)=>sum+r.attack[field],0),value,field);}
 }
 assert.equal(JSON.stringify(match),before);return comparisons;
}
test('statistics audit: independent oracle for both teams, every set, six rotations, five groupings and custom formulas',()=>{
 const records=[],m={id:'audit',currentSet:1,sets:[]};
 for(let s=1;s<=2;s++){const set={number:s,rallies:[]};m.sets.push(set);for(let r=1;r<=6;r++){
  const rival=7-r,actions=[];for(const team of ['ours','opponent'])for(const [i,skill] of FORMULA_SKILLS.entries())for(let j=0;j<=((s+r+i+(team==='ours'?0:2))%6);j++){
   const evaluation=CONTACT_GRADES[(i+j+r)%6],action={team,skill,evaluation,playerId:team==='ours'?1+j%2:null,playerNumberSnapshot:1+j%2};actions.push(action);records.push({...action,set:s,rotation:team==='ours'?r:rival});}
  set.rallies.push({winner:'ours',rotationBefore:r,opponentRotationBefore:rival,actions});
 }}
 assert.ok(assertRawCounts(records,m)>8000);
});
// Optional real-file audit: no club data is committed. Pass local DVW paths
// explicitly. Standard CI always executes the independent synthetic oracle.
if(process.env.VC_DVW_AUDIT_FILES)test('local DVW corpus: direct source-code counts versus native import and all statistical groupings',t=>{
 const api=require('../../208-vc19320-compatibility-audit.js');
 const files=process.env.VC_DVW_AUDIT_FILES.split(path.delimiter).filter(Boolean);assert.ok(files.length);
 for(const file of files){
  const raw=fs.readFileSync(file,'latin1'),lines=raw.split(/\r?\n/),start=lines.findIndex(l=>l.trim()==='[3SCOUT]');assert.ok(start>=0);
  const parsed=api.parseDVW(raw);
  for(const side of ['home','away']){
   const native=api.nativeDVW(parsed,side,'DMY');const records=[];
   for(const line of lines.slice(start+1)){if(/^\[/.test(line))break;const fields=line.split(';'),code=fields[0].match(/^([*a])(\d{2})([SREABDF])([A-Z~])([#+!\-/=])/);if(!code)continue;
    const home=code[1]==='*';records.push({team:home===(side==='home')?'ours':'opponent',skill:code[3],evaluation:code[5],set:Number(fields[8]),rotation:Number(fields[home?9:10]),opponentRotation:Number(fields[home?10:9])});}
   assert.equal(records.length,native.contacts);const comparisons=assertRawCounts(records,native.match);
   const data=normalizeAnalysisMatch(native.match),profile=defaultFormulaProfile();let matchups=0;
   for(const team of ['ours','opponent'])for(let rotation=1;rotation<=6;rotation++)for(let opponentSetterPosition=1;opponentSetterPosition<=6;opponentSetterPosition++){
    const expected=records.filter(r=>r.team===team&&r.rotation===rotation&&r.opponentRotation===opponentSetterPosition).length;
    const actual=calculateSkillStatistics(data,{...base,team,rotation,opponentSetterPosition,rotationBasis:'setter'},profile,{view:'team',match:native.match});
    assert.equal(actual.recorded,expected,JSON.stringify({file,side,team,rotation,opponentSetterPosition}));matchups++;
   }
   const distribution=require('../../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part'),{createAnalysisRotationSelector}=load('src/features/analytics/analysis-normalizer.ts');let distributionChecks=0;
   for(const team of ['ours','opponent']){
    const attacks=distribution.dvAttackEntries({base:data},team,native.match,false,false,createAnalysisRotationSelector);
    assert.equal(attacks.length,data.rallies.filter(r=>r.closed).flatMap(r=>r.contacts).filter(c=>c.team===team&&c.skill==='A').length);
    for(const entry of attacks){const r=data.rallies.find(r=>r.key===entry.rallyKey),raw=native.match.sets[r.provenance.setIndex].rallies[r.provenance.rallyIndex],expected=raw[team==='ours'?'rotationBefore':'opponentRotationBefore'];assert.equal(entry.setterPosition,Number.isInteger(expected)&&expected>=1&&expected<=6?expected:null);distributionChecks++;}
   }
   t.diagnostic(`${path.basename(file)} (${side}): ${records.length} contacts, ${comparisons} grade comparisons, ${matchups} setter-position matchups, ${distributionChecks} distribution positions`);
  }
 }
});

test('DV4 phase filters use serving team at rally start, independently of winner or contact order',()=>{
 const r=(serving,actions,winner='ours',rot=1)=>({...rally(rot,6,actions,winner),servingBefore:serving});
 const m={id:9,sets:[{number:1,rallies:[r('ours',[a('ours','A','#'),a('opponent','A','='),a('ours','A','+')],'opponent'),r('opponent',[a('ours','A','='),a('opponent','A','#')]),r(null,[a('ours','A','/')]),r('invalid',[a('ours','A','!')]),r('ours',[a('ours','A','#')],null)]},{number:2,rallies:[r('opponent',[a('ours','A','#')])]}]};
 const before=JSON.stringify(m),f={skill:'A',set:1};const k1=calc(m,{...f,phase:'K1'}),k2=calc(m,{...f,phase:'K2'});
 assert.equal(k1.recorded,1);assert.equal(k1.rows[0].counts['='],1);assert.equal(k2.recorded,2);assert.equal(k2.rows[0].counts['#'],1);assert.equal(k2.unknownPhaseRallies,2);assert.equal(calc(m,f).recorded,5);
 assert.equal(calc(m,{...f,team:'opponent',phase:'K1'}).rows[0].counts['='],1);assert.equal(calc(m,{...f,team:'opponent',phase:'K2'}).rows[0].counts['#'],1);assert.equal(calc(m,{...f,phase:'K1',rotation:2}).recorded,0);assert.equal(calc(m,{...f,phase:'K1',set:2}).recorded,1);
 const {queryRallies}=load('src/features/analytics/analysis-query.ts'),data=normalizeAnalysisMatch(m);assert.equal(queryRallies(data,{team:'ours',set:1,phase:'K2',skill:'A'}).contacts.length,k2.recorded);
 assert.throws(()=>calc(m,{...f,phase:'K3'}),/Filtro de fase/);assert.equal(JSON.stringify(m),before);
});
test('DV4 possession relations use adjacent opposite-team codes, not any opposing contact in the rally',()=>{
 const acts=[a('opponent','E','#'),a('opponent','A','+'),a('ours','D','#'),a('ours','E','+'),a('ours','A','#'),a('ours','A','+'),a('opponent','D','+'),a('opponent','E','!'),a('opponent','A','#'),a('ours','A','='),a(null,'D','+'),a('opponent','E','#'),a(null,'A','+'),a('ours','A','/'),a('opponent','D','#')];
 const m={id:42,sets:[{number:1,rallies:[{...rally(1,6,acts),servingBefore:'ours'}]}]};const before=JSON.stringify(m),f={skill:'A',opponentPossession:{relation:'previous-possession',skill:'E',grades:['#']}};
 const prev=calc(m,f);assert.equal(prev.recorded,2);assert.equal(prev.rows[0].counts['#'],1);assert.equal(prev.rows[0].counts['+'],1);assert.equal(prev.excludedByPossession,2);
 const next=calc(m,{...f,opponentPossession:{relation:'successive-possession',skill:'D',grades:['#']}});assert.equal(next.recorded,1);assert.equal(next.rows[0].counts['/'],1);
 assert.equal(calc(m,{...f,phase:'K1'}).recorded,0);assert.equal(calc(m,{...f,phase:'K2'}).recorded,2);
 assert.equal(calc(m,{...f,opponentPossession:{...f.opponentPossession,grades:['!']}}).rows[0].counts['='],1);
 assert.equal(calc(m,{team:'opponent',skill:'A',opponentPossession:{relation:'previous-possession',skill:'E',grades:['+']}}).rows[0].counts['#'],1);
 const data=normalizeAnalysisMatch(m);for(const view of ['player','skill-player','rotation-team','rotation-player'])assert.equal(calculateSkillStatistics(data,{...base,...f},defaultFormulaProfile(),{view,match:m}).recorded,prev.recorded);
 for(const opponentPossession of [{relation:'unknown',skill:'E',grades:[]},{relation:'previous-possession',skill:'C',grades:[]},{relation:'successive-possession',skill:'E',grades:['x']},{relation:'successive-possession',skill:'E',grades:['#','#']}])assert.throws(()=>calc(m,{skill:'A',opponentPossession}),/Filtro de posesión/);
 assert.equal(JSON.stringify(m),before);
});
test('possession matcher does not cross unknown or missing possession, invalid indexes or same-team groups',()=>{
 const {createPossessionRelationMatcher}=load('src/features/analytics/analysis-query.ts');const c=(team,pos,skill)=>({team,possessionKey:pos,skill});const contacts=[c('opponent','1','E'),c('ours','2','A'),c('ours','3','A'),c(null,null,'D'),c('opponent','4','E'),c('ours',null,'A'),c('opponent','5','E')];
 const match=createPossessionRelationMatcher(contacts,'previous-possession',c=>c.skill==='E');assert.deepEqual(contacts.map((_,i)=>match(i)),[false,true,false,false,false,false,false]);assert.throws(()=>match(-1),/Índice/);assert.throws(()=>createPossessionRelationMatcher(contacts,'previous',()=>true),/posesión/);
 const ui=fs.readFileSync(path.resolve(__dirname,'../../src/features/analytics/formula-profiles/formula-panel.ts'),'utf8');assert.ok(ui.includes('Fase de juego'));assert.ok(ui.includes('Posesión rival'));assert.ok(ui.includes('opponentPossession},p'));assert.ok(ui.includes('possessionRelation,possessionSkill,possessionGrade]'));
});

test('Point Analysis: one point per confirmed rally, complementary codes and nested errors',()=>{
 const {calculatePointAnalysis}=load('src/features/analytics/analysis-operations.ts');
 const r=(servingBefore,winner,actions,rotationBefore=1,opponentRotationBefore=6)=>({servingBefore,winner,actions,rotationBefore,opponentRotationBefore});
 const m={id:1,sets:[{number:1,rallies:[r('ours','ours',[a('ours','S','#'),a('opponent','R','=')]),r('ours','ours',[a('ours','S','+'),a('opponent','A','/'),a('ours','B','#')]),r('ours','ours',[a('ours','S','+'),a('opponent','A','=')]),r('ours','ours',[a('opponent','E','=')]),r('ours','ours',[a('ours','A','#'),a('opponent','D','=')]),r('ours','ours',[]),r('ours','opponent',[a('opponent','A','#')]),r('opponent','opponent',[a('opponent','S','#')],2,5),r('opponent','ours',[a('ours','A','#')],2,5),r(null,'ours',[a('ours','A','#')],null,4),r('ours',null,[a('ours','S','#')]),r('ours','ours',[a('ours','A','#'),a('opponent','A','=')]),r('ours','ours',[a('opponent','A','/')])]}]};
 const before=JSON.stringify(m),data=normalizeAnalysisMatch(m),f={reference:'ours',set:null,rotation:null,detail:false},result=calculatePointAnalysis(data,f),[own,rival]=result.rows;
 assert.deepEqual(own.breakPoint,{attempts:9,won:8,lost:1,percent:88.9});assert.deepEqual(own.sideOut,{attempts:2,won:1,lost:1,percent:50});assert.deepEqual(own.causes,{ace:1,attack:1,block:1,attackError:1,otherError:1,unknown:3});assert.equal(own.opponentErrors,2);assert.equal(rival.breakPoint.won,1);assert.equal(rival.sideOut.won,1);assert.equal(result.unknownWinner,1);assert.equal(result.unknownRotation,1);assert.equal(own.unknownServe,1);
 for(const row of result.rows)assert.equal(Object.values(row.causes).reduce((a,b)=>a+b,0),row.breakPoint.won);
 const detail=calculatePointAnalysis(data,{...f,detail:true});assert.equal(detail.rows.length,14);for(const side of ['ours','opponent']){const rows=detail.rows.filter(r=>r.team===side),base=result.rows.find(r=>r.team===side);assert.equal(rows.reduce((n,r)=>n+r.breakPoint.attempts,0),base.breakPoint.attempts);assert.equal(rows.reduce((n,r)=>n+r.sideOut.won,0),base.sideOut.won);}
 assert.equal(calculatePointAnalysis(data,{...f,reference:'opponent',rotation:5}).rows[1].breakPoint.won,1);assert.equal(calculatePointAnalysis(data,{...f,set:99}).rows[0].breakPoint.percent,null);assert.throws(()=>calculatePointAnalysis(data,{...f,rotation:7}),/Filtro/);assert.equal(JSON.stringify(m),before);
});

test('setter position uses the historical own lineup, not rotation number or current roles',()=>{
 const {createAnalysisRotationSelector}=load('src/features/analytics/analysis-normalizer.ts');
 const slots=Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),i+10]));
 const roles=Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),i===3?'Colocador':'Receptor']));
 const r=(id,change={})=>({...rally(1,6,[a('ours','A','#'),a('opponent','A','+')]),id,servingBefore:'ours',baseLineupBefore:{ours:{...slots}},lineupBefore:{ours:{...slots}},lineupRolesBefore:{ours:{...roles},opponent:{...roles}},...change});
 const m={id:1,lineupRoles:{ours:{p1:'Colocador'}},sets:[{number:1,rallies:[r(1),r(2,{rotationBefore:2,lineupRolesBefore:{ours:{...roles,p4:'Receptor',p1:'Colocador'}}}),r(3,{lineupRolesBefore:{ours:{...roles,p1:'Colocador'}}}),r(4,{lineupBefore:{ours:{...slots,p4:99}}}),r(5,{baseLineupBefore:null}),r(6,{rotationBefore:null}),r(7,{baseLineupBefore:{ours:{...slots,p2:slots.p1}}}),r(8,{lineupRolesBefore:{ours:{...roles,p2:''}}})]}]};
 const before=JSON.stringify(m),data=normalizeAnalysisMatch(m),select=createAnalysisRotationSelector(data,'ours','setter',m);
 assert.deepEqual(data.rallies.map(select),[4,1,null,null,null,4,null,null]);
 assert.deepEqual(data.rallies.map(createAnalysisRotationSelector(data,'ours')), [1,2,1,1,1,null,1,1]);
 assert.ok(data.rallies.every(r=>createAnalysisRotationSelector(data,'opponent','setter',m)(r)===null));
 assert.throws(()=>createAnalysisRotationSelector(data,'ours','setter',{...m,id:2}),/mismo partido/);
 assert.throws(()=>createAnalysisRotationSelector(data,'ours','invalid',m),/Base de rotación/);
 const filter={...base,skill:'A',rotationBasis:'setter'},p=defaultFormulaProfile();
 const stats=calculateSkillStatistics(data,filter,p,{view:'rotation-team',match:m});
 assert.equal(stats.recorded,8);assert.equal(stats.unknownRotationRallies,5);assert.equal(stats.rows.find(row=>row.rotation===4).recorded,2);assert.equal(stats.rows.find(row=>row.rotation===null).recorded,5);
 assert.equal(calculateSkillStatistics(data,{...filter,rotation:4},p,{view:'team',match:m}).recorded,2);
 const {calculatePointAnalysis}=load('src/features/analytics/analysis-operations.ts');
 const detail=calculatePointAnalysis(data,{reference:'ours',set:null,rotation:null,detail:true,rotationBasis:'setter',match:m});
 assert.equal(detail.unknownRotation,5);assert.equal(detail.rows.find(row=>row.team==='ours'&&row.rotation===4).breakPoint.won,2);
 assert.equal(detail.rows.filter(row=>row.team==='ours').reduce((n,row)=>n+row.breakPoint.won,0),8);
 assert.equal(JSON.stringify(m),before);
});
test('opposing setter position filters both Point Analysis and skill rows without guessing unknown positions',()=>{
 const {calculatePointAnalysis}=load('src/features/analytics/analysis-operations.ts');
 const m={id:3,dvImport:{schema:'vc-dvw-native/1'},sets:[{number:1,rallies:[{...rally(1,6,[a('ours','A','#'),a('opponent','A','=')]),servingBefore:'ours'}, {...rally(2,5,[a('ours','A','+')]),servingBefore:'opponent'}, {...rally(3,null,[a('ours','A','-')]),servingBefore:'ours'}]}]};
 const data=normalizeAnalysisMatch(m),p=defaultFormulaProfile(),f={...base,skill:'A',rotationBasis:'setter',opponentSetterPosition:6};
 const result=calculateSkillStatistics(data,f,p,{view:'rotation-team',match:m});
 assert.equal(result.recorded,1);assert.equal(result.unknownOpponentSetterRallies,1);assert.equal(result.rows.find(row=>row.rotation===1).counts['#'],1);
 assert.equal(calculateSkillStatistics(data,{...f,rotation:2},p,{view:'team',match:m}).recorded,0);
 const points=calculatePointAnalysis(data,{reference:'ours',set:1,rotation:null,detail:true,rotationBasis:'setter',opponentSetterPosition:6,match:m});
 assert.equal(points.unknownOpponentSetterRallies,1);assert.equal(points.rows.find(row=>row.team==='ours'&&row.rotation===1).breakPoint.won,1);
 assert.equal(points.rows.find(row=>row.team==='opponent'&&row.rotation===1).sideOut.attempts,1);
 const reverse=calculateSkillStatistics(data,{...f,team:'opponent',opponentSetterPosition:1,rotation:6},p,{view:'team',match:m});assert.equal(reverse.rows[0].counts['='],1);
 assert.throws(()=>calculateSkillStatistics(data,{...f,opponentSetterPosition:7},p,{view:'team',match:m}),/Posición/);
 assert.throws(()=>calculatePointAnalysis(data,{reference:'ours',set:null,rotation:null,detail:false,opponentSetterPosition:0,match:m}),/Posición/);
 const native={...m,dvImport:undefined};const absent=calculateSkillStatistics(normalizeAnalysisMatch(native),f,p,{view:'team',match:native});assert.equal(absent.recorded,0);assert.equal(absent.unknownOpponentSetterRallies,3);
});

test('existing 6×6 matchup projection separates missing positions, winners and service, retains source rally index',()=>{
 const {projectRotationMatchup,calculatePointAnalysis}=load('src/features/analytics/analysis-operations.ts');
 const r=(o,p,servingBefore,winner)=>({...rally(o,p,[a('ours','A','#')],winner),servingBefore});
 const m={id:81,dvImport:{schema:'vc-dvw-native/1'},sets:[{number:1,rallies:[r(1,6,'ours','ours'),r(1,null,'ours','ours'),r(1,6,'opponent','opponent'),r(1,6,null,'ours'),r(1,6,'ours',null),r(7,1,'ours','ours')]},{number:2,rallies:[r(4,3,'opponent','ours')]}]};
 const before=JSON.stringify(m),report=projectRotationMatchup([m],1,'setter');
 assert.equal(report.rows.length,3);assert.equal(report.unknownRotation,2);assert.equal(report.unknownWinner,1);assert.equal(report.unknownServe,1);
 assert.deepEqual(report.rows.map(r=>r.rallyIndex),[1,3,4]);assert.ok(report.rows.every(r=>r.rotationBefore===1&&r.opponentRotationBefore===6&&r.match===m));
 assert.equal(report.rows[0].actions,m.sets[0].rallies[0].actions);assert.equal(report.rows[2].servingBefore,null);
 const points=calculatePointAnalysis(normalizeAnalysisMatch(m),{reference:'ours',set:1,rotation:1,detail:false,rotationBasis:'setter',opponentSetterPosition:6,match:m}).rows[0];
 assert.equal(points.breakPoint.attempts,1);assert.equal(points.sideOut.attempts,1);assert.equal(points.unknownServe,1);
 assert.equal(projectRotationMatchup([m],null,'recorded').rows.length,4);
 const native={...m,dvImport:undefined};assert.equal(projectRotationMatchup([native],null,'setter').rows.length,0);assert.equal(projectRotationMatchup([native],null,'setter').unknownRotation,6);
 assert.equal(JSON.stringify(m),before);assert.throws(()=>projectRotationMatchup([m],0,'recorded'),/Filtro/);
});
test('matchup bridge uses the same typed operations and keeps unavailable bridge empty',()=>{
 const {installAnalysisOperationsBridge}=load('src/features/analytics/analysis-operations-runtime.ts');
 const win={performance:{now:()=>0}},bridge=installAnalysisOperationsBridge(win);
 const m={id:1,sets:[{number:1,rallies:[{...rally(null,1,[]),servingBefore:'ours'}]}]};
 assert.equal(bridge.matchupRows([m],null,'recorded').unknownRotation,1);
 const core=fs.readFileSync(path.resolve(__dirname,'../../legacy-src/scouting/06-staff-planning-and-historical-editor.js.part'),'utf8');
 const wrapper=core.split('\n').find(l=>l.startsWith('function scoutV670Rallies()'));
 const status={textContent:''},controls={'scout-v670-coverage':status,'scout-v670-basis':{value:'recorded'},'scout-v670-set':{value:''}};
 const legacy={functions:{scoutV670Rallies:ctx=>ctx.scoutV670Matches()}};
 const run=new Function('window','$','scoutArr','scoutV670Matches',wrapper+';return scoutV670Rallies()');
 assert.deepEqual(run({...win,VC_SCOUT_ANALYSIS_QUERY_20713:legacy},id=>controls[id],v=>v,()=>[m]),[]);assert.match(status.textContent,/1 sin ambas posiciones/);
 assert.deepEqual(run({VC_SCOUT_ANALYSIS_QUERY_20713:legacy},id=>controls[id],v=>v,()=>[m]),[]);assert.match(status.textContent,/no disponible/);
});

test('all 36 existing matrix cells reconcile confirmed rally counts and phase opportunities with Point Analysis',()=>{
 const {projectRotationMatchup,calculatePointAnalysis}=load('src/features/analytics/analysis-operations.ts');
 const m={id:99,dvImport:{schema:'vc-dvw-native/1'},sets:[{number:1,rallies:[]} ]};
 for(let o=1;o<=6;o++)for(let p=1;p<=6;p++)for(const servingBefore of ['ours','opponent',null])m.sets[0].rallies.push({...rally(o,p,[a('ours','A','#')],o%2?'ours':'opponent'),servingBefore});
 m.sets[0].rallies.push({...rally(null,6,[]),servingBefore:'ours'},{...rally(1,6,[],null),servingBefore:'ours'});
 const normalized=normalizeAnalysisMatch(m),report=projectRotationMatchup([m],null,'setter');
 const layout=fs.readFileSync(path.resolve(__dirname,'../../011-v5115-pdf-rosters-script.js'),'utf8');
 const start=layout.indexOf('/* VC20713_FN_BEGIN:scoutV670Pair */'),end=layout.indexOf('/* VC20713_FN_END:scoutV670Pair */',start);
 const pair=new Function(layout.slice(start,end)+';return scoutV670Pair')();
 const ctx={scoutArr:x=>Array.isArray(x)?x:[],scoutV670Eff:()=>0,scoutV670Pct:(n,d)=>d?Math.round(n/d*100):0,scoutV670Rallies:()=>report.rows};
 let counted=0;
 for(let own=1;own<=6;own++)for(let opp=1;opp<=6;opp++){
  const c=pair(own,opp,report.rows,ctx),ref=calculatePointAnalysis(normalized,{reference:'ours',set:null,rotation:own,detail:false,rotationBasis:'setter',opponentSetterPosition:opp,match:m}).rows[0];
  assert.equal(c.total,3);assert.equal(c.sideTotal,ref.sideOut.attempts);assert.equal(c.sideWon,ref.sideOut.won);assert.equal(c.breakTotal,ref.breakPoint.attempts);assert.equal(c.breakWon,ref.breakPoint.won);assert.equal(c.total-c.sideTotal-c.breakTotal,ref.unknownServe);counted+=c.total;
 }
 assert.equal(counted,108);assert.equal(report.unknownRotation,1);assert.equal(report.unknownWinner,1);
});

test('DV4 historical lineup conditions combine both teams, effective libero and exact position; unknown never matches',()=>{
 const {createLineupMatcher}=load('src/features/analytics/analysis-normalizer.ts');
 const {calculatePointAnalysis}=load('src/features/analytics/analysis-operations.ts');
 const slots=(xs)=>Object.fromEntries(xs.map((x,i)=>['p'+(i+1),x]));
 const own=slots([101,102,103,104,105,106]),opp=slots(['#7 A','#8 B','#9 C','#10 D','#11 E','#12 F']);
 const make=(id,ours,opponent)=>({...rally(1,6,[a('ours','A','#')]),id,servingBefore:'opponent',lineupBefore:{ours,opponent},baseLineupBefore:{ours:own,opponent:opp}});
 const m={id:1,lineup:{ours:own,opponent:opp},sets:[{number:1,rallies:[make(1,own,opp),make(2,{...own,p5:999},opp),make(3,{...own,p4:null},opp),make(4,{...own,p4:101},opp),make(5,own,{...opp,p1:'#17 A'})]}]};
 const before=JSON.stringify(m),data=normalizeAnalysisMatch(m),conditions=[{team:'ours',player:'104',position:4},{team:'opponent',player:'#7 A'}];
 const matcher=createLineupMatcher(data,m,conditions);
 assert.deepEqual(data.rallies.map(matcher),['match','match','unknown','unknown','excluded']);
 const report=calculateSkillStatistics(data,{...base,lineup:conditions},defaultFormulaProfile(),{view:'team',match:m});assert.equal(report.recorded,2);assert.equal(report.unknownLineupRallies,2);
 const point=calculatePointAnalysis(data,{reference:'ours',set:null,rotation:null,detail:false,match:m,lineup:conditions});assert.equal(point.rows[0].sideOut.won,2);assert.equal(point.unknownLineupRallies,2);
 const libero=createLineupMatcher(data,m,[{team:'ours',player:'999'}]);assert.equal(libero(data.rallies[1]),'match');assert.equal(libero(data.rallies[0]),'excluded');
 const old=createLineupMatcher(data,m,[{team:'ours',player:'105',position:5}]);assert.equal(old(data.rallies[1]),'excluded');
 assert.throws(()=>createLineupMatcher(data,{...m,id:2},conditions),/mismo partido/);assert.throws(()=>createLineupMatcher(data,m,[{team:'ours',player:'104',position:9}]),/inválido/);assert.equal(JSON.stringify(m),before);
});

test('DV4 score deviation: generic absolute, signed team-relative, tied and symmetric bands',()=>{
 const {createScoreContextMatcher,SCORE_DEVIATIONS}=load('src/features/analytics/analysis-normalizer.ts');
 const m={id:1,sets:[{number:1,rallies:[0,1,2,3,4,5,-1,-2,-3,-4,-5].map(diff=>({...rally(1,6,[a('ours','A','#')]),scoreBefore:{us:20+diff,opponent:20},scoreAfter:{us:21+diff,opponent:20}}))}]};
 const rs=normalizeAnalysisMatch(m).rallies;
 for(const reference of ['ours','opponent'])for(const deviation of SCORE_DEVIATIONS.filter(x=>x!=='both')){
  const match=createScoreContextMatcher(reference,{deviation});
  const actual=rs.map(match);
  const expected=[0,1,2,3,4,5,-1,-2,-3,-4,-5].map(d=>{const diff=reference==='ours'?d:-d;return (deviation==='none'||(deviation==='tied'?diff===0:deviation.startsWith('±')?Math.abs(diff)<=Number(deviation.slice(1)):deviation.startsWith('+')||deviation.startsWith('-')?diff===Number(deviation):Math.abs(diff)===Number(deviation)))?'match':'excluded';});
  assert.deepEqual(actual,expected,`${reference} ${deviation}`);
 }
});
test('DV4 score range, both teams, fifth-set starting point and unknown snapshots',()=>{
 const {createScoreContextMatcher}=load('src/features/analytics/analysis-normalizer.ts');
 const m={id:1,sets:[{number:1,rallies:[[19,19],[20,18],[20,20],[25,24],[26,25],null,[0,0],[20,null]].map((pair,i)=>({...rally(1,6,[]),scoreBefore:pair?{us:pair[0],opponent:pair[1]}:null,...(i===6?{scoreAfter:{us:0,opponent:0}}:{})}))},{number:5,rallies:[[9,8],[10,9],[10,10],[15,14]].map(([us,opponent])=>({...rally(1,6,[]),scoreBefore:{us,opponent}}))}]};
 const rs=normalizeAnalysisMatch(m).rallies;
 assert.deepEqual(rs.map(createScoreContextMatcher('ours',{from:20,to:25,deviation:'none'})),['excluded','match','match','match','excluded','unknown','unknown','unknown','excluded','match','match','match']);
 assert.deepEqual(rs.map(createScoreContextMatcher('ours',{from:20,to:25,deviation:'both'})),['excluded','excluded','match','match','excluded','unknown','unknown','unknown','excluded','excluded','match','match']);
 assert.equal(createScoreContextMatcher('ours',{from:15,deviation:'none'})(rs[9]),'excluded');
 assert.equal(createScoreContextMatcher('ours',{from:16,deviation:'none'})(rs[8]),'match');
 assert.ok(rs.every(r=>createScoreContextMatcher('ours',{deviation:'none'})(r)==='match'));
 for(const f of [{deviation:'both'},{deviation:'none',from:25,to:20},{deviation:'none',from:-1},{deviation:'none',to:1.2},{deviation:'6'}])assert.throws(()=>createScoreContextMatcher('ours',f),/inválido/);
});
test('score context is shared by skill statistics and Point Analysis, with no mutation',()=>{
 const {calculatePointAnalysis}=load('src/features/analytics/analysis-operations.ts');
 const m={id:42,sets:[{number:1,rallies:[[20,19],[21,20],[22,22],null,[20,19]].map((pair,i)=>({...rally(i===4?2:1,6,[a('ours','A','#'),a('opponent','D','=')]),servingBefore:'opponent',scoreBefore:pair?{us:pair[0],opponent:pair[1]}:null}))}]};
 const before=JSON.stringify(m),data=normalizeAnalysisMatch(m),scoreContext={from:20,deviation:'+1'};
 const f={...base,skill:'A',rotation:1,scoreContext};
 const stats=calculateSkillStatistics(data,f,defaultFormulaProfile());
 const points=calculatePointAnalysis(data,{reference:'ours',set:null,rotation:1,detail:false,scoreContext});
 assert.equal(stats.recorded,2);assert.equal(stats.unknownScoreRallies,1);assert.equal(points.rows[0].sideOut.won,2);assert.equal(points.unknownScoreRallies,1);
 assert.equal(calculateSkillStatistics(data,{...f,scoreContext:undefined},defaultFormulaProfile()).recorded,4);
 assert.equal(calculateSkillStatistics(data,{...f,team:'opponent',rotation:6,skill:'D',scoreContext:{deviation:'-1'}},defaultFormulaProfile()).recorded,3);
 assert.equal(JSON.stringify(m),before);
 const ui=fs.readFileSync(path.resolve(__dirname,'../../src/features/analytics/formula-profiles/formula-panel.ts'),'utf8');assert.equal((ui.match(/scoreContext:scoreActive\?scoreContext:undefined/g)||[]).length,2);assert.match(ui,/unknownScoreRallies/);
});

test('setter distribution uses the same canonical P selector as skill statistics and point analysis',()=>{
 const api=require('../../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
 const {createAnalysisRotationSelector}=load('src/features/analytics/analysis-normalizer.ts');
 const {installAnalysisOperationsBridge}=load('src/features/analytics/analysis-operations-runtime.ts');
 const slots=Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),i+10]));
 const roles=Object.fromEntries(Array.from({length:6},(_,i)=>['p'+(i+1),i===3?'Colocador':'Receptor']));
 const r=(id,change={})=>({...rally(1,6,[a('ours','R','#'),a('ours','E','+'),a('ours','A','#'),a('opponent','D','#'),a('opponent','A','+')]),id,servingBefore:'opponent',baseLineupBefore:{ours:{...slots}},lineupBefore:{ours:{...slots},opponent:{p6:'#9'}},lineupRolesBefore:{ours:{...roles},opponent:{p6:'Setter'}},...change});
 const m={id:101,sets:[{number:1,rallies:[r('valid'),r('ambiguous',{lineupRolesBefore:{ours:{...roles,p1:'Colocador'}}}),r('no-base',{baseLineupBefore:null})]}]};
 const data=normalizeAnalysisMatch(m),projection={base:data},before=JSON.stringify(m),win={};
 const bridge=installAnalysisOperationsBridge(win);assert.equal(bridge.rotationSelector,createAnalysisRotationSelector);
 for(const team of ['ours','opponent']){
  const rows=api.dvAttackEntries(projection,team,m,false,false,bridge.rotationSelector);
  assert.deepEqual(rows.map(e=>e.setterPosition),data.rallies.map(bridge.rotationSelector(data,team,'setter',m)));
  assert.deepEqual(rows.map(e=>e.setterPosition),team==='ours'?[4,null,null]:[null,null,null]);
 }
 const imported={...m,dvImport:{schema:'vc-dvw-native/1'},sets:[{number:1,rallies:[r('source',{rotationBefore:2,opponentRotationBefore:5,lineupBefore:null,lineupRolesBefore:null}),r('missing',{rotationBefore:null,opponentRotationBefore:null})]}]};
 const d=normalizeAnalysisMatch(imported),p={base:d};
 for(const team of ['ours','opponent']){
  const rows=api.dvAttackEntries(p,team,imported,false,false,bridge.rotationSelector);
  assert.deepEqual(rows.map(e=>e.setterPosition),team==='ours'?[2,null]:[5,null]);
  assert.equal(rows[0].onCourtSetterId,'');assert.equal(rows[1].onCourtSetterId,'');
 }
 const state={dvSetter:{...api.dvDefaults(),phase:'',view:'rotation',focus:{rotation:2}}};
 const args={space:'distribution',ctx:{team:'ours',match:imported},projection:p,state,win,status:message=>assert.equal(message,'Distribución exportada.')};
 const output=api.render(args);assert.equal(output.rallies.length,1);assert.equal(output.rallies[0].nativeId,'source');
 let blob;Object.assign(win,{Blob,URL:{createObjectURL:b=>(blob=b,'blob:test'),revokeObjectURL(){}},document:{createElement:()=>({click(){},remove(){}}),body:{appendChild(){}}},setTimeout:f=>f()});
 const rows=api.dvFocus(api.dvFilter(api.dvViewRows(p,'ours',imported,state.dvSetter,bridge.rotationSelector),state.dvSetter),state.dvSetter);
 assert.equal(api.handleClick({...args,button:{dataset:{vc2132Action:'export'}}}).handled,true);
 assert.ok(blob);return blob.text().then(text=>{assert.equal(text.replace(/^\ufeff/,''),api.dvCSV(rows,state.dvSetter).replace(/^\ufeff/,''));assert.equal(JSON.stringify(m),before);});
});
