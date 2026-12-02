# Volley Coach · Arquitectura Paso 5A · Diagnóstico de estabilidad como módulo real

## Objetivo

Convertir una utilidad heredada autocontenida a TypeScript ESM, sin afectar a Scouting, vídeo, IndexedDB, Supabase, el catálogo ni la lógica de puntos.

## Cambios realizados

- `src/diagnostics/stability-core.ts`: lógica pura de los siete controles, importable y comprobable por separado.
- `src/diagnostics/stability-runtime.ts`: lectura del DOM, botón de diagnóstico y adaptador compatible con `window.VC_STABILITY_1661`.
- `src/vc2055-entry.ts`: instala este servicio en la entrada ESM ya existente.
- `vite.config.mjs`: al compilar con Vite elimina SOLO la carga clásica de `142-vc1661-runtime-stability.js` y no copia ese JavaScript a `dist/`. El archivo original y su etiqueta se conservan en `index.html` para despliegue clásico o reversión.
- `vc20741-stability-esm-migration.test.cjs`: pruebas de equivalencia de los siete indicadores, inspección DOM, idempotencia y ausencia de escrituras.
- `package.json`: incluye la nueva prueba en `test:foundation` sin cambiar dependencias o versión.

No se modifica ningún archivo de almacenamiento, sincronización, Scouting o vídeo. No se elimina ningún archivo del repositorio. La versión sigue siendo 20.7.41: es un subpaso de migración, no una nueva versión funcional.

## Subida a GitHub (`main`)

| Archivo del ZIP | Ruta exacta en `main` | Acción |
| --- | --- | --- |
| `package.json` | `/package.json` | Sustituir |
| `vite.config.mjs` | `/vite.config.mjs` | Sustituir |
| `vc20741-stability-esm-migration.test.cjs` | `/vc20741-stability-esm-migration.test.cjs` | Crear |
| `src/vc2055-entry.ts` | `/src/vc2055-entry.ts` | Sustituir |
| `src/diagnostics/stability-core.ts` | `/src/diagnostics/stability-core.ts` | Crear |
| `src/diagnostics/stability-runtime.ts` | `/src/diagnostics/stability-runtime.ts` | Crear |
| `docs/migracion/PASO_5A_MODULO_ESTABILIDAD_ESM.md` | `/docs/migracion/PASO_5A_MODULO_ESTABILIDAD_ESM.md` | Crear |

No sustituir `index.html`, `service-worker.js`, `vc2055-domain-core.mjs` ni el archivo clásico `142-...`.

## Validación

1. En GitHub Actions ejecutar `Volley Coach Vite - publicar desde el código fuente`, rama `main`, `origen=main`, `publicar=false`.
2. Comprobar `TypeScript, build Vite y pruebas de arquitectura`, `Diario/CAS`, y Chromium/IndexedDB (todos en verde).
3. Descargar artefacto `dist-vite-validado`: en `dist/index.html` no debe aparecer la etiqueta `vc1661-runtime-stability`; en `dist/` no debe aparecer `142-vc1661-runtime-stability.js`; `dist/vc2055-domain-core.mjs` debe contener el diagnóstico.
4. Solo cuando todo esté verde, ejecutar con `publicar=true`.
5. En la web publicada, comprobar panel Gestión > Comprobar estabilidad, luego crear/anotar/deshacer/guardar/recuperar partido y verificar dos dispositivos, cámara, Live, Delay y PWA.

El ZIP fue probado con TypeScript de forma aislada y con pruebas de paridad Node. **La compilación Vite completa y las pruebas Chromium se deben verificar en GitHub Actions** (no hay dependencias Vite instaladas en el entorno de preparación del ZIP).

## Alcance real

Este paso representa la primera conversión de una utilidad completa heredada con su API al sistema ESM, no la migración de los 95 scripts. El catálogo de 481 KB conserva su carga síncrona. Su conversión a JSON/carga diferida exige desacoplar antes la inicialización de `002-core-training-v150-monolithic.js` y los consumidores del catálogo, sin bloquear el arranque offline.
