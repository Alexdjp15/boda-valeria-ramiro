# Plan Técnico 003 - Subida de Fotos por Mesa (QR)

## 1. Archivos y responsabilidades

| Archivo | Responsabilidad | Cubre |
|---|---|---|
| `src/logic/photoLogic.js` | Funciones puras: `isPhotoUploadRoute`, `parseTableNumber`, `calculateResizedDimensions`, `buildUploadPayload`, `limitPhotoBatch`. | RF-1, RF-2, RF-3, RF-4, RF-5 |
| `src/config/weddingData.js` | Configuración `photoUpload: { webhookUrl: 'PEGA_AQUI_TU_URL_DE_APPS_SCRIPT', maxBatchSize: 5 }`. | RF-3, RF-6 |
| `src/components/PhotoUploadView.jsx` | UI de captura/galería con fondo floral, `.calligraphy-safe`, badge de mesa, compresión en `<canvas>` (`1600px`, JPEG `0.82`), campo de nombre opcional y barra de estado de subida. | RF-1, RF-3, RF-4, RF-5, RF-6, RNF-1, RNF-2 |
| `src/App.jsx` | Detección de ruta `/fotos` o `?vista=fotos` mediante `isPhotoUploadRoute` para renderizar `PhotoUploadView`. | RF-1 |
| `vercel.json` | Verificación de rewrite SPA `/(.*) -> /index.html`. | RNF-3 |
| `tests/photoLogic.test.js` | Pruebas unitarias en `node --test` para todas las funciones puras de `photoLogic.js`. | RF-1 a RF-5 |
