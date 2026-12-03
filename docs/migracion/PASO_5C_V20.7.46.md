# V20.7.46 · Cierre de la extracción de scripts del cuerpo y pruebas de recuperación de catálogo

Base: ZIP completo V20.7.45 que el usuario confirmó en verde. No se ha contrastado con posibles commits posteriores de main.

## Cambios

- Externalizados los 29 scripts del cuerpo que aún estaban inline. Se mantienen los identificadores, las posiciones, la ejecución clásica síncrona y el contenido exacto; no se fusionan scripts, no se introduce defer ni async. Los 60 scripts externalizados se incluyen en la caché PWA. El verificador reconstruye byte por byte los 64 cuerpos inventariados y el HTML original.
- Los cuatro scripts de cabecera permanecen inline de manera intencionada para no añadir bloqueos de red en el arranque y el primer pintado. La extracción no reduce por sí sola el volumen de JavaScript total ni asegura una mejora de rendimiento móvil. Se debe medir la cantidad de peticiones y el arranque con Vite y navegador real.
- `node scripts/migrate-inline-runtime-20743.mjs --extract-body-v20746` reproduce la extracción desde la copia exacta V20.7.45. No ejecutar el comando sobre la V20.7.46 ya migrada; `--verify` es de solo lectura y puede ejecutarse en cualquier momento.
- Nuevas pruebas usan las funciones reales de arranque y persistencia de Entrenamientos dentro de VM con almacenamiento simulado, comparando los resultados con las declaraciones clásicas y el catálogo JSON. Cubren arranque vacío, sesiones, asistentes, favoritos, borrados, histórico, planificación, estado compacto y corrupción sin escritura. No sustituyen la carga asíncrona en navegador. No se modifica el motor de entrenamientos ni se retira todavía el catálogo síncrono.
- Adaptadas las pruebas que comprobaban la ubicación histórica del registro PWA, el escritor del marcador y el enlace vídeo/scouting. Conservan sus comprobaciones sobre el código real y su referencia en HTML. Versiones del paquete, lock, manifiesto de retirada y caché coherentes.

## Validación

- Batería de arquitectura ejecutada sin dist: 850/873 pasan. Las 23 pruebas fallidas tienen exactamente los mismos nombres que en la V20.7.45 ejecutada en el mismo entorno sin dist. Pendiente `npm run test:foundation` con una compilación real; no se ha podido instalar Vite porque no hay acceso al registro npm.
- 42/42 pruebas de CAS, diario, compatibilidad y dos dispositivos simulados pasan.
- Seis pruebas nuevas pasan; auditoría de recursos y paridad exacta del JSON (846 registros) pasan.
- Chromium inicia, pero la navegación al servidor local está bloqueada por la configuración del entorno. No se ha validado la interfaz ni IndexedDB real en navegador en esta entrega.

## Instalación

Partir únicamente de la V20.7.45 validada. Copiar el ZIP incremental sobre la raíz del repositorio manteniendo rutas, en un solo commit si es posible. En caso de subida web, subir primero `scripts/`, `test-audit/`, `docs/migracion/`, y finalmente todos los archivos de raíz juntos. No borrar archivos. No subir el ZIP como archivo al repositorio.

Ejecutar el workflow de recuperación y luego el de publicación desde código fuente con `publicar=false`. Solo después de que ambos estén en verde, publicar y comprobar manualmente arranque móvil, modo partido, puntos/deshacer, guardado/recuperación, filtros, sesiones, asistentes, Live/Delay y sincronización. No usar la nueva compilación si falla alguna comprobación.

## Pendiente

- Paso 5B/5D: introducir una barrera de arranque explícita que garantice catálogo disponible antes de ejecutar la recuperación de sesiones y antes de habilitar los escritores; después validar carga diferida y fallback offline sin pérdidas. La paridad de datos se ha probado, no el nuevo arranque. Informes y vídeo no se migran en esta versión.
