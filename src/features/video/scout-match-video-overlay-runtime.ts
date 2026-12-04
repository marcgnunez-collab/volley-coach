import {memoReadOnlyPort} from '../../shared/read-only-port';
/* V20.5.51 · Read-only bridge for the original V7.0 video metadata overlay. */
import {normalizeMatchVideoOverlay} from './scout-match-video-overlay';

export interface MatchVideoOverlayBridge{
 readonly VERSION:'20.5.51';
 readonly pureOnly:true;
 readonly normalize:typeof normalizeMatchVideoOverlay;
}
export type MatchVideoOverlayWindow=Window&{
 VC_SCOUT_VIDEO_OVERLAY_20551?:Readonly<MatchVideoOverlayBridge>;
};
const installed=new WeakMap<MatchVideoOverlayWindow,Readonly<MatchVideoOverlayBridge>>();
export function installMatchVideoOverlayBridge(win:MatchVideoOverlayWindow):Readonly<MatchVideoOverlayBridge>{
 return memoReadOnlyPort(installed,win,'VC_SCOUT_VIDEO_OVERLAY_20551',()=>Object.freeze({
  VERSION:'20.5.51',pureOnly:true,normalize:normalizeMatchVideoOverlay
 }));
}
