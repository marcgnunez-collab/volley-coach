# Volley Coach V20.7.30 · Paridad de archivos históricos y medición de arquitectura activa

**Base:** V20.7.29. **Prioridad exclusiva:** migración, arquitectura y retirada futura controlada. No se incorporan mejoras funcionales ni cambios visuales.

## Qué se ha migrado

1. La utilidad de pruebas `test-audit/canonical-analysis-fixture.cjs` acepta **metadatos inmutables aportados por cada suite** (bundle canónico, marcador de procedencia y SHA-256 esperado). Esto evita duplicar en un segundo registro los hashes que las propias pruebas históricas ya congelaron.
2. Las suites `vc20710`, `vc20711`, `vc20714`, `vc20715`, `vc20716` y `vc20717` ya pueden comprobar el código histórico de **vídeo, informes, análisis e interfaz** sin leer copias físicas que han quedado integradas en bundles activos. Conservan las verificaciones de orden de ejecución, sintaxis, comportamiento y peso comprimido.
3. Las suites `vc20718`, `vc2074` y `vc2075` aplican el mismo criterio a los módulos de banquillo, Scouting, club, paneles y **CSS**, respetando incluso la nueva línea final que tenían los originales. La prueba del inventario cuenta los archivos que realmente existen en cada copia.
4. La auditoría de recursos `vc2070` distingue los **activos** de los **78 archivos históricos conservados**. Antes de esta versión exigía más de 200 archivos físicos y fallaba cuando una simulación eliminaba los redundantes. Ahora protege un mínimo de 130 recursos activos, independientemente de la presencia de los respaldos.
5. Se añaden pruebas para verificar los metadatos configurados, rechazar hashes alterados, impedir rutas fuera del proyecto y mantener una comparación CSS idéntica a la fuente original.

## Pruebas ejecutadas

| Comprobación | Resultado |
| --- | --- |
| Arquitectura y tipos sobre el código completo | **826 de 826 superadas** |
| Pruebas históricas adicionales | **49 superadas**, **1 omitida** (Chromium/SIGKILL) |
| Nuevas suites migradas sin los 78 originales en simulación | **47 pruebas superadas** (33 del primer bloque y 14 del segundo) |
| Simulación de retirada completa de 78 archivos | **814 aprobadas, 8 fallidas** (822 enumeradas) |
| Archivos históricos eliminados del proyecto real | **Ninguno** |
| Archivos del despliegue Vite | **135** |

La simulación baja de **25 a 8 fallos** respecto a V20.7.29. No son ocho errores demostrados de la aplicación publicada: **7** provienen de pruebas que todavía usan físicamente originales o exigen retenerlos y **1** de la suite histórica de videoteca que importa el módulo independiente `182-vc1925-library-health.js`.

## Por qué seguimos sin borrar los 78 originales

La auditoría del código desplegable detecta **0 referencias activas** a esos 78 candidatos, pero no equivale a certificar la recuperación real ni a superar las pruebas históricas completas. Antes de una eliminación definitiva hacen falta:

1. Adaptar las pruebas históricas de comparativas, worksheets e inventario para que verifiquen el código canónico o una copia recuperable verificable y no dependan de un archivo duplicado.
2. Resolver la dependencia aislada de videoteca preservando sus resultados originales; **sin** cambiar los escritores de IndexedDB ni grabaciones.
3. Completar la prueba real comunicada como pendiente: **vídeo, Delay y Live** en PC/móvil. También validar actualización de PWA, comportamiento sin conexión y recuperación tras interrupción.
4. Conseguir **0 fallos** en la simulación de retirada, conservar un paquete completo de recuperación fuera del despliegue y solo entonces preparar un ZIP con eliminaciones controladas y métricas de tamaño.

El usuario ha confirmado como satisfactorias la apertura en PC/móvil, la creación de partidos, Punto/Deshacer, reabrir Scouting, sincronización entre dispositivos y el botón de la barra lateral. Estas comprobaciones son información aportada por el usuario; las restantes no se presuponen.

**Progreso global estimado:** **90 % completado / 10 % pendiente**. Se mantiene hasta superar las pruebas de retirada y de vídeo que faltan.

## Cómo publicar esta versión

- **GitHub clásico:** si ya tienes la V20.7.29, sube exclusivamente el contenido de `SOLO_CAMBIOS` a las mismas rutas. No borres archivos antiguos todavía.
- **`COMPLETO`:** paquete integral de fuentes, con los 78 candidatos históricos presentes.
- **`PUBLICACION_VITE`:** compilación completa alternativa; no mezclarla con el ZIP incremental del despliegue clásico.
