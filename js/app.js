/**
 * NikahanKu — Main Application Shell, Auth + Animated 6-Digit Gmail OTP Flow,
 * Collapsible Sidebar + Quick Search, 1-Hour Auto-Logout Watchdog,
 * Fast Dashboard Hydration + Background Preload & Notification Center (#40)
 */

(function () {
  var Api = window.NikahanApi;
  var UI = window.NikahanUI;
  var currentRoute = 'dashboard';
  var authMode = 'login'; // login | register | otp | reset
  var otpCountdownTimer = null;
  var otpResendLeft = 0;

  // Security: 1-Hour (3,600,000 ms) Idle & Session Expiry Watchdog
  var SESSION_MAX_IDLE_MS = 60 * 60 * 1000;
  var lastActivityMs = Date.now();
  var securityWatchdogId = null;
  var LS_SIDEBAR_COLLAPSED = 'nikahanku_sidebar_collapsed';

  var NAV_GROUPS = [
    {
      label: '1. Persiapan Utama',
      items: [
        { id: 'dashboard', title: 'Dashboard', sub: 'Ringkasan persiapan & countdown', icon: 'dashboard' },
        { id: 'profile', title: 'Wedding Profile', sub: 'Identitas pengantin, tanggal & konsep', icon: 'rings' },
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
    document.getElementById('authBrandIcon').innerHTML = UI.svgIcon('doveRings', 36);
    document.getElementById('sidebarBrandIcon').innerHTML = UI.svgIcon('doveRings', 34);
    document.getElementById('btnCloseSidebar').innerHTML = UI.svgIcon('close', 18);
    document.getElementById('btnToggleDrawer').innerHTML = UI.svgIcon('menu', 18);
    document.getElementById('btnGlobalRefresh').innerHTML = UI.svgIcon('refresh', 17);
    document.getElementById('btnOpenNotif').insertAdjacentHTML('afterbegin', UI.svgIcon('bell', 17));
    document.getElementById('btnModalClose').innerHTML = UI.svgIcon('close', 18);
    document.getElementById('btnCloseNotif').innerHTML = UI.svgIcon('close', 18);
    document.getElementById('sidebarSearchIcon').innerHTML = UI.svgIcon('search', 14);
    document.getElementById('sidebarLogoutIcon').innerHTML = UI.svgIcon('logout', 14);
    syncSidebarCollapseIcon();
  }

  function syncSidebarCollapseIcon() {
    var collapsed = document.body.classList.contains('sidebar-collapsed');
    var btn = document.getElementById('btnCollapseSidebar');
    if (btn) {
      btn.innerHTML = UI.svgIcon(collapsed ? 'chevronRight' : 'chevronLeft', 15);
    }
  }

  function initSidebarCollapsePreference() {
    // Desktop default: auto-collapse until cursor hovers over sidebar (unless explicitly pinned open)
    var pinned = localStorage.getItem(LS_SIDEBAR_COLLAPSED) === 'pinned';
    if (!pinned && window.innerWidth > 1024) {
      document.body.classList.add('sidebar-collapsed');
    } else {
      document.body.classList.remove('sidebar-collapsed');
    }
    syncSidebarCollapseIcon();
  }

  function nowWibString() {
    try {
      var parts = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: false
      }).formatToParts(new Date());
      var m = {};
      for (var i = 0; i < parts.length; i++) m[parts[i].type] = parts[i].value;
      return m.year + '-' + m.month + '-' + m.day + ' ' + m.hour + ':' + m.minute + ':' + m.second;
    } catch (e) {
      return '';
    }
  }

  function startSecurityWatchdog() {
    stopSecurityWatchdog();
    lastActivityMs = Date.now();
    var touch = function () { lastActivityMs = Date.now(); };
    ['click', 'keydown', 'mousemove', 'touchstart', 'scroll'].forEach(function (evt) {
      window.addEventListener(evt, touch, { passive: true });
    });

    securityWatchdogId = setInterval(function () {
      if (!Api.getSessionToken()) return;
      var idleElapsed = Date.now() - lastActivityMs;
      var exp = Api.getSessionExpiry();
      var nowWib = nowWibString();
      var tokenExpired = !!(exp && nowWib && nowWib >= exp);
      if (idleElapsed >= SESSION_MAX_IDLE_MS || tokenExpired) {
        var tok = Api.getSessionToken();
        stopSecurityWatchdog();
        Api.call('auth.logout', { sessionToken: tok }).catch(function () {});
        Api.clearSession();
        UI.toast('Sesi Anda otomatis berakhir setelah 1 jam demi keamanan.', 'error');
        showAuthShell();
      }
    }, 15000);
  }

  function stopSecurityWatchdog() {
    if (securityWatchdogId) {
      clearInterval(securityWatchdogId);
      securityWatchdogId = null;
    }
  }

  window.onNikahanUnauthorized = function (msg) {
    stopSecurityWatchdog();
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
   * AUTH, CLEAN LOGIN & ANIMATED 6-DIGIT GMAIL OTP FLOW
   * ====================================================================== */
  function clearOtpTimer() {
    if (otpCountdownTimer) {
      clearInterval(otpCountdownTimer);
      otpCountdownTimer = null;
    }
  }

  function maskEmailLabel(val) {
    var s = String(val || '').trim();
    if (!s || s.indexOf('@') === -1) return s || 'Gmail Anda';
    var parts = s.split('@');
    var head = parts[0].length > 2 ? parts[0].slice(0, 2) + '***' : parts[0].charAt(0) + '***';
    return head + '@' + parts[1];
  }

  function showAuthShell(pendingUserOrEmail) {
    stopSecurityWatchdog();
    clearOtpTimer();
    if (window.stopActiveScanner) window.stopActiveScanner();
    document.getElementById('mainShell').classList.add('hidden');
    document.getElementById('authShell').classList.remove('hidden');
    renderAuthView(pendingUserOrEmail || '');
  }

  function renderAuthView(prefillUser) {
    clearOtpTimer();
    var container = document.getElementById('authContent');
    var gasUrl = Api.getGasUrl();

    if (!gasUrl) {
      container.innerHTML = '<form id="gasUrlForm">' +
        '<p class="muted-text" style="margin-bottom:12px;">Masukkan URL Web App Google Apps Script (<code>/exec</code>) Anda untuk menghubungkan database Google Sheets.</p>' +
        '<div class="form-group"><label class="form-label">URL Web App Google Apps Script *</label>' +
        '<input class="form-control" id="inpGasUrl" required placeholder="https://script.google.com/macros/s/.../exec"></div>' +
        '<button type="submit" class="btn btn-primary btn-full" id="btnConnectGas">Hubungkan Server</button>' +
        '</form>';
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
      bodyHtml = '<form id="loginForm">' +
        '<div class="form-group"><label class="form-label">Username atau Gmail *</label><input class="form-control" id="lgUser" required autocomplete="username" value="' + UI.escHtml(prefillUser) + '"></div>' +
        '<div class="form-group"><label class="form-label">PIN / Password *</label><input type="password" class="form-control" id="lgPass" required autocomplete="current-password"></div>' +
        '<button type="submit" class="btn btn-primary btn-full" id="btnLogin">Masuk ke Aplikasi</button>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="btnGoOtp">Verifikasi OTP</button>' +
        '<span class="muted-text">Auto-logout aktif (1 jam)</span>' +
        '</div></form>';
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
      bodyHtml = '<div id="otpStage" class="otp-card-stage">' +
        '<div class="otp-top-icon" id="otpTopIcon">' + UI.svgIcon('mail', 22) + '</div>' +
        '<h3 class="otp-title" id="otpStageTitle">Periksa Kotak Masuk Gmail</h3>' +
        '<p class="otp-sub" id="otpStageSub">Masukkan kode 6 digit yang dikirim ke <strong>' + UI.escHtml(maskEmailLabel(prefillUser)) + '</strong></p>' +
        '<form id="otpForm">' +
        (!prefillUser ? '<div class="form-group" style="text-align:left;"><label class="form-label">Username atau Gmail *</label><input class="form-control" id="otpUser" required value=""></div>' : '<input type="hidden" id="otpUser" value="' + UI.escHtml(prefillUser) + '">') +
        '<div class="otp-grid-wrap">' +
        '<div class="otp-digit-grid" id="otpDigitGrid">' +
        '<input type="text" inputmode="numeric" maxlength="1" class="otp-digit-input" data-otp-idx="0" autocomplete="one-time-code" aria-label="Digit 1">' +
        '<input type="text" inputmode="numeric" maxlength="1" class="otp-digit-input" data-otp-idx="1" aria-label="Digit 2">' +
        '<input type="text" inputmode="numeric" maxlength="1" class="otp-digit-input" data-otp-idx="2" aria-label="Digit 3">' +
        '<input type="text" inputmode="numeric" maxlength="1" class="otp-digit-input" data-otp-idx="3" aria-label="Digit 4">' +
        '<input type="text" inputmode="numeric" maxlength="1" class="otp-digit-input" data-otp-idx="4" aria-label="Digit 5">' +
        '<input type="text" inputmode="numeric" maxlength="1" class="otp-digit-input" data-otp-idx="5" aria-label="Digit 6">' +
        '</div>' +
        '<div class="otp-check-ring-wrap" aria-hidden="true">' +
        '<svg class="otp-check-svg" viewBox="0 0 52 52">' +
        '<circle class="otp-ring-circle" cx="26" cy="26" r="24"/>' +
        '<path class="otp-ring-check" d="M15 27 L23 34 L37 18"/>' +
        '</svg>' +
        '</div>' +
        '</div>' +
        '<button type="submit" class="btn btn-primary btn-full" id="btnVerifyOtp">Verifikasi Kode</button>' +
        '<div style="margin-top:12px;display:flex;justify-content:center;align-items:center;gap:8px;">' +
        '<span class="muted-text">Belum menerima kode?</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="btnResendOtp">Kirim Ulang</button>' +
        '</div>' +
        '</form>' +
        '<div id="otpVerifiedView" class="hidden"></div>' +
        '</div>';
    } else {
      bodyHtml = '<form id="resetReqForm">' +
        '<div class="form-group"><label class="form-label">Username atau Gmail Terdaftar *</label><div style="display:flex;gap:8px;"><input class="form-control" id="rsUser" required value="' + UI.escHtml(prefillUser) + '"><button type="submit" class="btn btn-secondary" id="btnReqReset">Kirim OTP</button></div></div></form>' +
        '<form id="resetConfForm" style="margin-top:12px;border-top:1px solid #E6DFD5;padding-top:12px;">' +
        '<div class="form-group"><label class="form-label">Kode OTP 6 Digit dari Gmail *</label><input class="form-control num-tabular" id="rsOtp" maxlength="6" required></div>' +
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
      document.getElementById('loginForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnLogin');
        btn.disabled = true;
        btn.innerHTML = '<span class="btn-spinner"></span> Memverifikasi...';
        Api.call('auth.login', {
          username: document.getElementById('lgUser').value.trim(),
          password: document.getElementById('lgPass').value,
          deviceInfo: navigator.userAgent.slice(0, 48)
        }).then(function (res) {
          Api.invalidateAllCache();
          Api.setSession(res.sessionToken, res.user, res.expiresAt);
          if (res.dashboard) {
            Api.setCached('dashboard.get', {}, { ok: true, data: res.dashboard });
          }
          // Preload all modules in parallel during the 3-second welcome animation
          Api.call('app.bootstrapAll', {}).then(function (bRes) {
            if (bRes && bRes.data) {
              Api.hydratePreloadBundle(bRes.data);
            }
          }).catch(function () {});

          var roleLabels = {
            PASANGAN: 'Pasangan (Admin Penuh)',
            KELUARGA: 'Keluarga',
            WO: 'Wedding Organizer / Panitia'
          };
          var roleText = roleLabels[res.user.role] || res.user.role;
          var authCard = document.querySelector('.auth-card');
          container.innerHTML = '<div class="auth-welcome-state">' +
            '<div class="welcome-rings-badge">' + UI.svgIcon('doveRings', 56) + '</div>' +
            '<h3 class="otp-title">Selamat Datang</h3>' +
            '<p class="otp-sub" style="margin-bottom:4px;">Halo <strong>' + UI.escHtml(res.user.namaLengkap || res.user.username) + '</strong></p>' +
            '<div class="welcome-role-pill">' + UI.svgIcon('shield', 13) + '<span>Role: ' + UI.escHtml(roleText) + '</span></div>' +
            '<div class="welcome-progress-track"><div class="welcome-progress-fill"></div></div>' +
            '<p class="muted-text" style="margin-top:10px;">Menyiapkan ruang persiapan pernikahan Anda...</p>' +
            '</div>';
          setTimeout(function () {
            if (authCard) authCard.classList.add('is-leaving');
            setTimeout(function () {
              if (authCard) authCard.classList.remove('is-leaving');
              showMainShell(true);
            }, 300);
          }, 2700);
        }).catch(function (e) {
          UI.toast(e.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Masuk ke Aplikasi';
        });
      });
    } else if (authMode === 'register') {
      document.getElementById('regForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnRegister');
        var uname = document.getElementById('rgUser').value.trim();
        var gmailVal = document.getElementById('rgGmail').value.trim();
        UI.setButtonLoading(btn, true, 'Mengirim OTP...', 'Daftar & Kirim OTP ke Gmail');
        Api.call('auth.register', {
          namaLengkap: document.getElementById('rgNama').value.trim(),
          username: uname,
          gmail: gmailVal,
          role: document.getElementById('rgRole').value,
          password: document.getElementById('rgPass').value
        }).then(function (res) {
          UI.toast(res.message, 'success');
          authMode = 'otp';
          renderAuthView(res.gmail || gmailVal || uname);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Mengirim OTP...', 'Daftar & Kirim OTP ke Gmail'); });
      });
    } else if (authMode === 'otp') {
      setupOtpInputsAndAnimation(prefillUser);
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

  function setupOtpInputsAndAnimation(prefillUser) {
    var boxes = Array.prototype.slice.call(document.querySelectorAll('.otp-digit-input'));
    var resendBtn = document.getElementById('btnResendOtp');

    function startResendTimer(secs) {
      clearOtpTimer();
      otpResendLeft = secs;
      resendBtn.disabled = true;
      resendBtn.textContent = 'Kirim ulang (' + otpResendLeft + 'd)';
      otpCountdownTimer = setInterval(function () {
        otpResendLeft--;
        if (otpResendLeft <= 0) {
          clearOtpTimer();
          resendBtn.disabled = false;
          resendBtn.textContent = 'Kirim Ulang OTP';
        } else {
          resendBtn.textContent = 'Kirim ulang (' + otpResendLeft + 'd)';
        }
      }, 1000);
    }
    startResendTimer(30);

    boxes.forEach(function (box, idx) {
      box.addEventListener('input', function () {
        var val = box.value.replace(/[^0-9]/g, '');
        box.value = val ? val.charAt(0) : '';
        box.classList.toggle('filled', !!box.value);
        if (box.value && idx < boxes.length - 1) {
          boxes[idx + 1].focus();
        }
      });
      box.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !box.value && idx > 0) {
          boxes[idx - 1].focus();
          boxes[idx - 1].value = '';
          boxes[idx - 1].classList.remove('filled');
        }
      });
      box.addEventListener('paste', function (e) {
        var clip = (e.clipboardData || window.clipboardData).getData('text') || '';
        var digits = clip.replace(/[^0-9]/g, '').slice(0, 6);
        if (digits.length > 0) {
          e.preventDefault();
          for (var j = 0; j < boxes.length; j++) {
            boxes[j].value = digits[j] || '';
            boxes[j].classList.toggle('filled', !!boxes[j].value);
          }
          var focusIdx = Math.min(digits.length, boxes.length - 1);
          boxes[focusIdx].focus();
        }
      });
    });
    if (boxes[0]) boxes[0].focus();

    resendBtn.addEventListener('click', function () {
      var uVal = document.getElementById('otpUser').value.trim();
      if (!uVal) {
        UI.toast('Isi Username atau Gmail Anda terlebih dahulu.', 'error');
        return;
      }
      UI.setButtonLoading(resendBtn, true, 'Mengirim...', 'Kirim Ulang OTP');
      Api.call('auth.resendOtp', { usernameOrGmail: uVal })
        .then(function (r) {
          UI.toast(r.message, 'success');
          startResendTimer(30);
        })
        .catch(function (e) {
          UI.toast(e.message, 'error');
          resendBtn.disabled = false;
          resendBtn.textContent = 'Kirim Ulang OTP';
        });
    });

    document.getElementById('otpForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var uVal = document.getElementById('otpUser').value.trim();
      var code = boxes.map(function (b) { return b.value; }).join('');
      if (!uVal) {
        UI.toast('Username atau Gmail wajib diisi.', 'error');
        return;
      }
      if (code.length !== 6) {
        UI.toast('Masukkan lengkap 6 digit kode OTP dari Gmail.', 'error');
        return;
      }

      var btn = document.getElementById('btnVerifyOtp');
      var stage = document.getElementById('otpStage');
      btn.disabled = true;
      btn.innerHTML = '<span class="btn-spinner"></span> Memverifikasi...';

      Api.call('auth.verifyOtp', {
        usernameOrGmail: uVal,
        otp: code
      }).then(function (r) {
        clearOtpTimer();
        // Stage 1: Sequential wave lift across 6 digits
        stage.classList.add('is-wave');
        btn.innerHTML = UI.svgIcon('check', 15) + ' Terverifikasi';

        setTimeout(function () {
          // Stage 2: Collapse digits & stroke-draw SVG check ring
          stage.classList.add('is-merged');
        }, 480);

        setTimeout(function () {
          // Stage 3: Morph into verified confirmation summary
          var topIcon = document.getElementById('otpTopIcon');
          topIcon.classList.add('verified');
          topIcon.innerHTML = UI.svgIcon('check', 22);
          document.getElementById('otpStageTitle').textContent = 'Akun Terverifikasi';
          document.getElementById('otpStageSub').textContent = r.message;
          document.getElementById('otpForm').classList.add('hidden');

          var isAktif = r.statusAkun === 'AKTIF';
          var vView = document.getElementById('otpVerifiedView');
          vView.innerHTML = '<div class="otp-verified-rows">' +
            '<div class="otp-status-row"><div class="otp-status-dot">' + UI.svgIcon('check', 14) + '</div><div><div class="cell-primary">Email Gmail Terkonfirmasi</div><div class="cell-meta">' + UI.escHtml(maskEmailLabel(uVal)) + '</div></div></div>' +
            '<div class="otp-status-row"><div class="otp-status-dot">' + UI.svgIcon('shield', 14) + '</div><div><div class="cell-primary">' + (isAktif ? 'Akun Aktif & Siap Masuk' : 'Menunggu Persetujuan Pasangan') + '</div><div class="cell-meta">Proteksi sesi otomatis 1 jam</div></div></div>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-full" id="btnOtpContinue">Lanjutkan ke Masuk</button>';
          vView.classList.remove('hidden');

          document.getElementById('btnOtpContinue').addEventListener('click', function () {
            authMode = 'login';
            renderAuthView(uVal);
          });
        }, 1250);
      }).catch(function (e) {
        UI.toast(e.message, 'error');
        var grid = document.getElementById('otpDigitGrid');
        if (grid) {
          grid.classList.remove('is-shake');
          void grid.offsetWidth;
          grid.classList.add('is-shake');
        }
        btn.disabled = false;
        btn.textContent = 'Verifikasi Kode';
      });
    });
  }

  /* ========================================================================
   * MAIN WORKSPACE SHELL, COLLAPSIBLE SIDEBAR & BACKGROUND PRELOAD
   * ====================================================================== */
  function showMainShell(justLoggedIn) {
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

    buildNavigation(user, '');
    startSecurityWatchdog();
    navigateTo(currentRoute, false);

    // Silent one-shot background bootstrap of ALL modules so switching any menu is instant (0ms)
    if (justLoggedIn || !Api.getCached('finance.report', {})) {
      Api.call('app.bootstrapAll', {}).then(function (res) {
        if (res && res.data) {
          Api.hydratePreloadBundle(res.data);
        }
      }).catch(function () {});
    }
  }

  function buildNavigation(user, searchFilter) {
    var q = String(searchFilter || '').toLowerCase().trim();
    var navHtml = '';
    for (var g = 0; g < NAV_GROUPS.length; g++) {
      var grp = NAV_GROUPS[g];
      var visibleItems = grp.items.filter(function (it) {
        if (it.roleOnly && it.roleOnly !== user.role) return false;
        if (!q) return true;
        return it.title.toLowerCase().indexOf(q) !== -1 || it.sub.toLowerCase().indexOf(q) !== -1;
      });
      if (!visibleItems.length) continue;
      navHtml += '<div class="nav-group-label">' + UI.escHtml(grp.label) + '</div>';
      for (var i = 0; i < visibleItems.length; i++) {
        var it = visibleItems[i];
        navHtml += '<button type="button" class="nav-item" data-route="' + it.id + '" title="' + UI.escHtml(it.title) + '">' + UI.svgIcon(it.icon, 16) + '<span>' + UI.escHtml(it.title) + '</span></button>';
      }
    }
    var sidebarNav = document.getElementById('sidebarNav');
    sidebarNav.innerHTML = navHtml || '<div class="empty-state" style="padding:16px 8px;">Menu tidak ditemukan.</div>';
    sidebarNav.querySelectorAll('[data-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDrawer();
        navigateTo(btn.getAttribute('data-route'), false);
      });
    });

    if (!searchFilter) {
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

    document.querySelectorAll('[data-route]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-route') === currentRoute);
    });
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
    container.classList.remove('view-animate-in');
    void container.offsetWidth;
    container.classList.add('view-animate-in');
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
    Api.call('notifications.list', {}, { useCache: true }).then(function (res) {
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
            Api.invalidatePrefixes(['notifications.']);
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
    initSidebarCollapsePreference();

    document.getElementById('btnCollapseSidebar').addEventListener('click', function () {
      var isCurrentlyPinned = localStorage.getItem(LS_SIDEBAR_COLLAPSED) === 'pinned';
      if (isCurrentlyPinned) {
        localStorage.removeItem(LS_SIDEBAR_COLLAPSED);
        document.body.classList.add('sidebar-collapsed');
      } else {
        localStorage.setItem(LS_SIDEBAR_COLLAPSED, 'pinned');
        document.body.classList.remove('sidebar-collapsed');
      }
      syncSidebarCollapseIcon();
    });

    // Desktop Hover Auto-Open & Auto-Close Sidebar
    var sidebarEl = document.getElementById('sidebar');
    var hoverCloseTimer = null;
    sidebarEl.addEventListener('mouseenter', function () {
      if (window.innerWidth <= 1024) return;
      if (hoverCloseTimer) {
        clearTimeout(hoverCloseTimer);
        hoverCloseTimer = null;
      }
      document.body.classList.remove('sidebar-collapsed');
      syncSidebarCollapseIcon();
    });
    sidebarEl.addEventListener('mouseleave', function () {
      if (window.innerWidth <= 1024) return;
      if (localStorage.getItem(LS_SIDEBAR_COLLAPSED) === 'pinned') return;
      var searchInp = document.getElementById('sidebarMenuSearch');
      if (searchInp && document.activeElement === searchInp) return;
      hoverCloseTimer = setTimeout(function () {
        document.body.classList.add('sidebar-collapsed');
        syncSidebarCollapseIcon();
      }, 140);
    });

    document.getElementById('sidebarMenuSearch').addEventListener('input', function (e) {
      var user = Api.getSavedUser();
      if (user) buildNavigation(user, e.target.value);
    });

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
        Api.invalidatePrefixes(['notifications.']);
        loadNotifications();
        UI.toast('Semua notifikasi ditandai dibaca.', 'success');
      });
    });

    document.getElementById('btnRunReminderNow').addEventListener('click', function () {
      var b = document.getElementById('btnRunReminderNow');
      UI.setButtonLoading(b, true, 'Memindai...', 'Cek Pengingat');
      Api.call('notifications.runReminder', {}).then(function (r) {
        Api.invalidatePrefixes(['notifications.']);
        loadNotifications();
        UI.toast('Selesai: ' + r.totalAlerts + ' pengingat aktif.', 'success');
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(b, false, 'Memindai...', 'Cek Pengingat'); });
    });

    document.getElementById('btnSidebarLogout').addEventListener('click', function () {
      UI.confirmDialog('Keluar Sesi', 'Apakah Anda yakin ingin keluar dari aplikasi?', function () {
        stopSecurityWatchdog();
        Api.call('auth.logout', { sessionToken: Api.getSessionToken() }).catch(function () {})
          .finally(function () {
            Api.clearSession();
            showAuthShell();
          });
      });
    });

    if (Api.getGasUrl() && Api.getSessionToken() && Api.getSavedUser()) {
      var exp = Api.getSessionExpiry();
      var nowWib = nowWibString();
      if (exp && nowWib && nowWib >= exp) {
        Api.clearSession();
        UI.toast('Sesi sebelumnya telah kedaluwarsa (1 jam). Silakan login ulang.', 'error');
        showAuthShell();
      } else {
        showMainShell(false);
      }
    } else {
      showAuthShell();
    }
  });
})();
