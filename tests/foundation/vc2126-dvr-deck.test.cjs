// VC1 21.26.0 · DVR deck of the Match Control prototype over the existing Live Delay engine.
const {test}=require('node:test');
const assert=require('node:assert/strict');
test('mark target subtracts the real delay only while watching Delay',async()=>{
 const {markOffset}=await import('../../src/features/scouting/workspace/studio-dvr-deck.mjs');
 assert.equal(markOffset('live',{running:true,actualDelay:8}),0);
 assert.equal(markOffset('delay',{running:false,actualDelay:8}),0);
 assert.equal(markOffset('delay',{running:true,actualDelay:8,maxBufferSeconds:120}),8);
 assert.equal(markOffset('delay',{running:true,actualDelay:null,delaySeconds:5}),5);
 assert.equal(markOffset('delay',{running:true,actualDelay:-1}),0);
});
test('code markers fall inside the buffer, newest at the live edge',async()=>{
 const {markerFraction}=await import('../../src/features/scouting/workspace/studio-dvr-deck.mjs');
 assert.equal(markerFraction(120,120,60),1);
 assert.equal(markerFraction(90,120,60),0.5);
 assert.equal(markerFraction(50,120,60),null);
 assert.equal(markerFraction(130,120,60),null);
 assert.equal(markerFraction('x',120,60),null);
});
