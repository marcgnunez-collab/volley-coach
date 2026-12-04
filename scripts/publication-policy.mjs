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
export function excludedFromPublication(name,retired){return retired.has(name)||COMPILED_ESM.has(name)||VITE_REPLACED_CLASSIC.has(name)||SOURCE_ONLY.has(name);}
