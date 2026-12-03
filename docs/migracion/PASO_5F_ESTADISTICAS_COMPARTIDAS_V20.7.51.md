# V20.7.51 · Paso 5F — Reglas y agregación estadística compartidas

Base: ZIP fuente V20.7.50 confirmado por el usuario. No se han consultado commits posteriores de main.

## Cambios

- `src/domain/statistical-rates.ts` es dueño de los predicados de valoración, la proyección de recepción y ataque y el acumulador de fases.
- `src/domain/statistics.ts`, `src/state/live-statistics.ts`, `src/state/player-boxscore.ts` y `src/state/analysis-operations.ts` consumen estas reglas. Se conservan firmas, formas de retorno, filtros, límites, redondeo, inmutabilidad y separación entre acciones confirmadas y provisionales.
- `recordPhase` recibe una política explícita: `confirmed` requiere saque y ganador válidos; `normalized` conserva el comportamiento histórico del Data Engine con saque presente y posible ganador desconocido. Las filas abiertas siguen excluidas en el consumidor normalizado. No se inventan ganadores ni se modifica el modelo de almacenamiento.
- La recepción positiva sigue contando `#` y `+`, y la perfecta `#`. La eficacia de ataque conserva `(puntos - errores - bloqueos) / intentos` y la política de intentos de cada consumidor. Cero intentos produce `null`.
- Versiones de paquete, lock y caché PWA coordinadas. Sin cambios en dependencias, HTML, escritores, reproductor, sincronización ni código clásico de informes.

## Validación local

- 12/12 pruebas focalizadas (cuatro nuevas, ocho de V20.7.50). 42/42 pruebas de auditoría de sincronización.
- Comparación directa de fuente anterior y nueva con 320 partidos sintéticos y 8.320 comparaciones de resultados, sin diferencias.
- Chequeo TypeScript con compilador local y declaración sustituta de `ImportMeta.env` (no sustituye `npm run typecheck` de CI).
- Auditoría de recursos correcta.
- Batería general local sin compilación: 875/898 frente a 871/894 de la base, mismas 23 pruebas fallidas dependientes de artefactos de compilación. Algunas pruebas históricas leen el bundle generado de la base, no el nuevo fuente. No se ha compilado Vite ni ejecutado el navegador real en este entorno. GitHub debe regenerar `vc2055-domain-core.mjs` desde `src/` y validar `dist`.

## Instalación y aceptación

Con GitHub Desktop, rama `main`, Fetch/Pull origin, copiar el contenido del ZIP incremental dentro del repositorio local, revisar rutas y cambios, commit único y Push origin. No borrar archivos. Verificar los dos workflows habituales (publicar=false) antes de publicar. Revisar hoja de jugadores, rotaciones, estadísticas en directo y consultas tácticas con partidos guardados; comprobar informes PDF y funciones críticas de vídeo y sincronización. No publicar si hay fallos.

## Trabajo pendiente

Unificar explícitamente la cobertura de datos incompletos entre consumidores (decisión funcional, no refactor), migrar estadísticas de informes y scripts clásicos, contrastar partidos de referencia reales y añadir trazabilidad de estadísticas a rallies/clip. No se declara cerrado el motor estadístico, ni compatibilidad DVW.
