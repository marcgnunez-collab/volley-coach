/* V20.5.12 · One typed contract for the existing V13 match-state publisher.
 * It never replaces the publisher, clones matches or creates write commands.
 */
import {asList,asRecord} from '../domain/model';

export interface CanonicalMatchReader{
 readonly getActive?:()=>unknown;
 readonly getSet?:(match?:unknown)=>unknown;
 readonly subscribe?:(listener:()=>void)=>(()=>void)|void;
}
export type CanonicalMatchWindow=Window&{
 MatchState?:CanonicalMatchReader;
 VC_MATCH_STATE?:CanonicalMatchReader;
 VC_SCOUT_VIDEO_BRIDGE?:CanonicalMatchReader;
 VC_SCOUT_REPORT_BRIDGE?:CanonicalMatchReader;
};
export interface CanonicalMatchSource{
 readonly match:Record<string,unknown>;
 readonly reader:CanonicalMatchReader;
}

/** Ordered fallbacks from the existing engine; no snapshots or storage reads. */
export function canonicalReaders(win:CanonicalMatchWindow):readonly (CanonicalMatchReader|undefined)[]{
 return [win.MatchState,win.VC_MATCH_STATE,win.VC_SCOUT_VIDEO_BRIDGE,win.VC_SCOUT_REPORT_BRIDGE];
}

export function findCanonicalMatchSource(win:CanonicalMatchWindow):CanonicalMatchSource|null{
 for(const reader of canonicalReaders(win)){
  try{const match=asRecord(reader?.getActive?.());if(match&&reader)return {match,reader};}
  catch(_){/* Continue with an already-existing fallback. */}
 }
 return null;
}

export function readCanonicalMatch(win:CanonicalMatchWindow):Record<string,unknown>|null{
 return findCanonicalMatchSource(win)?.match||null;
}

/** A reader may suggest a set only if it actually belongs to the chosen match.
 * Keeps the numbered-set fallback when historical selectors are stale.
 */
export function readCanonicalSet(win:CanonicalMatchWindow,input:unknown):Record<string,unknown>|null{
 const match=asRecord(input);if(!match)return null;
 const sets=asList(match.sets);
 for(const reader of canonicalReaders(win)){
  try{
   const set=asRecord(reader?.getSet?.(match));
   if(set&&sets.includes(set))return set;
  }catch(_){/* Keep the existing numbered set fallback. */}
 }
 return asRecord(sets.find(item=>asRecord(item)&&Number(asRecord(item)?.number)===Number(match.currentSet)));
}

/** V20.5.46: existing live action array, by identity; never a second store. */
export function readCanonicalLiveActions(win:CanonicalMatchWindow):readonly unknown[]{
 const match=readCanonicalMatch(win);
 const live=asRecord(match?.liveRally);
 return Array.isArray(live?.actions)?live.actions:[];
}
