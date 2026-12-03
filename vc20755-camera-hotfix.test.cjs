const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'036-v760-remote-camera-module.js'),'utf8');
const extract=(name,next)=>src.slice(src.indexOf('function '+name+'('),src.indexOf('function '+next+'('));
const pace=vm.runInNewContext(extract('vcNextDelayFrame','vcScheduleDelayFrame')+';vcNextDelayFrame');
const quality=vm.runInNewContext(extract('qualityConfig','requestPublisherCamera').replace(/async\s*$/,'')+';qualityConfig');
test('remote delay pacing follows target FPS without halving matching input FPS',()=>{
 for(const source of [24,25,30,60,120])for(const target of [24,25,30]){
  let deadline=0,draws=0;
  for(let i=0;i<source*10;i++){
   const next=pace(i*1000/source,deadline,1000/target);
   if(next!==null){draws++;deadline=next;}
  }
  assert.ok(Math.abs(draws-10*Math.min(source,target))<=2,`${source}=>${target}: ${draws}`);
 }
 assert.equal(pace(10000,100,40),10040,'reset after gap');
});
test('fluid publisher profile preserves landscape and portrait, HD profiles unchanged',()=>{
 for(const [q,w,h,fps,bps] of [['540',960,540,24,1200],['720',1280,720,30,2800],['1080',1920,1080,30,5000]]){
  const a=quality(q,'landscape'),b=quality(q,'portrait');
  assert.deepEqual([a.width,a.height,a.fps,a.bitrate],[w,h,fps,bps]);
  assert.deepEqual([b.width,b.height,b.fps,b.bitrate],[h,w,fps,bps]);
 }
});
