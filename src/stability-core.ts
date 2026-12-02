/** Read-only stability calculations migrated from the classic V16.6.1 utility.
 * No browser globals, DOM writes, match state or persistence.
 */
export interface StabilityInput {
 readonly storageReady?:unknown;
 readonly classicSyncAvailable?:unknown;
 readonly scoutingReady?:unknown;
 readonly videoPlayers?:number;
 readonly videoFrames?:number;
 readonly duplicates?:number;
 readonly missingModules?:number;
 readonly activeViews?:number;
}
export interface StabilityCheck {
 readonly key:string;
 readonly label:string;
 readonly ok:boolean;
 readonly level:'ok'|'warn'|'info';
 readonly detail:string;
}
export interface StabilitySummary {
 readonly version:'16.6.1';
 readonly warnings:number;
 readonly infos:number;
 readonly passed:number;
 readonly checks:readonly StabilityCheck[];
}

/** Retains the exact legacy order and Boolean / equality semantics. */
export function summarizeStability(input:StabilityInput|null|undefined):StabilitySummary {
 const d=input||{},issues:StabilityCheck[]=[];
 function check(key:string,ok:unknown,label:string,detail:string,level:'warn'|'info'='warn'){
  const valid=!!ok;
  issues.push({key,label,ok:valid,level:valid?'ok':level,detail});
 }
 check('storage',d.storageReady,'Estado y guardado local disponibles','Comprobación de funciones; no se guarda ni modifica nada.');
 check('sync',d.classicSyncAvailable,'Motor clásico de nube accesible','La presencia del motor no confirma subida ni lectura de Supabase.','info');
 check('scout',d.scoutingReady,'Motor de scouting disponible','Se comprueba su interfaz, no se modifica un partido.');
 check('video',d.videoPlayers===1&&d.videoFrames===1,'Reproductor de vídeo único',`Vídeos: ${d.videoPlayers||0} · marcos: ${d.videoFrames||0}.`,'info');
 check('duplicate',d.duplicates===0,'Sin identificadores HTML duplicados',`${d.duplicates||0} ID duplicados detectados.`,'warn');
 check('scripts',d.missingModules===0,'Sin errores de carga de módulos detectados',`${d.missingModules||0} recursos fallidos.`,'warn');
 check('active',d.activeViews===1,'Vista de navegación única',`${d.activeViews||0} vistas marcadas como activas.`,'info');
 const warnings=issues.filter(x=>!x.ok&&x.level==='warn').length;
 const infos=issues.filter(x=>!x.ok&&x.level==='info').length;
 return {version:'16.6.1',warnings,infos,passed:issues.filter(x=>x.ok).length,checks:issues};
}
