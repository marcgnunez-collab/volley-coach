'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');

const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const compiled=()=>import('../../dist-domain/vc2055-domain-core.mjs');
const json=x=>JSON.parse(JSON.stringify(x));

/* Compare the final parser against the verbatim V20.5.38 wrapper fixture.
 * Only roster lookup and unrelated action normalization are stubbed. */
function createParser(legacy=false,lexer,extensions,catalog){
 const source=read('021-core-scouting-v150-monolithic.js');
 const part=(a,b)=>{
  const i=source.indexOf(a),j=source.indexOf(b,i+a.length);
  assert.ok(i>=0&&j>i,'native fragment '+a);return source.slice(i,j);
 };
 const bits=[
  part('function v6108NativeLex(raw){','function scoutV6108ParseRaw(raw,m,oldAction=null){'),
  part('function scoutV6108ParseRaw(raw,m,oldAction=null){','// Quick-code console'),
  legacy?read('test-audit/fixtures/v20539-direction-block-wrappers.txt'):
   part('const v20540ParserBase=scoutV6108ParseRaw;','window.v680ParseCode'),
  part('const v20538ExtensionStats=','/* V20.5.39 · This former V8.6 parser wrapper'),
  part('function v870LegacyExtension(original){','/* V20.5.39 · This former V8.7 parser wrapper'),
  part('function v880LegacyExtension(original){','/* V20.5.39 · One canonical extension wrapper'),
  legacy?read('test-audit/fixtures/v20538-parser-extensions.txt'):
   part('const v20539ParserBase=scoutV6108ParseRaw;','window.v680ParseCode')
 ].join('\n');
 const count={normalize:0,code:0};
 const context={
  window:{...(catalog?{VC_SCOUT_SPEED_2021:catalog}:{}),...(lexer?{VC_SCOUT_LEXER_20537:lexer}:{}),
   ...(extensions?{VC_SCOUT_EXTENSIONS_20538:extensions}:{})},
  scoutV6108IsContactSkill:skill=>skill==='R'||skill==='D',
  scoutV6108NormalizeZoneInput:(skill,start,end)=>({
   startZone:start||'',endZone:end||'',contactZone:end||start||''}),
  scoutV6108InferSource:()=>{},
  scoutFindOwnByNumber:n=>n==='99'?null:{id:Number(n),number:n,name:'TEST'},
  scoutPlayer:id=>({number:String(id)}),
  scoutFindOpponentByNumber:n=>String(n),
  scoutNormalizeAction:action=>{count.normalize++;return action;},
  scoutBuildCode:action=>{count.code++;return action.code||'';},
  v830InferReceptionMeta:()=>{},v840InferBlockTarget:()=>{},
  v870SkillFromRaw:s=>s.match(/^(?:R)?\d+([SREABDFC])/)?.[1]||'',
  v880DataVolleyFields:()=>({})
 };
 vm.runInNewContext(bits+'\nthis.parseNative=scoutV6108ParseRaw;',context,{timeout:2000});
 return {parse:(raw,oldAction=null,match={id:42,status:'live'})=>json(context.parseNative(raw,match,oldAction)),
  count,context};
}

