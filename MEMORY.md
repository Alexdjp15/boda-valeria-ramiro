# MEMORY.md - Boda Valeria & Ramiro
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

## Estado actual
- **Spec 001 completada y verificada** (`specs/001-wedding-invitation-valeria-ramiro/spec.md`, `9/9` tareas).
- **Spec 002 completada y verificada (`5/5` tareas)** (`specs/002-zoom-guestbook/spec.md`):
  * `/mensajes` (`ZoomGuestbookPage.jsx`): formulario para invitados de Zoom con validación, normalización, marca horaria `America/Bogota` y preservación de texto ante error de red.
  * `/recuerdos-zoom` (`ZoomKeepsakeBookPage.jsx`): vista privada tipo libro de firmas (portada + tarjetas) con exportación PDF nativa (`@media print` + `window.print()`) sin recorte caligráfico.
  * Script Apps Script documentado en `docs/google-apps-script-guestbook.md` (`doPost` con pestaña `MensajesZoom` + `doGet` JSON; pendiente que el usuario lo pegue y publique nueva versión en su Google Sheet).
- **Spec 003 completada y verificada (`4/4` tareas)** (`specs/003-guest-photo-upload/spec.md`):
  * `/fotos?mesa=1..8` / `?vista=fotos` (`PhotoUploadView.jsx`): omite el sobre y muestra cámara + galería (hasta 5 fotos al tiempo, compresión `<canvas>` `1600px` JPEG `0.82`) + botón **"Subir Video a Drive"** (`driveVideoFolderUrl`), con lógica pura en `src/logic/photoLogic.js` y envío `POST` con `mode: 'no-cors'` hacia Apps Script (evita bloqueo CORS/redirect en Safari iOS).
  * `weddingData.photoUpload` configurado con `webhookUrl`, `driveVideoFolderUrl` y `maxBatchSize: 5`.
- **Tests unitarios (`node --test`)**: `35/35` pruebas en verde (`0` fallos).
- **Build de producción (`npm run build`)**: Compilación limpia (`0` errores).
- **Build de producción (`npm run build`)**: Compilación limpia con Vite v5.4.21 (`0` errores).
- **Enrutamiento universal y cupos asignados (`RF-8`)**:
  * Función pura `resolveInvitationContext` soporta rutas de pathname (`/salon-1..3`, `/boda-1..4`), hash (`/#/salon-2`) y query params (`?cupos=X`, `?tipo=salon`), con precedencia de ruta, insensibilidad a mayúsculas y normalización defensiva (1..3 para salón, 1..4 para boda, por defecto 1 en `/`).
  * `RsvpRestaurantModal` renderiza barra interactiva con botones táctiles `[ 1 ] [ 2 ] ...` bajo *"Total de personas que asistirán"*, resaltando selección en `#9E7B3B`.
  * Si el invitado marca *"No podré asistir"*, la barra se oculta y envía `0` asistentes; si vuelve a *"Sí, asistiré"*, reaparece restablecida en `1`.
- **Modalidades por URL y verificación móvil (`375x812 px` en Chrome DevTools)**:
  * Presencial completa (`/`, `/boda-1..4`): Salón + Punta Brava, Cronograma, Vestimenta y RSVP con 1 a 4 cupos táctiles (`guestType: 'Presencial'`); tarjetas de 1-2 cupos confirman hasta `6 de Diciembre de 2026` y las de 3-4 cupos hasta `16 de Noviembre de 2026`.
  * Solo Salón (`/salon-1..3`): Salón del Reino con 1 a 3 cupos táctiles (`guestType: 'Salón del Reino'`), ocultando recepción, cronograma y vestimenta; 1-2 cupos confirman hasta `6 de Diciembre de 2026` y 3 cupos hasta `16 de Noviembre de 2026`.
  * Virtual Zoom (`/?tipo=virtual` | `?mode=zoom`): subtítulo *"Transmisión en vivo desde Zoom"*, tarjeta Zoom sin horario repetido `4:30 - 6:15`, sin vestimenta ni sección RSVP físico.
  * Cero (`0`) errores en consola y ancho móvil exacto (`scrollWidth === 375`).

## Decisiones arquitectónicas
- **Configuración centralizada (`src/config/weddingData.js`)**: Lugares, horarios, webhook Google Sheets, WhatsApp y canciones sin UI flotante.
- **Lógica de negocio pura (`src/logic/weddingLogic.js`)**: `resolveInvitationContext`, `validateRsvpSubmission`, `calculateCountdown`, `calculateScratchPercentage` y utilidades Zoom aisladas y cubiertas al 100% con tests unitarios independientes del DOM.
