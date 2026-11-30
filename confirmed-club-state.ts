/* V20.7.20 · Single non-mutating reader of the confirmed V43 club JSON.
 * Player and training mirrors must see identical bytes and decompression;
 * neither this reader nor its callers replaces the original storage writer.
 */
export const CONFIRMED_CLUB_STORAGE_KEY='volleyCoachStateV43';
export const CONFIRMED_CLUB_PACKED_PREFIX='VC-LZW16-1:';

export interface ConfirmedClubReadPort{
 readonly localStorage:Pick<Storage,'getItem'>;
 readonly VC_STORAGE_QUOTA_1531?:{readonly unpack?:(packed:string)=>string};
}
export interface ConfirmedClubReadErrors{
 readonly missing:string;
 readonly compact:string;
}

/** One getItem; no JSON parsing, IDs, modification or network access. */
export function readConfirmedClubState(
 port:ConfirmedClubReadPort,errors:ConfirmedClubReadErrors
):string{
 const stored=port.localStorage.getItem(CONFIRMED_CLUB_STORAGE_KEY);
 if(!stored)throw Error(errors.missing);
 if(stored.startsWith(CONFIRMED_CLUB_PACKED_PREFIX)){
  const unpack=port.VC_STORAGE_QUOTA_1531?.unpack;
  if(typeof unpack!=='function')throw Error(errors.compact);
  return unpack(stored);
 }
 return stored;
}
