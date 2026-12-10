(function (global) {
  'use strict';

  var apiBase = '/api';
  if (global.location && global.location.protocol === 'file:') {
    apiBase = 'http://localhost:8090/api';
  }

  global.UNDANGANKU_CONFIG = {
    API_BASE: apiBase,
    TOKEN_KEY: 'undanganku_token',
    SESSIONS: [
      { id: 'sabtu_pagi', label: 'Sabtu Pagi' },
      { id: 'sabtu_sore', label: 'Sabtu Sore' },
      { id: 'minggu_siang', label: 'Minggu Siang' },
    ],
    SESSION_LABELS: {
      sabtu_pagi: 'Sabtu Pagi',
      sabtu_sore: 'Sabtu Sore',
      minggu_siang: 'Minggu Siang',
    },
    STATUS_LABELS: {
      BELUM_KONFIRMASI: 'Belum Konfirmasi',
      HADIR: 'Hadir',
      PERWAKILAN: 'Perwakilan',
      TIDAK_HADIR: 'Tidak Hadir',
    },
    DELIVERY_METHODS: [
      { id: 'TITIP_KANTOR', label: 'Ikut / Titip Kantor' },
      { id: 'KIRIM_RUMAH', label: 'Kirim ke Rumah' },
      { id: 'KIRIM_POS', label: 'Kirim Pos' },
    ],
    DELIVERY_LABELS: {
      BELUM_DIATUR: 'Ikut Kantor (Default)',
      TITIP_KANTOR: 'Ikut / Titip Kantor',
      KIRIM_RUMAH: 'Kirim ke Rumah',
      KIRIM_POS: 'Kirim Pos',
    },
    DELIVERY_STATUS_LABELS: {
      BELUM_DIKIRIM: 'Belum Dikirim',
      TERKIRIM: 'Sudah Terkirim',
    },
  };
})(window);
