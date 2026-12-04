import {memoReadOnlyPort} from '../../shared/read-only-port';
/* V20.5.53 · Read-only Vite bridge for historical rally video timestamps. */
import {normalizeRallyVideoBounds} from './scout-rally-video-bounds';

export interface RallyVideoBoundsBridge{
 readonly VERSION:'20.5.53';
 readonly pureOnly:true;
 readonly normalize:typeof normalizeRallyVideoBounds;
}
export type RallyVideoBoundsWindow=Window&{
 VC_SCOUT_RALLY_VIDEO_20553?:Readonly<RallyVideoBoundsBridge>;
};
const installed=new WeakMap<RallyVideoBoundsWindow,Readonly<RallyVideoBoundsBridge>>();
export function installRallyVideoBoundsBridge(win:RallyVideoBoundsWindow):Readonly<RallyVideoBoundsBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_RALLY_VIDEO_20553',()=>Object.freeze({
  VERSION:'20.5.53',pureOnly:true,normalize:normalizeRallyVideoBounds
 }));
}
