'use strict';

var path = require('path');

var DEFAULT_SECRET = 'undanganku-secret-key-2026-ganti-di-produksi';
var isCloudFunctions = Boolean(process.env.FUNCTION_TARGET || process.env.K_SERVICE);

module.exports = {
  PORT: Number(process.env.PORT || 8090),
  JWT_SECRET: process.env.JWT_SECRET || DEFAULT_SECRET,
  IS_DEFAULT_JWT_SECRET: !process.env.JWT_SECRET,
  TOKEN_TTL_SECONDS: Number(process.env.TOKEN_TTL_SECONDS || 60 * 60 * 24 * 7), // 7 hari
  LINK_TOKEN_TTL_SECONDS: Number(process.env.LINK_TOKEN_TTL_SECONDS || 60 * 60 * 24 * 180), // 180 hari (URL akses pimpinan)
  DATA_DIR: process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data'),
  FRONTEND_DIR: path.join(__dirname, '..', '..', '..', 'frontend'),
  // Aktif otomatis di Firebase Cloud Functions kecuali USE_FIRESTORE=false
  USE_FIRESTORE:
    process.env.USE_FIRESTORE === 'true' ||
    (isCloudFunctions && process.env.USE_FIRESTORE !== 'false'),
  IS_CLOUD_FUNCTIONS: isCloudFunctions,
};
