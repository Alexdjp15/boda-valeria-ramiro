import React, { useState } from 'react';
import { Heart, Send, CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';
import { weddingData } from '../config/weddingData.js';
import { validateGuestbookSubmission } from '../logic/guestbookLogic.js';

/**
 * Public Zoom Guestbook Page (/mensajes).
 * Allows virtual guests to leave a name and congratulatory message for Valeria & Ramiro.
 */
export function ZoomGuestbookPage() {
  const { couple, eventDate, assets, rsvp, guestbookConfig } = weddingData;

  const [fullName, setFullName] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError('');
    const validation = validateGuestbookSubmission(
      { fullName, message },
      new Date(),
      {
        maxNameLength: guestbookConfig.maxNameLength,
        maxMessageLength: guestbookConfig.maxMessageLength
      }
    );

    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch(rsvp.googleAppsScriptWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(validation.normalizedPayload)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      setIsSubmitted(true);
      setFullName('');
      setMessage('');
    } catch {
      setSubmitError(guestbookConfig.networkErrorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setFieldErrors({});
    setSubmitError('');
  };

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#FAF7F2] text-[#3B3228] flex flex-col items-center justify-center px-4 py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20 bg-cover bg-center"
        style={{ backgroundImage: `url(${assets.floralBackgroundUrl})` }}
      />

      <div className="relative z-10 w-full max-w-lg rounded-3xl bg-[#FAF7F2]/95 border border-[#D4B982] shadow-xl px-5 py-8 sm:px-9 sm:py-10 backdrop-blur-sm">
        <header className="text-center mb-7">
          <p className="font-sans text-[11px] tracking-[0.28em] uppercase text-[#9E7B3B] font-semibold mb-2">
            {guestbookConfig.formEyebrow}
          </p>
          <h1 className="calligraphy-safe text-4xl sm:text-5xl font-normal">
            Valeria &amp; Ramiro
          </h1>
          <p className="font-serif text-sm tracking-[0.18em] uppercase text-[#6D5D4B] mt-1">
            {eventDate.fullDateLabel}
          </p>
          <div className="w-20 h-px bg-[#D4B982] mx-auto my-4" />
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3B3228]">
            {guestbookConfig.formTitle}
          </h2>
          <p className="font-sans text-sm text-[#6D5D4B] mt-2 leading-relaxed">
            {guestbookConfig.formSubtitle}
          </p>
        </header>

        {isSubmitted ? (
          <section
            aria-live="polite"
            className="text-center py-6 px-4 rounded-2xl bg-[#F4EFE6] border border-[#D4B982]/70"
          >
            <CheckCircle2 className="w-12 h-12 text-[#9E7B3B] mx-auto mb-3" />
            <h3 className="font-serif text-2xl font-semibold text-[#3B3228]">
              {guestbookConfig.successTitle}
            </h3>
            <p className="font-sans text-sm text-[#6D5D4B] mt-2 leading-relaxed">
              {guestbookConfig.successSubtitle}
            </p>
            <p className="calligraphy-safe text-3xl mt-4">{couple.monogram}</p>
            <div className="mt-5">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#9E7B3B] px-5 py-2.5 font-sans text-xs uppercase tracking-[0.16em] text-[#9E7B3B] hover:bg-[#9E7B3B] hover:text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {guestbookConfig.sendAnotherLabel}
              </button>
            </div>
          </section>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="guestbook-full-name"
                className="block font-sans text-xs font-semibold uppercase tracking-[0.14em] text-[#6D5D4B] mb-1.5"
              >
                {guestbookConfig.nameLabel} *
              </label>
              <input
                id="guestbook-full-name"
                type="text"
                value={fullName}
                maxLength={guestbookConfig.maxNameLength}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                placeholder={guestbookConfig.namePlaceholder}
                aria-invalid={Boolean(fieldErrors.fullName)}
                className="w-full rounded-xl border border-[#D4B982] bg-white px-4 py-3 font-sans text-sm text-[#3B3228] placeholder:text-[#9E9183] focus:outline-none focus:ring-2 focus:ring-[#9E7B3B]/40 focus:border-[#9E7B3B]"
              />
              {fieldErrors.fullName && (
                <p className="mt-1.5 font-sans text-xs text-red-700">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="guestbook-message"
                  className="block font-sans text-xs font-semibold uppercase tracking-[0.14em] text-[#6D5D4B]"
                >
                  {guestbookConfig.messageLabel} *
                </label>
                <span className="font-sans text-[11px] text-[#8A7B6A]">
                  {message.length}/{guestbookConfig.maxMessageLength}
                </span>
              </div>
              <textarea
                id="guestbook-message"
                rows={5}
                value={message}
                maxLength={guestbookConfig.maxMessageLength}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) {
                    setFieldErrors((prev) => ({ ...prev, message: undefined }));
                  }
                }}
                placeholder={guestbookConfig.messagePlaceholder}
                aria-invalid={Boolean(fieldErrors.message)}
                className="w-full rounded-xl border border-[#D4B982] bg-white px-4 py-3 font-sans text-sm text-[#3B3228] placeholder:text-[#9E9183] focus:outline-none focus:ring-2 focus:ring-[#9E7B3B]/40 focus:border-[#9E7B3B] resize-y"
              />
              {fieldErrors.message && (
                <p className="mt-1.5 font-sans text-xs text-red-700">{fieldErrors.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#9E7B3B] hover:bg-[#86662D] disabled:opacity-60 disabled:cursor-not-allowed text-white font-sans text-xs font-semibold uppercase tracking-[0.18em] py-3.5 px-6 shadow-md transition-colors"
            >
              {isSubmitting ? (
                <span>{guestbookConfig.submittingLabel}</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{guestbookConfig.submitButtonLabel}</span>
                </>
              )}
            </button>
          </form>
        )}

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
