import * as core from './session-core';
const api=Object.freeze({VERSION:'20.7.61' as const,pureOnly:true as const,...core});
export type TrainingSessionWindow=Window&{VC_TRAINING_SESSION_20761?:typeof api};
export function installTrainingSessionBridge(win:TrainingSessionWindow){
 if(!win.VC_TRAINING_SESSION_20761)win.VC_TRAINING_SESSION_20761=api;
 return api;
}
