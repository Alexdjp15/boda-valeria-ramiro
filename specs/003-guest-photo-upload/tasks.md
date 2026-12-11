# Tareas 003 - Subida de Fotos por Mesa (QR)

- [x] **T1. Implementar lógica pura (`src/logic/photoLogic.js`) con TDD (`tests/photoLogic.test.js`).** Cubre: RF-1, RF-2, RF-3, RF-4, RF-5 — Hecho cuando: `node --test` falle primero en rojo y luego pase en verde.
- [x] **T2. Agregar `photoUpload` en `src/config/weddingData.js` y verificar `vercel.json`.** Cubre: RF-3, RF-6, RNF-3 — Hecho cuando: `weddingData.photoUpload` y `vercel.json` estén listos.
- [x] **T3. Crear `src/components/PhotoUploadView.jsx` e integrarlo en `src/App.jsx`.** Cubre: RF-1 a RF-6, RNF-1, RNF-2 — Hecho cuando: `/fotos?mesa=3` renderice sin errores ni desbordamientos en Chrome DevTools.
- [x] **T4. Ejecutar `npm test`, `npm run build`, actualizar `MEMORY.md` y realizar commit local sin `git push`.** Cubre: todos — Hecho cuando: pruebas y build pasen en verde y el commit quede en `main`.
