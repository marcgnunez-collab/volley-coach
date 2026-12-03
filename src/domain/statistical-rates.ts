/** Shared statistical arithmetic. Callers choose their own valid denominator,
 * and retain their existing integer / tenth rounding. No implicit imputation. */
export function wholePercent(n:number,d:number):number|null{return d?Math.round(n/d*100):null;}
export function tenthPercent(n:number,d:number):number|null{return d?Math.round(1000*n/d)/10:null;}
export function attackRate(kills:number,errors:number,blocked:number,attempts:number,precision:'whole'|'tenth'='whole'):number|null{
 return (precision==='tenth'?tenthPercent:wholePercent)(kills-errors-blocked,attempts);
}
