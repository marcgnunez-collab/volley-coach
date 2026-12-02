# Volley Coach V20.7.43 · Paso 5B + 5C (primera tanda protegida)

## Base y alcance real

Paquete combinado instalable sobre **`main` V20.7.41 con el Paso 5A correcto**, tanto si el Paso 5B preliminar V20.7.42 ya está subido como si no. No instalar sobre una rama de migración distinta. El ZIP contiene todos los cambios que faltan desde ese estado.

**Paso 5B:** `vc20742-training-catalog.json` conserva exactamente los siete grupos (846 registros). `src/training/catalog-loader.ts` valida esquema, evita descargas simultáneas y devuelve copias independientes. `src/training/catalog-runtime.ts` registra la API de solo lectura `window.VC_TRAINING_CATALOG_20743` y solicita el JSON en segundo plano solo al pulsar una entrada de Entrenamiento; también se puede solicitar explícitamente desde el código TypeScript. El nuevo JSON se almacena en la caché PWA tras el primer acceso. El guardado, las migraciones, la recuperación y el núcleo de Entrenamientos siguen usando **el catálogo clásico síncrono**. Esta etapa NO elimina aún sus 481 KB del arranque; retirarlos sin una prueba funcional de recuperación sería inseguro.

**Paso 5C, primera tanda:** se han externalizado **12 de los 64 scripts inline restantes**, los bloques finales de diagnóstico e interfaz. Otros **52 permanecen inline**. Se mantiene una etiqueta clásica individual para cada script, con el mismo `id` y orden de ejecución; no se usan `async`, `defer`, `type=module`, `eval` o `document.write` para moverlos. Los doce cuerpos externos conservan SHA-256 y bytes originales. Se incluyen en el precaché del service worker. Se evita una sustitución masiva de 64 scripts para no crear una cascada de peticiones bloqueantes al arrancar (especialmente en móvil).

El archivo `scripts/inline-runtime-manifest-20743.json` inventaría los 64 bloques y su SHA-256. `node scripts/migrate-inline-runtime-20743.mjs --verify` verifica que la reinserción de los 12 scripts reconstruye el HTML original *byte por byte*; `--list` muestra pendientes y migrados. El extractor de esta entrega es **de verificación y recuperación reproducible**, no modifica automáticamente las 52 entradas restantes. Se hará después de medir el arranque en navegador real.

## Colocación exacta de archivos

Todos los archivos `.js` cuyo nombre empieza por `inline-v20743-` se añaden a la **raíz** del repositorio. También en la raíz están `index.html`, `service-worker.js`, `package.json`, `package-lock.json`, `vite.config.mjs`, los cinco archivos de pruebas `vc20724-pwa-root-assets.test.cjs`, `vc20741-inline-js-batch.test.cjs`, `vc20742-training-catalog-json.test.cjs` y los dos `vc20743-*.test.cjs`, y `vc20742-training-catalog.json`.

- `src/`: `vc2055-entry.ts` (sustituir).
- `src/training/`: `catalog-loader.ts` y `catalog-runtime.ts` (añadir o sustituir).
- `scripts/`: `verify-training-catalog-json.mjs`, `migrate-inline-runtime-20743.mjs`, `inline-runtime-manifest-20743.json` y `retained-legacy-assets.json`.
- `docs/migracion/`: este documento.

No borrar ni sustituir `002-core-training-v150-monolithic.js`, `vc2076-training-catalog-data.js`, Scouting, Live, Delay, archivos de base de datos ni otros motores.

## Comprobaciones antes de publicar

1. Subir los archivos a `main`, **manteniendo exactamente sus carpetas** y sin subir el ZIP como archivo.
2. En **Actions → Volley Coach Vite - publicar desde el código fuente**, ejecutar rama `main`, origen `main`, `publicar = false`. No publicar si hay pasos rojos.
3. Si está en verde, ejecutar con `publicar = true`.
4. En la web publicada, comprobar un partido de prueba con punto, deshacer, guardado y reapertura; abrir Entrenamientos y comprobar catálogo, historial y asistentes; verificar Live y Delay (sin borrar datos reales).

### Pruebas ejecutadas localmente

- Comparación de los 846 registros y las 7 colecciones: aprobada.
- Extracción con reconstrucción de HTML original y scripts validados sintácticamente: aprobada.
- Auditoría de recursos de raíz, referencias y caché PWA: aprobada.
- Pruebas Node seleccionadas de Entrenamientos, catálogo y scripts inline: aprobadas.
- TypeScript del módulo de catálogo (compilación aislada): aprobado.

**No confirmado localmente:** compilación completa de Vite (faltan dependencias npm instaladas en este entorno) y pruebas Chromium de aplicación completa (el navegador local no terminó la ejecución). La ejecución real de GitHub es el criterio de aceptación.

## Próxima transición

Antes de retirar el catálogo clásico del arranque se requiere una prueba Playwright de sesiones con ejercicios propios, guardado y recuperación en frío. La segunda tanda de 5C debe elegirse a partir de tiempos de arranque y pruebas de comportamiento, no del tamaño del HTML exclusivamente.
