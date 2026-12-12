import React, { useState, useRef } from 'react';
import {
  Camera,
  ImagePlus,
  Video,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Heart
} from 'lucide-react';
import { weddingData } from '../config/weddingData.js';
import {
  parseTableNumber,
  calculateResizedDimensions,
  limitPhotoBatch,
  buildUploadPayload
} from '../logic/photoLogic.js';

const MAX_IMAGE_SIDE_PX = 1600;
const JPEG_QUALITY = 0.82;

/**
 * Compresses an image File in a hidden canvas (max 1600px longest side, JPEG 0.82).
 * @param {File} file
 * @returns {Promise<string>} Data URL (image/jpeg)
 */
function compressImageToJpegDataUrl(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const { width, height } = calculateResizedDimensions(
          img.naturalWidth || img.width,
          img.naturalHeight || img.height,
          MAX_IMAGE_SIDE_PX
        );
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('No se pudo inicializar el lienzo de compresión.');
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`No se pudo leer la imagen ${file.name || ''}.`));
    };

    img.src = objectUrl;
  });
}

/**
 * QR Table Photo Upload View (/fotos?mesa=X or ?vista=fotos).
 * Skips the invitation envelope and shows direct camera & gallery upload controls.
 */
export function PhotoUploadView() {
  const { couple, assets, photoUpload } = weddingData;
  const tableNumber = parseTableNumber(
    typeof window !== 'undefined' ? window.location : null
  );

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const [guestName, setGuestName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleFilesSelected = async (event) => {
    const rawFiles = event.target.files;
    if (!rawFiles || rawFiles.length === 0 || isUploading) return;

    const maxBatch = photoUpload?.maxBatchSize || 5;
    const { accepted, wasTruncated, ignoredCount } = limitPhotoBatch(rawFiles, maxBatch);
    event.target.value = '';

    setErrorMessage('');
    setStatusMessage('');

    const webhookUrl = photoUpload?.webhookUrl || '';
    if (!webhookUrl || webhookUrl === 'PEGA_AQUI_TU_URL_DE_APPS_SCRIPT') {
      setErrorMessage(
        'Falta configurar la URL de Google Apps Script en weddingData.photoUpload.webhookUrl.'
      );
      return;
    }

    setIsUploading(true);
    setProgress({ current: 0, total: accepted.length });

    let uploadedCount = 0;
    try {
      for (let i = 0; i < accepted.length; i += 1) {
        const file = accepted[i];
        setProgress({ current: i + 1, total: accepted.length });

        const dataUrl = await compressImageToJpegDataUrl(file);
        const payload = buildUploadPayload({
          tableNumber,
          guestName,
          fileName: file.name,
          mimeType: 'image/jpeg',
          base64Data: dataUrl,
          currentDate: new Date()
        });

        const response = await fetch(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });

        if (response.type !== 'opaque' && !response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        uploadedCount += 1;
      }

      const extraNotice = wasTruncated
        ? ` (Se limitó el lote a ${maxBatch} fotos; ${ignoredCount} quedaron fuera).`
        : '';
      setStatusMessage(
        `¡Gracias! Se ${uploadedCount === 1 ? 'subió 1 foto' : `subieron ${uploadedCount} fotos`} desde la Mesa ${tableNumber}.${extraNotice}`
      );
    } catch (err) {
      const isImageError = err instanceof Error && err.message.startsWith('No se pudo');
      setErrorMessage(
        isImageError
          ? `${err.message} Intenta con otra foto o súbela directo a Drive.`
          : uploadedCount > 0
            ? `Se subieron ${uploadedCount} de ${accepted.length} fotos, pero ocurrió un error de conexión con las restantes. Intenta nuevamente.`
            : 'No se pudieron subir las fotos en este momento. Verifica tu conexión e intenta de nuevo.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#FAF7F2] text-[#3B3228] flex flex-col items-center justify-center px-4 py-10 sm:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20 bg-cover bg-center"
        style={{ backgroundImage: `url(${assets.floralBackgroundUrl})` }}
      />

      <div className="relative z-10 w-full max-w-md rounded-3xl bg-[#FAF7F2]/95 border border-[#D4B982] shadow-xl px-5 py-8 sm:px-8 sm:py-10 backdrop-blur-sm">
        <header className="text-center mb-6">
          <div className="inline-flex items-center justify-center rounded-full border border-[#D4B982] bg-[#F4EFE6] px-4 py-1.5 mb-3">
            <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E7B3B]">
              Mesa {tableNumber} — Comparte tus recuerdos
            </span>
          </div>

          <h1 className="calligraphy-safe text-4xl sm:text-5xl font-normal max-w-full break-words">
            Valeria &amp; Ramiro
          </h1>

          <p className="font-sans text-sm text-[#6D5D4B] mt-2 leading-relaxed">
            Toma una foto al instante o elige{' '}
            <strong className="font-semibold text-[#3B3228]">
              hasta {photoUpload?.maxBatchSize || 5} fotos al tiempo
            </strong>{' '}
            desde tu galería (puedes repetir las veces que quieras).
          </p>
        </header>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="photo-guest-name"
              className="block font-sans text-xs font-semibold uppercase tracking-[0.14em] text-[#6D5D4B] mb-1.5"
            >
              Tu nombre (opcional)
            </label>
            <input
              id="photo-guest-name"
              type="text"
              value={guestName}
              maxLength={60}
              disabled={isUploading}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Ej. Familia Rojas"
              className="w-full rounded-xl border border-[#D4B982] bg-white px-4 py-3 font-sans text-sm text-[#3B3228] placeholder:text-[#9E9183] focus:outline-none focus:ring-2 focus:ring-[#9E7B3B]/40 focus:border-[#9E7B3B] disabled:opacity-60"
            />
          </div>

          {/* Hidden file inputs */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFilesSelected}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />

          <div className="grid grid-cols-1 gap-3 pt-1">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => cameraInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#9E7B3B] hover:bg-[#86662D] disabled:opacity-60 disabled:cursor-not-allowed text-white font-sans text-xs font-semibold uppercase tracking-[0.16em] py-4 px-6 shadow-md transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span>Tomar Foto</span>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => galleryInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-[#9E7B3B] bg-white hover:bg-[#F4EFE6] disabled:opacity-60 disabled:cursor-not-allowed text-[#9E7B3B] font-sans text-xs font-semibold uppercase tracking-[0.16em] py-4 px-6 transition-colors"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Subir de la Galería (máx. {photoUpload?.maxBatchSize || 5})</span>
            </button>

            <div className="pt-2 border-t border-[#E6D7B9] text-center">
              <p className="font-sans text-xs text-[#6D5D4B] mb-2">
                ¿Grabaste un video largo? Súbelo directo a nuestra carpeta de Drive:
              </p>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => {
                  const driveUrl = photoUpload?.driveVideoFolderUrl || '';
                  if (!driveUrl.startsWith('http')) {
                    setErrorMessage(
                      'Falta configurar el enlace de Google Drive en weddingData.photoUpload.driveVideoFolderUrl.'
                    );
                    return;
                  }
                  setErrorMessage('');
                  window.open(driveUrl, '_blank', 'noopener,noreferrer');
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#D4B982] bg-[#F4EFE6] hover:bg-[#EAE0CE] disabled:opacity-60 text-[#3B3228] font-sans text-xs font-semibold uppercase tracking-[0.14em] py-3.5 px-6 transition-colors"
              >
                <Video className="w-4 h-4 text-[#9E7B3B]" />
                <span>Subir Video a Drive</span>
              </button>
            </div>
          </div>

          {isUploading && (
            <div
              aria-live="polite"
              className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#D4B982]/70 bg-[#F4EFE6] px-4 py-3.5 text-sm text-[#3B3228]"
            >
              <Loader2 className="w-4 h-4 animate-spin text-[#9E7B3B] shrink-0" />
              <span>
                Optimizando y subiendo foto {progress.current} de {progress.total}...
              </span>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-[#D4B982] bg-[#F4EFE6] px-4 py-3.5 text-sm text-[#3B3228]"
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#9E7B3B] shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-red-300 bg-red-50 px-4 py-3.5 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        <footer className="mt-7 pt-4 border-t border-[#E6D7B9] text-center">
          <p className="inline-flex items-center gap-1.5 font-serif italic text-sm text-[#7A6A58]">
            <Heart className="w-3.5 h-3.5 text-[#9E7B3B]" />
            <span>{couple.brideFullName} &amp; {couple.groomFullName}</span>
          </p>
        </footer>
      </div>
    </main>
  );
}
