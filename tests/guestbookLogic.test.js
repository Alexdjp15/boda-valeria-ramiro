import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveSpecialPageRoute,
  normalizeGuestbookText,
  formatBogotaTimestamp,
  validateGuestbookSubmission,
  parseGuestbookEntries
} from '../src/logic/guestbookLogic.js';

test('RF-1 / RF-6 / RNF-3: resolveSpecialPageRoute detects /mensajes, /recuerdos-zoom and preserves invitation routes', () => {
  assert.equal(resolveSpecialPageRoute({ pathname: '/mensajes', search: '', hash: '' }), 'guestbook');
  assert.equal(resolveSpecialPageRoute({ pathname: '/MENSAJES/', search: '', hash: '' }), 'guestbook');
  assert.equal(resolveSpecialPageRoute({ pathname: '/', search: '', hash: '#/mensajes' }), 'guestbook');

  assert.equal(resolveSpecialPageRoute({ pathname: '/recuerdos-zoom', search: '', hash: '' }), 'keepsake');
  assert.equal(resolveSpecialPageRoute({ pathname: '/Recuerdos-Zoom/', search: '', hash: '' }), 'keepsake');
  assert.equal(resolveSpecialPageRoute({ pathname: '/', search: '', hash: '#/recuerdos-zoom' }), 'keepsake');

  assert.equal(resolveSpecialPageRoute({ pathname: '/', search: '', hash: '' }), 'invitation');
  assert.equal(resolveSpecialPageRoute({ pathname: '/salon-2', search: '', hash: '' }), 'invitation');
  assert.equal(resolveSpecialPageRoute({ pathname: '/boda-4', search: '?tipo=virtual', hash: '' }), 'invitation');
  assert.equal(resolveSpecialPageRoute(null), 'invitation');
});

test('RF-5: normalizeGuestbookText collapses extra spaces and preserves single line breaks', () => {
  assert.equal(normalizeGuestbookText('  Ana   María   Pérez  '), 'Ana María Pérez');
  assert.equal(
    normalizeGuestbookText('  ¡Felicidades!   \n\n  Que   sean muy felices  '),
    '¡Felicidades!\nQue sean muy felices'
  );
  assert.equal(normalizeGuestbookText(null), '');
});

test('RF-2: formatBogotaTimestamp formats date in America/Bogota local timezone (UTC-5)', () => {
  // 2026-12-11T04:15:30Z is 2026-12-10 23:15:30 in America/Bogota (UTC-5)
  const utcDate = new Date('2026-12-11T04:15:30Z');
  assert.equal(formatBogotaTimestamp(utcDate), '2026-12-10 23:15:30');
});

test('RF-3: validateGuestbookSubmission rejects empty or whitespace-only name and message', () => {
  const emptyResult = validateGuestbookSubmission(
    { fullName: '   ', message: '' },
    '2026-12-11T17:00:00-05:00'
  );
  assert.equal(emptyResult.isValid, false);
  assert.ok(emptyResult.errors.fullName);
  assert.ok(emptyResult.errors.message);
  assert.equal(emptyResult.normalizedPayload, null);

  const shortName = validateGuestbookSubmission(
    { fullName: 'A', message: 'Bendiciones' },
    '2026-12-11T17:00:00-05:00'
  );
  assert.equal(shortName.isValid, false);
  assert.ok(shortName.errors.fullName);
  assert.equal(shortName.errors.message, undefined);
});

test('RF-2 / RF-5: validateGuestbookSubmission normalizes valid entry and enforces max lengths', () => {
  const longName = 'A'.repeat(120);
  const longMsg = 'B'.repeat(600);

  const valid = validateGuestbookSubmission(
    { fullName: `  ${longName}  `, message: `  ${longMsg}  ` },
    new Date('2026-12-11T22:05:09Z'),
    { maxNameLength: 80, maxMessageLength: 500 }
  );

  assert.equal(valid.isValid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.normalizedPayload.action, 'zoom_message');
  assert.equal(valid.normalizedPayload.fullName.length, 80);
  assert.equal(valid.normalizedPayload.message.length, 500);
  assert.equal(valid.normalizedPayload.createdAt, '2026-12-11 17:05:09');
});

test('RF-6: parseGuestbookEntries normalizes valid responses and handles empty or malformed payloads', () => {
  assert.deepEqual(parseGuestbookEntries(null), []);
  assert.deepEqual(parseGuestbookEntries({ messages: [] }), []);
  assert.deepEqual(parseGuestbookEntries({ messages: 'invalid' }), []);

  const parsed = parseGuestbookEntries({
    ok: true,
    messages: [
      { fullName: '  Carlos Ruiz ', message: '  Un abrazo enorme  ', createdAt: '2026-12-11 17:10:00' },
      { fullName: '', message: 'Sin nombre' },
      { fullName: 'Marta', message: '   ' }
    ]
  });

  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].fullName, 'Carlos Ruiz');
  assert.equal(parsed[0].message, 'Un abrazo enorme');
  assert.equal(parsed[0].createdAt, '2026-12-11 17:10:00');
  assert.ok(parsed[0].id);
});
