/** V21.52.0 · Two live scouting rules from the DV4 handbook.
 * nextAutoVerify: «Apply automatic data verification» (p. 32) checks each rally once, as
 * soon as it closes, including the first rally of a new match. Rallies that were already
 * there when a match is opened are history and are not checked again.
 * createExitRelease: «Close Scouting» (p. 76) leaves the match. The studio must not
 * resume the saved match on its own afterwards; only an explicit choice opens it. */
const FRESH_MS=5000;

export function nextAutoVerify(previousKey,m,now){
 const sets=Array.isArray(m?.sets)?m.sets:[],si=sets.length-1;
 const rallies=Array.isArray(sets[si]?.rallies)?sets[si].rallies:[],ri=rallies.length-1;
 if(ri<0)return {key:previousKey,check:false,si,ri};
 const key=`${m.id}:${si}:${ri}`;
 if(key===previousKey)return {key,check:false,si,ri};
 const sameMatch=String(previousKey).startsWith(`${m.id}:`);
 const ended=Date.parse(rallies[ri]?.endedAt);
 const fresh=Number.isFinite(ended)&&now-ended>=0&&now-ended<FRESH_MS;
 return {key,check:sameMatch||fresh,si,ri};
}

export function createExitRelease(bridge){
 let releasedId=null,automaticCall=false;
 const activate=bridge.activateMatch;
 bridge.activateMatch=function(id,...rest){
  if(releasedId!==null&&String(id)===String(releasedId)){
   if(automaticCall)return undefined;
   releasedId=null;
  }
  return activate.call(this,id,...rest);
 };
 return {
  released(id){releasedId=id??null;},
  automatic(fn){automaticCall=true;try{return fn();}finally{automaticCall=false;}}
 };
}
