# V20.7.25 · Preparación de la limpieza final de fuentes

**Base:** V20.7.24. **Estado:** inventario de retirada comprobado, **sin autorizar borrados**.

## Resumen exacto

| Estado de los archivos declarados históricos | Cantidad | Qué implica |
| --- | ---: | --- |
| Sin referencias activas detectadas en el análisis estático | **74** | Candidatos para una limpieza posterior, únicamente después de validación real |
| Dependencias `require()` aún presentes en rutas Node | **2** | Adaptar esos fallbacks y sus pruebas antes de borrar |
| Nombres antiguos en mensajes de diagnóstico visibles | **2** | Actualizar los mensajes antes de eliminar los nombres históricos |
| Archivos ya ausentes de fuentes | **23** | No hay nada que borrar |
| **Total inventariado** | **101** | **78 presentes**, todos preservados en esta entrega |

El comando `npm run audit:retirement` **solo lee** archivos: no ejecuta operaciones de eliminación. Para obtener la lista íntegra con estado individual, referencias, sustitutos, bytes y SHA-256, ejecutar `node scripts/preview-retired-cleanup.mjs --json`. Esta salida permite verificar cada objetivo antes y después de una eventual retirada.

## Cuatro excepciones que debemos resolver

| Archivo histórico presente | Tipo de referencia | Código activo que lo menciona |
| --- | --- | --- |
| `139-vc1656-comparisons.js` | Dependencia `require()` usada como fallback en Node | `138-vc1655-tactical-video.js` |
| `192-vc19311-professional-analysis-screens.js` | Dependencia `require()` usada como fallback en Node | `vc2075-review-tools-unified.js` |
| `135-vc1650-custom-worksheets.js` | Texto antiguo del aviso «Comprueba el archivo…» | `124-vc16155-analyst-studio.js` |
| `184-vc1933-analysis-engine.js` | Texto antiguo del aviso de motor no cargado | `193-vc19312-video-scoreboard.js` |

Los dos `require()` son alternativas para el entorno Node, no solicitudes de red de la app en navegador; sin embargo, **eliminar sus archivos de fuentes podría romper esas rutas de ejecución y pruebas**. Los otros dos son avisos obsoletos que conviene corregir para no dirigir a un archivo que dejará de existir.

## Los 74 candidatos sin referencias activas detectadas

**No significa «borrar ahora»**. Sus nombres solo se encuentran en comentarios de procedencia de los bundles o no aparecen en código desplegable activo; el escaneo no sustituye las pruebas funcionales.

### Lote 20.7.3 · 3 archivos

- `230-vc2050-release-health.js`
- `231-vc2051-scouting-expert.js`
- `232-vc2052-architecture-foundation.js`

### Lote 20.7.4 · 6 archivos

- `202-vc193191-data-contract.js`
- `203-vc193191-unified-workspace.js`
- `204-vc193192-domain-adapters.js`
- `205-vc193192-club-desk.js`
- `vc193191-professional-workspace.css`
- `vc193192-professional-club.css`

### Lote 20.7.5 · 5 archivos

- `206-vc193195-professional-tactical-tables.js`
- `191-vc19310-professional-analysis-architecture.js`
- `199-vc19317-video-montage-pro.js`
- `200-vc19318-worksheets-reports-pro.js`
- `201-vc19319-bench-client-pro.js`

### Lote 20.7.10 · 3 archivos

- `024-v702-video-persistence-hotfix.js`
- `025-v710-video-analysis-module.js`
- `027-v730-live-delay-module.js`

### Lote 20.7.11 · 1 archivos

- `029-v750-professional-reports-module.js`

### Lote 20.7.14 · 8 archivos

- `118-vc1611-video-sync-assistant.js`
- `119-vc1612-video-analytics.js`
- `120-vc1613-zone-board.js`
- `130-vc1640-scouting-pro-cockpit.js`
- `131-vc1641-code-assistant.js`
- `121-vc16131-clip-studio-pro.js`
- `136-vc1651-tactical-laboratory.js`
- `167-vc1880-analysis-pro.js`

### Lote 20.7.15 · 8 archivos

- `140-vc1657-professional-reports.js`
- `155-vc17100-unified-video.js`
- `156-vc17110-training-video-pro.js`
- `157-vc17120-match-recording-pro.js`
- `158-vc17121-install-health.js`
- `159-vc1800-cross-video-evidence.js`
- `160-vc1810-video-studio-layout.js`
- `161-vc1820-video-reliability.js`

### Lote 20.7.16 · 8 archivos

- `100-vc159-stats-video-runtime.js`
- `101-vc160-video-health-module.js`
- `148-vc1750-ui-scheduler.js`
- `170-vc1900-unified-workflow.js`
- `143-vc1700-professional-workspace.js`
- `144-vc1703-functional-audit.js`
- `145-vc1710-training-workspace.js`
- `146-vc1720-match-workspace.js`

### Lote 20.7.17 · 13 archivos

