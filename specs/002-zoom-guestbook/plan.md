# Plan Técnico 002 - Libro de Mensajes para Invitados de Zoom

## 1. Archivos y responsabilidades

| Archivo | Responsabilidad | Cubre |
|---|---|---|
| `src/logic/guestbookLogic.js` | Funciones puras de validación, normalización, formato de fecha local (`America/Bogota`), construcción de payload/respuesta y resolución de rutas `/mensajes` y `/recuerdos-zoom`. | RF-1, RF-2, RF-3, RF-5, RF-6, RNF-3 |
| `src/config/weddingData.js` | Configuración centralizada del libro de mensajes (`guestbookConfig`: textos UI, límites de caracteres, título de portada del librito). | RF-1, RF-6, RF-7 |
| `src/components/ZoomGuestbookPage.jsx` | Vista pública (`/mensajes`) con formulario elegante para invitados de Zoom, validación en línea, estado de envío, manejo de errores conservando el texto y confirmación visual. | RF-1, RF-2, RF-3, RF-4, RF-5, RNF-1, RNF-2 |
| `src/components/ZoomKeepsakeBookPage.jsx` | Vista privada (`/recuerdos-zoom`) que consulta los mensajes desde Google Apps Script, renderiza el librito de firmas (portada + tarjetas de dedicatorias) y dispara la exportación a PDF con estilos de impresión dedicados. | RF-6, RF-7, RNF-1, RNF-2 |
| `src/App.jsx` | Enrutamiento de nivel superior para delegar `/mensajes` a `ZoomGuestbookPage` y `/recuerdos-zoom` a `ZoomKeepsakeBookPage` sin alterar las rutas existentes (`/`, `/salon-*`, `/boda-*`, `/?tipo=virtual`). | RF-1, RF-6, RNF-3 |
| `src/index.css` | Reglas `@media print` y `@page` para maquetación del librito de firmas en PDF (portada en página 1, saltos limpios entre tarjetas, ocultamiento de controles UI y preservación de colores). | RF-7, RNF-2 |
| `docs/google-apps-script-guestbook.md` | Script listo para pegar en Google Apps Script (`doPost` con enrutamiento a pestaña `MensajesZoom` sin romper RSVP y `doGet` JSON para leer mensajes). | RF-2, RF-6, RNF-3 |
| `tests/guestbookLogic.test.js` | Pruebas unitarias con `node --test` para todas las funciones puras de `guestbookLogic.js`. | RF-2, RF-3, RF-5, RF-6, RNF-3 |

---

## 2. Firmas de funciones puras (`src/logic/guestbookLogic.js`)

```js
/**
 * Resuelve si la URL actual corresponde al formulario público (/mensajes),
 * a la vista privada de recuerdos (/recuerdos-zoom) o a la invitación principal.
 * @param {object|string|null|undefined} locationLike
 * @returns {'guestbook' | 'keepsake' | 'invitation'}
 */
export function resolveSpecialPageRoute(locationLike)

/**
 * Normaliza espacios en blanco (colapsa espacios múltiples y recorta extremos).
 * @param {string} value
 * @returns {string}
 */
export function normalizeGuestbookText(value)

/**
 * Formatea una fecha en zona horaria local America/Bogota (YYYY-MM-DD HH:mm:ss).
 * @param {Date|string|number} currentDate
 * @returns {string}
 */
export function formatBogotaTimestamp(currentDate)

/**
 * Valida y normaliza una dedicatoria de Zoom antes de enviarla.
 * @param {{ fullName?: string, message?: string }} payload
 * @param {Date|string|number} currentDate
 * @param {{ maxNameLength?: number, maxMessageLength?: number }} [limits]
 * @returns {{ isValid: boolean, errors: { fullName?: string, message?: string }, normalizedPayload: object | null }}
 */
export function validateGuestbookSubmission(payload, currentDate, limits)

/**
 * Normaliza y ordena cronológicamente los mensajes recibidos desde Google Sheets.
 * @param {unknown} rawResponse
 * @returns {Array<{ id: string, fullName: string, message: string, createdAt: string }>}
 */
export function parseGuestbookEntries(rawResponse)
```

---

## 3. Algoritmo en pseudocódigo

