(function (global) {
  'use strict';

  var cfg = global.UNDANGANKU_CONFIG;
  var unauthorizedHandler = null;
  var urlTokenOverride = '';

  function getToken() {
    if (urlTokenOverride) {
      return urlTokenOverride;
    }
    try {
      return global.localStorage.getItem(cfg.TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function setToken(token) {
    try {
      if (token) {
        global.localStorage.setItem(cfg.TOKEN_KEY, token);
      } else {
        global.localStorage.removeItem(cfg.TOKEN_KEY);
      }
    } catch (e) {
      // Abaikan jika storage diblokir browser
    }
  }

  function setUrlToken(token) {
    urlTokenOverride = String(token || '').trim();
  }

  function clearUrlToken() {
    urlTokenOverride = '';
  }

  async function request(path, options) {
    var opts = options || {};
    var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    var token = getToken();
    if (token && !opts.skipAuth) {
      headers.Authorization = 'Bearer ' + token;
    }

    var response = await fetch(cfg.API_BASE + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });

    var json = null;
    try {
      json = await response.json();
    } catch (err) {
      json = null;
    }

    if (response.status === 401 && !opts.skipUnauthorizedCallback) {
      var fromUrlMode = Boolean(urlTokenOverride);
      if (!fromUrlMode) {
        setToken('');
      } else {
        urlTokenOverride = '';
      }
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler(fromUrlMode, json && json.message);
      }
    }

    if (!response.ok || !json || json.success === false) {
      var errMsg =
        (json && json.message) || 'Permintaan gagal (HTTP ' + response.status + ').';
      var error = new Error(errMsg);
      error.status = response.status;
      error.payload = json;
      throw error;
    }

    return json.data;
  }

  global.UndanganApi = {
    isFirebaseMode: function () {
      return false;
    },
    checkBootstrapNeeded: function () {
      return Promise.resolve({ needed: false });
    },
    logout: function () {
      return Promise.resolve();
    },
    getToken: getToken,
    setToken: setToken,
    setUrlToken: setUrlToken,
    clearUrlToken: clearUrlToken,
    onUnauthorized: function (fn) {
      unauthorizedHandler = fn;
    },
    login: function (username, password) {
      return request('/auth/login', {
        method: 'POST',
        body: { username: username, password: password },
        skipAuth: true,
        skipUnauthorizedCallback: true,
      });
    },
    getMe: function () {
      return request('/auth/me');
    },
    getUsers: function () {
      return request('/users');
    },
    createUser: function (payload) {
      return request('/users', { method: 'POST', body: payload });
    },
    updateUser: function (id, payload) {
      return request('/users/' + encodeURIComponent(id), { method: 'PUT', body: payload });
    },
    deleteUser: function (id) {
      return request('/users/' + encodeURIComponent(id), { method: 'DELETE' });
    },
    createAccessLink: function (id, rotate) {
      return request('/users/' + encodeURIComponent(id) + '/access-link', {
        method: 'POST',
        body: { rotate: Boolean(rotate) },
      });
    },
    getBoard: function () {
      return request('/board');
    },
    createGroup: function (payload) {
      return request('/groups', { method: 'POST', body: payload });
    },
    updateGroup: function (id, payload) {
      return request('/groups/' + encodeURIComponent(id), { method: 'PUT', body: payload });
    },
    deleteGroup: function (id) {
      return request('/groups/' + encodeURIComponent(id), { method: 'DELETE' });
    },
    moveGroupSession: function (id, payload) {
      return request('/groups/' + encodeURIComponent(id) + '/move-session', {
        method: 'POST',
        body: payload,
      });
    },
    createGuest: function (payload) {
      return request('/guests', { method: 'POST', body: payload });
    },
    updateGuest: function (id, payload) {
      return request('/guests/' + encodeURIComponent(id), { method: 'PUT', body: payload });
    },
    moveGuest: function (id, payload) {
      return request('/guests/' + encodeURIComponent(id) + '/move', {
        method: 'POST',
        body: payload,
      });
    },
    updateGuestStatus: function (id, status) {
      return request('/guests/' + encodeURIComponent(id) + '/status', {
        method: 'PATCH',
        body: status ? { status: status } : {},
      });
    },
    updateGuestInvite: function (id, isInvited) {
      return request('/guests/' + encodeURIComponent(id) + '/invite', {
        method: 'PATCH',
        body: { is_invited: Boolean(isInvited) },
      });
    },
    updateGuestPrinted: function (id, isPrinted, printBatch) {
      return request('/guests/' + encodeURIComponent(id) + '/printed', {
        method: 'PATCH',
        body: {
          is_printed: Boolean(isPrinted),
          print_batch: printBatch || null,
        },
      });
    },
    bulkUpdateGuestPrinted: function (guestIds, isPrinted, printBatch) {
      return request('/guests/bulk-printed', {
        method: 'POST',
        body: {
          guest_ids: guestIds,
          is_printed: Boolean(isPrinted),
          print_batch: printBatch || null,
        },
      });
    },
    renameSubgroup: function (groupId, oldSubgroup, newSubgroup, kota) {
      return request('/guests/rename-subgroup', {
        method: 'POST',
        body: {
          group_id: groupId,
          old_subgroup: oldSubgroup,
          new_subgroup: newSubgroup,
          kota: kota || '',
        },
      });
    },
    updateGuestDelivery: function (id, payload) {
      return request('/guests/' + encodeURIComponent(id) + '/delivery', {
        method: 'PATCH',
        body: payload,
      });
    },
    bulkUpdateDelivery: function (payload) {
      return request('/guests/bulk-delivery', {
        method: 'POST',
        body: payload,
      });
    },
    bulkUpdateDeliveryStatus: function (guestIds, deliveryStatus) {
      return request('/guests/bulk-delivery-status', {
        method: 'POST',
        body: { guest_ids: guestIds, delivery_status: deliveryStatus },
      });
    },
    bulkImportGuests: function (payload) {
      return request('/guests/bulk-import', {
        method: 'POST',
        body: payload,
      });
    },
    bulkDeleteGuests: function (guestIds) {
      return request('/guests/bulk-delete', {
        method: 'POST',
        body: { guest_ids: guestIds },
      });
    },
    resolveOverlap: function (guestIds, overlapStatus, overlapNote) {
      return request('/guests/resolve-overlap', {
        method: 'POST',
        body: {
          guest_ids: guestIds,
          overlap_status: overlapStatus,
          overlap_note: overlapNote || '',
        },
      });
    },
    deleteGuest: function (id) {
      return request('/guests/' + encodeURIComponent(id), { method: 'DELETE' });
    },
    getTrashGuests: function () {
      return request('/guests/trash');
    },
    restoreGuest: function (id, groupId) {
      return request('/guests/' + encodeURIComponent(id) + '/restore', {
        method: 'POST',
        body: groupId ? { group_id: groupId } : {},
      });
    },
    permanentDeleteGuest: function (id) {
      return request('/guests/' + encodeURIComponent(id) + '/permanent', {
        method: 'DELETE',
      });
    },
    restoreBackup: function (payload) {
      return request('/backup/restore', { method: 'POST', body: payload });
    },
    syncPendingSeedCatalog: function () {
      return Promise.resolve({ added_groups: 0, added_guests: 0 });
    },
  };
})(window);
