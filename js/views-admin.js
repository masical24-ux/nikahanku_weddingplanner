/**
 * NikahanKu — Automation, Export, Audit Log (#33, #36-#40)
 * & Security/Settings Views (#41 - #45)
 */

window.NikahanViewsAdmin = (function () {
  var Api = window.NikahanApi;
  var UI = window.NikahanUI;
  var activeReportTab = 'exports';
  var activeSettingsTab = 'users';

  /* ========================================================================
   * 6. OTOMATISASI, EXPORT & AUDIT LOG (#33, #36 - #40)
   * ====================================================================== */
  function renderAutomationReports(container, forceRefresh, subTabOverride) {
    if (subTabOverride) activeReportTab = subTabOverride;
    var u = Api.getSavedUser();
    var isPasangan = u && u.role === 'PASANGAN';

    var html = '<div class="subtab-bar">' +
      '<button type="button" class="subtab-btn ' + (activeReportTab === 'exports' ? 'active' : '') + '" data-rtab="exports">Export PDF &amp; Excel</button>' +
      '<button type="button" class="subtab-btn ' + (activeReportTab === 'automation' ? 'active' : '') + '" data-rtab="automation">Reminder &amp; Backup Drive</button>' +
      (isPasangan ? '<button type="button" class="subtab-btn ' + (activeReportTab === 'audit' ? 'active' : '') + '" data-rtab="audit">Audit Log</button>' : '') +
      '</div><div id="adminReportBody"></div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-rtab]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeReportTab = b.getAttribute('data-rtab');
        renderAutomationReports(container, false);
      });
    });

    var body = document.getElementById('adminReportBody');
    if (activeReportTab === 'exports') renderExportCenter(body);
    else if (activeReportTab === 'automation') renderAutomationControl(body, forceRefresh);
    else if (isPasangan) renderAuditLog(body, forceRefresh);
  }

  function renderExportCenter(body) {
    body.innerHTML = '<div class="card"><div class="card-header"><div><h3 class="card-title">Pusat Unduh Laporan PDF &amp; Excel (#36, #37)</h3><p class="muted-text">Unduh laporan terformat langsung ke perangkat HP, Tablet, atau Windows Anda.</p></div></div>' +
      '<div class="kpi-grid-2">' +
      '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Export Dokumen PDF</span><span class="kpi-icon">' + UI.svgIcon('doc', 16) + '</span></div>' +
      '<div class="kpi-foot" style="margin-bottom:10px;">Cetak laporan rapi siap simpan/bagikan ke keluarga dan vendor.</div>' +
      '<div class="row-actions">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-exp-pdf="finance">PDF Keuangan</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-exp-pdf="guests">PDF Daftar Tamu</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-exp-pdf="rundown">PDF Rundown</button>' +
      '</div></div>' +
      '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Export File Excel (.xlsx)</span><span class="kpi-icon">' + UI.svgIcon('download', 16) + '</span></div>' +
      '<div class="kpi-foot" style="margin-bottom:10px;">Ekspor data mentah terstruktur ke file Microsoft Excel multi-sheet.</div>' +
      '<div class="row-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-exp-xls="all">Excel Lengkap (Semua Modul)</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-exp-xls="guests">Excel Tamu</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-exp-xls="finance">Excel Keuangan</button>' +
      '</div></div>' +
      '</div></div>';

    body.querySelectorAll('[data-exp-pdf]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-exp-pdf');
        UI.setButtonLoading(btn, true, 'Menyiapkan...', btn.textContent);
        Api.call('export.bundle', { target: target }).then(function (res) {
          var b = res.data;
          if (target === 'finance') {
            var fr = b.financeReport;
            var rows = fr.comparison.map(function (c) {
              return [c.kategori, UI.formatRp(c.anggaranAwal), UI.formatRp(c.aktual), UI.formatRp(c.varians)];
            });
            UI.exportPdfReport('NikahanKu-Keuangan.pdf', 'Laporan Anggaran & Keuangan', b.profile.pria + ' & ' + b.profile.wanita, [
              { heading: 'Ringkasan Anggaran vs Aktual', summaryLines: ['Dana Masuk: ' + UI.formatRp(fr.totalDanaMasuk) + ' | Pengeluaran: ' + UI.formatRp(fr.totalPengeluaran) + ' | Sisa: ' + UI.formatRp(fr.sisaDana)], headers: ['Kategori', 'Anggaran', 'Aktual', 'Varians'], rows: rows }
            ]);
          } else if (target === 'guests') {
            var gRows = (b.guests || []).map(function (g) {
              return [g[1], g[2], g[3], g[4], g[7], g[9], g[12]];
            });
            UI.exportPdfReport('NikahanKu-Daftar-Tamu.pdf', 'Daftar Tamu Undangan', b.profile.pria + ' & ' + b.profile.wanita, [
              { heading: 'Tamu & Status RSVP/Check-in', headers: ['Kode QR', 'Nama Tamu', 'Kategori', 'Pax', 'RSVP', 'Check-in', 'Meja/Sesi'], rows: gRows }
            ]);
          } else if (target === 'rundown') {
            var rRows = (b.rundown || []).map(function (r) {
              return [r[1], r[2] + '-' + r[3], r[4], r[5], r[6], r[8]];
            });
            UI.exportPdfReport('NikahanKu-Rundown.pdf', 'Wedding Day Rundown', b.profile.pria + ' & ' + b.profile.wanita, [
              { heading: 'Urutan Acara Akad & Resepsi', headers: ['Sesi', 'Jam', 'Kegiatan', 'Lokasi', 'PIC', 'Status'], rows: rRows }
            ]);
          }
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menyiapkan...', btn.dataset.origText); });
      });
    });

    body.querySelectorAll('[data-exp-xls]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-exp-xls');
        UI.setButtonLoading(btn, true, 'Menyiapkan...', btn.textContent);
        Api.call('export.bundle', { target: target }).then(function (res) {
          var b = res.data;
          var sheets = [];
          if (target === 'guests' || target === 'all') {
            sheets.push({ sheetName: 'Tamu', headers: ['GuestID', 'KodeQR', 'Nama', 'Kategori', 'Undangan', 'WA', 'Alamat', 'RSVP', 'EstHadir', 'Checkin', 'Waktu', 'Aktual', 'Meja', 'Catatan'], rows: b.guests || [] });
          }
          if (target === 'finance' || target === 'all') {
            sheets.push({ sheetName: 'Transaksi', headers: ['TrxID', 'Tanggal', 'Tipe', 'Kategori', 'Deskripsi', 'Nominal', 'Metode', 'Sumber', 'RefID', 'Bukti', 'User'], rows: b.transactions || [] });
            sheets.push({ sheetName: 'BayarVendor', headers: ['PayID', 'VendorID', 'Vendor', 'TotalTagihan', 'Jenis', 'Bayar', 'Tanggal', 'Tempo', 'Status', 'Bukti'], rows: b.vendorPayments || [] });
            sheets.push({ sheetName: 'KontribusiKeluarga', headers: ['ID', 'Penyumbang', 'Pihak', 'Jenis', 'Nominal', 'Tanggal', 'Metode', 'Catatan', 'User'], rows: b.familyContributions || [] });
            sheets.push({ sheetName: 'Budget', headers: ['BudgetID', 'Kategori', 'Item', 'AnggaranAwal', 'Estimasi', 'Catatan', 'UpdatedAt'], rows: b.budget || [] });
          }
          if (target === 'all') {
            sheets.push({ sheetName: 'Checklist', headers: ['TaskID', 'Judul', 'Kategori', 'Fase', 'Deadline', 'Prioritas', 'PIC', 'Status', 'Auto', 'Catatan', 'Updated'], rows: b.checklist || [] });
            sheets.push({ sheetName: 'Vendor', headers: ['VendorID', 'Nama', 'Kategori', 'Kontak', 'WA', 'Paket', 'Harga', 'Status', 'Catatan', 'Updated'], rows: b.vendors || [] });
            sheets.push({ sheetName: 'Rundown', headers: ['ID', 'Sesi', 'Mulai', 'Selesai', 'Kegiatan', 'Lokasi', 'PIC', 'Vendor', 'Status', 'Catatan'], rows: b.rundown || [] });
            sheets.push({ sheetName: 'AngpaoKado', headers: ['GiftID', 'Pemberi', 'Jenis', 'Nominal', 'Barang', 'Lokasi', 'Tanggal', 'Status', 'Ucap', 'Catatan'], rows: b.gifts || [] });
          }
          UI.exportExcelWorkbook('NikahanKu-' + target + '.xlsx', sheets);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menyiapkan...', btn.dataset.origText); });
      });
    });
  }

  function renderAutomationControl(body, forceRefresh) {
    var u = Api.getSavedUser();
    var isPasangan = u && u.role === 'PASANGAN';
    body.innerHTML = '<div class="card"><p class="muted-text">Memuat status otomatisasi GAS...</p></div>';
    Api.call('settings.get', {}, { useCache: !forceRefresh }).then(function (res) {
      var m = res.map || {};
      var html = '<div class="kpi-grid-2">' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Automatic Reminder (#33)</span><span class="kpi-icon">' + UI.svgIcon('bell', 16) + '</span></div>' +
        '<div class="kpi-value">H-' + UI.escHtml(m.REMINDER_DAYS_BEFORE || '7') + ' Hari</div>' +
        '<div class="kpi-foot" style="margin-bottom:10px;">Memindai checklist, dokumen KUA, &amp; jatuh tempo pembayaran vendor, lalu mengirim notifikasi in-app &amp; email Gmail.</div>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btnManualReminder">Jalankan Cek Pengingat Sekarang</button></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Automatic Backup Google Drive (#38)</span><span class="kpi-icon">' + UI.svgIcon('shield', 16) + '</span></div>' +
        '<div class="kpi-value" style="font-size:16px;">Terakhir: ' + UI.escHtml(m.LAST_BACKUP_AT || '-') + '</div>' +
        '<div class="kpi-foot" style="margin-bottom:10px;">Backup otomatis berjalan mingguan via Trigger GAS ke Google Drive Anda.</div>' +
        (isPasangan ? '<button type="button" class="btn btn-primary btn-sm" id="btnManualBackup">Backup Database Sekarang</button>' : '<span class="muted-text">Khusus peran Pasangan</span>') +
        '</div></div>';
      body.innerHTML = html;

      document.getElementById('btnManualReminder').addEventListener('click', function () {
        var btn = document.getElementById('btnManualReminder');
        UI.setButtonLoading(btn, true, 'Memindai...', 'Jalankan Cek Pengingat Sekarang');
        Api.call('notifications.runReminder', {}).then(function (r) {
          Api.invalidatePrefixes(['notifications.', 'dashboard.']);
          UI.toast('Cek selesai: ' + r.totalAlerts + ' item mendekati tempo (' + r.newNotifications + ' notifikasi baru).', 'success');
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Memindai...', 'Jalankan Cek Pengingat Sekarang'); });
      });

      var bkpBtn = document.getElementById('btnManualBackup');
      if (bkpBtn) {
        bkpBtn.addEventListener('click', function () {
          UI.setButtonLoading(bkpBtn, true, 'Membackup...', 'Backup Database Sekarang');
          Api.call('backup.runNow', {}).then(function (r) {
            Api.invalidatePrefixes(['settings.', 'notifications.', 'audit.']);
            UI.toast('Backup Drive berhasil: ' + r.backupName, 'success');
            renderAutomationControl(body, true);
          }).catch(function (e) { UI.toast(e.message, 'error'); })
            .finally(function () { UI.setButtonLoading(bkpBtn, false, 'Membackup...', 'Backup Database Sekarang'); });
        });
      }
    });
  }

  function renderAuditLog(body, forceRefresh) {
    var state = { search: '', filter: 'ALL', offset: 0, limit: 35 };
    body.innerHTML = '<div class="card"><div class="card-header"><h3 class="card-title">Audit Log Aktivitas &amp; Perubahan Data (#39)</h3></div>' +
      '<div class="toolbar"><div class="toolbar-filters"><input class="form-control" style="max-width:250px;" id="audSearch" placeholder="Cari user / modul / aksi..."></div></div>' +
      '<div id="audTableArea"><p class="muted-text">Memuat audit log...</p></div></div>';

    function load(force) {
      Api.call('audit.list', state, { useCache: !force }).then(function (res) {
        var area = document.getElementById('audTableArea');
        var rows = res.rows.slice().reverse();
        if (!rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada riwayat aktivitas.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>User &amp; Role</th><th>Modul &amp; Aksi</th><th>Ringkasan</th></tr></thead><tbody>';
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          t += '<tr><td class="num-tabular">' + UI.escHtml(r[1]) + '<div class="cell-meta">' + UI.escHtml(r[0]) + '</div></td>' +
            '<td><div class="cell-primary">' + UI.escHtml(r[2]) + '</div><div class="cell-meta">' + UI.escHtml(r[3]) + '</div></td>' +
            '<td><div>' + UI.escHtml(r[4]) + '</div><span class="badge badge-neutral">' + UI.escHtml(r[5]) + '</span></td>' +
            '<td>' + UI.escHtml(r[7]) + ' <span class="muted-text">(' + UI.escHtml(r[6]) + ')</span></td></tr>';
        }
        t += '</tbody></table></div>' + UI.renderPagination(res.total, res.limit, res.offset);
        area.innerHTML = t;
        area.querySelectorAll('[data-page-dir]').forEach(function (pb) {
          pb.addEventListener('click', function () {
            state.offset = pb.getAttribute('data-page-dir') === 'next' ? state.offset + state.limit : Math.max(0, state.offset - state.limit);
            load(false);
          });
        });
      });
    }
    document.getElementById('audSearch').addEventListener('input', function (e) { state.search = e.target.value; state.offset = 0; load(false); });
    load(!!forceRefresh);
  }

  /* ========================================================================
   * 7. PENGATURAN & KEAMANAN (#41 - #45)
   * ====================================================================== */
  function renderSettingsSecurity(container, forceRefresh, subTabOverride) {
    if (subTabOverride) activeSettingsTab = subTabOverride;
    var u = Api.getSavedUser();
    var isPasangan = u && u.role === 'PASANGAN';

    if (!isPasangan) {
      container.innerHTML = '<div class="card"><h3 class="card-title">Akses Terbatas</h3><p class="muted-text">Menu Pengaturan, User Management, Role Management, dan Session Management hanya dapat diakses oleh akun peran Pasangan.</p></div>';
      return;
    }

    var html = '<div class="subtab-bar">' +
      '<button type="button" class="subtab-btn ' + (activeSettingsTab === 'users' ? 'active' : '') + '" data-stab="users">User Management</button>' +
      '<button type="button" class="subtab-btn ' + (activeSettingsTab === 'roles' ? 'active' : '') + '" data-stab="roles">Role Management</button>' +
      '<button type="button" class="subtab-btn ' + (activeSettingsTab === 'app' ? 'active' : '') + '" data-stab="app">Application Settings</button>' +
      '<button type="button" class="subtab-btn ' + (activeSettingsTab === 'sessions' ? 'active' : '') + '" data-stab="sessions">Session Management</button>' +
      '</div><div id="settingsBody"></div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-stab]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeSettingsTab = b.getAttribute('data-stab');
        renderSettingsSecurity(container, false);
      });
    });

    var body = document.getElementById('settingsBody');
    if (activeSettingsTab === 'users') renderUsersTab(body, forceRefresh);
    else if (activeSettingsTab === 'roles') renderRolesTab(body, forceRefresh);
    else if (activeSettingsTab === 'app') renderAppSettingsTab(body, forceRefresh);
    else renderSessionsTab(body, forceRefresh);
  }

  function renderUsersTab(body, forceRefresh) {
    body.innerHTML = '<div class="card"><div class="card-header"><div><h3 class="card-title">Kelola Akun Pengguna (#41)</h3><p class="muted-text">Setujui akun baru yang sudah verifikasi OTP Gmail, ubah peran, atau nonaktifkan akun.</p></div></div><div id="usersTableArea"><p class="muted-text">Memuat pengguna...</p></div></div>';
    Api.call('users.list', {}, { useCache: !forceRefresh }).then(function (res) {
      var area = document.getElementById('usersTableArea');
      if (!res.rows.length) {
        area.innerHTML = '<div class="empty-state">Belum ada pengguna terdaftar.</div>';
        return;
      }
      var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>User &amp; Gmail</th><th>Peran</th><th>OTP</th><th>Status Akun</th><th>Aksi</th></tr></thead><tbody>';
      for (var i = 0; i < res.rows.length; i++) {
        var r = res.rows[i];
        t += '<tr><td><div class="cell-primary">' + UI.escHtml(r[2]) + ' (@' + UI.escHtml(r[1]) + ')</div><div class="cell-meta">' + UI.escHtml(r[3]) + ' &bull; Login: ' + UI.escHtml(r[8] || '-') + '</div></td>' +
          '<td><select class="form-control" style="min-width:120px;padding:5px;" data-urole="' + UI.escHtml(r[0]) + '">' +
          '<option value="PASANGAN" ' + (r[4] === 'PASANGAN' ? 'selected' : '') + '>PASANGAN</option>' +
          '<option value="KELUARGA" ' + (r[4] === 'KELUARGA' ? 'selected' : '') + '>KELUARGA</option>' +
          '<option value="WO" ' + (r[4] === 'WO' ? 'selected' : '') + '>WO</option></select></td>' +
          '<td><span class="' + (r[5] === 'TRUE' ? 'badge badge-success' : 'badge badge-warn') + '">' + (r[5] === 'TRUE' ? 'Terverifikasi' : 'Belum OTP') + '</span></td>' +
          '<td><span class="' + UI.badgeClass(r[6]) + '">' + UI.escHtml(r[6]) + '</span></td>' +
          '<td><div class="row-actions">' +
          (r[6] !== 'AKTIF' ? '<button type="button" class="btn btn-primary btn-sm" data-ustatus="AKTIF" data-uid="' + UI.escHtml(r[0]) + '">Aktifkan</button>' : '<button type="button" class="btn btn-ghost btn-sm" data-ustatus="NONAKTIF" data-uid="' + UI.escHtml(r[0]) + '">Nonaktifkan</button>') +
          '</div></td></tr>';
      }
      t += '</tbody></table></div>';
      area.innerHTML = t;

      area.querySelectorAll('[data-urole]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var uid = sel.getAttribute('data-urole');
          Api.call('users.update', { userId: uid, role: sel.value }).then(function () {
            Api.invalidatePrefixes(['users.']);
            UI.toast('Peran pengguna diperbarui.', 'success');
          }).catch(function (e) { UI.toast(e.message, 'error'); });
        });
      });

      area.querySelectorAll('[data-ustatus]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var uid = btn.getAttribute('data-uid');
          var st = btn.getAttribute('data-ustatus');
          UI.setButtonLoading(btn, true, '...', btn.textContent);
          Api.call('users.update', { userId: uid, statusAkun: st }).then(function () {
            Api.invalidatePrefixes(['users.']);
            UI.toast('Status akun diubah menjadi ' + st, 'success');
            renderUsersTab(body, true);
          }).catch(function (e) { UI.toast(e.message, 'error'); })
            .finally(function () { UI.setButtonLoading(btn, false, '...', btn.dataset.origText); });
        });
      });
    });
  }

  function renderRolesTab(body, forceRefresh) {
    body.innerHTML = '<div class="card"><div class="card-header"><h3 class="card-title">Matriks Hak Akses Role (#42)</h3></div><div id="rolesArea"><p class="muted-text">Memuat matriks role...</p></div></div>';
    Api.call('roles.list', {}, { useCache: !forceRefresh }).then(function (res) {
      var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Role</th><th>Modul Diizinkan</th><th>Export</th><th>Hapus Keuangan</th><th>Kelola User</th></tr></thead><tbody>';
      for (var i = 0; i < res.rows.length; i++) {
        var r = res.rows[i];
        t += '<tr><td class="cell-primary">' + UI.escHtml(r[0]) + '</td>' +
          '<td>' + UI.escHtml(r[1]) + '</td>' +
          '<td>' + UI.escHtml(r[2]) + '</td>' +
          '<td>' + UI.escHtml(r[3]) + '</td>' +
          '<td>' + UI.escHtml(r[4]) + '</td></tr>';
      }
      t += '</tbody></table></div><p class="muted-text" style="margin-top:10px;">Penegakan RBAC berjalan otomatis di sisi backend Google Apps Script pada setiap endpoint API.</p>';
      document.getElementById('rolesArea').innerHTML = t;
    });
  }

  function renderAppSettingsTab(body, forceRefresh) {
    body.innerHTML = '<div class="card"><p class="muted-text">Memuat pengaturan aplikasi...</p></div>';
    Api.call('settings.get', {}, { useCache: !forceRefresh }).then(function (res) {
      var m = res.map || {};
      var html = '<div class="card"><div class="card-header"><h3 class="card-title">Application Settings &amp; Validasi (#43, #44)</h3></div>' +
        '<form id="appSettingsForm"><div class="form-grid">' +
        '<div class="form-group"><label class="form-label">Nama Aplikasi</label><input class="form-control" id="stAppName" value="' + UI.escHtml(m.APP_NAME || 'NikahanKu') + '"></div>' +
        '<div class="form-group"><label class="form-label">Durasi Sesi Login (Jam)</label><input type="number" min="1" max="720" class="form-control" id="stSessionHrs" value="' + UI.escHtml(m.SESSION_HOURS || '24') + '"></div>' +
        '<div class="form-group"><label class="form-label">Ambang Pengingat Otomatis (H-Hari)</label><input type="number" min="1" max="60" class="form-control" id="stRemDays" value="' + UI.escHtml(m.REMINDER_DAYS_BEFORE || '7') + '"></div>' +
        '<div class="form-group"><label class="form-label">ID Folder Backup Google Drive (Opsional)</label><input class="form-control" id="stBackupId" placeholder="Kosongkan untuk folder otomatis" value="' + UI.escHtml(m.BACKUP_FOLDER_ID || '') + '"></div>' +
        '<div class="form-group full"><label class="form-label">Email Tambahan Penerima Pengingat (Pisahkan Koma)</label><input class="form-control" id="stRemEmails" placeholder="wo@gmail.com, keluarga@gmail.com" value="' + UI.escHtml(m.REMINDER_EMAILS || '') + '"></div>' +
        '<div class="form-group full"><label class="form-label">URL Web App Google Apps Script (Tersimpan di Perangkat Ini)</label><input class="form-control" id="stGasUrl" value="' + UI.escHtml(Api.getGasUrl()) + '"></div>' +
        '</div><div class="modal-actions" style="justify-content:space-between;flex-wrap:wrap;">' +
        '<div class="row-actions">' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btnSettingsPing">Tes Koneksi</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="btnSettingsCopyLink">Salin Link Multi-Device</button>' +
        '</div>' +
        '<button type="submit" class="btn btn-primary" id="btnSaveSettings">Simpan Pengaturan</button></div></form></div>';
      body.innerHTML = html;

      document.getElementById('btnSettingsPing').addEventListener('click', function () {
        var btn = document.getElementById('btnSettingsPing');
        var val = document.getElementById('stGasUrl').value.trim();
        UI.setButtonLoading(btn, true, 'Menguji...', 'Tes Koneksi');
        Api.testConnection(val).then(function (r) {
          UI.toast('Server terhubung: ' + (r.app || 'NikahanKu API'), 'success');
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menguji...', 'Tes Koneksi'); });
      });

      document.getElementById('btnSettingsCopyLink').addEventListener('click', function () {
        var val = document.getElementById('stGasUrl').value.trim();
        var link = Api.buildShareLink(val);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(function () {
            UI.toast('Link akses multi-device berhasil disalin!', 'success');
          }).catch(function () {
            UI.openModal('Link Akses Multi-Device', '<p class="muted-text">Bagikan link ini ke pasangan, keluarga, atau WO:</p><input class="form-control" readonly value="' + UI.escHtml(link) + '">');
          });
        } else {
          UI.openModal('Link Akses Multi-Device', '<p class="muted-text">Bagikan link ini ke pasangan, keluarga, atau WO:</p><input class="form-control" readonly value="' + UI.escHtml(link) + '">');
        }
      });

      document.getElementById('appSettingsForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnSaveSettings');
        UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Pengaturan');
        var newGasUrl = document.getElementById('stGasUrl').value.trim();
        if (newGasUrl) Api.setGasUrl(newGasUrl);

        Api.call('settings.save', {
          entries: [
            { key: 'APP_NAME', value: document.getElementById('stAppName').value.trim() || 'NikahanKu' },
            { key: 'SESSION_HOURS', value: document.getElementById('stSessionHrs').value },
            { key: 'REMINDER_DAYS_BEFORE', value: document.getElementById('stRemDays').value },
            { key: 'BACKUP_FOLDER_ID', value: document.getElementById('stBackupId').value.trim() },
            { key: 'REMINDER_EMAILS', value: document.getElementById('stRemEmails').value.trim() }
          ]
        }).then(function () {
          Api.invalidatePrefixes(['settings.', 'dashboard.']);
          UI.toast('Pengaturan aplikasi berhasil disimpan.', 'success');
          renderAppSettingsTab(body, true);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Pengaturan'); });
      });
    });
  }

  function renderSessionsTab(body, forceRefresh) {
    body.innerHTML = '<div class="card"><div class="card-header"><h3 class="card-title">Manajemen Sesi Pengguna (#45)</h3></div><div id="sesArea"><p class="muted-text">Memuat daftar sesi...</p></div></div>';
    Api.call('sessions.list', {}, { useCache: !forceRefresh }).then(function (res) {
      var area = document.getElementById('sesArea');
      if (!res.rows.length) {
        area.innerHTML = '<div class="empty-state">Belum ada riwayat sesi.</div>';
        return;
      }
      var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>User &amp; Token</th><th>Perangkat</th><th>Masuk &amp; Kedaluwarsa</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
      for (var i = 0; i < res.rows.length; i++) {
        var r = res.rows[i];
        var active = r[8] === 'TRUE';
        t += '<tr><td><div class="cell-primary">' + UI.escHtml(r[3]) + ' (' + UI.escHtml(r[4]) + ')</div><div class="cell-meta num-tabular">' + UI.escHtml(r[1]) + '</div></td>' +
          '<td>' + UI.escHtml(r[5]) + '</td>' +
          '<td class="num-tabular"><div>' + UI.escHtml(r[6]) + '</div><div class="cell-meta">Exp: ' + UI.escHtml(r[7]) + '</div></td>' +
          '<td><span class="' + (active ? 'badge badge-success' : 'badge badge-neutral') + '">' + (active ? 'AKTIF' : 'SELESAI') + '</span></td>' +
          '<td>' + (active ? '<button type="button" class="btn btn-danger btn-sm" data-revoke="' + UI.escHtml(r[0]) + '">Cabut Sesi</button>' : '-') + '</td></tr>';
      }
      t += '</tbody></table></div>';
      area.innerHTML = t;

      area.querySelectorAll('[data-revoke]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tok = btn.getAttribute('data-revoke');
          UI.confirmDialog('Cabut Sesi', 'Paksa keluar sesi perangkat tersebut?', function () {
            Api.call('sessions.revoke', { token: tok }).then(function () {
              Api.invalidatePrefixes(['sessions.']);
              UI.toast('Sesi berhasil dinonaktifkan.', 'success');
              renderSessionsTab(body, true);
            }).catch(function (e) { UI.toast(e.message, 'error'); });
          });
        });
      });
    });
  }

  return {
    renderAutomationReports: renderAutomationReports,
    renderSettingsSecurity: renderSettingsSecurity
  };
})();
