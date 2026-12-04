# V20.7.60 · Normalización de Scouting y clasificación del diario

Base: V20.7.59 completa, incluyendo la corrección de los dos módulos de consultas tácticas.

## Alcance

- `src/domain/scout-record-normalization.ts` concentra la normalización histórica de partidos, sets y rallies, la preparación de eventos y rallies abiertos, el resumen de mutaciones del diario, la clasificación acción/operación crítica y la lectura del máximo tiempo registrado.
- `scout-record-normalization-runtime.ts` instala una interfaz inmutable con siete operaciones. El código clásico conserva el arranque alternativo hasta comprobar su retirada en Vite real. Las llamadas a relojes y normalizadores existentes no se repiten si una operación falla.
- El comparador de checkpoint es compartido por los dos clasificadores. No se altera la política de guardado, temporizadores, escritor del marcador, transacciones IndexedDB, CAS ni vídeo.
- La prueba de integridad elimina exclusivamente los siete adaptadores exactos y verifica el digest anterior. No se cambia el digest histórico del escritor.

## Instalación

Aplicar el ZIP incremental sobre V20.7.59 validada. Incluye también los dos módulos de consultas tácticas de la corrección anterior, sin modificaciones, por seguridad. No borrar archivos ni datos locales. Ejecutar ambos workflows y comprobar en un partido de prueba anotación, Deshacer, guardar y reabrir, y Live/Delay antes de usarlo en competición.

## Validación local

Cinco pruebas nuevas, con 500 registros sintéticos congelados, comparando las siete rutas con la implementación clásica, incluido orden de callbacks, campos históricos, vídeo antes/después de su inicialización, fallback de arranque y ausencia de reintentos de normalización. TypeScript comprobado con compilador local y una declaración temporal de `ImportMeta.env` (no se distribuye). Node 22 con strip-types; el proyecto requiere Node >=24. La instalación offline de Vite 8.3.8 no está disponible en este entorno. No se ha compilado Vite ni comprobado Chromium real. No se ha contrastado la rama remota.

## Pendiente

Consolidación de Entrenamientos y Vídeo, retirada verificada de los fallbacks y dependencias globales, y auditoría final de arquitectura. No confundir migración de funciones con eliminación completa del código clásico.
