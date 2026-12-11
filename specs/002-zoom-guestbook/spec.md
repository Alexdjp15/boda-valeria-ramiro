# Spec 002 - Libro de Mensajes para Invitados de Zoom
Estado: aprobada

## Contexto y objetivo
Los invitados que asistirán de forma virtual por Zoom desean dejar mensajes y dedicatorias para Valeria y Ramiro durante o alrededor de la boda. Esta funcionalidad habilita un enlace dedicado donde cada invitado pueda escribir su nombre y su mensaje, almacena las dedicatorias de forma centralizada mediante la hoja de cálculo existente y permite a los novios recopilarlas en un documento con estética acorde a la boda para conservarlo como recuerdo.

## Usuarios / actores
- **Invitado de Zoom**: Persona que recibe el enlace dedicado desde su celular o computador para enviar su nombre y mensaje de felicitación.
- **Novios / Organizador**: Quienes acceden a los mensajes recopilados y descargan el documento final formateado para guardarlo.

## Historias de usuario
- **HU-1**: Como invitado de Zoom, quiero abrir un enlace directo desde mi celular para escribir mi nombre y un mensaje bonito para los novios sin tener que confirmar asistencia presencial.
- **HU-2**: Como organizador o novio, quiero que los mensajes queden guardados automáticamente y poder descargarlos en un documento elegante con el nombre de cada persona para conservarlos de recuerdo.

## Definiciones
- **Dedicatoria**: Registro compuesto por la marca de fecha/hora local (`America/Bogota`), el nombre del invitado y el texto de su mensaje.
- **Enlace de mensajes**: Ruta dedicada de la invitación web enfocada únicamente en recibir dedicatorias de invitados virtuales.
- **Vista de recuerdos**: Ruta privada para los novios donde se visualizan todas las dedicatorias con la estética de la boda y se descarga el documento final.

## Requisitos funcionales (criterios de aceptación en notación EARS)
- **RF-1**: CUANDO un invitado accede al enlace de mensajes, EL SISTEMA muestra un formulario con campos obligatorios para el nombre completo y el mensaje de felicitación, manteniendo la identidad visual de la boda.
- **RF-2**: CUANDO un invitado envía el formulario con nombre y mensaje válidos, EL SISTEMA registra la dedicatoria con fecha y hora local (`America/Bogota`) en la pestaña dedicada de la hoja de cálculo existente y muestra una confirmación visual clara.
- **RF-3**: SI el invitado intenta enviar el formulario con el nombre vacío, el mensaje vacío o solo espacios en blanco, ENTONCES EL SISTEMA bloquea el envío e indica qué campo debe completar.
- **RF-4**: SI ocurre un fallo de red o del servicio de registro al enviar la dedicatoria, ENTONCES EL SISTEMA informa al usuario con un mensaje de error claro y conserva el texto escrito para reintentar sin perderlo.
- **RF-5**: EL SISTEMA aplica las reglas de normalización de espacios y longitud máxima segura en nombre y mensaje antes de enviar la dedicatoria.
- **RF-6**: CUANDO los novios acceden a la vista de recuerdos, EL SISTEMA consulta y presenta las dedicatorias registradas mostrando el nombre de cada autor y su mensaje con tipografía caligráfica y estética dorada acorde a la invitación.
- **RF-7**: CUANDO los novios solicitan la exportación desde la vista de recuerdos, EL SISTEMA genera un documento PDF en formato libro de firmas con portada de la boda, tipografía estilizada y cada mensaje acompañado del nombre de la persona.

## Requisitos no funcionales
- **RNF-1 (Diseño / Móvil)**: Tanto el enlace de mensajes como la vista de recuerdos deben visualizarse sin desbordamientos horizontales en pantallas móviles de `375 px` de ancho.
- **RNF-2 (Legibilidad tipográfica)**: Las tipografías caligráficas usadas en pantalla y en el documento deben renderizarse completas, sin recortes en ascendentes, descendentes ni extremos laterales.
- **RNF-3 (Compatibilidad)**: El nuevo registro de mensajes no debe alterar ni interrumpir el flujo actual de confirmación RSVP ni la pestaña existente de invitados.

## Casos límite
- Envío con caracteres especiales, emojis o saltos de línea en el mensaje.
- Doble clic rápido en el botón de envío (debe evitar envíos duplicados mientras la petición está en curso).
- Vista de recuerdos consultada cuando aún no hay mensajes registrados (debe mostrar un estado vacío claro).
- Nombres muy largos que podrían desbordar tarjetas o encabezados en móvil (`375 px`) o en el documento exportado.

## Fuera de alcance
- Autenticación con cuentas de usuario o contraseñas complejas para invitados.
- Moderación previa o aprobación manual antes de guardar un mensaje.
- Subida de fotografías, videos o notas de voz dentro del mensaje.

## Criterios de finalización
- [ ] Todos los `RF-x` de lógica cubiertos por tests unitarios en verde (`node --test`).
- [ ] Todos los `RF-x` y `RNF-x` de interfaz verificados con el MCP de Chrome DevTools (consola limpia + captura móvil `375 px`).
- [ ] `MEMORY.md` actualizado con las decisiones de esta especificación.

## Decisiones cerradas
- **Formato de exportación (`RF-7`)**: PDF estilo libro de firmas generado desde la vista privada en la web (sin exportación a Word `.docx` en esta iteración).
- **Rutas**: `/mensajes` para el enlace público de invitados de Zoom y `/recuerdos-zoom` para la vista privada de los novios.
