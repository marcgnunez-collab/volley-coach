# V20.7.50 — Informes diferidos y fórmulas estadísticas comunes

## Base y alcance

Base: ZIP completo V20.7.49, declarado funcional por el usuario. No se ha contrastado la rama remota ni incluido posibles commits adicionales. No se eliminan archivos, ni se cambian datos del club, el esquema de IndexedDB, CAS, REC, Live, Delay o la configuración de Supabase.

### 5E: carga del informe en el momento de la exportación

- `src/reports/match-report-layout.mjs` sigue siendo la fuente de las dos plantillas y de sus 26 auxiliares.
- `vc20750-report-layout.mjs` es una copia reproducible, publicada por el filtro de recursos existente de Vite. El generador comprueba que coincide exactamente con la fuente.
- El arranque moderno instala `VC_REPORT_LOADER_20750` sin importar ni evaluar las plantillas. La primera llamada a cualquiera de las dos exportaciones asíncronas V7.5.7 espera el módulo antes de renderizar. El cargador deduplica solicitudes concurrentes, valida la API y permite reintentar. Se conserva el PDF clásico de respaldo y el indicador de progreso se restablece si falla.
- El módulo se incluye en la precarga del service worker para preservar la disponibilidad sin conexión en lo posible. Por eso el ahorro de descarga inicial depende del estado de la PWA: no se afirma que la transferencia total se reduzca. Tampoco se modifica la disponibilidad de las bibliotecas PDF externas.
- El bloque generado clásico sigue existiendo para despliegues no Vite. Los dos informes y sus resultados no se han rediseñado. No se ha migrado el resto del motor PDF o el reproductor de vídeo.

### 5F: base del motor estadístico

`src/domain/statistical-rates.ts` proporciona porcentajes enteros, porcentajes con un decimal y eficacia de ataque. Los cuatro consumidores existentes (`statistics`, `live-statistics`, `player-boxscore`, `analysis-operations`) reutilizan esas funciones conservando exactamente las operaciones y el redondeo previos.

Las políticas de selección de datos aún no se unifican: el dominio histórico puede contar ataques no valorados; Live y la hoja por jugadores excluyen códigos no válidos; el análisis táctico usa contactos valorados y un decimal. Sin intentos, el resultado continúa siendo `null`. Los cálculos de los informes clásicos conservan sus fórmulas actuales. No se han modificado resultados históricos ni se afirma compatibilidad estadística definitiva con DataVolley.

### Validación local

- Node 22.16.0 y TypeScript 5.8.3 disponible globalmente (el proyecto CI usa Node 24 y TypeScript bloqueado 5.9.3). Chequeo completo de los tipos de `src` con declaración auxiliar de `ImportMeta.env` porque no se pudo instalar Vite.
- 33 pruebas focalizadas, incluidas 8 nuevas, correctas. Las pruebas ejercitan las dos exportaciones reales con dependencias PDF simuladas, carga real del módulo ESM mediante URL local en Node, reintentos, concurrencia, respaldo, y los cálculos de los cuatro consumidores con un partido sintético.
- 42/42 pruebas del diario, CAS y dos dispositivos simulados.
- Auditoría de recursos, generación exacta de adaptadores, integridad de catálogo y de los 64 scripts: correctas.
- Batería de arquitectura ejecutada sin regenerar Vite: 871/894; las 23 pruebas pendientes tienen exactamente los mismos nombres que las 23 pendientes en la base V20.7.49 (863/886). No constituyen una validación de la compilación.
- Las comprobaciones de huellas nativas reconstruyen la versión histórica retirando solo el adaptador PDF delimitado y las dos líneas `await`. Se conserva la comparación contra los hashes históricos. La prueba de HTML revierte exclusivamente las dos revisiones de URL actualizadas para comparar su hash original.
- No se ha podido instalar el Vite fijado en el lockfile ni ejecutar su compilación completa o un navegador real. No publicar sin los dos workflows de CI en verde.

## Instalación

Con GitHub Desktop, seleccionar `main`, Fetch/Pull origin, descomprimir el ZIP SOLO CAMBIOS y copiar su contenido (no su carpeta contenedora) en la raíz local del repositorio. Revisar la lista de cambios, incluyendo las carpetas `src`, `scripts`, `docs` y `test-audit`, y confirmar todos en un único commit: `V20.7.50 - Informes diferidos y estadisticas comunes`. Push origin. No borrar archivos, ni copiar el ZIP completo sobre el repositorio.

Verificar `Recuperación y navegador real` en el último commit y ejecutar `Volley Coach Vite - publicar desde el código fuente` con `origen=main` y `publicar=false`. Si todo pasa, publicar y comprobar manualmente la hoja estadística y el PDF de análisis de un partido de prueba, el segundo uso, y el caso de fallo de conexión; comparar estadísticas, anotar/deshacer, reabrir el partido, y verificar sincronización y vídeo.

## Pendiente

Separar selección/denominadores de todas las pantallas estadísticas, probar con partidos de referencia, integrar el resto de informes y el vídeo, desacoplar el catálogo de entrenamientos y el núcleo de Scouting. La arquitectura todavía no está finalizada.
