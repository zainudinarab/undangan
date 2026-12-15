'use strict';

var express = require('express');
var authMiddleware = require('../middleware/auth');
var db = require('../storage/db');

var VALID_SESSIONS = ['sabtu_pagi', 'sabtu_sore', 'minggu_siang'];
var VALID_STATUSES = ['BELUM_KONFIRMASI', 'HADIR', 'PERWAKILAN', 'TIDAK_HADIR'];
var VALID_DELIVERY_METHODS = ['BELUM_DIATUR', 'TITIP_KANTOR', 'KIRIM_RUMAH', 'KIRIM_POS'];
var VALID_DELIVERY_STATUSES = ['BELUM_DIKIRIM', 'TERKIRIM'];

function normalizeText(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
}

function buildDeliveryPatch(body, groups, fallbackGroupId, currentGuest) {
  var src = body || {};
  var cur = currentGuest || {};
  var method =
    src.delivery_method !== undefined
      ? String(src.delivery_method)
      : cur.delivery_method || 'BELUM_DIATUR';

  if (VALID_DELIVERY_METHODS.indexOf(method) === -1) {
    return { error: 'Metode pengiriman tidak valid.' };
  }

  var status =
    src.delivery_status !== undefined
      ? String(src.delivery_status)
      : cur.delivery_status || 'BELUM_DIKIRIM';
  if (VALID_DELIVERY_STATUSES.indexOf(status) === -1) {
    status = 'BELUM_DIKIRIM';
  }

  var address =
    src.delivery_address !== undefined
      ? normalizeText(src.delivery_address)
      : normalizeText(cur.delivery_address || '');
  var phone =
    src.delivery_phone !== undefined
      ? normalizeText(src.delivery_phone)
      : normalizeText(cur.delivery_phone || '');
  var note =
    src.delivery_note !== undefined
      ? normalizeText(src.delivery_note)
      : normalizeText(cur.delivery_note || '');
  var officeGroupId =
    src.delivery_office_group_id !== undefined
      ? String(src.delivery_office_group_id || '')
      : String(cur.delivery_office_group_id || '');
  var courierName =
    src.courier_name !== undefined
      ? normalizeText(src.courier_name)
      : normalizeText(cur.courier_name || '');
  var courierPhone =
    src.courier_phone !== undefined
      ? normalizeText(src.courier_phone)
      : normalizeText(cur.courier_phone || '');
  var trackingNumber =
    src.tracking_number !== undefined
      ? normalizeText(src.tracking_number)
      : normalizeText(cur.tracking_number || '');

  if (method === 'TITIP_KANTOR') {
    var targetOfficeId = officeGroupId || fallbackGroupId;
    var officeGrp = groups.find(function (g) {
      return g.id === targetOfficeId;
    });
    if (!officeGrp) {
      return { error: 'Kantor instansi tujuan tidak ditemukan.' };
    }
    officeGroupId = officeGrp.id;
    address = '';
    courierName = '';
    courierPhone = '';
    trackingNumber = '';
  } else if (method === 'KIRIM_POS') {
    // Alamat pos bersifat opsional agar Pimpinan bisa memilah dulu; Admin melengkapi bertahap nanti
    officeGroupId = '';
  } else if (method === 'KIRIM_RUMAH') {
    // Pengiriman ke rumah tidak mewajibkan alamat lengkap (kurir sudah mengetahui rumah tamu)
    officeGroupId = '';
    trackingNumber = '';
  } else {
    // BELUM_DIATUR -> otomatis ikut alamat kantor instansi tamu
    officeGroupId = '';
    address = '';
    courierName = '';
    courierPhone = '';
    trackingNumber = '';
  }

  return {
    patch: {
      delivery_method: method,
      delivery_office_group_id: officeGroupId,
      delivery_address: address,
      delivery_phone: phone,
      delivery_note: note,
      courier_name: courierName,
      courier_phone: courierPhone,
      tracking_number: trackingNumber,
      delivery_status: status,
    },
  };
}

function normalizeKey(value) {
  return normalizeText(value).toLowerCase();
}

function isDeletedGuest(guest) {
  return Boolean(guest && guest.deleted_at);
}

var router = express.Router();
router.use(authMiddleware.requireAuth);

