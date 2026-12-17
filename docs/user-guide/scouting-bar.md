# VC1 · Del acta al primer rally

V21.23.8 · Manual profesional DV4, §§4.2 a 4.5.2 y 4.7. Las capturas son de la aplicación compilada con plantillas de prueba. En Partido, abre la vista de vídeo y selecciona **Scouting DV4**. El vídeo conserva su espacio debajo del marcador y los códigos quedan a la derecha.

![Vista completa de Scouting DV4](images/vc1-scouting-21238.png)

## 1. Rellena la ficha y revisa las dos convocatorias

En **Nuevo partido**, comprueba el club activo. Escribe el nombre del rival o selecciónalo con **…**. Puedes elegir los colores de camiseta, añadir entrenadores, árbitros, sede y comentarios. El reglamento se anota en la ficha. Las reglas de puntuación del motor siguen siendo las del partido. **Editar acta manual** permite anotar resultados de referencia por set sin adjudicar puntos.

![Ficha de partido](images/vc1-notes-21238.png)

Pulsa **Aceptar** para crear el partido. La lista se abre automáticamente. Selecciona una fila, modifica el formulario y pulsa **Aplicar**. Para convocar a otro jugador usa **Añadir**, introduce dorsal y nombre y pulsa **Aplicar**. Comprueba los dos equipos con **Local** y **Visitante**. Las columnas S1–S5 indican la posición inicial registrada y el asterisco indica una entrada por cambio cuando puede identificarse.

![Convocatoria de un equipo de prueba](images/vc1-roster-21238.png)

* Para quitar a varios jugadores selecciona sus filas con Ctrl o Cmd y pulsa **Quitar de la lista**. Se conserva la ficha del club. Retira antes de pista a los titulares.
* **Aceptar** guarda la convocatoria. **Cancelar** descarta los cambios pendientes de la lista y mantiene el partido creado.
* **Actualizar base de datos** requiere confirmación. Úsalo antes del primer rally si necesitas incorporar nuevos jugadores propios al club. La actualización explícita se conserva aunque luego canceles la convocatoria.
* Para volver a estas ventanas pulsa Esc desde la barra y escribe `NOTES`, `LIST` o `aLIST`. La ficha de un partido cerrado o importado no se modifica desde aquí.

## 2. Coloca los dos sextetos

![Antes de introducir el sexteto](images/vc1-empty-21238.png)

Pulsa **Alineación** o escribe `FORM` en la ventana de comandos. Selecciona un jugador para ocupar la primera posición libre o arrástralo a su casilla. Las listas muestran P1–P6. En la pista también puedes teclear un dorsal, pasar a otra posición con las flechas y liberar una casilla con Supr. Usa Espacio sobre un jugador ya asignado o pulsa su casilla para indicar el colocador. Las flechas curvas giran el sexteto.

![Dos listas y pista para los titulares](images/vc1-lineup-21238.png)

Confirma las rotaciones y el líbero. **Modo clásico** mantiene las mismas asignaciones en los campos originales y permite escribir un rival sin ficha previa. Guarda la alineación. El colocador se distingue por los colores invertidos. El círculo del saque, C, T, P y las flechas de rotación actúan sobre el equipo correspondiente. Los cambios y los tiempos se confirman en sus ventanas.

![Pista con el saque y los dos colocadores](images/vc1-active-21238.png)

## 3. Introduce una secuencia y completa un ataque

Escribe un contacto sin espacios. Separa los contactos con un espacio. **Intro** registra los contactos sin adjudicar punto. La flecha de la izquierda sube o baja la barra. El botón de dos ventanas la desacopla. Arrastra la flecha para colocar la barra flotante o muévela con las teclas de dirección. Vuelve a pulsar el botón de dos ventanas para acoplarla.

1. Con el dorsal 5 en pista, escribe `5#27`. Sitúa el cursor en ese contacto y pulsa **Ctrl + Espacio** o el botón derecho.
2. Pulsa **H**, **0**, **X**. Se prepara un remate fuerte, sin bloqueo y directo al suelo. El 4 significa hueco en el bloqueo. Esc cierra sin aplicar. Puedes elegir las opciones con el ratón.
3. Comprueba el sufijo rojo y pulsa Intro. El código guardado es `*05AH#~~~27~H0X`. Revisa la lista y usa **Pts** del equipo ganador para cerrar el rally.

![Extensiones de ataque](images/vc1-quick-21238.png)

![Extensión roja en la barra nativa](images/vc1-red-21238.png)

La prueba de recuperación usa `10.5/ 2#37H0X` con el 10 rival al saque, el 5 local en recepción y el atacante local 2. La abreviatura del primer par solo se interpreta al inicio si la alineación identifica al sacador y al receptor. Puedes sustituir el 2 por el 12 de la captura del manual si está convocado y en pista. Ante un error de validación corrige la línea. Si se interrumpe una escritura revisa qué quedó registrado antes de repetirla.

## 4. Corrige un contacto sin alterar el punto

Entra con **Re Pág** y desplázate con las flechas, Re Pág y Av Pág. **Buscar** o Ctrl + R enfoca los filtros. **Detalles** alterna la información adicional. **Pista** muestra la rotación inicial de ese rally y las coordenadas observadas. Las líneas amarillas de alineación y tanteo son informativas. El contador solo incluye los contactos deportivos.

![Lista y rotación del contacto seleccionado](images/vc1-codes-21238.png)

| Columna | Lectura |
| --- | --- |
| ps | En un ataque ganador, s indica recuperación de saque y p indica punto con saque propio. |
| rd | r tras recepción y d tras defensa, si consta la acción anterior del mismo equipo. |
| S, *z, az | Set y zonas de los colocadores local y visitante. |
| Timecode, F | Tiempo de vídeo. El punto indica una marca local y el asterisco una referencia DVW sin vincular. |
| Tiempo | Tiempo transcurrido del scouting. Un guion indica que falta el dato. |

En un rally cerrado usa Intro o doble clic para modificar, o Insert para insertar antes. Pulsa **Modificar con asistente** o **Insertar con asistente**. En **Modo clásico** puedes escribir el código. Aceptar devuelve el resultado al borrador. Para insertar, pulsa además **Insertar antes** o **Añadir al final**. **Guardar y recalcular** confirma la edición histórica. **Actualizar** vuelve a leer los datos y **Verificar** abre la revisión del partido.

![Asistente de edición con grupos de código y pista](images/vc1-wizard-21238.png)

Para una acción existente abre **Zonas**. Marca origen y destino, y usa Ctrl + clic para el desvío de un ataque. En otros fundamentos marca el contacto. Aplica las coordenadas al borrador y confirma. Para un contacto recién añadido guarda primero la inserción y vuelve a abrirlo. Esc en la lista devuelve el foco a la barra.

## Alcance de la comprobación

Las ventanas están adaptadas al navegador. El buscador está integrado, el equipo local depende del club activo y la edición precisa se realiza en Zonas. La corrección de un contacto cerrado usa el editor histórico. La flecha Deshacer de la barra quita el último texto pendiente o delega en el deshacer de VC1. Está pendiente reproducir la recuperación del último código confirmado en la barra. La verificación paso a paso, la normalización de todas las variantes y el intercambio íntegro DVW siguen abiertos. La prueba local de recarga no certifica la sincronización entre dispositivos.
