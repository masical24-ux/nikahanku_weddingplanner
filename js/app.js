/**
 * NikahanKu — Main Application Shell, Auth + Gmail OTP Flow,
 * Responsive Navigation (Desktop Sidebar, Tablet Drawer, Mobile Bottom Nav + Lainnya)
 * & Notification Center (#40)
 */

(function () {
  var Api = window.NikahanApi;
  var UI = window.NikahanUI;
  var currentRoute = 'dashboard';
  var authMode = 'login'; // login | register | otp | reset

  var NAV_GROUPS = [
    {
      label: '1. Persiapan Utama',
      items: [
        { id: 'dashboard', title: 'Dashboard', sub: 'Ringkasan persiapan & countdown', icon: 'dashboard' },
        { id: 'profile', title: 'Wedding Profile', sub: 'Identitas pengantin, tanggal & konsep', icon: 'heart' },
        { id: 'checklist', title: 'Wedding Checklist', sub: 'Tugas persiapan & auto-checklist', icon: 'checklist' },
        { id: 'budget', title: 'Wedding Budget', sub: 'Rencana anggaran & estimasi', icon: 'wallet' },
        { id: 'vendors', title: 'Vendor Management', sub: 'Kontak vendor, paket & status', icon: 'spark' },
        { id: 'guests', title: 'Guest & RSVP', sub: 'Daftar tamu, QR Code & konfirmasi', icon: 'users' },
        { id: 'calendar', title: 'Calendar & Timeline', sub: 'Jadwal kegiatan & tahapan H-', icon: 'calendar' },
        { id: 'documents', title: 'Wedding Documents', sub: 'Checklist dokumen & persyaratan KUA', icon: 'doc' }
      ]
    },
    {
      label: '2. Kebutuhan & Acara',
      items: [
        { id: 'logistics', title: 'Perlengkapan & Acara', sub: 'Attire, Dekor, Catering, Souvenir, Angpao, Foto, Packing', icon: 'box' }
      ]
    },
    {
      label: '3. Keuangan',
      items: [
        { id: 'finance', title: 'Pengelolaan Keuangan', sub: 'Transaksi, Tagihan Vendor, Keluarga & Laporan', icon: 'wallet' }
      ]
    },
    {
      label: '4 & 5. Hari-H & Pasca',
      items: [
        { id: 'weddingDay', title: 'Pelaksanaan Hari-H', sub: 'Live QR Check-in, Rundown, Darurat & Koordinator', icon: 'qr' },
        { id: 'postWedding', title: 'Pasca-Pernikahan', sub: 'Post-Wedding, Thank You, Arsip & Final Recap', icon: 'clock' }
      ]
    },
    {
      label: '6 & 7. Sistem & Keamanan',
      items: [
        { id: 'reports', title: 'Laporan & Otomatisasi', sub: 'Export PDF/Excel, Reminder, Backup & Audit Log', icon: 'download' },
        { id: 'settings', title: 'Pengaturan & Keamanan', sub: 'User, Role, Settings & Session Management', icon: 'shield', roleOnly: 'PASANGAN' }
      ]
    }
  ];

  function initStaticIcons() {
    document.getElementById('authBrandIcon').innerHTML = UI.svgIcon('heart', 20);
    document.getElementById('sidebarBrandIcon').innerHTML = UI.svgIcon('heart', 18);
    document.getElementById('btnCloseSidebar').innerHTML = UI.svgIcon('close', 18);
    document.getElementById('btnToggleDrawer').innerHTML = UI.svgIcon('menu', 18);
    document.getElementById('btnGlobalRefresh').innerHTML = UI.svgIcon('refresh', 17);
    document.getElementById('btnOpenNotif').insertAdjacentHTML('afterbegin', UI.svgIcon('bell', 17));
    document.getElementById('btnModalClose').innerHTML = UI.svgIcon('close', 18);
    document.getElementById('btnCloseNotif').innerHTML = UI.svgIcon('close', 18);
  }

  window.onNikahanUnauthorized = function (msg) {
    UI.toast(msg || 'Sesi berakhir. Silakan login kembali.', 'error');
    showAuthShell();
  };

  window.updateShellBranding = function (appName, profile, countdownLabel, unreadCount) {
    var name = appName || 'NikahanKu';
    document.title = name + ' — Wedding Planner';
    document.getElementById('sidebarAppName').textContent = name;
    document.getElementById('authAppTitle').textContent = name;
    if (profile) {
      document.getElementById('sidebarCoupleLabel').textContent = (profile.pria || '') + ' & ' + (profile.wanita || '');
    }
    if (countdownLabel) {
      document.getElementById('topbarCountdownText').textContent = countdownLabel;
    }
    var badge = document.getElementById('notifBadge');
    if (unreadCount && unreadCount > 0) {
      badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  };

  /* ========================================================================
   * AUTH & SERVER URL SETUP FLOW
   * ====================================================================== */
  function showAuthShell(pendingUserOrEmail) {
    if (window.stopActiveScanner) window.stopActiveScanner();
    document.getElementById('mainShell').classList.add('hidden');
    document.getElementById('authShell').classList.remove('hidden');
    renderAuthView(pendingUserOrEmail || '');
  }

  function renderAuthView(prefillUser) {
    var container = document.getElementById('authContent');
    var gasUrl = Api.getGasUrl();

    if (!gasUrl) {
      container.innerHTML = '<form id="gasUrlForm">' +
        '<p class="muted-text" style="margin-bottom:12px;">Langkah pertama: masukkan URL Web App Google Apps Script (<code>/exec</code>) yang sudah Anda deploy untuk menghubungkan aplikasi ke Google Sheets Anda.</p>' +
        '<div class="form-group"><label class="form-label">URL Web App Google Apps Script *</label>' +
        '<input class="form-control" id="inpGasUrl" required placeholder="https://script.google.com/macros/s/.../exec"></div>' +
        '<div class="row-actions" style="justify-content:space-between;margin-top:8px;">' +
        '<button type="button" class="btn btn-secondary" id="btnTestGasUrl">Tes Koneksi</button>' +
        '<button type="submit" class="btn btn-primary" id="btnConnectGas">Hubungkan Server</button>' +
        '</div>' +
        '<p id="gasTestStatus" class="muted-text" style="margin-top:10px;"></p>' +
        '</form>';
      document.getElementById('btnTestGasUrl').addEventListener('click', function () {
        var val = document.getElementById('inpGasUrl').value.trim();
        var btn = document.getElementById('btnTestGasUrl');
        var st = document.getElementById('gasTestStatus');
        UI.setButtonLoading(btn, true, 'Menguji...', 'Tes Koneksi');
        Api.testConnection(val).then(function (r) {
          st.textContent = 'Terhubung ke ' + (r.app || 'NikahanKu API') + ' (Server: ' + (r.serverTime || 'OK') + ')';
          UI.toast('Koneksi ke server GAS berhasil!', 'success');
        }).catch(function (e) {
          st.textContent = 'Gagal: ' + e.message;
          UI.toast(e.message, 'error');
        }).finally(function () {
          UI.setButtonLoading(btn, false, 'Menguji...', 'Tes Koneksi');
        });
      });
      document.getElementById('gasUrlForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var val = document.getElementById('inpGasUrl').value.trim();
        if (val.indexOf('https://script.google.com/') !== 0) {
          UI.toast('Pastikan URL diawali https://script.google.com/...', 'error');
          return;
        }
        Api.setGasUrl(val);
        renderAuthView('');
      });
      return;
    }

    var tabsHtml = '<div class="auth-tabs">' +
      '<button type="button" class="auth-tab-btn ' + (authMode === 'login' ? 'active' : '') + '" data-amode="login">Masuk</button>' +
      '<button type="button" class="auth-tab-btn ' + (authMode === 'register' ? 'active' : '') + '" data-amode="register">Daftar Akun</button>' +
      '<button type="button" class="auth-tab-btn ' + (authMode === 'reset' ? 'active' : '') + '" data-amode="reset">Lupa PIN</button>' +
      '</div>';

    var bodyHtml = '';
    if (authMode === 'login') {
      var shortGas = gasUrl.length > 46 ? gasUrl.slice(0, 32) + '...' + gasUrl.slice(-12) : gasUrl;
      bodyHtml = '<form id="loginForm">' +
        '<div class="form-group"><label class="form-label">Username atau Gmail *</label><input class="form-control" id="lgUser" required value="' + UI.escHtml(prefillUser) + '"></div>' +
        '<div class="form-group"><label class="form-label">PIN / Password *</label><input type="password" class="form-control" id="lgPass" required></div>' +
        '<button type="submit" class="btn btn-primary btn-full" id="btnLogin">Masuk ke Aplikasi</button>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;margin-top:12px;">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="btnGoOtp">Verifikasi OTP</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="btnPingServer">Tes Koneksi</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="btnCopyShareLink">Link Multi-Device</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="btnChangeGasUrl">Ubah URL Server</button>' +
        '</div>' +
        '<p class="muted-text" style="margin-top:10px;word-break:break-all;">Server aktif: <span class="num-tabular">' + UI.escHtml(shortGas) + '</span></p>' +
        '</form>';
    } else if (authMode === 'register') {
      bodyHtml = '<form id="regForm">' +
        '<div class="form-group"><label class="form-label">Nama Lengkap *</label><input class="form-control" id="rgNama" required></div>' +
        '<div class="form-group"><label class="form-label">Username *</label><input class="form-control" id="rgUser" required placeholder="huruf kecil tanpa spasi"></div>' +
        '<div class="form-group"><label class="form-label">Alamat Gmail Pribadi (Untuk OTP) *</label><input type="email" class="form-control" id="rgGmail" required placeholder="nama@gmail.com"></div>' +
        '<div class="form-group"><label class="form-label">Peran</label><select class="form-control" id="rgRole"><option value="PASANGAN">Pasangan (Admin)</option><option value="KELUARGA">Keluarga</option><option value="WO">WO / Panitia</option></select><span class="muted-text">Pendaftar pertama otomatis menjadi Admin Pasangan.</span></div>' +
        '<div class="form-group"><label class="form-label">PIN / Password (Min. 6 karakter) *</label><input type="password" minlength="6" class="form-control" id="rgPass" required></div>' +
        '<button type="submit" class="btn btn-primary btn-full" id="btnRegister">Daftar &amp; Kirim OTP ke Gmail</button>' +
        '</form>';
    } else if (authMode === 'otp') {
      bodyHtml = '<form id="otpForm">' +
        '<p class="muted-text" style="margin-bottom:10px;">Masukkan kode OTP 6 digit yang dikirim ke Gmail pribadi Anda.</p>' +
        '<div class="form-group"><label class="form-label">Username atau Gmail *</label><input class="form-control" id="otpUser" required value="' + UI.escHtml(prefillUser) + '"></div>' +
        '<div class="form-group"><label class="form-label">Kode OTP 6 Digit *</label><input class="form-control num-tabular" id="otpCode" maxlength="6" required placeholder="123456"></div>' +
        '<div class="row-actions" style="justify-content:space-between;">' +
        '<button type="button" class="btn btn-ghost" id="btnResendOtp">Kirim Ulang OTP</button>' +
        '<button type="submit" class="btn btn-primary" id="btnVerifyOtp">Verifikasi Akun</button>' +
        '</div></form>';
    } else {
      bodyHtml = '<form id="resetReqForm">' +
        '<div class="form-group"><label class="form-label">Username atau Gmail Terdaftar *</label><div style="display:flex;gap:8px;"><input class="form-control" id="rsUser" required value="' + UI.escHtml(prefillUser) + '"><button type="submit" class="btn btn-secondary" id="btnReqReset">Kirim OTP</button></div></div></form>' +
        '<form id="resetConfForm" style="margin-top:12px;border-top:1px solid #E6DFD5;padding-top:12px;">' +
        '<div class="form-group"><label class="form-label">Kode OTP dari Gmail *</label><input class="form-control num-tabular" id="rsOtp" maxlength="6" required></div>' +
        '<div class="form-group"><label class="form-label">PIN / Password Baru (Min. 6 karakter) *</label><input type="password" minlength="6" class="form-control" id="rsPass" required></div>' +
        '<button type="submit" class="btn btn-primary btn-full" id="btnConfReset">Simpan PIN Baru</button>' +
        '</form>';
    }

    container.innerHTML = tabsHtml + bodyHtml;

    container.querySelectorAll('[data-amode]').forEach(function (b) {
      b.addEventListener('click', function () {
        authMode = b.getAttribute('data-amode');
        renderAuthView(prefillUser);
      });
    });

    if (authMode === 'login') {
      document.getElementById('btnGoOtp').addEventListener('click', function () {
        authMode = 'otp';
        renderAuthView(document.getElementById('lgUser').value.trim());
      });
      document.getElementById('btnPingServer').addEventListener('click', function () {
        var btn = document.getElementById('btnPingServer');
        UI.setButtonLoading(btn, true, 'Menguji...', 'Tes Koneksi');
        Api.testConnection().then(function (r) {
          UI.toast('Server terhubung (' + (r.app || 'NikahanKu API') + ')', 'success');
        }).catch(function (e) {
          UI.toast(e.message, 'error');
        }).finally(function () {
          UI.setButtonLoading(btn, false, 'Menguji...', 'Tes Koneksi');
        });
      });
      document.getElementById('btnCopyShareLink').addEventListener('click', function () {
        var shareUrl = Api.buildShareLink();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(function () {
            UI.toast('Link multi-device disalin! Buka link ini di HP/perangkat lain.', 'success');
          }).catch(function () {
            UI.openModal('Link Akses Multi-Device', '<p class="muted-text">Salin dan buka link ini di perangkat lain agar langsung terhubung ke server yang sama:</p><input class="form-control" readonly value="' + UI.escHtml(shareUrl) + '">');
          });
        } else {
          UI.openModal('Link Akses Multi-Device', '<p class="muted-text">Salin dan buka link ini di perangkat lain agar langsung terhubung ke server yang sama:</p><input class="form-control" readonly value="' + UI.escHtml(shareUrl) + '">');
        }
      });
      document.getElementById('btnChangeGasUrl').addEventListener('click', function () {
        Api.setGasUrl('');
        renderAuthView('');
      });
      document.getElementById('loginForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnLogin');
        UI.setButtonLoading(btn, true, 'Memeriksa...', 'Masuk ke Aplikasi');
        Api.call('auth.login', {
          username: document.getElementById('lgUser').value.trim(),
          password: document.getElementById('lgPass').value,
          deviceInfo: navigator.userAgent.slice(0, 48)
        }).then(function (res) {
          Api.setSession(res.sessionToken, res.user);
          Api.invalidateAllCache();
          UI.toast('Selamat datang, ' + res.user.namaLengkap + '!', 'success');
          showMainShell();
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Memeriksa...', 'Masuk ke Aplikasi'); });
      });
    } else if (authMode === 'register') {
      document.getElementById('regForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnRegister');
        var uname = document.getElementById('rgUser').value.trim();
        UI.setButtonLoading(btn, true, 'Mendaftarkan...', 'Daftar & Kirim OTP ke Gmail');
        Api.call('auth.register', {
          namaLengkap: document.getElementById('rgNama').value.trim(),
          username: uname,
          gmail: document.getElementById('rgGmail').value.trim(),
          role: document.getElementById('rgRole').value,
          password: document.getElementById('rgPass').value
        }).then(function (res) {
          UI.toast(res.message, 'success');
          authMode = 'otp';
          renderAuthView(res.username || uname);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Mendaftarkan...', 'Daftar & Kirim OTP ke Gmail'); });
      });
    } else if (authMode === 'otp') {
      document.getElementById('btnResendOtp').addEventListener('click', function () {
        var btn = document.getElementById('btnResendOtp');
        UI.setButtonLoading(btn, true, 'Mengirim...', 'Kirim Ulang OTP');
        Api.call('auth.resendOtp', { usernameOrGmail: document.getElementById('otpUser').value.trim() })
          .then(function (r) { UI.toast(r.message, 'success'); })
          .catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Mengirim...', 'Kirim Ulang OTP'); });
      });
      document.getElementById('otpForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnVerifyOtp');
        var uVal = document.getElementById('otpUser').value.trim();
        UI.setButtonLoading(btn, true, 'Memverifikasi...', 'Verifikasi Akun');
        Api.call('auth.verifyOtp', {
          usernameOrGmail: uVal,
          otp: document.getElementById('otpCode').value.trim()
        }).then(function (r) {
          UI.toast(r.message, 'success');
          authMode = 'login';
          renderAuthView(uVal);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Memverifikasi...', 'Verifikasi Akun'); });
      });
    } else {
      document.getElementById('resetReqForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnReqReset');
        UI.setButtonLoading(btn, true, 'Mengirim...', 'Kirim OTP');
        Api.call('auth.requestReset', { usernameOrGmail: document.getElementById('rsUser').value.trim() })
          .then(function (r) { UI.toast(r.message, 'success'); })
          .catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Mengirim...', 'Kirim OTP'); });
      });
      document.getElementById('resetConfForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnConfReset');
        var uVal = document.getElementById('rsUser').value.trim();
        UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan PIN Baru');
        Api.call('auth.confirmReset', {
          usernameOrGmail: uVal,
          otp: document.getElementById('rsOtp').value.trim(),
          newPassword: document.getElementById('rsPass').value
        }).then(function (r) {
          UI.toast(r.message, 'success');
          authMode = 'login';
          renderAuthView(uVal);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan PIN Baru'); });
      });
    }
  }

  /* ========================================================================
   * MAIN WORKSPACE SHELL & NAVIGATION
   * ====================================================================== */
  function showMainShell() {
    var user = Api.getSavedUser();
    if (!user || !Api.getSessionToken()) {
      showAuthShell();
      return;
    }
    document.getElementById('authShell').classList.add('hidden');
    document.getElementById('mainShell').classList.remove('hidden');

    document.getElementById('sidebarUserName').textContent = user.namaLengkap || user.username;
    document.getElementById('sidebarUserRole').textContent = user.role;
    document.getElementById('sidebarUserAvatar').textContent = (user.namaLengkap || user.username || 'N').charAt(0).toUpperCase();

    buildNavigation(user);
    navigateTo(currentRoute, false);
  }

  function buildNavigation(user) {
    var navHtml = '';
    for (var g = 0; g < NAV_GROUPS.length; g++) {
      var grp = NAV_GROUPS[g];
      var visibleItems = grp.items.filter(function (it) {
        return !it.roleOnly || it.roleOnly === user.role;
      });
      if (!visibleItems.length) continue;
      navHtml += '<div class="nav-group-label">' + UI.escHtml(grp.label) + '</div>';
      for (var i = 0; i < visibleItems.length; i++) {
        var it = visibleItems[i];
        navHtml += '<button type="button" class="nav-item" data-route="' + it.id + '">' + UI.svgIcon(it.icon, 16) + '<span>' + UI.escHtml(it.title) + '</span></button>';
      }
    }
    var sidebarNav = document.getElementById('sidebarNav');
    sidebarNav.innerHTML = navHtml;
    sidebarNav.querySelectorAll('[data-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDrawer();
        navigateTo(btn.getAttribute('data-route'), false);
      });
    });

    // Mobile Bottom Nav (4 primary routes + 1 "Lainnya" drawer trigger on the right)
    var bottomItems = [
      { id: 'dashboard', label: 'Beranda', icon: 'dashboard' },
      { id: 'checklist', label: 'Checklist', icon: 'checklist' },
      { id: 'finance', label: 'Keuangan', icon: 'wallet' },
      { id: 'weddingDay', label: 'Hari-H', icon: 'qr' }
    ];
    var bHtml = '';
    for (var b = 0; b < bottomItems.length; b++) {
      bHtml += '<button type="button" class="bottom-nav-btn" data-broute="' + bottomItems[b].id + '">' + UI.svgIcon(bottomItems[b].icon, 18) + '<span>' + bottomItems[b].label + '</span></button>';
    }
    bHtml += '<button type="button" class="bottom-nav-btn" id="btnMobileMore">' + UI.svgIcon('more', 18) + '<span>Lainnya</span></button>';

    var bNav = document.getElementById('mobileBottomNav');
    bNav.innerHTML = bHtml;
    bNav.querySelectorAll('[data-broute]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigateTo(btn.getAttribute('data-broute'), false);
      });
    });
    document.getElementById('btnMobileMore').addEventListener('click', openDrawer);
  }

  function findRouteMeta(routeId) {
    for (var g = 0; g < NAV_GROUPS.length; g++) {
      for (var i = 0; i < NAV_GROUPS[g].items.length; i++) {
        if (NAV_GROUPS[g].items[i].id === routeId) return NAV_GROUPS[g].items[i];
      }
    }
    return NAV_GROUPS[0].items[0];
  }

  function navigateTo(routeId, forceRefresh) {
    if (window.stopActiveScanner) window.stopActiveScanner();
    currentRoute = routeId || 'dashboard';
    var meta = findRouteMeta(currentRoute);
    document.getElementById('pageTitle').textContent = meta.title;
    document.getElementById('pageSubtitle').textContent = meta.sub;

    document.querySelectorAll('[data-route]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-route') === currentRoute);
    });
    document.querySelectorAll('[data-broute]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-broute') === currentRoute);
    });

    var container = document.getElementById('viewContainer');
    switch (currentRoute) {
      case 'dashboard': window.NikahanViewsCore.renderDashboard(container, forceRefresh); break;
      case 'profile': window.NikahanViewsCore.renderProfile(container, forceRefresh); break;
      case 'checklist': window.NikahanViewsCore.renderChecklist(container, forceRefresh); break;
      case 'budget': window.NikahanViewsCore.renderBudget(container, forceRefresh); break;
      case 'vendors': window.NikahanViewsCore.renderVendors(container, forceRefresh); break;
      case 'guests': window.NikahanViewsCore.renderGuests(container, forceRefresh); break;
      case 'calendar': window.NikahanViewsCore.renderCalendarTimeline(container, forceRefresh); break;
      case 'documents': window.NikahanViewsCore.renderDocuments(container, forceRefresh); break;
      case 'logistics': window.NikahanViewsLogistics.renderLogistics(container, forceRefresh); break;
      case 'finance': window.NikahanViewsFinance.renderFinance(container, forceRefresh); break;
      case 'weddingDay': window.NikahanViewsDay.renderWeddingDay(container, forceRefresh); break;
      case 'postWedding': window.NikahanViewsDay.renderPostWedding(container, forceRefresh); break;
      case 'reports': window.NikahanViewsAdmin.renderAutomationReports(container, forceRefresh); break;
      case 'settings': window.NikahanViewsAdmin.renderSettingsSecurity(container, forceRefresh); break;
      default: window.NikahanViewsCore.renderDashboard(container, forceRefresh);
    }
  }
  window.navigateTo = navigateTo;

  function openDrawer() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('drawerBackdrop').classList.remove('hidden');
  }

  function closeDrawer() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('drawerBackdrop').classList.add('hidden');
  }

  /* ========================================================================
   * NOTIFICATION CENTER (#40)
   * ====================================================================== */
  function openNotifDrawer() {
    document.getElementById('notifDrawer').classList.remove('hidden');
    loadNotifications();
  }

  function closeNotifDrawer() {
    document.getElementById('notifDrawer').classList.add('hidden');
  }

  function loadNotifications() {
    var listEl = document.getElementById('notifList');
    listEl.innerHTML = '<p class="muted-text">Memuat notifikasi...</p>';
    Api.call('notifications.list', {}).then(function (res) {
      if (!res.rows.length) {
        listEl.innerHTML = '<div class="empty-state">Tidak ada notifikasi.</div>';
        return;
      }
      var unread = 0;
      var html = '';
      for (var i = 0; i < res.rows.length; i++) {
        var n = res.rows[i];
        var isRead = n[6] === 'TRUE';
        if (!isRead) unread++;
        html += '<div class="notif-card ' + (isRead ? '' : 'unread') + '">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">' +
          '<span class="' + UI.badgeClass(n[3]) + '">' + UI.escHtml(n[3]) + '</span>' +
          '<span class="muted-text num-tabular">' + UI.escHtml(n[7]) + '</span></div>' +
          '<div style="font-weight:700;margin-top:6px;">' + UI.escHtml(n[1]) + '</div>' +
          '<div class="muted-text" style="margin-top:2px;">' + UI.escHtml(n[2]) + '</div>' +
          (!isRead ? '<button type="button" class="btn btn-ghost btn-sm" style="margin-top:8px;" data-nread="' + UI.escHtml(n[0]) + '">Tandai Dibaca</button>' : '') +
          '</div>';
      }
      listEl.innerHTML = html;
      window.updateShellBranding(null, null, null, unread);

      listEl.querySelectorAll('[data-nread]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Api.call('notifications.markRead', { id: btn.getAttribute('data-nread') }).then(function () {
            loadNotifications();
          });
        });
      });
    }).catch(function (e) {
      listEl.innerHTML = '<p class="muted-text">' + UI.escHtml(e.message) + '</p>';
    });
  }

  /* ========================================================================
   * BOOTSTRAP & EVENT WIRING
   * ====================================================================== */
  document.addEventListener('DOMContentLoaded', function () {
    initStaticIcons();

    // Auto-configure GAS URL when opened via shared ?gas=https://script.google.com/.../exec link
    try {
      var params = new URLSearchParams(window.location.search);
      var gasParam = params.get('gas');
      if (gasParam && gasParam.indexOf('https://script.google.com/') === 0) {
        Api.setGasUrl(gasParam.trim());
        params.delete('gas');
        var cleanSearch = params.toString();
        var cleanUrl = window.location.pathname + (cleanSearch ? '?' + cleanSearch : '') + window.location.hash;
        window.history.replaceState({}, document.title, cleanUrl);
        UI.toast('Server GAS otomatis terhubung dari link undangan.', 'success');
      }
    } catch (e) {}

    document.getElementById('btnToggleDrawer').addEventListener('click', openDrawer);
    document.getElementById('btnCloseSidebar').addEventListener('click', closeDrawer);
    document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);
    document.getElementById('btnModalClose').addEventListener('click', UI.closeModal);
    document.getElementById('btnOpenNotif').addEventListener('click', openNotifDrawer);
    document.getElementById('btnCloseNotif').addEventListener('click', closeNotifDrawer);

    document.getElementById('btnGlobalRefresh').addEventListener('click', function () {
      Api.invalidateAllCache();
      UI.toast('Menyinkronkan data terbaru dari Google Sheets...', '');
      navigateTo(currentRoute, true);
    });

    document.getElementById('btnMarkAllNotif').addEventListener('click', function () {
      Api.call('notifications.markRead', { id: 'ALL' }).then(function () {
        loadNotifications();
        UI.toast('Semua notifikasi ditandai dibaca.', 'success');
      });
    });

    document.getElementById('btnRunReminderNow').addEventListener('click', function () {
      var b = document.getElementById('btnRunReminderNow');
      UI.setButtonLoading(b, true, 'Memindai...', 'Cek Pengingat');
      Api.call('notifications.runReminder', {}).then(function (r) {
        loadNotifications();
        UI.toast('Selesai: ' + r.totalAlerts + ' pengingat aktif.', 'success');
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(b, false, 'Memindai...', 'Cek Pengingat'); });
    });

    document.getElementById('btnSidebarLogout').addEventListener('click', function () {
      UI.confirmDialog('Keluar Sesi', 'Apakah Anda yakin ingin keluar dari aplikasi?', function () {
        Api.call('auth.logout', { sessionToken: Api.getSessionToken() }).catch(function () {})
          .finally(function () {
            Api.clearSession();
            showAuthShell();
          });
      });
    });

    if (Api.getGasUrl() && Api.getSessionToken() && Api.getSavedUser()) {
      showMainShell();
    } else {
      showAuthShell();
    }
  });
})();
