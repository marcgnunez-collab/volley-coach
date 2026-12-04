/** Shared compatibility publication for pure/read-only ports only.
 * Preserve native semantics: never overwrite a truthy existing classic port;
 * return the typed API even when the classic property remains authoritative.
 * No event listeners, writer registration, persistence or media access. */
export function exposeReadOnlyPort<H extends object,K extends keyof H,A extends H[K]>(host:H,key:K,api:A):A{
 if(!host[key])host[key]=api;
 return api;
}
/** Retain the original per-window identity and ordering (cache before publish).
 * Intentionally does not repair or replace existing legacy globals. */
export function memoReadOnlyPort<H extends object,K extends keyof H,A extends NonNullable<H[K]>>(cache:WeakMap<H,A>,host:H,key:K,create:()=>A):A{
 const previous=cache.get(host);if(previous)return previous;
 const api=create();cache.set(host,api);
 return exposeReadOnlyPort(host,key,api);
}
