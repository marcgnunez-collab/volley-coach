# V20.7.26 · Eliminación de las cuatro referencias históricas

**Base:** V20.7.25. **Resultado:** cero dependencias activas por nombre a los 78 candidatos aún presentes. **Esta versión no elimina archivos.**

## Qué se ha corregido

1. **Comparativas e Informes Pro (Node).** El informe que antes usaba `require('./139-vc1656-comparisons.js')` ahora recupera el motor equivalente desde el bundle activo `138-vc1655-tactical-video.js`. La inicialización visual de ese bundle solo se ejecuta cuando existe `window`, lo que permite importar su exportación de cálculos en Node sin tocar DOM.
2. **Fórmulas de Worksheets (Node).** La herramienta que requería `192-vc19311-professional-analysis-screens.js` utiliza ahora el bundle activo `193-vc19312-video-scoreboard.js`, que conserva internamente una referencia no enumerable al motor de fórmulas incluido en él. El navegador sigue accediendo al mismo motor global original.
3. **Avisos obsoletos.** En el estudio analítico y el panel de rivales se han sustituido los mensajes que pedían comprobar `135-vc1650-custom-worksheets.js` y `184-vc1933-analysis-engine.js` por instrucciones de diagnóstico del módulo activo.
4. **Actualización de caché.** Los cuatro recursos clásicos modificados (motor de vídeo táctico, análisis de rivales, informes/worksheets y estudio analítico) reciben un identificador nuevo en el HTML. También se ha versionado el Service Worker.

No cambia el flujo nativo de Scouting, Punto/Deshacer, la sincronización de Supabase, IndexedDB ni la persistencia de vídeo. Los adaptadores afectan a los módulos de **solo lectura**.

## Estado actual del inventario

| Clasificación | V20.7.25 | V20.7.26 |
| --- | ---: | ---: |
| Sin referencias activas detectadas | 74 | **78** |
| Dependencias Node de archivos históricos | 2 | **0** |
| Mensajes con nombres de archivos históricos | 2 | **0** |
| Otros casos a revisar | 0 | **0** |
| Archivos históricos ya ausentes | 23 | **23** |

La versión compilada Vite sigue usando **135 archivos**. Esta fase mejora las dependencias y la capacidad de retirar archivos más adelante; **no representa una reducción material del tamaño publicado**.

## Lista exacta de los 78 candidatos preservados

La comprobación automática `npm run audit:retirement` encuentra los siguientes archivos en las fuentes actuales, pero sin referencias activas por nombre en el código desplegable:

### Identificados en 20.7.3 (3)

- `230-vc2050-release-health.js`
- `231-vc2051-scouting-expert.js`
- `232-vc2052-architecture-foundation.js`

### Identificados en 20.7.4 (6)

- `202-vc193191-data-contract.js`
- `203-vc193191-unified-workspace.js`
- `204-vc193192-domain-adapters.js`
- `205-vc193192-club-desk.js`
- `vc193191-professional-workspace.css`
- `vc193192-professional-club.css`

### Identificados en 20.7.5 (5)

- `206-vc193195-professional-tactical-tables.js`
- `191-vc19310-professional-analysis-architecture.js`
- `199-vc19317-video-montage-pro.js`
- `200-vc19318-worksheets-reports-pro.js`
- `201-vc19319-bench-client-pro.js`

### Identificados en 20.7.10 (3)

- `024-v702-video-persistence-hotfix.js`
- `025-v710-video-analysis-module.js`
- `027-v730-live-delay-module.js`

### Identificados en 20.7.11 (1)

- `029-v750-professional-reports-module.js`

### Identificados en 20.7.14 (9)

- `118-vc1611-video-sync-assistant.js`
- `119-vc1612-video-analytics.js`
- `120-vc1613-zone-board.js`
- `130-vc1640-scouting-pro-cockpit.js`
- `131-vc1641-code-assistant.js`
- `121-vc16131-clip-studio-pro.js`
- `135-vc1650-custom-worksheets.js`
- `136-vc1651-tactical-laboratory.js`
- `167-vc1880-analysis-pro.js`

### Identificados en 20.7.15 (9)

