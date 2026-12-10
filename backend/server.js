'use strict';

var env = require('./src/config/env');
var db = require('./src/storage/db');
var createApp = require('./src/app');

var app = createApp();

db.ensureInitialized()
  .then(function () {
    app.listen(env.PORT, function () {
      console.log('UndanganKu Backend & Frontend berjalan di http://localhost:' + env.PORT);
    });
  })
  .catch(function (err) {
    console.error('Gagal menginisialisasi penyimpanan UndanganKu:', err);
    process.exit(1);
  });
