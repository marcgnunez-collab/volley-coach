'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>import('../../src/features/scouting/engine/court-trajectory.mjs');
test('opposing court halves are oriented towards the net and contain every zone once',async()=>{const {courtHalves}=await load();assert.deepEqual(courtHalves.ours,[5,7,4,6,8,3,1,9,2]);assert.deepEqual(courtHalves.opponent,[2,9,1,3,8,6,4,7,5]);assert.deepEqual([...courtHalves.ours].sort(),[1,2,3,4,5,6,7,8,9]);assert.deepEqual([...courtHalves.opponent].reverse(),courtHalves.ours);});
test('all 81 cross-court zone combinations and destination subzones produce a DV draft for either side',async()=>{const {trajectoryDraft}=await load();for(const [raw,team,other,head] of [['7AH#','ours','opponent','*07AH#'],['a12SQ+','opponent','ours','a12SQ+']])for(let o=1;o<=9;o++)for(let d=1;d<=9;d++)for(const sub of ['','A','B','C','D'])assert.equal(trajectoryDraft(raw,{team,zone:o},{team:other,zone:d},sub),head+o+d+sub);});
test('refuses invalid, compound, unknown suffix, cone and same-side inputs; replaces only simple zone suffixes',async()=>{const {trajectoryDraft}=await load(),o={team:'ours',zone:4},d={team:'opponent',zone:1};for(const raw of ['','0AH#','7AH#41B^K1','5SQ1.3-5','7A#','7AH#>C2','7EH#','7ST+','7AH#~X5','7AH#4'])assert.equal(trajectoryDraft(raw,o,d,'B'),null,raw);assert.equal(trajectoryDraft('7AH#25A',o,d,'B'),'*07AH#41B');assert.equal(trajectoryDraft('7AH#',o,o),null);assert.equal(trajectoryDraft('7AH#',o,{...d,zone:10}),null);assert.equal(trajectoryDraft('7AH#',o,d,'X'),null);assert.equal(trajectoryDraft('a7AH#',o,d),null);});
test('stale match, score, rotation, rally, contacts or draft cannot apply',async()=>{const {sameDraftContext}=await load(),a={team:'cadete',id:'1',set:'1',score:'10 – 9',rotation:'2',opponentRotation:'4',serving:'Propio',draft:'7AH#',rally:'11',contacts:'[]',lineup:'[]'};assert.equal(sameDraftContext(a,{...a}),true);for(const k of Object.keys(a))assert.equal(sameDraftContext(a,{...a,[k]:'changed'}),false,k);assert.equal(sameDraftContext(a,null),false);});

// Model the bubbling path of a click as captured before target listeners run.
// This matters because the trajectory renderer replaces the clicked button,
// but the original click can still reach the legacy board's delegated handler.
function trajectoryFixture(){
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.parentElement=null;this.dataset={};this.attributes={};this.listeners={};this.hidden=false;this.value='';this.textContent='';}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  replaceChildren(...nodes){for(const node of this.children)node.parentElement=null;this.children=[];this.append(...nodes);}
  setAttribute(k,v){this.attributes[k]=String(v);}
  removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  getClientRects(){return [1];}
  closest(selector){if(selector==='[data-zone]')return Object.hasOwn(this.dataset,'zone')?this:this.parentElement?.closest(selector)??null;return null;}
  focus(){}
  dispatchEvent(event){event.target=this;const path=[];for(let p=this;p;p=p.parentElement)path.push(p);for(const node of path){for(const fn of node.listeners[event.type]??[])fn(event);if(event.stopped||!event.bubbles)break;}return true;}
  click(){if(!this.disabled)this.dispatchEvent(new FakeEvent('click',{bubbles:true}));}
 }
 class FakeEvent{constructor(type,{bubbles=false}={}){this.type=type;this.bubbles=bubbles;this.stopped=false;}stopPropagation(){this.stopped=true;}}
 const board=new Element('section'),input=new Element('input');board.id='vc1613-board';input.id='v113-video-code';input.value='7AH#';
 const descendants=node=>[node,...node.children.flatMap(descendants)];
 const d={createElement:tag=>new Element(tag),getElementById:id=>[input,...descendants(board)].find(n=>n.id===id),querySelector:()=>null};
 let legacyClicks=0;
 // Same selector contract as the V16.1.7 legacy board: delegated [data-zone].
 board.addEventListener('click',e=>{const z=e.target.closest('[data-zone]');if(z){legacyClicks++;input.value+='.'+z.dataset.zone;}});
 const m={liveRally:{id:1,actions:[]}},snap={id:1,set:1,score:'0 – 0',rotation:1,opponentRotation:1,serving:'Rival',ours:[],opponent:[]};
 const win={document:d,Event:FakeEvent};
 return {win,board,input,m,snap,descendants,legacyClicks:()=>legacyClicks,FakeEvent};
}
test('trajectory buttons never trigger the legacy delegated zone handler; only Apply updates the visible draft',async()=>{
 const {createTrajectoryPanel}=await import('../../src/features/scouting/workspace/trajectory-panel.mjs');
 const f=trajectoryFixture();const panel=createTrajectoryPanel(f.win,{current:()=>({m:f.m,snap:f.snap}),active:()=>true});
 const pick=(side,zone)=>{const button=f.descendants(f.board).find(n=>n.dataset.vc2176Team===side&&n.dataset.vc2176Zone===String(zone));assert.ok(button);assert.equal(button.disabled,false);assert.equal(Object.hasOwn(button.dataset,'zone'),false);button.click();};
 for(const [draft,side,other,expected] of [['7AH#','ours','opponent','*07AH#41B'],['a12SQ+','opponent','ours','a12SQ+41B']]){
  f.input.value=draft;assert.equal(panel.open(),true);
  pick(side,4);assert.equal(f.input.value,draft);pick(other,1);assert.equal(f.input.value,draft);
  const select=f.descendants(f.board).find(n=>n.tagName==='select');select.value='B';select.dispatchEvent(new f.FakeEvent('change',{bubbles:true}));
  const apply=f.descendants(f.board).find(n=>n.tagName==='button'&&n.textContent==='Aplicar al código');assert.equal(apply.disabled,false);apply.click();
  assert.equal(f.input.value,expected);assert.equal(panel.isOpen(),false);assert.equal(f.legacyClicks(),0);assert.deepEqual(f.m.liveRally.actions,[]);
 }
 // Verify that an unrelated legacy board click is still delivered normally.
 const original=f.win.document.createElement('button');original.dataset.zone='2';f.board.append(original);original.click();assert.equal(f.legacyClicks(),1);
});
