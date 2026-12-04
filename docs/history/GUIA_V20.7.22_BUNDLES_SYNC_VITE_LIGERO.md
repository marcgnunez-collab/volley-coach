# Volley Coach V20.7.22 · Menos solicitudes y publicación más ligera

**Base:** V20.7.21. La migración sigue en **90 % de hitos verificados**.
El 95 % exige la validación real de PC/móvil y recuperación tras cierre
forzado; no se simula que estas pruebas ya hayan pasado.

## Resultado medido

| Métrica | V20.7.21 | V20.7.22 | Diferencia |
| --- | ---: | ---: | ---: |
| Scripts consecutivos del bloque de presencia/sync | 8 | 1 | **7 peticiones menos** |
| Suma gzip de esos recursos | 32.403 B | 26.470 B | **−5.933 B** |
| Archivos en `PUBLICACION_VITE` | 222 | 145 | **−77 archivos netos** |
| Tamaño sin comprimir de la publicación Vite | 10.091.283 B | 8.566.865 B | **−1.524.418 B** |

Son mediciones del código entregado, no de tiempos de red reales. Otras
partes de la app continúan conservando sus bibliotecas y lectores nativos.

## 1. Ocho scripts originales, un único recurso síncrono

Se cargan desde `vc20722-sync-bridge-unified.js`, con los cuerpos de las
fuentes originales **idénticos byte a byte** y en el mismo orden:

1. `218-vc2030-confirmed-realtime.js`
2. `083-v138-realtime-mobile-runtime.js`
3. `219-vc2030-sync-status.js`
4. `220-vc2031-entity-commands.js`
5. `221-vc2031-operation-pilot.js`
6. `222-vc2032-migration-planner.js`
7. `223-vc2032-controlled-migration.js`
8. `224-vc20321-competition-sync-diagnostics.js`

No se hace una nueva implementación del protocolo. Continúan las mismas
funciones globales, los mismos eventos DOM y las mismas escrituras locales
de **metadatos** de dispositivos. El motor CAS principal y la lógica de
Punto/Deshacer se dejan intactos. El Service Worker solo precarga el bundle.

La equivalencia se verifica por hash SHA-256, sintaxis, ejecución aislada de
ambas variantes y comparación de las API, eventos y metadatos producidos.
La simulación no sustituye la comprobación de sincronización entre dos equipos.

## 2. La publicación Vite deja de incluir recursos históricos inactivos

`vite.config.mjs` mantiene en `dist/` los archivos que la aplicación solicita
y **omite únicamente nombres presentes en el inventario de retirada**
`scripts/retained-legacy-assets.json`. El control `prebuild` falla si un
archivo marcado como retirado sigue referenciado en HTML o en precaché.

La publicación deja fuera **78 archivos históricos** que siguen guardados
en las fuentes, y añade el nuevo bundle. El resultado es **145 archivos**,
frente a 222 en la versión anterior. La versión fuente sigue incluyendo los
históricos para permitir una recuperación sin perder código.

## 3. Pruebas y precauciones

- `npm run test:foundation`: **801 pruebas superadas** (compilación y tipado).
- `node --test test-audit/*.test.cjs`: **49 superadas, 1 omitida**.
- El test del bundle comprueba el orden, las ocho firmas históricas y que las
  respuestas no cambian en el arranque con APIs simuladas.
- La auditoría de recursos confirma que todos los scripts y hojas cargados
  existen y que las ocho fuentes antiguas dejaron de solicitarse.
- No se certifican por ello la conectividad Supabase, la durabilidad de
  IndexedDB ante un corte forzado ni el aspecto final de cada pantalla.

**Inventario de limpieza:** 101 candidatos históricos en total; 78 presentes
en el proyecto fuente, 23 ya ausentes. No se ha eliminado ninguno en esta
versión. **No borres todavía los 78**: primero hay que validar los casos
reales y una recuperación con la copia de seguridad disponible.

## Instalación sin subir Vite por separado

1. Partir de la **V20.7.21** ya instalada.
2. Descargar y descomprimir `Volley_Coach_V20.7.22_SOLO_CAMBIOS.zip`.
3. Subir solo los archivos interiores a la raíz de
   `https://github.com/marcgnunez-collab/volley-coach` (rama `main`),
   conservando todas sus rutas y reemplazando los coincidentes.
4. Esperar a que GitHub Pages despliegue, cerrar y reabrir la app para
   recoger el Service Worker actualizado.
5. Comprobar que se ve el contador de dispositivos; después probar
   Scouting, Punto/Deshacer, entrenamientos y los diagnósticos en **Gestión**.
6. Verificar realmente con PC y móvil si ambas sesiones muestran los cambios
   confirmados sin conflictos, incluso después de reabrirlas.

No hace falta subir `PUBLICACION_VITE` si sigues usando el ZIP incremental.
Este último se ofrece como despliegue compilado **alternativo** y ya contiene
la reducción física de archivos inactivos.

**Siguiente hito, 95 %:** recuperar un escenario tras SIGKILL en navegador
compatible y validar la sincronización PC/móvil. **100 %:** solo después,
revisar y retirar los archivos históricos del repositorio fuente.
