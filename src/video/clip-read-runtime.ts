import {exposeReadOnlyPort} from '../shared/read-only-port';
import * as core from './clip-read-core';
const api=Object.freeze({VERSION:'20.7.61' as const,pureOnly:true as const,...core});
export type ClipReadWindow=Window&{VC_CLIP_READ_20761?:typeof api};
export function installClipReadBridge(win:ClipReadWindow){
 return exposeReadOnlyPort(win,'VC_CLIP_READ_20761',api);
}