- `140-vc1657-professional-reports.js`
- `139-vc1656-comparisons.js`
- `155-vc17100-unified-video.js`
- `156-vc17110-training-video-pro.js`
- `157-vc17120-match-recording-pro.js`
- `158-vc17121-install-health.js`
- `159-vc1800-cross-video-evidence.js`
- `160-vc1810-video-studio-layout.js`
- `161-vc1820-video-reliability.js`

### Identificados en 20.7.16 (8)

- `100-vc159-stats-video-runtime.js`
- `101-vc160-video-health-module.js`
- `148-vc1750-ui-scheduler.js`
- `170-vc1900-unified-workflow.js`
- `143-vc1700-professional-workspace.js`
- `144-vc1703-functional-audit.js`
- `145-vc1710-training-workspace.js`
- `146-vc1720-match-workspace.js`

### Identificados en 20.7.17 (15)

- `149-vc1751-video-production-workspace.js`
- `150-vc1752-scouting-fast-flow.js`
- `152-vc1770-video-pro.js`
- `163-vc1845-video-polish.js`
- `164-vc1850-home-dashboard.js`
- `165-vc1851-match-center-pro.js`
- `184-vc1933-analysis-engine.js`
- `185-vc1934-setter-attack-intelligence.js`
- `186-vc1935-analysis-workspace.js`
- `187-vc1936-analysis-three-pane.js`
- `183-vc1930-tactical-rival-desk.js`
- `189-vc1938-professional-data-engine.js`
- `190-vc1939-rally-search-pro.js`
- `188-vc1937-analysis-main-rebuild.js`
- `192-vc19311-professional-analysis-screens.js`

### Identificados en 20.7.18 (7)

- `096-vc155-bench-runtime.js`
- `097-vc156-historical-pro-runtime.js`
- `098-vc157-opponent-intelligence-module.js`
- `194-vc193131-scout-video-score-model.js`
- `195-vc19314-integrated-video-workspace.js`
- `196-vc19315-scouting-editor-pro.js`
- `197-vc19316-smart-scouting.js`

### Identificados en 20.7.19 (4)

- `133-vc1643-training-pro.js`
- `176-vc1920-video-connection-hub.js`
- `180-vc1923-video-scout-links.js`
- `182-vc1925-library-health.js`

### Identificados en 20.7.22 (8)

- `218-vc2030-confirmed-realtime.js`
- `083-v138-realtime-mobile-runtime.js`
- `219-vc2030-sync-status.js`
- `220-vc2031-entity-commands.js`
- `221-vc2031-operation-pilot.js`
- `222-vc2032-migration-planner.js`
- `223-vc2032-controlled-migration.js`
- `224-vc20321-competition-sync-diagnostics.js`

Para obtener la lista con tamaño, huellas SHA-256, tipo de referencia y bundle de sustitución, ejecutar:

```bash
node scripts/preview-retired-cleanup.mjs --json
```

La herramienta es de **solo lectura**; mantiene siempre `readyToDeleteNow: false`.

## Pruebas y condiciones de retirada

- `npm run test:foundation`: **815/815** superadas; TypeScript y Vite compilan.
- `node --test test-audit/*.test.cjs`: **49 superadas, 1 omitida** (prueba real SIGKILL/Chromium).
- Pruebas nuevas: equivalencia de cálculos Comparativas (bundle versus original), fórmulas válidas e inválidas, exportaciones Node, hojas personalizadas, y ausencia de referencias históricas ejecutables.
- Los test de paridad antiguos aún comprueban el código original y sus huellas. En la retirada final habrá que conservar esa evidencia como *fixtures* o migrar las pruebas sin perder cobertura.
- Antes de borrar: confirmar un partido en PC/móvil (incluyendo Punto/Deshacer), sincronización Supabase de dos dispositivos, recuperación de IndexedDB, instalación y actualización PWA, y todos los flujos de vídeo.
- Guardar primero una copia de seguridad completa, retirar por lotes y probar cada entrega, manteniendo una ruta de restauración.

## Qué subir ahora a GitHub

Si continúas usando la publicación **clásica**, sube exclusivamente el contenido de **SOLO_CAMBIOS.zip** a sus rutas correspondientes. El ZIP **PUBLICACION_VITE** se utiliza únicamente para un despliegue Vite completo; **no lo mezcles** con el incremental.

**Migración estructural estimada: 90 % verificado.** Ya no quedan estas cuatro referencias pendientes, pero **los 78 archivos siguen protegidos de borrado** hasta acabar la validación real.
