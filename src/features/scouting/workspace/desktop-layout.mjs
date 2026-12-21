/** V21.24.0 presentation contract. Native nodes remain owned by Studio.
 * No match, media, keyboard, storage, or cloud writers are introduced here.
 * Future floating-window adapters must use these stable panel identities.
 */
export const DESKTOP_PANELS=Object.freeze({
 video:Object.freeze({selector:'.v112-video-card',area:'video'}),
 scoreboard:Object.freeze({selector:'#vc2171-match-control',area:'control'}),
 codes:Object.freeze({selector:'#vc212-code-history',area:'history'}),
 scouting:Object.freeze({selector:'#v113-video-code',area:'code'})
});
export const DESKTOP_LAYOUTS=Object.freeze([
 ['floating','Escritorio profesional'],['desktop','Escritorio acoplado'],['dv4','Scouting compacto'],['complete','Vídeo + scout'],
 ['video','Vídeo'],['court','Pista'],['codes','Códigos']
].map(Object.freeze));
export const DESKTOP_MODE_KEY='vc1.scout.desktop.mode.v2';
export function preferredDesktopLayout(store){
 try{const saved=store?.getItem(DESKTOP_MODE_KEY);if(DESKTOP_LAYOUTS.some(([id])=>id===saved))return saved;}catch{}
 return 'floating';
}
export function resolveDesktopLayout(value){
 const selected=DESKTOP_LAYOUTS.some(([id])=>id===value)?value:'dv4';
 return {selected,native:['desktop','floating'].includes(selected)?'dv4':selected,desktop:selected==='desktop'};
}
export function desktopSplit(value){
 // The native panel-width controller retains ownership of user adjustments.
 return value==='compact'?30:value==='wide'?42:value==='balanced'?50:value==='scout'?65:35;
}
