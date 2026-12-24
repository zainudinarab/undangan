(function (global) {
  'use strict';

  var cfg = global.UNDANGANKU_CONFIG;
  var api = global.UndanganApi;
  var exporter = global.UndanganExport;

  global.undanganApp = function undanganApp() {
    var overlapMemo = null;
    var boardFilterMemo = null;
    var EMPTY_ARRAY = [];

    function toRaw(val) {
      return global.Alpine && typeof global.Alpine.raw === 'function'
        ? global.Alpine.raw(val)
        : val;
    }

    return {
      // Auth state
      isFirebaseMode: Boolean(api && api.isFirebaseMode && api.isFirebaseMode()),
      bootstrapNeeded: false,
      bootstrapForm: {
        username: 'admin',
        nama: 'Administrator UndanganKu',
        password: '',
        loading: false,
        error: '',
      },
      authChecking: true,
      isAuthenticated: false,
      isUrlTokenMode: false,
      urlTokenError: '',
      currentUser: null,
      loginForm: {
        username: '',
        password: '',
        loading: false,
        error: '',
      },

      // Core board state
      sessions: cfg.SESSIONS,
      deliveryMethods: cfg.DELIVERY_METHODS,
      activeView: 'board', // 'board' | 'distribution'
      activeSession: 'sabtu_pagi',
      groups: [],
      guests: [],
      searchQuery: '',
      kotaFilter: 'ALL',
      expandedGroups: {},
      expandedSubgroups: {},
      subgroupRenderLimits: {},
      expandedOffices: {},
      sidebarOpen: false,
      loadingBoard: false,
      syncingIdiSeed: false,

      // Distribution view state
      distributionTab: 'TITIP_KANTOR',
      distributionSearch: '',
      posFilter: 'ALL', // 'ALL' | 'NO_ADDRESS' | 'NO_RESI' | 'WITH_RESI' | 'TERKIRIM'
      driverFilter: 'ALL',
      courierPrintCols: {
        showGroup: false,
        showSubgroup: false,
        showJabatan: false,
        showKota: true,
        showPhone: false,
        showStatus: true,
        showParaf: true,
      },
      newDriverName: '',
      savedDrivers: (function () {
        try {
          var raw = localStorage.getItem('undanganku_saved_drivers');
          var parsed = raw ? JSON.parse(raw) : [];
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          return [];
        }
      })(), // 'ALL' | 'NO_DRIVER' | <driver_name>
      distributionPrintMode: 'list', // 'list' | 'labels' | 'receipt' | 'courier_list'
      printingDistribution: false,
      printingBoard: false,
      printingLabel103: false,
      label103ModalOpen: false,
      label103Config: {
        source: 'SESSION_ALL', // 'ALL_INVITED' | 'SESSION_ALL' | 'GROUP' | 'PRINT_BATCH' | 'KIRIM_POS' (legacy: 'INVITED_SESSION' | 'INVITED_UNPRINTED' | 'ALL_UNPRINTED')
        session: '',
        group_id: '',
        subgroup: '',
        groupSearch: '',
        selectedGroupNames: [], // multi-select nama instansi (normalized key, lintas sesi digabung)
        selectedGroupSessions: null, // null = semua sesi terpilih
        selectedGroupIds: [], // legacy
        selectedSubgroupsMap: {}, // { [groupKey]: string[] } (key tidak ada = semua sub-instansi terpilih)
        selectedSubgroups: null, // legacy
        groupInvitedOnly: true,
        unprintedOnly: false,
        deliveryFilter: 'UNSET', // 'ALL' | 'UNSET' | 'IN_PROCESS' | 'TERKIRIM'
        printBatch: '',
        search: '',
        selectedIds: [],
        placementMode: 'AUTO', // 'AUTO' | 'MANUAL'
        startSlot: 1,
        manualSlots: [],
        manualRepeatAllPages: false,
        previewPage: 0,
        printMode: 'ALL', // 'ALL' | 'CURRENT_PAGE' | 'CALIBRATION'
        customFontSizes: {}, // { [guestId]: number (pt) }
        showJabatan: true,
        showGroup: true,
        showSubgroup: true,
        showSession: false,
        showKota: false,
        showAddress: false,
        showBorder: true,
        paperSize: 'A4', // 'A4' (210x297mm) | '103' (206x144mm)
        paperAlign: 'left', // 'left' | 'center' | 'right'
        offsetX: 0,
        offsetY: 0,
        cellWidth: 64,
        cellHeight: 32,
        colGap: 3,
        rowGap: 2.5,
        topMargin: 4,
        leftMargin: 4,
        autoMarkPrinted: true,
        // Template editor
        align: 'left', // 'left' | 'center'
        nameSize: 'md', // 'xs' | 'sm' | 'md' | 'lg'
        nameBold: true,
        topSize: 7,
        bottomSize: 7.5,
        topGap: 2,
        bottomGap: 2,
        cellPadY: 1.5,
        cellPadX: 1.5,
        fontFamily: 'DEFAULT',
        topMode: 'DEFAULT', // 'NONE' | 'DEFAULT' | 'CUSTOM' | 'FIELD'
        topCustomText: 'Kepada Yth.',
        topField: 'jabatan', // 'jabatan' | 'subgroup' | 'group' | 'kota'
        bottomMode: 'DATA', // 'NONE' | 'DATA' | 'CUSTOM' | 'BOTH'
        bottomCustomText: 'di Tempat',
        showSubgroup: false,
      },
      label103SavedTemplates: [],
      label103SelectedTemplateId: '',
      label103NewTemplateName: '',
      printedSessionFilter: 'ALL', // 'ALL' | 'sabtu_pagi' | 'sabtu_sore' | 'minggu_siang'
      printedStatusFilter: 'ALL', // 'ALL' | 'UNPRINTED' | 'PRINTED'
      printedBatchFilter: 'ALL', // 'ALL' | <batchNumberString>
      printedSearch: '',
      printedSelectedIds: [],
      printedBulkUpdating: false,
      printingAbsensi: false,
      absensiConfig: {
        source: 'PRINT_BATCH', // 'ALL_INVITED' | 'SESSION_ALL' | 'MULTI_GROUP' | 'PRINT_BATCH' (legacy: 'INVITED_SESSION' | 'GROUP')
        session: '',
        printBatch: '',
        group_id: '',
        subgroup: '',
        selectedSessions: ['sabtu_pagi', 'sabtu_sore', 'minggu_siang'],
        selectedGroupIds: [],
        selectedSubgroupsMap: {},
        groupInvitedOnly: true,
        search: '',
        title: 'DAFTAR ABSENSI / TANDA TERIMA UNDANGAN',
        subtitle: '',
        paper: 'A4_PORTRAIT', // 'A4_PORTRAIT' | 'A4_LANDSCAPE' | 'F4_PORTRAIT'
        showJabatan: true,
        showGroup: true,
        showSubgroup: true,
        showSession: false,
        showKota: false,
        showInviteStatus: false,
        showCourier: false,
        showParaf: true,
        showNotes: false,
        groupBy: 'NONE', // 'NONE' | 'GROUP' | 'SUBGROUP' | 'GROUP_SUBGROUP'
        sortBy: 'NAME_ASC', // 'DEFAULT' | 'NAME_ASC' | 'NAME_DESC' | 'GROUP_NAME'
      },
      receiptOfficeId: '',
      bulkDeliveryModalOpen: false,
      renameSubgroupModalOpen: false,
      renameSubgroupSaving: false,
      renameSubgroupForm: {
        group_id: '',
        group_name: '',
        old_subgroup: '',
        new_subgroup: '',
        kota: '',
      },
      bulkForm: {
        group_id: '',
        subgroup: '',
        delivery_method: 'TITIP_KANTOR',
        delivery_office_group_id: '',
        delivery_address: '',
        delivery_note: '',
      },

      // Multi-select mode di Board
      multiSelectMode: false,
      selectedGuestIds: [],
      selectedBulkDeliveryModalOpen: false,
      selectedBulkForm: {
        delivery_method: 'KIRIM_POS',
        delivery_office_group_id: '',
        delivery_address: '',
        delivery_note: '',
      },

      // Template & Kirim Pesan WA
      waTemplateModalOpen: false,
      waTemplate:
        (global.localStorage && global.localStorage.getItem('undanganku_wa_template')) ||
        "Assalamu'alaikum Wr. Wb.\nYth. {nama}\n{jabatan_baris}Dengan hormat, kami bermaksud menyampaikan undangan pada sesi *{sesi}* ({instansi}).\n\n{detail_kirim}\nAtas perhatian dan kehadirannya kami ucapkan terima kasih.\nPanitia UndanganKu",
      waSendModalOpen: false,
      waPreviewGuest: null,
      waPreviewPhone: '',
      waPreviewText: '',

      // Import Excel (.xlsx / .csv) modal
      importModalOpen: false,
      importLoading: false,
      importSubmitting: false,
      importFileName: '',
      importDefaultSession: 'sabtu_pagi',
      importDefaultGroupId: '',
      importRows: [],

      // Modal Lengkapi Alamat & Resi Pos (Admin / Panitia)
      resiModalOpen: false,
      resiGuest: null,
      resiForm: {
        delivery_phone: '',
        delivery_address: '',
        courier_name: '',
        tracking_number: '',
        delivery_status: 'BELUM_DIKIRIM',
        delivery_note: '',
      },

      // Toast notification
      toast: { show: false, message: '', type: 'success' },
      toastTimer: null,

      // Custom Confirmation Modal (menggantikan window.confirm browser)
      confirmModal: {
        open: false,
        title: 'Konfirmasi',
        message: '',
        confirmLabel: 'Ya, Lanjutkan',
        tone: 'emerald',
        resolver: null,
      },

      // Guest Action Modal (menu titik 3: Edit / Pindah / Distribusi / Hapus)
      guestActionModalOpen: false,
      actionGuest: null,
      actionGuestMode: 'menu',
      movingGuest: false,
      actionEditName: '',
      actionEditSubgroup: '',
      actionEditJabatan: '',
      actionEditKota: '',
      moveSubgroupInput: '',
      deliveryForm: {
        delivery_method: 'BELUM_DIATUR',
        delivery_office_group_id: '',
        delivery_address: '',
        delivery_phone: '',
        delivery_note: '',
        courier_name: '',
        courier_phone: '',
        tracking_number: '',
        delivery_status: 'BELUM_DIKIRIM',
      },

      // Admin Trash (Data Terhapus) modal
      trashCount: 0,
      trashModalOpen: false,
      trashLoading: false,
      trashList: [],

      // Pindah Group / Sub-bagian ke Sesi Lain modal
      moveGroupModalOpen: false,
      moveGroupTarget: null,
      moveGroupSubgroup: '',

      // Add guest modal
      guestModalOpen: false,
      guestForm: {
        name: '',
        group_id: '',
        subgroup: '',
        jabatan: '',
        kota: '',
      },

      // Tinjau Rangkap Jabatan / Nama Sama modal
      overlapModalOpen: false,
      overlapFilter: 'UNRESOLVED',
      overlapHighlightId: '',
      overlapResolving: false,

      // Instansi / group modal
      groupModalOpen: false,
      groupForm: {
        name: '',
        session: 'sabtu_pagi',
        office_address: '',
        office_pic: '',
      },
      editingGroupId: null,
      editingGroupName: '',
      editingGroupOfficeAddress: '',
      editingGroupOfficePic: '',

      // Admin user management modal
      userModalOpen: false,
      usersLoading: false,
      usersList: [],
      editingUserId: null,
      generatedLinkBox: null,
      userForm: {
        username: '',
        nama: '',
        password: '',
        role: 'PANITIA',
        is_aktif: true,
      },

      async init() {
        var self = this;
        if (this.$watch) {
          this.$watch('activeView', function (val) {
            if (self._skipRoutePush) return;
            self.syncRouteForView(val, false);
          });
        }
        if (global.addEventListener) {
          global.addEventListener('popstate', function () {
            if (!self.isAuthenticated) return;
            var v = self.resolveRouteView();
            self.navigateToView(v, true);
          });
        }
        api.onUnauthorized(function (fromUrlMode, reason) {
          self.handleSessionExpired(fromUrlMode, reason);
        });

        var params = new URLSearchParams(global.location ? global.location.search : '');
        var urlToken = (params.get('token') || params.get('akses') || '').trim();
        if (urlToken) {
          this.isUrlTokenMode = true;
          api.setUrlToken(urlToken);
          try {
            var urlMe = await api.getMe();
            this.currentUser = urlMe.user;
            this.isAuthenticated = true;
            this.urlTokenError = '';
            await this.loadBoard();
            var urlView = this.resolveRouteView();
            if (urlView && urlView !== 'board') {
              this.navigateToView(urlView, true);
            }
          } catch (err) {
            api.clearUrlToken();
            this.currentUser = null;
            this.isAuthenticated = false;
            this.urlTokenError =
              (err && err.message) ||
              'Link akses tidak valid, sudah dicabut, atau masa berlakunya berakhir.';
          } finally {
            this.authChecking = false;
          }
          return;
        }

        if (!this.isFirebaseMode) {
          var token = api.getToken();
          if (!token) {
            this.authChecking = false;
            this.isAuthenticated = false;
            return;
          }
        }

        try {
          var me = await api.getMe();
          this.currentUser = me.user;
          this.isAuthenticated = true;
          await this.loadBoard();
          var initialView = this.resolveRouteView();
          if (initialView && initialView !== 'board') {
            this.navigateToView(initialView, true);
          }
        } catch (err) {
          api.setToken('');
          this.currentUser = null;
          this.isAuthenticated = false;
          if (this.isFirebaseMode && api.checkBootstrapNeeded) {
            var bootCheck = await api.checkBootstrapNeeded();
            this.bootstrapNeeded = Boolean(bootCheck && bootCheck.needed);
          }
        } finally {
          this.authChecking = false;
        }
      },

      get isAdmin() {
        return Boolean(this.currentUser && this.currentUser.role === 'ADMIN');
      },

      get isPimpinan() {
        return Boolean(this.currentUser && this.currentUser.role === 'PIMPINAN');
      },

      handleSessionExpired(fromUrlMode, reason) {
        this.isAuthenticated = false;
        this.currentUser = null;
        this.groups = [];
        this.guests = [];
        this.activeView = 'board';
        this.userModalOpen = false;
        this.trashModalOpen = false;
        this.bulkDeliveryModalOpen = false;
        this.resiModalOpen = false;
        this.guestModalOpen = false;
        this.groupModalOpen = false;
        this.closeGuestActionModal();
        if (fromUrlMode || this.isUrlTokenMode) {
          this.urlTokenError =
            reason || 'Link akses sudah dicabut atau berakhir. Hubungi Admin untuk link baru.';
        } else {
          this.loginForm.error = 'Sesi login Anda berakhir. Silakan login kembali.';
        }
      },

      switchToStandardLogin() {
        api.clearUrlToken();
        this.isUrlTokenMode = false;
        this.urlTokenError = '';
        this.isAuthenticated = false;
        this.currentUser = null;
        if (global.history && global.history.replaceState && global.location) {
          global.history.replaceState({}, '', global.location.pathname);
        }
      },

      async submitLogin() {
        this.loginForm.error = '';
        if (!this.loginForm.username.trim() || !this.loginForm.password) {
          this.loginForm.error = 'Username dan password wajib diisi.';
          return;
        }

        this.loginForm.loading = true;
        try {
          var data = await api.login(this.loginForm.username, this.loginForm.password);
          api.setToken(data.token);
          this.currentUser = data.user;
          this.isAuthenticated = true;
          this.loginForm.password = '';
          await this.loadBoard();
          this.notify('Selamat datang, ' + data.user.nama + '!', 'success');
        } catch (err) {
          this.loginForm.error = err.message || 'Gagal login.';
        } finally {
          this.loginForm.loading = false;
        }
      },

      async submitBootstrapAdmin() {
        this.bootstrapForm.error = '';
        if (!this.bootstrapForm.username.trim() || !this.bootstrapForm.password) {
          this.bootstrapForm.error = 'Username/Email dan password minimal 6 karakter wajib diisi.';
          return;
        }
        this.bootstrapForm.loading = true;
        try {
          var data = await api.bootstrapInitialAdmin({
            username: this.bootstrapForm.username,
            nama: this.bootstrapForm.nama,
            password: this.bootstrapForm.password,
          });
          this.bootstrapNeeded = false;
          this.bootstrapForm.password = '';
          this.currentUser = data.user;
          this.isAuthenticated = true;
          await this.loadBoard();
          this.notify('Admin dibuat & 277 data tamu awal berhasil diisi ke Firestore!', 'success');
        } catch (err) {
          this.bootstrapForm.error = err.message || 'Gagal menginisialisasi Admin Firebase.';
        } finally {
          this.bootstrapForm.loading = false;
        }
      },

      async logout() {
        if (api.logout) {
          try {
            await api.logout();
          } catch (e) { }
        }
        api.setToken('');
        this.isAuthenticated = false;
        this.currentUser = null;
        this.groups = [];
        this.guests = [];
        this.sidebarOpen = false;
        this.userModalOpen = false;
        this.loginForm.error = '';
        this.loginForm.password = '';
      },

      async loadBoard() {
        var hasWarmCache = false;
        if (typeof api.getCachedBoard === 'function' && (!this.guests || this.guests.length === 0)) {
          try {
            var cached = api.getCachedBoard();
            if (cached && Array.isArray(cached.guests) && cached.guests.length > 0) {
              this.groups = Array.isArray(cached.groups) ? cached.groups : [];
              this.guests = cached.guests;
              this.trashCount = Number(cached.trash_count || 0);
              hasWarmCache = true;
            }
          } catch (_) { }
        }
        this.loadingBoard = !hasWarmCache;
        try {
          var board = await api.getBoard();
          this.groups = Array.isArray(board.groups) ? board.groups : [];
          this.guests = Array.isArray(board.guests) ? board.guests : [];
          this.trashCount = Number(board.trash_count || 0);
          if (this.isFirebaseMode && !this.isPimpinan && (this.idiPendingSyncCount() > 0 || board.has_duplicate_ids) && !this._autoSyncedSeed) {
            this._autoSyncedSeed = true;
            this.syncPendingIdiData();
          }
        } catch (err) {
          if (!hasWarmCache) {
            this.notify(err.message || 'Gagal memuat data undangan.', 'error');
          }
        } finally {
          this.loadingBoard = false;
        }
      },

      idiPendingSyncCount() {
        if (!this.isFirebaseMode) return 0;
        var seed = global.UNDANGANKU_SEED;
        if (!seed || !Array.isArray(seed.groups) || !Array.isArray(seed.guests)) return 0;
        var grpIds = {};
        this.groups.forEach(function (g) {
          grpIds[g.id] = true;
        });
        var missingGroupIds = {};
        seed.groups.forEach(function (g) {
          if (g && g.id && !grpIds[g.id]) {
            missingGroupIds[g.id] = true;
          }
        });
        var gstIds = {};
        this.guests.forEach(function (g) {
          gstIds[g.id] = true;
        });
        var pending = 0;
        seed.guests.forEach(function (g) {
          if (!g || !g.id || gstIds[g.id]) return;
          var isNewBatchGuest = /^kel_(2[1-9]|[3-4]\d)$/.test(String(g.id));
          if (missingGroupIds[g.group_id] || isNewBatchGuest) {
            pending += 1;
          }
        });
        return pending;
      },

      pendingSeedGroupNames() {
        var seed = global.UNDANGANKU_SEED;
        if (!seed || !Array.isArray(seed.groups)) return '';
        var grpIds = {};
        this.groups.forEach(function (g) {
          grpIds[g.id] = true;
        });
        return seed.groups
          .filter(function (g) {
            return g && g.id && !grpIds[g.id];
          })
          .map(function (g) {
            return g.name;
          })
          .join(', ');
      },

      async syncPendingIdiData() {
        if (!this.isFirebaseMode || this.syncingIdiSeed) return;
        this.syncingIdiSeed = true;
        try {
          var seed = global.UNDANGANKU_SEED || { groups: [] };
          var grpIdsBefore = {};
          this.groups.forEach(function (g) {
            grpIdsBefore[g.id] = true;
          });
          var pendingGroups = (seed.groups || []).filter(function (g) {
            return g && g.id && !grpIdsBefore[g.id];
          });
          var res = await api.syncPendingSeedCatalog();
          await this.loadBoard();
          var self = this;
          if (pendingGroups.length > 0) {
            this.activeSession = pendingGroups[0].session || this.activeSession;
            pendingGroups.forEach(function (g) {
              self.expandedGroups[g.id] = true;
            });
          }
          if (res && (res.added_guests > 0 || res.added_groups > 0)) {
            this.notify(
              'Data grup/tamu baru berhasil dimasukkan (' +
              (res.added_guests || 0) +
              ' tamu baru).',
              'success'
            );
          }
        } catch (err) {
          this.notify(err.message || 'Gagal memasukkan data baru ke Firebase.', 'error');
        } finally {
          this.syncingIdiSeed = false;
        }
      },

      notify(message, type) {
        var self = this;
        this.toast = { show: true, message: message, type: type || 'success' };
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(function () {
          self.toast.show = false;
        }, 3600);
      },

      askConfirm(opts) {
        var self = this;
        var cfgOpts = opts || {};
        if (this.confirmModal.resolver) {
          this.confirmModal.resolver(false);
        }
        return new Promise(function (resolve) {
          self.confirmModal = {
            open: true,
            title: cfgOpts.title || 'Konfirmasi Tindakan',
            message: cfgOpts.message || 'Apakah Anda yakin?',
            confirmLabel: cfgOpts.confirmLabel || 'Ya, Lanjutkan',
            tone: cfgOpts.tone || 'emerald',
            resolver: resolve,
          };
        });
      },

      resolveConfirm(accepted) {
        var resolver = this.confirmModal.resolver;
        this.confirmModal.open = false;
        this.confirmModal.resolver = null;
        if (typeof resolver === 'function') {
          resolver(Boolean(accepted));
        }
      },

      sessionLabel(sessionId) {
        return cfg.SESSION_LABELS[sessionId] || sessionId;
      },

      normalize(text) {
        return String(text || '')
          .trim()
          .replace(/\s+/g, ' ')
          .toLowerCase();
      },

      getFilteredBoardIndex() {
        var rawGuests = toRaw(this.guests);
        var guestsLen = rawGuests.length;
        var q = this.normalize(this.searchQuery);
        var kota = this.kotaFilter || 'ALL';
        if (
          boardFilterMemo &&
          boardFilterMemo.rawGuests === rawGuests &&
          boardFilterMemo.guestsLen === guestsLen &&
          boardFilterMemo.q === q &&
          boardFilterMemo.kota === kota
        ) {
          return boardFilterMemo;
        }

        var self = this;
        var allByGroup = {};
        var filteredByGroup = {};
        var sectionsByGroup = {};

        for (var i = 0; i < guestsLen; i++) {
          var gst = rawGuests[i];
          var gid = gst.group_id;
          if (!allByGroup[gid]) allByGroup[gid] = [];
          allByGroup[gid].push(gst);

          if (!self.matchesKotaFilter(gst)) continue;
          if (q) {
            var matched =
              self.normalize(gst.name).indexOf(q) !== -1 ||
              self.normalize(gst.subgroup || '').indexOf(q) !== -1 ||
              self.normalize(gst.kota || '').indexOf(q) !== -1 ||
              self.normalize(gst.jabatan || '').indexOf(q) !== -1;
            if (!matched) continue;
          }
          if (!filteredByGroup[gid]) filteredByGroup[gid] = [];
          filteredByGroup[gid].push(gst);
        }

        Object.keys(filteredByGroup).forEach(function (gid) {
          var list = filteredByGroup[gid];
          var order = [];
          var map = {};
          for (var j = 0; j < list.length; j++) {
            var item = list[j];
            var key = (item.subgroup || '').trim() || 'Lainnya';
            if (!map[key]) {
              map[key] = [];
              order.push(key);
            }
            map[key].push(item);
          }

          if (order.length === 1 && order[0] === 'Lainnya') {
            sectionsByGroup[gid] = [{ name: '', items: map['Lainnya'] }];
          } else {
            sectionsByGroup[gid] = order.map(function (name) {
              return { name: name, items: map[name] };
            });
          }
        });

        boardFilterMemo = {
          rawGuests: rawGuests,
          guestsLen: guestsLen,
          q: q,
          kota: kota,
          allByGroup: allByGroup,
          filteredByGroup: filteredByGroup,
          sectionsByGroup: sectionsByGroup,
        };
        return boardFilterMemo;
      },

      sessionCount(sessionId) {
        var idx = this.getFilteredBoardIndex();
        var rawGroups = toRaw(this.groups);
        var total = 0;
        for (var i = 0; i < rawGroups.length; i++) {
          var g = rawGroups[i];
          if (g.session === sessionId) {
            var list = idx.allByGroup[g.id];
            if (list) total += list.length;
          }
        }
        return total;
      },

      sessionInvitedCount(sessionId) {
        var idx = this.getFilteredBoardIndex();
        var rawGroups = toRaw(this.groups);
        var invited = 0;
        for (var i = 0; i < rawGroups.length; i++) {
          var g = rawGroups[i];
          if (g.session === sessionId) {
            var list = idx.allByGroup[g.id];
            if (list) {
              for (var j = 0; j < list.length; j++) {
                if (list[j] && list[j].is_invited) invited += 1;
              }
            }
          }
        }
        return invited;
      },

      sessionCountLabel(sessionId) {
        return this.sessionInvitedCount(sessionId) + '/' + this.sessionCount(sessionId);
      },

      invitedItemsCount(items) {
        var list = items || [];
        var count = 0;
        for (var i = 0; i < list.length; i++) {
          if (list[i] && list[i].is_invited) count += 1;
        }
        return count;
      },

      groupsInSession(sessionId) {
        return this.groups.filter(function (g) {
          return g.session === sessionId;
        });
      },

      availableCities() {
        var seen = {};
        var cities = [];
        var rawGuests = toRaw(this.guests);
        for (var i = 0; i < rawGuests.length; i++) {
          var k = (rawGuests[i].kota || '').trim();
          if (!k || seen[k]) continue;
          seen[k] = true;
          cities.push(k);
        }
        cities.sort(function (a, b) {
          return a.localeCompare(b, 'id');
        });
        return cities;
      },

      matchesKotaFilter(gst) {
        if (!this.kotaFilter || this.kotaFilter === 'ALL') return true;
        var k = (gst.kota || '').trim();
        if (this.kotaFilter === 'EMPTY') return !k;
        return k === this.kotaFilter;
      },

      visibleGroupsForActiveTab() {
        var self = this;
        var q = this.normalize(this.searchQuery);
        var hasKotaFilter = Boolean(this.kotaFilter && this.kotaFilter !== 'ALL');
        var idx = this.getFilteredBoardIndex();
        return this.groupsInSession(this.activeSession).filter(function (grp) {
          if (!q && !hasKotaFilter) return true;
          var filtered = idx.filteredByGroup[grp.id];
          if (filtered && filtered.length > 0) return true;
          if (q && self.normalize(grp.name).indexOf(q) !== -1) {
            var allInGrp = idx.allByGroup[grp.id] || EMPTY_ARRAY;
            return allInGrp.some(function (gst) {
              return self.matchesKotaFilter(gst);
            });
          }
          return false;
        });
      },

      guestsForGroup(groupId) {
        return this.getFilteredBoardIndex().filteredByGroup[groupId] || EMPTY_ARRAY;
      },

      guestSectionsForGroup(groupId) {
        return this.getFilteredBoardIndex().sectionsByGroup[groupId] || EMPTY_ARRAY;
      },

      isGroupExpanded(groupId) {
        if (this.printingBoard || this.normalize(this.searchQuery)) return true;
        return Boolean(this.expandedGroups[groupId]);
      },

      toggleGroupExpand(groupId) {
        this.expandedGroups[groupId] = !this.expandedGroups[groupId];
      },

      subgroupKey(groupId, subName) {
        return groupId + '::' + subName;
      },

      isSubgroupExpanded(groupId, subName) {
        if (this.printingBoard || this.normalize(this.searchQuery)) return true;
        return Boolean(this.expandedSubgroups[this.subgroupKey(groupId, subName)]);
      },

      openSingleSubgroup(groupId, subName) {
        var targetKey = this.subgroupKey(groupId, subName);
        var currentlyOpen = Boolean(this.expandedSubgroups[targetKey]);
        var nextState = Object.assign({}, this.expandedSubgroups);
        var prefix = groupId + '::';

        Object.keys(nextState).forEach(function (k) {
          if (k.indexOf(prefix) === 0) {
            delete nextState[k];
          }
        });

        if (!currentlyOpen) {
          nextState[targetKey] = true;
        }
        this.expandedSubgroups = nextState;

        var nextLimits = Object.assign({}, this.subgroupRenderLimits);
        var limitsChanged = false;
        Object.keys(nextLimits).forEach(function (k) {
          if (k.indexOf(prefix) === 0) {
            delete nextLimits[k];
            limitsChanged = true;
          }
        });
        if (limitsChanged) {
          this.subgroupRenderLimits = nextLimits;
        }
      },

      visibleSectionItems(groupId, sec) {
        if (!sec || !Array.isArray(sec.items)) return EMPTY_ARRAY;
        if (this.printingBoard || this.normalize(this.searchQuery)) {
          return sec.items;
        }
        var key = this.subgroupKey(groupId, sec.name || '');
        var limit = this.subgroupRenderLimits[key] || 60;
        if (sec.items.length <= limit) {
          return sec.items;
        }
        return sec.items.slice(0, limit);
      },

      hasMoreSectionItems(groupId, sec) {
        if (!sec || !Array.isArray(sec.items)) return false;
        if (this.printingBoard || this.normalize(this.searchQuery)) return false;
        var key = this.subgroupKey(groupId, sec.name || '');
        var limit = this.subgroupRenderLimits[key] || 60;
        return sec.items.length > limit;
      },

      showMoreSubgroupItems(groupId, subName, step) {
        var key = this.subgroupKey(groupId, subName || '');
        var cur = this.subgroupRenderLimits[key] || 60;
        var next = Object.assign({}, this.subgroupRenderLimits);
        next[key] = cur + (step || 80);
        this.subgroupRenderLimits = next;
      },

      showAllSubgroupItems(groupId, subName, total) {
        var key = this.subgroupKey(groupId, subName || '');
        var next = Object.assign({}, this.subgroupRenderLimits);
        next[key] = total || 99999;
        this.subgroupRenderLimits = next;
      },

      subgroupsForGroup(groupId) {
        var seen = {};
        var names = [];
        this.guests.forEach(function (gst) {
          if (gst.group_id !== groupId) return;
          var sg = (gst.subgroup || '').trim();
          if (sg && !seen[sg]) {
            seen[sg] = true;
            names.push(sg);
          }
        });
        return names;
      },

      // Guest Action Modal logic (titik 3 -> modal mobile-friendly)
      groupNameForGuest(guest) {
        if (!guest) return '';
        var grp = this.groups.find(function (g) {
          return g.id === guest.group_id;
        });
        if (!grp) return '-';
        return grp.name + ' (' + this.sessionLabel(grp.session) + ')';
      },

      openGuestActionModal(guest) {
        this.actionGuest = guest;
        this.actionGuestMode = 'menu';
        this.actionEditName = guest.name;
        this.actionEditSubgroup = guest.subgroup || '';
        this.actionEditJabatan = guest.jabatan || '';
        this.actionEditKota = guest.kota || '';
        this.moveSubgroupInput = '';
        this.guestActionModalOpen = true;
      },

      closeGuestActionModal() {
        this.guestActionModalOpen = false;
        this.actionGuest = null;
        this.actionGuestMode = 'menu';
        this.actionEditName = '';
        this.actionEditSubgroup = '';
        this.actionEditJabatan = '';
        this.actionEditKota = '';
        this.moveSubgroupInput = '';
      },

      switchActionMode(mode) {
        if (!this.actionGuest) return;
        this.actionGuestMode = mode;
        if (mode === 'edit') {
          this.actionEditName = this.actionGuest.name;
          this.actionEditSubgroup = this.actionGuest.subgroup || '';
          this.actionEditJabatan = this.actionGuest.jabatan || '';
          this.actionEditKota = this.actionGuest.kota || '';
        } else if (mode === 'move') {
          this.moveSubgroupInput = '';
        } else if (mode === 'delivery') {
          var currentMethod = this.actionGuest.delivery_method || 'BELUM_DIATUR';
          this.deliveryForm = {
            delivery_method:
              currentMethod === 'BELUM_DIATUR' ? 'TITIP_KANTOR' : currentMethod,
            delivery_office_group_id:
              this.actionGuest.delivery_office_group_id || this.actionGuest.group_id || '',
            delivery_address: this.actionGuest.delivery_address || '',
            delivery_phone: this.actionGuest.delivery_phone || '',
            delivery_note: this.actionGuest.delivery_note || '',
            courier_name: this.actionGuest.courier_name || '',
            courier_phone: this.actionGuest.courier_phone || '',
            tracking_number: this.actionGuest.tracking_number || '',
            delivery_status: this.actionGuest.delivery_status || 'BELUM_DIKIRIM',
          };
        }
      },

      deliveryLabel(method) {
        return cfg.DELIVERY_LABELS[method || 'BELUM_DIATUR'] || 'Belum Diatur';
      },

      officeGroupById(groupId) {
        return (
          this.groups.find(function (g) {
            return g.id === groupId;
          }) || null
        );
      },

      async saveActionDelivery() {
        if (!this.actionGuest) return;
        try {
          var payload = {
            delivery_method: this.deliveryForm.delivery_method,
            delivery_office_group_id: this.deliveryForm.delivery_office_group_id,
            delivery_address: this.deliveryForm.delivery_address,
            delivery_phone: this.deliveryForm.delivery_phone,
            delivery_note: this.deliveryForm.delivery_note,
            courier_name: this.deliveryForm.courier_name,
            courier_phone: this.deliveryForm.courier_phone,
            tracking_number: this.deliveryForm.tracking_number,
            delivery_status: this.deliveryForm.delivery_status,
          };
          var updated = await api.updateGuestDelivery(this.actionGuest.id, payload);
          this.guests = this.guests.map(function (g) {
            return g.id === updated.id ? updated : g;
          });
          this.closeGuestActionModal();
          this.notify(
            'Distribusi "' +
            updated.name +
            '" disimpan (' +
            this.deliveryLabel(updated.delivery_method) +
            ').',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal menyimpan distribusi undangan.', 'error');
        }
      },

      async quickSetDelivery(method) {
        if (!this.actionGuest) return;
        try {
          var updated = await api.updateGuestDelivery(this.actionGuest.id, {
            delivery_method: method,
            delivery_office_group_id:
              method === 'TITIP_KANTOR'
                ? this.actionGuest.delivery_office_group_id || this.actionGuest.group_id
                : '',
            delivery_address:
              method === 'KIRIM_POS' ? this.actionGuest.delivery_address || '' : '',
            delivery_phone: this.actionGuest.delivery_phone || '',
            delivery_note: this.actionGuest.delivery_note || '',
            delivery_status: this.actionGuest.delivery_status || 'BELUM_DIKIRIM',
          });
          this.guests = this.guests.map(function (g) {
            return g.id === updated.id ? updated : g;
          });
          this.closeGuestActionModal();
          this.notify(
            '"' +
            updated.name +
            '" diatur: ' +
            this.deliveryLabel(updated.delivery_method) +
            '.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui pengiriman.', 'error');
        }
      },

      moveTargetsGroupedBySession() {
        var self = this;
        return this.sessions.map(function (ses) {
          return {
            sessionId: ses.id,
            sessionLabel: ses.label,
            groups: self.groupsInSession(ses.id),
          };
        });
      },

      sessionOfGuest(guest) {
        if (!guest) return '';
        var grp = this.groups.find(function (g) {
          return g.id === guest.group_id;
        });
        return grp ? grp.session : '';
      },

      async moveGuest(guestId, targetGroupId, targetSubgroup) {
        try {
          var res = await api.moveGuest(guestId, {
            group_id: targetGroupId,
            subgroup: targetSubgroup !== undefined ? targetSubgroup : '',
          });
          var updated = res.guest;
          if (Array.isArray(res.groups)) {
            this.groups = res.groups;
          }
          this.guests = this.guests.map(function (g) {
            return g.id === updated.id ? updated : g;
          });
          this.closeGuestActionModal();
          this.notify(
            '"' + updated.name + '" dipindah ke ' + res.newGroupName + '.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memindahkan tamu.', 'error');
        }
      },

      async moveGuestToSession(guestId, targetSession, targetSubgroup) {
        if (!guestId || this.movingGuest) return;
        this.movingGuest = true;
        try {
          var payload = { target_session: targetSession };
          if (targetSubgroup && targetSubgroup.trim()) {
            payload.subgroup = targetSubgroup.trim();
          }
          var res = await api.moveGuest(guestId, payload);
          var updated = res.guest;
          if (Array.isArray(res.groups)) {
            this.groups = res.groups;
          }
          this.guests = this.guests.map(function (g) {
            return g.id === updated.id ? updated : g;
          });
          this.closeGuestActionModal();
          this.notify(
            '"' +
            updated.name +
            '" dipindah ke ' +
            this.sessionLabel(targetSession) +
            ' (' +
            res.newGroupName +
            ').',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memindahkan sesi tamu.', 'error');
        } finally {
          this.movingGuest = false;
        }
      },

      openMoveGroupModal(grp) {
        this.moveGroupTarget = grp;
        this.moveGroupSubgroup = '';
        this.moveGroupModalOpen = true;
      },

      async submitMoveGroupSession(targetSession) {
        if (!this.moveGroupTarget) return;
        var grp = this.moveGroupTarget;
        var sg = (this.moveGroupSubgroup || '').trim();
        var confirmText = sg
          ? 'Pindahkan sub-bagian "' +
          sg +
          '" dari "' +
          grp.name +
          '" ke sesi ' +
          this.sessionLabel(targetSession) +
          '?'
          : 'Pindahkan seluruh group "' +
          grp.name +
          '" ke sesi ' +
          this.sessionLabel(targetSession) +
          '?';
        var ok = await this.askConfirm({
          title: 'Pindah Sesi',
          message: confirmText,
          confirmLabel: 'Ya, Pindahkan',
          tone: 'emerald',
        });
        if (!ok) return;

        try {
          var res = await api.moveGroupSession(grp.id, {
            target_session: targetSession,
            subgroup: sg || undefined,
          });
          this.groups = Array.isArray(res.groups) ? res.groups : this.groups;
          this.guests = Array.isArray(res.guests) ? res.guests : this.guests;
          this.moveGroupModalOpen = false;
          this.moveGroupTarget = null;
          this.activeSession = targetSession;
          this.notify(
            res.moved_count +
            ' tamu dari "' +
            grp.name +
            '" dipindah ke ' +
            this.sessionLabel(targetSession) +
            '.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memindahkan group ke sesi lain.', 'error');
        }
      },

      async saveActionEditGuest() {
        if (!this.actionGuest) return;
        var target = this.actionGuest;
        var trimmed = (this.actionEditName || '').trim();
        if (!trimmed) {
          this.notify('Nama tamu tidak boleh kosong.', 'error');
          return;
        }
        var nextSubgroup = (this.actionEditSubgroup || '').trim();
        var nextJabatan = (this.actionEditJabatan || '').trim();
        var nextKota = (this.actionEditKota || '').trim();
        var prevSnapshot = {
          name: target.name,
          subgroup: target.subgroup || '',
          jabatan: target.jabatan || '',
          kota: target.kota || '',
        };
        var structureChanged =
          prevSnapshot.subgroup !== nextSubgroup ||
          prevSnapshot.kota !== nextKota ||
          prevSnapshot.name !== trimmed;

        // Optimistic update: langsung ubah di layar & tutup modal seketika
        target.name = trimmed;
        target.subgroup = nextSubgroup;
        target.jabatan = nextJabatan;
        target.kota = nextKota;
        if (structureChanged) {
          this.guests = this.guests.slice();
        }
        this.closeGuestActionModal();
        this.notify('Data tamu "' + trimmed + '" disimpan.', 'success');

        try {
          var updated = await api.updateGuest(target.id, {
            name: trimmed,
            subgroup: nextSubgroup,
            jabatan: nextJabatan,
            kota: nextKota,
          });
          target.name = updated.name;
          target.subgroup = updated.subgroup || '';
          target.jabatan = updated.jabatan || '';
          target.kota = updated.kota || '';
          target.updated_at = updated.updated_at;
          target.updated_by = updated.updated_by;
        } catch (err) {
          target.name = prevSnapshot.name;
          target.subgroup = prevSnapshot.subgroup;
          target.jabatan = prevSnapshot.jabatan;
          target.kota = prevSnapshot.kota;
          if (structureChanged) {
            this.guests = this.guests.slice();
          }
          this.notify(err.message || 'Gagal memperbarui data tamu.', 'error');
        }
      },

      async removeGuest(guest) {
        if (!guest) return;
        var ok = await this.askConfirm({
          title: 'Hapus Tamu ke Sampah',
          message:
            'Hapus tamu "' +
            guest.name +
            '"? Data akan dipindahkan ke Sampah dengan catatan akun penghapus dan masih dapat direstore oleh Admin.',
          confirmLabel: 'Ya, Pindahkan ke Sampah',
          tone: 'red',
        });
        if (!ok) return;
        try {
          await api.deleteGuest(guest.id);
          this.guests = this.guests.filter(function (g) {
            return g.id !== guest.id;
          });
          if (this.actionGuest && this.actionGuest.id === guest.id) {
            this.closeGuestActionModal();
          }
          if (this.isAdmin) {
            this.trashCount = this.trashCount + 1;
          }
          this.notify('Tamu "' + guest.name + '" dipindahkan ke Sampah.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal menghapus tamu.', 'error');
        }
      },

      // Add Guest Modal + Live Duplicate Detection
      openAddGuestModal() {
        var currentGroups = this.groupsInSession(this.activeSession);
        var defaultGroup = currentGroups[0] || this.groups[0];
        this.guestForm = {
          name: '',
          group_id: defaultGroup ? defaultGroup.id : '',
          subgroup: '',
          jabatan: '',
          kota: '',
        };
        this.guestModalOpen = true;
        this.sidebarOpen = false;
      },

      duplicateMatches() {
        var q = this.normalize(this.guestForm.name);
        if (q.length < 3) return [];
        var self = this;
        return this.guests
          .filter(function (gst) {
            return self.normalize(gst.name).indexOf(q) !== -1;
          })
          .slice(0, 5)
          .map(function (gst) {
            var grp = self.groups.find(function (g) {
              return g.id === gst.group_id;
            });
            return {
              guest: gst,
              groupName: grp ? grp.name : 'Tanpa Kelompok',
              sessionLabel: grp ? self.sessionLabel(grp.session) : '-',
              exact: self.normalize(gst.name) === q,
            };
          });
      },

      hasExactDuplicate() {
        var self = this;
        return this.duplicateMatches().some(function (m) {
          return m.exact && m.guest.group_id === self.guestForm.group_id;
        });
      },

      submitAddGuest() {
        var name = String(this.guestForm.name || '').trim();
        var groupId = this.guestForm.group_id;
        if (!name) {
          this.notify('Nama tamu wajib diisi.', 'error');
          return;
        }
        if (!groupId) {
          this.notify('Pilih instansi / kelompok tujuan terlebih dahulu.', 'error');
          return;
        }
        if (this.hasExactDuplicate()) {
          this.notify('Tamu "' + name + '" sudah terdaftar di kelompok ini.', 'error');
          return;
        }

        var payload = {
          name: name,
          group_id: groupId,
          subgroup: String(this.guestForm.subgroup || '').trim(),
          jabatan: String(this.guestForm.jabatan || '').trim(),
          kota: String(this.guestForm.kota || '').trim(),
        };

        var tempId = 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        var optimisticGuest = {
          id: tempId,
          name: payload.name,
          group_id: payload.group_id,
          subgroup: payload.subgroup,
          jabatan: payload.jabatan,
          kota: payload.kota,
          status: 'BELUM_KONFIRMASI',
          delivery_method: 'BELUM_DIATUR',
          delivery_status: 'BELUM_DIKIRIM',
          is_invited: true,
          _syncing: true,
        };

        this.guests.push(optimisticGuest);
        this.expandedGroups[optimisticGuest.group_id] = true;
        if (optimisticGuest.subgroup) {
          this.openSingleSubgroup(optimisticGuest.group_id, optimisticGuest.subgroup);
        }
        this.guestModalOpen = false;
        this.notify('Tamu "' + optimisticGuest.name + '" ditambahkan (menyimpan...).', 'success');

        var self = this;
        api
          .createGuest(payload)
          .then(function (created) {
            var idx = self.guests.findIndex(function (g) {
              return g.id === tempId;
            });
            if (idx !== -1) {
              self.guests.splice(idx, 1, created);
            } else {
              self.guests.push(created);
            }
            if (
              self.label103Config &&
              Array.isArray(self.label103Config.selectedIds)
            ) {
              var sIdx = self.label103Config.selectedIds.indexOf(tempId);
              if (sIdx !== -1) {
                self.label103Config.selectedIds.splice(sIdx, 1, created.id);
              }
            }
          })
          .catch(function (err) {
            self.guests = self.guests.filter(function (g) {
              return g.id !== tempId;
            });
            self.notify((err && err.message) || 'Gagal menyimpan tamu ke server.', 'error');
          });
      },

      async moveExistingInsteadOfDuplicate(matchItem) {
        if (!this.guestForm.group_id) {
          this.notify('Pilih instansi tujuan di formulir terlebih dahulu.', 'error');
          return;
        }
        await this.moveGuest(
          matchItem.guest.id,
          this.guestForm.group_id,
          this.guestForm.subgroup
        );
        this.guestModalOpen = false;
      },

      // Kelola Instansi / Group Page (Full View)
      openAddGroupModal() {
        this.groupForm = {
          name: '',
          session: this.activeSession,
          office_address: '',
          office_pic: '',
        };
        this.editingGroupId = null;
        this.editingGroupName = '';
        this.editingGroupOfficeAddress = '';
        this.editingGroupOfficePic = '';
        this.activeView = 'groups';
        this.sidebarOpen = false;
      },

      async submitAddGroup() {
        if (!this.groupForm.name.trim()) {
          this.notify('Nama instansi wajib diisi.', 'error');
          return;
        }
        try {
          var created = await api.createGroup({
            name: this.groupForm.name,
            session: this.groupForm.session,
            office_address: this.groupForm.office_address,
            office_pic: this.groupForm.office_pic,
          });
          this.groups.push(created);
          this.activeSession = created.session;
          this.groupForm.name = '';
          this.groupForm.office_address = '';
          this.groupForm.office_pic = '';
          this.notify('Instansi "' + created.name + '" ditambahkan.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal menambah instansi.', 'error');
        }
      },

      startRenameGroup(grp) {
        this.editingGroupId = grp.id;
        this.editingGroupName = grp.name;
        this.editingGroupOfficeAddress = grp.office_address || '';
        this.editingGroupOfficePic = grp.office_pic || '';
      },

      async saveRenameGroup(grp) {
        if (!this.editingGroupName.trim()) {
          this.notify('Nama instansi tidak boleh kosong.', 'error');
          return;
        }
        try {
          var updated = await api.updateGroup(grp.id, {
            name: this.editingGroupName,
            session: grp.session,
            office_address: this.editingGroupOfficeAddress,
            office_pic: this.editingGroupOfficePic,
          });
          this.groups = this.groups.map(function (g) {
            return g.id === updated.id ? updated : g;
          });
          this.editingGroupId = null;
          this.notify('Data instansi & alamat kantor diperbarui.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui instansi.', 'error');
        }
      },

      async deleteGroupItem(grp) {
        var count = this.guests.filter(function (g) {
          return g.group_id === grp.id;
        }).length;
        var msg =
          count > 0
            ? 'Hapus instansi "' + grp.name + '" beserta ' + count + ' tamu di dalamnya?'
            : 'Hapus instansi "' + grp.name + '"?';
        var ok = await this.askConfirm({
          title: 'Hapus Instansi',
          message: msg,
          confirmLabel: 'Ya, Hapus',
          tone: 'red',
        });
        if (!ok) return;

        try {
          await api.deleteGroup(grp.id);
          this.groups = this.groups.filter(function (g) {
            return g.id !== grp.id;
          });
          this.guests = this.guests.filter(function (g) {
            return g.group_id !== grp.id;
          });
          this.notify('Instansi "' + grp.name + '" dihapus.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal menghapus instansi.', 'error');
        }
      },

      // Admin User Management Page (Full View)
      async openUserModal() {
        if (!this.isAdmin) return;
        this.resetUserForm();
        this.generatedLinkBox = null;
        this.activeView = 'users';
        this.sidebarOpen = false;
        await this.loadUsers();
      },

      resetUserForm() {
        this.editingUserId = null;
        this.userForm = {
          username: '',
          nama: '',
          password: '',
          role: 'PANITIA',
          is_aktif: true,
        };
      },

      async loadUsers() {
        this.usersLoading = true;
        try {
          this.usersList = await api.getUsers();
        } catch (err) {
          this.notify(err.message || 'Gagal memuat daftar user.', 'error');
        } finally {
          this.usersLoading = false;
        }
      },

      editUser(u) {
        this.editingUserId = u.id;
        this.userForm = {
          username: u.username,
          nama: u.nama,
          password: '',
          role: u.role,
          is_aktif: u.is_aktif !== false,
        };
      },

      async submitUserForm() {
        try {
          if (this.editingUserId) {
            var payload = {
              nama: this.userForm.nama,
              role: this.userForm.role,
              is_aktif: this.userForm.is_aktif,
            };
            if (this.userForm.password) {
              payload.password = this.userForm.password;
            }
            var updated = await api.updateUser(this.editingUserId, payload);
            this.usersList = this.usersList.map(function (u) {
              return u.id === updated.id ? updated : u;
            });
            if (this.currentUser && this.currentUser.id === updated.id) {
              this.currentUser = updated;
            }
            this.resetUserForm();
            this.notify('Data user "' + updated.username + '" diperbarui.', 'success');
          } else {
            var created = await api.createUser(this.userForm);
            this.usersList.push(created);
            this.resetUserForm();
            this.notify('User baru "' + created.username + '" dibuat.', 'success');
          }
        } catch (err) {
          this.notify(err.message || 'Gagal menyimpan user.', 'error');
        }
      },

      async removeUser(u) {
        var ok = await this.askConfirm({
          title: 'Hapus Akun User',
          message: 'Hapus akun "' + u.username + '" (' + u.nama + ')?',
          confirmLabel: 'Ya, Hapus Akun',
          tone: 'red',
        });
        if (!ok) return;
        try {
          await api.deleteUser(u.id);
          this.usersList = this.usersList.filter(function (x) {
            return x.id !== u.id;
          });
          if (this.editingUserId === u.id) {
            this.resetUserForm();
          }
          if (this.generatedLinkBox && this.generatedLinkBox.userId === u.id) {
            this.generatedLinkBox = null;
          }
          this.notify('Akun "' + u.username + '" dihapus.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal menghapus user.', 'error');
        }
      },

      async generateAccessLink(u, rotate) {
        if (rotate) {
          var ok = await this.askConfirm({
            title: 'Reset Link Akses',
            message:
              'Reset link lama untuk "' +
              u.nama +
              '"? Link lama tidak akan bisa dipakai lagi.',
            confirmLabel: 'Ya, Reset Link',
            tone: 'amber',
          });
          if (!ok) return;
        }
        try {
          var res = await api.createAccessLink(u.id, rotate);
          var targetUser = (res && res.user) || u;
          var origin = global.location ? global.location.origin : '';
          var fullUrl =
            (res && res.url) ||
            (origin + ((res && res.query_path) || '/?akses=' + encodeURIComponent((res && res.token) || '')));
          this.generatedLinkBox = {
            userId: targetUser.id,
            username: targetUser.username,
            nama: targetUser.nama,
            role: targetUser.role,
            url: fullUrl,
          };
          await this.copyGeneratedLink(true);
          this.notify(
            rotate
              ? 'Link baru dibuat & link lama dicabut untuk ' + targetUser.nama + '.'
              : 'Link akses untuk ' + targetUser.nama + ' siap & disalin.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal membuat link akses.', 'error');
        }
      },

      async copyGeneratedLink(silent) {
        if (!this.generatedLinkBox || !this.generatedLinkBox.url) return;
        var url = this.generatedLinkBox.url;
        try {
          if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
            await global.navigator.clipboard.writeText(url);
          } else {
            var el = document.createElement('textarea');
            el.value = url;
            el.setAttribute('readonly', '');
            el.style.position = 'absolute';
            el.style.left = '-9999px';
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            el.remove();
          }
          if (!silent) {
            this.notify('Link akses berhasil disalin ke clipboard.', 'success');
          }
        } catch (e) {
          if (!silent) {
            this.notify('Silakan salin URL secara manual dari kotak link.', 'success');
          }
        }
      },

      // Admin Trash (Sampah / Data Terhapus) Page (Full View)
      async openTrashModal() {
        if (!this.isAdmin) return;
        this.activeView = 'trash';
        this.sidebarOpen = false;
        await this.loadTrash();
      },

      async loadTrash() {
        this.trashLoading = true;
        try {
          this.trashList = await api.getTrashGuests();
          this.trashCount = this.trashList.length;
        } catch (err) {
          this.notify(err.message || 'Gagal memuat data Sampah.', 'error');
        } finally {
          this.trashLoading = false;
        }
      },

      async restoreTrashedGuest(item) {
        try {
          var res = await api.restoreGuest(item.id);
          var restored = res.guest;
          this.guests.push(restored);
          this.trashList = this.trashList.filter(function (t) {
            return t.id !== item.id;
          });
          this.trashCount = this.trashList.length;
          this.notify('Tamu "' + restored.name + '" berhasil direstore.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal merestore tamu.', 'error');
        }
      },

      async permanentDeleteTrashedGuest(item) {
        var ok = await this.askConfirm({
          title: 'Hapus Permanen',
          message:
            'Hapus PERMANEN "' +
            item.name +
            '" dari Sampah? Data tidak dapat dikembalikan.',
          confirmLabel: 'Hapus Permanen',
          tone: 'red',
        });
        if (!ok) return;
        try {
          await api.permanentDeleteGuest(item.id);
          this.trashList = this.trashList.filter(function (t) {
            return t.id !== item.id;
          });
          this.trashCount = this.trashList.length;
          this.notify('Tamu "' + item.name + '" dihapus permanen.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal menghapus permanen.', 'error');
        }
      },

      formatTimestamp(isoStr) {
        if (!isoStr) return '-';
        try {
          return new Date(isoStr).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
          });
        } catch (e) {
          return isoStr;
        }
      },

      // Distribusi Undangan View Helpers
      resolveRouteView() {
        var allowed = [
          'board',
          'distribution',
          'groups',
          'users',
          'trash',
          'wa_template',
          'import',
          'overlaps',
          'printed',
          'absensi',
          'label103',
        ];
        var hash = String((global.location && global.location.hash) || '')
          .replace(/^#\/?/, '')
          .trim()
          .toLowerCase();
        if (hash && allowed.indexOf(hash) !== -1) return hash;
        var path = String((global.location && global.location.pathname) || '/')
          .replace(/^\/+|\/+$/g, '')
          .toLowerCase();
        if (path && allowed.indexOf(path) !== -1) return path;
        return 'board';
      },

      syncRouteForView(view, replace) {
        if (!global.history || !global.location) return;
        var targetPath = view && view !== 'board' ? '/' + view : '/';
        var search = global.location.search || '';
        var nextUrl = targetPath + search;
        var currentUrl = (global.location.pathname || '/') + search;
        if (currentUrl === nextUrl && !global.location.hash) return;
        try {
          if (replace) {
            global.history.replaceState({ view: view || 'board' }, '', nextUrl);
          } else {
            global.history.pushState({ view: view || 'board' }, '', nextUrl);
          }
        } catch (e) { }
      },

      navigateToView(view, skipPush) {
        var v = view || 'board';
        this._skipRoutePush = Boolean(skipPush);
        try {
          if (v === 'label103' && this.openLabel103Modal) {
            this.openLabel103Modal();
          } else if (v === 'absensi' && this.openAbsensiView) {
            this.openAbsensiView();
          } else if (v === 'printed' && this.openPrintedView) {
            this.openPrintedView();
          } else if (v === 'overlaps' && this.openOverlapsView) {
            this.openOverlapsView();
          } else if (v === 'import' && this.openImportView) {
            this.openImportView();
          } else if (v === 'wa_template' && this.openWaTemplateView) {
            this.openWaTemplateView();
          } else if (v === 'distribution' && this.openDistributionView) {
            this.openDistributionView();
          } else if (v === 'groups' && this.openGroupsView) {
            this.openGroupsView();
          } else if (v === 'users' && this.openUsersView) {
            this.openUsersView();
          } else if (v === 'trash' && this.openTrashView) {
            this.openTrashView();
          } else {
            this.setActiveView('board');
          }
        } finally {
          this._skipRoutePush = false;
        }
      },

      setActiveView(view) {
        this.activeView = view;
        this.sidebarOpen = false;
      },

      deliveryMethodOf(guest) {
        return (guest && guest.delivery_method) || 'BELUM_DIATUR';
      },

      deliveryStats() {
        var counts = {
          TITIP_KANTOR: 0,
          KIRIM_RUMAH: 0,
          KIRIM_POS: 0,
          TERKIRIM: 0,
        };
        this.guests.forEach(function (g) {
          var m = g.delivery_method || 'BELUM_DIATUR';
          if (m === 'KIRIM_RUMAH') counts.KIRIM_RUMAH += 1;
          else if (m === 'KIRIM_POS') counts.KIRIM_POS += 1;
          else counts.TITIP_KANTOR += 1; // BELUM_DIATUR otomatis ikut alamat kantor
          if (g.delivery_status === 'TERKIRIM') counts.TERKIRIM += 1;
        });
        return counts;
      },

      matchesDistributionSearch(guest) {
        if (!this.matchesKotaFilter(guest)) return false;
        var q = this.normalize(this.distributionSearch);
        if (!q) return true;
        var grp = this.officeGroupById(guest.group_id);
        var office = this.officeGroupById(guest.delivery_office_group_id || guest.group_id);
        return (
          this.normalize(guest.name).indexOf(q) !== -1 ||
          this.normalize(guest.subgroup || '').indexOf(q) !== -1 ||
          this.normalize(guest.kota || '').indexOf(q) !== -1 ||
          this.normalize(guest.delivery_address || '').indexOf(q) !== -1 ||
          this.normalize(guest.delivery_note || '').indexOf(q) !== -1 ||
          this.normalize(guest.courier_name || '').indexOf(q) !== -1 ||
          this.normalize(guest.courier_phone || '').indexOf(q) !== -1 ||
          this.normalize(guest.tracking_number || '').indexOf(q) !== -1 ||
          this.normalize(grp ? grp.name : '').indexOf(q) !== -1 ||
          this.normalize(office ? office.name : '').indexOf(q) !== -1
        );
      },

      officeBundles() {
        var self = this;
        var bundleMap = {};
        var order = [];
        this.guests.forEach(function (gst) {
          var m = self.deliveryMethodOf(gst);
          if (m !== 'TITIP_KANTOR' && m !== 'BELUM_DIATUR') return;
          if (!self.matchesDistributionSearch(gst)) return;
          var officeId = gst.delivery_office_group_id || gst.group_id;
          if (!bundleMap[officeId]) {
            bundleMap[officeId] = [];
            order.push(officeId);
          }
          bundleMap[officeId].push(gst);
        });

        return order.map(function (officeId) {
          var officeGrp = self.officeGroupById(officeId);
          var items = bundleMap[officeId];
          var sentCount = items.filter(function (g) {
            return g.delivery_status === 'TERKIRIM';
          }).length;
          return {
            officeId: officeId,
            officeName: officeGrp ? officeGrp.name : 'Kantor Instansi',
            officeAddress: officeGrp ? officeGrp.office_address || '' : '',
            officePic: officeGrp ? officeGrp.office_pic || '' : '',
            items: items,
            sentCount: sentCount,
          };
        });
      },

      isOfficeExpanded(officeId) {
        if (this.printingDistribution || this.normalize(this.distributionSearch)) return true;
        return Boolean(this.expandedOffices[officeId]);
      },

      toggleOfficeExpand(officeId) {
        this.expandedOffices[officeId] = !this.expandedOffices[officeId];
      },

      posMissingAddressCount() {
        return this.guests.filter(function (g) {
          return (
            (g.delivery_method || 'BELUM_DIATUR') === 'KIRIM_POS' &&
            !(g.delivery_address || '').trim()
          );
        }).length;
      },

      openPendingPosAddresses() {
        this.activeView = 'distribution';
        this.distributionTab = 'KIRIM_POS';
        this.posFilter = 'NO_ADDRESS';
        this.sidebarOpen = false;
      },

      distributionGuestsFor(method) {
        var self = this;
        return this.guests.filter(function (gst) {
          if (self.deliveryMethodOf(gst) !== method) return false;
          if (!self.matchesDistributionSearch(gst)) return false;
          if (method === 'KIRIM_RUMAH') {
            var note = (gst.delivery_note || '').trim();
            if (self.driverFilter === 'NO_DRIVER') return !note;
            if (self.driverFilter !== 'ALL') return note === self.driverFilter;
          }
          if (method === 'KIRIM_POS') {
            if (self.posFilter === 'NO_ADDRESS') {
              return !(gst.delivery_address || '').trim();
            }
            if (self.posFilter === 'NO_RESI') {
              return !(gst.tracking_number || '').trim();
            }
            if (self.posFilter === 'WITH_RESI') {
              return Boolean((gst.tracking_number || '').trim());
            }
            if (self.posFilter === 'TERKIRIM') {
              return gst.delivery_status === 'TERKIRIM';
            }
          }
          return true;
        });
      },

      rumahDrivers() {
        var seen = {};
        var list = [];
        var addName = function (val) {
          var note = String(val || '').trim();
          if (!note || seen[note]) return;
          seen[note] = true;
          list.push(note);
        };
        (this.savedDrivers || []).forEach(addName);
        this.guests.forEach(function (g) {
          if ((g.delivery_method || 'BELUM_DIATUR') !== 'KIRIM_RUMAH') return;
          addName(g.delivery_note);
        });
        list.sort(function (a, b) {
          return a.localeCompare(b);
        });
        return list;
      },

      saveDriversToStorage() {
        try {
          localStorage.setItem('undanganku_saved_drivers', JSON.stringify(this.savedDrivers || []));
        } catch (e) {}
      },

      addSavedDriver() {
        var name = String(this.newDriverName || '').trim();
        if (!name) return;
        if (this.rumahDrivers().indexOf(name) === -1) {
          this.savedDrivers = (this.savedDrivers || []).concat([name]);
          this.saveDriversToStorage();
        }
        this.driverFilter = name;
        this.newDriverName = '';
        this.notify('Pengantar "' + name + '" ditambahkan ke daftar.', 'success');
      },

      async renameDriver(oldName) {
        var oldClean = String(oldName || '').trim();
        if (!oldClean) return;
        var nextName = global.prompt('Ubah nama pengantar "' + oldClean + '" menjadi:', oldClean);
        if (nextName === null) return;
        var newClean = String(nextName).trim();
        if (!newClean || newClean === oldClean) return;

        // Update savedDrivers list
        var updatedSaved = (this.savedDrivers || []).map(function (d) {
          return String(d).trim() === oldClean ? newClean : d;
        });
        if (updatedSaved.indexOf(newClean) === -1) updatedSaved.push(newClean);
        this.savedDrivers = updatedSaved;
        this.saveDriversToStorage();

        // Update all assigned KIRIM_RUMAH guests in DB
        var matchingIds = (this.guests || [])
          .filter(function (g) {
            return g.delivery_method === 'KIRIM_RUMAH' && String(g.delivery_note || '').trim() === oldClean;
          })
          .map(function (g) { return g.id; });

        if (matchingIds.length > 0) {
          try {
            var res = await api.bulkUpdateDelivery({
              guest_ids: matchingIds,
              delivery_method: 'KIRIM_RUMAH',
              delivery_note: newClean,
            });
            var updatedById = {};
            (res.guests || []).forEach(function (u) {
              updatedById[u.id] = u;
            });
            this.guests = this.guests.map(function (g) {
              return updatedById[g.id] || g;
            });
          } catch (err) {
            this.notify(err.message || 'Gagal memperbarui nama pengantar di database.', 'error');
            return;
          }
        }
        if (this.driverFilter === oldClean) this.driverFilter = newClean;
        this.notify('Nama pengantar diubah menjadi "' + newClean + '" (' + matchingIds.length + ' tamu diperbarui).', 'success');
      },

      printDriverAttendance(driverName) {
        this.driverFilter = driverName || 'ALL';
        this.printDistribution('courier_list');
      },

      rumahGroupedByDriver() {
        var self = this;
        var items = this.distributionGuestsFor('KIRIM_RUMAH');
        var buckets = {};
        var order = [];
        items.forEach(function (g) {
          var key = (g.delivery_note || '').trim() || 'Belum Ditentukan Pengantar';
          if (!buckets[key]) {
            buckets[key] = [];
            order.push(key);
          }
          buckets[key].push(g);
        });
        return order.map(function (driver) {
          return {
            driverName: driver,
            items: buckets[driver].map(function (gst) {
              return {
                guest: gst,
                groupName: self.groupNameForGuest(gst),
              };
            }),
          };
        });
      },

      receiptBundles() {
        var all = this.officeBundles();
        if (!this.receiptOfficeId) return all;
        var self = this;
        return all.filter(function (b) {
          return b.officeId === self.receiptOfficeId;
        });
      },

      openResiModal(guest) {
        this.resiGuest = guest;
        this.resiForm = {
          delivery_phone: guest.delivery_phone || '',
          delivery_address: guest.delivery_address || '',
          courier_name: guest.courier_name || '',
          tracking_number: guest.tracking_number || '',
          delivery_status: guest.delivery_status || 'BELUM_DIKIRIM',
          delivery_note: guest.delivery_note || '',
        };
        this.resiModalOpen = true;
      },

      async saveResiForm() {
        if (!this.resiGuest) return;
        try {
          var updated = await api.updateGuestDelivery(this.resiGuest.id, {
            delivery_method: 'KIRIM_POS',
            delivery_phone: this.resiForm.delivery_phone,
            delivery_address: this.resiForm.delivery_address,
            courier_name: this.resiForm.courier_name,
            tracking_number: this.resiForm.tracking_number,
            delivery_status: this.resiForm.delivery_status,
            delivery_note: this.resiForm.delivery_note,
          });
          this.guests = this.guests.map(function (g) {
            return g.id === updated.id ? updated : g;
          });
          this.resiModalOpen = false;
          this.resiGuest = null;
          this.notify(
            'Data Pos & resi untuk "' + updated.name + '" berhasil disimpan.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal menyimpan info kurir & resi.', 'error');
        }
      },

      async copyResi(resiText) {
        if (!resiText) return;
        try {
          if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
            await global.navigator.clipboard.writeText(resiText);
          } else {
            var el = document.createElement('textarea');
            el.value = resiText;
            el.setAttribute('readonly', '');
            el.style.position = 'absolute';
            el.style.left = '-9999px';
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            el.remove();
          }
          this.notify('No. Resi "' + resiText + '" disalin.', 'success');
        } catch (e) {
          this.notify('Silakan salin No. Resi secara manual.', 'success');
        }
      },

      async toggleDeliverySent(guest) {
        if (!guest || guest._togglingDelivery) return;
        var prevStatus = guest.delivery_status || 'BELUM_DIKIRIM';
        var nextStatus = prevStatus === 'TERKIRIM' ? 'BELUM_DIKIRIM' : 'TERKIRIM';
        guest._togglingDelivery = true;
        guest.delivery_status = nextStatus;
        try {
          var updated = await api.updateGuestDelivery(guest.id, {
            delivery_method: guest.delivery_method || 'BELUM_DIATUR',
            delivery_office_group_id: guest.delivery_office_group_id || guest.group_id,
            delivery_address: guest.delivery_address || '',
            delivery_phone: guest.delivery_phone || '',
            delivery_note: guest.delivery_note || '',
            delivery_status: nextStatus,
          });
          guest.delivery_status = updated.delivery_status;
          guest.updated_at = updated.updated_at;
          guest.updated_by = updated.updated_by;
        } catch (err) {
          guest.delivery_status = prevStatus;
          this.notify(err.message || 'Gagal memperbarui status kirim.', 'error');
        } finally {
          guest._togglingDelivery = false;
        }
      },

      async toggleGuestInvited(guest) {
        if (!guest || guest._inviting) return;
        var prevInvited = Boolean(guest.is_invited);
        var nextInvited = !prevInvited;
        guest._inviting = true;
        guest.is_invited = nextInvited;
        try {
          var updated = await api.updateGuestInvite(guest.id, nextInvited);
          guest.is_invited = Boolean(updated.is_invited);
        } catch (err) {
          guest.is_invited = prevInvited;
          this.notify(err.message || 'Gagal memperbarui status undangan.', 'error');
        } finally {
          guest._inviting = false;
        }
      },

      async toggleGuestPrinted(guest) {
        var nextPrinted = !guest.is_printed;
        try {
          var updated = await api.updateGuestPrinted(guest.id, nextPrinted);
          this.guests = this.guests.map(function (g) {
            return g.id === updated.id ? updated : g;
          });
          this.notify(
            updated.is_printed
              ? '"' + updated.name + '" ditandai Tercetak.'
              : 'Status Tercetak "' + updated.name + '" dibatalkan.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui status cetak.', 'error');
        }
      },

      async markOfficeBundleStatus(bundle, nextStatus) {
        if (!bundle || !bundle.items || bundle.items.length === 0) return;
        var ids = bundle.items.map(function (g) {
          return g.id;
        });
        var isSending = nextStatus === 'TERKIRIM';
        var ok = await this.askConfirm({
          title: isSending ? 'Tandai Bundel Terkirim' : 'Reset Status Kirim Bundel',
          message: isSending
            ? 'Tandai seluruh ' +
            ids.length +
            ' undangan di Kantor ' +
            bundle.officeName +
            ' sebagai Sudah Terkirim?'
            : 'Kembalikan status ' +
            ids.length +
            ' undangan di Kantor ' +
            bundle.officeName +
            ' menjadi Belum Dikirim?',
          confirmLabel: isSending ? 'Ya, Tandai Terkirim' : 'Ya, Reset Status',
          tone: isSending ? 'emerald' : 'amber',
        });
        if (!ok) return;

        try {
          var res = await api.bulkUpdateDeliveryStatus(ids, nextStatus);
          var updatedById = {};
          res.guests.forEach(function (u) {
            updatedById[u.id] = u;
          });
          this.guests = this.guests.map(function (g) {
            return updatedById[g.id] || g;
          });
          this.notify(
            res.updated_count +
            ' undangan di Kantor ' +
            bundle.officeName +
            (isSending ? ' ditandai Terkirim.' : ' direset ke Belum Dikirim.'),
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui status bundel kantor.', 'error');
        }
      },

      rumahDriverStats(drvName) {
        var target = String(drvName || '').trim();
        var items = (this.guests || []).filter(function (g) {
          if (g.delivery_method !== 'KIRIM_RUMAH') return false;
          return String(g.delivery_note || '').trim() === target;
        });
        var pendingIds = [];
        var sent = 0;
        items.forEach(function (g) {
          if (g.delivery_status === 'TERKIRIM') sent += 1;
          else pendingIds.push(g.id);
        });
        return { total: items.length, sent: sent, pending: pendingIds.length, pendingIds: pendingIds };
      },

      async markDriverAllSent(drvName) {
        var stats = this.rumahDriverStats(drvName);
        if (!stats.pendingIds.length) {
          this.notify('Semua undangan milik ' + drvName + ' sudah berstatus Terkirim.', 'info');
          return;
        }
        var ok = await this.askConfirm({
          title: 'Tandai Semua Terkirim',
          message: 'Tandai ' + stats.pendingIds.length + ' undangan yang ditugaskan ke "' + drvName + '" sebagai Sudah Terkirim?',
          confirmLabel: 'Ya, Tandai Terkirim',
          tone: 'emerald',
        });
        if (!ok) return;
        try {
          var res = await api.bulkUpdateDeliveryStatus(stats.pendingIds, 'TERKIRIM');
          var updatedById = {};
          res.guests.forEach(function (u) {
            updatedById[u.id] = u;
          });
          this.guests = this.guests.map(function (g) {
            return updatedById[g.id] || g;
          });
          this.notify(res.updated_count + ' undangan tugas "' + drvName + '" ditandai Terkirim.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui status pengantaran.', 'error');
        }
      },

      whatsappResiUrl(guest) {
        if (!guest || !guest.delivery_phone) return '';
        var digits = String(guest.delivery_phone).replace(/\D+/g, '');
        if (!digits || digits.length < 9) return '';
        if (digits.indexOf('0') === 0) {
          digits = '62' + digits.slice(1);
        } else if (digits.indexOf('8') === 0) {
          digits = '62' + digits;
        }
        var lines = [
          "Assalamu'alaikum Wr. Wb.",
          'Yth. ' + guest.name,
          '',
          'Berikut informasi pengiriman undangan:',
          'Jalur: ' + (guest.courier_name ? 'Pos / ' + guest.courier_name : 'Kirim Pos'),
        ];
        if (guest.tracking_number) {
          lines.push('No. Resi: ' + guest.tracking_number);
        }
        if (guest.delivery_address) {
          lines.push('Alamat: ' + guest.delivery_address);
        }
        lines.push('');
        lines.push('Terima kasih.');
        lines.push('Panitia UndanganKu');
        return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(lines.join('\n'));
      },

      printDistribution(mode, officeId) {
        var self = this;
        this.receiptOfficeId = mode === 'receipt' && officeId ? officeId : '';
        this.distributionPrintMode = mode || 'list';
        this.printingDistribution = true;
        this.$nextTick(function () {
          setTimeout(function () {
            global.print();
            setTimeout(function () {
              self.distributionPrintMode = 'list';
              self.receiptOfficeId = '';
              self.printingDistribution = false;
            }, 300);
          }, 120);
        });
      },

      // Multi-Select Mode (Centang Banyak -> Atur Kirim / Hapus Massal)
      toggleMultiSelectMode() {
        this.multiSelectMode = !this.multiSelectMode;
        if (!this.multiSelectMode) {
          this.selectedGuestIds = [];
        }
      },

      isGuestDeliveryLocked(gst) {
        if (!gst) return false;
        var method = gst.delivery_method || 'BELUM_DIATUR';
        return gst.delivery_status === 'TERKIRIM' || method !== 'BELUM_DIATUR';
      },

      selectableItemsCount(items) {
        if (!Array.isArray(items) || items.length === 0) return 0;
        var self = this;
        return items.filter(function (gst) {
          return !self.isGuestDeliveryLocked(gst);
        }).length;
      },

      isGuestSelected(id) {
        if (!this.multiSelectMode) return false;
        return this.selectedGuestIds.indexOf(id) !== -1;
      },

      toggleGuestSelection(id) {
        var idx = this.selectedGuestIds.indexOf(id);
        if (idx !== -1) {
          this.selectedGuestIds.splice(idx, 1);
          return;
        }
        var gst = (this.guests || []).find(function (g) { return g.id === id; });
        if (this.isGuestDeliveryLocked(gst)) {
          this.notify('Sudah Proses/Terkirim. Untuk pindah pengirim, gunakan edit personal (⋮).', 'info');
          return;
        }
        this.selectedGuestIds.push(id);
      },

      areAllItemsSelected(items) {
        if (!Array.isArray(items) || items.length === 0) return false;
        var self = this;
        var selectable = items.filter(function (gst) {
          return !self.isGuestDeliveryLocked(gst);
        });
        if (selectable.length === 0) return false;
        return selectable.every(function (gst) {
          return self.selectedGuestIds.indexOf(gst.id) !== -1;
        });
      },

      toggleSelectItems(items) {
        if (!Array.isArray(items) || items.length === 0) return;
        var self = this;
        var selectable = items.filter(function (g) {
          return !self.isGuestDeliveryLocked(g);
        });
        if (selectable.length === 0) {
          this.notify('Semua tamu di bagian ini sudah Proses/Terkirim.', 'info');
          return;
        }
        var allSelected = this.areAllItemsSelected(items);
        if (allSelected) {
          var removeMap = {};
          selectable.forEach(function (g) {
            removeMap[g.id] = true;
          });
          this.selectedGuestIds = this.selectedGuestIds.filter(function (id) {
            return !removeMap[id];
          });
        } else {
          selectable.forEach(function (g) {
            if (self.selectedGuestIds.indexOf(g.id) === -1) {
              self.selectedGuestIds.push(g.id);
            }
          });
        }
      },

      openSelectedBulkDeliveryModal(presetMethod) {
        if (this.selectedGuestIds.length === 0) {
          this.notify('Centang minimal 1 tamu terlebih dahulu.', 'error');
          return;
        }
        this.selectedBulkForm = {
          delivery_method: presetMethod || 'KIRIM_POS',
          delivery_office_group_id: '',
          delivery_address: '',
          delivery_note: '',
        };
        this.selectedBulkDeliveryModalOpen = true;
      },

      async submitSelectedBulkDelivery() {
        if (this.selectedGuestIds.length === 0) return;
        try {
          var res = await api.bulkUpdateDelivery({
            guest_ids: this.selectedGuestIds.slice(),
            delivery_method: this.selectedBulkForm.delivery_method,
            delivery_office_group_id:
              this.selectedBulkForm.delivery_method === 'TITIP_KANTOR'
                ? this.selectedBulkForm.delivery_office_group_id || ''
                : '',
            delivery_address: this.selectedBulkForm.delivery_address,
            delivery_note: this.selectedBulkForm.delivery_note,
          });
          var updatedById = {};
          res.guests.forEach(function (u) {
            updatedById[u.id] = u;
          });
          this.guests = this.guests.map(function (g) {
            return updatedById[g.id] || g;
          });
          this.selectedBulkDeliveryModalOpen = false;
          this.multiSelectMode = false;
          this.selectedGuestIds = [];
          this.notify(
            res.updated_count +
            ' tamu terpilih berhasil diatur ke ' +
            this.deliveryLabel(this.selectedBulkForm.delivery_method) +
            '.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui jalur kirim tamu terpilih.', 'error');
        }
      },

      async bulkDeleteSelectedGuests() {
        var count = this.selectedGuestIds.length;
        if (count === 0) return;
        var ok = await this.askConfirm({
          title: 'Hapus Tamu Terpilih',
          message:
            'Pindahkan ' +
            count +
            ' tamu terpilih ke Sampah? Catatan akun penghapus tetap disimpan dan dapat direstore Admin.',
          confirmLabel: 'Ya, Pindahkan ke Sampah',
          tone: 'red',
        });
        if (!ok) return;
        try {
          var idsToDelete = this.selectedGuestIds.slice();
          var res = await api.bulkDeleteGuests(idsToDelete);
          var delMap = {};
          idsToDelete.forEach(function (id) {
            delMap[id] = true;
          });
          this.guests = this.guests.filter(function (g) {
            return !delMap[g.id];
          });
          if (this.isAdmin) {
            this.trashCount = this.trashCount + (res.deleted_count || count);
          }
          this.multiSelectMode = false;
          this.selectedGuestIds = [];
          this.notify((res.deleted_count || count) + ' tamu dipindahkan ke Sampah.', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal menghapus tamu terpilih.', 'error');
        }
      },

      // Template & Pengiriman Pesan WhatsApp
      openWaTemplateModal() {
        this.activeView = 'wa_template';
        this.sidebarOpen = false;
      },

      saveWaTemplate() {
        if (global.localStorage) {
          global.localStorage.setItem('undanganku_wa_template', this.waTemplate || '');
        }
        this.notify('Template pesan WhatsApp disimpan.', 'success');
      },

      resetWaTemplate() {
        var defaultTpl =
          "Assalamu'alaikum Wr. Wb.\nYth. {nama}\n{jabatan_baris}Dengan hormat, kami bermaksud menyampaikan undangan pada sesi *{sesi}* ({instansi}).\n\n{detail_kirim}\nAtas perhatian dan kehadirannya kami ucapkan terima kasih.\nPanitia UndanganKu";
        this.waTemplate = defaultTpl;
        if (global.localStorage) {
          global.localStorage.setItem('undanganku_wa_template', defaultTpl);
        }
        this.notify('Template WhatsApp dikembalikan ke bawaan.', 'success');
      },

      formatWaDigits(phone) {
        if (!phone) return '';
        var digits = String(phone).replace(/\D+/g, '');
        if (!digits || digits.length < 9) return '';
        if (digits.indexOf('0') === 0) return '62' + digits.slice(1);
        if (digits.indexOf('8') === 0) return '62' + digits;
        return digits;
      },

      buildWaMessage(guest) {
        if (!guest) return '';
        var grp = this.officeGroupById(guest.group_id);
        var sesLabel = grp ? this.sessionLabel(grp.session) : '-';
        var grpName = grp ? grp.name : '-';
        var method = this.deliveryMethodOf(guest);
        var detailLines = [];
        if (method === 'KIRIM_POS') {
          detailLines.push('Jalur: ' + (guest.courier_name ? 'Pos / ' + guest.courier_name : 'Kirim Pos'));
          if (guest.tracking_number) detailLines.push('No. Resi: ' + guest.tracking_number);
          if (guest.delivery_address) detailLines.push('Alamat: ' + guest.delivery_address);
        } else if (method === 'KIRIM_RUMAH') {
          detailLines.push('Pengiriman: Diantar ke rumah');
          if (guest.delivery_address) detailLines.push('Alamat: ' + guest.delivery_address);
        } else {
          var officeGrp = this.officeGroupById(guest.delivery_office_group_id || guest.group_id);
          detailLines.push('Undangan dititipkan melalui Kantor ' + (officeGrp ? officeGrp.name : grpName));
        }
        var jabatanBaris = guest.jabatan ? 'Jabatan: ' + guest.jabatan + '\n' : '';
        return String(this.waTemplate || '')
          .replace(/\{nama\}/g, guest.name || '')
          .replace(/\{jabatan\}/g, guest.jabatan || '-')
          .replace(/\{jabatan_baris\}/g, jabatanBaris)
          .replace(/\{sesi\}/g, sesLabel)
          .replace(/\{instansi\}/g, grpName)
          .replace(/\{jalur\}/g, this.deliveryLabel(method))
          .replace(/\{resi\}/g, guest.tracking_number || '-')
          .replace(/\{alamat\}/g, guest.delivery_address || '-')
          .replace(/\{detail_kirim\}/g, detailLines.join('\n'));
      },

      openWaSendModal(guest) {
        if (!guest) return;
        this.waPreviewGuest = guest;
        this.waPreviewPhone = guest.delivery_phone || '';
        this.waPreviewText = this.buildWaMessage(guest);
        this.waSendModalOpen = true;
      },

      waPreviewUrl() {
        var digits = this.formatWaDigits(this.waPreviewPhone);
        if (!digits) return '';
        return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(this.waPreviewText || '');
      },

      async copyTextToClipboard(text, successMsg) {
        try {
          if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
            await global.navigator.clipboard.writeText(text);
          } else {
            var el = document.createElement('textarea');
            el.value = text;
            el.setAttribute('readonly', '');
            el.style.position = 'absolute';
            el.style.left = '-9999px';
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            el.remove();
          }
          this.notify(successMsg || 'Teks berhasil disalin.', 'success');
        } catch (e) {
          this.notify('Gagal menyalin otomatis, silakan salin manual.', 'error');
        }
      },

      // Import Excel (.xlsx / .csv) Page (Full View)
      openImportModal() {
        var firstGrp = this.groupsInSession(this.activeSession)[0] || this.groups[0];
        this.importDefaultSession = this.activeSession || 'sabtu_pagi';
        this.importDefaultGroupId = firstGrp ? firstGrp.id : '';
        this.importFileName = '';
        this.importRows = [];
        this.importLoading = false;
        this.importSubmitting = false;
        this.activeView = 'import';
        this.sidebarOpen = false;
      },

      downloadImportSample() {
        var filename = exporter.downloadImportTemplate();
        if (filename) {
          this.notify('Contoh template "' + filename + '" diunduh.', 'success');
        }
      },

      async handleImportFileChange(event) {
        var file = event.target.files && event.target.files[0];
        if (!file) return;
        this.importLoading = true;
        this.importFileName = file.name;
        try {
          var parsed = await exporter.parseGuestSpreadsheet(file);
          var existingNames = {};
          var self = this;
          this.guests.forEach(function (g) {
            existingNames[self.normalize(g.name)] = true;
          });
          var seenInFile = {};
          this.importRows = parsed.map(function (r) {
            var key = self.normalize(r.name);
            var isDup = Boolean(existingNames[key] || seenInFile[key]);
            seenInFile[key] = true;
            return Object.assign({}, r, {
              isDuplicate: isDup,
              include: !isDup,
            });
          });
          this.notify(
            'Terbaca ' + this.importRows.length + ' baris tamu dari "' + file.name + '".',
            'success'
          );
        } catch (err) {
          this.importRows = [];
          this.notify(err.message || 'Gagal membaca file Excel/CSV.', 'error');
        } finally {
          this.importLoading = false;
        }
      },

      importIncludedCount() {
        return this.importRows.filter(function (r) {
          return r.include;
        }).length;
      },

      async submitImportExcel() {
        var chosen = this.importRows.filter(function (r) {
          return r.include && r.name;
        });
        if (chosen.length === 0) {
          this.notify('Tidak ada baris terpilih untuk diimpor.', 'error');
          return;
        }
        this.importSubmitting = true;
        try {
          var res = await api.bulkImportGuests({
            default_group_id: this.importDefaultGroupId,
            default_session: this.importDefaultSession,
            items: chosen.map(function (r) {
              return {
                name: r.name,
                jabatan: r.jabatan,
                group_name: r.group_name,
                subgroup: r.subgroup,
                kota: r.kota || '',
                delivery_phone: r.delivery_phone,
                delivery_address: r.delivery_address,
              };
            }),
          });
          if (Array.isArray(res.groups)) {
            this.groups = res.groups;
          }
          if (Array.isArray(res.created_guests)) {
            this.guests = this.guests.concat(res.created_guests);
          }
          this.importRows = [];
          this.importFileName = '';
          this.activeView = 'board';
          this.notify(
            'Berhasil mengimpor ' +
            res.created_count +
            ' tamu' +
            (res.skipped_count ? ' (' + res.skipped_count + ' duplikat dilewati).' : '.'),
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal mengimpor tamu dari Excel.', 'error');
        } finally {
          this.importSubmitting = false;
        }
      },

      // Dashboard Ringkas Statistik & Progress
      summaryStats() {
        var self = this;
        var totalGuests = this.guests.length;
        var sentCount = 0;
        var posMissingAddress = 0;
        var posMissingResi = 0;
        var methodStats = {
          TITIP_KANTOR: { total: 0, sent: 0 },
          KIRIM_RUMAH: { total: 0, sent: 0 },
          KIRIM_POS: { total: 0, sent: 0 },
        };

        var groupCounts = {};
        this.guests.forEach(function (g) {
          groupCounts[g.group_id] = (groupCounts[g.group_id] || 0) + 1;
          var m = self.deliveryMethodOf(g);
          var isSent = g.delivery_status === 'TERKIRIM';
          if (isSent) sentCount += 1;
          if (m === 'KIRIM_RUMAH') {
            methodStats.KIRIM_RUMAH.total += 1;
            if (isSent) methodStats.KIRIM_RUMAH.sent += 1;
          } else if (m === 'KIRIM_POS') {
            methodStats.KIRIM_POS.total += 1;
            if (isSent) methodStats.KIRIM_POS.sent += 1;
            if (!(g.delivery_address || '').trim()) posMissingAddress += 1;
            if (!(g.tracking_number || '').trim()) posMissingResi += 1;
          } else {
            methodStats.TITIP_KANTOR.total += 1;
            if (isSent) methodStats.TITIP_KANTOR.sent += 1;
          }
        });

        var unresolvedOverlaps = this.unresolvedOverlapGroups().length;
        var bySession = this.sessions.map(function (ses) {
          var sesGroups = self.groups.filter(function (g) {
            return g.session === ses.id;
          });
          var count = 0;
          var groupBreakdown = sesGroups.map(function (g) {
            var c = groupCounts[g.id] || 0;
            count += c;
            return {
              id: g.id,
              name: g.name,
              count: c,
            };
          });
          return {
            id: ses.id,
            label: ses.label,
            count: count,
            percent: totalGuests ? Math.round((count / totalGuests) * 100) : 0,
            groups: groupBreakdown,
          };
        });

        return {
          totalGuests: totalGuests,
          totalGroups: this.groups.length,
          sentCount: sentCount,
          sentPercent: totalGuests ? Math.round((sentCount / totalGuests) * 100) : 0,
          posMissingAddress: posMissingAddress,
          posMissingResi: posMissingResi,
          unresolvedOverlaps: unresolvedOverlaps,
          actionNeededTotal: posMissingAddress + unresolvedOverlaps,
          bySession: bySession,
          byMethod: methodStats,
        };
      },

      openBulkDeliveryModal() {
        var firstGrp = this.groups[0];
        this.bulkForm = {
          group_id: firstGrp ? firstGrp.id : '',
          subgroup: '',
          delivery_method: 'TITIP_KANTOR',
          delivery_office_group_id: '',
          delivery_address: '',
          delivery_note: '',
        };
        this.bulkDeliveryModalOpen = true;
      },

      async submitBulkDelivery() {
        if (!this.bulkForm.group_id) {
          this.notify('Pilih kelompok / instansi terlebih dahulu.', 'error');
          return;
        }
        try {
          var res = await api.bulkUpdateDelivery({
            group_id: this.bulkForm.group_id,
            subgroup: this.bulkForm.subgroup || undefined,
            delivery_method: this.bulkForm.delivery_method,
            delivery_office_group_id:
              this.bulkForm.delivery_method === 'TITIP_KANTOR'
                ? this.bulkForm.delivery_office_group_id || this.bulkForm.group_id
                : '',
            delivery_address: this.bulkForm.delivery_address,
            delivery_note: this.bulkForm.delivery_note,
          });
          var updatedById = {};
          res.guests.forEach(function (u) {
            updatedById[u.id] = u;
          });
          this.guests = this.guests.map(function (g) {
            return updatedById[g.id] || g;
          });
          this.bulkDeliveryModalOpen = false;
          this.distributionTab = this.bulkForm.delivery_method;
          this.notify(
            res.updated_count +
            ' tamu berhasil diatur menjadi ' +
            this.deliveryLabel(this.bulkForm.delivery_method) +
            '.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal mengatur distribusi massal.', 'error');
        }
      },

      exportDistributionExcel() {
        try {
          var res = exporter.exportDistributionExcel(this.groups, this.guests);
          this.notify(
            'Export Distribusi Excel berhasil: ' + res.filename,
            'success'
          );
        } catch (err) {
          this.notify('Gagal mengekspor Excel distribusi.', 'error');
        }
      },

      // Export, Backup, Restore & Print
      exportExcel() {
        try {
          var res = exporter.exportExcel(this.groups, this.guests, this.activeSession);
          this.sidebarOpen = false;
          this.notify(
            'Export Excel berhasil: ' + res.filename + ' (' + res.count + ' tamu).',
            'success'
          );
        } catch (err) {
          this.notify('Gagal mengekspor Excel.', 'error');
        }
      },

      exportInvitedExcel() {
        var invitedCount = (this.guests || []).filter(function (g) {
          return Boolean(g.is_invited);
        }).length;
        if (invitedCount === 0) {
          this.notify('Belum ada tamu yang ditandai Diundang.', 'error');
          return;
        }
        try {
          var res = exporter.exportInvitedExcel(this.groups, this.guests);
          this.sidebarOpen = false;
          this.notify(
            'Export Yang Diundang berhasil: ' + res.filename + ' (' + res.count + ' tamu).',
            'success'
          );
        } catch (err) {
          this.notify('Gagal mengekspor Excel yang diundang.', 'error');
        }
      },

      exportBackup() {
        var filename = exporter.exportJsonBackup(this.groups, this.guests);
        this.sidebarOpen = false;
        this.notify('Backup JSON tersimpan: ' + filename, 'success');
      },

      triggerRestoreInput() {
        if (this.$refs.restoreFileInput) {
          this.$refs.restoreFileInput.value = '';
          this.$refs.restoreFileInput.click();
        }
      },

      async handleRestoreFile(event) {
        var file = event.target.files && event.target.files[0];
        if (!file) return;
        try {
          var text = await file.text();
          var parsed = JSON.parse(text);
          if (!parsed || !Array.isArray(parsed.groups) || !Array.isArray(parsed.guests)) {
            throw new Error('Struktur file backup JSON tidak valid.');
          }
          var restored = await api.restoreBackup({
            groups: parsed.groups,
            guests: parsed.guests,
          });
          this.groups = restored.groups;
          this.guests = restored.guests;
          this.sidebarOpen = false;
          this.notify(
            'Restore selesai: ' +
            restored.groups.length +
            ' kelompok, ' +
            restored.guests.length +
            ' tamu.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal melakukan restore backup.', 'error');
        }
      },

      // Deteksi & Tinjau Rangkap Jabatan / Nama Sama
      personMatchKeys(rawName) {
        if (!rawName) return [];
        var segments = String(rawName)
          .split('/')
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean);

        var stopHonorifics = {
          prof: true,
          dr: true,
          drg: true,
          drs: true,
          dra: true,
          ir: true,
          kh: true,
          k: true,
          h: true,
          hj: true,
          hr: true,
          r: true,
          hc: true,
          tgh: true,
          tgk: true,
          agh: true,
          rkh: true,
          ny: true,
          nyai: true,
          gus: true,
          agus: true,
          ning: true,
          ust: true,
          ustadz: true,
          ustadzah: true,
          habib: true,
          alhafidz: true,
          alhafizh: true,
          sh: true,
          mh: true,
          se: true,
          mm: true,
          mmr: true,
          mmrs: true,
          mkp: true,
          mkm: true,
          ma: true,
          mt: true,
          ms: true,
          mba: true,
          msc: true,
          lc: true,
          dea: true,
          phd: true,
          sag: true,
          spd: true,
          spdi: true,
          mpd: true,
          mpdi: true,
          mag: true,
          msi: true,
          mhi: true,
          mhum: true,
          mkes: true,
          mth: true,
          mfil: true,
          meng: true,
          mked: true,
          mbiomed: true,
          mgizi: true,
          mepid: true,
          sked: true,
          mars: true,
          apt: true,
          skom: true,
          mkom: true,
          sip: true,
          ssos: true,
          msos: true,
          sfarm: true,
          sp: true,
          subsp: true,
          finasim: true,
          faadv: true,
          fics: true,
          fiha: true,
          facc: true,
          feacvi: true,
          fisqua: true,
          binti: true,
          bin: true,
          skm: true,
          skep: true,
          ns: true,
          cht: true,
          fisph: true,
          fiscm: true,
          cefhlm: true,
          aifo: true,
          mpsi: true,
          spsi: true,
          psikolog: true,
          ak: true,
          ipu: true,
          dvm: true,
          apu: true,
          rer: true,
          pol: true,
          asean: true,
          eng: true,
          ssn: true,
          mmpd: true,
          mikom: true,
          shi: true,
          sei: true,
          mei: true,
          mfin: true,
          fin: true,
          ba: true,
          st: true,
          shum: true,
          sthi: true,
          bsc: true,
          hons: true,
          cssl: true,
          grad: true,
          dip: true,
          sea: true,
          mphil: true,
          aks: true,
          map: true,
          sstp: true,
          bbus: true,
        };

        var multiDegreePatterns = [
          /\bsubsp\.?\s*[a-z0-9.\-()]+(?:\s*\([a-z]+\))?/g,
          /\bsp[\s.,\-]*[a-z]{1,6}(?:[.\-][a-z]{1,6}){0,3}(?:\([a-z]+\)[a-z]*)?/g,
          /\bm\.?\s*(?:m\.?\s*r\.?\s*s?|k\.?\s*p\.?|biomed|boimed|ked(?:\s*\.?\s*klin)?|h\.?\s*kes|kes|gizi|epid|sc)\b/g,
          /\bs\.?\s*ked\.?\b/g,
          /\bs\.?\s*pd\.?\s*i\.?\b/g,
          /\bm\.?\s*pd\.?\s*i\.?\b/g,
          /\bs\.?\s*pd\.?\b/g,
          /\bm\.?\s*pd\.?\b/g,
          /\bs\.?\s*ag\.?\b/g,
          /\bm\.?\s*ag\.?\b/g,
          /\bs\.?\s*si\.?\b/g,
          /\bm\.?\s*si\.?\b/g,
          /\bs\.?\s*hi\.?\b/g,
          /\bm\.?\s*hi\.?\b/g,
          /\bs\.?\s*h\.?\b/g,
          /\bm\.?\s*h\.?\b/g,
          /\bs\.?\s*kom\.?\b/g,
          /\bm\.?\s*kom\.?\b/g,
          /\bs\.?\s*sos\.?\b/g,
          /\bm\.?\s*sos\.?\b/g,
          /\bs\.?\s*ip\.?\b/g,
          /\bs\.?\s*farm\.?\b/g,
          /\bm\.?\s*hum\.?\b/g,
          /\bm\.?\s*kes\.?\b/g,
          /\bm\.?\s*th\.?\s*i?\.?\b/g,
          /\bm\.?\s*fil\.?\b/g,
          /\bm\.?\s*eng\.?\b/g,
          /\bph\.?\s*d\.?\b/g,
          /\bh\.?\s*c\.?\b/g,
          /\bal[-\s]?hafi[dz]h?\b/g,
          /\bsp\.?\s*[a-z]{1,3}\b/g,
          /\bdr\.?\s*rer\.?\s*pol\.?\b/g,
          /\bgrad\.?\s*dip\.?\s*sea\b/g,
          /\basean\.?\s*eng\.?\b/g,
          /\baifo[-\s]?k\b/g,
          /\bs\.?\s*kep\.?\b/g,
          /\b[sm]\.?\s*psi\.?\b/g,
          /\bs\.?\s*sn\.?\b/g,
          /\bm\.?\s*i\.?\s*kom\.?\b/g,
          /\bs\.?\s*th\.?\s*i\.?\b/g,
          /\bm\.?\s*m\.?\s*pd\.?\b/g,
          /\bm\.?\s*fin\.?\b/g,
          /\b[sm]\.?\s*e\.?\s*i\.?\b/g,
          /\bb\.?\s*sc\.?\b/g,
          /\bb\.?\s*bus\.?\b/g,
          /\bs\.?\s*stp\.?\b/g,
          /\bm\.?\s*ap\.?\b/g,
          /\ba\.?\s*md\.?(?:\s*farm\.?)?\b/g,
          /\ba\.?\s*ks\.?\b/g,
        ];

        var results = [];
        segments.forEach(function (seg) {
          var cleaned = seg.toLowerCase().replace(/['’`]/g, '');
          multiDegreePatterns.forEach(function (rx) {
            cleaned = cleaned.replace(rx, ' ');
          });
          cleaned = cleaned
            .replace(/[.,()\[\]\-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          var tokens = cleaned
            .split(' ')
            .map(function (tok) {
              if (
                tok === 'moh' ||
                tok === 'muh' ||
                tok === 'mohamad' ||
                tok === 'mohammad' ||
                tok === 'moch' ||
                tok === 'mocham' ||
                tok === 'mochamad' ||
                tok === 'mochammad' ||
                tok === 'muhamad'
              ) {
                return 'muhammad';
              }
              if (tok === 'ach' || tok === 'achmad' || tok === 'akhmad') {
                return 'ahmad';
              }
              if (tok === 'abd') return 'abdul';
              if (tok === 'machfudloh') return 'machfudhoh';
              if (tok === 'cholid') return 'kholid';
              if (tok === 'choir') return 'khoir';
              return tok;
            })
            .filter(function (tok) {
              if (!tok || tok.length <= 1) return false;
              if (stopHonorifics[tok]) return false;
              return true;
            });

          if (tokens.length >= 2) {
            results.push({
              key: tokens.join(' '),
              tokens: tokens,
            });
          }
        });
        return results;
      },

      overlapClusters() {
        var self = this;
        var rawGuests = toRaw(this.guests);
        var rawGroups = toRaw(this.groups);
        if (
          overlapMemo &&
          overlapMemo.rawGuests === rawGuests &&
          overlapMemo.guestsLen === rawGuests.length &&
          overlapMemo.rawGroups === rawGroups &&
          overlapMemo.groupsLen === rawGroups.length
        ) {
          return overlapMemo.data;
        }

        var groupMap = {};
        rawGroups.forEach(function (grp) {
          groupMap[grp.id] = grp;
        });

        var entries = rawGuests.map(function (g) {
          return {
            guest: g,
            keys: self.personMatchKeys(g.name),
          };
        });

        function keysMatch(a, b) {
          if (a.key === b.key) return true;
          var shorter = a.tokens.length <= b.tokens.length ? a.tokens : b.tokens;
          var longer = a.tokens.length <= b.tokens.length ? b.tokens : a.tokens;
          if (shorter.length < 3) return false;
          for (var i = 0; i < shorter.length; i++) {
            if (shorter[i] !== longer[i]) return false;
          }
          return true;
        }

        function entriesMatch(ea, eb) {
          for (var i = 0; i < ea.keys.length; i++) {
            for (var j = 0; j < eb.keys.length; j++) {
              if (keysMatch(ea.keys[i], eb.keys[j])) return true;
            }
          }
          return false;
        }

        var parent = entries.map(function (_, idx) {
          return idx;
        });
        function find(x) {
          while (parent[x] !== x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
          }
          return x;
        }
        function unite(a, b) {
          var ra = find(a);
          var rb = find(b);
          if (ra !== rb) parent[rb] = ra;
        }

        // Indeks token 2 kata awal agar pencocokan berjalan O(N) alih-alih O(N^2)
        var pairBuckets = {};
        for (var idxE = 0; idxE < entries.length; idxE++) {
          var ks = entries[idxE].keys;
          for (var kIdx = 0; kIdx < ks.length; kIdx++) {
            var toks = ks[kIdx].tokens;
            if (toks.length < 2) continue;
            var bkKey = toks[0] + '|' + toks[1];
            if (!pairBuckets[bkKey]) pairBuckets[bkKey] = [];
            pairBuckets[bkKey].push(idxE);
          }
        }
        Object.keys(pairBuckets).forEach(function (bkKey) {
          var idxs = pairBuckets[bkKey];
          if (idxs.length < 2) return;
          for (var a = 0; a < idxs.length; a++) {
            for (var b = a + 1; b < idxs.length; b++) {
              var ia = idxs[a];
              var ib = idxs[b];
              if (ia !== ib && entriesMatch(entries[ia], entries[ib])) {
                unite(ia, ib);
              }
            }
          }
        });

        var buckets = {};
        entries.forEach(function (ent, idx) {
          if (ent.keys.length === 0) return;
          var root = find(idx);
          if (!buckets[root]) buckets[root] = [];
          buckets[root].push(ent.guest);
        });

        var clusters = [];
        var peersById = {};
        Object.keys(buckets).forEach(function (root) {
          var list = buckets[root];
          if (list.length < 2) return;
          var clusterItems = list.map(function (gst) {
            var grp = groupMap[gst.group_id];
            return {
              guest: gst,
              groupName: grp ? grp.name : 'Tanpa Kelompok',
              sessionLabel: grp ? self.sessionLabel(grp.session) : '-',
            };
          });
          var resolved = clusterItems.every(function (it) {
            return it.guest.overlap_status === 'RANGKAP_RESMI';
          });
          var clusterId = list
            .map(function (g) {
              return g.id;
            })
            .sort()
            .join(',');
          clusters.push({
            id: clusterId,
            displayName: clusterItems[0].guest.name,
            items: clusterItems,
            resolved: resolved,
          });
          list.forEach(function (gst) {
            peersById[gst.id] = clusterItems.filter(function (it) {
              return it.guest.id !== gst.id;
            });
          });
        });

        clusters.sort(function (a, b) {
          if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
          return a.displayName.localeCompare(b.displayName);
        });

        var result = {
          clusters: clusters,
          peersById: peersById,
        };
        overlapMemo = {
          rawGuests: rawGuests,
          guestsLen: rawGuests.length,
          rawGroups: rawGroups,
          groupsLen: rawGroups.length,
          data: result,
        };
        return result;
      },

      overlapPeersFor(guest) {
        if (!guest) return EMPTY_ARRAY;
        var data = this.overlapClusters();
        return data.peersById[guest.id] || EMPTY_ARRAY;
      },

      hasResolvedOverlap(guest) {
        return Boolean(guest && guest.overlap_status === 'RANGKAP_RESMI');
      },

      unresolvedOverlapGroups() {
        return this.overlapClusters().clusters.filter(function (c) {
          return !c.resolved;
        });
      },

      resolvedOverlapGroups() {
        return this.overlapClusters().clusters.filter(function (c) {
          return c.resolved;
        });
      },

      filteredOverlapClusters() {
        var all = this.overlapClusters().clusters;
        if (this.overlapFilter === 'UNRESOLVED') {
          return all.filter(function (c) {
            return !c.resolved;
          });
        }
        if (this.overlapFilter === 'RESOLVED') {
          return all.filter(function (c) {
            return c.resolved;
          });
        }
        return all;
      },

      openOverlapModal(focusGuest) {
        this.overlapHighlightId = focusGuest ? focusGuest.id : '';
        if (focusGuest && this.hasResolvedOverlap(focusGuest)) {
          this.overlapFilter = 'RESOLVED';
        } else if (this.unresolvedOverlapGroups().length > 0) {
          this.overlapFilter = 'UNRESOLVED';
        } else {
          this.overlapFilter = 'ALL';
        }
        this.activeView = 'overlaps';
        this.sidebarOpen = false;
      },

      async resolveOverlapCluster(cluster, nextStatus) {
        if (!cluster || !cluster.items || this.overlapResolving) return;
        this.overlapResolving = true;
        try {
          var ids = cluster.items.map(function (it) {
            return it.guest.id;
          });
          await api.resolveOverlap(ids, nextStatus, nextStatus ? 'Rangkap Jabatan Resmi' : '');
          var idMap = {};
          ids.forEach(function (id) {
            idMap[id] = true;
          });
          this.guests = this.guests.map(function (g) {
            if (!idMap[g.id]) return g;
            return Object.assign({}, g, {
              overlap_status: nextStatus,
              overlap_note: nextStatus ? 'Rangkap Jabatan Resmi' : '',
            });
          });
          this.notify(
            nextStatus
              ? '"' + cluster.displayName + '" ditetapkan sebagai Rangkap Jabatan Resmi (semua data dipertahankan).'
              : 'Status rangkap "' + cluster.displayName + '" dikembalikan ke Belum Ditinjau.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui status rangkap jabatan.', 'error');
        } finally {
          this.overlapResolving = false;
        }
      },

      openPrintedView() {
        this.sidebarOpen = false;
        this.activeView = 'printed';
        this.printedSelectedIds = [];
      },

      printedUnprintedInvitedCount() {
        var list = toRaw(this.guests) || [];
        var count = 0;
        for (var i = 0; i < list.length; i++) {
          if (list[i] && list[i].is_invited && !list[i].is_printed) {
            count += 1;
          }
        }
        return count;
      },

      printedViewStats() {
        var list = toRaw(this.guests) || [];
        var totalInvited = 0;
        var printed = 0;
        var unprinted = 0;
        for (var i = 0; i < list.length; i++) {
          var g = list[i];
          if (!g || !g.is_invited) continue;
          totalInvited += 1;
          if (g.is_printed) printed += 1;
          else unprinted += 1;
        }
        return {
          totalInvited: totalInvited,
          printed: printed,
          unprinted: unprinted,
        };
      },

      nextPrintBatchNumber() {
        var maxBatch = 0;
        var list = toRaw(this.guests) || [];
        for (var i = 0; i < list.length; i++) {
          var b = Number(list[i] && list[i].print_batch ? list[i].print_batch : 0);
          if (b > maxBatch) maxBatch = b;
        }
        return maxBatch + 1;
      },

      availablePrintBatches() {
        var counts = {};
        var list = toRaw(this.guests) || [];
        for (var i = 0; i < list.length; i++) {
          var g = list[i];
          if (g && g.is_printed && g.print_batch) {
            var b = Number(g.print_batch);
            if (b > 0) counts[b] = (counts[b] || 0) + 1;
          }
        }
        return Object.keys(counts)
          .map(function (k) {
            return { batch: Number(k), count: counts[k] };
          })
          .sort(function (a, b) {
            return a.batch - b.batch;
          });
      },

      printedViewGuests() {
        var self = this;
        var ses = this.printedSessionFilter || 'ALL';
        var st = this.printedStatusFilter || 'ALL';
        var batchFilter = this.printedBatchFilter || 'ALL';
        var q = this.normalize(this.printedSearch || '');
        var groupMap = {};
        (this.groups || []).forEach(function (grp) {
          groupMap[grp.id] = grp;
        });

        return (this.guests || []).filter(function (g) {
          if (!g || !g.is_invited) return false;
          var grp = groupMap[g.group_id];
          if (ses !== 'ALL' && (!grp || grp.session !== ses)) return false;
          if (st === 'UNPRINTED' && g.is_printed) return false;
          if (st === 'PRINTED' && !g.is_printed) return false;
          if (batchFilter !== 'ALL' && String(g.print_batch || '') !== String(batchFilter)) return false;
          if (q) {
            var hay =
              (g.name || '') +
              ' ' +
              (g.jabatan || '') +
              ' ' +
              (g.subgroup || '') +
              ' ' +
              (grp ? grp.name : '');
            if (self.normalize(hay).indexOf(q) === -1) return false;
          }
          return true;
        });
      },

      isPrintedRowSelected(id) {
        return this.printedSelectedIds.indexOf(id) !== -1;
      },

      togglePrintedRowSelection(id) {
        var idx = this.printedSelectedIds.indexOf(id);
        if (idx === -1) this.printedSelectedIds.push(id);
        else this.printedSelectedIds.splice(idx, 1);
      },

      selectAllPrintedFiltered(selectAll) {
        if (!selectAll) {
          this.printedSelectedIds = [];
          return;
        }
        this.printedSelectedIds = this.printedViewGuests().map(function (g) {
          return g.id;
        });
      },

      async bulkSetPrintedFromView(isPrinted) {
        if (this.printedBulkUpdating) return;
        var ids = this.printedSelectedIds.slice();
        if (ids.length === 0) {
          this.notify('Centang minimal 1 nama terlebih dahulu.', 'error');
          return;
        }
        this.printedBulkUpdating = true;
        var batchNum = isPrinted ? this.nextPrintBatchNumber() : null;
        try {
          await api.bulkUpdateGuestPrinted(ids, Boolean(isPrinted), batchNum);
          var idSet = {};
          ids.forEach(function (id) {
            idSet[id] = true;
          });
          this.guests = this.guests.map(function (g) {
            if (!idSet[g.id]) return g;
            return Object.assign({}, g, {
              is_printed: Boolean(isPrinted),
              print_batch: isPrinted ? batchNum : null,
            });
          });
          this.printedSelectedIds = [];
          this.notify(
            ids.length +
            ' tamu berhasil diubah menjadi ' +
            (isPrinted ? 'Tercetak (Kloter #' + batchNum + ')' : 'Belum Cetak') +
            '.',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal memperbarui status cetak.', 'error');
        } finally {
          this.printedBulkUpdating = false;
        }
      },

      exportPrintedExcel() {
        var list = this.printedViewGuests();
        if (list.length === 0) {
          this.notify('Tidak ada data tamu pada filter saat ini untuk diunduh.', 'error');
          return;
        }
        try {
          var res = exporter.exportPrintedStatusExcel(this.groups, list);
          this.notify('Berhasil mengunduh ' + res.filename + ' (' + res.count + ' baris).', 'success');
        } catch (err) {
          this.notify(err.message || 'Gagal mengekspor Excel Status Cetak.', 'error');
        }
      },

      openRenameSubgroupModal(grp, subName) {
        if (!grp || !subName) return;
        this.renameSubgroupForm = {
          group_id: grp.id,
          group_name: grp.name,
          old_subgroup: subName,
          new_subgroup: subName,
          kota: '',
        };
        this.renameSubgroupModalOpen = true;
      },

      async submitRenameSubgroup() {
        if (this.renameSubgroupSaving) return;
        var f = this.renameSubgroupForm;
        var nextName = (f.new_subgroup || '').trim();
        var nextKota = (f.kota || '').trim();
        if (!nextName) {
          this.notify('Nama sub-bagian baru tidak boleh kosong.', 'error');
          return;
        }
        if (nextName === f.old_subgroup && !nextKota) {
          this.renameSubgroupModalOpen = false;
          return;
        }
        this.renameSubgroupSaving = true;
        try {
          var res = await api.renameSubgroup(f.group_id, f.old_subgroup, nextName, nextKota);
          this.guests = this.guests.map(function (g) {
            if (g.group_id === f.group_id && (g.subgroup || '').trim() === f.old_subgroup) {
              var patch = { subgroup: nextName };
              if (nextKota) patch.kota = nextKota;
              return Object.assign({}, g, patch);
            }
            return g;
          });
          var oldKey = this.subgroupKey(f.group_id, f.old_subgroup);
          if (this.expandedSubgroups[oldKey]) {
            delete this.expandedSubgroups[oldKey];
            this.expandedSubgroups[this.subgroupKey(f.group_id, nextName)] = true;
          }
          this.renameSubgroupModalOpen = false;
          this.notify(
            'Sub-bagian diperbarui (' +
            (res && res.updated_count ? res.updated_count : 0) +
            ' tamu' +
            (nextKota ? ', Kota: ' + nextKota : '') +
            ').',
            'success'
          );
        } catch (err) {
          this.notify(err.message || 'Gagal mengubah nama sub-bagian.', 'error');
        } finally {
          this.renameSubgroupSaving = false;
        }
      },

      openAbsensiView() {
        this.sidebarOpen = false;
        var batches = this.availablePrintBatches();
        if (!this.absensiConfig.printBatch && batches.length > 0) {
          this.absensiConfig.printBatch = String(batches[batches.length - 1].batch);
        }
        if (!this.absensiConfig.session) {
          this.absensiConfig.session = this.activeSession || 'sabtu_pagi';
        }
        if (!this.absensiConfig.group_id && this.groups.length > 0) {
          var firstInSes = this.groups.find(function (g) {
            return g.session === this.activeSession;
          }, this);
          this.absensiConfig.group_id = (firstInSes || this.groups[0]).id;
        }
        this.initAbsensiMultiSelection();
        this.activeView = 'absensi';
      },

      initAbsensiMultiSelection() {
        var cfg = this.absensiConfig;
        if (!cfg) return;
        if (!Array.isArray(cfg.selectedSessions) || cfg.selectedSessions.length === 0) {
          cfg.selectedSessions = ['sabtu_pagi', 'sabtu_sore', 'minggu_siang'];
        }
        if (!Array.isArray(cfg.selectedGroupIds) || cfg.selectedGroupIds.length === 0) {
          var sesSet = {};
          cfg.selectedSessions.forEach(function (s) { sesSet[s] = true; });
          cfg.selectedGroupIds = (this.groups || [])
            .filter(function (g) { return sesSet[g.session]; })
            .map(function (g) { return g.id; });
        }
      },

      absensiGroupsForSelectedSessions() {
        var sesList = (this.absensiConfig && this.absensiConfig.selectedSessions) || [];
        var sesSet = {};
        sesList.forEach(function (s) { sesSet[s] = true; });
        return (this.groups || []).filter(function (g) {
          return sesSet[g.session];
        });
      },

      absensiToggleSession(sessionId) {
        var cfg = this.absensiConfig;
        var sesList = (cfg.selectedSessions || []).slice();
        var idx = sesList.indexOf(sessionId);
        var grpIds = (cfg.selectedGroupIds || []).slice();
        var idsInSes = (this.groups || [])
          .filter(function (g) { return g.session === sessionId; })
          .map(function (g) { return g.id; });
        if (idx === -1) {
          sesList.push(sessionId);
          idsInSes.forEach(function (id) {
            if (grpIds.indexOf(id) === -1) grpIds.push(id);
          });
        } else {
          sesList.splice(idx, 1);
          grpIds = grpIds.filter(function (id) { return idsInSes.indexOf(id) === -1; });
        }
        cfg.selectedSessions = sesList;
        cfg.selectedGroupIds = grpIds;
      },

      absensiSelectAllSessions() {
        var cfg = this.absensiConfig;
        cfg.selectedSessions = ['sabtu_pagi', 'sabtu_sore', 'minggu_siang'];
        cfg.selectedGroupIds = (this.groups || []).map(function (g) { return g.id; });
      },

      absensiToggleGroup(groupId) {
        var cfg = this.absensiConfig;
        var list = (cfg.selectedGroupIds || []).slice();
        var idx = list.indexOf(groupId);
        if (idx === -1) list.push(groupId);
        else list.splice(idx, 1);
        cfg.selectedGroupIds = list;
      },

      absensiSelectAllMultiGroups(selectAll) {
        var cfg = this.absensiConfig;
        cfg.selectedGroupIds = selectAll
          ? this.absensiGroupsForSelectedSessions().map(function (g) { return g.id; })
          : [];
        if (selectAll) {
          cfg.selectedSubgroupsMap = {};
        }
      },

      absensiSubgroupsForGroup(groupId) {
        if (!groupId) return EMPTY_ARRAY;
        var seen = {};
        var list = [];
        var hasEmpty = false;
        (this.guests || []).forEach(function (g) {
          if (g.group_id !== groupId) return;
          var sub = (g.subgroup || '').trim();
          if (!sub) {
            hasEmpty = true;
            return;
          }
          if (seen[sub]) return;
          seen[sub] = true;
          list.push(sub);
        });
        if (list.length > 0 && hasEmpty) {
          list.push('');
        }
        return list;
      },

      absensiIsSubgroupChecked(groupId, subName) {
        var map = (this.absensiConfig && this.absensiConfig.selectedSubgroupsMap) || {};
        if (!Array.isArray(map[groupId])) return true;
        return map[groupId].indexOf(subName) !== -1;
      },

      absensiToggleMultiSubgroup(groupId, subName) {
        var cfg = this.absensiConfig;
        if (!cfg.selectedSubgroupsMap) cfg.selectedSubgroupsMap = {};
        var allSubs = this.absensiSubgroupsForGroup(groupId);
        var cur = Array.isArray(cfg.selectedSubgroupsMap[groupId])
          ? cfg.selectedSubgroupsMap[groupId].slice()
          : allSubs.slice();
        var idx = cur.indexOf(subName);
        if (idx === -1) cur.push(subName);
        else cur.splice(idx, 1);
        var nextMap = Object.assign({}, cfg.selectedSubgroupsMap);
        if (cur.length === allSubs.length) {
          delete nextMap[groupId];
        } else {
          nextMap[groupId] = cur;
        }
        cfg.selectedSubgroupsMap = nextMap;
      },

      absensiSetAllMultiSubgroups(groupId, selectAll) {
        var cfg = this.absensiConfig;
        var nextMap = Object.assign({}, cfg.selectedSubgroupsMap || {});
        if (selectAll) {
          delete nextMap[groupId];
        } else {
          nextMap[groupId] = [];
        }
        cfg.selectedSubgroupsMap = nextMap;
      },

      absensiSelectedGroupsWithSubgroups() {
        var self = this;
        var selectedIds = (this.absensiConfig && this.absensiConfig.selectedGroupIds) || [];
        var selSet = {};
        selectedIds.forEach(function (id) { selSet[id] = true; });
        return this.absensiGroupsForSelectedSessions().filter(function (grp) {
          return selSet[grp.id] && self.absensiSubgroupsForGroup(grp.id).length > 0;
        });
      },

      absensiSubgroupsForSelectedGroup() {
        var gId = this.absensiConfig && this.absensiConfig.group_id;
        if (!gId) return EMPTY_ARRAY;
        var seen = {};
        var list = [];
        (this.guests || []).forEach(function (g) {
          if (g.group_id !== gId) return;
          var sub = (g.subgroup || '').trim();
          if (!sub || seen[sub]) return;
          seen[sub] = true;
          list.push(sub);
        });
        return list;
      },

      absensiGuests() {
        var cfg = this.absensiConfig || {};
        var src = cfg.source || 'PRINT_BATCH';
        var self = this;
        var list = [];

        if (src === 'PRINT_BATCH') {
          var bNum = Number(cfg.printBatch || 0);
          if (bNum) {
            list = (this.guests || []).filter(function (g) {
              return Boolean(g.is_printed) && Number(g.print_batch) === bNum;
            });
          }
        } else if (src === 'ALL_INVITED') {
          list = (this.guests || []).filter(function (g) {
            if (cfg.groupInvitedOnly && !g.is_invited) return false;
            return true;
          });
        } else if (src === 'GROUP') {
          if (cfg.group_id) {
            list = (this.guests || []).filter(function (g) {
              if (g.group_id !== cfg.group_id) return false;
              if (cfg.subgroup && (g.subgroup || '').trim() !== cfg.subgroup) return false;
              if (cfg.groupInvitedOnly && !g.is_invited) return false;
              return true;
            });
          }
        } else if (src === 'MULTI_GROUP') {
          var selectedIds = cfg.selectedGroupIds || [];
          var selSet = {};
          selectedIds.forEach(function (id) { selSet[id] = true; });
          var subMap = cfg.selectedSubgroupsMap || {};
          list = (this.guests || []).filter(function (g) {
            if (!selSet[g.group_id]) return false;
            var allowedSubs = subMap[g.group_id];
            if (Array.isArray(allowedSubs)) {
              var gSub = (g.subgroup || '').trim();
              if (allowedSubs.indexOf(gSub) === -1) return false;
            }
            if (cfg.groupInvitedOnly && !g.is_invited) return false;
            return true;
          });
        } else {
          var targetSession = src === 'SESSION_ALL' ? (cfg.session || self.activeSession) : self.activeSession;
          var sessionGroupIds = {};
          (this.groups || []).forEach(function (grp) {
            if (grp.session === targetSession) {
              sessionGroupIds[grp.id] = true;
            }
          });
          list = (this.guests || []).filter(function (g) {
            if (!sessionGroupIds[g.group_id]) return false;
            if (src === 'INVITED_SESSION') return Boolean(g.is_invited);
            if (cfg.groupInvitedOnly && !g.is_invited) return false;
            return true;
          });
        }

        var q = this.normalize(cfg.search || '');
        if (q) {
          list = list.filter(function (g) {
            var hay =
              (g.name || '') +
              ' ' +
              (g.jabatan || '') +
              ' ' +
              (g.subgroup || '') +
              ' ' +
              self.plainGroupNameForGuest(g);
            return self.normalize(hay).indexOf(q) !== -1;
          });
        } else {
          list = list.slice();
        }

        var sortBy = cfg.sortBy || 'DEFAULT';
        var cmpStr = function (a, b) {
          return String(a || '').localeCompare(String(b || ''), 'id', { sensitivity: 'base' });
        };

        if (sortBy === 'NAME_ASC') {
          list.sort(function (a, b) {
            return cmpStr(a.name, b.name);
          });
        } else if (sortBy === 'NAME_DESC') {
          list.sort(function (a, b) {
            return cmpStr(b.name, a.name);
          });
        } else if (sortBy === 'GROUP_NAME') {
          list.sort(function (a, b) {
            var gCmp = cmpStr(self.plainGroupNameForGuest(a), self.plainGroupNameForGuest(b));
            if (gCmp !== 0) return gCmp;
            var sCmp = cmpStr(a.subgroup, b.subgroup);
            if (sCmp !== 0) return sCmp;
            return cmpStr(a.name, b.name);
          });
        }

        return list;
      },

      sessionLabelForGuest(guest) {
        if (!guest) return '';
        var grp = (this.groups || []).find(function (g) {
          return g.id === guest.group_id;
        });
        if (!grp || !grp.session) return '';
        return this.sessionLabel ? this.sessionLabel(grp.session) : grp.session;
      },

      absensiColspan() {
        var cfg = this.absensiConfig || {};
        return (
          2 +
          (cfg.showJabatan ? 1 : 0) +
          (cfg.showGroup ? 1 : 0) +
          (cfg.showSubgroup ? 1 : 0) +
          (cfg.showSession ? 1 : 0) +
          (cfg.showKota ? 1 : 0) +
          (cfg.showParaf ? 1 : 0) +
          (cfg.showNotes ? 1 : 0)
        );
      },

      absensiGroupedSections() {
        var cfg = this.absensiConfig || {};
        var list = this.absensiGuests();
        var groupBy = cfg.groupBy || 'NONE';
        if (groupBy === 'NONE') {
          return [{ key: 'all', label: '', items: list }];
        }

        var self = this;
        var map = {};
        var order = [];
        list.forEach(function (g) {
          var grpName = self.plainGroupNameForGuest(g) || 'Tanpa Instansi';
          var subName = (g.subgroup || '').trim() || 'Tanpa Sub-Instansi';
          var label = grpName;
          if (groupBy === 'SUBGROUP') {
            label = subName;
          } else if (groupBy === 'GROUP_SUBGROUP') {
            label = (g.subgroup || '').trim() ? grpName + ' — ' + subName : grpName;
          }
          if (!map[label]) {
            map[label] = { key: label, label: label, items: [] };
            order.push(label);
          }
          map[label].items.push(g);
        });

        order.sort(function (a, b) {
          return String(a).localeCompare(String(b), 'id', { sensitivity: 'base' });
        });

        return order.map(function (k) {
          return map[k];
        });
      },

      absensiResolvedSubtitle() {
        var cfg = this.absensiConfig || {};
        if ((cfg.subtitle || '').trim()) return cfg.subtitle.trim();
        if (cfg.source === 'PRINT_BATCH' && cfg.printBatch) {
          return 'Kloter Cetak #' + cfg.printBatch;
        }
        if (cfg.source === 'ALL_INVITED') {
          return cfg.groupInvitedOnly ? 'Semua Sesi — Tamu Diundang' : 'Semua Sesi — Semua Tamu';
        }
        if (cfg.source === 'INVITED_SESSION') {
          return 'Tamu Diundang — Sesi ' + this.sessionLabel(this.activeSession);
        }
        if (cfg.source === 'SESSION_ALL') {
          return (
            (cfg.groupInvitedOnly ? 'Tamu Diundang — Sesi ' : 'Semua Tamu — Sesi ') +
            this.sessionLabel(cfg.session || this.activeSession)
          );
        }
        if (cfg.source === 'MULTI_GROUP') {
          var sesCount = (cfg.selectedSessions || []).length;
          var grpCount = (cfg.selectedGroupIds || []).length;
          if (sesCount === 3 && grpCount === (this.groups || []).length) {
            return 'Semua Sesi — Semua Instansi';
          }
          return grpCount + ' Instansi (' + sesCount + ' Sesi)';
        }
        if (cfg.source === 'GROUP' && cfg.group_id) {
          var grp = (this.groups || []).find(function (g) {
            return g.id === cfg.group_id;
          });
          var base = grp ? grp.name : '';
          return cfg.subgroup ? base + ' — ' + cfg.subgroup : base;
        }
        return '';
      },

      printAbsensi() {
        var list = this.absensiGuests();
        if (!list || list.length === 0) {
          this.notify('Tidak ada daftar nama untuk dicetak pada filter ini.', 'error');
          return;
        }
        var self = this;
        var styleEl = document.getElementById('label103-page-style');
        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = 'label103-page-style';
          document.head.appendChild(styleEl);
        }
        var p = this.absensiConfig.paper || 'A4_PORTRAIT';
        if (p === 'A4_LANDSCAPE') {
          styleEl.textContent = '@media print { @page { size: A4 landscape; margin: 10mm; } }';
        } else if (p === 'F4_PORTRAIT') {
          styleEl.textContent = '@media print { @page { size: 215mm 330mm; margin: 10mm; } }';
        } else {
          styleEl.textContent = '@media print { @page { size: A4 portrait; margin: 10mm; } }';
        }
        this.printingAbsensi = true;
        this.$nextTick(function () {
          setTimeout(function () {
            global.print();
            setTimeout(function () {
              self.printingAbsensi = false;
              if (styleEl) styleEl.textContent = '';
            }, 300);
          }, 120);
        });
      },

      printCurrentTab() {
        var self = this;
        this.sidebarOpen = false;
        this.printingBoard = true;
        this.$nextTick(function () {
          setTimeout(function () {
            global.print();
            setTimeout(function () {
              self.printingBoard = false;
            }, 300);
          }, 120);
        });
      },

      openLabel103Modal(defaultSource) {
        this.sidebarOpen = false;
        this.loadLabel103Template();
        this.loadLabel103SavedTemplates();
        if (defaultSource) {
          this.label103Config.source = defaultSource;
          if (defaultSource === 'KIRIM_POS') {
            this.label103Config.showAddress = true;
            this.label103Config.deliveryFilter = 'ALL';
          }
        }
        if (!this.label103Config.session) {
          this.label103Config.session = this.activeSession || 'sabtu_pagi';
        }
        if (!this.label103Config.group_id && this.groups.length > 0) {
          var firstInSession = this.groups.find(
            function (g) {
              return g.session === this.activeSession;
            },
            this
          );
          this.label103Config.group_id = (firstInSession || this.groups[0]).id;
        }
        if (
          (!Array.isArray(this.label103Config.selectedGroupNames) ||
            this.label103Config.selectedGroupNames.length === 0) &&
          this.label103Config.group_id
        ) {
          var initGrp = this.groups.find(function (g) {
            return g.id === this.label103Config.group_id;
          }, this);
          if (initGrp && initGrp.name) {
            this.label103Config.selectedGroupNames = [this.normalize(initGrp.name)];
          }
        }
        this.label103Config.search = '';
        this.resetLabel103Selection(true);
        this.activeView = 'label103';
      },

      loadLabel103Template() {
        try {
          var raw = global.localStorage && global.localStorage.getItem('undanganku_label103_tpl');
          if (!raw) return;
          var parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object') return;
          var keys = [
            'align',
            'nameSize',
            'nameBold',
            'topSize',
            'bottomSize',
            'topGap',
            'bottomGap',
            'cellPadY',
            'cellPadX',
            'fontFamily',
            'topMode',
            'topCustomText',
            'topField',
            'bottomMode',
            'bottomCustomText',
            'showJabatan',
            'showSubgroup',
            'showGroup',
            'showKota',
            'showAddress',
            'showBorder',
            'paperSize',
            'paperAlign',
            'offsetX',
            'offsetY',
            'cellWidth',
            'cellHeight',
            'colGap',
            'rowGap',
            'topMargin',
            'leftMargin',
            'customFontSizes',
          ];
          var cfg = this.label103Config;
          keys.forEach(function (k) {
            if (parsed[k] !== undefined) cfg[k] = parsed[k];
          });
        } catch (e) { }
      },

      saveLabel103Template() {
        try {
          if (!global.localStorage) return;
          var cfg = this.label103Config;
          var payload = {
            align: cfg.align,
            nameSize: cfg.nameSize,
            nameBold: cfg.nameBold,
            topSize: cfg.topSize,
            bottomSize: cfg.bottomSize,
            topGap: cfg.topGap,
            bottomGap: cfg.bottomGap,
            cellPadY: cfg.cellPadY,
            cellPadX: cfg.cellPadX,
            fontFamily: cfg.fontFamily,
            topMode: cfg.topMode,
            topCustomText: cfg.topCustomText,
            topField: cfg.topField,
            bottomMode: cfg.bottomMode,
            bottomCustomText: cfg.bottomCustomText,
            showJabatan: cfg.showJabatan,
            showSubgroup: cfg.showSubgroup,
            showGroup: cfg.showGroup,
            showKota: cfg.showKota,
            showAddress: cfg.showAddress,
            showBorder: cfg.showBorder,
            paperSize: cfg.paperSize,
            paperAlign: cfg.paperAlign,
            offsetX: cfg.offsetX,
            offsetY: cfg.offsetY,
            cellWidth: cfg.cellWidth,
            cellHeight: cfg.cellHeight,
            colGap: cfg.colGap,
            rowGap: cfg.rowGap,
            topMargin: cfg.topMargin,
            leftMargin: cfg.leftMargin,
            customFontSizes: cfg.customFontSizes || {},
          };
          global.localStorage.setItem('undanganku_label103_tpl', JSON.stringify(payload));
        } catch (e) { }
      },

      loadLabel103SavedTemplates() {
        try {
          var raw =
            global.localStorage &&
            global.localStorage.getItem('undanganku_label103_saved_templates');
          if (!raw) {
            this.label103SavedTemplates = [];
            return;
          }
          var parsed = JSON.parse(raw);
          this.label103SavedTemplates = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          this.label103SavedTemplates = [];
        }
      },

      persistLabel103SavedTemplates() {
        try {
          if (!global.localStorage) return;
          global.localStorage.setItem(
            'undanganku_label103_saved_templates',
            JSON.stringify(this.label103SavedTemplates || [])
          );
        } catch (e) { }
      },

      saveNewLabel103Template() {
        var name = String(this.label103NewTemplateName || '').trim();
        if (!name) {
          this.notify('Masukkan nama template terlebih dahulu (mis. Tom & Jerry 103).', 'error');
          return;
        }
        var cfg = this.label103Config;
        var data = {
          align: cfg.align,
          nameSize: cfg.nameSize,
          nameBold: cfg.nameBold,
          topSize: cfg.topSize,
          bottomSize: cfg.bottomSize,
          topGap: cfg.topGap,
          bottomGap: cfg.bottomGap,
          cellPadY: cfg.cellPadY,
          cellPadX: cfg.cellPadX,
          fontFamily: cfg.fontFamily,
          topMode: cfg.topMode,
          topCustomText: cfg.topCustomText,
          topField: cfg.topField,
          bottomMode: cfg.bottomMode,
          bottomCustomText: cfg.bottomCustomText,
          showJabatan: cfg.showJabatan,
          showSubgroup: cfg.showSubgroup,
          showGroup: cfg.showGroup,
          showKota: cfg.showKota,
          showAddress: cfg.showAddress,
          showBorder: cfg.showBorder,
          paperSize: cfg.paperSize,
          paperAlign: cfg.paperAlign,
          offsetX: cfg.offsetX,
          offsetY: cfg.offsetY,
          cellWidth: cfg.cellWidth,
          cellHeight: cfg.cellHeight,
          colGap: cfg.colGap,
          rowGap: cfg.rowGap,
          topMargin: cfg.topMargin,
          leftMargin: cfg.leftMargin,
          manualRepeatAllPages: Boolean(cfg.manualRepeatAllPages),
        };
        var list = (this.label103SavedTemplates || []).slice();
        var existingIdx = list.findIndex(function (t) {
          return String(t.name || '').toLowerCase() === name.toLowerCase();
        });
        var tplId;
        if (existingIdx !== -1) {
          tplId = list[existingIdx].id;
          list[existingIdx] = {
            id: tplId,
            name: name,
            data: data,
            updatedAt: new Date().toISOString(),
          };
        } else {
          tplId = 'tpl_' + Date.now();
          list.push({
            id: tplId,
            name: name,
            data: data,
            updatedAt: new Date().toISOString(),
          });
        }
        this.label103SavedTemplates = list;
        this.label103SelectedTemplateId = tplId;
        this.label103NewTemplateName = '';
        this.persistLabel103SavedTemplates();
        this.notify('Template "' + name + '" berhasil disimpan.', 'success');
      },

      applySavedLabel103Template(tplId) {
        if (!tplId) return;
        var found = (this.label103SavedTemplates || []).find(function (t) {
          return t.id === tplId;
        });
        if (!found || !found.data) return;
        var cfg = this.label103Config;
        Object.keys(found.data).forEach(function (k) {
          if (found.data[k] !== undefined) cfg[k] = found.data[k];
        });
        this.saveLabel103Template();
        this.notify('Template "' + found.name + '" diterapkan.', 'success');
      },

      deleteSavedLabel103Template(tplId) {
        if (!tplId) return;
        var list = this.label103SavedTemplates || [];
        var found = list.find(function (t) {
          return t.id === tplId;
        });
        this.label103SavedTemplates = list.filter(function (t) {
          return t.id !== tplId;
        });
        if (this.label103SelectedTemplateId === tplId) {
          this.label103SelectedTemplateId = '';
        }
        this.persistLabel103SavedTemplates();
        this.notify(
          found ? 'Template "' + found.name + '" dihapus.' : 'Template dihapus.',
          'success'
        );
      },

      applyLabel103Preset(preset) {
        var cfg = this.label103Config;
        if (preset === 'NAME_ONLY') {
          cfg.topMode = 'NONE';
          cfg.bottomMode = 'NONE';
          cfg.align = 'center';
          cfg.nameSize = 'lg';
        } else if (preset === 'DI_TEMPAT') {
          cfg.topMode = 'DEFAULT';
          cfg.bottomMode = 'CUSTOM';
          cfg.bottomCustomText = 'di Tempat';
          cfg.align = 'center';
          cfg.nameSize = 'md';
        } else if (preset === 'DATA') {
          cfg.topMode = 'DEFAULT';
          cfg.bottomMode = 'DATA';
          cfg.showJabatan = true;
          cfg.showGroup = true;
          cfg.align = 'left';
          cfg.nameSize = 'md';
        }
        this.saveLabel103Template();
      },

      label103SheetStyle() {
        var cfg = this.label103Config;
        var cw = parseFloat(cfg.cellWidth) || 64;
        var ch = parseFloat(cfg.cellHeight) || 32;
        var cg = cfg.colGap !== undefined && cfg.colGap !== '' ? parseFloat(cfg.colGap) : 3;
        var rg = cfg.rowGap !== undefined && cfg.rowGap !== '' ? parseFloat(cfg.rowGap) : 2.5;
        var tm = cfg.topMargin !== undefined && cfg.topMargin !== '' ? parseFloat(cfg.topMargin) : 4;
        var lm = cfg.leftMargin !== undefined && cfg.leftMargin !== '' ? parseFloat(cfg.leftMargin) : 4;
        var padTop = Math.max(0, tm);
        var padLeft = Math.max(0, lm);
        var alignStyle = 'margin-left: 0; margin-right: auto;';
        if (cfg.paperAlign === 'center') {
          alignStyle = 'margin-left: auto; margin-right: auto;';
        } else if (cfg.paperAlign === 'right') {
          alignStyle = 'margin-left: auto; margin-right: 0;';
        }
        return (
          'grid-template-columns: repeat(3, ' +
          cw +
          'mm); grid-template-rows: repeat(4, ' +
          ch +
          'mm); column-gap: ' +
          cg +
          'mm; row-gap: ' +
          rg +
          'mm; padding-top: ' +
          padTop +
          'mm; padding-left: ' +
          padLeft +
          'mm; ' +
          alignStyle
        );
      },

      label103FontFamilyCss() {
        var key = (this.label103Config && this.label103Config.fontFamily) || 'DEFAULT';
        var map = {
          DEFAULT: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
          ARIAL: 'Arial, Helvetica, sans-serif',
          TAHOMA: 'Tahoma, Geneva, Verdana, sans-serif',
          INTER: "'Inter', 'Segoe UI', sans-serif",
          TIMES: "'Times New Roman', Times, serif",
          GEORGIA: "Georgia, 'Times New Roman', serif",
          MERRIWEATHER: "'Merriweather', Georgia, serif",
          ARIAL_NARROW: "'Arial Narrow', 'Roboto Condensed', Arial, sans-serif",
          ROBOTO_CONDENSED: "'Roboto Condensed', 'Arial Narrow', sans-serif",
          BARLOW_CONDENSED: "'Barlow Condensed', 'Arial Narrow', sans-serif",
          OSWALD: "'Oswald', 'Arial Narrow', sans-serif",
        };
        return map[key] || map.DEFAULT;
      },

      label103CellStyle(gst) {
        var cfg = this.label103Config;
        var cw = parseFloat(cfg.cellWidth) || 64;
        var ch = parseFloat(cfg.cellHeight) || 32;
        var py = cfg.cellPadY !== undefined && cfg.cellPadY !== '' ? parseFloat(cfg.cellPadY) : 1.5;
        var px = cfg.cellPadX !== undefined && cfg.cellPadX !== '' ? parseFloat(cfg.cellPadX) : 1.5;
        if (isNaN(py) || py < 0) py = 0;
        if (isNaN(px) || px < 0) px = 0;
        var border =
          gst && (gst._calibration || cfg.showBorder) ? ' border: 0.3mm dashed #94a3b8;' : '';
        return (
          'width: ' +
          cw +
          'mm; height: ' +
          ch +
          'mm; padding: ' +
          py +
          'mm ' +
          px +
          'mm; font-family: ' +
          this.label103FontFamilyCss() +
          ';' +
          border
        );
      },

      plainGroupNameForGuest(guest) {
        if (!guest) return '';
        var grp = this.groups.find(function (g) {
          return g.id === guest.group_id;
        });
        return grp ? grp.name : '';
      },

      label103FieldValue(gst, fieldKey) {
        if (!gst) return '';
        if (fieldKey === 'jabatan') return gst.jabatan || '';
        if (fieldKey === 'subgroup') return gst.subgroup || '';
        if (fieldKey === 'group') return this.plainGroupNameForGuest(gst) || '';
        if (fieldKey === 'kota') {
          var k = String(gst.kota || '').trim();
          return k ? (/^di\s+/i.test(k) ? k : 'Di ' + k) : '';
        }
        return '';
      },

      label103TopText(gst) {
        var cfg = this.label103Config;
        if (cfg.topMode === 'NONE') return '';
        if (cfg.topMode === 'DEFAULT') return 'Kepada Yth.';
        if (cfg.topMode === 'YTH_BAPAK') return 'Kepada Yth. Bapak';
        if (cfg.topMode === 'YTH_IBU') return 'Kepada Yth. Ibu';
        if (cfg.topMode === 'YTH_BPK_IBU') return 'Kepada Yth. Bpk/Ibu';
        if (cfg.topMode === 'BAPAK') return 'Bapak';
        if (cfg.topMode === 'IBU') return 'Ibu';
        if (cfg.topMode === 'BPK_IBU') return 'Bpk/Ibu';
        if (cfg.topMode === 'CUSTOM') return (cfg.topCustomText || '').trim();
        if (cfg.topMode === 'FIELD') return this.label103FieldValue(gst, cfg.topField);
        return '';
      },

      label103BottomLines(gst) {
        if (!gst) return [];
        var cfg = this.label103Config;
        if (cfg.bottomMode === 'NONE') return [];
        var lines = [];
        var hasKotaLine = false;
        if (cfg.bottomMode === 'DATA' || cfg.bottomMode === 'BOTH') {
          if (cfg.showJabatan && (gst.jabatan || gst.subgroup)) {
            lines.push({ text: gst.jabatan || gst.subgroup, bold: false });
          }
          if (cfg.showSubgroup && gst.subgroup && gst.subgroup !== (gst.jabatan || '')) {
            lines.push({ text: gst.subgroup, bold: false });
          }
          if (cfg.showGroup) {
            var grpName = this.plainGroupNameForGuest(gst);
            if (grpName) lines.push({ text: grpName, bold: false });
          }
          if (cfg.showKota && gst.kota) {
            var k = String(gst.kota).trim();
            if (k) {
              lines.push({ text: /^di\s+/i.test(k) ? k : 'Di ' + k, bold: false });
              hasKotaLine = true;
            }
          }
          if (cfg.showAddress && gst.delivery_address) {
            lines.push({ text: gst.delivery_address, bold: false });
          }
        }
        if (cfg.bottomMode === 'CUSTOM' || (cfg.bottomMode === 'BOTH' && !(cfg.showKota && hasKotaLine))) {
          var custom = (cfg.bottomCustomText || '').trim();
          if (custom) lines.push({ text: custom, bold: false });
        }
        return lines;
      },

      guestLabel103FontPt(guestId) {
        var custom = this.label103Config.customFontSizes && this.label103Config.customFontSizes[guestId];
        if (custom && Number(custom) > 0) return Number(custom);
        var sz = this.label103Config.nameSize;
        if (sz === 'xs') return 7.5;
        if (sz === 'sm') return 8.5;
        if (sz === 'lg') return 10.5;
        if (sz === 'xl') return 11.5;
        if (sz === '2xl') return 12.5;
        if (sz === '3xl') return 14;
        return 9.5;
      },

      stepLabel103GuestFont(guestId, delta) {
        if (!guestId) return;
        var current = this.guestLabel103FontPt(guestId);
        var next = Math.round((current + delta * 0.1) * 10) / 10;
        next = Math.max(5, Math.min(20, next));
        var nextMap = Object.assign({}, this.label103Config.customFontSizes || {});
        nextMap[guestId] = next;
        this.label103Config.customFontSizes = nextMap;
        this.saveLabel103Template();
      },

      setLabel103GuestFont(guestId, rawVal) {
        if (!guestId) return;
        var num = parseFloat(rawVal);
        if (isNaN(num)) return;
        var next = Math.round(num * 10) / 10;
        next = Math.max(5, Math.min(20, next));
        var nextMap = Object.assign({}, this.label103Config.customFontSizes || {});
        nextMap[guestId] = next;
        this.label103Config.customFontSizes = nextMap;
        this.saveLabel103Template();
      },

      autoShrinkLongNames() {
        var list = this.label103Guests();
        var nextMap = Object.assign({}, this.label103Config.customFontSizes || {});
        var changed = 0;
        list.forEach(function (g) {
          var len = (g.name || '').length;
          if (len >= 45) {
            nextMap[g.id] = 7;
            changed++;
          } else if (len >= 34) {
            nextMap[g.id] = 8;
            changed++;
          }
        });
        this.label103Config.customFontSizes = nextMap;
        this.saveLabel103Template();
        this.notify(
          changed > 0
            ? changed + ' nama panjang otomatis diperkecil fontnya.'
            : 'Tidak ada nama yang melebihi 34 karakter.',
          'success'
        );
      },

      resetLabel103Template() {
        var cfg = this.label103Config;
        cfg.align = 'left';
        cfg.nameSize = 'md';
        cfg.nameBold = true;
        cfg.topSize = 7;
        cfg.bottomSize = 7.5;
        cfg.topGap = 2;
        cfg.bottomGap = 2;
        cfg.cellPadY = 1.5;
        cfg.cellPadX = 1.5;
        cfg.fontFamily = 'DEFAULT';
        cfg.topMode = 'DEFAULT';
        cfg.topCustomText = 'Kepada Yth.';
        cfg.topField = 'jabatan';
        cfg.bottomMode = 'DATA';
        cfg.bottomCustomText = 'di Tempat';
        cfg.showJabatan = true;
        cfg.showSubgroup = false;
        cfg.showGroup = true;
        cfg.showKota = false;
        cfg.showAddress = false;
        cfg.showBorder = true;
        cfg.paperSize = 'A4';
        cfg.paperAlign = 'left';
        cfg.offsetX = 0;
        cfg.offsetY = 0;
        cfg.cellWidth = 64;
        cfg.cellHeight = 32;
        cfg.colGap = 3;
        cfg.rowGap = 2.5;
        cfg.topMargin = 4;
        cfg.leftMargin = 4;
        cfg.customFontSizes = {};
        this.saveLabel103Template();
        this.notify('Template & posisi Label 103 dikembalikan ke default.', 'success');
      },

      label103UniqueGroups() {
        var self = this;
        var sessionOrder = {};
        (this.sessions || []).forEach(function (ses, i) {
          sessionOrder[ses.id] = i;
        });
        var byKey = {};
        var list = [];
        (this.groups || []).forEach(function (grp) {
          var name = String(grp.name || '').trim();
          var key = self.normalize(name);
          if (!key) return;
          if (!byKey[key]) {
            byKey[key] = {
              key: key,
              name: name,
              ids: [],
              sessions: [],
              _sesSet: {},
            };
            list.push(byKey[key]);
          }
          byKey[key].ids.push(grp.id);
          if (grp.session && !byKey[key]._sesSet[grp.session]) {
            byKey[key]._sesSet[grp.session] = true;
            byKey[key].sessions.push(grp.session);
          }
        });
        list.forEach(function (item) {
          item.sessions.sort(function (a, b) {
            return (sessionOrder[a] != null ? sessionOrder[a] : 99) - (sessionOrder[b] != null ? sessionOrder[b] : 99);
          });
          delete item._sesSet;
        });
        return list;
      },

      label103FilteredGroups() {
        var list = this.label103UniqueGroups();
        var q = this.normalize((this.label103Config && this.label103Config.groupSearch) || '');
        if (!q) return list;
        var self = this;
        return list.filter(function (item) {
          var sesText = item.sessions.map(function (s) { return self.sessionLabel(s); }).join(' ');
          return self.normalize(item.name + ' ' + sesText).indexOf(q) !== -1;
        });
      },

      label103PassCommonFilters(g, ignoreDelivery) {
        var cfg = this.label103Config || {};
        if (cfg.groupInvitedOnly && !g.is_invited) return false;
        if (cfg.unprintedOnly && g.is_printed) return false;
        if (ignoreDelivery) return true;
        var df = cfg.deliveryFilter || 'ALL';
        if (df !== 'ALL') {
          var method = g.delivery_method || 'BELUM_DIATUR';
          var isSent = g.delivery_status === 'TERKIRIM';
          var isSet = isSent || method !== 'BELUM_DIATUR';
          var isInProcess = !isSent && method !== 'BELUM_DIATUR';
          if (df === 'UNSET' && isSet) return false;
          if (df === 'IN_PROCESS' && !isInProcess) return false;
          if (df === 'TERKIRIM' && !isSent) return false;
        }
        return true;
      },

      label103GuestCountForGroup(item) {
        if (!item || !Array.isArray(item.ids)) return 0;
        var self = this;
        var idSet = {};
        item.ids.forEach(function (id) { idSet[id] = true; });
        var count = 0;
        (this.guests || []).forEach(function (g) {
          if (!idSet[g.group_id]) return;
          if (!self.label103PassCommonFilters(g)) return;
          count++;
        });
        return count;
      },

      label103GuestCountForSubgroup(groupKey, subName) {
        var self = this;
        var idSet = {};
        this.label103ActiveGroupIdsForKey(groupKey).forEach(function (id) { idSet[id] = true; });
        var count = 0;
        (this.guests || []).forEach(function (g) {
          if (!idSet[g.group_id]) return;
          if ((g.subgroup || '').trim() !== subName) return;
          if (!self.label103PassCommonFilters(g)) return;
          count++;
        });
        return count;
      },

      label103GroupBadgeText(item) {
        if (!item || !Array.isArray(item.sessions) || item.sessions.length === 0) return '';
        if (item.sessions.length === 1) return this.sessionLabel(item.sessions[0]);
        return item.sessions.length + ' sesi';
      },

      label103IsGroupSelected(groupKey) {
        var arr = (this.label103Config && this.label103Config.selectedGroupNames) || [];
        return arr.indexOf(groupKey) !== -1;
      },

      label103ToggleGroup(groupKey) {
        var cfg = this.label103Config;
        var cur = Array.isArray(cfg.selectedGroupNames) ? cfg.selectedGroupNames.slice() : [];
        var idx = cur.indexOf(groupKey);
        if (idx === -1) {
          cur.push(groupKey);
        } else {
          cur.splice(idx, 1);
          if (cfg.selectedSubgroupsMap && cfg.selectedSubgroupsMap[groupKey]) {
            var nextMap = Object.assign({}, cfg.selectedSubgroupsMap);
            delete nextMap[groupKey];
            cfg.selectedSubgroupsMap = nextMap;
          }
        }
        cfg.selectedGroupNames = cur;
        this.resetLabel103Selection(true);
      },

      label103SetAllGroups(selectAll) {
        var cfg = this.label103Config;
        if (selectAll) {
          var q = this.normalize(cfg.groupSearch || '');
          if (q) {
            var map = {};
            (cfg.selectedGroupNames || []).forEach(function (k) { map[k] = true; });
            this.label103FilteredGroups().forEach(function (item) { map[item.key] = true; });
            cfg.selectedGroupNames = Object.keys(map);
          } else {
            cfg.selectedGroupNames = this.label103UniqueGroups().map(function (item) { return item.key; });
          }
        } else {
          var qClear = this.normalize(cfg.groupSearch || '');
          if (qClear) {
            var dropSet = {};
            this.label103FilteredGroups().forEach(function (item) { dropSet[item.key] = true; });
            cfg.selectedGroupNames = (cfg.selectedGroupNames || []).filter(function (k) { return !dropSet[k]; });
          } else {
            cfg.selectedGroupNames = [];
            cfg.selectedSubgroupsMap = {};
            cfg.selectedGroupSessions = null;
          }
        }
        this.resetLabel103Selection(true);
      },

      label103GroupSessionsAvailable() {
        var selSet = {};
        ((this.label103Config && this.label103Config.selectedGroupNames) || []).forEach(function (k) {
          selSet[k] = true;
        });
        var sesSet = {};
        this.label103UniqueGroups().forEach(function (item) {
          if (!selSet[item.key]) return;
          item.sessions.forEach(function (s) { sesSet[s] = true; });
        });
        return (this.sessions || []).filter(function (ses) {
          return sesSet[ses.id];
        });
      },

      label103IsGroupSessionChecked(sessionId) {
        var sel = this.label103Config && this.label103Config.selectedGroupSessions;
        if (!Array.isArray(sel)) return true;
        return sel.indexOf(sessionId) !== -1;
      },

      label103ToggleGroupSession(sessionId) {
        var cfg = this.label103Config;
        var availIds = this.label103GroupSessionsAvailable().map(function (s) { return s.id; });
        var cur = Array.isArray(cfg.selectedGroupSessions)
          ? cfg.selectedGroupSessions.slice()
          : availIds.slice();
        var idx = cur.indexOf(sessionId);
        if (idx === -1) cur.push(sessionId);
        else cur.splice(idx, 1);
        var allChecked = availIds.every(function (id) { return cur.indexOf(id) !== -1; });
        cfg.selectedGroupSessions = allChecked ? null : cur;
        this.resetLabel103Selection(true);
      },

      label103ActiveGroupIdsForKey(groupKey) {
        var self = this;
        var ids = [];
        (this.groups || []).forEach(function (grp) {
          if (self.normalize(grp.name || '') !== groupKey) return;
          if (!self.label103IsGroupSessionChecked(grp.session)) return;
          ids.push(grp.id);
        });
        return ids;
      },

      label103SubgroupsForGroup(groupKey) {
        if (!groupKey) return EMPTY_ARRAY;
        var idSet = {};
        this.label103ActiveGroupIdsForKey(groupKey).forEach(function (id) { idSet[id] = true; });
        var seen = {};
        var list = [];
        var hasEmpty = false;
        (this.guests || []).forEach(function (g) {
          if (!idSet[g.group_id]) return;
          var sub = (g.subgroup || '').trim();
          if (!sub) {
            hasEmpty = true;
            return;
          }
          if (seen[sub]) return;
          seen[sub] = true;
          list.push(sub);
        });
        if (list.length > 0 && hasEmpty) {
          list.push('');
        }
        return list;
      },

      label103SelectedGroupsWithSubgroups() {
        var self = this;
        var selSet = {};
        ((this.label103Config && this.label103Config.selectedGroupNames) || []).forEach(function (k) {
          selSet[k] = true;
        });
        return this.label103UniqueGroups().filter(function (item) {
          return selSet[item.key] && self.label103SubgroupsForGroup(item.key).length > 0;
        });
      },

      label103SubgroupsForSelectedGroup() {
        var gId = this.label103Config && this.label103Config.group_id;
        var grp = (this.groups || []).find(function (x) { return x.id === gId; });
        return grp ? this.label103SubgroupsForGroup(this.normalize(grp.name || '')) : EMPTY_ARRAY;
      },

      onLabel103GroupChange() {
        this.label103Config.subgroup = '';
        this.label103Config.selectedSubgroups = null;
        this.resetLabel103Selection(true);
      },

      label103IsSubgroupChecked(groupKey, subName) {
        var map = (this.label103Config && this.label103Config.selectedSubgroupsMap) || {};
        if (!Array.isArray(map[groupKey])) return true;
        return map[groupKey].indexOf(subName) !== -1;
      },

      label103SelectedSubgroupCount(groupKey) {
        var allSubs = this.label103SubgroupsForGroup(groupKey);
        var map = (this.label103Config && this.label103Config.selectedSubgroupsMap) || {};
        if (!Array.isArray(map[groupKey])) return allSubs.length;
        return allSubs.filter(function (s) { return map[groupKey].indexOf(s) !== -1; }).length;
      },

      label103ToggleSubgroup(groupKey, subName) {
        var cfg = this.label103Config;
        if (!cfg.selectedSubgroupsMap) cfg.selectedSubgroupsMap = {};
        var allSubs = this.label103SubgroupsForGroup(groupKey);
        var cur = Array.isArray(cfg.selectedSubgroupsMap[groupKey])
          ? cfg.selectedSubgroupsMap[groupKey].filter(function (s) { return allSubs.indexOf(s) !== -1; })
          : allSubs.slice();
        var idx = cur.indexOf(subName);
        if (idx === -1) cur.push(subName);
        else cur.splice(idx, 1);
        var nextMap = Object.assign({}, cfg.selectedSubgroupsMap);
        if (cur.length === allSubs.length) {
          delete nextMap[groupKey];
        } else {
          nextMap[groupKey] = cur;
        }
        cfg.selectedSubgroupsMap = nextMap;
        this.resetLabel103Selection(true);
      },

      label103SetAllSubgroups(groupKey, selectAll) {
        var cfg = this.label103Config;
        var nextMap = Object.assign({}, cfg.selectedSubgroupsMap || {});
        if (selectAll) {
          delete nextMap[groupKey];
        } else {
          nextMap[groupKey] = [];
        }
        cfg.selectedSubgroupsMap = nextMap;
        this.resetLabel103Selection(true);
      },

      label103SourceGuests(ignoreDelivery) {
        var cfg = this.label103Config || {};
        var src = cfg.source || 'SESSION_ALL';
        var self = this;
        var passCommon = function (g) {
          return self.label103PassCommonFilters(g, ignoreDelivery);
        };
        if (src === 'PRINT_BATCH') {
          var bNum = Number(cfg.printBatch || 0);
          if (!bNum) return EMPTY_ARRAY;
          return this.guests.filter(function (g) {
            return Boolean(g.is_printed) && Number(g.print_batch) === bNum;
          });
        }
        if (src === 'ALL_INVITED') {
          return this.guests.filter(passCommon);
        }
        if (src === 'ALL_UNPRINTED') {
          return this.guests.filter(function (g) {
            return Boolean(g.is_invited) && !g.is_printed;
          });
        }
        if (src === 'KIRIM_POS') {
          return this.distributionGuestsFor('KIRIM_POS').filter(passCommon);
        }
        if (src === 'GROUP') {
          var selNames = Array.isArray(cfg.selectedGroupNames) ? cfg.selectedGroupNames : [];
          if (selNames.length === 0) return EMPTY_ARRAY;
          var selNameSet = {};
          selNames.forEach(function (k) { selNameSet[k] = true; });
          var groupInfoMap = {};
          (this.groups || []).forEach(function (grp) {
            groupInfoMap[grp.id] = {
              key: self.normalize(grp.name || ''),
              session: grp.session,
            };
          });
          var subMap = cfg.selectedSubgroupsMap || {};
          return this.guests.filter(function (g) {
            var info = groupInfoMap[g.group_id];
            if (!info || !selNameSet[info.key]) return false;
            if (!self.label103IsGroupSessionChecked(info.session)) return false;
            var allowedSubs = subMap[info.key];
            if (Array.isArray(allowedSubs)) {
              var gSub = (g.subgroup || '').trim();
              if (allowedSubs.indexOf(gSub) === -1) return false;
            }
            return passCommon(g);
          });
        }
        var targetSession = src === 'SESSION_ALL' ? (cfg.session || self.activeSession) : self.activeSession;
        var sessionGroupIds = {};
        this.groups.forEach(function (grp) {
          if (grp.session === targetSession) {
            sessionGroupIds[grp.id] = true;
          }
        });
        return this.guests.filter(function (g) {
          if (!sessionGroupIds[g.group_id]) return false;
          if (src === 'INVITED_SESSION') return Boolean(g.is_invited);
          if (src === 'INVITED_UNPRINTED') return Boolean(g.is_invited) && !g.is_printed;
          return passCommon(g);
        });
      },

      label103HiddenByDeliveryCount() {
        var cfg = this.label103Config || {};
        if (cfg.source === 'PRINT_BATCH' || cfg.source === 'KIRIM_POS') return 0;
        if (cfg.deliveryFilter !== 'UNSET') return 0;
        var allMatch = this.label103SourceGuests(true);
        var visible = this.label103SourceGuests(false);
        return Math.max(0, allMatch.length - visible.length);
      },

      label103FilteredSourceGuests() {
        var list = this.label103SourceGuests();
        var q = this.normalize(this.label103Config.search || '');
        if (!q) return list;
        var self = this;
        return list.filter(function (g) {
          var hay =
            (g.name || '') +
            ' ' +
            (g.jabatan || '') +
            ' ' +
            (g.subgroup || '') +
            ' ' +
            self.groupNameForGuest(g);
          return self.normalize(hay).indexOf(q) !== -1;
        });
      },

      resetLabel103Selection(selectAll) {
        if (selectAll === false) {
          this.label103Config.selectedIds = [];
        } else {
          this.label103Config.selectedIds = this.label103SourceGuests().map(function (g) {
            return g.id;
          });
        }
        this.label103Config.previewPage = 0;
      },

      selectFilteredLabel103(selectAll) {
        var filtered = this.label103FilteredSourceGuests();
        var map = {};
        this.label103Config.selectedIds.forEach(function (id) {
          map[id] = true;
        });
        filtered.forEach(function (g) {
          if (selectAll) map[g.id] = true;
          else delete map[g.id];
        });
        this.label103Config.selectedIds = Object.keys(map);
        this.label103Config.previewPage = 0;
      },

      isLabel103GuestSelected(id) {
        return this.label103Config.selectedIds.indexOf(id) !== -1;
      },

      toggleLabel103Guest(id) {
        var idx = this.label103Config.selectedIds.indexOf(id);
        if (idx === -1) {
          this.label103Config.selectedIds.push(id);
        } else {
          this.label103Config.selectedIds.splice(idx, 1);
        }
        var totalPages = this.label103Pages().length;
        if (this.label103Config.previewPage >= totalPages) {
          this.label103Config.previewPage = Math.max(0, totalPages - 1);
        }
      },

      label103Guests() {
        var selectedMap = {};
        (this.label103Config.selectedIds || []).forEach(function (id) {
          selectedMap[id] = true;
        });
        return this.label103SourceGuests().filter(function (g) {
          return Boolean(selectedMap[g.id]);
        });
      },

      setLabel103PlacementMode(mode) {
        this.label103Config.placementMode = mode;
        this.label103Config.previewPage = 0;
        if (mode === 'MANUAL' && this.label103Config.manualSlots.length === 0) {
          var count = Math.min(this.label103Guests().length || 1, 12);
          var arr = [];
          for (var i = 1; i <= count; i++) arr.push(i);
          this.label103Config.manualSlots = arr;
        }
      },

      onLabel103SlotClick(pageIdx, slotNum) {
        if (pageIdx !== 0 && !(this.label103Config.placementMode === 'MANUAL' && this.label103Config.manualRepeatAllPages)) return;
        if (this.label103Config.placementMode === 'MANUAL') {
          var idx = this.label103Config.manualSlots.indexOf(slotNum);
          if (idx === -1) {
            this.label103Config.manualSlots.push(slotNum);
            this.label103Config.manualSlots.sort(function (a, b) {
              return a - b;
            });
          } else {
            this.label103Config.manualSlots.splice(idx, 1);
          }
        } else {
          this.label103Config.startSlot = slotNum;
        }
      },

      label103Pages() {
        var list = this.label103Guests();
        if (!list || list.length === 0) return EMPTY_ARRAY;
        var cfg = this.label103Config;

        if (cfg.placementMode === 'MANUAL') {
          var activeSlots = (cfg.manualSlots || [])
            .filter(function (n) {
              return n >= 1 && n <= 12;
            })
            .sort(function (a, b) {
              return a - b;
            });
          if (cfg.manualRepeatAllPages && activeSlots.length > 0) {
            var pagesRepeat = [];
            var cursor = 0;
            while (cursor < list.length) {
              var pageArr = [null, null, null, null, null, null, null, null, null, null, null, null];
              for (var r = 0; r < activeSlots.length && cursor < list.length; r++) {
                pageArr[activeSlots[r] - 1] = list[cursor];
                cursor++;
              }
              pagesRepeat.push(pageArr);
            }
            return pagesRepeat;
          }
          var firstPage = [null, null, null, null, null, null, null, null, null, null, null, null];
          var usedCount = 0;
          for (var s = 0; s < activeSlots.length && usedCount < list.length; s++) {
            firstPage[activeSlots[s] - 1] = list[usedCount];
            usedCount++;
          }
          var pagesManual = [firstPage];
          for (var p = usedCount; p < list.length; p += 12) {
            var chunk = list.slice(p, p + 12);
            while (chunk.length < 12) chunk.push(null);
            pagesManual.push(chunk);
          }
          return pagesManual;
        }

        var startSlot = parseInt(cfg.startSlot, 10) || 1;
        if (startSlot < 1) startSlot = 1;
        if (startSlot > 12) startSlot = 12;
        var slots = [];
        for (var k = 1; k < startSlot; k++) {
          slots.push(null);
        }
        for (var i = 0; i < list.length; i++) {
          slots.push(list[i]);
        }
        var pages = [];
        for (var q = 0; q < slots.length; q += 12) {
          var ch = slots.slice(q, q + 12);
          while (ch.length < 12) {
            ch.push(null);
          }
          pages.push(ch);
        }
        return pages;
      },

      label103PrintablePages() {
        var mode = this.label103Config.printMode || 'ALL';
        if (mode === 'CALIBRATION') {
          var cal = [];
          for (var i = 1; i <= 12; i++) {
            cal.push({ _calibration: true, slotNum: i });
          }
          return [cal];
        }
        var pages = this.label103Pages();
        if (mode === 'CURRENT_PAGE') {
          var pIdx = this.label103Config.previewPage || 0;
          return pages[pIdx] ? [pages[pIdx]] : [];
        }
        return pages;
      },

      printLabel103(mode) {
        var printMode = mode || 'ALL';
        this.label103Config.printMode = printMode;

        var targetPages = this.label103PrintablePages();
        if (printMode !== 'CALIBRATION' && (!targetPages || targetPages.length === 0)) {
          this.notify('Centang minimal 1 tamu yang ingin dicetak.', 'error');
          return;
        }
        if (
          printMode !== 'CALIBRATION' &&
          this.label103Config.placementMode === 'MANUAL' &&
          this.label103Config.manualSlots.length === 0
        ) {
          this.notify('Klik minimal 1 kotak di preview untuk menempatkan label.', 'error');
          return;
        }
        var self = this;
        var styleEl = document.getElementById('label103-page-style');
        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = 'label103-page-style';
          document.head.appendChild(styleEl);
        }
        if (this.label103Config.paperSize === 'A4') {
          styleEl.textContent = '@media print { @page { size: A4 portrait; margin: 0; } }';
        } else {
          var cfg = this.label103Config;
          var cw = parseFloat(cfg.cellWidth) || 64;
          var ch = parseFloat(cfg.cellHeight) || 32;
          var cg = cfg.colGap !== undefined && cfg.colGap !== '' ? parseFloat(cfg.colGap) : 3;
          var rg = cfg.rowGap !== undefined && cfg.rowGap !== '' ? parseFloat(cfg.rowGap) : 2.5;
          var pageW = Math.round((3 * cw + 2 * cg + 8) * 10) / 10;
          var pageH = Math.round((4 * ch + 3 * rg + 8) * 10) / 10;
          styleEl.textContent = '@media print { @page { size: ' + pageW + 'mm ' + pageH + 'mm; margin: 0; } }';
        }
        var printedIds = [];
        if (printMode !== 'CALIBRATION') {
          targetPages.forEach(function (pg) {
            pg.forEach(function (g) {
              if (g && g.id) printedIds.push(g.id);
            });
          });
        }
        var isReprintBatch = this.label103Config.source === 'PRINT_BATCH';
        var shouldMarkPrinted =
          printMode !== 'CALIBRATION' && !isReprintBatch && Boolean(this.label103Config.autoMarkPrinted);
        this.printingLabel103 = true;
        this.$nextTick(function () {
          setTimeout(function () {
            global.print();
            setTimeout(async function () {
              self.printingLabel103 = false;
              self.label103Config.printMode = 'ALL';
              if (styleEl) styleEl.textContent = '';
              if (shouldMarkPrinted && printedIds.length > 0 && typeof api.bulkUpdateGuestPrinted === 'function') {
                try {
                  var batchNum = self.nextPrintBatchNumber();
                  var bulkRes = await api.bulkUpdateGuestPrinted(printedIds, true, batchNum);
                  var updatedList = (bulkRes && Array.isArray(bulkRes.guests)) ? bulkRes.guests : [];
                  if (updatedList.length > 0) {
                    var updatedById = {};
                    updatedList.forEach(function (u) {
                      updatedById[u.id] = u;
                    });
                    self.guests = self.guests.map(function (g) {
                      return updatedById[g.id] ? updatedById[g.id] : g;
                    });
                    self.notify(updatedList.length + ' tamu ditandai Tercetak (Kloter #' + batchNum + ').', 'success');
                  } else {
                    self.notify('Gagal menyimpan status tercetak ke database (0 tamu diperbarui).', 'error');
                  }
                } catch (err) {
                  self.notify(err.message || 'Gagal menandai status tercetak.', 'error');
                }
              }
            }, 300);
          }, 120);
        });
      },
    };
  };
})(window);
