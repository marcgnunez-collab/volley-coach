/** Ordered composition root instrumentation. No match state, storage or media ownership.
 * Each group validates its complete plan before invoking any callback. The existing
 * bootstrap coordinator remains the sole owner of start and DOM-ready transitions. */
export type StartupStep=readonly [name:string,run:()=>unknown];
export type StartupRecord=Readonly<{group:string;step:string;status:'running'|'ready'|'not-installed'|'failed';error?:string}>;
export type StartupHost=Window&{VC_STARTUP_PLAN_20762?:Readonly<{VERSION:'20.7.62';diagnostics:()=>readonly StartupRecord[]}>};
const states=new WeakMap<StartupHost,{seen:Set<string>;groups:Set<string>;records:StartupRecord[];failed:boolean;active:boolean}>();
function stateFor(host:StartupHost){
 let state=states.get(host);if(state)return state;
 state={seen:new Set(),groups:new Set(),records:[],failed:false,active:false};
 states.set(host,state);
 const current=state;
 host.VC_STARTUP_PLAN_20762=Object.freeze({VERSION:'20.7.62',diagnostics:()=>Object.freeze(current.records.map(record=>Object.freeze({...record})))});
 return state;
}
export function runStartupGroup(host:StartupHost,group:string,steps:readonly StartupStep[]):void{
 const state=stateFor(host);
 if(state.failed||state.active)throw Error('Startup plan already failed or is running');
 const names=new Set<string>();
 if(!group||state.groups.has(group)||!steps.length)throw Error('Invalid or duplicate startup group: '+group);
 for(const [name,callback] of steps){
  if(!name||typeof callback!=='function'||names.has(name)||state.seen.has(name))throw Error('Invalid or duplicate startup step: '+name);
  names.add(name);
 }
 state.groups.add(group);state.active=true;
 try{
  for(const [step,run] of steps){
   state.seen.add(step);const index=state.records.length;
   state.records.push({group,step,status:'running'});
   try{const result=run();state.records[index]={group,step,status:result===false?'not-installed':'ready'};}
   catch(error){
    const message=error instanceof Error?error.message:String(error);
    state.records[index]={group,step,status:'failed',error:message};state.failed=true;
    throw error; // Preserve original error and stop later groups; never retry writers.
   }
  }
 }finally{state.active=false;}
}
