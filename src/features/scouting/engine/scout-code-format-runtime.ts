import {memoReadOnlyPort} from '../../../shared/read-only-port';
/* V20.5.42 · Read-only code/contact decisions, writers remain native. */
import {normalizeContactMetadata,buildScoutCodeV830} from './scout-code-format';

export interface ScoutCodeFormatBridge{
 readonly VERSION:'20.5.42';
 readonly pureOnly:true;
 readonly contact:typeof normalizeContactMetadata;
 readonly buildCode:typeof buildScoutCodeV830;
}
export type ScoutCodeFormatWindow=Window&{VC_SCOUT_CODE_FORMAT_20542?:Readonly<ScoutCodeFormatBridge>};
const installed=new WeakMap<ScoutCodeFormatWindow,Readonly<ScoutCodeFormatBridge>>();
export function installScoutCodeFormatBridge(win:ScoutCodeFormatWindow):Readonly<ScoutCodeFormatBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_CODE_FORMAT_20542',()=>Object.freeze({
  VERSION:'20.5.42',pureOnly:true,contact:normalizeContactMetadata,buildCode:buildScoutCodeV830
 }));
}
