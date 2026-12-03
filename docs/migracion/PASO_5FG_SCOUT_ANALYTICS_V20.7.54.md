# V20.7.54 — estadísticas individuales y secuencias tácticas de Scouting

Base: ZIP completo V20.7.53. Se migran seis puntos de lectura a dos módulos TypeScript y un adaptador de compatibilidad instalado desde `src/vc2055-entry.ts`:

- `scout-player-statistics.ts`: plantilla actual e histórica, acciones de partido y en directo, métricas por fundamento, fórmulas compartidas con `statistical-rates.ts`.
- `scout-tactical-sequences.ts`: secuencias cerradas, K1/K2, distribución filtrada, perfiles de las seis rotaciones. Devuelve las referencias originales de acciones y rallies; no infiere ganador ni cambia cobertura histórica.
- `scout-analytics-runtime.ts`: puente de lectura sin almacenamiento ni suscripción. Los seis caminos clásicos permanecen como respaldo hasta verificar la web publicada. No se elimina todavía el código duplicado.

El hash de la V20.7.53 se reconstruye quitando exclusivamente los seis adaptadores exactos. El resto del motor nativo, sus escritores y su API de guardado permanecen idénticos. Las versiones del paquete, caché y las dos URLs de Scouting coinciden. El verificador histórico de scripts normaliza únicamente esas dos URLs y conserva la huella original del HTML.

Validación local (Node 22.16 con strip-types; TypeScript 5.8.3, configuración temporal sin vite/client y declaración de ImportMeta): 888/911 pruebas de arquitectura, frente a 883/906 en la base con exactamente las mismas 23 pruebas fallidas asociadas a dist ausente; 33/33 de CAS, diario y dos dispositivos; 5/5 nuevas pruebas (350 partidos sintéticos, ambos equipos, rutas de respaldo, referencias nativas, cobertura y hash); auditorías de recursos, catálogo, adaptadores y 60/64 scripts correctas. No se ha ejecutado Vite/Chromium ni se ha comparado con cambios posteriores de main. El bundle estable de dominio se regenera en el workflow oficial, no está regenerado en este ZIP fuente.

Instalación: sobre main actualizado y V20.7.53 validada, copiar el contenido del ZIP incremental dentro de la copia local con GitHub Desktop. Commit único. Ejecutar recuperación y publicación con publicar=false, comprobar ambas en verde antes de publicar. Probar estadísticas individuales, acciones en directo, distribución, perfiles de rotación, exportación PDF, vídeo asociado, anotación/deshacer, recuperación y sincronización. No borrar archivos.

Pendiente: desacoplar escritores, retirar los respaldos únicamente después de pruebas funcionales, unificar las políticas estadísticas deliberadamente, cerrar catálogo/entrenamientos y vídeo. Esta versión no añade un constructor nuevo de consultas ni reduce por sí sola el tamaño total de los scripts clásicos.