### Validación y envío de dedicatoria (`RF-2`, `RF-3`, `RF-4`, `RF-5`)
1. Al enviar el formulario en `/mensajes`, evitar doble envío si `isSubmitting` es `true`.
2. Invocar `validateGuestbookSubmission({ fullName, message }, new Date())`:
   - Normalizar `fullName` y `message` con `normalizeGuestbookText` (preservando saltos de línea simples en `message`).
   - Si `fullName.length < 2` -> error en `errors.fullName`.
   - Si `message.length < 3` -> error en `errors.message`.
   - Truncar o rechazar si supera `maxNameLength` (`80`) o `maxMessageLength` (`500`).
3. Si `!isValid`, mostrar errores por campo y detener.
4. Construir payload `{ action: 'zoom_message', fullName, message, createdAt: formatBogotaTimestamp(currentDate) }`.
5. Enviar `POST` al webhook de Apps Script (`weddingData.rsvp.googleAppsScriptWebhookUrl`).
   - Si responde error o falla la red: mostrar mensaje claro y **mantener intactos** `fullName` y `message` en el estado para reintentar (`RF-4`).
   - Si tiene éxito: mostrar tarjeta de confirmación elegante con opción de enviar otro mensaje.

### Consulta y exportación PDF en `/recuerdos-zoom` (`RF-6`, `RF-7`)
1. Al montar `ZoomKeepsakeBookPage`, hacer `GET` a `${webhookUrl}?action=zoom_messages`.
2. Parsear la respuesta con `parseGuestbookEntries(data)`.
3. Si el arreglo está vacío, mostrar estado vacío claro sin errores.
4. Renderizar:
   - Barra superior de acciones (oculta al imprimir): botón **"Descargar Librito en PDF"** (`window.print()`) y botón **"Actualizar mensajes"**.
   - **Portada del librito**: Monograma `V & R`, nombres `Valeria & Ramiro`, fecha de la boda, subtítulo *"Libro de Firmas y Deseos — Invitados Zoom"*, con estética dorada (`#9E7B3B`), tipografía caligráfica con `overflow: visible` y `line-height: 1.55`.
   - **Páginas de dedicatorias**: Tarjetas elegantes con la frase entre comillas y la firma del autor debajo, evitando cortes de tarjeta entre páginas (`break-inside: avoid`).

---

## 4. Decisiones técnicas y alternativas descartadas

1. **Generación de PDF nativo vía `@media print` + `window.print()`**:
   - *Justificación*: Cumple el Principio 1 de la Constitución (cero dependencias pesadas nuevas) y el Principio 7 (Zero Clipping Rule), ya que los navegadores modernos exportan texto vectorial real con las fuentes web `Great Vibes` y `Cormorant Garamond` sin recortes ni pixelación.
   - *Alternativa descartada*: `jspdf` + `html2canvas` (agrega ~300 KB+ al bundle, rasteriza fuentes caligráficas produciendo bordes borrosos y suele recortar ascendentes/descendentes en `Great Vibes`).
2. **Enrutamiento ligero en `App.jsx` + `resolveSpecialPageRoute`**:
   - *Justificación*: `vercel.json` ya redirige todas las rutas a `index.html`. Reutilizar el patrón de `resolveInvitationContext` evita instalar `react-router-dom`.
   - *Alternativa descartada*: Instalar `react-router-dom` (innecesario para 2 rutas adicionales).
3. **Reutilización del mismo Google Apps Script con campo `action: 'zoom_message'` y `doGet`**:
   - *Justificación*: Mantiene compatibilidad hacia atrás con el RSVP existente (si no viene `action`, sigue guardando en la hoja RSVP) y centraliza todo en el mismo Google Sheet.
   - *Alternativa descartada*: Crear un segundo proyecto de Apps Script separado o migrar a Firebase.

---

## 5. Estrategia de tests (`node --test`)
- `tests/guestbookLogic.test.js` cubrirá:
  - `resolveSpecialPageRoute` para `/mensajes`, `/recuerdos-zoom`, mayúsculas, trailing slash, hash `#/mensajes`, y rutas de invitación existentes (`/` y `/salon-2`). (**RF-1, RF-6, RNF-3**)
  - `validateGuestbookSubmission` con entradas válidas, vacías, solo espacios, longitudes máximas y normalización. (**RF-2, RF-3, RF-5**)
  - `formatBogotaTimestamp` verificando conversión exacta a `America/Bogota` (`UTC-5`). (**RF-2**)
  - `parseGuestbookEntries` con datos válidos, vacíos, nulos o corruptos. (**RF-6**)
- Verificación visual con **Chrome DevTools MCP** en `375 px` (móvil) y vista de impresión/PDF sin errores en consola.
