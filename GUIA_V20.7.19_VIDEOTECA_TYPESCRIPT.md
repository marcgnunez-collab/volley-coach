# Volley Coach V20.7.19 · Videoteca TypeScript + bundles de interfaz

**Base necesaria:** V20.7.18. **Avance estimado:** 80 % → 85 % del plan de migración.
Las cifras son hitos de trabajo, no una medición objetiva de la arquitectura final.

## Qué cambia

1. El módulo de **Salud de la videoteca** V19.2.5 se migra desde
   `182-vc1925-library-health.js` a `src/video/library-health.ts` y al módulo
   compilado **ya existente** `vc2055-domain-core.mjs`. Mantiene API
   `window.VC_LIBRARY_HEALTH_1925`, sus opciones y textos. Tipado explícito para
   grabaciones, cuota, integridad de fragmentos y clasificación.
   La inspección abre IndexedDB V770 en transacción `readonly`; si la base
   está ausente aborta el intento de creación. No hay escritores nuevos.
2. Dos módulos diferidos existentes reciben el código íntegro de otros scripts:

   | Módulo activo | Scripts originales conservados, en orden |
   | --- | --- |
   | `134-vc1644-training-planning.js` | `133` Training Pro → `134` Training Planning |
   | `181-vc1924-clip-studio-workbench.js` | `176` Video Connection → `180` Video Scouting Links → `181` Clip Studio |

   Los cuerpos JavaScript quedan byte a byte idénticos, con funciones IIFE
   separadas, sin cambiar `defer`. Las pruebas congelan sus cinco SHA-256.
3. `index.html` elimina las cuatro solicitudes históricas
   (`133`, `176`, `180`, `182`). El Service Worker incorpora
   el bundle activo `134`, precachea `181` y conserva el dominio Vite;
   la nueva versión de caché evita respuestas desactualizadas.

**Impacto medido frente a V20.7.18:** cuatro peticiones JavaScript menos; ahorro
de **3.412 bytes gzip** en el conjunto comparable (seis scripts, módulo de dominio,
`index.html` y `service-worker.js`). El JS de dominio crece por la migración
TypeScript, pero se suprime del arranque el script clásico de videoteca.

## Qué no se toca

- Scouting: Punto, Deshacer, equipo, rally, puntuación y marcadores.
- IndexedDB: la base V770 original, el motor REC, los fragmentos, los
  identificadores y la recuperación. Las inspecciones siguen siendo de lectura.
- Supabase, sincronización multi-dispositivo, CAS, almacenamiento de partidos,
  entrenamientos o jugadores y el módulo de vídeo original.
- La barra lateral ni el diseño de análisis; sus pruebas anteriores siguen vigentes.

## Instalación en GitHub Pages

1. Verificar que la rama `main` tiene aplicada **V20.7.18**.
2. Descargar el ZIP **`Volley_Coach_V20.7.19_SOLO_CAMBIOS.zip`**.
3. **Descomprimir el ZIP** y arrastrar su contenido a la **raíz** del
   repositorio `marcgnunez-collab/volley-coach`, conservando las carpetas
   `src/` y `scripts/`. Sustituir archivos con el mismo nombre y agregar los nuevos.
   No subir el archivo ZIP como si fuera una página web.
4. Confirmar el commit y esperar a que GitHub Pages termine de publicarlo.
5. Actualizar en el navegador de escritorio y en el móvil; si aparece una
   pantalla antigua, cerrar y reabrir el sitio tras la nueva activación del
   Service Worker. **No borrar IndexedDB ni datos locales.**
6. Comprobar en **Vídeo → Videoteca**: aparece «Salud de la videoteca»,
   funcionan «Comprobar espacio» y «Verificar fragmentos», y REC/Delay/Clips
   siguen funcionando. Verificar una sesión real sin borrarla.
7. Revisar **Entrenamiento → Preparación/Planificación** y
   **Vídeo → Conectar móvil / Clip Studio**, tanto en escritorio como en móvil.

**Vite:** el ZIP de `SOLO_CAMBIOS` incluye el módulo de dominio compilado.
Si sigues publicando por GitHub Pages como hasta ahora, **no es necesario subir
el ZIP `PUBLICACION_VITE` por separado**.

## Verificaciones

- `npm run typecheck`
- `npm run build` (incluye auditoría de assets)
- `npm run test:foundation`
- `node --test test-audit/*.test.cjs`
- Equivalencia byte a byte de funciones históricas y de cálculos de videoteca.
- Verificación exacta de la superposición `SOLO_CAMBIOS` sobre V20.7.18.

Las pruebas automáticas no sustituyen las comprobaciones finales en un PC,
un móvil real ni la sincronización Supabase con dos dispositivos.

## Limpieza posterior

El inventario guarda **93 candidatos históricos**, de los que **70 continúan
en el paquete completo**. De esta versión se añaden `133`, `176`, `180` y
`182` a la lista de futuras retiradas. **No elimines ninguno todavía**:
las referencias de documentación, los tests y las instalaciones antiguas pueden
seguir necesitándolos durante la transición.

Después del 85 % quedan: 90 % estado/almacenamiento, 95 % validación real
multidispositivo, 100 % limpieza final de archivos verificados y migración cerrada.
