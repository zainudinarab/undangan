'use strict';

var crypto = require('crypto');
var express = require('express');
var env = require('../config/env');
var cryptoUtil = require('../utils/crypto');
var authMiddleware = require('../middleware/auth');
var db = require('../storage/db');

var VALID_ROLES = ['ADMIN', 'PANITIA', 'PIMPINAN'];

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username,
    nama: user.nama,
    role: user.role,
    token_version: Number(user.token_version || 1),
    is_aktif: user.is_aktif !== false,
    created_at: user.created_at || null,
  };
}

function buildLinkToken(user) {
  return cryptoUtil.signToken(
    {
      id: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role,
      token_version: Number(user.token_version || 1),
      access_mode: 'LINK',
    },
    env.JWT_SECRET,
    env.LINK_TOKEN_TTL_SECONDS
  );
}

function normalizeUsername(username) {
  return String(username || '').trim().toLowerCase();
}

function countActiveAdmins(users, excludeUserId) {
  return users.filter(function (u) {
    return u.id !== excludeUserId && u.role === 'ADMIN' && u.is_aktif !== false;
  }).length;
}

var authRouter = express.Router();

// POST /api/auth/login
authRouter.post('/login', async function (req, res, next) {
  try {
    var username = normalizeUsername(req.body && req.body.username);
    var password = String((req.body && req.body.password) || '');

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username dan password wajib diisi.',
      });
    }

    var users = await db.getCollection('users');
    var user = users.find(function (u) {
      return normalizeUsername(u.username) === username;
    });

    if (!user || !cryptoUtil.verifyPassword(password, user.password_hash)) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
    }

    if (user.is_aktif === false) {
      return res.status(403).json({
        success: false,
        message: 'Akun ini sedang dinonaktifkan oleh Admin.',
      });
    }

    var safeUser = sanitizeUser(user);
    var token = cryptoUtil.signToken(
      {
        id: safeUser.id,
        username: safeUser.username,
        nama: safeUser.nama,
        role: safeUser.role,
        token_version: safeUser.token_version,
        access_mode: 'LOGIN',
      },
      env.JWT_SECRET,
      env.TOKEN_TTL_SECONDS
    );

    return res.json({
      success: true,
      data: {
        token: token,
        user: safeUser,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
authRouter.get('/me', authMiddleware.requireAuth, async function (req, res, next) {
  try {
    var users = await db.getCollection('users');
    var liveUser = users.find(function (u) {
      return u.id === req.user.id;
    });

    if (!liveUser || liveUser.is_aktif === false) {
      return res.status(401).json({
        success: false,
        message: 'Akun tidak ditemukan atau sudah dinonaktifkan.',
      });
    }

    return res.json({
      success: true,
      data: {
        user: sanitizeUser(liveUser),
      },
    });
  } catch (err) {
    return next(err);
  }
});

var usersRouter = express.Router();
usersRouter.use(authMiddleware.requireAuth);
usersRouter.use(authMiddleware.requireAdmin);

// GET /api/users
usersRouter.get('/', async function (req, res, next) {
  try {
    var users = await db.getCollection('users');
    return res.json({
      success: true,
      data: users.map(sanitizeUser),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/users
usersRouter.post('/', async function (req, res, next) {
  try {
    var username = normalizeUsername(req.body && req.body.username);
    var nama = String((req.body && req.body.nama) || '').trim();
    var password = String((req.body && req.body.password) || '');
    var role = String((req.body && req.body.role) || 'PANITIA').toUpperCase();

    if (!username || !/^[a-z0-9._-]{3,32}$/.test(username)) {
      return res.status(400).json({
        success: false,
        message: 'Username minimal 3 karakter (huruf kecil, angka, titik, atau garis bawah).',
      });
    }
    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap user wajib diisi.',
      });
    }
    if (VALID_ROLES.indexOf(role) === -1) {
      return res.status(400).json({
        success: false,
        message: 'Role user harus ADMIN, PANITIA, atau PIMPINAN.',
      });
    }
    var rawPassword = password;
    if (!rawPassword && role === 'PIMPINAN') {
      rawPassword = crypto.randomBytes(12).toString('hex');
    }
    if (rawPassword.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 4 karakter.',
      });
    }

    var users = await db.getCollection('users');
    var exists = users.some(function (u) {
      return normalizeUsername(u.username) === username;
    });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'Username "' + username + '" sudah dipakai user lain.',
      });
    }

    var created = {
      id: db.generateId('usr'),
      username: username,
      nama: nama,
      role: role,
      password_hash: cryptoUtil.hashPassword(rawPassword),
      token_version: 1,
      is_aktif: req.body.is_aktif !== false,
      created_at: new Date().toISOString(),
    };

    users.push(created);
    await db.setCollection('users', users);

    return res.status(201).json({
      success: true,
      data: sanitizeUser(created),
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/users/:id
usersRouter.put('/:id', async function (req, res, next) {
  try {
    var id = req.params.id;
    var users = await db.getCollection('users');
    var idx = users.findIndex(function (u) {
      return u.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    var target = Object.assign({}, users[idx]);
    var nextNama = req.body.nama !== undefined ? String(req.body.nama).trim() : target.nama;
    var nextRole =
      req.body.role !== undefined ? String(req.body.role).toUpperCase() : target.role;
    var nextAktif =
      req.body.is_aktif !== undefined ? Boolean(req.body.is_aktif) : target.is_aktif !== false;
    var nextPassword = req.body.password !== undefined ? String(req.body.password) : '';

    if (!nextNama) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap tidak boleh kosong.',
      });
    }
    if (VALID_ROLES.indexOf(nextRole) === -1) {
      return res.status(400).json({
        success: false,
        message: 'Role user harus ADMIN, PANITIA, atau PIMPINAN.',
      });
    }
    if (nextPassword && nextPassword.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 4 karakter.',
      });
    }

    if (target.id === req.user.id && !nextAktif) {
      return res.status(400).json({
        success: false,
        message: 'Anda tidak dapat menonaktifkan akun yang sedang dipakai login.',
      });
    }

    var staysActiveAdmin = nextRole === 'ADMIN' && nextAktif;
    if (!staysActiveAdmin && countActiveAdmins(users, target.id) === 0) {
      return res.status(400).json({
        success: false,
        message: 'Minimal harus ada 1 akun ADMIN aktif di sistem.',
      });
    }

    target.nama = nextNama;
    target.role = nextRole;
    target.is_aktif = nextAktif;
    if (nextPassword) {
      target.password_hash = cryptoUtil.hashPassword(nextPassword);
    }

    users[idx] = target;
    await db.setCollection('users', users);

    return res.json({
      success: true,
      data: sanitizeUser(target),
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/users/:id
usersRouter.delete('/:id', async function (req, res, next) {
  try {
    var id = req.params.id;
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Anda tidak dapat menghapus akun yang sedang dipakai login.',
      });
    }

    var users = await db.getCollection('users');
    var target = users.find(function (u) {
      return u.id === id;
    });
    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    if (target.role === 'ADMIN' && target.is_aktif !== false && countActiveAdmins(users, id) === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat menghapus ADMIN aktif terakhir.',
      });
    }

    var nextUsers = users.filter(function (u) {
      return u.id !== id;
    });
    await db.setCollection('users', nextUsers);

    return res.json({
      success: true,
      data: { id: id },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/users/:id/access-link (membuat / memutar link akses khusus ber-token)
usersRouter.post('/:id/access-link', async function (req, res, next) {
  try {
    var id = req.params.id;
    var rotate = Boolean(req.body && req.body.rotate);
    var users = await db.getCollection('users');
    var idx = users.findIndex(function (u) {
      return u.id === id;
    });

    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    var target = Object.assign({}, users[idx]);
    if (target.is_aktif === false) {
      return res.status(400).json({
        success: false,
        message: 'Aktifkan akun ini terlebih dahulu sebelum membuat link akses.',
      });
    }

    if (rotate || !target.token_version) {
      target.token_version = rotate ? Number(target.token_version || 1) + 1 : 1;
      users[idx] = target;
      await db.setCollection('users', users);
    }

    var token = buildLinkToken(target);
    return res.json({
      success: true,
      data: {
        token: token,
        query_path: '/?token=' + token,
        user: sanitizeUser(target),
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = {
  authRouter: authRouter,
  usersRouter: usersRouter,
};
