# V20.7.23 · Publicación Vite sin módulos ESM duplicados

**Base:** V20.7.22. **Objetivo:** publicar menos archivos y reducir bytes sin alterar el código fuente que necesita la versión clásica de GitHub Pages.

## Qué se ha optimizado

La versión anterior copiaba cuatro módulos ESM con sus nombres originales en `dist/`, aunque Vite ya había incluido su funcionalidad en el paquete JavaScript compilado y versionado (`assets/index-*.js`). Al estar en el precaché de la publicación, esos archivos se descargaban de nuevo para el funcionamiento sin conexión.

En la publicación compilada se dejan de copiar estas **cuatro copias redundantes**:

- `vc2052-match-contract.mjs`
- `vc2053-match-reader.mjs`
- `vc2053-modular-core.mjs`
- `vc2055-domain-core.mjs`

**No se eliminan estos módulos del proyecto:** siguen disponibles para la carga clásica de `index.html`, para las importaciones ESM y para su Service Worker original. Tampoco se eliminan los 78 archivos históricos que siguen en el árbol fuente.

| Medición de `dist/` | V20.7.22 | V20.7.23 | Diferencia |
| --- | ---: | ---: | ---: |
| Archivos de publicación | 145 | **141** | **−4** |
| Tamaño total sin comprimir | 8.566.865 B | **8.225.855 B** | **−341.010 B** |

Estas cifras describen la carpeta de publicación Vite, no el tamaño de la app clásica ni una descarga medida de red. Como ya se emitía el paquete compilado, esta optimización no añade solicitudes.

## Diferencias entre las dos formas de publicar

1. **Actualización normal de GitHub («SOLO_CAMBIOS»):** descomprimir el ZIP, copiar únicamente los archivos añadidos o modificados, conservando la estructura. Se siguen usando los módulos ESM originales; **no eliminar ningún archivo** solo porque ahora falte en `dist/`.
2. **Publicación Vite («PUBLICACION_VITE»):** usar **el contenido de ese ZIP como publicación completa** en un despliegue configurado para servir el directorio `dist/`. Su Service Worker no incluye esas cuatro copias y sí precarga el paquete compilado.
3. **«COMPLETO»:** proyecto fuente entero para respaldo y futuras migraciones. No contiene `node_modules`, compilaciones generadas ni `.git`.

**Importante:** los paquetes de publicación Vite y de actualización incremental **no se mezclan** en una misma carpeta de servidor. Si mantienes tu GitHub Pages clásico, utiliza «SOLO_CAMBIOS».

## Garantías y pruebas

- El constructor Vite exige que se genere el paquete JavaScript versionado antes de excluir las copias redundantes.
- El Service Worker *compilado* retira las cuatro rutas; el *original* sigue conservándolas para una publicación sin Vite.
- Se valida que todas las rutas precargadas por el Service Worker compilado existan realmente en `dist/`.
- Se mantiene el comportamiento original de los escritores nativos de Scouting, Punto/Deshacer, vídeo, almacenamiento local y sincronización: esta entrega **no los modifica**.
- `npm run test:foundation`: **804 pruebas superadas**, TypeScript y Vite correctos.
- `node --test test-audit/*.test.cjs`: **49 superadas, 1 omitida** (prueba real de IndexedDB tras SIGKILL con Chromium).

## Estado y siguiente paso

**90 % de migración estructural verificada** como estimación de avance; la cifra no es una medición de cobertura del código. Para subir al 95 % hay que completar un circuito real en ordenador y móvil con puntuación, Deshacer, persistencia, reconexión y sincronización Supabase, además de la prueba de recuperación forzada con Chromium funcional. **No eliminar aún los 78 históricos presentes** hasta esos ensayos.
