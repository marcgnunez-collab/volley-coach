import {memoReadOnlyPort} from '../../../shared/read-only-port';
/* V20.5.48 · Read-only bridge for the advanced scouting normalizer. */
import {normalizeAdvancedScoutingFields} from './scout-action-advanced-fields';

export interface ScoutAdvancedFieldsBridge{
 readonly VERSION:'20.5.48';
 readonly pureOnly:true;
 readonly normalize:typeof normalizeAdvancedScoutingFields;
}
export type ScoutAdvancedFieldsWindow=Window&{
 VC_SCOUT_ADVANCED_FIELDS_20548?:Readonly<ScoutAdvancedFieldsBridge>;
};
const installed=new WeakMap<ScoutAdvancedFieldsWindow,Readonly<ScoutAdvancedFieldsBridge>>();
export function installScoutAdvancedFieldsBridge(win:ScoutAdvancedFieldsWindow):Readonly<ScoutAdvancedFieldsBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_ADVANCED_FIELDS_20548',()=>Object.freeze({
  VERSION:'20.5.48',pureOnly:true,normalize:normalizeAdvancedScoutingFields
 }));
}
