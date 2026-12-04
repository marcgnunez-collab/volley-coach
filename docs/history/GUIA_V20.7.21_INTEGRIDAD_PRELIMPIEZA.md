# Volley Coach V20.7.21 · Integridad y pruebas previas a la limpieza

**Base:** V20.7.20. **Estado de la migración:** 90 % confirmado por
los hitos automatizados; el salto al 95 % exige pruebas reales del navegador,
persistencia tras un cierre forzado y verificación con dos dispositivos.
La cifra representa hitos de arquitectura, no un porcentaje de líneas migradas.

## Cambios realizados

1. **Guardado principal:** el comprobador de Gestión descarta contenido vacío,
   JSON malformado, valores JSON que no sean un objeto y datos superiores al
   límite de 12 millones de caracteres. La inspección solo se inicia al pulsar
   el botón. No escribe ni restaura el guardado.
2. **Guardado comprimido:** se comprueba la salida de la descompresión. Si el
   guardado cambia entre lecturas, la comprobación se bloquea.
3. **Réplicas de jugadores y entrenamientos:** una respuesta que dice
   `verified` pero omite el número de registros o tiene identificadores
   pendientes no se da por buena. La interfaz avisa sin mostrar información
   privada.
4. **Scouting:** el observable del marcador utiliza el selector de set
   canónico compartido y descarta un set procedente de otro partido. No se
   toca la lógica original de Punto, Deshacer, vídeo o guardado en nube.
5. **Navegación:** las pruebas existentes siguen comprobando ocultar/mostrar
   la barra lateral izquierda, los modos de Scouting y la vista móvil.

Todos los cambios TypeScript se compilan en el módulo ya existente
`vc2055-domain-core.mjs`. No se añade otro fichero JavaScript a la carga de
la app. El Service Worker actualiza su caché a V20.7.21.

## Validación y límites

- `npm run test:foundation` (incluye tipado, auditoría, compilación y tests).
- `node --test test-audit/*.test.cjs` (compatibilidad histórica).
- Nuevas regresiones para JSON inválido, estado compacto inestable, recibos
  inconsistentes y selección segura del set observable.
- Verificación byte a byte: `SOLO_CAMBIOS` sobre V20.7.20 debe reproducir
  `COMPLETO`, sin retirar ni añadir archivos intactos al ZIP incremental.

**Lo que estos tests no demuestran:** persistencia tras cerrar a la fuerza el
proceso del navegador, conexión real Supabase, presencia simultánea de dos
dispositivos ni calidad visual de todas las pantallas. No se declara completa
esa parte de la migración. El navegador local de este entorno no dispone de
un Chromium ejecutable y la prueba en navegador remoto no está autorizada
por la política de seguridad; no se ha intentado sortear esa restricción.

## Instalación sobre V20.7.20

1. Descomprimir `Volley_Coach_V20.7.21_SOLO_CAMBIOS.zip`.
2. Subir **solo los archivos interiores**, en la misma ruta del ZIP, a la raíz
   de `https://github.com/marcgnunez-collab/volley-coach` (rama `main`).
3. Sobrescribir los coincidentes y añadir la guía nueva. No borrar nada.
4. Esperar el despliegue de GitHub Pages, cerrar la app y reabrirla para que
   el Service Worker recoja la versión actual.
5. En **Gestión**, probar «Comprobar copias del guardado». `Sin copia` y
   `No disponible` no son pérdidas del guardado principal: solo describen
   las réplicas experimentales.
6. Comprobar Scouting Punto/Deshacer y las pestañas del marcador en un partido
   de prueba; ocultar/mostrar la barra lateral en escritorio y móvil.
7. Confirmar que la sincronización real entre los dispositivos sigue sin
   conflictos y que los cambios llegan tras cerrar y reabrir ambas sesiones.

Si se usa **SOLO_CAMBIOS**, no es necesario subir Vite por separado: incluye
el módulo compilado y los archivos de origen afectados. La distribución
`PUBLICACION_VITE` es una alternativa para desplegar los recursos compilados.

## Limpieza posterior

Sigue vigente la política `KEEP_UNTIL_MIGRATION_FINISHED`: **93 candidatos**
históricos identificados, **70 todavía presentes**. Los otros 23 ya no forman
parte de la entrega fuente actual. No se ha eliminado ni sustituido ningún
archivo histórico para completar esta versión.

**Para dar por logrado el 95 %:** ejecutar la prueba Chromium/SIGKILL en un
entorno donde esté permitido, validar de verdad en PC y móvil con datos de
prueba, y verificar los cambios de estado y copia local tras reiniciar.
**Para el 100 %:** retirar únicamente los archivos que no estén referenciados,
recompilar, repetir todas las pruebas y conservar una copia de seguridad.
