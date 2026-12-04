import {memoReadOnlyPort} from '../../../shared/read-only-port';
/* V20.5.47 · Read-only direction, reception and blocking normalization. */
import {normalizeTacticalActionFields} from './scout-action-tactical-fields';

export interface ScoutTacticalFieldsBridge{
 readonly VERSION:'20.5.47';
 readonly pureOnly:true;
 readonly normalize:typeof normalizeTacticalActionFields;
}
export type ScoutTacticalFieldsWindow=Window&{
 VC_SCOUT_TACTICAL_FIELDS_20547?:Readonly<ScoutTacticalFieldsBridge>;
};
const installed=new WeakMap<ScoutTacticalFieldsWindow,Readonly<ScoutTacticalFieldsBridge>>();
export function installScoutTacticalFieldsBridge(win:ScoutTacticalFieldsWindow):Readonly<ScoutTacticalFieldsBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_TACTICAL_FIELDS_20547',()=>Object.freeze({
  VERSION:'20.5.47',pureOnly:true,normalize:normalizeTacticalActionFields
 }));
}
