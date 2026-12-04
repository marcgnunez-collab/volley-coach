# V20.7.59 — Estado de partido y preparación de rally

Base: ZIP completo V20.7.58 Delay Pro. Esta entrega no altera Live, Delay, REC, almacenamiento ni sincronización. Tampoco modifica los algoritmos que escriben el marcador, rotan jugadores, cierran sets o deshacen puntos.

## Integración

`src/domain/scout-match-state.ts` centraliza seis operaciones históricas: alineación vacía, normalización de alineación, roles y líbero, instantánea inicial de rally y recuento de acciones. El puente `scout-match-state-runtime.ts` se instala en el coordinador existente antes de montar la interfaz. Cada función clásica conserva su respaldo para el arranque sin Vite o ante una excepción. Los datos se mantienen con las coerciones y valores históricos; la instantánea recibe la función de clonación original. El escritor nativo sigue siendo el único autorizado para aplicar cambios al partido.

## Verificación

- Cuatro pruebas específicas: 500 casos deterministas congelados (seis operaciones por caso), compatibilidad con datos incompletos, las seis rutas activas, recuperación por puente ausente/incompatible/que lanza excepción, independencia de alineaciones, referencia congelada y orden de instalación.
- La referencia de protección solo retira los seis adaptadores exactos; el hash del núcleo anterior permanece intacto.
- Auditoría de recursos y generadores canónicos correctos. TypeScript local 5.8.3, con declaración mínima de `import.meta.env.PROD` para suplir los tipos de Vite ausentes.
- Batería completa comparada con V20.7.58 en Node 22.16: 899/930 frente a 895/926, con los mismos 31 fallos del entorno. Ocho fallos por importación TS se superan al habilitar `--experimental-strip-types` (17/17 pruebas en la repetición focalizada). Quedan 23 comprobaciones que dependen de la compilación real. No se ha ejecutado Vite/Chromium completo localmente.

## Cierre de arquitectura

No se considera cerrado el motor de anotación: quedan dependencias globales, respaldos históricos y el escritor de comandos. Las prioridades siguientes son separar la orquestación de comandos del DOM y del guardado, consolidar la entrada de catálogo de entrenamiento y las cargas de vídeo, y retirar duplicados solo tras pruebas de partida completa y recuperación. Los módulos de vídeo se conservan en su revisión anterior. El archivo ESM de dominio estable se regenera en `npm run build:domain` por el workflow; no se sustituye manualmente.

## Publicación

Copiar las rutas relativas del ZIP de solo cambios sobre el repositorio local actualizado, realizar un único commit y comprobar los workflows de recuperación y publicación en main antes de publicar. No eliminar datos ni archivos. Si la cámara sigue sin fluidez, conservar el diagnóstico separado de esta migración.
