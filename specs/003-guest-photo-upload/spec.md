# Spec 003 - Subida de Fotos por Mesa (QR)
Estado: aprobada

## Contexto y objetivo
Los invitados presenciales de la boda desean compartir fotos espontáneas desde sus mesas escaneando un código QR. Esta funcionalidad habilita una vista directa de cámara y galería (`/fotos?mesa=X` o `?vista=fotos`) sin mostrar el sobre cerrado de la invitación, optimiza las imágenes en el dispositivo del invitado y las envía al servicio configurado de Google Apps Script etiquetadas con el número de mesa y nombre opcional.

## Usuarios / actores
- **Invitado en mesa**: Persona que escanea el código QR de su mesa (`Mesa 1` a `Mesa 8`) para tomar o subir fotos desde su celular.

## Historias de usuario
- **HU-1**: Como invitado en una mesa, quiero escanear el QR y ver directamente los botones de cámara y galería sin tener que abrir el sobre de la invitación.
- **HU-2**: Como invitado, quiero subir hasta 5 fotos a la vez desde mi galería o tomar una foto en el momento, opcionalmente con mi nombre, sabiendo cuándo terminó la subida.

## Requisitos funcionales (criterios de aceptación en notación EARS)
- **RF-1**: CUANDO un invitado abre `/fotos?mesa=X` o `?vista=fotos`, EL SISTEMA omite el sobre de invitación y muestra directamente la vista de subida de fotos con el encabezado *"Valeria & Ramiro"* y el badge *"Mesa {X} — Comparte tus recuerdos"*.
- **RF-2**: SI el parámetro `mesa` no está presente, no es entero o está fuera del rango `1..8`, ENTONCES EL SISTEMA asigna `1` por defecto.
- **RF-3**: CUANDO el invitado selecciona *"Tomar Foto"* o *"Subir de la Galería"*, EL SISTEMA permite capturar con la cámara o elegir hasta `5` imágenes al tiempo desde la galería (pudiendo repetir el envío cuantas veces desee), e informa claramente este límite por lote.
- **RF-7**: CUANDO el invitado desea subir un video largo, EL SISTEMA ofrece un botón dedicado *"Subir Video a Drive"* que abre la carpeta compartida de Google Drive configurada.
- **RF-4**: CUANDO se procesa cada imagen antes del envío, EL SISTEMA la redimensiona a un máximo de `1600 px` en su lado mayor con calidad JPEG `0.82` y construye el payload con mesa, nombre opcional, tipo MIME, nombre de archivo y contenido base64.
- **RF-5**: SI el usuario selecciona más de `5` fotos en un lote, ENTONCES EL SISTEMA limita el lote a las primeras `5` imágenes e informa claramente al invitado.
- **RF-6**: CUANDO el envío finaliza o falla, EL SISTEMA muestra el progreso y el resultado por lote sin bloquear futuros envíos.

## Requisitos no funcionales
- **RNF-1 (Diseño / Móvil)**: Sin desbordamiento horizontal en `375 px` de ancho.
- **RNF-2 (Tipografía)**: Uso de `.calligraphy-safe` sin recortes en *"Valeria & Ramiro"*.
- **RNF-3 (Routing)**: Reescritura SPA en `vercel.json` para soportar acceso directo a `/fotos?mesa=1` sin error 404.

## Criterios de finalización
- [x] Todos los `RF-x` de lógica cubiertos por tests unitarios en verde (`node --test`).
- [x] Vista `/fotos?mesa=3` verificada en Chrome DevTools sin errores de consola.
- [x] `npm run build` exitoso y commit local realizado sin `git push`.
