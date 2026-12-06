// Canonical lifecycle operations with explicit host ports.
export function ensureScoutClock(m,{scoutClockRecordedMax,Math}){
  if(!m)return 0;
  if(!Number.isFinite(Number(m.clockAccumulatedMs))||Number(m.clockAccumulatedMs)<0)m.clockAccumulatedMs=0;
  /* Migration: old versions used Date.now-clockStartedAt. Use the largest
     actually recorded scouting timestamp instead, so days outside the scout
     are not counted as match time. */
  if(!m.clockMode){
    m.clockAccumulatedMs=Math.max(Number(m.clockAccumulatedMs)||0,scoutClockRecordedMax(m));
    m.clockMode='active-only';
  }
  return Math.max(0,Number(m.clockAccumulatedMs)||0);
}
export function resumeScoutClock(m,{scoutClockEnsure,scoutClockRuntime,Date}){
  if(!m||m.status==='finished')return false;
  scoutClockEnsure(m);
  const id=Number(m.id)||0;if(!id)return false;
  if(!scoutClockRuntime.has(id))scoutClockRuntime.set(id,Date.now());
  return true;
}
export function pauseScoutClock(m,{scoutClockRuntime,scoutClockEnsure,Math,Date,scoutNow,v902JournalWrite,v902ScheduleCommit}){
  if(!m)return false;
  const id=Number(m.id)||0,start=scoutClockRuntime.get(id);
  scoutClockEnsure(m);
  if(start){
    m.clockAccumulatedMs=Math.max(0,Number(m.clockAccumulatedMs)||0)+Math.max(0,Date.now()-start);
    scoutClockRuntime.delete(id);
    m.updatedAt=scoutNow();
    try{void v902JournalWrite(m,'critical')}catch(_){}
    try{v902ScheduleCommit('clock-pause',300)}catch(_){}
    return true;
  }
  return false;
}
export function readScoutElapsed(m,{scoutClockEnsure,scoutClockRuntime,Math,Date}){
  if(!m)return 0;
  const base=scoutClockEnsure(m),start=scoutClockRuntime.get(Number(m.id)||0);
  return base+(start?Math.max(0,Date.now()-start):0);
}
