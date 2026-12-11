import React, { useState, useEffect, useCallback } from 'react';
import { Download, RefreshCw, BookOpen, AlertCircle } from 'lucide-react';
import { weddingData } from '../config/weddingData.js';
import { parseGuestbookEntries } from '../logic/guestbookLogic.js';

/**
 * Private Keepsake Book Page (/recuerdos-zoom).
 * Loads Zoom guestbook messages from Google Sheets and renders a printable PDF booklet.
 */
export function ZoomKeepsakeBookPage() {
  const { couple, eventDate, assets, rsvp, guestbookConfig } = weddingData;

  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const fetchEntries = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const separator = rsvp.googleAppsScriptWebhookUrl.includes('?') ? '&' : '?';
      const url = `${rsvp.googleAppsScriptWebhookUrl}${separator}action=zoom_messages`;
      const response = await fetch(url, { method: 'GET' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      setEntries(parseGuestbookEntries(data));
    } catch {
      setLoadError(
        'No se pudieron cargar las dedicatorias. Verifica que el script de Google Apps Script esté actualizado e intenta de nuevo.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [rsvp.googleAppsScriptWebhookUrl]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const handlePrintPdf = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4EFE6] text-[#3B3228] print:bg-white">
      {/* Control bar (hidden when exporting PDF) */}
      <header className="print:hidden sticky top-0 z-30 border-b border-[#D4B982]/60 bg-[#FAF7F2]/95 backdrop-blur-sm px-4 py-3">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#9E7B3B] shrink-0" />
            <div>
              <h1 className="font-serif text-lg font-semibold text-[#3B3228] leading-tight">
                {guestbookConfig.keepsakeCoverTitle}
              </h1>
              <p className="font-sans text-xs text-[#6D5D4B]">
                {entries.length}{' '}
                {entries.length === 1 ? 'dedicatoria guardada' : 'dedicatorias guardadas'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchEntries}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4B982] bg-white px-4 py-2 font-sans text-xs font-medium text-[#6D5D4B] hover:border-[#9E7B3B] hover:text-[#3B3228] disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#9E7B3B] hover:bg-[#86662D] px-5 py-2 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-white shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12 print:max-w-none print:p-[14mm]">
        {loadError && (
          <div
            role="alert"
            className="print:hidden mb-6 flex items-start gap-2.5 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Booklet Cover Page */}
        <section className="keepsake-cover-page relative overflow-hidden rounded-3xl border-2 border-[#D4B982] bg-[#FAF7F2] px-6 py-14 sm:px-12 sm:py-20 text-center shadow-lg print:rounded-none print:shadow-none print:min-h-[calc(100vh-28mm)] print:flex print:flex-col print:justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15 bg-cover bg-center"
            style={{ backgroundImage: `url(${assets.floralBackgroundUrl})` }}
          />
          <div className="relative z-10 mx-auto max-w-xl">
            <img
              src={assets.waxSealUrl}
              alt="Sello de Valeria y Ramiro"
              className="mx-auto mb-6 h-16 w-16 object-contain"
            />
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.3em] text-[#9E7B3B] mb-2">
              {guestbookConfig.keepsakeCoverSubtitle}
            </p>
            <h2 className="calligraphy-safe text-5xl sm:text-6xl font-normal max-w-full break-words">
              Valeria &amp; Ramiro
            </h2>
            <div className="mx-auto my-5 h-px w-28 bg-[#D4B982]" />
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3B3228]">
              {guestbookConfig.keepsakeCoverTitle}
            </h3>
            <p className="font-serif text-sm tracking-[0.18em] uppercase text-[#6D5D4B] mt-2">
              {eventDate.fullDateLabel}
            </p>
            <blockquote className="mt-8 font-serif italic text-base sm:text-lg text-[#5C4E3E] leading-relaxed">
              {couple.biblicalQuote}
              <footer className="mt-2 not-italic text-xs tracking-[0.15em] text-[#9E7B3B]">
                {couple.biblicalReference}
              </footer>
            </blockquote>
          </div>
        </section>

        {/* Entries Section */}
        <section className="mt-8 print:mt-0 print:pt-[14mm] space-y-5">
          {isLoading ? (
            <div className="print:hidden rounded-2xl border border-[#D4B982]/60 bg-[#FAF7F2] p-10 text-center font-serif text-lg text-[#6D5D4B]">
              Cargando dedicatorias...
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-2xl border border-[#D4B982]/60 bg-[#FAF7F2] p-10 text-center font-serif text-lg text-[#6D5D4B]">
              {guestbookConfig.keepsakeEmptyMessage}
            </div>
          ) : (
            entries.map((entry) => (
              <article
                key={entry.id}
                className="keepsake-entry-card rounded-2xl border border-[#D4B982]/80 bg-[#FAF7F2] px-6 py-7 sm:px-9 sm:py-8 shadow-sm print:shadow-none"
              >
                <p className="font-serif text-lg sm:text-xl italic leading-relaxed text-[#3B3228] whitespace-pre-line break-words">
                  “{entry.message}”
                </p>
                <div className="mt-5 flex flex-wrap items-end justify-between gap-2 border-t border-[#E6D7B9] pt-4">
                  <p className="calligraphy-safe text-3xl sm:text-4xl font-normal max-w-full break-words !px-1 !py-1">
                    {entry.fullName}
                  </p>
                  {entry.createdAt && (
                    <span className="font-sans text-[11px] tracking-[0.12em] text-[#8A7B6A]">
                      {entry.createdAt}
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
