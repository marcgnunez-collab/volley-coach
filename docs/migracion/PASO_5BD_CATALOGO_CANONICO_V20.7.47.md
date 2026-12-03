# V20.7.47 · Catálogo canónico de Entrenamientos

Base: V20.7.46 completa más la corrección `vc20722-sync-bridge-bundles.test.cjs` validada por el usuario. No se consultó el estado actual de main: la descarga de GitHub no está disponible en este entorno.

## Qué cambia

- `vc20742-training-catalog.json` es la fuente editable de los siete grupos (846 registros). `scripts/generate-training-catalog.mjs --check` verifica que la copia clásica sea idéntica byte por byte al resultado de generar desde JSON. El prebuild ejecuta esta verificación. `--write` permite regenerar explícitamente la copia clásica y revisar el diff antes de publicar. Las cantidades fijadas y las pruebas históricas deben actualizarse deliberadamente cuando se modifique el catálogo.
- `src/training/catalog-loader.ts` usa las siete declaraciones léxicas clásicas si están presentes y son válidas; el JSON se solicita únicamente si no están disponibles o no pasan la validación. La copia de caché y las copias entregadas se aíslan del catálogo nativo. Las peticiones concurrentes se deduplican y los errores de red permiten reintentar.
- No se cambia el motor de entrenamientos, el HTML, el esquema de datos, la recuperación, CAS, IndexedDB, Supabase, el vídeo o Scouting. Se mantienen los cuatro scripts críticos inline y el arranque síncrono original. No se elimina el recurso JSON de la publicación. No se ha medido el rendimiento en dispositivos reales.

## Comandos

```sh
node scripts/generate-training-catalog.mjs --check
# Solo cuando se modifica deliberadamente el JSON, regenerar y revisar:
node scripts/generate-training-catalog.mjs --write
npm run test:foundation
```

## Validación

- 27/27 pruebas focalizadas (incluye 4 nuevas).
- 854/877 pruebas generales sin compilar Vite; se compararon los nombres de las 23 pruebas fallidas con la base corregida, que tiene exactamente los mismos fallos en ausencia de dist.
- Comprobación TypeScript aislada y prebuild (auditoría + paridad) correctos.
- Pendiente: build real de Vite y navegador real; Chromium no devolvió el documento de prueba local. No se ha podido acceder al repositorio remoto o instalar Vite.

## Instalación

Subir primero `scripts/`, `src/training/` y `docs/migracion/`; finalmente los cuatro archivos de la raíz, a main. No borrar archivos. Verificar los dos workflows en el mismo commit y usar publicar=false hasta que pasen. Después publicar y revisar biblioteca, favoritos, sesiones guardadas y asistentes, además de las funciones críticas de partido y vídeo. El catálogo debe abrirse correctamente incluso cuando ya se ha cargado el clásico y la red no está disponible.

## Pendiente arquitectónico

La dependencia clásica del arranque sigue vigente. La siguiente etapa requiere desacoplar la inicialización de estado de club y la hidratación de la biblioteca antes de retirar el script síncrono. No se declara cerrado 5B ni 5D.
