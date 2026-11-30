# V20.7.24 · Iconos y manifiesto PWA sin duplicación en Vite

**Base:** V20.7.23. **Objetivo:** reducir la publicación compilada y asegurar que el manifiesto PWA resuelva la ruta de inicio y sus iconos desde la carpeta real de la aplicación.

## Diagnóstico

En la salida de Vite se publicaban los seis recursos de abajo por duplicado: una copia con el nombre estable en la raíz (necesaria para la versión clásica y otras referencias) y otra con nombre de huella en `assets/` creada al transformar el HTML.

La copia transformada de `manifest.webmanifest` se ubicaba en `assets/`, aunque su propio contenido utiliza rutas relativas como `"./"` e `"./icon-192.png"`. Eso hacía que la ruta de inicio y los iconos **se resolvieran respecto a `assets/`**, donde no estaban. Es un problema detectable por resolución de URL; no se ha podido reproducir visualmente en un navegador funcional en este entorno.

## Cambios

Vite conserva las rutas originales de:

- `manifest.webmanifest`
- `favicon-48.png`
- `apple-touch-icon.png`
- `icon-192.png`
- `icon-512.png`
- `vc-logo-mark.png`

El constructor sigue emitiendo y versionando el JavaScript de `assets/index-*.js`. Solo se evita la segunda emisión de los seis recursos originales. **No se modifica ninguna imagen, ni el HTML fuente, ni el JSON del manifiesto, ni los escritores nativos de datos, Scouting, vídeo o nube**. La caché del Service Worker cambia de versión para distinguir la nueva publicación.

| Medición de `dist/` | V20.7.23 | V20.7.24 | Diferencia |
| --- | ---: | ---: | ---: |
| Archivos publicados | 141 | **135** | **−6** |
| Bytes sin comprimir | 8.225.855 | **7.888.075** | **−337.780 B** |

Estas son medidas del contenido de `dist/`, no cifras observadas en una sesión real de red. No se añaden peticiones para conseguir este ahorro.

## Pruebas y compatibilidad

- El HTML clásico y el HTML compilado conservan los mismos enlaces originales de iconos y manifiesto.
- La pantalla de inicio mantiene exactamente la misma etiqueta de imagen y URL de logo.
- El manifiesto y sus cuatro rutas de iconos se validan bajo `https://example.org/volley-coach/` en pruebas de resolución de URL, incluyendo la ruta de inicio, el alcance y el icono adaptable.
- El Service Worker compilado precarga el manifiesto de raíz y el paquete Vite, sin precargar iconos o manifiestos duplicados.
- `npm run test:foundation`: **807/807 superadas**, incluyendo compilación TypeScript, Vite y tres pruebas específicas nuevas.
- `node --test test-audit/*.test.cjs`: **49 superadas y 1 omitida** (SIGKILL real de IndexedDB con Chromium).

## Qué subir a GitHub

Para tu **GitHub Pages clásico**, usa solamente el contenido de **`SOLO_CAMBIOS.zip`**, conservando los nombres y rutas. No tienes que subir `PUBLICACION_VITE.zip` para seguir usando la versión clásica.

Para un despliegue configurado **específicamente para Vite**, `PUBLICACION_VITE.zip` contiene el **sitio compilado completo**, con sus 135 archivos. No mezcles el ZIP incremental clásico con la carpeta compilada.

`COMPLETO.zip` sirve como copia completa del proyecto fuente, sin compilaciones ni dependencias generadas.

## Pendiente

La estimación de migración estructural sigue en **90 % verificado**. Antes de declarar terminada la migración, hay que probar en un navegador real la instalación PWA, Scouting y Deshacer, guardado y recuperación, vídeo y sincronización Supabase entre ordenador y móvil. La prueba real de SIGKILL y reapertura de IndexedDB continúa pendiente. **No borres todavía los 78 archivos históricos presentes en fuentes**: su limpieza definitiva requiere esas validaciones.
