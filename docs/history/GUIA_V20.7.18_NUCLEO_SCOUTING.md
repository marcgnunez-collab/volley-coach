# Volley Coach · V20.7.18 · Migración del núcleo de Scouting

## Resumen de la fase

Esta actualización parte de **V20.7.17** y continúa la migración real del código de Scouting, además de reducir las descargas de interfaz.

### 1. Extracción del núcleo

- Se trasladan **19 funciones de estadísticas V6.3** y **37 funciones de informes profesionales V6.10.10** del núcleo `021-core-scouting-v150-monolithic.js` al módulo `011-v5115-pdf-rosters-script.js`, que ya se cargaba antes del núcleo.
- Las funciones reciben sus dependencias del código de Scouting de forma explícita. El punto de llamada mantiene el mismo nombre y parámetros: no hay un segundo escritor de partidos.
- Los cuerpos originales pueden reconstruirse desde las marcas de migración del nuevo módulo. Una prueba recupera los **660.831 bytes** del núcleo V20.7.17 y verifica su SHA-256 completo.
- El núcleo activo pasa de **660.831 a 643.384 bytes**: una reducción de **17.447 bytes**. Este traslado aumenta algo el tamaño del módulo de informes, pero simplifica la responsabilidad del núcleo.

### 2. Consolidación de solicitudes

| Nuevo bundle activo | Scripts originales incluidos | Solicitudes menos |
| --- | ---: | ---: |
| `099-vc158-bench-runtime.js` | 4: banquillo, histórico, rival y mensajes de banquillo | 3 |
| `198-vc193161-distribution-intelligence.js` | 5: marcador de vídeo, vídeo integrado, editor, Scouting inteligente y distribuciones | 4 |

Los nueve cuerpos originales siguen ejecutándose sin alteración en dos bundles: el del banquillo conserva su ejecución inmediata y el de vídeo y análisis conserva `defer`. Se eliminan **7 solicitudes JavaScript activas**; el ahorro comprimido conjunto de extracción y consolidación es de aproximadamente **2,5 KB gzip** frente a V20.7.17. Los módulos sensibles del espacio de partido V20.2.x se mantienen separados para respetar las verificaciones históricas.

### 3. Integridad y archivos antiguos

- El motor de **Punto, Deshacer, rallies, IndexedDB, Supabase y vídeo** conserva sus rutas de escritura originales.
- El service worker renueva su caché, deja de solicitar las cuatro rutas antiguas de vídeo y precarga el bundle del banquillo.
- El inventario suma **89 candidatos de retirada**, de los que **66 permanecen físicamente presentes**. Los siete incorporados en esta fase siguen guardados intactos como respaldo.
- No hay ninguna orden de borrado para GitHub en esta entrega. La eliminación se hará después de validar la app publicada y sus dependencias.

## Instalación: ZIP SOLO CAMBIOS

1. Comprueba que GitHub contiene **V20.7.17**.
2. Abre **`Volley_Coach_V20.7.18_SOLO_CAMBIOS.zip`**.
3. Sube solamente los archivos y carpetas de ese ZIP a sus **mismas rutas**, reemplazando los archivos existentes con el mismo nombre.
4. **No borres** los archivos antiguos que no aparezcan en el ZIP.
5. Espera la publicación de GitHub Pages, fuerza la recarga del navegador y verifica que se renueva el service worker.

Los ZIP **COMPLETO** y **PUBLICACION_VITE** son alternativas independientes para recuperación/auditoría y compilación Vite. **No subas VITE por separado si sigues publicando la app clásica**.

## Comprobaciones pendientes en la instalación real

En ordenador y móvil: plegar y desplegar la barra lateral, navegar por las pantallas de inicio y Scouting, elegir partido y entrenamiento, revisar estadísticas/PDF, abrir vídeo con marcador, registrar Punto y Deshacer, cerrar y recuperar una sesión y verificar sincronización Supabase entre dispositivos.

El progreso global estimado de la reestructuración puede acercarse al siguiente hito de **80%** tras esta fase, pero todavía quedan la extracción de más lógica a TypeScript, la consolidación del estado y la validación real antes de la limpieza definitiva.
