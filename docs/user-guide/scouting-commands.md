# VC1 · Ventana de comandos

V21.23.7 · Manual profesional DV4, §4.6, páginas 71–73

## Dar una orden sin perder el código

1. Abre un partido en Scouting DV4. Desde la lista de códigos pulsa **Esc** para volver al campo de código. Si el cursor ya está en el campo, **Esc** abre los mandos. En pantalla completa el navegador puede reservar Esc. Usa **Ctrl + Mayús + Espacio** o el menú **Scouting → Teclado y mandos DV**.
2. Escribe una orden. El sufijo sugerido queda seleccionado y puedes sustituirlo al seguir escribiendo. **S** asigna el primer saque propio. Para pausar escribe **STOP** completo.
3. Pulsa **↓** o abre el desplegable. Usa **↑** y **↓** para desplazarte y **Enter** para pasar la opción al campo. Completa los dorsales si procede. Con la lista cerrada, **Enter** o **Aceptar** ejecuta la orden o prepara su editor.
4. **Esc** cierra primero la lista y después la ventana. **Cancelar** cierra la ventana. El borrador de contactos se conserva. Si cambia el partido durante la entrada, cierra y vuelve a abrir los mandos.

![Lista de comandos con LIST seleccionado](images/vc1-comandos.png)

## Órdenes disponibles

El prefijo **a** identifica al rival. Se admiten mayúsculas y minúsculas. Introduce las órdenes en la ventana de mandos, separadas de los contactos del rally.

| Entrada | Qué hace en VC1 |
| --- | --- |
| NOTES | Abre la nota táctica del partido en el editor de eventos. Confirma ahí para guardarla. |
| LIST · aLIST | Abre Control de partido, enfoca al equipo elegido y muestra sus posiciones iniciales guardadas por set. Un guion indica que falta la posición. |
| LINEUP | Abre la alineación original para revisarla y guardarla. |
| INV · ROT | INV intercambia los equipos en pantalla. ROT alterna la pista horizontal y vertical. Se mantienen los dorsales, el tanteo y el equipo que saca. |
| UPDATE | Refresca la visualización con el registro activo. Guarda antes las ediciones de contactos. |
| VER | Abre la verificación de rallies en modo de lectura. |
| REPORT · REPORT2 | Abre la vista de impresión del partido o selecciona solo el set indicado, del 1 al 5, si existe. Revisa la vista previa antes de imprimir. |
| STOP | Pausa el reloj de scouting. Repite la orden para reanudarlo. La grabación de vídeo es independiente. |
| END | Pide confirmación para guardar y salir. El partido queda abierto en el archivo y se puede recuperar. |
| P5 · aP10 | Identifica al colocador por su dorsal en pista. Actualiza la rotación correspondiente y registra el evento. No cambia los contactos anteriores. |
| S · aS | Fija el saque inicial propio o rival antes del primer rally del set. La pelota blanca marca P1 del equipo al saque. |
| T · aT | Prepara el tiempo muerto propio o rival. Confirma en el editor de eventos. |
| C6.7 · aC3.8 | Prepara el cambio del primer dorsal por el segundo. Comprueba el equipo y pulsa **Registrar cambio**. |

## Cerrar un cambio

Tras registrar **C6.7**, escribe **C7.**. Si la pareja sigue siendo inequívoca en el mismo set y equipo, VC1 sugiere **6**. Puedes sustituirlo o aceptar, revisar el resumen y registrar. La sugerencia usa el historial guardado y exige un jugador disponible. Comprueba manualmente la legalidad del cambio según la competición.

![Sugerencia del dorsal 6 tras escribir C7.](images/vc1-retorno.png)

## Diferencias pendientes de validar o completar

* NOTES conserva notas como eventos. Falta la ficha editable de datos generales con apertura automática al comenzar. LIST y aLIST permiten consultar posiciones. La edición de plantillas sigue en sus herramientas habituales. La plantilla rival puede ser incompleta.
* La orientación se mantiene durante la sesión del partido y se alterna entre sets. En el desempate usa INV al cambiar de campo. Se debe comprobar la correspondencia de las teclas de punto izquierda y derecha en el §4.8.
* UPDATE no guarda borradores. VER no corrige automáticamente. Los cambios de colocador se conservan como eventos. Queda pendiente su representación como líneas de la lista de códigos y la solicitud de colocador tras un doble cambio.
* Los tiempos y cambios requieren una segunda confirmación. **C6.7 3.2** se rechaza sin registrar ninguna de las dos operaciones. El §4.9 cubrirá los cambios dobles. END usa el archivo de VC1, sin el diálogo de nombre de fichero con prefijo & de DV4.
* Las capturas son de Chromium con datos de prueba. [Vista móvil de 390 píxeles](images/vc1-comandos-movil.png).
