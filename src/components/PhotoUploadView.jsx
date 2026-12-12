import React from 'react';
import { Camera, Heart } from 'lucide-react';
import { weddingData } from '../config/weddingData.js';
import { parseTableNumber, resolveTableDriveUrl } from '../logic/photoLogic.js';

/**
 * QR Table Photo & Video Upload View (/fotos?mesa=X or ?vista=fotos).
 * Skips the invitation envelope and links guests directly to their table's Google Drive folder.
 */
export function PhotoUploadView() {
  const { couple, assets, photoUpload } = weddingData;
  const tableNumber = parseTableNumber(
    typeof window !== 'undefined' ? window.location : null
  );
  const driveUrl = resolveTableDriveUrl(tableNumber, photoUpload);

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
            Comparte tus{' '}
            <strong className="font-semibold text-[#3B3228]">
              fotos y videos
            </strong>{' '}
            de nuestra boda directamente en nuestra carpeta de Google Drive.
          </p>
        </header>

        <div className="space-y-4">
          <a
            href={driveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#9E7B3B] hover:bg-[#86662D] text-white font-sans text-xs font-semibold uppercase tracking-[0.16em] py-4 px-6 shadow-md transition-colors text-center"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>Subir Fotos y Videos a Drive</span>
          </a>

          <div className="rounded-2xl border border-[#E6D7B9] bg-[#F4EFE6]/70 px-4 py-3.5 text-center">
            <p className="font-sans text-xs text-[#6D5D4B] leading-relaxed">
              Al abrir Drive, toca el botón <strong className="text-[#3B3228]">“+”</strong> y
              elige <strong className="text-[#3B3228]">“Subir”</strong> para seleccionar tus
              fotos o videos desde tu cámara o galería.
            </p>
          </div>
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
