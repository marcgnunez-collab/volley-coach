# V20.7.52 · Operaciones estadísticas compartidas en informes

Base: ZIP completo V20.7.51 validado por el usuario. No se ha consultado el estado remoto de main.

## Cambio
- `src/domain/statistical-rates.ts` es fuente única de `roundWholePercent` y `attackNetPoints`.
- Se preservan dos órdenes de cálculo (división primero en los módulos tipados y multiplicación primero en informes históricos). Los tres adaptadores de porcentaje PDF mantienen sus coerciones y denominadores, incluidos los datos ausentes.
- Siete helpers de los dos informes consumen estas operaciones. No se modifica la selección de rallies ni las dos plantillas HTML. Los otros 19 helpers permanecen idénticos.
- El generador existente copia las dos funciones puras desde TypeScript a la fuente de informes y a sus dos salidas: módulo ESM diferido y bloque clásico. No añade peticiones, globals ni dependencias de navegador. `--check` rechaza divergencias; para regenerar: `node scripts/generate-report-video-adapters.mjs --write`.
- Las pruebas históricas reconstruyen el bloque anterior con una referencia V20.7.51 congelada para mantener sus hashes; otras pruebas verifican explícitamente los límites de los cambios y la equivalencia del comportamiento.
- No se cambia Scouting, Video, IndexedDB, Supabase, el catálogo ni `index.html`.

## Validación local
31/31 pruebas focalizadas; 879/902 pruebas de arquitectura sin build, contra 875/898 en V20.7.51. Los mismos 23 nombres fallan en las dos versiones sin dist. 42/42 pruebas del paso CAS y compatibilidad. Comprobación aislada de tipos con TypeScript disponible y auditoría de recursos correctas. Generación de adaptadores comprobada.

No se ha ejecutado la compilación Vite completa ni la prueba de navegador real. Ejecutar ambos workflows en GitHub con publicación desactivada. Verificar los dos PDF con un partido real y comparar estadísticas de una misma muestra antes de publicar. No se modifican las políticas históricas de denominador ni se afirma todavía equivalencia con DataVolley.
