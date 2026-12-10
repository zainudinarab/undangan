'use strict';

var env = require('./src/config/env');
var createApp = require('./src/app');

if (env.IS_CLOUD_FUNCTIONS && env.IS_DEFAULT_JWT_SECRET) {
  console.warn(
    '[security] JWT_SECRET masih menggunakan nilai default. Atur environment variable JWT_SECRET sebelum dipakai di produksi.'
  );
}

var expressApp = createApp();

/**
 * Entrypoint untuk Firebase Cloud Functions:
 * - Memakai `firebase-functions/v2/https` jika tersedia (`USE_FIRESTORE` otomatis aktif)
 * - Fallback ke `firebase-functions` v1 atau ekspor langsung `expressApp`
 */
try {
  var httpsV2 = require('firebase-functions/v2/https');
  exports.api = httpsV2.onRequest({ region: 'asia-southeast2', cors: true }, expressApp);
} catch (errV2) {
  try {
    var functionsV1 = require('firebase-functions');
    exports.api = functionsV1.region('asia-southeast2').https.onRequest(expressApp);
  } catch (errV1) {
    exports.api = expressApp;
  }
}

exports.app = expressApp;
