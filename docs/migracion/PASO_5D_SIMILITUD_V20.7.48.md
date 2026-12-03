# V20.7.48 — Biblioteca de entrenamientos: detección de duplicados

Base: ZIP completo V20.7.47 validado por el usuario. No se modifica la secuencia de arranque del catálogo ni sus datos, el almacenamiento, los asistentes, Scouting o el vídeo. Se mantiene la implementación clásica para despliegues sin Vite y para errores del módulo.

## Migración activa

`src/training/library-similarity.ts` prepara una representación de cada ejercicio para una búsqueda o una revisión completa. Los tokens, bigramas y fundamentos se calculan una sola vez por ejercicio y operación. Se conservan la fórmula, los umbrales, el orden estable de resultados, las referencias a los ejercicios originales y los máximos de resultados visibles. No hay caché persistente ni escrituras. La API existente `VC_TRAINING_FILTER_20744` incorpora los dos métodos de solo lectura y el motor clásico los utiliza cuando están disponibles. Si fallan, se ejecutan las rutas anteriores. El diálogo y las decisiones de guardado permanecen nativos.

## Validación reproducida

- Cuatro pruebas nuevas: comparación con funciones clásicas reales, revisión de pares con preparación única, integración/fallback y actualización tras ediciones o borrados.
- Medición local Node 22 con 752 registros brutos de ejercicios (los otros 94 registros son reglas de limpieza), 282376 pares: 164 coincidencias idénticas. 14752 ms clásica en VM y 494 ms TypeScript fuera de VM. Medición orientativa de este entorno, no comparable directamente con el navegador o móvil.
- Batería de arquitectura sin build: 858/881. Los mismos 23 fallos por falta de artefactos compilados que en la base (854/877). No se declara aprobada la compilación.
- Diario/CAS/compatibilidad: 42/42.
- Auditoría de recursos y generación del catálogo: correctas. Comprobación TypeScript del módulo y adaptador: correcta.
- Se preservan las huellas SHA256 de la reconstrucción histórica del catálogo; el test revierte únicamente los adaptadores nuevos.

## Antes de publicar

Subir las carpetas primero y los archivos de raíz al final. Ejecutar ambos workflows en el mismo commit y publicar solo si pasan (primero publicar=false). Probar una búsqueda de duplicados al crear un ejercicio, la revisión de biblioteca, favoritos, sesión guardada y asistentes. El catálogo síncrono original sigue activo; su retirada requiere adaptar y comprobar el arranque y recuperación reales. No borrar archivos.
