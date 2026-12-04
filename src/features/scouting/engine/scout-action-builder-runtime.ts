import {memoReadOnlyPort} from '../../../shared/read-only-port';
/* V20.5.41 · Pure action building. No native writer or roster access. */
import {buildScoutingActionBase,ownScoutingPlayerFields,opponentScoutingPlayerFields}
 from './scout-action-builder';

export interface ScoutActionBuilderBridge{
 readonly VERSION:'20.5.41';
 readonly pureOnly:true;
 readonly buildBase:typeof buildScoutingActionBase;
 readonly ownFields:typeof ownScoutingPlayerFields;
 readonly opponentFields:typeof opponentScoutingPlayerFields;
}
export type ScoutActionBuilderWindow=Window&{
 VC_SCOUT_ACTION_BUILDER_20541?:Readonly<ScoutActionBuilderBridge>;
};
const installed=new WeakMap<ScoutActionBuilderWindow,Readonly<ScoutActionBuilderBridge>>();
export function installScoutActionBuilderBridge(win:ScoutActionBuilderWindow):Readonly<ScoutActionBuilderBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_ACTION_BUILDER_20541',()=>Object.freeze({
  VERSION:'20.5.41',pureOnly:true,buildBase:buildScoutingActionBase,
  ownFields:ownScoutingPlayerFields,opponentFields:opponentScoutingPlayerFields
 }));
}
