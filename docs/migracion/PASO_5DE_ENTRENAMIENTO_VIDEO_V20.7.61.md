# V20.7.61 · Consolidación del dominio de Entrenamientos y Vídeo

Base: ZIP completo V20.7.60 (incluye los dos módulos de consultas tácticas). La rama remota no se ha contrastado.

## Cambios activos

- `src/training/session-core.ts`: ocho operaciones puras para fases naturales, normalización de fases, combinación y normalización de notas históricas, minutos por fundamento, texto del objetivo, búsqueda del plan compatible y fundamentos únicos. La selección de un plan conserva su identidad original, la prioridad del plan preferido y la negativa a elegir ante empates.
- `src/video/clip-read-core.ts`: cinco operaciones compartidas entre Análisis de Vídeo y Clip Studio (nueve puntos de entrada): presentación de tiempo, principio y final del rally, conversión con offset de vídeo importado y normalización de rango. Conserva el orden de validación y el acceso al `meta()` clásico; no sustituye el reloj de REC ni el motor de Delay.
- Ambos bridges se instalan antes de la UI dentro del coordinador de arranque existente. Se conserva el cuerpo clásico para el arranque síncrono y la compatibilidad; no hay nuevos scripts raíz ni solicitudes independientes. No se toca el catálogo síncrono, los escritores de entrenamiento o de partido, IndexedDB, CAS, REC, WebRTC, Live ni Delay.
- Los tests de integridad reconstruyen los originales descontando exclusivamente los nuevos adaptadores marcados; los SHA históricos no se sustituyen. Se actualiza la revisión de caché y las URLs correspondientes.

## Instalación

Aplicar el ZIP incremental sobre V20.7.60 validada mediante GitHub Desktop. Hacer Fetch/Pull antes de copiar los archivos; si hay conflictos, no sobrescribir los commits remotos a ciegas. Ejecutar ambos workflows y verificar un entrenamiento con planificación y recuperación, vídeo importado y creación/reproducción de clips, además de Live/Delay. No borrar archivos ni almacenamiento local.

## Validación

Seis pruebas específicas: 500 casos de entrenamiento congelados, 500 casos de vídeo por consumidor, rutas activas y fallback sin bridge, preservación de la identidad del plan, orden de validación y hashes de ambos archivos clásicos una vez retirados los adaptadores. Auditorías de catálogo, recursos y generación de adaptadores existentes superadas. TypeScript local con una declaración temporal de `ImportMeta.env` (no se incluye). Node 22 con strip-types; Vite 8.3.8 no está disponible en la caché local, por lo que la compilación real y Chromium quedan pendientes de GitHub.

## Pendiente antes de declarar terminada la arquitectura

Conservar solo implementaciones canónicas, eliminar los fallbacks después de comprobar el arranque en navegador real, desacoplar el catálogo síncrono de la recuperación y revisar las dependencias globales restantes. No confundir la centralización de cálculos con una retirada total de los monolitos. El núcleo de vídeo en vivo se mantiene deliberadamente estable tras las correcciones de V20.7.56–58.
