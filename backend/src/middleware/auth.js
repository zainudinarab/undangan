'use strict';

var env = require('../config/env');
var cryptoUtil = require('../utils/crypto');
var db = require('../storage/db');

async function requireAuth(req, res, next) {
  try {
    var header = req.headers.authorization || '';
    var token = header.indexOf('Bearer ') === 0 ? header.slice(7).trim() : '';
    var payload = cryptoUtil.verifyToken(token, env.JWT_SECRET);

    if (!payload || !payload.id) {
      return res.status(401).json({
        success: false,
        message: 'Token akses atau sesi login tidak valid atau telah berakhir.',
      });
    }

    var users = await db.getCollection('users');
    var liveUser = users.find(function (u) {
      return u.id === payload.id;
    });

    if (!liveUser || liveUser.is_aktif === false) {
      return res.status(401).json({
        success: false,
        message: 'Akun pengguna tidak ditemukan atau sedang dinonaktifkan.',
      });
    }

    var expectedVersion = Number(liveUser.token_version || 1);
    var tokenVersion = Number(payload.token_version || 1);
    if (tokenVersion !== expectedVersion) {
      return res.status(401).json({
        success: false,
        message: 'Link akses atau sesi sudah dicabut. Hubungi Admin untuk link baru.',
      });
    }

    req.user = {
      id: liveUser.id,
      username: liveUser.username,
      nama: liveUser.nama,
      role: liveUser.role,
      token_version: expectedVersion,
      access_mode: payload.access_mode || 'LOGIN',
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak: hanya Admin yang dapat mengelola akun user.',
    });
  }
  return next();
}

function requireOperator(req, res, next) {
  if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'PANITIA')) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak: fitur ini hanya untuk Admin atau Panitia.',
    });
  }
  return next();
}

function requireGuestEditor(req, res, next) {
  if (
    !req.user ||
    (req.user.role !== 'ADMIN' &&
      req.user.role !== 'PANITIA' &&
      req.user.role !== 'PIMPINAN')
  ) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak.',
    });
  }
  return next();
}

module.exports = {
  requireAuth: requireAuth,
  requireAdmin: requireAdmin,
  requireOperator: requireOperator,
  requireGuestEditor: requireGuestEditor,
  requireWriter: requireOperator,
};
