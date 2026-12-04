/* Cache only the browser's read-only quota estimate. No IDB or data writes. */
export function createVideoStorageEstimate(read,{ttl=45000,now=Date.now,onError=()=>{}}={}){
 let pending=null,last=null,checkedAt=null;
 return function estimate(force=false){
  if(pending)return pending;
  if(!force&&checkedAt!==null&&now()-checkedAt<ttl)return Promise.resolve(last);
  pending=Promise.resolve().then(read).then(value=>{last=value??null;},error=>{last=null;onError(error);})
   .then(()=>{checkedAt=now();return last;}).finally(()=>{pending=null;});
  return pending;
 };
}
