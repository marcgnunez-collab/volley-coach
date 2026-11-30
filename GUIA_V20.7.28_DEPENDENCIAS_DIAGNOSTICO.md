# Volley Coach V20.7.28 · Retirada ensayada de los motores históricos de diagnóstico

**Base:** V20.7.27. **Prioridad:** terminar arquitectura, consolidación y retirada controlada de archivos. **No se añaden mejoras de interfaz ni funciones nuevas.**

## Cambio técnico

Los módulos históricos `230-vc2050-release-health.js`, `231-vc2051-scouting-expert.js` y `232-vc2052-architecture-foundation.js` se consolidaron ya en el recurso activo `vc2073-diagnostics-unified.js`. Esta entrega adapta las pruebas a esa estructura:

1. El bundle activo publica para Node las API de **integridad de instalación** y **preflight de Scouting** mediante propiedades no enumerables. El navegador sigue ejecutando las funciones originales y en el mismo orden.
2. La utilidad de pruebas `test-audit/canonical-analysis-fixture.cjs` permite recuperar también estos tres textos originales de los fragmentos canónicos, siempre con comprobación **SHA-256** estricta. Se preserva incluso la nueva línea final de los archivos originales.
3. Las pruebas de fundamentos, Scouting Expert, observación de preflight y consolidación de diagnósticos dejan de importar directamente esos tres archivos retirables.
4. Se añaden pruebas independientes para confirmar equivalencia de bytes, rechazo de alteraciones y exportaciones Node no enumerables.
5. Se cambia la versión del Service Worker y la URL de caché del bundle de diagnósticos para distribuir el nuevo adaptador.

## Simulaciones realizadas

Se ejecutaron en copias temporales descartables del árbol V20.7.28, **nunca en el proyecto entregado**.

| Prueba | Resultado |
| --- | --- |
| Quitar solo los archivos 230, 231 y 232 de la copia | **41/41 pruebas del bloque superadas** |
| Quitar los 78 candidatos de la copia | **785 aprobadas, 32 fallidas** (817 pruebas enumeradas) |
| Estado físico de los 78 archivos en el proyecto entregado | **Los 78 presentes** |
| Candidatos ya ausentes desde entregas anteriores | **23** |

La simulación global todavía no es satisfactoria. Los **32 fallos** identifican principalmente pruebas de equivalencia que leen directamente fuentes antiguas de vídeo, informes, sincronización y otros módulos; otras pruebas todavía exigen expresamente la presencia física de todos los candidatos para poder efectuar una vuelta atrás. También quedan rutas Node antiguas en suites históricas. La cifra de fallos puede cambiar al migrar o reestructurar pruebas: **no se debe interpretar como 32 defectos de la aplicación publicada**.

## Validaciones reales comunicadas por el usuario

El usuario ha confirmado que funcionan en PC y móvil la apertura de la aplicación, crear un partido, registrar y deshacer puntos, cerrar y reabrir un Scouting sin pérdida de datos, sincronizar entre dos dispositivos y plegar/desplegar la barra lateral.

**Aún sin validar:** vídeo, Delay y Live. No debe darse por superada su recuperación, almacenamiento ni reproducción en los dos dispositivos hasta completar esa comprobación. Tampoco se ha validado exhaustivamente el trabajo sin conexión y las actualizaciones de la PWA.

## Lo que queda para la limpieza final

1. Continuar migrando las suites históricas de **vídeo, informes, sincronización y diseño**, preservando hashes y comportamiento sin inventar nuevos escritores.
2. Adaptar el contrato de los tests de retirada a un estado de fuente histórica **presente o retirada**, conservando un rollback externo comprobable.
3. Repetir el ensayo de los 78 candidatos hasta **0 fallos** y obtener un paquete recuperable previo a cualquier borrado real.
4. Validar especialmente **vídeo, Delay y Live**, más la actualización y recuperación de la PWA en dispositivos reales.
5. Solo entonces eliminar los recursos redundantes del paquete completo y verificar la reducción de archivos y tamaño.

**Progreso global estimado: 90 % completado / 10 % pendiente.** El porcentaje no aumenta hasta cumplir los controles de retirada y las verificaciones que faltan.

## Instalación

- **GitHub clásico desde V20.7.27:** subir únicamente los archivos contenidos en `SOLO_CAMBIOS`, manteniendo sus rutas. No borrar archivos anteriores.
- **`COMPLETO`:** fuente íntegra de V20.7.28, incluyendo los 78 originales y las guías de versiones previas.
- **`PUBLICACION_VITE`:** alternativa compilada integral para desplegar por separado; no mezclar con los archivos de `SOLO_CAMBIOS`.
