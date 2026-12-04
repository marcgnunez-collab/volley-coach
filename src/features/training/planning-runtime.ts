import {memoReadOnlyPort} from '../../shared/read-only-port';
/* V20.5.74 · Compatibility port; only read-only pure planning is delegated. */
import {classifyTrainingPlan,formatTrainingLocalDate,startOfTrainingWeek,totalTrainingMinutes}
 from './planning-core';

export interface TrainingPlanningBridge{
 readonly VERSION:'20.5.74';readonly pureOnly:true;
 readonly classifyPlan:typeof classifyTrainingPlan;
 readonly formatLocalDate:typeof formatTrainingLocalDate;
 readonly startOfWeek:typeof startOfTrainingWeek;
 readonly totalMinutes:typeof totalTrainingMinutes;
}
export type TrainingPlanningWindow=Window&{
 VC_TRAINING_PLANNING_20574?:Readonly<TrainingPlanningBridge>;
};
const mounted=new WeakMap<TrainingPlanningWindow,Readonly<TrainingPlanningBridge>>();
export function installTrainingPlanningBridge(win:TrainingPlanningWindow):Readonly<TrainingPlanningBridge>{
 return memoReadOnlyPort(mounted,win,'VC_TRAINING_PLANNING_20574',()=>Object.freeze({
  VERSION:'20.5.74',pureOnly:true,
  classifyPlan:classifyTrainingPlan,formatLocalDate:formatTrainingLocalDate,
  startOfWeek:startOfTrainingWeek,totalMinutes:totalTrainingMinutes
 }));
}
