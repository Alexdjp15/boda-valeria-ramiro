/**
 * Pure domain logic for QR table photo uploads (/fotos?mesa=X).
 * Zero DOM or storage dependencies so all rules run under `node --test`.
 */
import { formatBogotaTimestamp, normalizeGuestbookText } from './guestbookLogic.js';

const MIN_TABLE_NUMBER = 1;
const MAX_TABLE_NUMBER = 8;
const DEFAULT_MAX_BATCH_SIZE = 5;
const DEFAULT_MAX_SIDE_PX = 1600;

function extractUrlParts(locationLike) {
  let pathname = '';
  let search = '';
  let hash = '';

  if (typeof locationLike === 'string') {
    try {
      const parsed = new URL(locationLike, 'http://localhost');
      pathname = parsed.pathname;
      search = parsed.search;
      hash = parsed.hash;
    } catch {
      return { pathname: '', search: '', hash: '' };
    }
  } else if (locationLike && typeof locationLike === 'object') {
    pathname = typeof locationLike.pathname === 'string' ? locationLike.pathname : '';
    search = typeof locationLike.search === 'string' ? locationLike.search : '';
    hash = typeof locationLike.hash === 'string' ? locationLike.hash : '';
  }

  return { pathname, search, hash };
}

function collectQueryParams(search, hash) {
  const params = new Map();
  if (search) {
    for (const [k, v] of new URLSearchParams(search).entries()) {
      params.set(k.toLowerCase(), v);
    }
  }
  const qIndex = hash.indexOf('?');
  if (qIndex !== -1) {
    for (const [k, v] of new URLSearchParams(hash.slice(qIndex)).entries()) {
      if (!params.has(k.toLowerCase())) {
        params.set(k.toLowerCase(), v);
      }
    }
  }
  return params;
}

/**
 * Checks whether the current URL targets the QR photo upload view (/fotos or ?vista=fotos).
 * @param {object|string|null|undefined} locationLike
 * @returns {boolean}
 */
export function isPhotoUploadRoute(locationLike) {
  if (!locationLike) return false;
  const { pathname, search, hash } = extractUrlParts(locationLike);

  const pathSegments = pathname.toLowerCase().split('/').filter(Boolean);
  const hashClean = hash.toLowerCase().replace(/^#\/?/, '').split('?')[0];
  const hashSegments = hashClean.split('/').filter(Boolean);

  if ([...pathSegments, ...hashSegments].includes('fotos')) {
    return true;
  }

  const params = collectQueryParams(search, hash);
  return (params.get('vista') || '').toLowerCase() === 'fotos';
}

/**
 * Parses the table number (1..8) from ?mesa=X, defaulting to 1 when missing or invalid.
 * @param {object|string|null|undefined} locationLike
 * @returns {number}
 */
export function parseTableNumber(locationLike) {
  if (!locationLike) return MIN_TABLE_NUMBER;
  const { search, hash } = extractUrlParts(locationLike);
  const params = collectQueryParams(search, hash);
  const rawMesa = params.get('mesa');

  if (typeof rawMesa !== 'string' || rawMesa.trim() === '') {
    return MIN_TABLE_NUMBER;
  }

  const parsed = Number(rawMesa.trim());
  if (!Number.isInteger(parsed) || parsed < MIN_TABLE_NUMBER || parsed > MAX_TABLE_NUMBER) {
    return MIN_TABLE_NUMBER;
  }

  return parsed;
}

/**
 * Computes target dimensions constrained to maxSidePx on the longest side.
 * @param {number} width
 * @param {number} height
 * @param {number} [maxSidePx=1600]
 * @returns {{ width: number, height: number }}
 */
export function calculateResizedDimensions(width, height, maxSidePx = DEFAULT_MAX_SIDE_PX) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { width: 1, height: 1 };
  }

  const safeMax = Number.isFinite(maxSidePx) && maxSidePx > 0 ? maxSidePx : DEFAULT_MAX_SIDE_PX;
  const longestSide = Math.max(width, height);
  if (longestSide <= safeMax) {
    return { width: Math.round(width), height: Math.round(height) };
  }

  const scale = safeMax / longestSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

