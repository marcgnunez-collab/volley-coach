# VC1 · Asistente de códigos de scouting

Guía de uso incremental — V21.23.0. Pendiente de validación completa de la versión y comprobación en partido real.

## Abrir el asistente

1. Abre un scouting editable con un set y un rally activos.
2. En la consola de scouting o del vídeo, introduce un código simple completo, por ejemplo `a07AH#41B`.
3. Pulsa **Ctrl + Espacio** o el botón **Extensiones**.

## Interpretar los campos

- **Principal:** equipo (`*` local, `a` visitante), dorsal, fundamento, tipo de balón y evaluación.
- **Avanzado:** combinación, jugador objetivo, zona de origen, zona de destino y subzona cuando están presentes. Esta ventana muestra estos campos; no los modifica.
- **Extendido:** selecciona las opciones de golpe, jugadores implicados y código especial compatibles con el fundamento y la evaluación.
- **Personalizado:** introduce hasta cinco letras o números, según la codificación admitida.

Las listas nativas permiten seleccionar con el ratón o con las flechas del teclado. El borrador se valida mediante el parser existente. Los marcadores `~` representan posiciones no especificadas en esta codificación posicional. No todos los fundamentos admiten las mismas extensiones.

Ejemplo: con `a07AH#41B`, selecciona `H` (remate fuerte), `2` (dos bloqueadores), `X` (directo al suelo) y `WH12` como etiqueta personalizada. La vista previa muestra `a07AH#~~~41BH2XWH12`.

## Aplicar o cancelar

- **Aplicar al borrador** sustituye únicamente el contenido del campo original si el parser y el contexto lo permiten. No registra contactos ni adjudica puntos.
- **Cancelar** cierra la ventana y devuelve el foco al campo sin aplicar los cambios. Escape utiliza el cierre nativo del diálogo.
- Si el contexto cambia, vuelve a abrir el asistente desde el borrador actual. Los compuestos y atajos de catálogo no se editan aquí; usa su flujo original.

La verificación, edición histórica, normalización, registro de contactos y cierre de rally son operaciones distintas. Esta sección se integrará en el manual completo de VC1 después de validar sus flujos reales. No certifica equivalencia completa con Data Volley 4.

Referencia de diseño y función: manual profesional Data Volley 4, §4.1.3–4.1.4 y §4.7, págs. 58–59 y 73–74; diseño de ventanas §4.5.2, págs. 68–70. [Diseño editable VC1](https://www.figma.com/design/DYCzk6uu7R2XLPY7i0CSUm?node-id=7-106).
