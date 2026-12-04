import {memoReadOnlyPort} from '../../shared/read-only-port';
/* V20.5.54 · Read-only bridge for V6.10.2 finalization normalizer. */
import {normalizeMatchFinalizationFields} from './scout-match-finalization-fields';

export interface ScoutMatchFinalizationBridge{
 readonly VERSION:'20.5.54';
 readonly pureOnly:true;
 readonly normalize:typeof normalizeMatchFinalizationFields;
}
export type ScoutMatchFinalizationWindow=Window&{
 VC_SCOUT_MATCH_FINALIZATION_20554?:Readonly<ScoutMatchFinalizationBridge>;
};
const installed=new WeakMap<ScoutMatchFinalizationWindow,Readonly<ScoutMatchFinalizationBridge>>();
export function installMatchFinalizationBridge(win:ScoutMatchFinalizationWindow):Readonly<ScoutMatchFinalizationBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_MATCH_FINALIZATION_20554',()=>Object.freeze({
  VERSION:'20.5.54',pureOnly:true,normalize:normalizeMatchFinalizationFields
 }));
}
