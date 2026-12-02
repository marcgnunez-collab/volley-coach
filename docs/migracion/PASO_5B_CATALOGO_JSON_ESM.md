# V20.7.42 · Paso 5B — catálogo JSON y API diferida (fase segura)

## Alcance real

- El fichero `vc20742-training-catalog.json` es un catálogo en JSON **separado del código**: conserva las siete colecciones (846 registros de origen) sin modificar IDs, orden ni campos.
- `src/training/catalog-loader.ts` expone `loadTrainingCatalog()` y `loadTrainingGroup()` mediante exportaciones ESM. El cargador **no hace ninguna petición al importarlo**: solicita el JSON cuando se invoca por primera vez, reutiliza la petición, valida los siete grupos, entrega copias independientes y permite reintentar en caso de error.
- El catálogo JSON se publica como recurso estable de la raíz mediante Vite, pero NO se incluye en el JavaScript del dominio ni se descarga al arrancar. La API construye su URL a partir de `document.baseURI` y la solicita solo cuando el consumidor llama a `loadTrainingCatalog()`. La versión clásica también conserva este archivo en la raíz.
- **La aplicación de producción sigue arrancando con** `vc2076-training-catalog-data.js` antes de `002-core-training-v150-monolithic.js`. Esta compatibilidad es deliberada: el arranque existente utiliza los ejercicios para reconstruir sesiones, recuperar registros, aplicar limpiezas y sincronizar bibliotecas. Se evita alterar la recuperación y el guardado.
- Este paso **prepara la carga diferida de verdad para nuevos consumidores** y crea el límite de propiedad de datos, pero **todavía no disminuye la carga inicial de los 481 KB heredados**. La sustitución del arranque síncrono es una fase posterior, condicionada a pruebas automatizadas y manuales de recuperación.

## Archivos

- Sustituir `package.json` y `vite.config.mjs` en la raíz y `src/vc2055-entry.ts` en `src/`.
- Añadir `vc20742-training-catalog.json` en la **raíz** y `catalog-loader.ts` dentro de `src/training/`.
- Sustituir `vc20724-pwa-root-assets.test.cjs` en la **raíz**: ahora verifica el nuevo JSON publicado, sin aceptar archivos inesperados.
- Añadir `scripts/verify-training-catalog-json.mjs` en `scripts/`.
- Añadir `vc20742-training-catalog-json.test.cjs` en la raíz.
- Añadir este documento dentro de `docs/migracion/`.

**No borrar ni reemplazar** `index.html`, `service-worker.js`, `vc2076-training-catalog-data.js`, `002-core-training-v150-monolithic.js`, ningún archivo de Scouting o sincronización.

La API del catálogo nuevo **no reemplaza todavía** la biblioteca del motor clásico. Los 481 KB originales siguen cargándose al abrir la aplicación; retirar esa dependencia antes de integrar la hidratación asíncrona sería inseguro.

## Verificación

1. `node scripts/verify-training-catalog-json.mjs` confirma que el JSON y el JavaScript heredado contienen las mismas siete colecciones, en el mismo orden y con exactamente los mismos datos.
2. `node --test vc20742-training-catalog-json.test.cjs` valida carga diferida simulada, deduplicación, independencia de datos y reintento.
3. GitHub Actions: **Volley Coach Vite - publicar desde el código fuente**, rama `main`, `origen=main`, `publicar=false`.
4. Después de pasar todos los checks, `publicar=true` y verificar biblioteca, sesiones, edición de ejercicios, asistentes, guardado/recuperación, sincronización entre dispositivos y uso sin conexión.

## Siguiente etapa antes de retirar el script clásico

Cubrir con Playwright reapertura de sesiones y restauración con IndexedDB/Supabase y diseñar un arranque asíncrono que bloquee cualquier escritura de catálogo hasta concluir su hidratación. Después quitar la duplicación del JS heredado **solo cuando** exista equivalencia funcional y recuperación segura.
