(function (global) {
  'use strict';

  var cfg = global.UNDANGANKU_CONFIG;
  var fbCfg = global.UNDANGANKU_FIREBASE_CONFIG;

  function isValidFirebaseConfig(c) {
    return Boolean(
      c &&
        typeof c === 'object' &&
        c.apiKey &&
        String(c.apiKey).indexOf('YOUR_') === -1 &&
        String(c.apiKey).indexOf('PASTE_') === -1 &&
        c.projectId &&
        String(c.projectId).indexOf('YOUR_') === -1
    );
  }

  if (!isValidFirebaseConfig(fbCfg) || typeof global.firebase === 'undefined') {
    return;
  }

  var firebase = global.firebase;
  var primaryApp = firebase.apps.length ? firebase.app() : firebase.initializeApp(fbCfg);
  var auth = primaryApp.auth();
  var db = primaryApp.firestore();

  var unauthorizedHandler = null;
  var urlTokenOverride = '';
  var VALID_SESSIONS = ['sabtu_pagi', 'sabtu_sore', 'minggu_siang'];
  var VALID_STATUSES = ['BELUM_KONFIRMASI', 'HADIR', 'PERWAKILAN', 'TIDAK_HADIR'];
  var VALID_DELIVERY_METHODS = ['BELUM_DIATUR', 'TITIP_KANTOR', 'KIRIM_RUMAH', 'KIRIM_POS'];
  var VALID_DELIVERY_STATUSES = ['BELUM_DIKIRIM', 'TERKIRIM'];
  var VALID_ROLES = ['ADMIN', 'PANITIA', 'PIMPINAN'];

  function normalizeText(value) {
    return String(value || '')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function normalizeKey(value) {
    return normalizeText(value).toLowerCase();
  }

  function isDeletedGuest(guest) {
    return Boolean(guest && guest.deleted_at);
  }

  function generateId(prefix) {
    return (
      prefix +
      '_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 7)
    );
  }

  function generateRandomToken() {
    var chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var out = '';
    if (global.crypto && global.crypto.getRandomValues) {
      var arr = new Uint8Array(32);
      global.crypto.getRandomValues(arr);
      for (var i = 0; i < arr.length; i++) {
        out += chars[arr[i] % chars.length];
      }
      return out;
    }
    for (var j = 0; j < 32; j++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function toAuthEmail(usernameOrEmail) {
    var raw = String(usernameOrEmail || '').trim().toLowerCase();
    if (!raw) return '';
    if (raw.indexOf('@') !== -1) return raw;
    var safe = raw.replace(/[^a-z0-9._-]/g, '');
    return safe ? safe + '@undanganku.local' : '';
  }

  function friendlyAuthError(err) {
    var code = (err && err.code) || '';
    if (
      code === 'auth/user-not-found' ||
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/invalid-login-credentials'
    ) {
      return new Error('Username/Email atau password salah.');
    }
    if (code === 'auth/email-already-in-use') {
      return new Error('Username/Email tersebut sudah terdaftar di Firebase Auth.');
    }
    if (code === 'auth/weak-password') {
      return new Error('Password minimal 6 karakter.');
    }
    if (code === 'auth/invalid-email') {
      return new Error('Format username atau email tidak valid.');
    }
    if (code === 'auth/operation-not-allowed') {
      return new Error(
        'Aktifkan Sign-in method Email/Password & Anonymous terlebih dahulu di Firebase Console -> Authentication.'
      );
    }
    if (code === 'permission-denied') {
      return new Error('Akses ditolak oleh aturan Firestore (pastikan user aktif & rules sudah ter-deploy).');
    }
    return err instanceof Error ? err : new Error((err && err.message) || 'Terjadi kesalahan Firebase.');
  }

  function waitForAuthReady() {
    return new Promise(function (resolve) {
      var unsub = auth.onAuthStateChanged(function (user) {
        unsub();
        resolve(user);
      });
    });
  }

  async function commitBatchedOps(ops) {
    var chunkSize = 400;
    for (var i = 0; i < ops.length; i += chunkSize) {
      var chunk = ops.slice(i, i + chunkSize);
      var batch = db.batch();
      chunk.forEach(function (op) {
        if (op.type === 'delete') {
          batch.delete(op.ref);
        } else {
          batch.set(op.ref, op.data, op.merge ? { merge: true } : undefined);
        }
      });
      await batch.commit();
    }
  }

  async function readCollectionDocs(name) {
    var snap = await db.collection(name).get();
    return snap.docs.map(function (doc) {
      return Object.assign({ id: doc.id }, doc.data());
    });
  }

  var BOARD_CHUNKS_COLLECTION = 'board_chunks';
  var META_DOC_ID = '_meta';
  var TRASH_DOC_ID = 'trash';
  var MAX_GUESTS_PER_CHUNK = 180;
  var BOARD_CACHE_KEY = 'undanganku_chunked_board_v1_' + String(fbCfg.projectId || 'default');
  var memoryBoardCache = null;

  function cloneJsonSafe(val) {
    return JSON.parse(JSON.stringify(val));
  }

  function readBoardCache() {
    if (memoryBoardCache && typeof memoryBoardCache === 'object') {
      return memoryBoardCache;
    }
    try {
      if (global.localStorage) {
        var raw = global.localStorage.getItem(BOARD_CACHE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.chunks && typeof parsed.chunks === 'object') {
            memoryBoardCache = parsed;
            return parsed;
          }
        }
      }
    } catch (_) {}
    return null;
  }

  function writeBoardCache(cacheObj) {
    memoryBoardCache = cacheObj || null;
    try {
      if (global.localStorage) {
        if (!cacheObj) {
          global.localStorage.removeItem(BOARD_CACHE_KEY);
        } else {
          global.localStorage.setItem(BOARD_CACHE_KEY, JSON.stringify(cacheObj));
        }
      }
    } catch (_) {}
  }

  function clearBoardCache() {
    writeBoardCache(null);
  }

  function buildChunksMetadataFromMap(groups, chunksDataMap, trashCount, nextVersion, nextSeq) {
    var chunkIds = Object.keys(chunksDataMap).filter(function (cid) {
      return (
        cid !== META_DOC_ID &&
        cid !== TRASH_DOC_ID &&
        chunksDataMap[cid] &&
        Array.isArray(chunksDataMap[cid].guests) &&
        chunksDataMap[cid].guests.length > 0
      );
    });
    var chunkVersions = {};
    var chunkGroups = {};
    var guestChunks = {};

    chunkIds.forEach(function (cid) {
      var cObj = chunksDataMap[cid];
      chunkVersions[cid] = cObj.version || nextVersion;
      var grpSeen = {};
      var grpList = [];
      cObj.guests.forEach(function (g) {
        if (!g || !g.id) return;
        guestChunks[g.id] = cid;
        if (g.group_id && !grpSeen[g.group_id]) {
          grpSeen[g.group_id] = true;
          grpList.push(g.group_id);
        }
      });
      chunkGroups[cid] = grpList;
    });

    return {
      format: 'chunked_v1',
      version: nextVersion,
      updated_at: new Date().toISOString(),
      next_seq: nextSeq,
      groups: groups,
      chunk_ids: chunkIds,
      chunk_versions: chunkVersions,
      chunk_groups: chunkGroups,
      guest_chunks: guestChunks,
      trash_count: Number(trashCount || 0),
    };
  }

  function packAllGuestsIntoChunks(groups, activeGuests, baseVersion) {
    var byGroup = {};
    var orphans = [];
    activeGuests.forEach(function (g) {
      if (!g || !g.id) return;
      var gid = String(g.group_id || '');
      if (!gid) {
        orphans.push(g);
      } else {
        if (!byGroup[gid]) byGroup[gid] = [];
        byGroup[gid].push(g);
      }
    });

    var buckets = [];
    var currentSmall = [];
    (groups || []).forEach(function (grp) {
      var list = byGroup[grp.id] || [];
      delete byGroup[grp.id];
      if (list.length === 0) return;
      if (list.length >= 90) {
        for (var i = 0; i < list.length; i += MAX_GUESTS_PER_CHUNK) {
          buckets.push(list.slice(i, i + MAX_GUESTS_PER_CHUNK));
        }
      } else {
        if (currentSmall.length + list.length > MAX_GUESTS_PER_CHUNK && currentSmall.length > 0) {
          buckets.push(currentSmall);
          currentSmall = [];
        }
        currentSmall = currentSmall.concat(list);
      }
    });

    Object.keys(byGroup).forEach(function (gid) {
      var rest = byGroup[gid];
      for (var i = 0; i < rest.length; i += MAX_GUESTS_PER_CHUNK) {
        buckets.push(rest.slice(i, i + MAX_GUESTS_PER_CHUNK));
      }
    });
    if (orphans.length > 0) {
      currentSmall = currentSmall.concat(orphans);
    }
    if (currentSmall.length > 0) {
      for (var j = 0; j < currentSmall.length; j += MAX_GUESTS_PER_CHUNK) {
        buckets.push(currentSmall.slice(j, j + MAX_GUESTS_PER_CHUNK));
      }
    }

    var chunksMap = {};
    buckets.forEach(function (list, idx) {
      var cid = 'chk_' + idx;
      chunksMap[cid] = {
        id: cid,
        version: baseVersion,
        guests: list,
      };
    });
    return chunksMap;
  }

  function flattenChunksGuests(meta, chunksMap) {
    var out = [];
    (meta.chunk_ids || []).forEach(function (cid) {
      var cObj = chunksMap[cid];
      if (cObj && Array.isArray(cObj.guests)) {
        out = out.concat(cObj.guests);
      }
    });
    return out;
  }

  function updateLocalCacheWithMetaAndChunks(meta, touchedChunksMap, removedChunkIds) {
    var existing = readBoardCache();
    var nextChunks = existing && existing.chunks ? Object.assign({}, existing.chunks) : {};
    if (Array.isArray(removedChunkIds)) {
      removedChunkIds.forEach(function (cid) {
        delete nextChunks[cid];
      });
    }
    Object.keys(nextChunks).forEach(function (cid) {
      if ((meta.chunk_ids || []).indexOf(cid) === -1) {
        delete nextChunks[cid];
      }
    });
    Object.keys(touchedChunksMap || {}).forEach(function (cid) {
      if (touchedChunksMap[cid]) {
        nextChunks[cid] = touchedChunksMap[cid];
      } else {
        delete nextChunks[cid];
      }
    });

    var allIdsPresent = (meta.chunk_ids || []).every(function (cid) {
      return Boolean(nextChunks[cid] && nextChunks[cid].version === meta.chunk_versions[cid]);
    });
    if (!allIdsPresent) {
      // Cache partial/incomplete for other untouched chunks, still store what we have
      writeBoardCache({
        version: meta.version,
        groups: meta.groups,
        chunk_ids: meta.chunk_ids,
        chunk_versions: meta.chunk_versions,
        trash_count: meta.trash_count || 0,
        chunks: nextChunks,
      });
      return;
    }
    writeBoardCache({
      version: meta.version,
      groups: meta.groups,
      chunk_ids: meta.chunk_ids,
      chunk_versions: meta.chunk_versions,
      trash_count: meta.trash_count || 0,
      chunks: nextChunks,
    });
  }

  function chunkIdsForGroup(meta, groupId) {
    var cg = meta.chunk_groups || {};
    return (meta.chunk_ids || []).filter(function (cid) {
      var list = cg[cid] || [];
      return list.indexOf(groupId) !== -1;
    });
  }

  function pickTargetChunkIdForInsert(meta, groupId, loadedChunks) {
    var sameGroupCids = chunkIdsForGroup(meta, groupId).slice();
    if (loadedChunks) {
      Object.keys(loadedChunks).forEach(function (cid) {
        if (sameGroupCids.indexOf(cid) !== -1) return;
        var list = (loadedChunks[cid] && loadedChunks[cid].guests) || [];
        if (list.some(function (g) { return g.group_id === groupId; })) {
          sameGroupCids.push(cid);
        }
      });
    }
    for (var i = 0; i < sameGroupCids.length; i++) {
      var cid = sameGroupCids[i];
      var count = loadedChunks && loadedChunks[cid]
        ? loadedChunks[cid].guests.length
        : Object.keys(meta.guest_chunks || {}).filter(function (gid) {
            return meta.guest_chunks[gid] === cid;
          }).length;
      if (count < MAX_GUESTS_PER_CHUNK) return cid;
    }
    var allCids = (meta.chunk_ids || []).slice();
    if (loadedChunks) {
      Object.keys(loadedChunks).forEach(function (cid) {
        if (allCids.indexOf(cid) === -1) allCids.push(cid);
      });
    }
    for (var j = 0; j < allCids.length; j++) {
      var cidAny = allCids[j];
      var cntAny = loadedChunks && loadedChunks[cidAny]
        ? loadedChunks[cidAny].guests.length
        : Object.keys(meta.guest_chunks || {}).filter(function (gid) {
            return meta.guest_chunks[gid] === cidAny;
          }).length;
      if (cntAny < 140) return cidAny;
    }
    var seq = Number(meta.next_seq || allCids.length);
    while (
      (loadedChunks && loadedChunks['chk_' + String(seq)]) ||
      (meta.chunk_versions && meta.chunk_versions['chk_' + String(seq)])
    ) {
      seq += 1;
    }
    return 'chk_' + String(seq);
  }

  async function migrateLegacyToChunks() {
    var results = await Promise.all([readCollectionDocs('groups'), readCollectionDocs('guests')]);
    var legacyGroups = results[0];
    var legacyGuests = results[1];
    var activeGuests = legacyGuests.filter(function (g) {
      return !isDeletedGuest(g);
    });
    var trashedGuests = legacyGuests.filter(isDeletedGuest);
    var baseVer = 1;
    var chunksMap = packAllGuestsIntoChunks(legacyGroups, activeGuests, baseVer);
    var nextSeq = Object.keys(chunksMap).length;
    var meta = buildChunksMetadataFromMap(legacyGroups, chunksMap, trashedGuests.length, baseVer, nextSeq);

    var ops = [];
    Object.keys(chunksMap).forEach(function (cid) {
      ops.push({
        type: 'set',
        ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(cid),
        data: chunksMap[cid],
      });
    });
    ops.push({
      type: 'set',
      ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(TRASH_DOC_ID),
      data: { guests: trashedGuests },
    });
    ops.push({
      type: 'set',
      ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID),
      data: meta,
    });
    await commitBatchedOps(ops);

    writeBoardCache({
      version: meta.version,
      groups: meta.groups,
      chunk_ids: meta.chunk_ids,
      chunk_versions: meta.chunk_versions,
      trash_count: meta.trash_count,
      chunks: chunksMap,
    });

    return {
      sessions: cfg.SESSIONS,
      groups: meta.groups,
      guests: activeGuests,
      trash_count: trashedGuests.length,
    };
  }

  async function ensureChunkedStoreExists() {
    var metaSnap = await db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID).get();
    if (!metaSnap.exists) {
      await migrateLegacyToChunks();
    }
  }

  // Jalankan mutasi secara atomik pada board_chunks/_meta + chunk terkait saja
  async function runChunkMutation(planFn) {
    await ensureChunkedStoreExists();
    var metaRef = db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID);
    var trashRef = db.collection(BOARD_CHUNKS_COLLECTION).doc(TRASH_DOC_ID);

    var txResult = await db.runTransaction(async function (tx) {
      var metaSnap = await tx.get(metaRef);
      if (!metaSnap.exists) {
        throw new Error('Metadata undangan belum siap, silakan muat ulang halaman.');
      }
      var meta = cloneJsonSafe(metaSnap.data());
      var plan = planFn(meta) || {};
      var readChunkIds = Array.isArray(plan.chunkIds) ? plan.chunkIds.slice() : [];
      var uniqueCids = [];
      var cidSeen = {};
      readChunkIds.forEach(function (cid) {
        if (!cid || cidSeen[cid]) return;
        cidSeen[cid] = true;
        uniqueCids.push(cid);
      });

      var chunkSnaps = await Promise.all(
        uniqueCids.map(function (cid) {
          return tx.get(db.collection(BOARD_CHUNKS_COLLECTION).doc(cid));
        })
      );
      var trashSnap = plan.includeTrash ? await tx.get(trashRef) : null;

      var chunksMap = {};
      uniqueCids.forEach(function (cid, idx) {
        var snap = chunkSnaps[idx];
        chunksMap[cid] = snap.exists
          ? cloneJsonSafe(snap.data())
          : { id: cid, version: meta.version || 1, guests: [] };
        if (!Array.isArray(chunksMap[cid].guests)) chunksMap[cid].guests = [];
      });
      var trashGuests = trashSnap && trashSnap.exists && Array.isArray(trashSnap.data().guests)
        ? cloneJsonSafe(trashSnap.data().guests)
        : [];

      var outcome = plan.apply({
        meta: meta,
        chunksMap: chunksMap,
        trashGuests: trashGuests,
      });

      var nextVer = Number(meta.version || 1) + 1;
      var nextSeq = Number(meta.next_seq || (meta.chunk_ids ? meta.chunk_ids.length : 0));
      var touchedIds = Object.keys(outcome.touchedChunks || chunksMap);
      var removedChunkIds = [];
      var finalGroups = outcome.groups || meta.groups || [];
      var chunkVersions = Object.assign({}, meta.chunk_versions || {});
      var chunkGroups = Object.assign({}, meta.chunk_groups || {});
      var guestChunks = Object.assign({}, meta.guest_chunks || {});
      var chunkIdsSet = {};
      (meta.chunk_ids || []).forEach(function (cid) {
        chunkIdsSet[cid] = true;
      });

      // Remove old guest_chunks mappings for guests in touched chunks, then rebuild cleanly
      Object.keys(guestChunks).forEach(function (gid) {
        if (cidSeen[guestChunks[gid]]) {
          delete guestChunks[gid];
        }
      });

      var cachedTouched = {};
      touchedIds.forEach(function (cid) {
        if (meta.chunk_versions && meta.chunk_versions[cid] && !cidSeen[cid]) {
          throw new Error('Internal safety error: chunk "' + cid + '" was modified without being loaded first.');
        }
        var cObj = chunksMap[cid];
        var list = cObj && Array.isArray(cObj.guests) ? cObj.guests : [];
        var cRef = db.collection(BOARD_CHUNKS_COLLECTION).doc(cid);
        if (list.length === 0) {
          if (chunkIdsSet[cid]) {
            delete chunkIdsSet[cid];
            removedChunkIds.push(cid);
            tx.delete(cRef);
          }
          delete chunkVersions[cid];
          delete chunkGroups[cid];
        } else {
          chunkIdsSet[cid] = true;
          chunkVersions[cid] = nextVer;
          var grpSeen = {};
          var grpList = [];
          list.forEach(function (g) {
            if (!g || !g.id) return;
            guestChunks[g.id] = cid;
            if (g.group_id && !grpSeen[g.group_id]) {
              grpSeen[g.group_id] = true;
              grpList.push(g.group_id);
            }
          });
          chunkGroups[cid] = grpList;
          var payloadDoc = { id: cid, version: nextVer, guests: list };
          cachedTouched[cid] = payloadDoc;
          tx.set(cRef, payloadDoc);
          var numericSuffix = /^chk_(\d+)$/.exec(cid);
          if (numericSuffix) {
            var n = parseInt(numericSuffix[1], 10);
            if (n >= nextSeq) nextSeq = n + 1;
          }
        }
      });

      var nextMeta = {
        format: 'chunked_v1',
        version: nextVer,
        updated_at: new Date().toISOString(),
        next_seq: nextSeq,
        groups: finalGroups,
        chunk_ids: Object.keys(chunkIdsSet),
        chunk_versions: chunkVersions,
        chunk_groups: chunkGroups,
        guest_chunks: guestChunks,
        trash_count: plan.includeTrash ? trashGuests.length : Number(meta.trash_count || 0),
      };
      tx.set(metaRef, nextMeta);

      if (plan.includeTrash && outcome.trashChanged) {
        tx.set(trashRef, { guests: trashGuests });
      }

      return {
        meta: nextMeta,
        touchedChunks: cachedTouched,
        removedChunkIds: removedChunkIds,
        payload: outcome.result,
      };
    });

    updateLocalCacheWithMetaAndChunks(txResult.meta, txResult.touchedChunks, txResult.removedChunkIds);
    return txResult.payload;
  }

  async function findGuestChunkIdInStore(id) {
    var metaSnap = await db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID).get();
    var metaData = metaSnap.exists ? metaSnap.data() : null;
    var allCids = metaData && Array.isArray(metaData.chunk_ids) ? metaData.chunk_ids : [];
    if (allCids.length === 0) return null;
    var snaps = await Promise.all(
      allCids.map(function (c) {
        return db.collection(BOARD_CHUNKS_COLLECTION).doc(c).get();
      })
    );
    for (var sIdx = 0; sIdx < snaps.length; sIdx++) {
      var sData = snaps[sIdx].exists ? snaps[sIdx].data() : null;
      var sGuests = sData && Array.isArray(sData.guests) ? sData.guests : [];
      if (sGuests.some(function (g) { return g && g.id === id; })) {
        return allCids[sIdx];
      }
    }
    return null;
  }

  async function runSingleGuestMutation(id, applyFn, options) {
    var includeTrash = Boolean(options && options.includeTrash);
    var runTx = async function (forcedCid) {
      return await runChunkMutation(function (meta) {
        var cid = forcedCid || (meta.guest_chunks && meta.guest_chunks[id]);
        if (!cid) {
          var e1 = new Error('__GUEST_CHUNK_MISSING__');
          e1.code = 'GUEST_CHUNK_MISSING';
          throw e1;
        }
        return {
          chunkIds: [cid],
          includeTrash: includeTrash,
          apply: function (ctx) {
            var list = ctx.chunksMap[cid] ? ctx.chunksMap[cid].guests : [];
            var idx = list.findIndex(function (g) {
              return g && g.id === id;
            });
            if (idx === -1) {
              var e2 = new Error('__GUEST_CHUNK_MISSING__');
              e2.code = 'GUEST_CHUNK_MISSING';
              throw e2;
            }
            return applyFn(ctx, cid, list, idx);
          },
        };
      });
    };

    try {
      return await runTx(null);
    } catch (err) {
      if (!err || err.code !== 'GUEST_CHUNK_MISSING') throw err;
      var foundCid = await findGuestChunkIdInStore(id);
      if (!foundCid) throw new Error('Tamu tidak ditemukan.');
      return await runTx(foundCid);
    }
  }

  var ACTOR_CACHE_TTL_MS = 5 * 60 * 1000;
  var actorCache = null;

  function setActorCache(uid, tokenOverride, actorObj) {
    if (!uid || !actorObj) {
      actorCache = null;
      return;
    }
    actorCache = {
      key: String(uid) + '|' + String(tokenOverride || ''),
      actor: actorObj,
      expiresAt: Date.now() + ACTOR_CACHE_TTL_MS,
    };
  }

  function clearActorCache() {
    actorCache = null;
  }

  async function getCurrentActorInfo() {
    var user = auth.currentUser || (await waitForAuthReady());
    if (!user) {
      clearActorCache();
      throw new Error('Sesi login belum aktif.');
    }
    var cacheKey = String(user.uid) + '|' + String(urlTokenOverride || '');
    if (actorCache && actorCache.key === cacheKey && Date.now() < actorCache.expiresAt) {
      return actorCache.actor;
    }
    if (urlTokenOverride) {
      var tokSnap = await db.collection('pimpinan_tokens').doc(urlTokenOverride).get();
      if (!tokSnap.exists || tokSnap.data().active !== true) {
        clearActorCache();
        if (typeof unauthorizedHandler === 'function') {
          unauthorizedHandler(true, 'Link akses Pimpinan sudah dicabut atau tidak valid.');
        }
        throw new Error('Link akses Pimpinan sudah dicabut atau tidak valid.');
      }
      var td = tokSnap.data();
      var pimpActor = {
        id: td.user_id || user.uid,
        username: td.username || 'pimpinan',
        nama: td.nama || 'Pimpinan Acara',
        role: 'PIMPINAN',
        is_aktif: true,
      };
      setActorCache(user.uid, urlTokenOverride, pimpActor);
      return pimpActor;
    }
    var userSnap = await db.collection('users').doc(user.uid).get();
    if (!userSnap.exists) {
      clearActorCache();
      throw new Error('Profil pengguna belum terdaftar.');
    }
    var u = Object.assign({ id: userSnap.id }, userSnap.data());
    if (u.is_aktif === false) {
      clearActorCache();
      throw new Error('Akun sedang dinonaktifkan.');
    }
    setActorCache(user.uid, '', u);
    return u;
  }

  async function seedInitialFirestoreData(adminUid, adminProfile) {
    var seed = global.UNDANGANKU_SEED || { groups: [], guests: [] };
    var nowIso = new Date().toISOString();

    await db
      .collection('users')
      .doc(adminUid)
      .set(
        Object.assign({}, adminProfile, {
          id: adminUid,
          role: 'ADMIN',
          is_aktif: true,
          created_at: nowIso,
        })
      );

    await db.collection('app_meta').doc('bootstrap').set({
      bootstrapped: true,
      created_at: nowIso,
      admin_uid: adminUid,
    });

    var ops = [];
    var pimpToken = generateRandomToken();
    ops.push({
      type: 'set',
      ref: db.collection('users').doc('usr_pimpinan'),
      data: {
        id: 'usr_pimpinan',
        username: 'pimpinan',
        email: '',
        nama: 'Pimpinan Acara',
        role: 'PIMPINAN',
        is_aktif: true,
        access_token: pimpToken,
        created_at: nowIso,
      },
    });
    ops.push({
      type: 'set',
      ref: db.collection('pimpinan_tokens').doc(pimpToken),
      data: {
        token: pimpToken,
        user_id: 'usr_pimpinan',
        username: 'pimpinan',
        nama: 'Pimpinan Acara',
        active: true,
        updated_at: nowIso,
      },
    });

    var seedGroups = Array.isArray(seed.groups) ? seed.groups : [];
    var seedGuests = (Array.isArray(seed.guests) ? seed.guests : []).map(function (gst) {
      return Object.assign(
        {
          delivery_method: 'BELUM_DIATUR',
          delivery_status: 'BELUM_DIKIRIM',
          overlap_status: '',
          overlap_note: '',
        },
        gst
      );
    });

    var chunksMap = packAllGuestsIntoChunks(seedGroups, seedGuests, 1);
    var nextSeq = Object.keys(chunksMap).length;
    var meta = buildChunksMetadataFromMap(seedGroups, chunksMap, 0, 1, nextSeq);

    Object.keys(chunksMap).forEach(function (cid) {
      ops.push({
        type: 'set',
        ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(cid),
        data: chunksMap[cid],
      });
    });
    ops.push({
      type: 'set',
      ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(TRASH_DOC_ID),
      data: { guests: [] },
    });
    ops.push({
      type: 'set',
      ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID),
      data: meta,
    });

    await commitBatchedOps(ops);
    writeBoardCache({
      version: meta.version,
      groups: meta.groups,
      chunk_ids: meta.chunk_ids,
      chunk_versions: meta.chunk_versions,
      trash_count: 0,
      chunks: chunksMap,
    });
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
      officeGroupId = '';
    } else if (method === 'KIRIM_RUMAH') {
      officeGroupId = '';
      trackingNumber = '';
    } else {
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

  function getSecondaryAuth() {
    var secApp =
      firebase.apps.find(function (a) {
        return a.name === 'secondaryAdminCreator';
      }) || firebase.initializeApp(fbCfg, 'secondaryAdminCreator');
    return secApp.auth();
  }

  global.UndanganApi = {
    isFirebaseMode: function () {
      return true;
    },
    getToken: function () {
      if (urlTokenOverride) return urlTokenOverride;
      return auth.currentUser ? 'firebase_session' : '';
    },
    setToken: function (token) {
      if (!token) {
        clearActorCache();
        if (auth.currentUser) {
          auth.signOut().catch(function () {});
        }
      }
    },
    setUrlToken: function (token) {
      urlTokenOverride = String(token || '').trim();
      clearActorCache();
    },
    clearUrlToken: function () {
      urlTokenOverride = '';
      clearActorCache();
    },
    onUnauthorized: function (fn) {
      unauthorizedHandler = fn;
    },
    checkBootstrapNeeded: async function () {
      try {
        var snap = await db.collection('app_meta').doc('bootstrap').get();
        return { needed: !snap.exists };
      } catch (err) {
        return { needed: false, error: err && err.message };
      }
    },
    bootstrapInitialAdmin: async function (payload) {
      var username = normalizeKey(payload && payload.username ? payload.username : 'admin') || 'admin';
      var nama = normalizeText(payload && payload.nama ? payload.nama : 'Administrator') || 'Administrator';
      var password = String((payload && payload.password) || '');
      if (password.length < 6) {
        throw new Error('Password Admin minimal 6 karakter.');
      }
      var bootSnap = await db.collection('app_meta').doc('bootstrap').get();
      if (bootSnap.exists) {
        throw new Error('Inisialisasi awal sudah pernah dilakukan. Silakan login biasa.');
      }
      var email = toAuthEmail(username);
      var cred;
      try {
        cred = await auth.createUserWithEmailAndPassword(email, password);
      } catch (err) {
        if (err && err.code === 'auth/email-already-in-use') {
          cred = await auth.signInWithEmailAndPassword(email, password);
        } else {
          throw friendlyAuthError(err);
        }
      }

      var shortUsername = username.indexOf('@') !== -1 ? username.split('@')[0] : username;
      await seedInitialFirestoreData(cred.user.uid, {
        username: shortUsername,
        email: email,
        nama: nama,
      });

      var userSnap = await db.collection('users').doc(cred.user.uid).get();
      return {
        token: cred.user.uid,
        user: Object.assign({ id: userSnap.id }, userSnap.data()),
      };
    },
    login: async function (username, password) {
      var email = toAuthEmail(username);
      if (!email || !password) {
        throw new Error('Username/Email dan password wajib diisi.');
      }
      var cred;
      try {
        cred = await auth.signInWithEmailAndPassword(email, password);
      } catch (err) {
        throw friendlyAuthError(err);
      }

      var uid = cred.user.uid;
      var userSnap = await db.collection('users').doc(uid).get();
      if (!userSnap.exists) {
        var bootSnap = await db.collection('app_meta').doc('bootstrap').get();
        if (!bootSnap.exists) {
          var shortName = normalizeKey(username).split('@')[0] || 'admin';
          await seedInitialFirestoreData(uid, {
            username: shortName,
            email: email,
            nama: 'Administrator',
          });
          userSnap = await db.collection('users').doc(uid).get();
        } else {
          await auth.signOut();
          throw new Error('Profil pengguna tidak ditemukan di Firestore. Hubungi Admin.');
        }
      }

      var user = Object.assign({ id: userSnap.id }, userSnap.data());
      if (user.is_aktif === false) {
        clearActorCache();
        await auth.signOut();
        throw new Error('Akun Anda sedang dinonaktifkan oleh Admin.');
      }

      setActorCache(uid, '', user);
      return {
        token: uid,
        user: user,
      };
    },
    logout: async function () {
      urlTokenOverride = '';
      clearActorCache();
      clearBoardCache();
      await auth.signOut();
    },
    getMe: async function () {
      var user = await waitForAuthReady();
      if (urlTokenOverride) {
        if (!user) {
          try {
            var anonCred = await auth.signInAnonymously();
            user = anonCred.user;
          } catch (err) {
            throw friendlyAuthError(err);
          }
        }
        var tokSnap;
        try {
          tokSnap = await db.collection('pimpinan_tokens').doc(urlTokenOverride).get();
        } catch (err) {
          throw friendlyAuthError(err);
        }
        if (!tokSnap.exists || tokSnap.data().active !== true) {
          throw new Error('Link akses tidak valid atau sudah dicabut oleh Admin.');
        }
        var td = tokSnap.data();
        if (user.isAnonymous) {
          await db.collection('pimpinan_sessions').doc(user.uid).set({
            token: urlTokenOverride,
            user_id: td.user_id || 'usr_pimpinan',
            username: td.username || 'pimpinan',
            nama: td.nama || 'Pimpinan Acara',
            updated_at: new Date().toISOString(),
          });
        }
        var pimpUser = {
          id: td.user_id || 'usr_pimpinan',
          username: td.username || 'pimpinan',
          nama: td.nama || 'Pimpinan Acara',
          role: 'PIMPINAN',
          is_aktif: true,
        };
        setActorCache(user.uid, urlTokenOverride, pimpUser);
        return {
          user: pimpUser,
          is_url_token: true,
        };
      }

      if (!user || user.isAnonymous) {
        clearActorCache();
        throw new Error('Belum login.');
      }
      var userSnap = await db.collection('users').doc(user.uid).get();
      if (!userSnap.exists || userSnap.data().is_aktif === false) {
        clearActorCache();
        await auth.signOut();
        throw new Error('Akun tidak aktif.');
      }
      var liveUser = Object.assign({ id: userSnap.id }, userSnap.data());
      setActorCache(user.uid, '', liveUser);
      return {
        user: liveUser,
        is_url_token: false,
      };
    },
    getUsers: async function () {
      var rows = await readCollectionDocs('users');
      rows.sort(function (a, b) {
        return String(a.nama || '').localeCompare(String(b.nama || ''));
      });
      return rows;
    },
    createUser: async function (payload) {
      var role = String((payload && payload.role) || 'PANITIA').toUpperCase();
      if (VALID_ROLES.indexOf(role) === -1) role = 'PANITIA';
      var nama = normalizeText(payload && payload.nama);
      var rawUsername = String((payload && payload.username) || '').trim().toLowerCase();
      var password = String((payload && payload.password) || '');
      var nowIso = new Date().toISOString();

      if (!nama || !rawUsername) {
        throw new Error('Username/Email dan nama lengkap wajib diisi.');
      }

      if (role === 'PIMPINAN') {
        var pimpId = generateId('usr_pimp');
        var pimpToken = generateRandomToken();
        var cleanUname = rawUsername.indexOf('@') !== -1 ? rawUsername.split('@')[0] : rawUsername;
        var pimpDoc = {
          id: pimpId,
          username: cleanUname,
          email: '',
          nama: nama,
          role: 'PIMPINAN',
          is_aktif: payload.is_aktif !== false,
          access_token: pimpToken,
          created_at: nowIso,
        };
        await db.collection('users').doc(pimpId).set(pimpDoc);
        if (pimpDoc.is_aktif) {
          await db.collection('pimpinan_tokens').doc(pimpToken).set({
            token: pimpToken,
            user_id: pimpId,
            username: cleanUname,
            nama: nama,
            active: true,
            updated_at: nowIso,
          });
        }
        return pimpDoc;
      }

      if (password.length < 6) {
        throw new Error('Password akun Panitia/Admin minimal 6 karakter.');
      }
      var authEmail = toAuthEmail(rawUsername);
      var secAuth = getSecondaryAuth();
      var cred;
      try {
        cred = await secAuth.createUserWithEmailAndPassword(authEmail, password);
        await secAuth.signOut();
      } catch (err) {
        throw friendlyAuthError(err);
      }

      var shortUsername = rawUsername.indexOf('@') !== -1 ? rawUsername.split('@')[0] : rawUsername;
      var newUser = {
        id: cred.user.uid,
        username: shortUsername,
        email: authEmail,
        nama: nama,
        role: role,
        is_aktif: payload.is_aktif !== false,
        created_at: nowIso,
      };
      await db.collection('users').doc(cred.user.uid).set(newUser);
      return newUser;
    },
    updateUser: async function (id, payload) {
      var ref = db.collection('users').doc(id);
      var snap = await ref.get();
      if (!snap.exists) throw new Error('Pengguna tidak ditemukan.');
      var existing = Object.assign({ id: snap.id }, snap.data());

      var nextRole = payload.role ? String(payload.role).toUpperCase() : existing.role;
      var nextAktif = payload.is_aktif !== undefined ? Boolean(payload.is_aktif) : existing.is_aktif !== false;
      var nextNama = payload.nama !== undefined ? normalizeText(payload.nama) : existing.nama;

      if (payload.password) {
        if (auth.currentUser && auth.currentUser.uid === id) {
          if (String(payload.password).length < 6) {
            throw new Error('Password baru minimal 6 karakter.');
          }
          await auth.currentUser.updatePassword(String(payload.password));
        } else {
          throw new Error(
            'Di mode Firebase Spark (tanpa Cloud Functions), ganti password milik akun lain dilakukan lewat Firebase Console -> Authentication.'
          );
        }
      }

      var updated = Object.assign({}, existing, {
        nama: nextNama || existing.nama,
        role: VALID_ROLES.indexOf(nextRole) !== -1 ? nextRole : existing.role,
        is_aktif: nextAktif,
        updated_at: new Date().toISOString(),
      });
      await ref.set(updated, { merge: true });
      clearActorCache();

      if (updated.access_token) {
        await db.collection('pimpinan_tokens').doc(updated.access_token).set(
          {
            nama: updated.nama,
            username: updated.username,
            active: updated.role === 'PIMPINAN' && updated.is_aktif === true,
            updated_at: new Date().toISOString(),
          },
          { merge: true }
        );
      }

      return updated;
    },
    deleteUser: async function (id) {
      var ref = db.collection('users').doc(id);
      var snap = await ref.get();
      if (!snap.exists) throw new Error('Pengguna tidak ditemukan.');
      if (auth.currentUser && auth.currentUser.uid === id) {
        throw new Error('Tidak dapat menghapus akun Anda sendiri yang sedang login.');
      }
      var data = snap.data();
      if (data && data.access_token) {
        await db.collection('pimpinan_tokens').doc(data.access_token).delete();
      }
      await ref.delete();
      return { id: id };
    },
    createAccessLink: async function (id, rotate) {
      var ref = db.collection('users').doc(id);
      var snap = await ref.get();
      if (!snap.exists) throw new Error('Pengguna tidak ditemukan.');
      var u = Object.assign({ id: snap.id }, snap.data());
      if (u.role !== 'PIMPINAN') {
        throw new Error('Link tanpa login hanya untuk user dengan role PIMPINAN.');
      }
      var origin = global.location ? global.location.origin : '';
      var nowIso = new Date().toISOString();
      var token = u.access_token || '';

      if (rotate || !token) {
        if (token) {
          await db
            .collection('pimpinan_tokens')
            .doc(token)
            .set({ active: false, revoked_at: nowIso }, { merge: true });
        }
        token = generateRandomToken();
        await db.collection('pimpinan_tokens').doc(token).set({
          token: token,
          user_id: u.id,
          username: u.username || 'pimpinan',
          nama: u.nama || 'Pimpinan Acara',
          active: u.is_aktif !== false,
          updated_at: nowIso,
        });
        await ref.set({ access_token: token, updated_at: nowIso }, { merge: true });
      }

      return {
        token: token,
        query_path: '/?akses=' + encodeURIComponent(token),
        url: origin + '/?akses=' + encodeURIComponent(token),
        user: u,
      };
    },
    getCachedBoard: function () {
      var cached = readBoardCache();
      if (!cached || !Array.isArray(cached.chunk_ids) || !cached.chunks) return null;
      return {
        sessions: cfg.SESSIONS,
        groups: cached.groups || [],
        guests: flattenChunksGuests(cached, cached.chunks),
        trash_count: Number(cached.trash_count || 0),
      };
    },
    getBoard: async function () {
      var metaSnap = await db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID).get();
      if (!metaSnap.exists) {
        return await migrateLegacyToChunks();
      }
      var meta = cloneJsonSafe(metaSnap.data());
      var cached = readBoardCache();
      var cachedChunks = cached && cached.chunks ? cached.chunks : {};
      var chunkIds = Array.isArray(meta.chunk_ids) ? meta.chunk_ids : [];
      var chunkVersions = meta.chunk_versions || {};

      var staleIds = chunkIds.filter(function (cid) {
        return !cachedChunks[cid] || cachedChunks[cid].version !== chunkVersions[cid];
      });

      var nextChunks = {};
      if (staleIds.length === 0 && cached && cached.version === meta.version) {
        chunkIds.forEach(function (cid) {
          nextChunks[cid] = cachedChunks[cid];
        });
      } else {
        var fetchedSnaps = await Promise.all(
          staleIds.map(function (cid) {
            return db.collection(BOARD_CHUNKS_COLLECTION).doc(cid).get();
          })
        );
        var fetchedMap = {};
        staleIds.forEach(function (cid, idx) {
          var s = fetchedSnaps[idx];
          fetchedMap[cid] = s.exists
            ? cloneJsonSafe(s.data())
            : { id: cid, version: chunkVersions[cid] || meta.version, guests: [] };
        });
        chunkIds.forEach(function (cid) {
          nextChunks[cid] = fetchedMap[cid] || cachedChunks[cid] || { id: cid, version: meta.version, guests: [] };
        });
        writeBoardCache({
          version: meta.version,
          groups: meta.groups || [],
          chunk_ids: chunkIds,
          chunk_versions: chunkVersions,
          trash_count: Number(meta.trash_count || 0),
          chunks: nextChunks,
        });
      }

      var rawGuests = flattenChunksGuests(meta, nextChunks);
      var seenIds = {};
      var dedupGuests = [];
      var hasDuplicateIds = false;
      rawGuests.forEach(function (g) {
        if (!g || !g.id) return;
        if (seenIds[g.id]) {
          hasDuplicateIds = true;
          return;
        }
        seenIds[g.id] = true;
        dedupGuests.push(g);
      });

      return {
        sessions: cfg.SESSIONS,
        groups: meta.groups || [],
        guests: dedupGuests,
        has_duplicate_ids: hasDuplicateIds,
        trash_count: Number(meta.trash_count || 0),
      };
    },
    createGroup: async function (payload) {
      var name = normalizeText(payload && payload.name);
      var session = String((payload && payload.session) || '');
      if (!name) throw new Error('Nama instansi / kelompok wajib diisi.');
      if (VALID_SESSIONS.indexOf(session) === -1) throw new Error('Sesi acara tidak valid.');
      var created = {
        id: generateId('grp'),
        name: name,
        session: session,
        office_address: normalizeText((payload && payload.office_address) || ''),
        office_pic: normalizeText((payload && payload.office_pic) || ''),
      };
      return await runChunkMutation(function () {
        return {
          chunkIds: [],
          apply: function (ctx) {
            var nextGroups = (ctx.meta.groups || []).concat([created]);
            return {
              groups: nextGroups,
              touchedChunks: {},
              result: created,
            };
          },
        };
      });
    },
    updateGroup: async function (id, payload) {
      return await runChunkMutation(function () {
        return {
          chunkIds: [],
          apply: function (ctx) {
            var groups = ctx.meta.groups || [];
            var idx = groups.findIndex(function (g) {
              return g.id === id;
            });
            if (idx === -1) throw new Error('Kelompok tidak ditemukan.');
            var existing = groups[idx];
            var nextName = payload && payload.name ? normalizeText(payload.name) : existing.name;
            var nextSession =
              payload && payload.session && VALID_SESSIONS.indexOf(payload.session) !== -1
                ? payload.session
                : existing.session;
            var updated = Object.assign({}, existing, {
              name: nextName,
              session: nextSession,
              office_address:
                payload && payload.office_address !== undefined
                  ? normalizeText(payload.office_address)
                  : existing.office_address || '',
              office_pic:
                payload && payload.office_pic !== undefined
                  ? normalizeText(payload.office_pic)
                  : existing.office_pic || '',
            });
            var nextGroups = groups.slice();
            nextGroups[idx] = updated;
            return {
              groups: nextGroups,
              touchedChunks: {},
              result: updated,
            };
          },
        };
      });
    },
    deleteGroup: async function (id) {
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();
      return await runChunkMutation(function (meta) {
        return {
          chunkIds: chunkIdsForGroup(meta, id),
          includeTrash: true,
          apply: function (ctx) {
            var nextGroups = (ctx.meta.groups || []).filter(function (g) {
              return g.id !== id;
            });
            var touched = {};
            var trashChanged = false;
            Object.keys(ctx.chunksMap).forEach(function (cid) {
              var list = ctx.chunksMap[cid].guests;
              var kept = [];
              var moved = false;
              list.forEach(function (g) {
                if (g.group_id === id && !isDeletedGuest(g)) {
                  ctx.trashGuests.push(
                    Object.assign({}, g, {
                      deleted_at: nowIso,
                      deleted_by_nama: actor.nama,
                      deleted_by_role: actor.role,
                    })
                  );
                  trashChanged = true;
                  moved = true;
                } else {
                  kept.push(g);
                }
              });
              if (moved) {
                ctx.chunksMap[cid].guests = kept;
                touched[cid] = true;
              }
            });
            return {
              groups: nextGroups,
              touchedChunks: touched,
              trashChanged: trashChanged,
              result: { id: id },
            };
          },
        };
      });
    },
    moveGroupSession: async function (id, payload) {
      var targetSession = String((payload && payload.target_session) || '');
      var subgroupFilter =
        payload && payload.subgroup !== undefined ? normalizeText(payload.subgroup) : '';
      if (VALID_SESSIONS.indexOf(targetSession) === -1) {
        throw new Error('Sesi tujuan tidak valid.');
      }
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();

      var moveSummary = await runChunkMutation(function (meta) {
        var groups = meta.groups || [];
        var sourceGrp = groups.find(function (g) {
          return g.id === id;
        });
        if (!sourceGrp) throw new Error('Kelompok asal tidak ditemukan.');
        if (sourceGrp.session === targetSession) {
          throw new Error('Kelompok sudah berada di sesi tersebut.');
        }
        var targetGrp = groups.find(function (g) {
          return (
            g.id !== sourceGrp.id &&
            g.session === targetSession &&
            normalizeKey(g.name) === normalizeKey(sourceGrp.name)
          );
        });
        var needAllChunks = Boolean(!subgroupFilter && targetGrp);
        return {
          chunkIds: needAllChunks ? meta.chunk_ids || [] : chunkIdsForGroup(meta, id),
          apply: function (ctx) {
            var curGroups = (ctx.meta.groups || []).slice();
            var src = curGroups.find(function (g) {
              return g.id === id;
            });
            var tgt = curGroups.find(function (g) {
              return (
                g.id !== src.id &&
                g.session === targetSession &&
                normalizeKey(g.name) === normalizeKey(src.name)
              );
            });
            var touched = {};
            var movedCount = 0;

            if (!subgroupFilter) {
              if (!tgt) {
                var updatedSrc = Object.assign({}, src, { session: targetSession });
                curGroups = curGroups.map(function (g) {
                  return g.id === src.id ? updatedSrc : g;
                });
                Object.keys(ctx.chunksMap).forEach(function (cid) {
                  movedCount += ctx.chunksMap[cid].guests.filter(function (g) {
                    return g.group_id === src.id;
                  }).length;
                });
              } else {
                Object.keys(ctx.chunksMap).forEach(function (cid) {
                  var changed = false;
                  ctx.chunksMap[cid].guests = ctx.chunksMap[cid].guests.map(function (g) {
                    var next = g;
                    if (g.delivery_office_group_id === src.id) {
                      next = Object.assign({}, next, { delivery_office_group_id: tgt.id });
                      changed = true;
                    }
                    if (next.group_id === src.id) {
                      movedCount += 1;
                      next = Object.assign({}, next, {
                        group_id: tgt.id,
                        updated_at: nowIso,
                        updated_by: actor.nama,
                      });
                      changed = true;
                    }
                    return next;
                  });
                  if (changed) touched[cid] = true;
                });
                curGroups = curGroups.filter(function (g) {
                  return g.id !== src.id;
                });
              }
            } else {
              if (!tgt) {
                tgt = {
                  id: generateId('grp'),
                  name: src.name,
                  session: targetSession,
                  office_address: src.office_address || '',
                  office_pic: src.office_pic || '',
                };
                curGroups.push(tgt);
              }
              Object.keys(ctx.chunksMap).forEach(function (cid) {
                var changed = false;
                ctx.chunksMap[cid].guests = ctx.chunksMap[cid].guests.map(function (g) {
                  if (
                    g.group_id === id &&
                    normalizeText(g.subgroup || '') === subgroupFilter
                  ) {
                    movedCount += 1;
                    changed = true;
                    return Object.assign({}, g, {
                      group_id: tgt.id,
                      origin_note: 'Pindahan dari ' + src.name,
                      updated_at: nowIso,
                      updated_by: actor.nama,
                    });
                  }
                  return g;
                });
                if (changed) touched[cid] = true;
              });
              if (movedCount === 0) {
                throw new Error('Tidak ada tamu aktif yang dapat dipindahkan.');
              }
            }

            return {
              groups: curGroups,
              touchedChunks: touched,
              result: { moved_count: movedCount },
            };
          },
        };
      });

      var freshBoard = await this.getBoard();
      return {
        moved_count: moveSummary.moved_count,
        groups: freshBoard.groups,
        guests: freshBoard.guests,
      };
    },
    createGuest: async function (payload) {
      var name = normalizeText(payload && payload.name);
      var groupId = String((payload && payload.group_id) || '');
      if (!name) throw new Error('Nama tamu wajib diisi.');
      var actor = await getCurrentActorInfo();
      var nameKey = normalizeKey(name);

      return await runChunkMutation(function (meta) {
        var targetCid = pickTargetChunkIdForInsert(meta, groupId, null);
        var readCids = chunkIdsForGroup(meta, groupId).slice();
        if (targetCid && readCids.indexOf(targetCid) === -1 && meta.chunk_versions && meta.chunk_versions[targetCid]) {
          readCids.push(targetCid);
        }
        return {
          chunkIds: readCids,
          apply: function (ctx) {
            var dup = null;
            Object.keys(ctx.chunksMap).some(function (cid) {
              var found = ctx.chunksMap[cid].guests.find(function (g) {
                return g.group_id === groupId && normalizeKey(g.name) === nameKey;
              });
              if (found) {
                dup = found;
                return true;
              }
              return false;
            });
            if (dup) {
              throw new Error('Tamu "' + dup.name + '" sudah terdaftar di kelompok ini.');
            }
            var created = {
              id: generateId('gst'),
              name: name,
              group_id: groupId,
              subgroup: normalizeText((payload && payload.subgroup) || ''),
              jabatan: normalizeText((payload && payload.jabatan) || ''),
              kota: normalizeText((payload && payload.kota) || ''),
              origin_note: normalizeText((payload && payload.origin_note) || ''),
              status:
                payload && VALID_STATUSES.indexOf(payload.status) !== -1
                  ? payload.status
                  : 'BELUM_KONFIRMASI',
              delivery_method: 'BELUM_DIATUR',
              delivery_status: 'BELUM_DIKIRIM',
              overlap_status: '',
              overlap_note: '',
              created_at: new Date().toISOString(),
              created_by: actor.nama,
            };
            if (!ctx.chunksMap[targetCid]) {
              ctx.chunksMap[targetCid] = { id: targetCid, version: ctx.meta.version || 1, guests: [] };
            }
            ctx.chunksMap[targetCid].guests.push(created);
            var touched = {};
            touched[targetCid] = true;
            return {
              touchedChunks: touched,
              result: created,
            };
          },
        };
      });
    },
    updateGuest: async function (id, payload) {
      var nextName = normalizeText(payload && payload.name);
      if (!nextName) throw new Error('Nama tamu tidak boleh kosong.');
      var actor = await getCurrentActorInfo();
      var nameKey = normalizeKey(nextName);

      return await runChunkMutation(function (meta) {
        var cid = meta.guest_chunks && meta.guest_chunks[id];
        var readCids;
        if (cid) {
          var cGroups = (meta.chunk_groups && meta.chunk_groups[cid]) || [];
          readCids = cGroups.length === 1 ? chunkIdsForGroup(meta, cGroups[0]).slice() : [cid];
          if (readCids.indexOf(cid) === -1) readCids.push(cid);
        } else {
          readCids = (meta.chunk_ids || []).slice();
        }
        return {
          chunkIds: readCids,
          apply: function (ctx) {
            var targetCid = cid;
            var list = targetCid && ctx.chunksMap[targetCid] ? ctx.chunksMap[targetCid].guests : [];
            var idx = list.findIndex(function (g) {
              return g.id === id;
            });
            if (idx === -1) {
              Object.keys(ctx.chunksMap).some(function (anyCid) {
                var anyList = ctx.chunksMap[anyCid] ? ctx.chunksMap[anyCid].guests : [];
                var foundIdx = anyList.findIndex(function (g) {
                  return g.id === id;
                });
                if (foundIdx !== -1) {
                  targetCid = anyCid;
                  list = anyList;
                  idx = foundIdx;
                  return true;
                }
                return false;
              });
            }
            if (idx === -1) throw new Error('Tamu tidak ditemukan.');
            var current = list[idx];
            var dup = null;
            Object.keys(ctx.chunksMap).some(function (checkCid) {
              var found = ctx.chunksMap[checkCid].guests.find(function (g) {
                return g.id !== id && g.group_id === current.group_id && normalizeKey(g.name) === nameKey;
              });
              if (found) {
                dup = found;
                return true;
              }
              return false;
            });
            if (dup) {
              throw new Error('Nama "' + dup.name + '" sudah digunakan tamu lain.');
            }
            var updated = Object.assign({}, current, {
              name: nextName,
              subgroup:
                payload && payload.subgroup !== undefined
                  ? normalizeText(payload.subgroup)
                  : current.subgroup || '',
              jabatan:
                payload && payload.jabatan !== undefined
                  ? normalizeText(payload.jabatan)
                  : current.jabatan || '',
              kota:
                payload && payload.kota !== undefined
                  ? normalizeText(payload.kota)
                  : current.kota || '',
              updated_at: new Date().toISOString(),
              updated_by: actor.nama,
            });
            list[idx] = updated;
            var touched = {};
            touched[targetCid] = true;
            return {
              touchedChunks: touched,
              result: updated,
            };
          },
        };
      });
    },
    moveGuest: async function (id, payload) {
      var actor = await getCurrentActorInfo();
      var targetGroupId = String((payload && payload.group_id) || '');
      var targetSession = String((payload && payload.target_session) || '');

      var runMoveTx = async function (forcedCid) {
        return await runChunkMutation(function (meta) {
          var cid = forcedCid || (meta.guest_chunks && meta.guest_chunks[id]);
          if (!cid) {
            var errMissing = new Error('__GUEST_CHUNK_MISSING__');
            errMissing.code = 'GUEST_CHUNK_MISSING';
            throw errMissing;
          }
          return {
            chunkIds: [cid],
            apply: function (ctx) {
              var groups = (ctx.meta.groups || []).slice();
              var list = ctx.chunksMap[cid] ? ctx.chunksMap[cid].guests : [];
              var idx = list.findIndex(function (g) {
                return g.id === id;
              });
              if (idx === -1) {
                var errStale = new Error('__GUEST_CHUNK_MISSING__');
                errStale.code = 'GUEST_CHUNK_MISSING';
                throw errStale;
              }
              var current = list[idx];
              var oldGroup = groups.find(function (g) {
                return g.id === current.group_id;
              });

              var targetGroup = null;
              var groupsChanged = false;
              if (targetGroupId) {
                targetGroup = groups.find(function (g) {
                  return g.id === targetGroupId;
                });
                if (!targetGroup) throw new Error('Kelompok tujuan tidak ditemukan.');
              } else if (targetSession) {
                if (VALID_SESSIONS.indexOf(targetSession) === -1) throw new Error('Sesi tujuan tidak valid.');
                var desiredName = oldGroup ? oldGroup.name : 'Tamu Pindahan';
                targetGroup = groups.find(function (g) {
                  return g.session === targetSession && normalizeKey(g.name) === normalizeKey(desiredName);
                });
                if (!targetGroup) {
                  targetGroup = {
                    id: generateId('grp'),
                    name: desiredName,
                    session: targetSession,
                    office_address: oldGroup ? oldGroup.office_address || '' : '',
                    office_pic: oldGroup ? oldGroup.office_pic || '' : '',
                  };
                  groups.push(targetGroup);
                  groupsChanged = true;
                }
              } else {
                throw new Error('Pilih kelompok atau sesi tujuan pemindahan.');
              }

              var hasSubgroup = payload && payload.subgroup !== undefined;
              var targetSubgroup = hasSubgroup ? normalizeText(payload.subgroup) : '';
              var updated = Object.assign({}, current, {
                group_id: targetGroup.id,
                subgroup: hasSubgroup && (targetSubgroup || targetGroupId) ? targetSubgroup : current.subgroup || '',
                updated_at: new Date().toISOString(),
                updated_by: actor.nama,
              });
              list[idx] = updated;
              var touched = {};
              touched[cid] = true;
              return {
                groups: groupsChanged ? groups : ctx.meta.groups,
                touchedChunks: touched,
                result: {
                  guest: updated,
                  newGroupName: targetGroup.name,
                  groups: groupsChanged ? groups : null,
                },
              };
            },
          };
        });
      };

      try {
        return await runMoveTx(null);
      } catch (err) {
        if (!err || err.code !== 'GUEST_CHUNK_MISSING') throw err;
        var metaSnap = await db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID).get();
        var metaData = metaSnap.exists ? metaSnap.data() : null;
        var allCids = metaData && Array.isArray(metaData.chunk_ids) ? metaData.chunk_ids : [];
        var foundCid = null;
        if (allCids.length > 0) {
          var snaps = await Promise.all(
            allCids.map(function (c) {
              return db.collection(BOARD_CHUNKS_COLLECTION).doc(c).get();
            })
          );
          for (var sIdx = 0; sIdx < snaps.length; sIdx++) {
            var sData = snaps[sIdx].exists ? snaps[sIdx].data() : null;
            var sGuests = sData && Array.isArray(sData.guests) ? sData.guests : [];
            if (sGuests.some(function (g) { return g && g.id === id; })) {
              foundCid = allCids[sIdx];
              break;
            }
          }
        }
        if (!foundCid) throw new Error('Tamu tidak ditemukan.');
        return await runMoveTx(foundCid);
      }
    },
    updateGuestStatus: async function (id, status) {
      return await runSingleGuestMutation(id, function (ctx, cid, list, idx) {
        var updated = Object.assign({}, list[idx], {
          status: status || 'BELUM_KONFIRMASI',
        });
        list[idx] = updated;
        var touched = {};
        touched[cid] = true;
        return { touchedChunks: touched, result: updated };
      });
    },
    updateGuestInvite: async function (id, isInvited) {
      return await runSingleGuestMutation(id, function (ctx, cid, list, idx) {
        var updated = Object.assign({}, list[idx], {
          is_invited: Boolean(isInvited),
        });
        list[idx] = updated;
        var touched = {};
        touched[cid] = true;
        return { touchedChunks: touched, result: updated };
      });
    },
    updateGuestPrinted: async function (id, isPrinted, printBatch) {
      var printed = Boolean(isPrinted);
      var batchVal = printed && printBatch ? Number(printBatch) : null;
      var nowIso = printed ? new Date().toISOString() : '';
      return await runChunkMutation(function (meta) {
        var cid = meta.guest_chunks && meta.guest_chunks[id];
        var readCids = cid ? [cid] : (meta.chunk_ids || []).slice();
        return {
          chunkIds: readCids,
          apply: function (ctx) {
            var targetCid = cid;
            var list = targetCid && ctx.chunksMap[targetCid] ? ctx.chunksMap[targetCid].guests : [];
            var idx = list.findIndex(function (g) {
              return g.id === id;
            });
            if (idx === -1) {
              Object.keys(ctx.chunksMap).some(function (anyCid) {
                var anyList = ctx.chunksMap[anyCid] ? ctx.chunksMap[anyCid].guests : [];
                var foundIdx = anyList.findIndex(function (g) {
                  return g.id === id;
                });
                if (foundIdx !== -1) {
                  targetCid = anyCid;
                  list = anyList;
                  idx = foundIdx;
                  return true;
                }
                return false;
              });
            }
            if (idx === -1) throw new Error('Tamu tidak ditemukan.');
            var updated = Object.assign({}, list[idx], {
              is_printed: printed,
              print_batch: printed ? (batchVal || list[idx].print_batch || null) : null,
              printed_at: printed ? nowIso : '',
            });
            list[idx] = updated;
            var touched = {};
            touched[targetCid] = true;
            return { touchedChunks: touched, result: updated };
          },
        };
      });
    },
    bulkUpdateGuestPrinted: async function (guestIds, isPrinted, printBatch) {
      var ids = Array.isArray(guestIds) ? guestIds : [];
      if (ids.length === 0) return { updated_count: 0, guests: [] };
      var printed = Boolean(isPrinted);
      var batchVal = printed && printBatch ? Number(printBatch) : null;
      var nowIso = printed ? new Date().toISOString() : '';
      return await runChunkMutation(function (meta) {
        var chunkMap = {};
        var idSet = {};
        var missingMapping = false;
        ids.forEach(function (id) {
          var sId = String(id);
          idSet[sId] = true;
          var cid = meta.guest_chunks && meta.guest_chunks[sId];
          if (cid) chunkMap[cid] = true;
          else missingMapping = true;
        });
        var targetCids = missingMapping || Object.keys(chunkMap).length === 0
          ? (meta.chunk_ids || []).slice()
          : Object.keys(chunkMap);
        if (targetCids.length === 0) {
          return {
            chunkIds: [],
            apply: function () {
              return { touchedChunks: {}, result: { updated_count: 0, guests: [] } };
            },
          };
        }
        return {
          chunkIds: targetCids,
          apply: function (ctx) {
            var touched = {};
            var updatedGuests = [];
            targetCids.forEach(function (cid) {
              var list = ctx.chunksMap[cid] ? ctx.chunksMap[cid].guests : [];
              var changed = false;
              for (var i = 0; i < list.length; i++) {
                if (idSet[list[i].id]) {
                  var u = Object.assign({}, list[i], {
                    is_printed: printed,
                    print_batch: printed ? (batchVal || list[i].print_batch || null) : null,
                    printed_at: printed ? nowIso : '',
                  });
                  list[i] = u;
                  updatedGuests.push(u);
                  changed = true;
                }
              }
              if (changed) touched[cid] = true;
            });
            return {
              touchedChunks: touched,
              result: { updated_count: updatedGuests.length, guests: updatedGuests },
            };
          },
        };
      });
    },
    renameSubgroup: async function (groupId, oldSubgroup, newSubgroup, kota) {
      var gId = String(groupId || '').trim();
      var oldSub = normalizeText(oldSubgroup || '');
      var newSub = normalizeText(newSubgroup || '');
      var nextKota = normalizeText(kota || '');
      if (!gId || !oldSub || !newSub) {
        throw new Error('Group ID, nama sub-bagian lama, dan nama baru wajib diisi.');
      }
      return await runChunkMutation(function (meta) {
        var targetCids = chunkIdsForGroup(meta, gId);
        if (targetCids.length === 0) {
          return {
            chunkIds: [],
            apply: function () {
              return { touchedChunks: {}, result: { updated_count: 0 } };
            },
          };
        }
        return {
          chunkIds: targetCids,
          apply: function (ctx) {
            var touched = {};
            var updatedCount = 0;
            targetCids.forEach(function (cid) {
              var list = ctx.chunksMap[cid].guests;
              var changed = false;
              for (var i = 0; i < list.length; i++) {
                if (list[i].group_id === gId && normalizeText(list[i].subgroup || '') === oldSub) {
                  var patch = { subgroup: newSub };
                  if (nextKota) patch.kota = nextKota;
                  list[i] = Object.assign({}, list[i], patch);
                  updatedCount += 1;
                  changed = true;
                }
              }
              if (changed) touched[cid] = true;
            });
            return {
              touchedChunks: touched,
              result: { updated_count: updatedCount, group_id: gId, old_subgroup: oldSub, new_subgroup: newSub, kota: nextKota },
            };
          },
        };
      });
    },
    updateGuestDelivery: async function (id, payload) {
      var actor = await getCurrentActorInfo();
      return await runSingleGuestMutation(id, function (ctx, cid, list, idx) {
        var current = list[idx];
        var built = buildDeliveryPatch(payload, ctx.meta.groups || [], current.group_id, current);
        if (built.error) throw new Error(built.error);
        var updated = Object.assign({}, current, built.patch, {
          updated_at: new Date().toISOString(),
          updated_by: actor.nama,
        });
        list[idx] = updated;
        var touched = {};
        touched[cid] = true;
        return { touchedChunks: touched, result: updated };
      });
    },
    bulkUpdateDelivery: async function (payload) {
      var body = payload || {};
      var guestIds = Array.isArray(body.guest_ids) ? body.guest_ids : null;
      var groupId = body.group_id ? String(body.group_id) : '';
      var subgroupFilter = body.subgroup !== undefined ? normalizeText(body.subgroup) : null;
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();

      return await runChunkMutation(function (meta) {
        var groups = meta.groups || [];
        var built = buildDeliveryPatch(body, groups, groupId || (groups[0] && groups[0].id), {});
        if (built.error) throw new Error(built.error);

        var idSet = {};
        var readCids = [];
        if (guestIds) {
          var hasMissingIndex = false;
          guestIds.forEach(function (id) {
            idSet[String(id)] = true;
            var cid = meta.guest_chunks && meta.guest_chunks[String(id)];
            if (cid) {
              readCids.push(cid);
            } else {
              hasMissingIndex = true;
            }
          });
          if (hasMissingIndex && Array.isArray(meta.chunk_ids)) {
            readCids = meta.chunk_ids.slice();
          }
        } else {
          readCids = Array.isArray(meta.chunk_ids) ? meta.chunk_ids.slice() : chunkIdsForGroup(meta, groupId);
        }

        return {
          chunkIds: readCids,
          apply: function (ctx) {
            var updatedRows = [];
            var touched = {};
            Object.keys(ctx.chunksMap).forEach(function (cid) {
              var changed = false;
              ctx.chunksMap[cid].guests = ctx.chunksMap[cid].guests.map(function (gst) {
                var matched = guestIds
                  ? Boolean(idSet[gst.id])
                  : gst.group_id === groupId &&
                    (subgroupFilter === null || subgroupFilter === '' || normalizeText(gst.subgroup || '') === subgroupFilter);
                if (!matched) return gst;
                var patch = Object.assign({}, built.patch);
                if (patch.delivery_method === 'TITIP_KANTOR' && !body.delivery_office_group_id) {
                  patch.delivery_office_group_id = gst.group_id;
                }
                var row = Object.assign({}, gst, patch, {
                  updated_at: nowIso,
                  updated_by: actor.nama,
                });
                updatedRows.push(row);
                changed = true;
                return row;
              });
              if (changed) touched[cid] = true;
            });
            if (updatedRows.length === 0) {
              throw new Error('Tidak ada tamu aktif yang cocok untuk diperbarui.');
            }
            return {
              touchedChunks: touched,
              result: { updated_count: updatedRows.length, guests: updatedRows },
            };
          },
        };
      });
    },
    bulkUpdateDeliveryStatus: async function (guestIds, deliveryStatus) {
      var idSet = {};
      var ids = guestIds || [];
      ids.forEach(function (id) {
        idSet[String(id)] = true;
      });
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();

      return await runChunkMutation(function (meta) {
        var hasMissingIndex = false;
        var readCids = ids.map(function (id) {
          var cid = meta.guest_chunks && meta.guest_chunks[String(id)];
          if (!cid) hasMissingIndex = true;
          return cid;
        }).filter(Boolean);
        if (hasMissingIndex && Array.isArray(meta.chunk_ids)) {
          readCids = meta.chunk_ids.slice();
        }

        return {
          chunkIds: readCids,
          apply: function (ctx) {
            var updatedRows = [];
            var touched = {};
            Object.keys(ctx.chunksMap).forEach(function (cid) {
              var changed = false;
              ctx.chunksMap[cid].guests = ctx.chunksMap[cid].guests.map(function (gst) {
                if (!idSet[gst.id]) return gst;
                var row = Object.assign({}, gst, {
                  delivery_status: deliveryStatus,
                  updated_at: nowIso,
                  updated_by: actor.nama,
                });
                updatedRows.push(row);
                changed = true;
                return row;
              });
              if (changed) touched[cid] = true;
            });
            if (updatedRows.length === 0) throw new Error('Tidak ada tamu aktif yang ditemukan.');
            return {
              touchedChunks: touched,
              result: { updated_count: updatedRows.length, delivery_status: deliveryStatus, guests: updatedRows },
            };
          },
        };
      });
    },
    bulkImportGuests: async function (payload) {
      var body = payload || {};
      var items = Array.isArray(body.items) ? body.items : [];
      var defaultGroupId = String(body.default_group_id || '');
      var defaultSession =
        VALID_SESSIONS.indexOf(String(body.default_session || '')) !== -1
          ? String(body.default_session)
          : VALID_SESSIONS[0];
      if (items.length === 0) throw new Error('Tidak ada baris data tamu untuk diimpor.');
      if (items.length > 500) throw new Error('Maksimal 500 baris dalam sekali import.');
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();

      return await runChunkMutation(function (meta) {
        return {
          chunkIds: meta.chunk_ids || [],
          apply: function (ctx) {
            var groups = (ctx.meta.groups || []).slice();
            var fallbackGroup = groups.find(function (g) {
              return g.id === defaultGroupId;
            });
            var existingKeys = {};
            Object.keys(ctx.chunksMap).forEach(function (cid) {
              ctx.chunksMap[cid].guests.forEach(function (g) {
                existingKeys[String(g.group_id) + '|' + normalizeKey(g.name)] = true;
              });
            });

            var groupsChanged = false;
            var createdGuests = [];
            var skippedCount = 0;
            var touched = {};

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
                targetGroup =
                  groups.find(function (g) {
                    return g.session === itemSession && normalizeKey(g.name) === normalizeKey(itemGroupName);
                  }) ||
                  groups.find(function (g) {
                    return normalizeKey(g.name) === normalizeKey(itemGroupName);
                  });
                if (!targetGroup) {
                  targetGroup = {
                    id: generateId('grp'),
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
                id: generateId('gst'),
                name: cleanName,
                group_id: targetGroup.id,
                subgroup: normalizeText((item && item.subgroup) || ''),
                jabatan: normalizeText((item && item.jabatan) || ''),
                kota: normalizeText((item && item.kota) || ''),
                origin_note: 'Import Excel',
                status: 'BELUM_KONFIRMASI',
                delivery_method: 'BELUM_DIATUR',
                delivery_status: 'BELUM_DIKIRIM',
                delivery_phone: normalizeText((item && item.delivery_phone) || ''),
                delivery_address: normalizeText((item && item.delivery_address) || ''),
                overlap_status: '',
                overlap_note: '',
                created_at: nowIso,
                created_by: actor.nama,
              };
              createdGuests.push(created);

              var targetCid = pickTargetChunkIdForInsert(ctx.meta, targetGroup.id, ctx.chunksMap);
              if (!ctx.chunksMap[targetCid]) {
                ctx.chunksMap[targetCid] = { id: targetCid, version: ctx.meta.version || 1, guests: [] };
                if (!ctx.meta.chunk_ids) ctx.meta.chunk_ids = [];
                if (ctx.meta.chunk_ids.indexOf(targetCid) === -1) ctx.meta.chunk_ids.push(targetCid);
              }
              ctx.chunksMap[targetCid].guests.push(created);
              touched[targetCid] = true;
            });

            if (createdGuests.length === 0) {
              throw new Error('Semua baris kosong atau sudah terdaftar di kelompok tujuan.');
            }
            return {
              groups: groupsChanged ? groups : ctx.meta.groups,
              touchedChunks: touched,
              result: {
                created_count: createdGuests.length,
                skipped_count: skippedCount,
                created_guests: createdGuests,
                groups: groupsChanged ? groups : null,
              },
            };
          },
        };
      });
    },
    bulkDeleteGuests: async function (guestIds) {
      var idSet = {};
      var ids = guestIds || [];
      ids.forEach(function (id) {
        if (id) idSet[String(id)] = true;
      });
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();

      return await runChunkMutation(function (meta) {
        var hasMissingIndex = false;
        var readCids = ids.map(function (id) {
          var cid = meta.guest_chunks && meta.guest_chunks[String(id)];
          if (!cid) hasMissingIndex = true;
          return cid;
        }).filter(Boolean);
        if (hasMissingIndex && Array.isArray(meta.chunk_ids)) {
          readCids = meta.chunk_ids.slice();
        }
        return {
          chunkIds: readCids,
          includeTrash: true,
          apply: function (ctx) {
            var deletedCount = 0;
            var touched = {};
            Object.keys(ctx.chunksMap).forEach(function (cid) {
              var kept = [];
              var changed = false;
              ctx.chunksMap[cid].guests.forEach(function (g) {
                if (idSet[g.id]) {
                  deletedCount += 1;
                  changed = true;
                  ctx.trashGuests.push(
                    Object.assign({}, g, {
                      deleted_at: nowIso,
                      deleted_by_id: actor.id,
                      deleted_by_nama: actor.nama,
                      deleted_by_username: actor.username,
                      deleted_by_role: actor.role,
                    })
                  );
                } else {
                  kept.push(g);
                }
              });
              if (changed) {
                ctx.chunksMap[cid].guests = kept;
                touched[cid] = true;
              }
            });
            if (deletedCount === 0) throw new Error('Tidak ada tamu aktif yang ditemukan.');
            return {
              touchedChunks: touched,
              trashChanged: true,
              result: { deleted_count: deletedCount },
            };
          },
        };
      });
    },
    resolveOverlap: async function (guestIds, overlapStatus, overlapNote) {
      var idSet = {};
      var ids = Array.isArray(guestIds) ? guestIds : [];
      ids.forEach(function (id) {
        if (id) idSet[String(id)] = true;
      });
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();

      return await runChunkMutation(function (meta) {
        var hasMissingIndex = false;
        var readCids = ids.map(function (id) {
          var cid = meta.guest_chunks && meta.guest_chunks[String(id)];
          if (!cid) hasMissingIndex = true;
          return cid;
        }).filter(Boolean);
        if (hasMissingIndex && Array.isArray(meta.chunk_ids)) {
          readCids = meta.chunk_ids.slice();
        }
        return {
          chunkIds: readCids,
          apply: function (ctx) {
            var updatedCount = 0;
            var touched = {};
            Object.keys(ctx.chunksMap).forEach(function (cid) {
              var changed = false;
              ctx.chunksMap[cid].guests = ctx.chunksMap[cid].guests.map(function (g) {
                if (!idSet[g.id]) return g;
                updatedCount += 1;
                changed = true;
                return Object.assign({}, g, {
                  overlap_status: overlapStatus,
                  overlap_note: overlapStatus ? overlapNote || '' : '',
                  overlap_updated_at: nowIso,
                  overlap_updated_by: actor.nama,
                });
              });
              if (changed) touched[cid] = true;
            });
            if (updatedCount === 0) throw new Error('Data tamu tidak ditemukan.');
            return {
              touchedChunks: touched,
              result: { updated_count: updatedCount, overlap_status: overlapStatus },
            };
          },
        };
      });
    },
    deleteGuest: async function (id) {
      var actor = await getCurrentActorInfo();
      var nowIso = new Date().toISOString();
      return await runSingleGuestMutation(id, function (ctx, cid, list, idx) {
        var trashed = Object.assign({}, list[idx], {
          deleted_at: nowIso,
          deleted_by_id: actor.id,
          deleted_by_nama: actor.nama,
          deleted_by_username: actor.username,
          deleted_by_role: actor.role,
        });
        list.splice(idx, 1);
        ctx.trashGuests.push(trashed);
        var touched = {};
        touched[cid] = true;
        return {
          touchedChunks: touched,
          trashChanged: true,
          result: { id: id, soft_deleted: true, guest: trashed },
        };
      }, { includeTrash: true });
    },
    getTrashGuests: async function () {
      await ensureChunkedStoreExists();
      var results = await Promise.all([
        db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID).get(),
        db.collection(BOARD_CHUNKS_COLLECTION).doc(TRASH_DOC_ID).get(),
      ]);
      var groups = results[0].exists && Array.isArray(results[0].data().groups) ? results[0].data().groups : [];
      var trashList = results[1].exists && Array.isArray(results[1].data().guests) ? results[1].data().guests : [];
      var groupMap = {};
      groups.forEach(function (grp) {
        groupMap[grp.id] = grp;
      });
      return trashList
        .slice()
        .sort(function (a, b) {
          return String(b.deleted_at || '').localeCompare(String(a.deleted_at || ''));
        })
        .map(function (g) {
          var grp = groupMap[g.group_id];
          return Object.assign({}, g, {
            group_name: grp ? grp.name : 'Kelompok Dihapus',
            session_id: grp ? grp.session : '',
          });
        });
    },
    restoreGuest: async function (id, groupId) {
      await ensureChunkedStoreExists();
      var preGroupId = groupId || '';
      if (!preGroupId) {
        var preTrashSnap = await db.collection(BOARD_CHUNKS_COLLECTION).doc(TRASH_DOC_ID).get();
        var preTrash = preTrashSnap.exists && Array.isArray(preTrashSnap.data().guests) ? preTrashSnap.data().guests : [];
        var preItem = preTrash.find(function (g) {
          return g.id === id;
        });
        if (!preItem) throw new Error('Data sampah tamu tidak ditemukan.');
        preGroupId = preItem.group_id || '';
      }
      return await runChunkMutation(function (meta) {
        var groups = meta.groups || [];
        var targetGrp =
          groups.find(function (g) {
            return g.id === preGroupId;
          }) || groups[0];
        if (!targetGrp) throw new Error('Buat kelompok terlebih dahulu sebelum merestore tamu.');
        var insertCid = pickTargetChunkIdForInsert(meta, targetGrp.id, null);
        return {
          chunkIds: insertCid && meta.chunk_versions && meta.chunk_versions[insertCid] ? [insertCid] : [],
          includeTrash: true,
          apply: function (ctx) {
            var idx = ctx.trashGuests.findIndex(function (g) {
              return g.id === id;
            });
            if (idx === -1) throw new Error('Data sampah tamu tidak ditemukan.');
            var item = ctx.trashGuests[idx];
            var curGroups = ctx.meta.groups || [];
            var resolvedGrpId = groupId || item.group_id;
            var grp =
              curGroups.find(function (g) {
                return g.id === resolvedGrpId;
              }) || curGroups[0];
            if (!grp) throw new Error('Buat kelompok terlebih dahulu sebelum merestore tamu.');

            var restored = Object.assign({}, item, {
              group_id: grp.id,
              restored_at: new Date().toISOString(),
            });
            delete restored.deleted_at;
            delete restored.deleted_by_id;
            delete restored.deleted_by_nama;
            delete restored.deleted_by_username;
            delete restored.deleted_by_role;

            ctx.trashGuests.splice(idx, 1);
            if (!ctx.chunksMap[insertCid]) {
              ctx.chunksMap[insertCid] = { id: insertCid, version: ctx.meta.version || 1, guests: [] };
            }
            ctx.chunksMap[insertCid].guests.push(restored);
            var touched = {};
            touched[insertCid] = true;
            return {
              touchedChunks: touched,
              trashChanged: true,
              result: restored,
            };
          },
        };
      });
    },
    permanentDeleteGuest: async function (id) {
      return await runChunkMutation(function () {
        return {
          chunkIds: [],
          includeTrash: true,
          apply: function (ctx) {
            var before = ctx.trashGuests.length;
            ctx.trashGuests = ctx.trashGuests.filter(function (g) {
              return g.id !== id;
            });
            return {
              touchedChunks: {},
              trashChanged: ctx.trashGuests.length !== before,
              result: { id: id },
            };
          },
        };
      });
    },
    restoreBackup: async function (payload) {
      var incomingGroups = Array.isArray(payload && payload.groups) ? payload.groups : [];
      var incomingGuests = Array.isArray(payload && payload.guests) ? payload.guests : [];

      var groupMap = {};
      var cleanGroups = [];
      incomingGroups.forEach(function (g) {
        if (!g || !g.id || !g.name) return;
        var clean = {
          id: String(g.id),
          name: normalizeText(g.name),
          session: VALID_SESSIONS.indexOf(g.session) !== -1 ? g.session : 'sabtu_pagi',
          office_address: normalizeText(g.office_address || ''),
          office_pic: normalizeText(g.office_pic || ''),
        };
        groupMap[clean.id] = true;
        cleanGroups.push(clean);
      });

      var seenNames = {};
      var cleanGuests = [];
      incomingGuests.forEach(function (gst) {
        if (!gst || !gst.name || !gst.group_id || !groupMap[gst.group_id]) return;
        var cleanName = normalizeText(gst.name);
        var key = String(gst.group_id) + '|' + normalizeKey(cleanName);
        if (!normalizeKey(cleanName) || seenNames[key]) return;
        seenNames[key] = true;
        cleanGuests.push({
          id: gst.id ? String(gst.id) : generateId('gst'),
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

      var oldMetaSnap = await db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID).get();
      var oldMeta = oldMetaSnap.exists ? oldMetaSnap.data() : {};
      var oldChunkIds = Array.isArray(oldMeta.chunk_ids) ? oldMeta.chunk_ids : [];
      var nextVer = Number(oldMeta.version || 0) + 1;

      var chunksMap = packAllGuestsIntoChunks(cleanGroups, cleanGuests, nextVer);
      var nextSeq = Math.max(Object.keys(chunksMap).length, Number(oldMeta.next_seq || 0));
      var nextMeta = buildChunksMetadataFromMap(cleanGroups, chunksMap, 0, nextVer, nextSeq);

      var ops = [];
      Object.keys(chunksMap).forEach(function (cid) {
        ops.push({ type: 'set', ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(cid), data: chunksMap[cid] });
      });
      oldChunkIds.forEach(function (oldCid) {
        if (!chunksMap[oldCid]) {
          ops.push({ type: 'delete', ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(oldCid) });
        }
      });
      ops.push({ type: 'set', ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(TRASH_DOC_ID), data: { guests: [] } });
      ops.push({ type: 'set', ref: db.collection(BOARD_CHUNKS_COLLECTION).doc(META_DOC_ID), data: nextMeta });

      await commitBatchedOps(ops);
      writeBoardCache({
        version: nextMeta.version,
        groups: nextMeta.groups,
        chunk_ids: nextMeta.chunk_ids,
        chunk_versions: nextMeta.chunk_versions,
        trash_count: 0,
        chunks: chunksMap,
      });
      return { groups: cleanGroups, guests: cleanGuests };
    },
    syncPendingSeedCatalog: async function () {
      var seed = global.UNDANGANKU_SEED || {};
      var seedGroups = Array.isArray(seed.groups) ? seed.groups : [];
      var seedGuests = Array.isArray(seed.guests) ? seed.guests : [];

      return await runChunkMutation(function (meta) {
        var allCids = Array.isArray(meta.chunk_ids) ? meta.chunk_ids.slice() : [];
        return {
          chunkIds: allCids,
          includeTrash: true,
          apply: function (ctx) {
            var groups = (ctx.meta.groups || []).slice();
            var existingGroupIds = {};
            groups.forEach(function (g) {
              if (g && g.id) existingGroupIds[g.id] = true;
            });

            var touched = {};
            var seenInChunks = {};
            var dedupRemoved = 0;
            allCids.forEach(function (cid) {
              var list = ctx.chunksMap[cid] && Array.isArray(ctx.chunksMap[cid].guests)
                ? ctx.chunksMap[cid].guests
                : [];
              var cleaned = [];
              var changed = false;
              list.forEach(function (g) {
                if (!g || !g.id) return;
                if (seenInChunks[g.id]) {
                  dedupRemoved += 1;
                  changed = true;
                  return;
                }
                seenInChunks[g.id] = true;
                cleaned.push(g);
              });
              if (changed) {
                ctx.chunksMap[cid].guests = cleaned;
                touched[cid] = true;
              }
            });

            var existingGuestIds = Object.assign({}, ctx.meta.guest_chunks || {}, seenInChunks);
            ctx.trashGuests.forEach(function (g) {
              if (g && g.id) existingGuestIds[g.id] = true;
            });

            var addedGroups = 0;
            var newlyAddedGroupIds = {};
            seedGroups.forEach(function (grp) {
              if (!grp || !grp.id || existingGroupIds[grp.id]) return;
              addedGroups += 1;
              newlyAddedGroupIds[grp.id] = true;
              groups.push(grp);
            });

            var toAdd = [];
            seedGuests.forEach(function (gst) {
              if (!gst || !gst.id || existingGuestIds[gst.id]) return;
              var isNewBatchGuest = /^kel_(2[1-9]|[3-4]\d)$/.test(String(gst.id));
              if (!newlyAddedGroupIds[gst.group_id] && !isNewBatchGuest) return;
              existingGuestIds[gst.id] = true;
              toAdd.push(gst);
            });

            var seq = Number(ctx.meta.next_seq || (ctx.meta.chunk_ids ? ctx.meta.chunk_ids.length : 0));
            for (var i = 0; i < toAdd.length; i += MAX_GUESTS_PER_CHUNK) {
              var cid = 'chk_' + String(seq);
              seq += 1;
              ctx.chunksMap[cid] = {
                id: cid,
                version: ctx.meta.version || 1,
                guests: toAdd.slice(i, i + MAX_GUESTS_PER_CHUNK),
              };
              touched[cid] = true;
            }

            return {
              groups: groups,
              touchedChunks: touched,
              result: {
                added_groups: addedGroups,
                added_guests: toAdd.length,
                dedup_removed: dedupRemoved,
              },
            };
          },
        };
      });
    },
  };
})(window);
