/* V20.6.4 · On-demand support check; never connects, syncs or saves. */
import {inspectRuntimeHealth,type RuntimeHealthWindow,type RuntimeHealthReport} from './runtime-health';

export interface RuntimeHealthBridge{
 readonly VERSION:'20.6.4';
 readonly readOnly:true;
 readonly inspect:()=>Readonly<RuntimeHealthReport>;
}
export type RuntimeHealthBridgeWindow=RuntimeHealthWindow&{
 VC_RUNTIME_HEALTH_2064?:Readonly<RuntimeHealthBridge>;
};
const installed=new WeakMap<Window,Readonly<RuntimeHealthBridge>>();

export function installRuntimeHealthBridge(win:RuntimeHealthBridgeWindow):Readonly<RuntimeHealthBridge>{
 const old=installed.get(win);if(old)return old;
 const api:Readonly<RuntimeHealthBridge>=Object.freeze({VERSION:'20.6.4',readOnly:true,
  inspect:()=>inspectRuntimeHealth(win)});
 installed.set(win,api);
 const published=win.VC_RUNTIME_HEALTH_2064;
 if(!published||published.VERSION!=='20.6.4'||published.readOnly!==true||
  typeof published.inspect!=='function')win.VC_RUNTIME_HEALTH_2064=api;
 return api;
}
