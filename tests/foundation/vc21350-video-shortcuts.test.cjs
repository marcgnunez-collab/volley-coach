// V21.35.0 · DV4 p. 102: video shortcuts.
const {test}=require('node:test');
const assert=require('node:assert/strict');
test('shortcut table follows the manual and respects edit boxes',async()=>{
 const v=await import('../../src/features/video/video-shortcuts.mjs');
 const k=(key,code,o={})=>({key,code,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,...o});
 assert.equal(v.shortcutFor(k(' ','Space')),'toggle');assert.equal(v.shortcutFor(k('-','Minus')),'back');assert.equal(v.shortcutFor(k('+','BracketRight')),'forward');
 assert.equal(v.shortcutFor(k(' ','Space'),{editing:true}),null);assert.equal(v.shortcutFor(k('-','Minus'),{editing:true}),null);
 assert.equal(v.shortcutFor(k('F9','F9',{shiftKey:true}),{editing:true}),'toggle');assert.equal(v.shortcutFor(k('F10','F10',{shiftKey:true})),'back');assert.equal(v.shortcutFor(k('F11','F11',{shiftKey:true})),'forward');
 assert.equal(v.shortcutFor(k('R','KeyR',{shiftKey:true})),'slow');assert.equal(v.shortcutFor(k('F','KeyF',{shiftKey:true})),'fast');
 assert.equal(v.shortcutFor(k(' ','Space',{ctrlKey:true})),null);
});
test('actions move 2 s, toggle slow motion and fast forward on the biggest file video',async()=>{
 const v=await import('../../src/features/video/video-shortcuts.mjs');
 const mk=(w,h,o={})=>({duration:100,currentTime:10,paused:true,playbackRate:1,getBoundingClientRect:()=>({width:w,height:h}),play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;},...o});
 const small=mk(100,50),big=mk(800,450),live=mk(1600,900,{srcObject:{}});
 assert.equal(v.pickVideo([small,big,live]),big);assert.equal(v.pickVideo([mk(10,10,{duration:NaN})]),null);
 v.applyShortcut(big,'back');assert.equal(big.currentTime,8);v.applyShortcut(big,'forward');v.applyShortcut(big,'forward');assert.equal(big.currentTime,12);
 v.applyShortcut(big,'toggle');assert.equal(big.paused,false);
 v.applyShortcut(big,'slow');assert.equal(big.playbackRate,.5);v.applyShortcut(big,'slow');assert.equal(big.playbackRate,1);
 v.applyShortcut(big,'fast',3);assert.equal(big.playbackRate,3);v.applyShortcut(big,'fast',3);assert.equal(big.playbackRate,1);
 big.currentTime=1;v.applyShortcut(big,'back');assert.equal(big.currentTime,0);
});
