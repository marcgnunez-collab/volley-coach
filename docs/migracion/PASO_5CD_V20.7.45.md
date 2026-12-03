# Volley Coach V20.7.45 · Arquitectura 5C/5D

Base: V20.7.44 (código completo de la entrega validada) y corrección de Chromium CI.

## Cambios

- Externalizados 10 scripts clásicos adicionales respetando exactamente bytes, IDs y orden en `index.html`. Total: 31 de 64; quedan 33 inline del inventario de migración.
- `scripts/inline-runtime-manifest-20743.json` conserva hashes SHA-256 de los 64 originales y el nuevo estado de extracción. El verificador recupera el HTML original sin cambios.
- `service-worker.js` precarga los 31 scripts de forma ordenada y cambia su generación de caché a 20.7.45.
- El filtro de la biblioteca de Entrenamientos utiliza ahora **TypeScript como cálculo principal** cuando el módulo está disponible. Conserva el predicado clásico como respaldo si la API modular no está instalada o falla. Este paso evita calcular ambos filtros siempre.
- No se cambia el catálogo inicial de 846 ejercicios ni se elimina el JS de datos síncrono: sigue siendo necesario para la restauración y migración de sesiones guardadas.
- Ningún escritor de IndexedDB, CAS, Supabase, Cloud Sync, Live o Delay se modifica.

## Validación antes de publicar

1. Subir todos los archivos del ZIP respetando sus carpetas a la rama `main` (preferiblemente un único commit).
2. Comprobar que **Recuperación y navegador real** está verde en el último commit.
3. Ejecutar **Volley Coach Vite - publicar desde el código fuente**, con `main`, `origen=main` y `publicar=false`.
4. Solo si ambas pruebas son verdes: `publicar=true`, y probar biblioteca, filtros, favoritos, sesiones guardadas, asistentes, scouting, Live/Delay y sincronización.

## Reversión

Si falla, restaurar **únicamente los archivos sustituidos** desde la última versión verde V20.7.44. No borrar archivos, datos locales, tablas de Supabase ni el catálogo heredado. La reversión se hace en GitHub sobre el código, nunca borrando datos del entrenador.

## Pendiente

- Retirar el catálogo síncrono únicamente después de migrar las operaciones de restauración y su flujo de inicialización a un cargador transaccional.
- Quedan 33 scripts inline no migrados. Priorizar agrupación por orden y pruebas de arranque móvil antes de ampliar peticiones de red.
- Validación completa de `npm run test:foundation` requiere `vite` instalado y las pruebas de navegador del CI.
