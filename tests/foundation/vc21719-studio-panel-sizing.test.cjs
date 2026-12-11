'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const mod=()=>import('../../src/features/scouting/workspace/studio-panel-sizing.mjs');
test('panel sizes are bounded and automatic defaults are unchanged',async()=>{
 const {panelDimensions,historyPresets}=await mod();
 assert.deepEqual(panelDimensions({},700),{history:null,control:null});
 assert.deepEqual(panelDimensions({history:60,control:500},800),{history:'42%',control:'300px'});
 assert.deepEqual(panelDimensions({history:5,control:900},480),{history:'25%',control:'182px'});
 assert.deepEqual(panelDimensions({history:33.7,control:225},700),{history:'34%',control:'225px'});
 assert.deepEqual(panelDimensions({history:'42',control:Infinity},NaN),{history:null,control:null});
 assert.deepEqual(historyPresets,{compact:25,standard:31,wide:36});
});
test('presentation settings update and reset CSS variables without touching native nodes or match',async()=>{
 const {createStudioPanelSizing}=await mod();
 class El{
  constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.open=false;this.value='';}
  append(...children){this.children.push(...children);}
  setAttribute(){} addEventListener(name,fn){this.handlers[name]=fn;}
  fire(name){this.handlers[name]?.({stopPropagation(){}});}
  showModal(){this.open=true;} close(){this.open=false;}
 }
 const body=new El('body'),all=[];const document={body,createElement(tag){const e=new El(tag);all.push(e);return e;},getElementById(id){return id==='vc2171-match-control'?{getBoundingClientRect:()=>({height:230})}:all.find(e=>e.id===id);}};
 const properties=new Map(),drawer={style:{getPropertyValue:k=>properties.get(k)||'',setProperty:(k,v)=>properties.set(k,v),removeProperty:k=>properties.delete(k)}};
 const match={score:12},video={},code={value:'7AH#'},native=[match,video,code];let active=true,height=760,preset='standard';
 const controller=createStudioPanelSizing({document},{drawer,active:()=>active,preset:()=>preset,fit:()=>controller.update(height)});
 const byId=id=>all.find(e=>e.id===id),dialog=byId('vc21719-panel-settings'),width=byId('vc21719-history-width'),control=byId('vc21719-control-height');
 controller.button.fire('click');assert.equal(dialog.open,true);assert.equal(width.value,'31');assert.equal(control.value,'230');
 width.value='40';width.fire('input');control.value='280';control.fire('input');assert.equal(properties.get('--vc21719-history'),'40%');assert.equal(properties.get('--vc21719-control'),'280px');
 height=480;controller.update(height);assert.equal(properties.get('--vc21719-control'),'182px');
 controller.clearWidth();controller.update(height);assert.equal(properties.has('--vc21719-history'),false);
 all.find(e=>e.textContent==='Restablecer').fire('click');assert.equal(properties.size,0);
 active=false;controller.sync(false);assert.equal(dialog.open,false);assert.equal(controller.button.hidden,true);controller.button.fire('click');assert.equal(dialog.open,false);
 assert.deepEqual(native,[{score:12},{},{value:'7AH#'}]);assert.equal(body.children.length,1);
});
