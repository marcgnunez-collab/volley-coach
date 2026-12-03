# V20.7.53 — Resumen de partido de Scouting en TypeScript

Base: ZIP completo V20.7.52. El resumen de partido que utiliza `scoutAnalysis` delega ahora en `src/domain/scout-match-summary.ts` mediante un puente de solo lectura instalado en el punto de entrada TypeScript. El recorrido calcula los totales de side-out y break-point, las seis rotaciones de cada equipo y las acciones por fundamento. No modifica el partido ni crea una segunda copia del estado. Los arrays contienen las referencias originales de rallies y acciones.

## Compatibilidad

- El denominador histórico incluye rallies con equipo al saque conocido aunque no se conozca el ganador.
- Se conservan las comparaciones estrictas de rotación y la rotación rival 1 cuando el dato anterior era falsy.
- Se preservan acciones sin valoración, porcentajes nulos cuando no hay muestra y el orden de los datos.
- El cálculo clásico permanece de respaldo ante ausencia o fallo del puente. El módulo se activa en la compilación Vite nueva; el artefacto ESM clásico de la versión base no se ha regenerado localmente.
- No se cambia el registro ni deshacer de puntos, las escrituras locales, CAS, REC ni los consumidores del resumen.

## Pruebas

- 4 nuevas pruebas, incluidas 400 muestras sintéticas, identidad de referencias, entradas congeladas, listas dispersas y respaldo ante fallo.
- 9/9 pruebas focalizadas (incluida la reconstrucción del núcleo histórico).
- 883/906 pruebas generales con Node 22 y `--experimental-strip-types`. Las mismas 23 pruebas dependientes de `dist` fallan en la base sin compilación. No se modifican los hashes históricos de protección.
- 33/33 pruebas CAS, diario y dos dispositivos (los tres archivos de test específicos).
- Comprobación local de tipos con declaración provisional de `ImportMeta.env`, auditorías de recursos, catálogo, adaptadores y extracción de scripts correctas.

## Validación de publicación

Copiar el contenido de SOLO CAMBIOS al repositorio actualizado, revisar rutas y modificaciones, hacer un solo commit y push. Ejecutar Recuperación y navegador real y el workflow Vite con `publicar=false`. No publicar antes de que ambos estén en verde. Después comprobar Resumen de partido, rotaciones, PDF, anotación/deshacer, REC y sincronización. No eliminar archivos antiguos.

Pendiente: compilar con las dependencias y versión de Node requeridas por el proyecto y probar en navegador; comprobar contra el repositorio remoto; retirar respaldos tras la validación real. Esta migración no completa la arquitectura 5G ni unifica todavía todas las políticas estadísticas.
