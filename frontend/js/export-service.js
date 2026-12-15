(function (global) {
  'use strict';

  var cfg = global.UNDANGANKU_CONFIG;

  function dateStamp() {
    return new Date().toISOString().slice(0, 10);
  }

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function resolveDeliveryAddress(guest, groupById) {
    var method = guest.delivery_method || 'BELUM_DIATUR';
    if (method === 'TITIP_KANTOR' || method === 'BELUM_DIATUR') {
      var officeGrp = groupById[guest.delivery_office_group_id || guest.group_id];
      if (!officeGrp) return 'Ikut Kantor Instansi';
      return officeGrp.office_address
        ? officeGrp.name + ' — ' + officeGrp.office_address
        : 'Ikut Kantor ' + officeGrp.name;
    }
    if (method === 'KIRIM_RUMAH') {
      return guest.delivery_address || 'Antar ke Rumah (kurir tahu lokasi)';
    }
    if (method === 'KIRIM_POS') {
      return guest.delivery_address || '-';
    }
    return '-';
  }

  function buildExportRows(groups, guests, sessionId) {
    var groupById = {};
    groups.forEach(function (g) {
      groupById[g.id] = g;
    });

    var targetGroups = sessionId
      ? groups.filter(function (g) {
          return g.session === sessionId;
        })
      : groups.slice();

    var rows = [];
    targetGroups.forEach(function (grp) {
      var list = guests.filter(function (gst) {
        return gst.group_id === grp.id;
      });
      list.forEach(function (gst, idx) {
        var method = gst.delivery_method || 'BELUM_DIATUR';
        rows.push({
          No: idx + 1,
          Sesi: cfg.SESSION_LABELS[grp.session] || grp.session,
          'Instansi / Kelompok': grp.name,
          'Sub-Bagian / Bani': gst.subgroup || '-',
          'Nama Tamu Undangan': gst.name,
          Jabatan: gst.jabatan || '-',
          'Kota / Kab.': gst.kota || '-',
          'Jalur Pengiriman': cfg.DELIVERY_LABELS[method] || method,
          'Alamat / Tujuan Kirim': resolveDeliveryAddress(gst, groupById),
          'Kurir / Ekspedisi': gst.courier_name || '-',
          'No. Resi': gst.tracking_number || '-',
          'No. HP / Catatan Kirim':
            [gst.delivery_phone, gst.delivery_note].filter(Boolean).join(' · ') || '-',
          'Status Kirim':
            cfg.DELIVERY_STATUS_LABELS[gst.delivery_status || 'BELUM_DIKIRIM'] ||
            'Belum Dikirim',
          'Status Kehadiran': cfg.STATUS_LABELS[gst.status] || gst.status || 'Belum Konfirmasi',
          'Catatan Pindah': gst.origin_note || '-',
        });
      });
    });

    return rows;
  }

  function exportExcel(groups, guests, activeSession) {
    var stamp = dateStamp();
    var allRows = buildExportRows(groups, guests, null);
    var activeRows = buildExportRows(groups, guests, activeSession);
    var activeLabel = cfg.SESSION_LABELS[activeSession] || activeSession;

    if (typeof global.XLSX !== 'undefined') {
      var wb = global.XLSX.utils.book_new();
      var cols = [
        { wch: 6 },
        { wch: 15 },
        { wch: 24 },
        { wch: 28 },
        { wch: 40 },
        { wch: 16 },
        { wch: 36 },
        { wch: 22 },
        { wch: 16 },
        { wch: 18 },
        { wch: 24 },
      ];

      var wsAll = global.XLSX.utils.json_to_sheet(
        allRows.length ? allRows : [{ Info: 'Belum ada data tamu' }]
      );
      wsAll['!cols'] = cols;
      global.XLSX.utils.book_append_sheet(wb, wsAll, 'Semua Undangan');

      var wsTab = global.XLSX.utils.json_to_sheet(
        activeRows.length ? activeRows : [{ Info: 'Belum ada tamu di ' + activeLabel }]
      );
      wsTab['!cols'] = cols;
      global.XLSX.utils.book_append_sheet(wb, wsTab, activeLabel.slice(0, 31));

      var filename = 'UndanganKu-Semua-' + stamp + '.xlsx';
      global.XLSX.writeFile(wb, filename);
      return { filename: filename, count: allRows.length, mode: 'xlsx' };
    }

    var headers = Object.keys(allRows[0] || { Info: '' });
    var trs = allRows
      .map(function (r) {
        return (
          '<tr>' +
          headers
            .map(function (h) {
              return '<td>' + escapeHtml(r[h]) + '</td>';
            })
            .join('') +
          '</tr>'
        );
      })
      .join('');
    var html =
      '<html><head><meta charset="utf-8"></head><body><table border="1"><thead><tr>' +
      headers
        .map(function (h) {
          return '<th>' + escapeHtml(h) + '</th>';
        })
        .join('') +
      '</tr></thead><tbody>' +
      trs +
      '</tbody></table></body></html>';

    var xlsFilename = 'UndanganKu-Semua-' + stamp + '.xls';
    triggerDownload(new Blob([html], { type: 'application/vnd.ms-excel' }), xlsFilename);
    return { filename: xlsFilename, count: allRows.length, mode: 'xls' };
  }

  function exportDistributionExcel(groups, guests) {
    var stamp = dateStamp();
    var groupById = {};
    groups.forEach(function (g) {
      groupById[g.id] = g;
    });

    function mapByMethod(methods) {
      var list = guests.filter(function (g) {
        return methods.indexOf(g.delivery_method || 'BELUM_DIATUR') !== -1;
      });
      return list.map(function (gst, idx) {
        var grp = groupById[gst.group_id];
        return {
          No: idx + 1,
          'Nama Tamu': gst.name,
          Jabatan: gst.jabatan || '-',
          Instansi: grp ? grp.name : '-',
          'Sub-Bagian': gst.subgroup || '-',
          'Kota / Kab.': gst.kota || '-',
          'No. HP Penerima': gst.delivery_phone || '-',
          'Alamat / Kantor Tujuan': resolveDeliveryAddress(gst, groupById),
          'Kurir / Ekspedisi': gst.courier_name || '-',
          'No. Resi': gst.tracking_number || '-',
          'Catatan Kirim': gst.delivery_note || '-',
          'Status Kirim':
            cfg.DELIVERY_STATUS_LABELS[gst.delivery_status || 'BELUM_DIKIRIM'] ||
            'Belum Dikirim',
        };
      });
    }

    if (typeof global.XLSX !== 'undefined') {
      var wb = global.XLSX.utils.book_new();
      var sheets = [
        { name: 'Ikut & Titip Kantor', methods: ['BELUM_DIATUR', 'TITIP_KANTOR'] },
        { name: 'Antar ke Rumah', methods: ['KIRIM_RUMAH'] },
        { name: 'Kirim Pos', methods: ['KIRIM_POS'] },
      ];
      sheets.forEach(function (s) {
        var rows = mapByMethod(s.methods);
        var ws = global.XLSX.utils.json_to_sheet(
          rows.length ? rows : [{ Info: 'Tidak ada data pada kategori ' + s.name }]
        );
        ws['!cols'] = [
          { wch: 6 },
          { wch: 38 },
          { wch: 24 },
          { wch: 26 },
          { wch: 40 },
          { wch: 16 },
          { wch: 24 },
          { wch: 16 },
        ];
        global.XLSX.utils.book_append_sheet(wb, ws, s.name);
      });
      var filename = 'Distribusi-UndanganKu-' + stamp + '.xlsx';
      global.XLSX.writeFile(wb, filename);
      return { filename: filename, count: guests.length };
    }

    return exportExcel(groups, guests, 'sabtu_pagi');
  }

  function exportJsonBackup(groups, guests) {
    var payload = {
      app: 'UndanganKu',
      exported_at: new Date().toISOString(),
      groups: groups,
      guests: guests,
    };
    var filename = 'undanganku-backup-' + dateStamp() + '.json';
    triggerDownload(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      filename
    );
    return filename;
  }

  function downloadImportTemplate() {
    var rows = [
      {
        'Nama Tamu': 'KH. Ahmad Contoh',
        Jabatan: 'Pengasuh Pondok Pesantren',
        'Instansi / Kelompok': 'PP. BAHRUL ULUM',
        'Sub-Bagian / Bani': 'Bani Tambakberas',
        'Kota / Kab.': 'Jombang',
        'No. HP': '081234567890',
        Alamat: 'Jl. KH. Abdul Wahab Chasbullah, Jombang',
      },
      {
        'Nama Tamu': 'Dr. H. Muhammad Contoh, M.Ag.',
        Jabatan: 'Ketua Bidang',
        'Instansi / Kelompok': 'MUI JAWA TIMUR',
        'Sub-Bagian / Bani': 'Pengurus Harian',
        'Kota / Kab.': 'Surabaya',
        'No. HP': '',
        Alamat: '',
      },
    ];
    if (typeof global.XLSX !== 'undefined') {
      var wb = global.XLSX.utils.book_new();
      var ws = global.XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [
        { wch: 34 },
        { wch: 28 },
        { wch: 24 },
        { wch: 24 },
        { wch: 18 },
        { wch: 16 },
        { wch: 36 },
      ];
      global.XLSX.utils.book_append_sheet(wb, ws, 'Template Import');
      var filename = 'Template-Import-UndanganKu.xlsx';
      global.XLSX.writeFile(wb, filename);
      return filename;
    }
    return '';
  }

  async function parseGuestSpreadsheet(file) {
    if (typeof global.XLSX === 'undefined') {
      throw new Error('Library pembaca Excel (XLSX) belum termuat.');
    }
    var buf = await file.arrayBuffer();
    var wb = global.XLSX.read(buf, { type: 'array' });
    var firstSheetName = wb.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('File Excel tidak memiliki sheet.');
    }
    var ws = wb.Sheets[firstSheetName];
    var rawRows = global.XLSX.utils.sheet_to_json(ws, { defval: '' });
    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      throw new Error('Tidak ada baris data pada sheet pertama.');
    }

    function pickField(obj, candidates) {
      var keys = Object.keys(obj);
      for (var i = 0; i < candidates.length; i++) {
        var needle = candidates[i];
        for (var j = 0; j < keys.length; j++) {
          var normKey = String(keys[j])
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');
          if (normKey.indexOf(needle) !== -1) {
            var val = String(obj[keys[j]] || '').trim();
            if (val) return val;
          }
        }
      }
      return '';
    }

    return rawRows
      .map(function (r, idx) {
        return {
          rowNum: idx + 2,
          name: pickField(r, ['namatamu', 'namalengkap', 'nama']),
          jabatan: pickField(r, ['jabatan', 'kedudukan', 'posisi']),
          group_name: pickField(r, ['instansi', 'kelompok', 'group']),
          subgroup: pickField(r, ['subbagian', 'bani', 'bagian', 'bidang']),
          kota: pickField(r, ['kota', 'kabupaten', 'kabkota', 'kab', 'wilayah']),
          delivery_phone: pickField(r, ['nohp', 'hp', 'wa', 'whatsapp', 'telepon', 'telp']),
          delivery_address: pickField(r, ['alamat', 'address', 'lokasi']),
        };
      })
      .filter(function (item) {
        return Boolean(item.name);
      });
  }

  function exportInvitedExcel(groups, guests) {
    var stamp = dateStamp();
    var invitedGuests = (guests || []).filter(function (g) {
      return Boolean(g.is_invited);
    });
    var rows = buildExportRows(groups, invitedGuests, null);

    if (typeof global.XLSX !== 'undefined') {
      var wb = global.XLSX.utils.book_new();
      var cols = [
        { wch: 6 },
        { wch: 15 },
        { wch: 24 },
        { wch: 28 },
        { wch: 40 },
        { wch: 16 },
        { wch: 36 },
        { wch: 22 },
        { wch: 16 },
        { wch: 18 },
        { wch: 24 },
      ];
      var ws = global.XLSX.utils.json_to_sheet(
        rows.length ? rows : [{ Info: 'Belum ada tamu yang ditandai Diundang' }]
      );
      ws['!cols'] = cols;
      global.XLSX.utils.book_append_sheet(wb, ws, 'Yang Diundang');

      var filename = 'UndanganKu-Diundang-' + stamp + '.xlsx';
      global.XLSX.writeFile(wb, filename);
      return { filename: filename, count: rows.length, mode: 'xlsx' };
    }

    var csvHeader = 'No,Sesi,Instansi / Grup,Sub Bagian,Nama Tamu,Status,Jabatan,Metode Kirim,Status Kirim,No HP / WA,Alamat / Kantor\n';
    var csvBody = rows
      .map(function (r) {
        return [
          r['No'],
          r['Sesi'],
          r['Instansi / Grup'],
          r['Sub Bagian'],
          r['Nama Tamu'],
          r['Status'],
          r['Jabatan'],
          r['Metode Kirim'],
          r['Status Kirim'],
          r['No HP / WA'],
          r['Alamat / Kantor'],
        ]
          .map(function (v) {
            return '"' + String(v || '').replace(/"/g, '""') + '"';
          })
          .join(',');
      })
      .join('\n');
    var blob = new Blob(['\uFEFF' + csvHeader + csvBody], {
      type: 'text/csv;charset=utf-8;',
    });
    var csvName = 'UndanganKu-Diundang-' + stamp + '.csv';
    triggerDownload(blob, csvName);
    return { filename: csvName, count: rows.length, mode: 'csv' };
  }

  function exportPrintedStatusExcel(groups, guests) {
    var stamp = dateStamp();
    var groupById = {};
    (groups || []).forEach(function (g) {
      groupById[g.id] = g;
    });
    var rows = (guests || []).map(function (gst, idx) {
      var grp = groupById[gst.group_id];
      var sesLabel = grp && cfg.SESSION_LABELS ? cfg.SESSION_LABELS[grp.session] || grp.session : '-';
      return {
        No: idx + 1,
        Sesi: sesLabel,
        'Instansi / Grup': grp ? grp.name : '-',
        'Sub Bagian': gst.subgroup || '-',
        'Nama Tamu': gst.name,
        Jabatan: gst.jabatan || '-',
        'Status Undangan': gst.is_invited ? 'Diundang' : 'Belum Diundang',
        'Status Cetak': gst.is_printed ? 'Tercetak' : 'Belum Cetak',
        'Kloter Cetak': gst.print_batch ? 'Kloter #' + gst.print_batch : '-',
        'Kota / Alamat': gst.delivery_address || gst.kota || '-',
      };
    });

    if (typeof global.XLSX !== 'undefined') {
      var wb = global.XLSX.utils.book_new();
      var ws = global.XLSX.utils.json_to_sheet(
        rows.length ? rows : [{ Info: 'Tidak ada data tamu pada filter ini' }]
      );
      ws['!cols'] = [
        { wch: 6 },
        { wch: 14 },
        { wch: 24 },
        { wch: 24 },
        { wch: 38 },
        { wch: 24 },
        { wch: 16 },
        { wch: 15 },
        { wch: 14 },
        { wch: 28 },
      ];
      global.XLSX.utils.book_append_sheet(wb, ws, 'Status Cetak');
      var filename = 'UndanganKu-Status-Cetak-' + stamp + '.xlsx';
      global.XLSX.writeFile(wb, filename);
      return { filename: filename, count: rows.length, mode: 'xlsx' };
    }

    var csvHeader = 'No,Sesi,Instansi / Grup,Sub Bagian,Nama Tamu,Jabatan,Status Undangan,Status Cetak,Kloter Cetak,Kota / Alamat\n';
    var csvBody = rows
      .map(function (r) {
        return [
          r['No'],
          r['Sesi'],
          r['Instansi / Grup'],
          r['Sub Bagian'],
          r['Nama Tamu'],
          r['Jabatan'],
          r['Status Undangan'],
          r['Status Cetak'],
          r['Kloter Cetak'],
          r['Kota / Alamat'],
        ]
          .map(function (v) {
            return '"' + String(v || '').replace(/"/g, '""') + '"';
          })
          .join(',');
      })
      .join('\n');
    var blob = new Blob(['\uFEFF' + csvHeader + csvBody], {
      type: 'text/csv;charset=utf-8;',
    });
    var csvName = 'UndanganKu-Status-Cetak-' + stamp + '.csv';
    triggerDownload(blob, csvName);
    return { filename: csvName, count: rows.length, mode: 'csv' };
  }

  global.UndanganExport = {
    exportExcel: exportExcel,
    exportInvitedExcel: exportInvitedExcel,
    exportPrintedStatusExcel: exportPrintedStatusExcel,
    exportDistributionExcel: exportDistributionExcel,
    exportJsonBackup: exportJsonBackup,
    downloadImportTemplate: downloadImportTemplate,
    parseGuestSpreadsheet: parseGuestSpreadsheet,
  };
})(window);
