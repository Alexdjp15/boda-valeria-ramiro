import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPhotoUploadRoute,
  parseTableNumber,
  calculateResizedDimensions,
  limitPhotoBatch,
  buildUploadPayload,
  resolveTableDriveUrl
} from '../src/logic/photoLogic.js';

test('RF-1: isPhotoUploadRoute detects /fotos, #/fotos and ?vista=fotos', () => {
  assert.equal(isPhotoUploadRoute({ pathname: '/fotos', search: '?mesa=3', hash: '' }), true);
  assert.equal(isPhotoUploadRoute({ pathname: '/FOTOS/', search: '', hash: '' }), true);
  assert.equal(isPhotoUploadRoute({ pathname: '/', search: '?vista=fotos&mesa=2', hash: '' }), true);
  assert.equal(isPhotoUploadRoute({ pathname: '/', search: '', hash: '#/fotos?mesa=5' }), true);

  assert.equal(isPhotoUploadRoute({ pathname: '/', search: '', hash: '' }), false);
  assert.equal(isPhotoUploadRoute({ pathname: '/mensajes', search: '', hash: '' }), false);
  assert.equal(isPhotoUploadRoute(null), false);
});

test('RF-2: parseTableNumber resolves 1..8 and defaults to 1 on missing or invalid input', () => {
  assert.equal(parseTableNumber({ pathname: '/fotos', search: '?mesa=4', hash: '' }), 4);
  assert.equal(parseTableNumber('https://boda.vercel.app/fotos?mesa=8'), 8);
  assert.equal(parseTableNumber({ pathname: '/', search: '', hash: '#/fotos?mesa=2' }), 2);

  assert.equal(parseTableNumber({ pathname: '/fotos', search: '', hash: '' }), 1);
  assert.equal(parseTableNumber({ pathname: '/fotos', search: '?mesa=0', hash: '' }), 1);
  assert.equal(parseTableNumber({ pathname: '/fotos', search: '?mesa=9', hash: '' }), 1);
  assert.equal(parseTableNumber({ pathname: '/fotos', search: '?mesa=abc', hash: '' }), 1);
  assert.equal(parseTableNumber({ pathname: '/fotos', search: '?mesa=2.5', hash: '' }), 1);
  assert.equal(parseTableNumber(null), 1);
});

test('RF-4: calculateResizedDimensions constrains longest side to 1600px preserving aspect ratio', () => {
  assert.deepEqual(calculateResizedDimensions(4000, 3000, 1600), { width: 1600, height: 1200 });
  assert.deepEqual(calculateResizedDimensions(2000, 4000, 1600), { width: 800, height: 1600 });
  assert.deepEqual(calculateResizedDimensions(1200, 900, 1600), { width: 1200, height: 900 });
  assert.deepEqual(calculateResizedDimensions(0, 100, 1600), { width: 1, height: 1 });
});

test('RF-5: limitPhotoBatch enforces maxBatchSize of 5 and reports truncation', () => {
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const limited = limitPhotoBatch(files, 5);
  assert.equal(limited.accepted.length, 5);
  assert.equal(limited.wasTruncated, true);
  assert.equal(limited.ignoredCount, 2);

  const exact = limitPhotoBatch(['a', 'b'], 5);
  assert.equal(exact.accepted.length, 2);
  assert.equal(exact.wasTruncated, false);
  assert.equal(exact.ignoredCount, 0);
});

test('RF-4: buildUploadPayload builds clean Apps Script payload stripping data URL prefix', () => {
  const payload = buildUploadPayload({
    tableNumber: 3,
    guestName: '  Laura   Martínez  ',
    fileName: 'foto_mesa.png',
    mimeType: 'image/jpeg',
    base64Data: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    currentDate: new Date('2026-12-11T23:30:00Z')
  });

  assert.equal(payload.action, 'photo_upload');
  assert.equal(payload.tableNumber, 3);
  assert.equal(payload.tableLabel, 'Mesa 3');
  assert.equal(payload.guestName, 'Laura Martínez');
  assert.equal(payload.fileName, 'mesa-3-laura-martinez-foto_mesa.jpg');
  assert.equal(payload.mimeType, 'image/jpeg');
  assert.equal(payload.base64Data, '/9j/4AAQSkZJRg==');
  assert.equal(payload.createdAt, '2026-12-11 18:30:00');
});

test('RF-7: resolveTableDriveUrl returns table-specific Drive folder URL or falls back to root Drive folder', () => {
  const config = {
    driveVideoFolderUrl: 'https://drive.google.com/drive/folders/ROOT_FOLDER?usp=sharing',
    tableDriveUrls: {
      1: 'https://drive.google.com/drive/folders/MESA_1?usp=sharing',
      6: 'https://drive.google.com/drive/folders/MESA_6?usp=sharing'
    }
  };

  assert.equal(
    resolveTableDriveUrl(1, config),
    'https://drive.google.com/drive/folders/MESA_1?usp=sharing'
  );
  assert.equal(
    resolveTableDriveUrl(6, config),
    'https://drive.google.com/drive/folders/MESA_6?usp=sharing'
  );
  assert.equal(
    resolveTableDriveUrl(3, config),
    'https://drive.google.com/drive/folders/ROOT_FOLDER?usp=sharing'
  );
  assert.equal(
    resolveTableDriveUrl(99, config),
    'https://drive.google.com/drive/folders/MESA_1?usp=sharing'
  );
  assert.equal(resolveTableDriveUrl(1, null), '#');
});
