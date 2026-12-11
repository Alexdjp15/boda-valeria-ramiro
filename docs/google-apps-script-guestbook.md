# Google Apps Script — Libro de Mensajes Zoom (`MensajesZoom`)

Este script extiende el webhook actual de Google Apps Script para:
1. Seguir guardando las confirmaciones RSVP en la primera hoja sin ningún cambio.
2. Guardar las dedicatorias de Zoom (`action: "zoom_message"`) en una nueva pestaña llamada **`MensajesZoom`**.
3. Permitir que la vista privada `/recuerdos-zoom` lea las dedicatorias mediante `GET ?action=zoom_messages`.

## Pasos para actualizar en Google Sheets
1. Abre tu hoja de cálculo de Google Sheets y ve a **Extensiones > Apps Script**.
2. Reemplaza (o combina) el código `doPost` y agrega `doGet` con el siguiente bloque:

```javascript
const ZOOM_SHEET_NAME = 'MensajesZoom';

function getOrCreateZoomSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(ZOOM_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ZOOM_SHEET_NAME);
    sheet.appendRow(['Fecha (America/Bogota)', 'Nombre', 'Mensaje']);
  }
  return sheet;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (data.action === 'zoom_message') {
      const sheet = getOrCreateZoomSheet_();
      const createdAt =
        data.createdAt ||
        Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm:ss');
      const fullName = String(data.fullName || '').trim();
      const message = String(data.message || '').trim();

      if (!fullName || !message) {
        return ContentService.createTextOutput(
          JSON.stringify({ ok: false, error: 'Nombre y mensaje son obligatorios.' })
        ).setMimeType(ContentService.MimeType.JSON);
      }

      sheet.appendRow([createdAt, fullName, message]);
      return ContentService.createTextOutput(
        JSON.stringify({ ok: true })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // Flujo RSVP existente (compatibilidad intacta)
    const rsvpSheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    const nowBogota = Utilities.formatDate(
      new Date(),
      'America/Bogota',
      'yyyy-MM-dd HH:mm:ss'
    );
    rsvpSheet.appendRow([
      nowBogota,
      data.fullName || '',
      data.attendanceText || data.attending || '',
      data.guestCount ?? '',
      data.guestType || '',
      data.wishesMessage || ''
    ]);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : '';
  if (action !== 'zoom_messages') {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, status: 'ready' })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  const sheet = getOrCreateZoomSheet_();
  const rows = sheet.getDataRange().getValues();
  const messages = [];

  for (let i = 1; i < rows.length; i++) {
    const [createdAt, fullName, message] = rows[i];
    if (fullName && message) {
      messages.push({
        id: 'zoom-' + i,
        createdAt: String(createdAt || ''),
        fullName: String(fullName),
        message: String(message)
      });
    }
  }

  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, messages })
  ).setMimeType(ContentService.MimeType.JSON);
}
```

3. Haz clic en **Implementar > Administrar implementaciones > Editar (lápiz) > Nueva versión > Implementar** (con acceso **"Cualquier persona"**) para que los cambios queden activos en la misma URL del webhook.
