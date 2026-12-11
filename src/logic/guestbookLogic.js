/**
 * Pure domain logic for the Zoom Guestbook and Keepsake PDF Book.
 * Zero DOM or browser storage dependencies so all rules run under `node --test`.
 */

const DEFAULT_MAX_NAME_LENGTH = 80;
const DEFAULT_MAX_MESSAGE_LENGTH = 500;

/**
 * Resolves whether the current location targets the public guestbook (/mensajes),
 * the private keepsake view (/recuerdos-zoom), or the main wedding invitation.
 * @param {object|string|null|undefined} locationLike
 * @returns {'guestbook' | 'keepsake' | 'invitation'}
 */
export function resolveSpecialPageRoute(locationLike) {
  let pathname = '';
  let hash = '';

  if (typeof locationLike === 'string') {
    try {
      const parsed = new URL(locationLike, 'http://localhost');
      pathname = parsed.pathname;
      hash = parsed.hash;
    } catch {
      return 'invitation';
    }
  } else if (locationLike && typeof locationLike === 'object') {
    pathname = typeof locationLike.pathname === 'string' ? locationLike.pathname : '';
    hash = typeof locationLike.hash === 'string' ? locationLike.hash : '';
  } else {
    return 'invitation';
  }

  const pathSegments = pathname.toLowerCase().split('/').filter(Boolean);
  const hashClean = hash.toLowerCase().replace(/^#\/?/, '').split('?')[0];
  const hashSegments = hashClean.split('/').filter(Boolean);
  const segments = [...pathSegments, ...hashSegments];

  for (const segment of segments) {
    if (segment === 'mensajes') {
      return 'guestbook';
    }
    if (segment === 'recuerdos-zoom') {
      return 'keepsake';
    }
  }

  return 'invitation';
}

/**
 * Normalizes whitespace in text by collapsing consecutive spaces on each line,
 * collapsing blank lines, and trimming outer whitespace.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeGuestbookText(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n')
    .trim();
}

/**
 * Formats a date/timestamp in America/Bogota local time (YYYY-MM-DD HH:mm:ss).
 * Avoids toISOString() so UTC never leaks into local records.
 * @param {Date|string|number} currentDate
 * @returns {string}
 */
export function formatBogotaTimestamp(currentDate) {
  const date = currentDate instanceof Date ? currentDate : new Date(currentDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);

  const lookup = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }

  return `${lookup.year}-${lookup.month}-${lookup.day} ${lookup.hour}:${lookup.minute}:${lookup.second}`;
}

/**
 * Validates and normalizes a Zoom guestbook submission before sending.
 * @param {{ fullName?: unknown, message?: unknown }} payload
 * @param {Date|string|number} currentDate
 * @param {{ maxNameLength?: number, maxMessageLength?: number }} [limits]
 * @returns {{ isValid: boolean, errors: { fullName?: string, message?: string }, normalizedPayload: object | null }}
 */
export function validateGuestbookSubmission(payload, currentDate, limits = {}) {
  const maxNameLength =
    Number.isInteger(limits.maxNameLength) && limits.maxNameLength > 0
      ? limits.maxNameLength
      : DEFAULT_MAX_NAME_LENGTH;
  const maxMessageLength =
    Number.isInteger(limits.maxMessageLength) && limits.maxMessageLength > 0
      ? limits.maxMessageLength
      : DEFAULT_MAX_MESSAGE_LENGTH;

  const rawName = payload && typeof payload === 'object' ? payload.fullName : '';
  const rawMessage = payload && typeof payload === 'object' ? payload.message : '';

  const normalizedName = normalizeGuestbookText(rawName).slice(0, maxNameLength);
  const normalizedMessage = normalizeGuestbookText(rawMessage).slice(0, maxMessageLength);

  const errors = {};
  if (normalizedName.length < 2) {
    errors.fullName = 'Por favor escribe tu nombre completo.';
  }
  if (normalizedMessage.length < 3) {
    errors.message = 'Por favor escribe un mensaje bonito para Valeria y Ramiro.';
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors, normalizedPayload: null };
  }

  return {
    isValid: true,
    errors: {},
    normalizedPayload: {
      action: 'zoom_message',
      fullName: normalizedName,
      message: normalizedMessage,
      createdAt: formatBogotaTimestamp(currentDate)
    }
  };
}

/**
 * Normalizes guestbook entries returned from Google Sheets Apps Script.
 * @param {unknown} rawResponse
 * @returns {Array<{ id: string, fullName: string, message: string, createdAt: string }>}
 */
export function parseGuestbookEntries(rawResponse) {
  if (!rawResponse || typeof rawResponse !== 'object') {
    return [];
  }

  const rawList = Array.isArray(rawResponse)
    ? rawResponse
    : Array.isArray(rawResponse.messages)
      ? rawResponse.messages
      : [];

  const entries = [];
  rawList.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const fullName = normalizeGuestbookText(item.fullName);
    const message = normalizeGuestbookText(item.message);
    if (!fullName || !message) return;

    const createdAt = typeof item.createdAt === 'string' ? item.createdAt.trim() : '';
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : `entry-${index + 1}`;

    entries.push({ id, fullName, message, createdAt });
  });

  return entries;
}
