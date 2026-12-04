/* Replace only the seven read paths in the already-loaded V20.7.13 registry.
 * Classic HTML and pre-bootstrap consumers retain the original registry.
 * No changes to the native scorer, persistence or the other 21 functions. */
import * as queries from './scout-tactical-query';
type Registry={VERSION:string;readOnly:boolean;functions:Record<string,unknown>};
type Host={VC_SCOUT_ANALYSIS_QUERY_20713?:Registry};
const installed=new WeakMap<object,Registry>();
export function installScoutTacticalQueries(win:Window|Host):boolean{
 const host=win as Host,old=host.VC_SCOUT_ANALYSIS_QUERY_20713;
 if(!old||old.VERSION!=='20.7.13'||old.readOnly!==true||!old.functions)return false;
 if(installed.get(host)===old)return true;
 const keys=Object.keys(queries) as (keyof typeof queries)[];
 if(keys.some(key=>typeof old.functions[key]!=='function'))return false;
 const functions={...old.functions};
 for(const key of keys)functions[key]=queries[key];
 const next=Object.freeze({...old,functions:Object.freeze(functions)});
 try{host.VC_SCOUT_ANALYSIS_QUERY_20713=next;}catch{return false;}
 if(host.VC_SCOUT_ANALYSIS_QUERY_20713!==next)return false;
 installed.set(host,next);return true;
}
