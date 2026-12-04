# Volley Coach V20.7.20 · Estado y almacenamiento

**Versión de partida:** V20.7.19.
**Avance orientativo de la migración:** 85 % → 90 %. Esta cifra refleja
el cumplimiento de hitos de arquitectura, no una medición de código migrado.

## Qué cambia

### 1. Un lector del guardado local confirmado

Las réplicas experimentales de **jugadores** y **entrenamientos** consultaban
por separado la misma clave local `volleyCoachStateV43`, con la misma lógica
de descompresión `VC-LZW16-1:`.

Ahora ambas llaman a `src/state/confirmed-club-state.ts`:

- Una única definición de la clave y del formato de compresión.
- Las dos conservan los mensajes de error históricos.
- El lector nunca ejecuta `setItem`, `removeItem`, recuperaciones,
  acceso de red ni conversiones de estructura.
- Los escritores originales de jugadores, entrenamientos, scouting,
  vídeo, IndexedDB y Supabase siguen sin sustituirse.

### 2. Comprobación conjunta en Gestión

La nueva opción **«Comprobar copias del guardado»** llama manualmente a
los lectores de las réplicas IndexedDB que ya existían. No crea más copias.

Antes de comprobar, verifica que existe el guardado principal. Lee la copia
de jugadores y luego la de entrenamientos, comprobando que el guardado
principal **no haya cambiado** entre las dos operaciones.

| Resultado | Significado |
| --- | --- |
| Verificada | La réplica coincide con el último guardado local |
| Sin copia / No disponible | No hay réplica o su comprobador no está disponible |
| Diferente / IDs incompletos | No se puede certificar la equivalencia |
| El club cambió | Se bloquea el resultado y no se certifica la segunda réplica |
| Error de lectura | No se afirma que la réplica esté correcta |

El resultado **no acredita** sincronización en nube, escritura duradera tras
un corte de corriente ni funcionamiento en un segundo dispositivo. No
incluye nombres de jugadoras, códigos, equipos, IDs, vídeo ni credenciales.

### 3. Una única selección de partido y set

El contrato TypeScript `src/state/match-state-contract.ts` centraliza
la búsqueda del primer lector válido de partido y del set que pertenece
realmente a ese partido.

- `src/state/match-observable.ts` reutiliza la selección de fuente
  sin añadir suscriptores ni copiar el partido.
- `src/state/shared-match-context-runtime.ts` reutiliza el selector
  de set, con la misma prioridad y rechazo de sets ajenos.
- No cambian los objetos originales ni el cálculo de tanteos.

Los cambios están compilados en el módulo Vite ya existente
`vc2055-domain-core.mjs`: **no se añade otra solicitud JavaScript**.

## Cómo instalar con el ZIP «solo cambios»

1. Tener ya aplicada la **V20.7.19** sobre la rama `main`.
2. Descargar y **descomprimir** `Volley_Coach_V20.7.20_SOLO_CAMBIOS.zip`.
3. Subir los archivos descomprimidos a la **raíz** de
   `https://github.com/marcgnunez-collab/volley-coach`,
   manteniendo las carpetas `src/`, `scripts/` y otras rutas del ZIP.
4. Sobrescribir los archivos coincidentes y añadir los nuevos. No subir
   el ZIP sin descomprimir al repositorio.
5. Esperar a que GitHub Pages termine de desplegar; cerrar y volver a
   abrir la app cuando el nuevo Service Worker esté activo.
6. En **Gestión**, pulsar «Comprobar copias del guardado» y confirmar
   que el resultado distingue las copias existentes de las que faltan.
   No activar ni eliminar ninguna réplica solo para completar esta prueba.
7. En escritorio y móvil, comprobar el marcador, Punto/Deshacer,
   Scouting, vídeo, entrenamientos y sincronización.

El ZIP `PUBLICACION_VITE` es alternativo para despliegue compilado; **no
hace falta subirlo aparte** si se sigue actualizando el repositorio
con el ZIP de cambios, porque incluye el módulo compilado correspondiente.

## Verificación automatizada

- `npm run typecheck`
- `npm run build`
- `npm run test:foundation`
- `node --test test-audit/*.test.cjs`
- Tests nuevos: equivalencia de lectores, orden canónico de partido y set,
  copias ausentes, errores de lectura, inspector no confiable, guardado
  cambiado durante la consulta y pantalla manual sin operaciones de escritura.
- Comprobación byte a byte de la superposición incremental sobre V20.7.19.

La prueba real con dos dispositivos y la prueba de cierre forzado de
IndexedDB continúan pendientes de completarse en un entorno adecuado.

## Qué no borrar

Continúa el inventario de **93 archivos candidatos históricos**, con
**70 todavía presentes**. No se elimina ningún archivo ni dato con esta
versión. La limpieza debe esperar a las pruebas finales de escritorio,
móvil y sincronización, además de la comprobación de referencias.

**Resto del plan:** 95 % validación real; 100 % limpieza final y cierre.