test('all new Data Volley cheat sheet examples parse with the native engine',()=>{
 const {parse}=createParser();
 const examples=[...read('src/app/html/runtime.html').matchAll(/v841UseCode\('([^']+)'\)/g)].map(m=>m[1]);
 assert.ok(examples.length>=25);
 for(const code of examples){const result=parse(code);assert.ok(result.action&&!result.error,code+': '+JSON.stringify(result));}
});
test('DV team, type and zones retain their typed semantics',()=>{
 const {parse}=createParser();
 const a=parse('a12AH#41B').action;assert.equal(a.dvInputCode,'a12AH#41B');assert.equal(a.dvHitType,'H');assert.equal(a.startZone,'4');assert.equal(a.endZone,'1B');
 assert.equal(parse('7RM#6').action.dvHitType,'M');assert.equal(parse('7AT#').action.attackTempo,'O');assert.equal(parse('7AN#').action.attackTempo,'T');assert.equal(parse('3EQ+K1').action.setterCall,'K1');
 assert.ok(parse('a12SX#').error);assert.ok(parse('7AH#99Z').error);
});
test('historical native codes remain unchanged',()=>{
 const modern=createParser(),legacy=createParser(true);
 for(const code of ['12A#.4B>5D::K1~T','R7R+.6A','12A#.4B>C5','3B#.4&12','7E+::31~Q|F%RAP?S1$X','12S#~U','BAD'])assert.deepStrictEqual(modern.parse(code),legacy.parse(code),code);
});

test('expanded DV compound contacts are accepted by the native parser with both zones',()=>{
 const {parse}=createParser();
 for(const c of ['*05SQ+15','a03RQ-15','a04SQ-','*08RQ#','*05SH-17','a02RH#17','a03AQ/','*04BQ#','*07AH-','a12DH#'])assert.ok(parse(c).action,c+': '+JSON.stringify(parse(c)));
 const r=parse('a03RQ-15').action;assert.equal(r.startZone,'1');assert.equal(r.endZone,'5');assert.equal(r.dvHitType,'Q');
});

test('catalog shorthand uses the same native parser, freezes its actual definition and preserves historical codes',()=>{
 const source=read('213-vc2021-scouting-speed-pro.js'),store=new Map();
 const window={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
 vm.runInNewContext(source,{window});const api=window.VC_SCOUT_SPEED_2021,match={id:42};
 api.saveCatalog(match,'ours','X5;Tenso por 4;T;4;F');api.saveCatalog(match,'opponent','X5;Rival alto;H;2;B');
 const {parse}=createParser(false,null,null,api);
 const a=parse('12X5#5D').action;assert.equal(a.attackCode,'X5');assert.equal(a.dvHitType,'T');assert.equal(a.startZone,'4');assert.equal(a.endZone,'5D');assert.equal(a.dvCombinationInput,'12X5#5D');assert.equal(a.dvCombinationLabel,'Tenso por 4');assert.equal(a.dvCombinationTarget,'F');
 const r=parse('a12X5+').action;assert.equal(r.attackCode,'X5');assert.equal(r.dvHitType,'H');assert.equal(r.startZone,'2');assert.equal(r.dvCombinationLabel,'Rival alto');
 assert.ok(parse('12ZZ#').error);api.saveCatalog(match,'ours','X5;Nuevo;Q;3');assert.equal(a.dvCombinationLabel,'Tenso por 4');assert.equal(parse('12X5#').action.startZone,'3');
 assert.equal(parse('12AH#41').action.endZone,'1');
});

 test('isolated setter call passes native parser and records only explicit observed zone',()=>{
 const source=read('213-vc2021-scouting-speed-pro.js'),store=new Map();const window={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
 vm.runInNewContext(source,{window});const api=window.VC_SCOUT_SPEED_2021;
 const m={id:42,status:'live',lineup:{ours:{p1:3}},lineupRoles:{ours:{p1:'Colocador'}},liveRally:{actions:[{team:'ours',skill:'R',evaluation:'#'}]}};
 api.saveCalls(m,'ours','K1;Delante;6>3;2;Q;+');const {parse}=createParser(false,null,null,api);
 const a=parse('K1#3A',null,m).action;assert.equal(a.skill,'E');assert.equal(a.setterCall,'K1');assert.equal(a.evaluation,'#');assert.equal(a.contactZone,'3A');assert.equal(a.startZone,'3A');assert.equal(a.dvSetterCallInput,'K1#3A');assert.equal(a.dvSetterCallPath,'6>3');
 const b=parse('K1',null,m).action;assert.equal(b.evaluation,'+');assert.ok(!b.contactZone);assert.ok(!b.startZone);
 assert.ok(parse('K1+',a,m).error);assert.ok(parse('K1',null,{...m,liveRally:{actions:[a]}}).error);
});

test('linked edit uses actual native parser and preserves DV hit type and source metadata',()=>{
 const {parse}=createParser(),box={exports:{}};vm.runInNewContext(read('legacy-src/workspaces/scouting/196-vc19315-scouting-editor-pro.js.part'),{module:box});const editor=box.exports;
 const original=[{...parse('*05SQ+15').action,id:1,code:'5S+.1>5~JP',dvCompoundInput:'5SQ1.3-5',videoTime:11},{...parse('a03RQ-15').action,id:2,code:'R3R-.1>5~JP',dvCompoundInput:'5SQ1.3-5',sourceActionId:1,videoTime:12}];
 const win={VC_SCOUT_CORE:{parse:(code,match,old)=>parse(code,old,match)}},match={id:1};const draft=editor.draftFrom(original);draft[1].code='a03RQ#15';
 const preview=editor.linkedPreview(win,match,original,draft,1);assert.equal(preview.options?.[0]?.display,'*05SQ-15',JSON.stringify(preview));assert.ok(editor.stageLinked(win,match,original,draft,1,'-').ok);
 const result=editor.validateDraft(win,match,original,draft);assert.ok(result.actions,result.error);assert.deepEqual(json(result.actions.map(x=>x.dvInputCode)),['*05SQ-15','a03RQ#15']);assert.deepEqual(json(result.actions.map(x=>x.videoTime)),[11,12]);assert.equal(result.actions[1].sourceActionId,1);
});

// The two-court draft is consumed by the actual parser, not a second registration engine.
test('dual court zone drafts round-trip through the native parser',async()=>{
 const {trajectoryDraft}=await import('../../src/features/scouting/engine/court-trajectory.mjs'),{parse}=createParser();
 for(const [raw,team,other] of [['7AH#','ours','opponent'],['a12SQ+','opponent','ours']])for(const sub of ['','A','B','C','D']){
  const code=trajectoryDraft(raw,{team,zone:4},{team:other,zone:1},sub),a=parse(code).action;assert.ok(a,code);assert.equal(a.team,team);assert.equal(a.startZone,'4');assert.equal(a.endZone,'1'+sub);
 }
});

test('automatic set X uses the real native parser, preserves catalogue metadata and does not invent tempo',async()=>{
 const {prepareAutomaticSet}=await import('../../src/features/scouting/engine/automatic-set.mjs');
 const source=read('213-vc2021-scouting-speed-pro.js'),store=new Map(),window={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
 vm.runInNewContext(source,{window});const api=window.VC_SCOUT_SPEED_2021;
 const players=Array.from({length:6},(_,i)=>({id:i+1,number:i+1,position:i===0?'Colocador':'Receptor'})),m={id:42,status:'live',lineup:{ours:Object.fromEntries(players.map((p,i)=>['p'+(i+1),p.id])),opponent:Object.fromEntries(players.map((p,i)=>['p'+(i+1),'#'+(i+7)]))},liveRally:{actions:[{team:'ours',skill:'R',evaluation:'#'}]}},s={finished:false};
 api.saveCatalog(m,'ours','X5;Tenso por 4;T;4;F');const native=createParser(false,null,null,api),opts={enabled:true,players,parse:(c,m)=>native.parse(c,null,m),rivalRole:n=>n===7?'Setter':''};
 for(const c of ['2AH#X','2AH#41BX','2X5#5DX']){const p=prepareAutomaticSet(c,m,s,opts);assert.ok(!p.error,JSON.stringify(p));assert.equal(p.actions.length,2);assert.equal(p.actions[0].skill,'E');assert.equal(p.actions[0].evaluation,'#');assert.equal(p.actions[0].dvAutomaticSet,true);assert.equal(p.actions[0].dvHitType,'');assert.equal(p.actions[0].setTempo,'');assert.equal(p.actions[1].skill,'A');}
 assert.equal(prepareAutomaticSet('2X5#5DX',m,s,opts).actions[1].dvCombinationLabel,'Tenso por 4');assert.equal(prepareAutomaticSet('1AH#X',m,s,opts).actions.length,1);
 m.liveRally.actions=[{team:'opponent',skill:'D',evaluation:'+'}];const rival=prepareAutomaticSet('a8AH#X',m,s,opts);assert.ok(!rival.error,JSON.stringify(rival));assert.equal(rival.actions[0].team,'opponent');assert.equal(Number(rival.actions[0].playerNumberSnapshot),7);
});

test('DV4 extension composer round-trips every offered symbol through the native parser',async()=>{
 const {readExtensionDraft:r,buildExtensionDraft:b,extensionOptions:o}=await import('../../src/features/scouting/engine/code-extensions.mjs'),{parse}=createParser();
 for(const skill of ['S','R','A','B','D','E','F'])for(const grade of ['#','+','!','-','/','=']){
  const base=r('*07'+skill+'H'+grade),options=o(skill,grade);assert.ok(base);
  for(const [field,choices] of Object.entries(options))for(const {value} of choices){const code=b(base,{[field]:value,custom:'WH12'}),p=parse(code);assert.ok(p.action&&!p.error,code+': '+JSON.stringify(p));assert.equal(p.action.skill,skill);assert.equal(p.action.evaluation,grade);assert.equal(p.action.dvInputCode,code);assert.equal(p.action.customCode,'WH12');if(field==='subtype')assert.equal(p.action.dvInputSubtype,value);if(field==='players')assert.equal(p.action.dvInputPlayers,value);if(field==='special')assert.equal(p.action.specialCode,value);}
 }
 const p=parse(b(r('a7AH#41B'),{subtype:'H',players:'2',special:'X',custom:'WH12'})).action;assert.equal(p.team,'opponent');assert.equal(p.startZone,'4');assert.equal(p.endZone,'1B');assert.equal(String(p.blockers),'2');assert.equal(p.specialCode,'X');assert.equal(p.customCode,'WH12');
});

test('configured normalization uses the complete native parser and preserves observed fields',async()=>{
 const {normalizeConfiguredDraft:n,serveOriginZones}=await import('../../src/features/scouting/engine/code-normalization.mjs'),{parse}=createParser(),p={serveOrigin:true,twoHands:true};
 for(const prefix of ['*','a'])for(const z of serveOriginZones){const c=n(prefix+'7SQ#'+z,undefined,p,false).code,a=parse(c).action;assert.ok(a,c);assert.equal(a.startZone,z);assert.equal(a.dvHitType,'Q');assert.equal(a.evaluation,'#');assert.equal(a.team,prefix==='a'?'opponent':'ours');assert.ok(!a.endZone);}
 for(const raw of ['7EH#','a7EQ+4B','7EH#K1F41B~~UABC']){const c=n(raw,undefined,p,false).code,a=parse(c).action;assert.ok(a,c);assert.equal(a.skill,'E');assert.equal(a.skillSubtype,'2H');assert.equal(a.dvInputSubtype,'2');assert.equal(a.dvInputCode,c);}
 const a=parse(n('7EH#K1F41B~~UABC',undefined,p,false).code).action;assert.equal(a.setterCall,'K1');assert.equal(a.dvSetType,'F');assert.equal(a.contactZone,'1B');assert.equal(a.customCode,'ABC');
});

test('linked edit uses configured grade table and stages type correction with the native parser',async()=>{
 const {linkedGradeMap,preserveServeTypeEdit,linkedTypeProposal,replaceServeType}=await import('../../src/features/scouting/engine/linked-code-edit.mjs');
 const {compoundDefaults}=await import('../../src/features/scouting/engine/compound-profile.mjs');
 const {parse}=createParser(),box={exports:{}};vm.runInNewContext(read('legacy-src/workspaces/scouting/196-vc19315-scouting-editor-pro.js.part'),{module:box});const editor=box.exports;
 const profile=compoundDefaults();profile.R['-']='!';const match={id:1};
 for(const prefix of ['*','a']){
 const other=prefix==='*'?'a':'*';const original=[{...parse(prefix+'05SQ+15').action,id:1,code:(prefix==='a'?'R':'')+'5S+.1>5~JP',dvCompoundInput:'5SQ1.3-5',videoTime:11},{...parse(other+'03RQ-15').action,id:2,code:(other==='a'?'R':'')+'3R-.1>5~JP',dvCompoundInput:'5SQ1.3-5',sourceActionId:1,videoTime:12,customEvidence:'keep'}];
 const win={VC_SCOUT_CORE:{parse:(code,m,old)=>parse(code,old,m),build:a=>a.code.replace(/~(?:JP|JF|F)$/, '~'+(a.skill==='R'?a.receivedServeType:a.serveType))},VC_COMPOUND_PROFILE_2174:{linkedGrades:(m,s)=>linkedGradeMap(profile,s),preserveServeTypeEdit,linkedTypeProposal,replaceServeType}};
 const grades=editor.draftFrom(original);assert.equal(editor.linkedPreview(win,match,original,grades,1).options[0].grade,'!');profile.R['-']=null;assert.ok(editor.linkedPreview(win,match,original,grades,1).error);profile.R['-']='!';
 for(const index of [0,1]){
  const draft=editor.draftFrom(original),before=JSON.stringify(original);draft[index].code=original[index].dvInputCode.replace(/Q(?=[#+!\-/=])/,'M');
  const preview=editor.linkedTypePreview(win,match,original,draft,index);assert.ok(preview.code,JSON.stringify(preview));assert.equal(preview.target,1-index);assert.equal(draft[1-index].code,original[1-index].code);
  assert.ok(editor.stageLinkedType(win,match,original,draft,index).ok);const saved=editor.validateDraft(win,match,original,draft);assert.ok(saved.actions,saved.error);
  assert.deepEqual(json(saved.actions.map(a=>a.dvHitType)),['M','M']);assert.deepEqual(json(saved.actions.map(a=>a.evaluation)),['+','-']);assert.equal(saved.actions[0].serveType,'JF');assert.equal(saved.actions[1].receivedServeType,'JF');
  assert.deepEqual(json(saved.actions.map(a=>a.videoTime)),[11,12]);assert.equal(saved.actions[1].sourceActionId,1);assert.equal(saved.actions[1].customEvidence,'keep');assert.equal(saved.actions[0].startZone,original[0].startZone);assert.equal(saved.actions[1].endZone,original[1].endZone);assert.equal(JSON.stringify(original),before);
 }
 const bad=editor.draftFrom(original);bad[0].code=original[0].dvInputCode.replace('Q+15','M+16');assert.ok(editor.linkedTypePreview(win,match,original,bad,0).error);
 const both=editor.draftFrom(original),before=JSON.stringify(both);assert.equal(editor.linkedBothTypes(win,match,original,both,0,'H').changes.length,2);assert.equal(JSON.stringify(both),before);assert.ok(editor.stageBothTypes(win,match,original,both,1,'H').ok);assert.deepEqual(json(editor.validateDraft(win,match,original,both).actions.map(a=>a.dvHitType)),['H','H']);assert.ok(editor.stageBothTypes(win,match,original,both,0,'Q').ok);assert.deepEqual(json(editor.validateDraft(win,match,original,both).actions.map(a=>a.dvHitType)),['Q','Q']);
 const rejected=editor.draftFrom(original);rejected[1].code=original[1].dvInputCode.replace('-15','+15');const snapshot=JSON.stringify(rejected);assert.ok(editor.stageBothTypes(win,match,original,rejected,0,'H').error);assert.equal(JSON.stringify(rejected),snapshot);
 }
});

// OpenVolley datavolley 1.18.10, example_data.dvw, [3SCOUT].
// These contact codes omit only trailing optional positions. Their literal
// representation must remain available, including the lowercase visitor prefix.
test('real shortened fixed-slot DVW codes preserve observed fields in the native parser',()=>{
 const {parse}=createParser();
 const cases=[
  ['*06SM#~~~18C',{team:'ours',skill:'S',evaluation:'#',startZone:'1',endZone:'8C'}],
  ['a06RM=~~~18CW4',{team:'opponent',skill:'R',evaluation:'=',startZone:'1',endZone:'8C',dvInputSubtype:'W',dvInputPlayers:'4'}],
  ['a10EH#KEF',{team:'opponent',skill:'E',evaluation:'#',setterCall:'KE',dvSetType:'F'}],
  ['a13AH+VV~76~H',{team:'opponent',skill:'A',evaluation:'+',attackCode:'VV',startZone:'7',endZone:'6',dvInputSubtype:'H'}],
  ['*06DH-~~~76',{team:'ours',skill:'D',evaluation:'-',startZone:'7',endZone:'6'}]
 ];
 for(const [code,expected] of cases){const result=parse(code);assert.ok(result.action&&!result.error,code+': '+JSON.stringify(result));assert.equal(result.action.dvInputCode,code);for(const [field,value] of Object.entries(expected))assert.equal(result.action[field],value,code+' '+field);}
 for(const code of ['a07AH#~~~4~B','a07AH#X5F','a07AH#~~~41Z','a07AH#~~~41BH9'])assert.ok(parse(code).error,code);
});
test('existing extension assistant retains shortened fixed fields and configured normalization never replaces explicit ones',async()=>{
 const {readExtensionDraft:r,buildExtensionDraft:b}=await import('../../src/features/scouting/engine/code-extensions.mjs');
 const {normalizeConfiguredDraft:n}=await import('../../src/features/scouting/engine/code-normalization.mjs');
 const {parse}=createParser();
 for(const code of ['*06SM#~~~18C','a06RM=~~~18CW4','a13AH+VV~76~H','*06DH-~~~76','a10EH#KEF']){
  const base=r(code);assert.ok(base,code);const before=JSON.stringify(base),edited=b(base,{custom:'WH'});assert.equal(JSON.stringify(base),before);const p=parse(edited);assert.ok(p.action&&!p.error,edited);assert.equal(p.action.customCode,'WH');assert.equal(p.action.team,code.startsWith('a')?'opponent':'ours');
 }
 const p={serveOrigin:true,twoHands:true};
 assert.equal(n('*06SM#~~~18C',undefined,p,false).code,'*06SM#~~~18C');
 assert.ok(n('*06SM#~~~28C',undefined,p,false).error);
 assert.equal(n('a10EH#KEF',undefined,p,false).code,'a10EH#KEF~~~2~~');
 assert.equal(n('a10EH#KEF~~~1',undefined,p,false).code,'a10EH#KEF~~~1');
 assert.equal(r('a07AH#~~~4~B'),null);
});
