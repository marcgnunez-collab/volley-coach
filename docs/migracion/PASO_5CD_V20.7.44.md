# Volley Coach · V20.7.44 · Paso 5C + 5D (migración incremental)

**Base requerida:** `main` funcional V20.7.43, incluida la corrección de la prueba de compatibilidad del analista. **Rama para instalar:** `main`.

## Qué cambia realmente

1. Se extraen **9 de los 43 scripts inline pendientes** (42.642 bytes) a archivos JavaScript clásicos independientes. Se conservan byte a byte sus cuerpos, IDs, posición relativa y ejecución síncrona. El manifiesto de 64 scripts pasa a **21 extraídos y 43 pendientes**. No se convierte la semántica de estos scripts a ESM todavía.
2. Nuevo módulo puro `src/training/library-filter.ts` con las reglas de búsqueda y filtros de la biblioteca de Entrenamientos. Se instala su puente mediante `src/training/library-filter-runtime.ts` y `src/vc2055-entry.ts`.
3. `002-core-training-v150-monolithic.js` usa activamente el filtro tipado cuando está disponible **solo si su resultado coincide, referencia y orden, con el filtro original**; de lo contrario, conserva el nativo. El flujo de escritura, edición, sesiones, asistentes, importación, sincronización y recuperación no se modifica.
4. La caché PWA y el identificador de versión se actualizan a **20.7.44**. Los nueve JS extraídos se precargan junto a los 12 del paso anterior; el catálogo JSON continúa bajo demanda y sin añadirse a la caché inicial.
5. Las pruebas antiguas que comparaban texto o hashes del bloque de entrenamiento se ajustan conservando una reconstrucción exacta del código V20.7.6 previo a este port. La auditoría todavía exige el mismo número de scripts inventariados, independientemente de dónde viven.

## Lo que NO cambia

- No se elimina el catálogo síncrono `vc2076-training-catalog-data.js`.
- No se cambian claves de almacenamiento ni esquemas de IndexedDB/Supabase.
- No se modifica la lógica de Scouting, Live, Delay, grabación, rotaciones o puntuación.
- No se eliminan JS históricos ni se retiran los 43 inline todavía pendientes.

## Comprobaciones locales realizadas

- Inventario y reconstrucción SHA-256: **21/64** scripts exactos y **43 pendientes**.
- Chequeo TypeScript (`tsc --noEmit`) con un stub local mínimo de `vite/client` solo para suplir dependencias ausentes en el entorno de revisión. **No se incluye el stub en el ZIP**.
- Auditoría de recursos: sin archivos faltantes, precarga duplicada ni activos huérfanos.
- Paridad de filtros frente al predicado original: **miles de combinaciones** de opciones y registros de prueba.
- Pruebas focalizadas de Entrenamientos, catálogo y recuperación: **38/38**, más nuevas pruebas de arquitectura.
- La batería general lanzada **sin reconstruir `dist/`** presentó fallos vinculados a artefactos antiguos. Es obligatorio ejecutar CI con `npm ci`, `npm run build` y las pruebas completas; no se declara equivalencia de navegador ni validación de publicación.

## Instalación segura

1. Descomprimir el ZIP `SOLO_CAMBIOS` localmente.
2. En `main`, añadir o sustituir los archivos en su ruta incluida en el ZIP, **no subir el ZIP comprimido**.
3. Revisar que existan **los dos** módulos `src/training/library-filter.ts` y `src/training/library-filter-runtime.ts`.
4. Confirmar que GitHub Actions ejecuta satisfactoriamente `Recuperación y navegador real` en el **último commit**.
5. Ejecutar `Volley Coach Vite - publicar desde el código fuente` con `origen=main` y `publicar=false`.
6. Solo si ambas están en verde, volver a ejecutar con `publicar=true` y verificar en la web: abrir biblioteca, filtros por fundamentos, nivel, favoritos, sesiones guardadas y asistentes; después, cámara, Live, Delay y sincronización de dos dispositivos.
7. Si algo falla, **no** borrar código ni datos: revertir exclusivamente el commit de esta migración desde GitHub, conservando el estado V20.7.43 validado.

## Pendiente antes de considerar terminados 5C y 5D

- Extraer los otros 43 scripts inline en bloques que respeten el rendimiento móvil.
- Sustituir de forma segura la carga síncrona del catálogo tras pruebas reales de recuperación y compatibilidad histórica.
- Tras comprobar en producción el filtro tipado, eliminar la comparación nativa duplicada; no antes.
- Desacoplar sesiones, asistentes, planes y los escritores heredados mediante interfaces controladas y pruebas de comportamiento.
