# V20.7.27 · Primera migración de las pruebas que bloquean la limpieza histórica

**Base:** V20.7.26. **Objetivo:** poder retirar en el futuro los archivos antiguos sin perder pruebas de equivalencia ni recuperación.

## Lo que se ha conseguido

1. **Ensayo de retirada aislado:** se ha duplicado el árbol de desarrollo en una carpeta temporal y se han retirado **solo de esa copia** los **78 archivos históricos** todavía presentes. El árbol entregado no pierde ninguno.
2. **Bloqueo real descubierto:** antes de migrar pruebas, la ejecución de fundamentos en esa copia registró **699 pruebas superadas y 49 fallidas** (748 enumeradas). Las causas incluyen importaciones y lecturas de módulos históricos desde los tests, aunque la auditoría estática de recursos publicados ya no encontrara referencias activas.
3. **Nueve tests de análisis migrados:** los tests `vc20523` a `vc20531` ya importan los motores de normalización y búsqueda desde el **bundle activo 193** en lugar de las copias originales 189 y 190. El adaptador Node es no enumerable y no añade carga ni funciones al navegador.
4. **Verificación de origen sin duplicación:** los tests que necesitan comparar texto histórico extraen esas dos secciones del bundle canónico. Para evitar equivalencias falsas, comprueban los hashes **SHA-256 congelados** antes de aceptar cada sección.
5. **Prueba de eliminación efectiva:** las **51 pruebas de ese bloque pasan también en la copia aislada sin los archivos 189 y 190**, además de pasar con los originales presentes. Se han añadido tres tests nuevos para integridad, corrupción intencionada y exportaciones Node.
6. **Actualización de versiones y caché:** manifiesto, paquete, consulta de caché del bundle 193 y versión del Service Worker actualizados a V20.7.27.

## Qué se mantiene intacto

- Los **78 candidatos** de eliminación siguen en el paquete completo, así como los **23 candidatos que ya estaban ausentes**.
- No se modifica la escritura de puntos ni Deshacer, el diario IndexedDB, la nube Supabase, los datos locales o el vídeo guardado.
- `SOLO_CAMBIOS` contiene únicamente archivos nuevos y los modificados en esta entrega; **no incluye borrados ni el conjunto entero**.
- El ZIP `PUBLICACION_VITE` es un **despliegue completo alternativo**. No se mezclan sus ficheros con la versión clásica ni se suben al mismo tiempo que `SOLO_CAMBIOS`.

## Situación de la limpieza definitiva

La auditoría estática y la ejecución de pruebas contestan preguntas distintas:

| Comprobación | Resultado |
| --- | --- |
| Dependencias activas de los 78 archivos en recursos publicados | **0** detectadas por el inventario estático V20.7.26 |
| Archivos eliminados del proyecto real en esta versión | **0** |
| Archivos eliminados exclusivamente en la simulación descartable | **78** |
| Pruebas de análisis `vc20523` a `vc20531` sin originales 189/190 | **51/51** |
| Bloque de pruebas completo sin los 78 originales | **Todavía no superado** |

**No borres todavía los 78 archivos históricos.** Quedan tests de otros subsistemas que aún importan o leen copias antiguas y pruebas de recuperación que deben conservarse hasta su sustitución. Borrar archivos físicamente antes de remediar esos puntos impediría pasar los tests y dificultaría una vuelta atrás.

## Próximos pasos

1. Migrar por grupos las demás dependencias de tests a los recursos actuales, sin ocultar discrepancias. Repetir el mismo ensayo temporal después de cada grupo.
2. Obtener **0 fallos** con los 78 archivos retirados en el ensayo y comprobar la paridad funcional histórica.
3. Probar en PC y móvil reales: PWA sin conexión, apertura tras cierre, IndexedDB, recuperación, Punto/Deshacer, sincronización entre dispositivos Supabase, vídeo y barra lateral.
4. Con copia de seguridad verificable, preparar una versión que **sí retire** las fuentes redundantes del paquete completo y mida la reducción final en ficheros y tamaño.

**Avance global estimado:** **90 % completado / 10 % pendiente**. No sube de momento porque faltan las verificaciones reales y la retirada definitiva. El porcentaje es una estimación de trabajo, no una certificación funcional.
