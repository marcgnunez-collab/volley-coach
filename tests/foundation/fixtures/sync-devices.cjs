'use strict';
/* Motor real (diario, escritor CAS y fusión) con una nube simulada y tantos
 * dispositivos como haga falta. */
const vm=require('node:vm');
const Merge=require('../../../236-vc2127-sync-merge.js');
const Journal=require('../../../210-vc2011-durable-sync-journal.js');
const policy=require('../../../209-vc2001-sync-reliability.js');
const casSource=require('../../../test-audit/fixtures/production-cas-script.cjs');
const clone=v=>JSON.parse(JSON.stringify(v));

/* `rpc(db,name,args)` hace de funciones de Supabase; sin ella no están instaladas. */
function cloud({rpc=null}={}){
 const db={row:null,writes:0,fullReads:0,partialWrites:0,partialReads:0,beforeWrite:null,afterWrite:null,failRpc:null};
 const hook=async name=>{if(db[name]){const f=db[name];db[name]=null;await f();}};
 const write=async(body,ok)=>{await hook('beforeWrite');
  db.writes++;if(!ok())return {data:null,error:null};db.row=clone({state:body.state,updated_at:body.updated_at});return {data:{updated_at:body.updated_at},error:null};};
 db.client={from:()=>({
  select:columns=>({eq:()=>({maybeSingle:async()=>{if(columns==='updated_at')return {data:db.row&&{updated_at:db.row.updated_at},error:null};db.fullReads++;return {data:db.row&&clone(db.row),error:null};}})}),
  insert:body=>({select:()=>({maybeSingle:()=>write(body,()=>!db.row)})}),
  update:body=>({eq:()=>({eq:(_,stamp)=>({select:()=>({maybeSingle:()=>write(body,()=>db.row?.updated_at===stamp)})})})})
 }),rpc:async(name,args)=>{
  if(db.failRpc)return {data:null,error:db.failRpc};
  if(!rpc)return {data:null,error:{code:'PGRST202',message:'Could not find the function public.'+name}};
  if(name==='vc2150_push')await hook('beforeWrite');
  const data=clone(await rpc(db,name,clone(args)));
  if(name==='vc2150_push'){if(data.stamp)db.partialWrites++;await hook('afterWrite');}
  else if(data.patches)db.partialReads++;
  return {data,error:null};
 }};
 return db;
}
/* `crash`: el disco se quedó en {state,seq} y la versión común guardada es más nueva. */
function device(db,{data,crash=null,local=new Map(),copies=[],drafts=new Map(),saved=new Map(),changes=null}={}){
 const d={data:clone(data),copies,drafts,saved,announced:[],seq:crash?.seq||1};let id=0,clock=100;
 const ls={getItem:k=>local.has(k)?local.get(k):null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)};
 d.journal=Journal.createJournal({now:()=>++clock,makeId:()=>String(++id),store:{list:async()=>[...drafts.values()],put:async x=>{drafts.set(x.id,clone(x));},removeMany:async ids=>ids.forEach(x=>drafts.delete(x))}});
 const base=d.base=Merge.createBaseStore({tab:'x',diskAtOpen:crash?.seq||0,diskNow:()=>d.seq,read:async a=>structuredClone(saved.get(a)),write:async e=>{saved.set(e.account,structuredClone(e));},setTimer:()=>1,clearTimer(){}});
 const doc={visibilityState:'visible',addEventListener(){},querySelector:()=>null,getElementById:()=>null};
 const win=d.win={document:doc,dispatchEvent(){},VC_SYNC_200_POLICY:policy,VC_SYNC_2011_JOURNAL:d.journal,
  VC_SYNC_MERGE:{mergeStates:Merge.mergeStates,commonLocal:Merge.commonLocal,sameContent:Merge.sameContent,keepDeviceView:Merge.keepDeviceView,base},
  VC_V179_SYNC_SAFETY:{backupConflict:async x=>{copies.push(clone(x));},takeBootState:()=>{const x=crash;crash=null;return x&&JSON.stringify(x.state);}},vc1531ReadState:JSON.parse,...(changes?{VC_CLOUD_CHANGES:changes}:{}),
  VC_DEVICE_SYNC:{notifyWorkspaceChanged:x=>d.announced.push(x.stamp)},aplicarEstadoCloud:s=>{d.data=clone(s);}};
 vm.runInNewContext(casSource(),{window:win,document:doc,console:{warn(){}},navigator:{onLine:true},Date,CustomEvent:class{},localStorage:ls,
  sessionStorage:{getItem:()=>null,setItem(){}},cloudClient:db.client,cloudUser:{id:'club'},cloudApplying:false,estadoLocal:()=>({...clone(d.data),updatedAt:new Date().toISOString()}),setCloudUI(){},alert(){},
  setTimeout:()=>1,clearTimeout(){},setInterval(){}},{timeout:1000});
 d.api=win.VC_V962_CLOUD_EFFICIENT;d.local=local;
 d.edit=f=>{f(d.data.equiposData.infantil);d.api.markDirty('test');};
 d.push=()=>d.api.sync({reason:'dirty:test',allowWrite:true});
 d.pull=stamp=>d.api.sync({reason:'v138-db-change',allowWrite:false,pullOnly:true,announcedStamp:stamp});
 return d;
}
module.exports={cloud,device};
