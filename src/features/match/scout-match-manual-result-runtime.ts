import {memoReadOnlyPort} from '../../shared/read-only-port';
/* V20.5.52 · Read-only TypeScript bridge for V8.6.1 manual results. */
import {normalizeMatchManualResult} from './scout-match-manual-result';

export interface MatchManualResultBridge{
 readonly VERSION:'20.5.52';
 readonly pureOnly:true;
 readonly normalize:typeof normalizeMatchManualResult;
}
export type MatchManualResultWindow=Window&{
 VC_SCOUT_MANUAL_RESULT_20552?:Readonly<MatchManualResultBridge>;
};
const installed=new WeakMap<MatchManualResultWindow,Readonly<MatchManualResultBridge>>();
export function installMatchManualResultBridge(win:MatchManualResultWindow):Readonly<MatchManualResultBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_MANUAL_RESULT_20552',()=>Object.freeze({
  VERSION:'20.5.52',pureOnly:true,normalize:normalizeMatchManualResult
 }));
}
