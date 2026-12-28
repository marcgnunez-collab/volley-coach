// Nube de mentira para los ensayos: guarda una fila `volley_state` en memoria,
// con la misma comprobación de versión y las funciones de V21.50.0. La app real
// recibe esta librería en lugar de supabase-js, así que nunca sale a Internet.
const http=require('node:http');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const clone=v=>JSON.parse(JSON.stringify(v));

/* `mode(dispositivo,valor)`: ok · offline (se corta) · hang (no contesta) · error (500) · lost (guarda y no llega la respuesta). */
async function fakeCloud({latency=15}={}){
 const {apply}=await import(pathToFileURL(path.resolve(__dirname,'../../src/infrastructure/sync/cloud-changes.mjs')).href);
 const modes=new Map(),streams=new Map(),presence=new Map(),log=new Map();
 const cloud={row:null,writes:0,conflicts:0,history:[]};
 const emit=(to,message)=>{if(modes.get(to)!==undefined&&modes.get(to)!=='ok')return;streams.get(to)?.write('data: '+JSON.stringify(message)+'\n\n');};
 const everyone=(message,except)=>{for(const id of streams.keys())if(id!==except)emit(id,message);};
 function commit(state,stamp,from){
  cloud.row={state:clone(state),updated_at:stamp};cloud.writes++;cloud.history.push({at:Date.now(),from,stamp});
  setTimeout(()=>everyone({type:'postgres_changes',payload:{new:{updated_at:stamp}}}),5);
 }
 function run(device,q){
  if(q.op==='select')return {data:cloud.row&&(q.columns==='updated_at'?{updated_at:cloud.row.updated_at}:cloud.row)};
  if(q.op==='insert'){if(cloud.row)return {error:{code:'23505',message:'duplicate key'}};commit(q.body.state,q.body.updated_at,device);return {data:{updated_at:cloud.row.updated_at}};}
  if(q.op==='update'){
   if((cloud.row?.updated_at??null)!==(q.stamp??null)){cloud.conflicts++;return {data:null};}
   commit(q.body.state,q.body.updated_at,device);return {data:{updated_at:cloud.row.updated_at}};
  }
  if(q.op==='vc2150_push'){
   if(cloud.row?.updated_at!==q.args.p_from){cloud.conflicts++;return {data:{conflict:true}};}
   const next=apply(cloud.row.state,q.args.p_patch);log.set(q.args.p_from,{to:q.args.p_to,patch:q.args.p_patch});
   commit(next,q.args.p_to,device);return {data:{stamp:q.args.p_to}};
  }
  if(q.op==='vc2150_since'){
   const patches=[];let at=q.args.p_from;
   while(at!==cloud.row?.updated_at){const x=log.get(at);if(!x)return {data:{full:true}};patches.push(x.patch);at=x.to;}
   return {data:{stamp:at,patches}};
  }
  return {error:{code:'PGRST202',message:'Could not find '+q.op}};
 }
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1'),device=url.searchParams.get('device'),mode=modes.get(device)||'ok';
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');
  if(req.method==='OPTIONS'){res.end();return;}
  if(mode==='offline'){req.socket.destroy();return;}
  if(url.pathname==='/live'){
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});res.write('data: {"type":"ready"}\n\n');
   streams.get(device)?.destroy();streams.set(device,res);
   req.on('close',()=>{if(streams.get(device)===res){streams.delete(device);presence.delete(device);everyone({type:'presence',state:Object.fromEntries(presence)});}});return;
  }
  let text='';req.setEncoding('utf8');req.on('data',d=>{text+=d;});req.on('end',()=>setTimeout(()=>{
   if(mode==='hang')return;
   const q=JSON.parse(text);
   if(url.pathname==='/send'){
    if(q.type==='presence'){presence.set(device,[q.payload]);everyone({type:'presence',state:Object.fromEntries(presence)});}
    else everyone(q,device);
    res.end('{}');return;
   }
   if(mode==='error'){res.writeHead(500);res.end('{"message":"Internal server error"}');return;}
   const answer=run(device,q);
   if(mode==='lost'){req.socket.destroy();return;}
   res.end(JSON.stringify(answer));
  },latency));
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const base=`http://127.0.0.1:${server.address().port}`;
 /* Lo que supabase-js ofrece y la app usa, con sus mismas respuestas ante un corte. */
 const library=device=>`(()=>{
  const base=${JSON.stringify(base)},key='?device='+${JSON.stringify(device)},user={id:'ensayo-club-0001',email:'ensayo@example.invalid'};
  async function ask(q){
   try{const r=await fetch(base+'/db'+key,{method:'POST',body:JSON.stringify(q)}),body=await r.json();
    return r.ok?{data:body.data??null,error:body.error??null}:{data:null,error:{...body,code:''}};}
   catch(e){return {data:null,error:{message:e.name+': '+e.message,details:'',hint:'',code:''}};}
  }
  function from(){const q={op:'select'};const b={select(c){if(q.op==='select')q.columns=c;return b;},insert(x){q.op='insert';q.body=x;return b;},update(x){q.op='update';q.body=x;return b;},
   eq(k,v){if(k==='updated_at')q.stamp=v;return b;},is(){q.stamp=null;return b;},maybeSingle:()=>ask(q)};return b;}
  function channel(){
   const handlers=[];let source=null,state={},status=null,over=false;
   const say=s=>{if(!over)status?.(s);};
   const c={on(type,filter,fn){handlers.push([type,filter,fn]);return c;},
    subscribe(fn){status=fn;source=new EventSource(base+'/live'+key);
     source.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='ready')return say('SUBSCRIBED');if(m.type==='presence')state=m.state;
      for(const [type,filter,h] of handlers)if(type===m.type&&(type!=='broadcast'||filter.event===m.event))h(m.type==='postgres_changes'?m.payload:m);};
     source.onerror=()=>{source.close();say('CHANNEL_ERROR');};return c;},
    presenceState:()=>state,
    track:payload=>c.send({type:'presence',payload}),
    send:m=>fetch(base+'/send'+key,{method:'POST',body:JSON.stringify(m)}).then(()=>'ok',()=>'error'),
    teardown(){over=true;source?.close();},unsubscribe(){c.teardown();return Promise.resolve('ok');}};
   return c;
  }
  window.supabase={createClient:()=>({from,rpc:(op,args)=>ask({op,args}),channel,removeChannel:c=>c.unsubscribe(),realtime:{disconnect(){}},
   auth:{getSession:async()=>({data:{session:{user}},error:null}),onAuthStateChange(fn){setTimeout(()=>fn('INITIAL_SESSION',{user}),0);return {data:{subscription:{unsubscribe(){}}}};}}})};
 })();`;
 return {cloud,library,mode:(device,value)=>{modes.set(device,value);if(value==='offline'){streams.get(device)?.destroy();}},
  close(){server.closeAllConnections();server.close();}};
}
module.exports={fakeCloud};
