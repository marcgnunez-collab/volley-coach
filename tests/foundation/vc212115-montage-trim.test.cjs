'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source='legacy-src/workspaces/video/199-vc19317-video-montage-pro.js.part',m=require('../../'+source);
const seg={id:'a',kind:'action',ref:'a:1:2',label:'Ataque',sourceKey:'file:42',sourceMatchId:'42',start:2,end:6,rate:1,annotations:[],caption:'Nota',extra:'retain'};
test('trim handles use source time, keep rate, preserve minimum duration and never extend original interval',()=>{
 assert.deepEqual(m.dragTrim(seg,'start',3.25,2,6,.5),{start:3.25,end:6,rate:.5});
 assert.deepEqual(m.dragTrim(seg,'end',4.25,3,6,1.5),{start:3,end:4.25,rate:1.5});
 for(const [k,value] of [['start',-100],['end',100],['start',20],['end',-20]]){const r=m.dragTrim(seg,k,value,2,6,1);assert.ok(r.start>=2&&r.end<=6&&r.end-r.start>=.15);}
 assert.equal(m.dragTrim(seg,'start',NaN,2,6,1),null);assert.equal(m.dragTrim(seg,'end',4,1,6,1),null);assert.equal(m.dragTrim(seg,'start',4,2,6,2),null);assert.equal(m.dragTrim(seg,'bad',4,2,6,1),null);
 for(let i=0;i<1000;i++){const start=2+i/1000,end=start+.151+i/1000;for(const k of ['start','end']){const r=m.dragTrim(seg,k,k==='start'?end:start,start,end,1);assert.ok(r&&r.start>=start-0.001&&r.end<=end+0.001&&r.end-r.start>=.15);}}
});
test('minimum duration trim actually moves both handles across all millisecond positions',()=>{
 for(let ms=2000;ms<=5848;ms++){
  const start=ms/1000,r=m.dragTrim(seg,'end',2,start,6,1);
  assert.ok(r&&r.start===start&&r.end<6&&r.end-start>=.15&&r.end-start<=.151000001,`end at ${start}: ${JSON.stringify(r)}`);
 }
 for(let ms=2152;ms<=6000;ms++){
  const end=ms/1000,r=m.dragTrim(seg,'start',6,2,end,1);
  assert.ok(r&&r.end===end&&r.start>2&&r.end-r.start>=.15&&r.end-r.start<=.151000001,`start at ${end}: ${JSON.stringify(r)}`);
 }
});
test('Chromium: native drag and keyboard update only the existing draft; reset, save, stale and recording guards',{timeout:60000},async()=>{
 const {launch}=require('../e2e/chromium.cjs');let b;
 try{b=await launch();await b.command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 const code=fs.readFileSync(source,'utf8'),css=fs.readFileSync('src/styles/video/vc19317-video-montage-pro.css','utf8');
 await b.evaluate(`(()=>{${code}\nconst style=document.createElement('style');style.textContent=${JSON.stringify(css)};document.head.append(style);document.body.innerHTML='<div id="scout-analysis" class="vc19310-active"><select id="v780-match"><option value="42">42</option></select>'+VC_VIDEO_MONTAGE_19317.render().html+'</div>';window.root=document.querySelector('.vc19317-shell');root.querySelector('#vc19314-player-host').innerHTML='<div id="v780-video-frame"><video id="v780-player-video"></video></div>';window.originalVideo=document.getElementById('v780-player-video');const first=${JSON.stringify(seg)};window.match={id:42,video:{sourceKey:'file:42'},videoMontages:[{id:'m',name:'Montaje',segments:[first,{...first,id:'b',start:8,end:10}]}]};window.saves=0;window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[match],save:()=>{saves++;return true;}};window.q=k=>root.querySelector('[data-vc19317-input="'+k+'"]');window.act=a=>VC_VIDEO_MONTAGE_19317.click(window,root.querySelector('[data-vc19317-act="'+a+'"]'));window.fire=(k,v)=>{q(k).value=v;q(k).dispatchEvent(new Event('input',{bubbles:true}));};VC_VIDEO_MONTAGE_19317.mount(window,root,{match},{base:{rallies:[]}});})()`);
 const point=await b.evaluate(`(()=>{const el=q('trim-start');el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.5};})()`);
 await b.command('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await b.command('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1,clickCount:1});await b.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x+12,y:point.y,button:'left',buttons:1});await b.command('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x+12,y:point.y,button:'left',buttons:0,clickCount:1});
 assert.equal(await b.evaluate(`Number(q('start').value)>3&&Number(q('start').value)<6&&saves===0&&match.videoMontages[0].segments[0].start===2`),true);
 await b.command('Page.bringToFront');await b.until('document.hasFocus()&&!document.hidden',10000);await b.evaluate(`q('trim-end').focus()`);await b.until(`document.activeElement===q('trim-end')&&!q('trim-end').disabled`,5000);await b.command('Input.dispatchKeyEvent',{type:'keyDown',key:'Home',code:'Home',windowsVirtualKeyCode:36});await b.command('Input.dispatchKeyEvent',{type:'keyUp',key:'Home',code:'Home',windowsVirtualKeyCode:36});
 const keyboard=await b.evaluate(`({start:Number(q('start').value),end:Number(q('end').value),saves,focus:document.activeElement===q('trim-end')})`);
 assert.ok(keyboard.focus&&keyboard.end-keyboard.start>=.15&&keyboard.end<6&&keyboard.saves===0,JSON.stringify(keyboard));
 assert.equal(await b.evaluate(`(async()=>{await act('reset-segment');if(q('start').value!=='2'||q('end').value!=='6')throw Error('reset');fire('trim-start','3');fire('trim-end','5');fire('rate','0.5');if(q('start').value!=='3'||q('end').value!=='5'||saves)throw Error('draft');if(!root.querySelector('#vc19317-edit-summary').textContent.includes('Borrador'))throw Error('summary');await act('save-segment');const a=match.videoMontages[0].segments[0];if(saves!==1||a.start!==3||a.end!==5||a.rate!==.5||a.extra!=='retain'||a.sourceKey!=='file:42')throw Error('save');window.vcRecordingDiagnostics=()=>({active:true});fire('trim-start','4');if(q('start').value!=='3'||!q('trim-start').disabled||saves!==1)throw Error('recording guard');window.vcRecordingDiagnostics=()=>({active:false});await act('reset-segment');await VC_VIDEO_MONTAGE_19317.click(window,root.querySelectorAll('.vc19317-timeline-block')[1]);if(q('start').value!=='8'||q('trim-start').min!=='8'||q('end').value!=='10')throw Error('selection');fire('trim-start','9');match.videoMontages[0].segments[1].end=9.9;fire('trim-start','9.2');if(q('start').value!=='9'||!q('trim-start').disabled)throw Error('stale');await act('save-segment');if(saves!==1)throw Error('stale write');const panel=root.querySelector('.vc19317-timeline').getBoundingClientRect();for(const k of ['trim-start','trim-end']){const r=q(k).getBoundingClientRect();if(r.left<panel.left-1||r.right>panel.right+1||r.width<=0)throw Error('overflow');}if(root.querySelectorAll('input[type=range][data-vc19317-input^=trim-]').length!==2||document.querySelectorAll('video').length!==1||document.getElementById('v780-player-video')!==originalVideo)throw Error('duplicate');VC_VIDEO_MONTAGE_19317.unmount(window);return true;})()`),true);
 }finally{b?.close();}
});