// GET /api/board
router.get('/board', async function (req, res, next) {
  try {
    var groups = await db.getCollection('groups');
    var allGuests = await db.getCollection('guests');
    var activeGuests = allGuests.filter(function (g) {
      return !isDeletedGuest(g);
    });
    var trashCount = allGuests.length - activeGuests.length;
    return res.json({
      success: true,
      data: {
        groups: groups,
        guests: activeGuests,
        trash_count: req.user && req.user.role === 'ADMIN' ? trashCount : 0,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/guests/trash (Admin only — melihat data tamu yang dihapus beserta catatan penghapusnya)
router.get('/guests/trash', authMiddleware.requireAdmin, async function (req, res, next) {
  try {
    var groups = await db.getCollection('groups');
    var groupById = {};
    groups.forEach(function (g) {
      groupById[g.id] = g;
    });

    var allGuests = await db.getCollection('guests');
    var trashed = allGuests
      .filter(isDeletedGuest)
      .sort(function (a, b) {
        return String(b.deleted_at || '').localeCompare(String(a.deleted_at || ''));
      })
      .map(function (gst) {
        var grp = groupById[gst.group_id];
        return Object.assign({}, gst, {
          group_name: grp ? grp.name : 'Kelompok sudah dihapus',
          session: grp ? grp.session : '',
        });
      });

    return res.json({
      success: true,
      data: trashed,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/groups
router.post('/groups', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var name = normalizeText(req.body && req.body.name);
    var session = String((req.body && req.body.session) || 'sabtu_pagi');

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Nama instansi / kelompok wajib diisi.',
      });
    }
    if (VALID_SESSIONS.indexOf(session) === -1) {
      return res.status(400).json({
        success: false,
        message: 'Sesi harus salah satu dari: sabtu_pagi, sabtu_sore, minggu_siang.',
      });
    }

    var groups = await db.getCollection('groups');
    var duplicate = groups.find(function (g) {
      return g.session === session && normalizeKey(g.name) === normalizeKey(name);
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Kelompok "' + name + '" sudah ada pada sesi tersebut.',
      });
    }

    var created = {
      id: db.generateId('grp'),
      name: name,
      session: session,
      office_address: normalizeText((req.body && req.body.office_address) || ''),
      office_pic: normalizeText((req.body && req.body.office_pic) || ''),
    };

    groups.push(created);
    await db.setCollection('groups', groups);

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/groups/:id
router.put('/groups/:id', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var id = req.params.id;
    var groups = await db.getCollection('groups');
    var idx = groups.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Kelompok tidak ditemukan.',
      });
    }

    var current = groups[idx];
    var nextName =
      req.body.name !== undefined ? normalizeText(req.body.name) : current.name;
    var nextSession =
      req.body.session !== undefined ? String(req.body.session) : current.session;

    if (!nextName) {
      return res.status(400).json({
        success: false,
        message: 'Nama kelompok tidak boleh kosong.',
      });
    }
    if (VALID_SESSIONS.indexOf(nextSession) === -1) {
      return res.status(400).json({
        success: false,
        message: 'Sesi tidak valid.',
      });
    }

    var nextOfficeAddress =
      req.body.office_address !== undefined
        ? normalizeText(req.body.office_address)
        : current.office_address || '';
    var nextOfficePic =
      req.body.office_pic !== undefined
        ? normalizeText(req.body.office_pic)
        : current.office_pic || '';

    groups[idx] = {
      id: current.id,
      name: nextName,
      session: nextSession,
      office_address: nextOfficeAddress,
      office_pic: nextOfficePic,
    };
    await db.setCollection('groups', groups);

    return res.json({
      success: true,
      data: groups[idx],
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/groups/:id
router.delete('/groups/:id', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var id = req.params.id;
    var groups = await db.getCollection('groups');
    var exists = groups.some(function (g) {
      return g.id === id;
    });
    if (!exists) {
      return res.status(404).json({
        success: false,
        message: 'Kelompok tidak ditemukan.',
      });
    }

    var guests = await db.getCollection('guests');
    var nextGroups = groups.filter(function (g) {
      return g.id !== id;
    });
    var nextGuests = guests.filter(function (guest) {
      return guest.group_id !== id;
    });

    await db.setCollection('groups', nextGroups);
    await db.setCollection('guests', nextGuests);

    return res.json({
      success: true,
      data: {
        id: id,
        removed_guests: guests.length - nextGuests.length,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/groups/:id/move-session (Pindah 1 group penuh atau 1 sub-bagian ke sesi lain — Admin, Panitia, Pimpinan)
router.post('/groups/:id/move-session', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var id = req.params.id;
    var targetSession = String((req.body && req.body.target_session) || '');
    var targetSubgroup =
      req.body && req.body.subgroup !== undefined ? normalizeText(req.body.subgroup) : '';

    if (VALID_SESSIONS.indexOf(targetSession) === -1) {
      return res.status(400).json({
        success: false,
        message: 'Sesi tujuan tidak valid.',
      });
    }

    var groups = await db.getCollection('groups');
    var srcIdx = groups.findIndex(function (g) {
      return g.id === id;
    });
    if (srcIdx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Kelompok tidak ditemukan.',
      });
    }

    var sourceGroup = groups[srcIdx];
    if (sourceGroup.session === targetSession) {
      return res.status(400).json({
        success: false,
        message: 'Kelompok sudah berada di sesi tersebut.',
      });
    }

    var guests = await db.getCollection('guests');
    var existingTarget = groups.find(function (g) {
      return (
        g.id !== sourceGroup.id &&
        g.session === targetSession &&
        normalizeKey(g.name) === normalizeKey(sourceGroup.name)
      );
    });

    var movedCount = 0;

    if (!targetSubgroup) {
      // Pindahkan seluruh group
      if (!existingTarget) {
        groups[srcIdx] = Object.assign({}, sourceGroup, { session: targetSession });
        movedCount = guests.filter(function (gst) {
          return !isDeletedGuest(gst) && gst.group_id === sourceGroup.id;
        }).length;
        await db.setCollection('groups', groups);
      } else {
        guests = guests.map(function (gst) {
          var next = gst;
          if (gst.delivery_office_group_id === sourceGroup.id) {
            next = Object.assign({}, next, { delivery_office_group_id: existingTarget.id });
          }
          if (next.group_id === sourceGroup.id) {
            if (!isDeletedGuest(next)) movedCount += 1;
            next = Object.assign({}, next, { group_id: existingTarget.id });
          }
          return next;
        });
        groups = groups.filter(function (g) {
          return g.id !== sourceGroup.id;
        });
        await db.setCollection('groups', groups);
        await db.setCollection('guests', guests);
      }
    } else {
      // Pindahkan 1 sub-bagian spesifik ke group bernama sama di sesi tujuan
      var destGroup = existingTarget;
      if (!destGroup) {
        destGroup = {
          id: db.generateId('grp'),
          name: sourceGroup.name,
          session: targetSession,
          office_address: sourceGroup.office_address || '',
          office_pic: sourceGroup.office_pic || '',
        };
        groups.push(destGroup);
      }

      guests = guests.map(function (gst) {
        if (
          !isDeletedGuest(gst) &&
          gst.group_id === sourceGroup.id &&
          normalizeText(gst.subgroup || '') === targetSubgroup
        ) {
          movedCount += 1;
          return Object.assign({}, gst, {
            group_id: destGroup.id,
            origin_note: 'Pindahan dari ' + sourceGroup.name,
          });
        }
        return gst;
      });

      if (movedCount === 0) {
        return res.status(400).json({
          success: false,
          message: 'Tidak ada tamu pada sub-bagian tersebut.',
        });
      }

      await db.setCollection('groups', groups);
      await db.setCollection('guests', guests);
    }

    var activeGuests = guests.filter(function (g) {
      return !isDeletedGuest(g);
    });

    return res.json({
      success: true,
      data: {
        groups: groups,
        guests: activeGuests,
        moved_count: movedCount,
        target_session: targetSession,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests
router.post('/guests', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var name = normalizeText(req.body && req.body.name);
    var groupId = String((req.body && req.body.group_id) || '');
    var subgroup = normalizeText((req.body && req.body.subgroup) || '');
    var jabatan = normalizeText((req.body && req.body.jabatan) || '');
    var kota = normalizeText((req.body && req.body.kota) || '');
    var originNote = normalizeText((req.body && req.body.origin_note) || '');
    var status = String((req.body && req.body.status) || 'BELUM_KONFIRMASI');

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Nama tamu wajib diisi.',
      });
    }
    if (VALID_STATUSES.indexOf(status) === -1) {
      status = 'BELUM_KONFIRMASI';
    }

    var groups = await db.getCollection('groups');
    var targetGroup = groups.find(function (g) {
      return g.id === groupId;
    });
    if (!targetGroup) {
      return res.status(400).json({
        success: false,
        message: 'Kelompok tujuan tidak ditemukan.',
      });
    }

    var guests = await db.getCollection('guests');
    var nameKey = normalizeKey(name);
    var duplicate = guests.find(function (g) {
      return !isDeletedGuest(g) && g.group_id === groupId && normalizeKey(g.name) === nameKey;
    });

    if (duplicate) {
      var dupGroup = groups.find(function (grp) {
        return grp.id === duplicate.group_id;
      });
      return res.status(409).json({
        success: false,
        message:
          'Tamu "' +
          duplicate.name +
          '" sudah terdaftar di kelompok "' +
          (dupGroup ? dupGroup.name : 'ini') +
          '".',
        duplicate: duplicate,
      });
    }

    var created = {
      id: db.generateId('gst'),
      name: name,
      group_id: groupId,
      subgroup: subgroup,
      jabatan: jabatan,
      kota: kota,
      origin_note: originNote,
      status: status,
      overlap_status: '',
      overlap_note: '',
    };

    guests.push(created);
    await db.setCollection('guests', guests);

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/guests/:id (Edit nama tamu — Admin, Panitia, dan Pimpinan)
router.put('/guests/:id', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var id = req.params.id;
    var nextName = normalizeText(req.body && req.body.name);
    var hasSubgroup = req.body && req.body.subgroup !== undefined;
    var nextSubgroup = hasSubgroup ? normalizeText(req.body.subgroup) : '';
    var hasJabatan = req.body && req.body.jabatan !== undefined;
    var nextJabatan = hasJabatan ? normalizeText(req.body.jabatan) : '';
    var hasKota = req.body && req.body.kota !== undefined;
    var nextKota = hasKota ? normalizeText(req.body.kota) : '';

    if (!nextName) {
      return res.status(400).json({
        success: false,
        message: 'Nama tamu tidak boleh kosong.',
      });
    }

    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1 || isDeletedGuest(guests[idx])) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var nameKey = normalizeKey(nextName);
    var duplicate = guests.find(function (g) {
      return (
        g.id !== id &&
        !isDeletedGuest(g) &&
        g.group_id === guests[idx].group_id &&
        normalizeKey(g.name) === nameKey
      );
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Nama "' + duplicate.name + '" sudah digunakan tamu lain.',
      });
    }

    var updated = Object.assign({}, guests[idx], {
      name: nextName,
      subgroup: hasSubgroup ? nextSubgroup : guests[idx].subgroup || '',
      jabatan: hasJabatan ? nextJabatan : guests[idx].jabatan || '',
      kota: hasKota ? nextKota : guests[idx].kota || '',
      updated_at: new Date().toISOString(),
      updated_by: req.user ? req.user.nama : '',
    });

    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/guests/:id/printed (Tandai / batalkan status label tercetak — Admin & Panitia)
router.patch('/guests/:id/printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var nextPrinted = req.body && req.body.is_printed !== undefined ? Boolean(req.body.is_printed) : !current.is_printed;
    var nextBatch = nextPrinted
      ? (req.body && req.body.print_batch ? Number(req.body.print_batch) : (current.print_batch || null))
      : null;
    var nextPrintedAt = nextPrinted ? (req.body && req.body.printed_at ? String(req.body.printed_at) : (current.printed_at || new Date().toISOString())) : '';
    var updated = Object.assign({}, current, {
      is_printed: nextPrinted,
      print_batch: nextBatch,
      printed_at: nextPrintedAt,
    });
    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-printed (Tandai banyak tamu sebagai tercetak / belum cetak — Admin & Panitia)
router.post('/guests/bulk-printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var body = req.body || {};
    var guestIds = Array.isArray(body.guest_ids) ? body.guest_ids : [];
    var isPrinted = body.is_printed !== undefined ? Boolean(body.is_printed) : true;
    var printBatch = isPrinted && body.print_batch ? Number(body.print_batch) : null;
    var printedAt = isPrinted ? (body.printed_at ? String(body.printed_at) : new Date().toISOString()) : '';
    var idSet = {};
    guestIds.forEach(function (id) {
      idSet[String(id)] = true;
    });

    var guests = await db.getCollection('guests');
    var updatedCount = 0;
    var updatedGuests = [];
    var nextGuests = guests.map(function (g) {
      if (!idSet[g.id]) return g;
      updatedCount += 1;
      var u = Object.assign({}, g, {
        is_printed: isPrinted,
        print_batch: isPrinted ? (printBatch || g.print_batch || null) : null,
        printed_at: isPrinted ? printedAt : '',
      });
      updatedGuests.push(u);
      return u;
    });

    if (updatedCount > 0) {
      await db.setCollection('guests', nextGuests);
    }

    return res.json({
      success: true,
      data: {
        updated_count: updatedCount,
        guests: updatedGuests,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/guests/:id/delivery (Atur distribusi undangan per tamu — Admin, Panitia, Pimpinan)
router.patch('/guests/:id/delivery', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var id = req.params.id;
    var groups = await db.getCollection('groups');
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1 || isDeletedGuest(guests[idx])) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var built = buildDeliveryPatch(req.body, groups, current.group_id, current);
    if (built.error) {
      return res.status(400).json({
        success: false,
        message: built.error,
      });
    }

    var updated = Object.assign({}, current, built.patch, {
      updated_at: new Date().toISOString(),
      updated_by: req.user ? req.user.nama : '',
    });

    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/guests/:id/printed (Tandai / batalkan status label tercetak — Admin & Panitia)
router.patch('/guests/:id/printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var nextPrinted = req.body && req.body.is_printed !== undefined ? Boolean(req.body.is_printed) : !current.is_printed;
    var nextBatch = nextPrinted
      ? (req.body && req.body.print_batch ? Number(req.body.print_batch) : (current.print_batch || null))
      : null;
    var nextPrintedAt = nextPrinted ? (req.body && req.body.printed_at ? String(req.body.printed_at) : (current.printed_at || new Date().toISOString())) : '';
    var updated = Object.assign({}, current, {
      is_printed: nextPrinted,
      print_batch: nextBatch,
      printed_at: nextPrintedAt,
    });
    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-printed (Tandai banyak tamu sebagai tercetak / belum cetak — Admin & Panitia)
router.post('/guests/bulk-printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var body = req.body || {};
    var guestIds = Array.isArray(body.guest_ids) ? body.guest_ids : [];
    var isPrinted = body.is_printed !== undefined ? Boolean(body.is_printed) : true;
    var printBatch = isPrinted && body.print_batch ? Number(body.print_batch) : null;
    var printedAt = isPrinted ? (body.printed_at ? String(body.printed_at) : new Date().toISOString()) : '';
    var idSet = {};
    guestIds.forEach(function (id) {
      idSet[String(id)] = true;
    });

    var guests = await db.getCollection('guests');
    var updatedCount = 0;
    var updatedGuests = [];
    var nextGuests = guests.map(function (g) {
      if (!idSet[g.id]) return g;
      updatedCount += 1;
      var u = Object.assign({}, g, {
        is_printed: isPrinted,
        print_batch: isPrinted ? (printBatch || g.print_batch || null) : null,
        printed_at: isPrinted ? printedAt : '',
      });
      updatedGuests.push(u);
      return u;
    });

    if (updatedCount > 0) {
      await db.setCollection('guests', nextGuests);
    }

    return res.json({
      success: true,
      data: {
        updated_count: updatedCount,
        guests: updatedGuests,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-delivery (Atur distribusi massal per kelompok/sub-bagian atau daftar id)
router.post('/guests/bulk-delivery', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var body = req.body || {};
    var guestIds = Array.isArray(body.guest_ids) ? body.guest_ids : null;
    var groupId = body.group_id ? String(body.group_id) : '';
    var subgroupFilter =
      body.subgroup !== undefined ? normalizeText(body.subgroup) : null;

    if (!guestIds && !groupId) {
      return res.status(400).json({
        success: false,
        message: 'Pilih daftar tamu atau kelompok yang akan diatur distribusinya.',
      });
    }

    var groups = await db.getCollection('groups');
    var guests = await db.getCollection('guests');

    var built = buildDeliveryPatch(body, groups, groupId || (groups[0] && groups[0].id), {});
    if (built.error) {
      return res.status(400).json({
        success: false,
        message: built.error,
      });
    }

    var idSet = {};
    if (guestIds) {
      guestIds.forEach(function (id) {
        idSet[String(id)] = true;
      });
    }

    var now = new Date().toISOString();
    var updatedRows = [];
    var nextGuests = guests.map(function (gst) {
      if (isDeletedGuest(gst)) return gst;
      var matched = guestIds
        ? Boolean(idSet[gst.id])
        : gst.group_id === groupId &&
          (subgroupFilter === null ||
            subgroupFilter === '' ||
            normalizeText(gst.subgroup || '') === subgroupFilter);

      if (!matched) return gst;

      var targetPatch = Object.assign({}, built.patch);
      if (
        targetPatch.delivery_method === 'TITIP_KANTOR' &&
        !body.delivery_office_group_id
      ) {
        targetPatch.delivery_office_group_id = gst.group_id;
      }

      var row = Object.assign({}, gst, targetPatch, {
        updated_at: now,
        updated_by: req.user ? req.user.nama : '',
      });
      updatedRows.push(row);
      return row;
    });

    if (updatedRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada tamu aktif yang cocok untuk diperbarui.',
      });
    }

    await db.setCollection('guests', nextGuests);

    return res.json({
      success: true,
      data: {
        updated_count: updatedRows.length,
        guests: updatedRows,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-delivery-status (Tandai 1 bundel kantor / daftar tamu Terkirim atau Belum Dikirim)
router.post('/guests/bulk-delivery-status', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var body = req.body || {};
    var guestIds = Array.isArray(body.guest_ids) ? body.guest_ids : [];
    var nextStatus = String(body.delivery_status || 'TERKIRIM');

    if (guestIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pilih minimal satu tamu untuk diperbarui status kirimnya.',
      });
    }
    if (VALID_DELIVERY_STATUSES.indexOf(nextStatus) === -1) {
      return res.status(400).json({
        success: false,
        message: 'Status pengiriman tidak valid.',
      });
    }

    var idSet = {};
    guestIds.forEach(function (id) {
      idSet[String(id)] = true;
    });

    var guests = await db.getCollection('guests');
    var now = new Date().toISOString();
    var updatedRows = [];
    var nextGuests = guests.map(function (gst) {
      if (isDeletedGuest(gst) || !idSet[gst.id]) return gst;
      var row = Object.assign({}, gst, {
        delivery_status: nextStatus,
        updated_at: now,
        updated_by: req.user ? req.user.nama : '',
      });
      updatedRows.push(row);
      return row;
    });

    if (updatedRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tidak ada tamu aktif yang ditemukan.',
      });
    }

    await db.setCollection('guests', nextGuests);

    return res.json({
      success: true,
      data: {
        updated_count: updatedRows.length,
        delivery_status: nextStatus,
        guests: updatedRows,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/:id/move (Admin, Panitia, dan Pimpinan — dukung group_id ATAU target_session)
router.post('/guests/:id/move', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var id = req.params.id;
    var targetGroupId = String((req.body && req.body.group_id) || '');
    var targetSession = String((req.body && req.body.target_session) || '');
    var hasSubgroup = req.body && req.body.subgroup !== undefined;
    var targetSubgroup = hasSubgroup ? normalizeText(req.body.subgroup) : '';

    var groups = await db.getCollection('groups');
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1 || isDeletedGuest(guests[idx])) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var oldGroup = groups.find(function (g) {
      return g.id === current.group_id;
    });

    var targetGroup = null;
    var groupsChanged = false;

    if (targetGroupId) {
      targetGroup = groups.find(function (g) {
        return g.id === targetGroupId;
      });
      if (!targetGroup) {
        return res.status(400).json({
          success: false,
          message: 'Kelompok tujuan tidak ditemukan.',
        });
      }
    } else if (targetSession) {
      if (VALID_SESSIONS.indexOf(targetSession) === -1) {
        return res.status(400).json({
          success: false,
          message: 'Sesi tujuan tidak valid.',
        });
      }
      var desiredName = oldGroup ? oldGroup.name : 'Tamu Pindahan';
      targetGroup = groups.find(function (g) {
        return (
          g.session === targetSession &&
          normalizeKey(g.name) === normalizeKey(desiredName)
        );
      });
      if (!targetGroup) {
        targetGroup = {
          id: db.generateId('grp'),
          name: desiredName,
          session: targetSession,
          office_address: oldGroup ? oldGroup.office_address || '' : '',
          office_pic: oldGroup ? oldGroup.office_pic || '' : '',
        };
        groups.push(targetGroup);
        groupsChanged = true;
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Pilih kelompok atau sesi tujuan pemindahan.',
      });
    }

    var nextSubgroup =
      hasSubgroup && (targetSubgroup || targetGroupId)
        ? targetSubgroup
        : current.subgroup || '';

    var updated = Object.assign({}, current, {
      group_id: targetGroup.id,
      subgroup: nextSubgroup,
      origin_note:
        oldGroup && oldGroup.id !== targetGroup.id
          ? 'Pindahan dari ' + oldGroup.name
          : current.origin_note || '',
    });

    guests[idx] = updated;
    if (groupsChanged) {
      await db.setCollection('groups', groups);
    }
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: {
        guest: updated,
        groups: groups,
        oldGroupName: oldGroup ? oldGroup.name : '',
        newGroupName: targetGroup.name,
        targetSession: targetGroup.session,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/guests/:id/status
router.patch('/guests/:id/status', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var requestedStatus = req.body && req.body.status;
    var nextStatus = requestedStatus;

    if (!nextStatus) {
      var curIdx = VALID_STATUSES.indexOf(current.status);
      nextStatus = VALID_STATUSES[(curIdx + 1) % VALID_STATUSES.length];
    }

    if (VALID_STATUSES.indexOf(nextStatus) === -1) {
      return res.status(400).json({
        success: false,
        message: 'Status tamu tidak valid.',
      });
    }

    var updated = Object.assign({}, current, { status: nextStatus });
    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/guests/:id/printed (Tandai / batalkan status label tercetak — Admin & Panitia)
router.patch('/guests/:id/printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var nextPrinted = req.body && req.body.is_printed !== undefined ? Boolean(req.body.is_printed) : !current.is_printed;
    var nextBatch = nextPrinted
      ? (req.body && req.body.print_batch ? Number(req.body.print_batch) : (current.print_batch || null))
      : null;
    var nextPrintedAt = nextPrinted ? (req.body && req.body.printed_at ? String(req.body.printed_at) : (current.printed_at || new Date().toISOString())) : '';
    var updated = Object.assign({}, current, {
      is_printed: nextPrinted,
      print_batch: nextBatch,
      printed_at: nextPrintedAt,
    });
    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-printed (Tandai banyak tamu sebagai tercetak / belum cetak — Admin & Panitia)
router.post('/guests/bulk-printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var body = req.body || {};
    var guestIds = Array.isArray(body.guest_ids) ? body.guest_ids : [];
    var isPrinted = body.is_printed !== undefined ? Boolean(body.is_printed) : true;
    var printBatch = isPrinted && body.print_batch ? Number(body.print_batch) : null;
    var printedAt = isPrinted ? (body.printed_at ? String(body.printed_at) : new Date().toISOString()) : '';
    var idSet = {};
    guestIds.forEach(function (id) {
      idSet[String(id)] = true;
    });

    var guests = await db.getCollection('guests');
    var updatedCount = 0;
    var updatedGuests = [];
    var nextGuests = guests.map(function (g) {
      if (!idSet[g.id]) return g;
      updatedCount += 1;
      var u = Object.assign({}, g, {
        is_printed: isPrinted,
        print_batch: isPrinted ? (printBatch || g.print_batch || null) : null,
        printed_at: isPrinted ? printedAt : '',
      });
      updatedGuests.push(u);
      return u;
    });

    if (updatedCount > 0) {
      await db.setCollection('guests', nextGuests);
    }

    return res.json({
      success: true,
      data: {
        updated_count: updatedCount,
        guests: updatedGuests,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/guests/:id/invite
router.patch('/guests/:id/invite', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var nextInvited = req.body && req.body.is_invited !== undefined ? Boolean(req.body.is_invited) : !current.is_invited;
    var updated = Object.assign({}, current, { is_invited: nextInvited });
    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/guests/:id/printed (Tandai / batalkan status label tercetak — Admin & Panitia)
router.patch('/guests/:id/printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });
    if (idx === -1) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var current = guests[idx];
    var nextPrinted = req.body && req.body.is_printed !== undefined ? Boolean(req.body.is_printed) : !current.is_printed;
    var nextBatch = nextPrinted
      ? (req.body && req.body.print_batch ? Number(req.body.print_batch) : (current.print_batch || null))
      : null;
    var nextPrintedAt = nextPrinted ? (req.body && req.body.printed_at ? String(req.body.printed_at) : (current.printed_at || new Date().toISOString())) : '';
    var updated = Object.assign({}, current, {
      is_printed: nextPrinted,
      print_batch: nextBatch,
      printed_at: nextPrintedAt,
    });
    guests[idx] = updated;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-printed (Tandai banyak tamu sebagai tercetak / belum cetak — Admin & Panitia)
router.post('/guests/bulk-printed', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var body = req.body || {};
    var guestIds = Array.isArray(body.guest_ids) ? body.guest_ids : [];
    var isPrinted = body.is_printed !== undefined ? Boolean(body.is_printed) : true;
    var printBatch = isPrinted && body.print_batch ? Number(body.print_batch) : null;
    var printedAt = isPrinted ? (body.printed_at ? String(body.printed_at) : new Date().toISOString()) : '';
    var idSet = {};
    guestIds.forEach(function (id) {
      idSet[String(id)] = true;
    });

    var guests = await db.getCollection('guests');
    var updatedCount = 0;
    var updatedGuests = [];
    var nextGuests = guests.map(function (g) {
      if (!idSet[g.id]) return g;
      updatedCount += 1;
      var u = Object.assign({}, g, {
        is_printed: isPrinted,
        print_batch: isPrinted ? (printBatch || g.print_batch || null) : null,
        printed_at: isPrinted ? printedAt : '',
      });
      updatedGuests.push(u);
      return u;
    });

    if (updatedCount > 0) {
      await db.setCollection('guests', nextGuests);
    }

    return res.json({
      success: true,
      data: {
        updated_count: updatedCount,
        guests: updatedGuests,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/rename-subgroup (Ubah nama sub-bagian secara massal dalam 1 grup — Admin & Panitia)
router.post('/guests/rename-subgroup', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var body = req.body || {};
    var groupId = String(body.group_id || '').trim();
    var oldSub = normalizeText(body.old_subgroup || '');
    var newSub = normalizeText(body.new_subgroup || '');
    var nextKota = normalizeText(body.kota || '');
    if (!groupId || !oldSub || !newSub) {
      return res.status(400).json({
        success: false,
        message: 'Group ID, nama sub-bagian lama, dan nama baru wajib diisi.',
      });
    }

    var guests = await db.getCollection('guests');
    var updatedCount = 0;
    var nextGuests = guests.map(function (g) {
      if (g.group_id === groupId && normalizeText(g.subgroup || '') === oldSub) {
        updatedCount += 1;
        var patch = { subgroup: newSub };
        if (nextKota) patch.kota = nextKota;
        return Object.assign({}, g, patch);
      }
      return g;
    });

    if (updatedCount > 0) {
      await db.setCollection('guests', nextGuests);
    }

    return res.json({
      success: true,
      data: { updated_count: updatedCount, group_id: groupId, old_subgroup: oldSub, new_subgroup: newSub },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-import (Import daftar tamu dari Excel/CSV — Admin & Panitia)
router.post('/guests/bulk-import', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var body = req.body || {};
    var items = Array.isArray(body.items) ? body.items : [];
    var defaultGroupId = String(body.default_group_id || '');
    var defaultSession =
      VALID_SESSIONS.indexOf(String(body.default_session || '')) !== -1
        ? String(body.default_session)
        : VALID_SESSIONS[0];

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada baris data tamu untuk diimpor.',
      });
    }
    if (items.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Maksimal 500 baris dalam sekali import.',
      });
    }

    var groups = await db.getCollection('groups');
    var guests = await db.getCollection('guests');

    var fallbackGroup = groups.find(function (g) {
      return g.id === defaultGroupId;
    });

    var existingKeys = {};
    guests.forEach(function (g) {
      if (isDeletedGuest(g)) return;
      existingKeys[String(g.group_id) + '|' + normalizeKey(g.name)] = true;
    });

    var groupsChanged = false;
    var createdGuests = [];
    var skippedCount = 0;
    var nowIso = new Date().toISOString();
    var actorName = req.user ? req.user.nama : '';

    items.forEach(function (item) {
      var cleanName = normalizeText(item && item.name);
      if (!cleanName) {
        skippedCount += 1;
        return;
      }

      var targetGroup = null;
      var itemGroupName = normalizeText(item && item.group_name);
      var itemSession =
        item && VALID_SESSIONS.indexOf(String(item.session || '')) !== -1
          ? String(item.session)
          : defaultSession;

      if (itemGroupName) {
        targetGroup = groups.find(function (g) {
          return g.session === itemSession && normalizeKey(g.name) === normalizeKey(itemGroupName);
        });
        if (!targetGroup) {
          targetGroup = groups.find(function (g) {
            return normalizeKey(g.name) === normalizeKey(itemGroupName);
          });
        }
        if (!targetGroup) {
          targetGroup = {
            id: db.generateId('grp'),
            name: itemGroupName,
            session: itemSession,
            office_address: '',
            office_pic: '',
          };
          groups.push(targetGroup);
          groupsChanged = true;
        }
      } else {
        targetGroup = fallbackGroup;
      }

      if (!targetGroup) {
        skippedCount += 1;
        return;
      }

      var dupKey = String(targetGroup.id) + '|' + normalizeKey(cleanName);
      if (existingKeys[dupKey]) {
        skippedCount += 1;
        return;
      }
      existingKeys[dupKey] = true;

      var created = {
        id: db.generateId('gst'),
        name: cleanName,
        group_id: targetGroup.id,
        subgroup: normalizeText((item && item.subgroup) || ''),
        jabatan: normalizeText((item && item.jabatan) || ''),
        kota: normalizeText((item && item.kota) || ''),
        origin_note: 'Import Excel',
        status: 'BELUM_KONFIRMASI',
        delivery_method: 'BELUM_DIATUR',
        delivery_phone: normalizeText((item && item.delivery_phone) || ''),
        delivery_address: normalizeText((item && item.delivery_address) || ''),
        overlap_status: '',
        overlap_note: '',
        created_at: nowIso,
        created_by: actorName,
      };
      guests.push(created);
      createdGuests.push(created);
    });

    if (createdGuests.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Semua baris kosong atau sudah terdaftar di kelompok tujuan.',
      });
    }

    if (groupsChanged) {
      await db.setCollection('groups', groups);
    }
    await db.setCollection('guests', guests);

    return res.status(201).json({
      success: true,
      data: {
        created_count: createdGuests.length,
        skipped_count: skippedCount,
        created_guests: createdGuests,
        groups: groupsChanged ? groups : null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/bulk-delete (Soft delete beberapa tamu sekaligus — masuk Sampah)
router.post('/guests/bulk-delete', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var guestIds = Array.isArray(req.body && req.body.guest_ids)
      ? req.body.guest_ids.map(function (id) {
          return String(id || '');
        })
      : [];
    if (guestIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pilih minimal satu tamu untuk dihapus.',
      });
    }
    var idSet = {};
    guestIds.forEach(function (id) {
      if (id) idSet[id] = true;
    });

    var guests = await db.getCollection('guests');
    var deletedCount = 0;
    var nowIso = new Date().toISOString();
    var nextGuests = guests.map(function (g) {
      if (!idSet[g.id] || isDeletedGuest(g)) return g;
      deletedCount += 1;
      return Object.assign({}, g, {
        deleted_at: nowIso,
        deleted_by_id: req.user.id,
        deleted_by_nama: req.user.nama,
        deleted_by_username: req.user.username,
        deleted_by_role: req.user.role,
      });
    });

    if (deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tidak ada tamu aktif yang ditemukan.',
      });
    }

    await db.setCollection('guests', nextGuests);
    return res.json({
      success: true,
      data: { deleted_count: deletedCount },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/resolve-overlap (Tandai / reset status rangkap jabatan atau nama sama — Pimpinan, Panitia, Admin)
router.post('/guests/resolve-overlap', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var guestIds = Array.isArray(req.body && req.body.guest_ids)
      ? req.body.guest_ids.map(function (id) {
          return String(id || '');
        })
      : [];
    var overlapStatus = String((req.body && req.body.overlap_status) || '').trim().toUpperCase();
    var overlapNote = normalizeText((req.body && req.body.overlap_note) || '');

    if (guestIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pilih minimal 1 tamu yang ditinjau.',
      });
    }
    if (overlapStatus !== '' && overlapStatus !== 'RANGKAP_RESMI') {
      return res.status(400).json({
        success: false,
        message: 'Status rangkap tidak valid.',
      });
    }

    var guests = await db.getCollection('guests');
    var idSet = {};
    guestIds.forEach(function (id) {
      if (id) idSet[id] = true;
    });

    var updatedCount = 0;
    var nowIso = new Date().toISOString();
    var actorName = req.user ? req.user.nama : '';
    var nextGuests = guests.map(function (g) {
      if (!idSet[g.id] || isDeletedGuest(g)) return g;
      updatedCount += 1;
      return Object.assign({}, g, {
        overlap_status: overlapStatus,
        overlap_note: overlapStatus ? overlapNote : '',
        overlap_updated_at: nowIso,
        overlap_updated_by: actorName,
      });
    });

    if (updatedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Data tamu tidak ditemukan.',
      });
    }

    await db.setCollection('guests', nextGuests);

    return res.json({
      success: true,
      data: {
        updated_count: updatedCount,
        overlap_status: overlapStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/guests/:id (Soft delete -> masuk Sampah dengan catatan penghapus)
router.delete('/guests/:id', authMiddleware.requireGuestEditor, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });

    if (idx === -1 || isDeletedGuest(guests[idx])) {
      return res.status(404).json({
        success: false,
        message: 'Tamu tidak ditemukan.',
      });
    }

    var trashed = Object.assign({}, guests[idx], {
      deleted_at: new Date().toISOString(),
      deleted_by_id: req.user.id,
      deleted_by_nama: req.user.nama,
      deleted_by_username: req.user.username,
      deleted_by_role: req.user.role,
    });

    guests[idx] = trashed;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: {
        id: id,
        soft_deleted: true,
        guest: trashed,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/guests/:id/restore (Admin only — memulihkan tamu dari Sampah)
router.post('/guests/:id/restore', authMiddleware.requireAdmin, async function (req, res, next) {
  try {
    var id = req.params.id;
    var groups = await db.getCollection('groups');
    var guests = await db.getCollection('guests');
    var idx = guests.findIndex(function (g) {
      return g.id === id;
    });

    if (idx === -1 || !isDeletedGuest(guests[idx])) {
      return res.status(404).json({
        success: false,
        message: 'Data tamu tidak ditemukan di Sampah.',
      });
    }

    var target = guests[idx];
    var targetGroupId = (req.body && req.body.group_id) || target.group_id;
    var hasGroup = groups.some(function (grp) {
      return grp.id === targetGroupId;
    });
    if (!hasGroup) {
      if (groups.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Tidak ada kelompok tujuan untuk merestore tamu.',
        });
      }
      targetGroupId = groups[0].id;
    }

    var nameKey = normalizeKey(target.name);
    var activeDup = guests.find(function (g) {
      return (
        g.id !== id &&
        !isDeletedGuest(g) &&
        g.group_id === targetGroupId &&
        normalizeKey(g.name) === nameKey
      );
    });
    if (activeDup) {
      return res.status(409).json({
        success: false,
        message: 'Tamu dengan nama "' + activeDup.name + '" sudah aktif di daftar undangan.',
      });
    }

    var restored = Object.assign({}, target, {
      group_id: targetGroupId,
    });
    delete restored.deleted_at;
    delete restored.deleted_by_id;
    delete restored.deleted_by_nama;
    delete restored.deleted_by_username;
    delete restored.deleted_by_role;

    guests[idx] = restored;
    await db.setCollection('guests', guests);

    return res.json({
      success: true,
      data: {
        guest: restored,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/guests/:id/permanent (Admin only — hapus permanen dari Sampah)
router.delete('/guests/:id/permanent', authMiddleware.requireAdmin, async function (req, res, next) {
  try {
    var id = req.params.id;
    var guests = await db.getCollection('guests');
    var nextGuests = guests.filter(function (g) {
      return g.id !== id;
    });

    if (nextGuests.length === guests.length) {
      return res.status(404).json({
        success: false,
        message: 'Data tamu tidak ditemukan.',
      });
    }

    await db.setCollection('guests', nextGuests);
    return res.json({
      success: true,
      data: { id: id },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/backup/restore
router.post('/backup/restore', authMiddleware.requireOperator, async function (req, res, next) {
  try {
    var incomingGroups = req.body && req.body.groups;
    var incomingGuests = req.body && req.body.guests;

    if (!Array.isArray(incomingGroups) || !Array.isArray(incomingGuests)) {
      return res.status(400).json({
        success: false,
        message: 'Format backup tidak valid: groups dan guests harus berupa array.',
      });
    }

    var groupMap = {};
    var cleanGroups = [];
    incomingGroups.forEach(function (g) {
      if (!g || !g.id || !g.name) return;
      var session = VALID_SESSIONS.indexOf(g.session) !== -1 ? g.session : 'sabtu_pagi';
      if (groupMap[g.id]) return;
      var row = {
        id: String(g.id),
        name: normalizeText(g.name),
        session: session,
        office_address: normalizeText(g.office_address || ''),
        office_pic: normalizeText(g.office_pic || ''),
      };
      groupMap[row.id] = true;
      cleanGroups.push(row);
    });

    var seenGuestNames = {};
    var cleanGuests = [];
    incomingGuests.forEach(function (gst) {
      if (!gst || !gst.name || !gst.group_id || !groupMap[gst.group_id]) return;
      var cleanName = normalizeText(gst.name);
      var key = String(gst.group_id) + '|' + normalizeKey(cleanName);
      if (!normalizeKey(cleanName) || seenGuestNames[key]) return;
      seenGuestNames[key] = true;
      cleanGuests.push({
        id: gst.id ? String(gst.id) : db.generateId('gst'),
        name: cleanName,
        group_id: String(gst.group_id),
        subgroup: normalizeText(gst.subgroup || ''),
        jabatan: normalizeText(gst.jabatan || ''),
        kota: normalizeText(gst.kota || ''),
        origin_note: normalizeText(gst.origin_note || ''),
        overlap_status: gst.overlap_status === 'RANGKAP_RESMI' ? 'RANGKAP_RESMI' : '',
        overlap_note: normalizeText(gst.overlap_note || ''),
        status: VALID_STATUSES.indexOf(gst.status) !== -1 ? gst.status : 'BELUM_KONFIRMASI',
        delivery_method:
          VALID_DELIVERY_METHODS.indexOf(gst.delivery_method) !== -1
            ? gst.delivery_method
            : 'BELUM_DIATUR',
        delivery_office_group_id: gst.delivery_office_group_id
          ? String(gst.delivery_office_group_id)
          : '',
        delivery_address: normalizeText(gst.delivery_address || ''),
        delivery_phone: normalizeText(gst.delivery_phone || ''),
        delivery_note: normalizeText(gst.delivery_note || ''),
        courier_name: normalizeText(gst.courier_name || ''),
        courier_phone: normalizeText(gst.courier_phone || ''),
        tracking_number: normalizeText(gst.tracking_number || ''),
        delivery_status:
          VALID_DELIVERY_STATUSES.indexOf(gst.delivery_status) !== -1
            ? gst.delivery_status
            : 'BELUM_DIKIRIM',
      });
    });

    await db.setCollection('groups', cleanGroups);
    await db.setCollection('guests', cleanGuests);

    return res.json({
      success: true,
      data: {
        groups: cleanGroups,
        guests: cleanGuests,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
