/* Volley Coach V19.2.5 · App shell y videoteca, conservando la fiabilidad V19.1.
   Navegación y scripts clásicos: red primero. Solo bundles Vite inmutables de esta publicación: caché primero.
   Las respuestas privadas de Supabase no se interceptan ni se almacenan.
   No toca localStorage ni IndexedDB. La caché NO garantiza uso completo offline. */
'use strict';
const CACHE_NAME='volley-coach-v21.42.0';
/* VC_CACHE_PROVENANCE_ONLY (not a runtime cache key): volley-coach-v19.3.19.3-setter-distribution-visual-19.3.19.3.1-ux-19.3.19.4-tactical-19.3.19.5-match-video-19.3.19.6-global-ui-19.3.19.7-compat-audit-19.3.20-sync-reliability-20.1.0-durable-journal-20.1.1-two-device-20.1.2-match-center-20.2.0-scout-speed-20.2.1-intelligence-20.2.2-professional-workspace-20.2.3-advanced-editor-20.2.4-video-first-20.2.4.1-20.2.5-20.2.5.1-20.2.5.2-safe-conflict-confirmation-20.2.5.3-20.3.0-20.3.1-20.3.2-20.3.2.1-20.3.3-20.3.3.1-20.3.3.2-training-20.4.0-tactical-intelligence-suite-20.4.3-foundation-20.5.0.3-scouting-expert-20.5.1-architecture-20.5.2-modular-core-20.5.3-vite-foundation-20.5.4-domain-20.5.5-shadow-validation-20.5.6-committed-audit-20.5.7-code-grammar-20.5.8-observable-state-20.5.9-live-statistics-20.5.10-player-boxscore-20.5.11-scout-core-extraction-20.5.12-rally-transition-20.5.13-rally-boundaries-20.5.14-rally-shadow-20.5.15-transaction-pilot-20.5.16-native-safety-20.5.17-recovery-guard-20.5.18-journal-inspector-20.5.19-ci-recovery-20.5.20-typescript-device-migration-20.5.21-scouting-projections-20.5.22-analysis-query-migration-20.5.23-analysis-normalizer-20.5.24-analysis-operations-20.5.25-analysis-export-index-20.5.26-multi-filter-memory-20.5.27-render-optimization-20.5.28-analysis-view-20.5.29-rally-search-view-20.5.30-rally-search-controls-20.5.31-scouting-speed-draft-20.5.32-scouting-sequence-check-20.5.33-scout-preflight-20.5.34-native-registration-guard-20.5.35-scout-action-preparation-20.5.36-scout-lexical-migration-20.5.37-scout-extensions-20.5.38-canonical-parser-20.5.39-direction-block-consolidation-20.5.40-native-action-builder-20.5.41-typed-action-normalizer-20.5.42-code-builder-consolidation-20.5.43-registration-preparation-consolidation-20.5.44-action-video-metadata-20.5.45-action-normalizer-central-20.5.46-tactical-fields-consolidation-20.5.47-advanced-fields-consolidation-20.5.48-identity-video-consolidation-20.5.49-match-video-container-20.5.50-match-video-overlay-20.5.51-manual-result-20.5.52-rally-video-20.5.53-match-finalization-20.5.54-rally-writer-20.5.55-match-selection-20.5.56-rally-record-20.5.57-local-save-receipt-20.5.58-local-readback-20.5.59-indexed-journal-20.5.60-club-local-store-20.5.61-club-snapshot-20.5.62-club-repository-pilot-20.5.63-club-entities-pilot-20.5.64-club-recovery-pilot-20.5.65-club-rehydration-dryrun-20.5.66-player-shadow-optin-20.5.67-player-shadow-tab-lock-20.5.68-player-shadow-backup-20.5.69-player-shadow-reopen-20.5.70-player-shadow-cold-recovery-20.5.71-training-shadow-20.5.72-training-backup-20.5.73-training-cold-20.5.74-planning-core-scout-registration-lane-20.5.75-scout-context-20.5.76-rally-editor-lane-20.5.77-historical-restore-20.5.78-rally-command-lane-20.5.79-rally-controller-20.5.80-native-score-rules-20.5.81-native-rally-plan-20.6.0-shared-match-context-20.6.1-shared-rally-timeline-20.6.2-single-bootstrap-20.6.3-runtime-health-20.6.4-rally-fast-read-20.6.5-asset-architecture-20.7.0-style-bundles-20.7.1-tactical-sidebar-20.7.2-diagnostics-retained-20.7.3-club-workspace-20.7.4-video-style-extraction-20.7.5-training-catalog-20.7.6-scout-view-override-dedup-20.7.7-report-layout-20.7.8-report-helpers-20.7.9-video-unification-20.7.10-report-router-20.7.11-analysis-view-layout-20.7.12-analysis-queries-20.7.13-video-analysis-bundles-20.7.14-deferred-video-analytics-20.7.15-scout-presentation-core-20.7.18-video-library-ts-20.7.19-state-reader-20.7.20-integrity-20.7.21-sync-bridge-20.7.22-vite-prune-20.7.23-pwa-root-assets-20.7.24-cleanup-preflight-20.7.25-retirement-simulation-20.7.31 */
const APP_PREFIX='volley-coach-v';
const SHELL=['./vc2095-scout-workspace.js','./index.html','./recuperacion.html','./vc17-workspace.css','./172-vc1912-match-consolidation.js','./manifest.webmanifest','./122-vc1614-analysis-intelligence.js','./124-vc16155-analyst-studio.js','./126-vc1617-all-skills-analytics.js','./099-vc158-bench-runtime.js','./102-vc1601-analysis-performance.js','./147-vc1730-analysis-workspace.js','./153-vc1780-cross-analysis.js','./168-vc1881-setter-pro.js','./169-vc1890-rotation-matchup-pro.js','./154-vc1790-sync-safety.js','./138-vc1655-tactical-video.js','./162-vc1830-video-workspaces.js','./166-vc1860-training-planner.js','./134-vc1644-training-planning.js','./171-vc1910-data-reliability.js','./173-vc1915-conflicts-recovery.js','./174-vc1916-scout-undo-realtime.js','./175-vc1917-universal-sync.js','./177-vc1921-delay-policy.js','./178-vc1922-review-policy.js','./179-vc1923-video-timeline-model.js','./181-vc1924-clip-studio-workbench.js','./193-vc19312-video-scoreboard.js','./198-vc193161-distribution-intelligence.js','./vc2075-review-tools-unified.js','./vc2074-club-workspace-unified.css','./vc2074-club-workspace-unified.js','./vc2071-professional-workspaces-unified.css','./vc2075-analysis-ui-unified.js','./207-vc193196-match-video-workspace.js','./vc19319-bench-client-pro.css','./vc19318-worksheets-reports-pro.css','./vc19317-video-montage-pro.css','./vc193161-distribution-intelligence.css','./vc2071-video-editor-unified.css','./vc19316-smart-scouting.css','./vc193131-scout-scoreboard-pro.css','./040-v800-match-mode-module.js','./vc19312-video-scoreboard.css','./vc19311-professional-screens.css','./132-vc1642-video-studio-pro.js','./106-vc16033-scouting-clips.js','./026-v720-clip-studio-module.js','./028-v740-live-scout-video-module.js','./036-v760-remote-camera-module.js','./037-v770-recording-studio-module.js','./vc2076-training-catalog-data.js','./vc20101-training-menu.js','./002-core-training-v150-monolithic.js','./012-v5116-pdf-summary-patch.js','./030-v752-native-pdf-fix.js','./vc2071-global-reliability-unified.css','./208-vc19320-compatibility-audit.js','./209-vc2001-sync-reliability.js','./vc2001-sync-reliability.css','./210-vc2011-durable-sync-journal.js','./236-vc2127-sync-merge.js','./237-vc2127-large-club-speed.js','./vc2011-durable-sync-journal.css','./vc2071-device-match-unified.css','./212-vc2020-match-workspace.js','./213-vc2021-scouting-speed-pro.js','./vc2021-scouting-speed-pro.css','./214-vc2022-match-intelligence.js','./vc2022-match-intelligence.css','./215-vc2023-professional-scouting-workspace.js','./vc2023-professional-scouting-workspace.css','./216-vc20241-data-volley-layout-refinement.js','./vc20241-data-volley-layout-refinement.css'];
SHELL.push('./104-vc16023-analysis-render-guard.js','./217-vc2025-rally-review-pro.js','./vc2025-rally-review-pro.css','./vc20722-sync-bridge-unified.js','./225-vc2033-complete-live-sync.js','./226-vc2040-training-pro-workflow.js','./vc2040-training-pro-workflow.css');
SHELL.push('./039-v790-season-analytics-module.js','./vc2072-tactical-intelligence-unified.js','./vc2041-2043-tactical-intelligence.css');
SHELL.push('./vc2073-diagnostics-unified.js','./vc2050-release-health.css','./vc2051-scouting-expert.css','./vc2052-architecture-foundation.css');
SHELL.push('./vc2052-match-contract.mjs','./vc2053-match-reader.mjs','./vc2053-modular-core.mjs','./vc2053-modular-core.css');
SHELL.push('./233-vc20512-match-state-core.js','./234-vc20512-match-state-adapters.js');
SHELL.push('./vc2055-domain-core.mjs','./vc2055-domain.css');
SHELL.push('./vc2075-video-styles-extracted.css');
SHELL.push('./inline-v962-cloud-efficient-runtime.js','./inline-v5117-v51113-postmatch-stats.js');
SHELL.push('./inline-styles-01.css','./inline-styles-02.css','./inline-styles-03.css','./inline-styles-04.css','./inline-styles-05.css','./inline-styles-06.css');
SHELL.push('./inline-v20746-05-dashboard-command-center-script.js','./inline-v20746-06-v5111-participants-script.js','./inline-v20746-07-pdf-rosters-v5114-script.js','./inline-v20746-08-vc59-pwa-update-guard.js','./inline-v20746-09-planning-match-v5112-script.js','./inline-v20745-10-v610-workspace-script.js','./inline-v20746-11-v701-video-safe-module.js');
SHELL.push('./inline-v20745-12-v841-code-cheat-module.js','./inline-v20746-13-v901-rally-code-editor-script.js','./inline-v20745-14-v902-performance-runtime-script.js','./inline-v20746-15-v910-scouting-core-runtime.js','./inline-v20745-16-v920-fused-render-router.js','./inline-v20745-17-v124-professional-route-compat.js','./inline-v20745-18-v931-fast-start-performance-runtime.js');
SHELL.push('./inline-v20746-19-v950-video-cloud-save-runtime.js','./inline-v20745-20-v951-analysis-navigation-runtime.js','./inline-v20745-21-v952-save-exit-fix-runtime.js','./inline-v20746-22-v953-training-cloud-sync-runtime.js','./inline-v20746-23-v954-new-set-runtime.js','./inline-v20746-24-v956-scouting-sync-mobile-runtime.js','./inline-v20746-25-v957-canonical-scout-sync-clock-runtime.js');
SHELL.push('./inline-v20745-26-v958-live-first-safety-runtime.js','./inline-v20745-27-v960-normal-camera-orientation-runtime.js','./inline-v20746-28-v961-data-integrity-runtime.js','./inline-v20746-29-v11-professional-shell-runtime.js','./inline-v20746-30-v111-scouting-pro-runtime.js','./inline-v20746-31-v112-match-mode-runtime.js','./inline-v20746-32-v113-match-video-workspace-runtime.js');
SHELL.push('./inline-v20746-33-v115-analysis-shell-runtime.js','./inline-v20746-34-v117-professional-unification-runtime.js','./inline-v20746-35-v118-scouting-professional-runtime.js','./inline-v20746-36-v119-autonomous-pro-script.js','./inline-v20746-37-v121-native-score-script.js','./inline-v20746-38-v122-professional-cleanup-runtime.js','./inline-v20744-39-v123-safe-cleanup-runtime.js');
SHELL.push('./inline-v20744-40-v124-cleanup-runtime.js','./inline-v20746-41-v133-scouting-video-link-module.js','./inline-v20746-42-v134-stat-validation-runtime.js','./inline-v20746-43-v137-save-system-runtime.js','./inline-v20744-44-v139-stability-runtime.js','./inline-v20744-45-v140-clean-core-runtime.js','./inline-v20744-46-v141-performance-responsive-runtime.js');
SHELL.push('./inline-v20744-47-v150-planning-stable-runtime.js','./inline-v20744-48-v1524-mobile-team-switch-fix.js','./inline-v20744-49-v1525-training-stability-fix.js','./inline-v20746-50-vc-v1528-scout-management.js','./inline-v20746-51-vc-v1528-csv-recovery.js','./inline-v20744-52-vc1532-cloud-diagnostics.js','./inline-v20743-53-vc16022-performance-loader.js');
SHELL.push('./inline-v20743-54-vc160351-library-ficha-stability.js','./inline-v20743-55-vc16037-session-read-position.js','./inline-v20743-56-vc16037-library-scroll-stability.js','./inline-v20743-57-vc16036-performance-version.js','./inline-v20743-58-vc16051-match-workspace-ui.js','./inline-v20743-59-vc160541-professional-runtime.js','./inline-v20743-60-vc16055-restore-theater.js');
SHELL.push('./inline-v20743-61-vc160651-theater-court-runtime.js','./inline-v20743-62-vc160652-theater-pro-runtime.js','./inline-v20743-63-vc16155-lazy-analyst-studio.js','./inline-v20743-64-vc16158-reliability-loader.js');
SHELL.push('./vc20750-report-layout.mjs','./117-vc1610-smart-video-core.js');
/* VC2054_VITE_PRECACHE_INSERTION */
// Only the explicitly generated, fingerprinted assets of this release qualify.
// A root/legacy URL or a query-string variant must never enter cache-first.
const IMMUTABLE_ASSETS=new Set(SHELL.filter(name=>/^\.\/assets\/[\w-]+-[\w-]+\.(?:js|css)$/.test(name)));
const isCloudOrApi=u=>/supabase\.(?:co|in)$/.test(u.hostname)||/(?:\/rest\/v1\/|\/auth\/v1\/|\/realtime\/v1\/|\/storage\/v1\/)/.test(u.pathname);
const asset=u=>/\.(?:m?js|css|png|webmanifest|svg|ico|woff2?)$/i.test(u.pathname)||/\/vc20742-training-catalog\.json$/i.test(u.pathname);
async function cacheSuccessful(cache,request,response){
  if(response&&response.ok&&response.type!=='opaque'){
    try{await cache.put(request,response.clone());}catch(_){}
  }
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    // Instalación tolerante. Precarga limitada: una lista larga de módulos no
    // debe abrir una ráfaga de >100 peticiones simultáneas en dispositivos móviles.
    // Solo recursos vigentes y verificados; los duplicados y rutas inexistentes
    // se excluyen del precache sin modificar la política de red primero.
    const queue=SHELL.slice();
    async function worker(){
      while(queue.length){
        const path=queue.shift();
        try{
          const request=new Request(new URL(path,self.registration.scope).href,{cache:'no-store'});
          const response=await fetch(request);
          await cacheSuccessful(cache,request,response);
        }catch(_){/* Recurso opcional ausente o red caída: no abortar instalación. */}
      }
    }
    await Promise.all(Array.from({length:Math.min(6,queue.length)},()=>worker()));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(APP_PREFIX)&&k!==CACHE_NAME).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||isCloudOrApi(url))return;
  if(request.mode!=='navigate'&&!asset(url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    try{
      if(request.mode!=='navigate'&&!url.search&&IMMUTABLE_ASSETS.size){
        const scope=new URL(self.registration.scope);
        if(url.pathname.startsWith(scope.pathname)){
          const relative='./'+url.pathname.slice(scope.pathname.length);
          if(IMMUTABLE_ASSETS.has(relative)){
            const immutable=await cache.match(request).catch(()=>null);
            if(immutable&&immutable.ok&&immutable.type!=='opaque')return immutable;
          }
        }
      }
      // Retry the critical clip bundle once on a transient transport/server
      // error, not on 404 or other definitive deployment errors.
      const clipBundle=/\/(?:026-v720-clip-studio-module|117-vc1610-smart-video-core)\.js$/.test(url.pathname);
      let response,retried=false;
      try{response=await fetch(request,{cache:'no-store'});}
      catch(err){if(!clipBundle)throw err;retried=true;response=await fetch(request,{cache:'no-store'});}
      if(clipBundle&&!retried&&[502,503,504].includes(response?.status))response=await fetch(request,{cache:'no-store'});
      if(response&&response.ok)event.waitUntil(cacheSuccessful(cache,request,response));
      return response; // No sustituir un 404 de despliegue por JS antiguo.
    }catch(_){
      // The source is precached without a query string, but index.html uses
      // ?v= cache busting for classic JS, CSS and ES modules. Only inside this
      // release-specific cache, allow same-path offline fallback on network errors.
      const saved=await cache.match(request,{ignoreSearch:request.mode==='navigate'||/\.(?:m?js|css)$/i.test(url.pathname)});
      if(saved)return saved;
      if(request.mode==='navigate'){
        const home=await cache.match(new URL('./index.html',self.registration.scope));
        if(home)return home;
        return new Response('<!doctype html><html lang="es"><meta charset="utf-8"><title>Volley Coach sin conexión</title><body style="font:16px system-ui;padding:30px"><h1>Sin conexión</h1><p>No se puede abrir esta versión sin Internet. Tus datos locales no se han borrado. Vuelve a conectarte para cargar todos los módulos.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
      }
      return Response.error();
    }
  })());
});
