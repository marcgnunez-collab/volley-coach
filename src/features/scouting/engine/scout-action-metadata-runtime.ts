import {memoReadOnlyPort} from '../../../shared/read-only-port';
/* V20.5.45 · Read-only field selectors with historical runtime parity. */
import {projectDataVolleyFields,readActionVideoTime,
 normalizeActionVideoTimestamp} from './scout-action-metadata';

export interface ScoutActionMetadataBridge{
 readonly VERSION:'20.5.45';
 readonly pureOnly:true;
 readonly dvFields:typeof projectDataVolleyFields;
 readonly actionTime:typeof readActionVideoTime;
 readonly normalizeTime:typeof normalizeActionVideoTimestamp;
}
export type ScoutActionMetadataWindow=Window&{
 VC_SCOUT_ACTION_METADATA_20545?:Readonly<ScoutActionMetadataBridge>;
};
const installed=new WeakMap<ScoutActionMetadataWindow,Readonly<ScoutActionMetadataBridge>>();
export function installScoutActionMetadataBridge(win:ScoutActionMetadataWindow):Readonly<ScoutActionMetadataBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_ACTION_METADATA_20545',()=>Object.freeze({
  VERSION:'20.5.45',pureOnly:true,
  dvFields:projectDataVolleyFields,
  actionTime:readActionVideoTime,normalizeTime:normalizeActionVideoTimestamp
 }));
}
