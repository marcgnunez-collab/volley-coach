// A real Chromium driver over DevTools pipes, using the browser already
// required by the recovery workflow. No external service or npm dependency.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const http=require('node:http');
const {spawn,spawnSync}=require('node:child_process');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function browserExecutable(){return [process.env.VC_CHROMIUM,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(f=>f&&fs.existsSync(f)&&spawnSync(f,['--version'],{timeout:5000}).status===0);}
async function serve(root){
 root=fs.realpathSync(root);
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
 let down=false;
 const server=http.createServer((req,res)=>{
  if(down){req.socket.destroy();return;}
  try{let name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(name==='/')name='/index.html';const file=path.resolve(root,'.'+name);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('Not found');return;}
   res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
  }catch{res.writeHead(400);res.end('Bad request');}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 return {url:`http://127.0.0.1:${server.address().port}/`,offline:v=>{down=v;if(v)server.closeAllConnections();},close:()=>{server.closeAllConnections();server.close();}};
}
// `profile`: carpeta propia que sobrevive a close(), para reabrir el mismo dispositivo.
// `stubs`: {dirección externa: código} que se sirve desde la prueba en lugar de Internet.
async function launch({profile:kept='',stubs={}}={}){
 const executable=browserExecutable();if(!executable)throw Error('Real Chromium required for published application E2E');
 const profile=kept||fs.mkdtempSync(path.join(os.tmpdir(),'vc-e2e-'));
 const child=spawn(executable,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--disable-extensions','--no-first-run','--no-default-browser-check','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{detached:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
 let seq=0,buffer='',stderr='',closed=false;const pending=new Map(),events=[];
 child.stderr.on('data',d=>{stderr=(stderr+String(d)).slice(-6000);});
 function fail(error){closed=true;for(const p of pending.values()){clearTimeout(p.timer);p.reject(error);}pending.clear();}
 child.on('error',fail);child.on('exit',(c,s)=>fail(Error(`Chromium exited (${c}/${s}): ${stderr}`)));child.stdio[3].on('error',fail);child.stdio[4].on('error',fail);
 function send(method,params={},sessionId){
  if(closed)return Promise.reject(Error('Chromium pipe closed: '+stderr));
  const id=++seq;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method+' '+stderr));},30000);pending.set(id,{resolve,reject,timer});child.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0');});
 }
 child.stdio[4].setEncoding('utf8');child.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))!==-1){const raw=buffer.slice(0,end);buffer=buffer.slice(end+1);if(!raw)continue;const msg=JSON.parse(raw);if(msg.id){const p=pending.get(msg.id);if(!p)continue;pending.delete(msg.id);clearTimeout(p.timer);if(msg.error)p.reject(Error(msg.error.message));else p.resolve(msg.result);}else{events.push(msg);if(msg.method==='Page.javascriptDialogOpening')void send('Page.handleJavaScriptDialog',{accept:msg.params.type==='confirm'},msg.sessionId).catch(()=>{});}}});
 function close(){try{if(child.pid)process.kill(-child.pid,'SIGKILL');}catch{if(!closed)child.kill('SIGKILL');}fail(Error('Browser closed'));if(!kept)try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
 try{
  // Use the browser's own startup page: avoid allocating a second renderer on busy CI.
  const {targetInfos}=await send('Target.getTargets');
  const targetId=targetInfos.find(t=>t.type==='page'&&t.url==='about:blank')?.targetId||(await send('Target.createTarget',{url:'about:blank'})).targetId;
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const command=(method,params)=>send(method,params,sessionId);
  await command('Runtime.enable');await command('Page.enable');await command('Network.enable');
  // Refuse every external request, including cloud, CDN and remote media. The
  // local match scenario must never talk to a live account or Supabase.
  await command('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
  const externalHandler=msg=>{if(msg.method!=='Fetch.requestPaused')return;const p=msg.params;let local=false;const stub=Object.keys(stubs).find(u=>p.request.url.startsWith(u));if(stub){void send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript; charset=utf-8'}],body:Buffer.from(stubs[stub]).toString('base64')},msg.sessionId).catch(()=>{});return;}try{const u=new URL(p.request.url);local=(u.protocol==='http:'&&u.hostname==='127.0.0.1')||['data:','blob:','about:'].includes(u.protocol);}catch{}void send(local?'Fetch.continueRequest':'Fetch.failRequest',local?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'},msg.sessionId).catch(()=>{});};
  // Dispatch request events immediately, in addition to recording diagnostics.
  const push=events.push.bind(events);events.push=(msg)=>{externalHandler(msg);return push(msg);};
  async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
  async function until(expression,timeout=45000){const deadline=Date.now()+timeout;let last;while(Date.now()<deadline){try{last=await evaluate(expression);if(last)return last;}catch(e){last=String(e);}await delay(150);}throw Error('Browser condition timed out: '+expression+' last='+JSON.stringify(last)+' errors='+JSON.stringify(events.filter(e=>e.method==='Runtime.exceptionThrown').slice(-5).map(e=>e.params.exceptionDetails.text)));}
  return {command,evaluate,until,events,close};
 }catch(e){close();throw e;}
}
// Use the visible native control and genuine CDP mouse input. Never mock
// the Fullscreen API or bypass hit testing to make a publication test pass.
async function clickNative(browser,selector){
 const {command,evaluate,until}=browser,query=JSON.stringify(selector);
 await command('Page.bringToFront');await until('document.hasFocus()&&!document.hidden',10000);
 await evaluate(`(()=>{const el=document.querySelector(${query});if(!el)throw Error('Missing click target');el.scrollIntoView({block:'center',inline:'center'});return true;})()`);
 const point=await until(`(()=>{const el=document.querySelector(${query});if(!el||el.disabled)return false;const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return r.width>0&&r.height>0&&el.contains(document.elementFromPoint(x,y))?{x,y}:false;})()`,10000);
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
 await command('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1,clickCount:1});
 await command('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',buttons:0,clickCount:1});
}
async function expectFullscreen(browser,selector,enter){
 const query=JSON.stringify(selector);
 await browser.evaluate(`(()=>{window.__vcFullEvents=[];const log=e=>{if(window.__vcFullEvents.length<20)window.__vcFullEvents.push({type:e.type,target:e.target.id||e.target.tagName,full:document.fullscreenElement?.tagName||null,trusted:e.isTrusted,activation:navigator.userActivation.isActive})};document.addEventListener('fullscreenchange',log,{capture:true});document.addEventListener('fullscreenerror',log,{capture:true});document.querySelector(${query})?.addEventListener('click',log,{capture:true,once:true});return true;})()`);
 try{await clickNative(browser,selector);await browser.until(`document.fullscreenElement===${enter?'document.documentElement':'null'}&&document.querySelector(${query}).getAttribute('aria-pressed')==='${enter}'`);}
 catch(error){const diagnostic=await browser.evaluate(`({fullscreen:document.fullscreenElement?.tagName||null,enabled:document.fullscreenEnabled,focus:document.hasFocus(),hidden:document.hidden,pressed:document.querySelector(${query})?.getAttribute('aria-pressed'),status:document.getElementById('vc2171-status')?.textContent,events:window.__vcFullEvents})`).catch(e=>String(e));throw Error('Native fullscreen: '+JSON.stringify(diagnostic),{cause:error});}
}
module.exports={serve,launch,delay,clickNative,expectFullscreen};
