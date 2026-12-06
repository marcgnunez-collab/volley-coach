/* One production asset policy, consumed by Vite and the post-build validator.
 * Source-only files remain available for development and rollback. */
export const STATIC_EXT=/\.(?:js|mjs|css|webmanifest|png|jpe?g|webp|gif|svg|ico|woff2?|html)$/i;
export const COMPILED_ESM=new Set(['vc2052-match-contract.mjs','vc2053-match-reader.mjs','vc2053-modular-core.mjs','vc2055-domain-core.mjs']);
export const VITE_REPLACED_CLASSIC=new Set(['142-vc1661-runtime-stability.js']);
export const SOURCE_ONLY=new Set(['vite.config.mjs','vite.domain.config.mjs']);
export const LAZY_SOURCES=Object.freeze({
 'vc20742-training-catalog.json':'src/features/training/data/training-catalog.json',
 'vc20750-report-layout.mjs':'src/features/reports/match-report-layout.mjs'
});
export const LAZY_ASSETS=Object.keys(LAZY_SOURCES);
// Stable browser URLs, canonical source ownership. Do not edit dist or restore root copies.
export const STYLE_SOURCES=Object.freeze({
 "inline-styles-01.css": "src/styles/legacy/inline-styles-01.css",
 "inline-styles-02.css": "src/styles/legacy/inline-styles-02.css",
 "inline-styles-03.css": "src/styles/legacy/inline-styles-03.css",
 "inline-styles-04.css": "src/styles/legacy/inline-styles-04.css",
 "inline-styles-05.css": "src/styles/legacy/inline-styles-05.css",
 "inline-styles-06.css": "src/styles/legacy/inline-styles-06.css",
 "vc17-workspace.css": "src/styles/shell/vc17-workspace.css",
 "vc19311-professional-screens.css": "src/styles/shell/vc19311-professional-screens.css",
 "vc2071-professional-workspaces-unified.css": "src/styles/shell/vc2071-professional-workspaces-unified.css",
 "vc20241-data-volley-layout-refinement.css": "src/styles/shell/vc20241-data-volley-layout-refinement.css",
 "vc193131-scout-scoreboard-pro.css": "src/styles/scouting/vc193131-scout-scoreboard-pro.css",
 "vc19316-smart-scouting.css": "src/styles/scouting/vc19316-smart-scouting.css",
 "vc2021-scouting-speed-pro.css": "src/styles/scouting/vc2021-scouting-speed-pro.css",
 "vc2023-professional-scouting-workspace.css": "src/styles/scouting/vc2023-professional-scouting-workspace.css",
 "vc2051-scouting-expert.css": "src/styles/scouting/vc2051-scouting-expert.css",
 "vc19312-video-scoreboard.css": "src/styles/video/vc19312-video-scoreboard.css",
 "vc19317-video-montage-pro.css": "src/styles/video/vc19317-video-montage-pro.css",
 "vc2071-video-editor-unified.css": "src/styles/video/vc2071-video-editor-unified.css",
 "vc2075-video-styles-extracted.css": "src/styles/video/vc2075-video-styles-extracted.css",
 "vc2025-rally-review-pro.css": "src/styles/video/vc2025-rally-review-pro.css",
 "vc193161-distribution-intelligence.css": "src/styles/analytics/vc193161-distribution-intelligence.css",
 "vc2041-2043-tactical-intelligence.css": "src/styles/analytics/vc2041-2043-tactical-intelligence.css",
 "vc19318-worksheets-reports-pro.css": "src/styles/reports/vc19318-worksheets-reports-pro.css",
 "vc19319-bench-client-pro.css": "src/styles/match/vc19319-bench-client-pro.css",
 "vc2022-match-intelligence.css": "src/styles/match/vc2022-match-intelligence.css",
 "vc2071-device-match-unified.css": "src/styles/match/vc2071-device-match-unified.css",
 "vc2040-training-pro-workflow.css": "src/styles/training/vc2040-training-pro-workflow.css",
 "vc2074-club-workspace-unified.css": "src/styles/club/vc2074-club-workspace-unified.css",
 "vc2001-sync-reliability.css": "src/styles/reliability/vc2001-sync-reliability.css",
 "vc2011-durable-sync-journal.css": "src/styles/reliability/vc2011-durable-sync-journal.css",
 "vc2050-release-health.css": "src/styles/reliability/vc2050-release-health.css",
 "vc2071-global-reliability-unified.css": "src/styles/reliability/vc2071-global-reliability-unified.css",
 "vc2052-architecture-foundation.css": "src/styles/foundation/vc2052-architecture-foundation.css",
 "vc2053-modular-core.css": "src/styles/foundation/vc2053-modular-core.css",
 "vc2055-domain.css": "src/styles/foundation/vc2055-domain.css"
});
export const CANONICAL_ASSET_SOURCES=Object.freeze({...LAZY_SOURCES,...STYLE_SOURCES});
export function excludedFromPublication(name,retired){return retired.has(name)||COMPILED_ESM.has(name)||VITE_REPLACED_CLASSIC.has(name)||SOURCE_ONLY.has(name);}

// Resolve a stable browser URL to its single source, including generated classic assets.
export function canonicalSourcePath(name,classicSources={}){
 return Object.hasOwn(classicSources,name)?classicSources[name]:Object.hasOwn(CANONICAL_ASSET_SOURCES,name)?CANONICAL_ASSET_SOURCES[name]:name;
}
