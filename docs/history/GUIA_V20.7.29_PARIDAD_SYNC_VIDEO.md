# Volley Coach V20.7.29 · Pruebas independientes de fuentes históricas de sincronización y vídeo

**Base:** V20.7.28. **Alcance:** solo arquitectura, pruebas de paridad y preparación de la futura retirada de archivos. No se implementan mejoras de interfaz ni se cambian los escritores de datos, la nube o el vídeo.

## Cambios implementados

1. La utilidad `test-audit/canonical-analysis-fixture.cjs` ahora reconstruye desde bundles canónicos **ocho módulos del puente de sincronización** (`vc20722-sync-bridge-unified.js`) y **tres módulos históricos de entrenamiento y enlaces de vídeo** (bundles `134` y `181`).
2. Las once reconstrucciones están protegidas con las huellas **SHA-256 originales**, de modo que una alteración del código consolidado detiene las pruebas.
3. Los tests `vc20722-sync-bridge-bundles.test.cjs` y `vc20719-training-video-bundles.test.cjs` pueden verificar la equivalencia exacta aunque falten los originales duplicados en una copia de ensayo. El inventario mide los archivos realmente presentes; no presupone que todos los candidatos tengan que seguir copiados.
4. Se añaden dos pruebas de regresión de recuperación de origen e integridad. La prueba modificada del entorno de vídeo exige la disponibilidad del sustituto TypeScript cuando falta una fuente histórica que todavía no está embebida en un bundle.
5. Versión del proyecto, manifiesto e identificador de caché actualizados a **20.7.29**.

## Resultados

| Control | Resultado |
| --- | --- |
| Pruebas completas de arquitectura sobre el proyecto real | **823/823** superadas |
| Pruebas históricas separadas | **49** superadas, **1** omitida (Chromium/SIGKILL) |
| Pruebas específicas sin 11 fuentes históricas, sobre copia temporal | **9/9** superadas |
| Simulación eliminando los 78 candidatos aún presentes, solo en la copia | **794** superadas, **25** fallidas (819 enumeradas) |
| Archivos históricos físicamente borrados del proyecto entregado | **0** |
| Recursos activos en la publicación compilada Vite | **135** |

La simulación global mejora respecto a V20.7.28 (**32 → 25 fallos**). No significa que existan 25 errores de funcionamiento en el sitio: quedan pruebas históricas que importan/copían directamente código de informes, vídeo, interfaz, club o validación de retirada, y algunos módulos se quedan sin ejecutar si falta un original. Seguiremos migrándolas sin reducir las salvaguardas de recuperación.

## Validación real conocida

Según la comprobación comunicada por el usuario, funcionan: apertura en PC y móvil, crear partido, Punto y Deshacer, reabrir un Scouting, sincronización entre dos dispositivos y botón de plegar/desplegar barra lateral.

**Sin comprobar:** vídeo, Delay y Live. Antes de borrar fuentes relacionadas con vídeo hay que verificar reproducción, persistencia, Delay y recuperación en PC/móvil. También sigue pendiente verificar PWA sin conexión y la recuperación tras interrupción real.

## Próximas fases exclusivamente arquitectónicas

1. Sustituir las lecturas directas de originales en pruebas de **informes, paneles y bundles de vídeo**, conservando la verificación por hashes de la implementación canónica.
2. Resolver la prueba histórica de videoteca que aún requiere el módulo original independiente `182-vc1925-library-health.js`, sin tocar el IndexedDB ni los escritores de grabaciones.
3. Ajustar las pruebas de inventario para reconocer correctamente una retirada **autorizada y reversible**, sin eliminar la comprobación de disponibilidad de copia de seguridad.
4. Conseguir **0 fallos** en el ensayo con los 78 archivos ausentes y validar PC/móvil/PWA/vídeo; entonces realizar el borrado controlado y medir el ahorro de archivos y bytes.

**Estado estimado: 90 % completado / 10 % pendiente.** El porcentaje se mantiene hasta superar los controles necesarios para la retirada definitiva.

## Instalación

- Si usas la versión clásica en GitHub, sobre **V20.7.28** instala **solo los archivos del ZIP `SOLO_CAMBIOS`**, en sus rutas originales, sin eliminar los archivos anteriores.
- El ZIP `COMPLETO` conserva las fuentes reales y el historial de guías.
- `PUBLICACION_VITE` es una compilación completa **alternativa** que se despliega por separado. No mezclar con `SOLO_CAMBIOS`.