- `149-vc1751-video-production-workspace.js`
- `150-vc1752-scouting-fast-flow.js`
- `152-vc1770-video-pro.js`
- `163-vc1845-video-polish.js`
- `164-vc1850-home-dashboard.js`
- `165-vc1851-match-center-pro.js`
- `185-vc1934-setter-attack-intelligence.js`
- `186-vc1935-analysis-workspace.js`
- `187-vc1936-analysis-three-pane.js`
- `183-vc1930-tactical-rival-desk.js`
- `189-vc1938-professional-data-engine.js`
- `190-vc1939-rally-search-pro.js`
- `188-vc1937-analysis-main-rebuild.js`

### Lote 20.7.18 · 7 archivos

- `096-vc155-bench-runtime.js`
- `097-vc156-historical-pro-runtime.js`
- `098-vc157-opponent-intelligence-module.js`
- `194-vc193131-scout-video-score-model.js`
- `195-vc19314-integrated-video-workspace.js`
- `196-vc19315-scouting-editor-pro.js`
- `197-vc19316-smart-scouting.js`

### Lote 20.7.19 · 4 archivos

- `133-vc1643-training-pro.js`
- `176-vc1920-video-connection-hub.js`
- `180-vc1923-video-scout-links.js`
- `182-vc1925-library-health.js`

### Lote 20.7.22 · 8 archivos

- `218-vc2030-confirmed-realtime.js`
- `083-v138-realtime-mobile-runtime.js`
- `219-vc2030-sync-status.js`
- `220-vc2031-entity-commands.js`
- `221-vc2031-operation-pilot.js`
- `222-vc2032-migration-planner.js`
- `223-vc2032-controlled-migration.js`
- `224-vc20321-competition-sync-diagnostics.js`

## Los 23 que ya estaban ausentes

- **20.7.0 (10):** `216-vc20231-dv-layout-refinement.js`, `vc20231-dv-layout-refinement.css`, `vc-app-192-v1741.png`, `vc-app-512-v1741.png`, `vc-app-maskable-v1741.png`, `211-vc2012-multi-device-validation.js`, `v19320-compatibility-final-audit.test.cjs`, `v2001-sync-engine-reliability.test.cjs`, `v2011-durable-sync-journal.test.cjs`, `v2012-multi-device-validation.test.cjs`
- **20.7.1 (10):** `vc19314-integrated-video.css`, `vc19315-scouting-editor.css`, `vc1931931-visual-system.css`, `vc193194-analysis-workspace.css`, `vc193195-tactical-tables.css`, `vc193196-match-video-workspace.css`, `vc193197-global-ui-optimization.css`, `vc19320-compatibility-audit.css`, `vc2012-multi-device-validation.css`, `vc2020-match-workspace.css`
- **20.7.2 (3):** `227-vc2041-statistical-integrity.js`, `228-vc2042-rival-intelligence.js`, `229-vc2043-live-tactical-assistant.js`

## Comprobaciones hechas por el inventario

- Verifica el manifiesto y ejecuta previamente la auditoría existente de recursos (HTML, Service Worker, PWA).
- Distingue las menciones en comentarios de la lógica de ejecución, `require()` y los mensajes antiguos.
- Comprueba que **ninguno de los 78 archivos históricos presentes** aparece como copia propia en el `dist/` de Vite.
- Registra por cada archivo el `SHA-256`, tamaño y bundles de sustitución. Hay evidencia de procedencia en bundles para 77 y un archivo ya sin referencias (`182-vc1925-library-health.js`).
- Clasifica como «requiere revisión» cualquier futura referencia activa no comprendida. No concede permiso de borrado automático.

**Limitación:** el análisis estático de nombres exactos no demuestra que no existan cargas dinámicas construidas en tiempo de ejecución, usos de terceros o versiones antiguas en caché. Por eso la limpieza física sigue bloqueada.

## Puertas de salida antes de eliminar fuentes

1. Conservar una copia **COMPLETO** y la versión funcional publicada; documentar un modo de restauración.
2. Probar en PC y móvil un partido real: Punto, Deshacer, edición, cierre, reapertura, entrenamientos y vídeo.
3. Confirmar sincronización Supabase entre dos dispositivos, sin pérdidas ni sobrescrituras, incluso tras desconexión.
4. Comprobar instalación y actualización PWA, recursos sin conexión y recuperación IndexedDB tras cierre forzado.
5. Eliminar las dos dependencias Node de archivos históricos y corregir los dos mensajes; repetir todas las pruebas.
6. Volver a generar el inventario, exigir cero referencias activas y realizar una retirada controlada por lotes con prueba y posibilidad de vuelta atrás.

## Cómo instalar la V20.7.25 mientras tanto

En **GitHub Pages clásico**, extraer **SOLO_CAMBIOS.zip** y subir exactamente los archivos incluidos, conservando sus rutas. **No borrar ninguno de los 78 todavía.** El ZIP Vite es una publicación completa alternativa, nunca se mezcla con el incremental clásico.

**Cobertura:** 90 % de migración estructural verificada (estimación). La limpieza real sigue pendiente de las pruebas funcionales y de dispositivos.