/**
 * Limits selected photos to maxBatchSize (default 5).
 * @template T
 * @param {Iterable<T>|null|undefined} files
 * @param {number} [maxBatchSize=5]
 * @returns {{ accepted: T[], wasTruncated: boolean, ignoredCount: number }}
 */
export function limitPhotoBatch(files, maxBatchSize = DEFAULT_MAX_BATCH_SIZE) {
  const list = files ? Array.from(files) : [];
  const safeMax =
    Number.isInteger(maxBatchSize) && maxBatchSize > 0 ? maxBatchSize : DEFAULT_MAX_BATCH_SIZE;

  if (list.length <= safeMax) {
    return { accepted: list, wasTruncated: false, ignoredCount: 0 };
  }

  return {
    accepted: list.slice(0, safeMax),
    wasTruncated: true,
    ignoredCount: list.length - safeMax
  };
}

function slugifySegment(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Builds the JSON payload sent to the Google Apps Script photo webhook.
 * @param {{
 *   tableNumber: number,
 *   guestName?: string,
 *   fileName?: string,
 *   mimeType?: string,
 *   base64Data: string,
 *   currentDate?: Date|string|number
 * }} input
 * @returns {object}
 */
export function buildUploadPayload({
  tableNumber,
  guestName = '',
  fileName = 'recuerdo.jpg',
  mimeType = 'image/jpeg',
  base64Data,
  currentDate = new Date()
}) {
  const safeTable =
    Number.isInteger(tableNumber) &&
    tableNumber >= MIN_TABLE_NUMBER &&
    tableNumber <= MAX_TABLE_NUMBER
      ? tableNumber
      : MIN_TABLE_NUMBER;

  const cleanGuestName = normalizeGuestbookText(guestName).slice(0, 60);
  const rawBaseName = String(fileName || 'recuerdo')
    .replace(/\.[^/.]+$/, '')
    .trim();
  const safeBaseName = rawBaseName || 'recuerdo';
  const nameSlug = cleanGuestName ? `${slugifySegment(cleanGuestName)}-` : '';
  const outputFileName = `mesa-${safeTable}-${nameSlug}${safeBaseName}.jpg`;

  const rawData = typeof base64Data === 'string' ? base64Data : '';
  const commaIdx = rawData.indexOf(',');
  const cleanBase64 =
    rawData.startsWith('data:') && commaIdx !== -1 ? rawData.slice(commaIdx + 1) : rawData;

  return {
    action: 'photo_upload',
    tableNumber: safeTable,
    tableLabel: `Mesa ${safeTable}`,
    guestName: cleanGuestName,
    fileName: outputFileName,
    mimeType: mimeType || 'image/jpeg',
    base64Data: cleanBase64,
    createdAt: formatBogotaTimestamp(currentDate)
  };
}

/**
 * Resolves the Google Drive folder URL for a given table (1..8),
 * falling back to the root Drive folder URL if a table-specific URL is missing.
 * @param {number} tableNumber
 * @param {{ driveVideoFolderUrl?: string, tableDriveUrls?: Record<number, string> }|null|undefined} photoUploadConfig
 * @returns {string}
 */
export function resolveTableDriveUrl(tableNumber, photoUploadConfig) {
  if (!photoUploadConfig || typeof photoUploadConfig !== 'object') {
    return '#';
  }

  const safeTable =
    Number.isInteger(tableNumber) &&
    tableNumber >= MIN_TABLE_NUMBER &&
    tableNumber <= MAX_TABLE_NUMBER
      ? tableNumber
      : MIN_TABLE_NUMBER;

  const tableUrl = photoUploadConfig.tableDriveUrls?.[safeTable];
  if (typeof tableUrl === 'string' && tableUrl.startsWith('http')) {
    return tableUrl;
  }

  const fallbackUrl = photoUploadConfig.driveVideoFolderUrl;
  return typeof fallbackUrl === 'string' && fallbackUrl.startsWith('http') ? fallbackUrl : '#';
}
