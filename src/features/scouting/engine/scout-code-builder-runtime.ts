import {memoReadOnlyPort} from '../../../shared/read-only-port';
/* V20.5.43 · Read-only code-building decisions with native parity fallback. */
import {prepareScoutingCodeInput,finishScoutingCode} from './scout-code-builder';

export interface ScoutCodeBuilderBridge{
 readonly VERSION:'20.5.43';
 readonly pureOnly:true;
 readonly prepare:typeof prepareScoutingCodeInput;
 readonly finish:typeof finishScoutingCode;
}
export type ScoutCodeBuilderWindow=Window&{
 VC_SCOUT_CODE_BUILDER_20543?:Readonly<ScoutCodeBuilderBridge>;
};
const installed=new WeakMap<ScoutCodeBuilderWindow,Readonly<ScoutCodeBuilderBridge>>();
export function installScoutCodeBuilderBridge(win:ScoutCodeBuilderWindow):Readonly<ScoutCodeBuilderBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_CODE_BUILDER_20543',()=>Object.freeze({
  VERSION:'20.5.43',pureOnly:true,
  prepare:prepareScoutingCodeInput,finish:finishScoutingCode
 }));
}
