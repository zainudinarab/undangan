'use strict';

var fs = require('fs');
var path = require('path');
var express = require('express');
var cors = require('cors');
var env = require('./config/env');
var db = require('./storage/db');
var authRoutes = require('./routes/auth.routes');
var guestRoutes = require('./routes/guest.routes');

function createApp() {
  var app = express();
  var initPromise = null;

  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  app.use(function (req, res, next) {
    if (!initPromise) {
      initPromise = db.ensureInitialized().catch(function (err) {
        initPromise = null;
        throw err;
      });
    }
    initPromise
      .then(function () {
        next();
      })
      .catch(next);
  });

  app.get('/api/health', function (req, res) {
    res.json({ success: true, status: 'ok' });
  });

  app.use('/api/auth', authRoutes.authRouter);
  app.use('/api/users', authRoutes.usersRouter);
  app.use('/api', guestRoutes);

  app.use('/api', function (req, res) {
    res.status(404).json({
      success: false,
      message: 'Endpoint API tidak ditemukan.',
    });
  });

  if (fs.existsSync(env.FRONTEND_DIR)) {
    app.use(express.static(env.FRONTEND_DIR));
    app.get('*', function (req, res, next) {
      if (req.path.indexOf('/api/') === 0 || req.path === '/api') return next();
      res.sendFile(path.join(env.FRONTEND_DIR, 'index.html'));
    });
  }

  app.use(function (err, req, res, next) {
    console.error('[api-error]', err);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan internal server.',
    });
  });

  return app;
}

module.exports = createApp;
