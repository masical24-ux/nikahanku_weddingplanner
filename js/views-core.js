/**
 * NikahanKu — Core & Planning Views (#1 - #10, #32, #34, #35)
 */

window.NikahanViewsCore = (function () {
  var Api = window.NikahanApi;
  var UI = window.NikahanUI;

  function canEdit(allowedRoles) {
    var u = Api.getSavedUser();
    return u && allowedRoles.indexOf(u.role) !== -1;
  }

  /* ========================================================================
   * 1. DASHBOARD (#1, #32, #35)
   * ====================================================================== */
  function renderDashboard(container, forceRefresh) {
    container.innerHTML = '<div class="card"><p class="muted-text">Memuat ringkasan persiapan pernikahan...</p></div>';
    Api.call('dashboard.get', {}, { useCache: !forceRefresh }).then(function (res) {
      var d = res.data;
      var akadDays = d.countdown.daysToAkad;
      var resepsiDays = d.countdown.daysToResepsi;
      var akadLabel = akadDays === null ? 'Belum diatur' : (akadDays > 0 ? 'H-' + akadDays : (akadDays === 0 ? 'HARI INI' : 'H+' + Math.abs(akadDays)));
      var resepsiLabel = resepsiDays === null ? 'Belum diatur' : (resepsiDays > 0 ? 'H-' + resepsiDays : (resepsiDays === 0 ? 'HARI INI' : 'H+' + Math.abs(resepsiDays)));

      // Update global shell labels
      if (window.updateShellBranding) {
        window.updateShellBranding(d.appName, d.profile, akadLabel, d.unreadNotif);
      }

      var html = '';
      // Countdown & Profile Banner
      html += '<div class="card" style="background:linear-gradient(135deg,#2F5D50 0%,#23473D 100%);color:#FAF8F5;border:none;">';
      html += '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;">';
      html += '<div><div style="font-size:12px;opacity:0.85;text-transform:uppercase;letter-spacing:0.08em;">Persiapan Pernikahan</div>';
      html += '<h3 style="color:#FAF8F5;font-size:26px;margin:4px 0;">' + UI.escHtml(d.profile.pria) + ' &amp; ' + UI.escHtml(d.profile.wanita) + '</h3>';
      html += '<p style="margin:0;font-size:13px;opacity:0.9;">Konsep: ' + UI.escHtml(d.profile.konsep || 'Belum diisi') + ' &bull; Akad: ' + UI.escHtml(d.profile.tanggalAkad || '-') + ' &bull; Resepsi: ' + UI.escHtml(d.profile.tanggalResepsi || '-') + '</p></div>';
      html += '<div style="display:flex;gap:10px;flex-wrap:wrap;">';
      html += '<div style="background:rgba(255,255,255,0.12);padding:10px 14px;border-radius:10px;text-align:center;min-width:92px;"><div style="font-size:11px;opacity:0.85;">Akad Nikah</div><div style="font-size:20px;font-weight:700;">' + UI.escHtml(akadLabel) + '</div></div>';
      html += '<div style="background:rgba(176,141,87,0.28);padding:10px 14px;border-radius:10px;text-align:center;min-width:92px;"><div style="font-size:11px;opacity:0.9;">Resepsi</div><div style="font-size:20px;font-weight:700;">' + UI.escHtml(resepsiLabel) + '</div></div>';
      html += '</div></div></div>';

      // Quick Actions Bar
      html += '<div class="quick-actions-bar">';
      html += '<button type="button" class="quick-action-chip" data-nav="checklist">' + UI.svgIcon('checklist', 15) + '<span>Checklist Tugas</span></button>';
      html += '<button type="button" class="quick-action-chip" data-nav="finance">' + UI.svgIcon('wallet', 15) + '<span>Catat Keuangan</span></button>';
      html += '<button type="button" class="quick-action-chip" data-nav="guests">' + UI.svgIcon('users', 15) + '<span>Kelola Tamu &amp; QR</span></button>';
      html += '<button type="button" class="quick-action-chip" data-nav="weddingDay">' + UI.svgIcon('qr', 15) + '<span>Check-in Hari-H</span></button>';
      html += '<button type="button" class="quick-action-chip" data-nav="documents">' + UI.svgIcon('doc', 15) + '<span>Dokumen KUA</span></button>';
      html += '<button type="button" class="quick-action-chip" data-nav="reports">' + UI.svgIcon('download', 15) + '<span>Export PDF/Excel</span></button>';
      html += '</div>';

      // KPI Grid 3x2 (compact 2 cols on mobile, 3 cols on desktop)
      html += '<div class="kpi-grid">';
      html += kpiCard('Progres Checklist', d.checklist.progressPct + '%', d.checklist.done + ' dari ' + d.checklist.total + ' tugas selesai' + (d.checklist.overdue > 0 ? ' (' + d.checklist.overdue + ' lewat deadline)' : ''), 'checklist');
      html += kpiCard('Sisa Dana Tersedia', UI.formatRp(d.finance.sisaDana), 'Masuk ' + UI.formatRp(d.finance.totalDanaMasuk) + ' &bull; Keluar ' + UI.formatRp(d.finance.totalPengeluaran), 'wallet');
      html += kpiCard('Anggaran vs Tagihan', UI.formatRp(d.finance.totalBudgetAwal), 'Sisa tagihan vendor: ' + UI.formatRp(d.finance.sisaTagihanVendor), 'doc');
      html += kpiCard('Tamu & RSVP Hadir', d.guests.rsvpHadirPax + ' / ' + d.guests.totalPaxDiundang + ' pax', d.guests.totalUndangan + ' undangan &bull; Check-in: ' + d.guests.checkinHadirPax + ' pax', 'users');
      html += kpiCard('Status Vendor', d.vendors.deal + ' / ' + d.vendors.total + ' Deal', 'Nilai kontrak deal: ' + UI.formatRp(d.finance.totalVendorNilai), 'spark');
      html += kpiCard('Pengingat Aktif', d.unreadNotif + ' Belum Dibaca', d.upcomingEvents.length + ' agenda kalender mendatang', 'bell');
      html += '</div>';

      // Row 1: Realisasi Anggaran + Agenda Mendatang
      html += '<div class="two-col-grid">';
      html += '<div class="card"><div class="card-header"><h3 class="card-title">Realisasi Anggaran per Kategori</h3><button type="button" class="btn btn-ghost btn-sm" data-nav="finance">Lihat Detail</button></div>';
      var cats = d.finance.budgetCategories || [];
      if (cats.length === 0) {
        html += '<p class="muted-text">Belum ada data anggaran. Tambahkan di menu Wedding Budget.</p>';
      } else {
        for (var i = 0; i < cats.length; i++) {
          var c = cats[i];
          var pct = c.anggaran > 0 ? Math.min(100, Math.round((c.aktual / c.anggaran) * 100)) : (c.aktual > 0 ? 100 : 0);
          html += '<div class="bar-row"><div class="bar-row-head"><span><strong>' + UI.escHtml(c.kategori) + '</strong></span><span class="num-tabular">' + UI.formatRp(c.aktual) + ' / ' + UI.formatRp(c.anggaran) + '</span></div>';
          html += '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;background:' + (c.aktual > c.anggaran && c.anggaran > 0 ? '#B84A39' : '#2F5D50') + ';"></div></div></div>';
        }
      }
      html += '</div>';

      html += '<div class="card"><div class="card-header"><h3 class="card-title">Agenda Terdekat &amp; Pengingat</h3><button type="button" class="btn btn-ghost btn-sm" data-nav="calendar">Buka Kalender</button></div>';
      if (!d.upcomingEvents.length) {
        html += '<p class="muted-text">Belum ada agenda mendatang yang terjadwal.</p>';
      } else {
        html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Agenda</th><th>PIC</th></tr></thead><tbody>';
        for (var e = 0; e < d.upcomingEvents.length; e++) {
          var ev = d.upcomingEvents[e];
          html += '<tr><td class="num-tabular"><strong>' + UI.escHtml(ev[3]) + '</strong><div class="cell-meta">' + UI.escHtml(ev[4] || '-') + '</div></td>';
          html += '<td><div class="cell-primary">' + UI.escHtml(ev[1]) + '</div><div class="cell-meta">' + UI.escHtml(ev[2]) + ' &bull; ' + UI.escHtml(ev[6] || '-') + '</div></td>';
          html += '<td>' + UI.escHtml(ev[7] || '-') + '</td></tr>';
        }
        html += '</tbody></table></div>';
      }
      html += '</div></div>';

      // Row 2: Top Priority Tasks + Kesiapan Dokumen, Packing & Dana Keluarga
      var topPending = d.checklist.topPending || [];
      var rd = d.readiness || { docsTotal: 0, docsComplete: 0, packingTotal: 0, packingReady: 0 };
      var docsPct = rd.docsTotal > 0 ? Math.round((rd.docsComplete / rd.docsTotal) * 100) : 0;
      var packPct = rd.packingTotal > 0 ? Math.round((rd.packingReady / rd.packingTotal) * 100) : 0;

      html += '<div class="two-col-grid">';
      html += '<div class="card"><div class="card-header"><h3 class="card-title">Tugas Prioritas Terdekat</h3><button type="button" class="btn btn-ghost btn-sm" data-nav="checklist">Semua Tugas</button></div>';
      if (!topPending.length) {
        html += '<p class="muted-text">Semua tugas checklist sudah selesai atau belum ada tugas.</p>';
      } else {
        html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tugas &amp; Fase</th><th>Deadline</th><th>Aksi</th></tr></thead><tbody>';
        for (var tp = 0; tp < topPending.length; tp++) {
          var tk = topPending[tp];
          html += '<tr><td><div class="cell-primary">' + UI.escHtml(tk[1]) + '</div><div class="cell-meta">' + UI.escHtml(tk[3]) + ' &bull; PIC: ' + UI.escHtml(tk[6]) + '</div></td>';
          html += '<td class="num-tabular">' + UI.escHtml(tk[4] || '-') + '<div><span class="' + UI.badgeClass(tk[5]) + '">' + UI.escHtml(tk[5]) + '</span></div></td>';
          html += '<td><button type="button" class="btn btn-secondary btn-sm" data-dash-done="' + UI.escHtml(tk[0]) + '">Selesai</button></td></tr>';
        }
        html += '</tbody></table></div>';
      }
      html += '</div>';

      html += '<div class="card"><div class="card-header"><h3 class="card-title">Kesiapan Dokumen, Logistik &amp; Keluarga</h3></div>';
      html += '<div class="bar-row"><div class="bar-row-head"><span><strong>Kelengkapan Dokumen &amp; KUA</strong></span><span class="num-tabular">' + rd.docsComplete + ' / ' + rd.docsTotal + ' (' + docsPct + '%)</span></div>';
      html += '<div class="progress-track"><div class="progress-fill" style="width:' + docsPct + '%;"></div></div></div>';
      html += '<div class="bar-row"><div class="bar-row-head"><span><strong>Kesiapan Packing Checklist</strong></span><span class="num-tabular">' + rd.packingReady + ' / ' + rd.packingTotal + ' (' + packPct + '%)</span></div>';
      html += '<div class="progress-track"><div class="progress-fill" style="width:' + packPct + '%;background:#B08D57;"></div></div></div>';
      html += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px;">';
      html += '<div style="padding:10px;border-radius:10px;background:var(--bg-ivory);border:1px solid var(--border);"><div class="muted-text">Kontribusi Keluarga Pria</div><div class="cell-primary num-tabular" style="font-size:15px;margin-top:2px;">' + UI.formatRp(d.finance.contribPria || 0) + '</div></div>';
      html += '<div style="padding:10px;border-radius:10px;background:var(--bg-ivory);border:1px solid var(--border);"><div class="muted-text">Kontribusi Keluarga Wanita</div><div class="cell-primary num-tabular" style="font-size:15px;margin-top:2px;">' + UI.formatRp(d.finance.contribWanita || 0) + '</div></div>';
      html += '</div>';
      var recentAudit = d.recentAudit || [];
      if (recentAudit.length > 0) {
        html += '<div style="margin-top:14px;border-top:1px solid var(--border);padding-top:10px;"><div class="muted-text" style="font-weight:700;margin-bottom:6px;">Aktivitas Tim Terbaru</div>';
        for (var au = 0; au < recentAudit.length; au++) {
          var ar = recentAudit[au];
          html += '<div style="font-size:12px;padding:3px 0;display:flex;justify-content:space-between;gap:8px;"><span><strong>' + UI.escHtml(ar[2]) + '</strong> (' + UI.escHtml(ar[4]) + '): ' + UI.escHtml(ar[7]) + '</span><span class="muted-text num-tabular" style="white-space:nowrap;">' + UI.escHtml((ar[1] || '').slice(11, 16)) + '</span></div>';
        }
        html += '</div>';
      }
      html += '</div></div>';

      container.innerHTML = html;
      container.querySelectorAll('[data-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          window.navigateTo(btn.getAttribute('data-nav'));
        });
      });
      container.querySelectorAll('[data-dash-done]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tid = btn.getAttribute('data-dash-done');
          var tkItem = topPending.find(function (x) { return x[0] === tid; });
          if (!tkItem) return;
          var tr = btn.closest('tr');
          if (tr) tr.style.opacity = '0.45';
          btn.disabled = true;
          btn.textContent = 'Selesai';
          Api.call('checklist.save', {
            id: tkItem[0], judul: tkItem[1], kategori: tkItem[2], fase: tkItem[3], deadline: tkItem[4],
            prioritas: tkItem[5], pic: tkItem[6], status: 'Selesai', isAuto: tkItem[8], catatan: tkItem[9]
          }).then(function () {
            Api.invalidatePrefixes(['checklist.', 'dashboard.']);
            UI.toast('Tugas "' + tkItem[1] + '" selesai!', 'success');
            renderDashboard(container, true);
          }).catch(function (e) {
            if (tr) tr.style.opacity = '1';
            btn.disabled = false;
            UI.toast(e.message, 'error');
          });
        });
      });
    }).catch(function (err) {
      container.innerHTML = '<div class="card"><p class="muted-text">Gagal memuat dashboard: ' + UI.escHtml(err.message) + '</p></div>';
    });
  }

  function kpiCard(label, value, foot, iconName) {
    return '<div class="kpi-card">' +
      '<div class="kpi-head"><span class="kpi-label">' + UI.escHtml(label) + '</span><span class="kpi-icon">' + UI.svgIcon(iconName, 16) + '</span></div>' +
      '<div class="kpi-value">' + UI.escHtml(value) + '</div>' +
      '<div class="kpi-foot">' + foot + '</div>' +
      '</div>';
  }

  /* ========================================================================
   * 2. WEDDING PROFILE (#2)
   * ====================================================================== */
  function renderProfile(container, forceRefresh) {
    container.innerHTML = '<div class="card"><p class="muted-text">Memuat profil pernikahan...</p></div>';
    Api.call('profile.get', {}, { useCache: !forceRefresh }).then(function (res) {
      var p = res.data;
      var editable = canEdit(['PASANGAN']);
      var dis = editable ? '' : 'disabled';
      var html = '<div class="card"><div class="card-header"><div><h3 class="card-title">Identitas &amp; Konsep Pernikahan</h3><p class="muted-text">Data ini menjadi acuan otomatis untuk Countdown Hari-H dan Auto-Checklist.</p></div></div>';
      html += '<form id="profileForm"><div class="form-grid">';
      html += '<div class="form-group"><label class="form-label">Nama Calon Mempelai Pria *</label><input class="form-control" id="pfPria" required value="' + UI.escHtml(p.pria) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Nama Calon Mempelai Wanita *</label><input class="form-control" id="pfWanita" required value="' + UI.escHtml(p.wanita) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Tanggal Akad Nikah</label><input type="date" class="form-control" id="pfTglAkad" value="' + UI.escHtml(p.tanggalAkad) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Jam Akad Nikah</label><input type="time" class="form-control" id="pfJamAkad" value="' + UI.escHtml(p.jamAkad) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Tanggal Resepsi</label><input type="date" class="form-control" id="pfTglResepsi" value="' + UI.escHtml(p.tanggalResepsi) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Jam Resepsi</label><input type="time" class="form-control" id="pfJamResepsi" value="' + UI.escHtml(p.jamResepsi) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Lokasi Akad Nikah</label><input class="form-control" id="pfLokAkad" value="' + UI.escHtml(p.lokasiAkad) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Lokasi Resepsi</label><input class="form-control" id="pfLokResepsi" value="' + UI.escHtml(p.lokasiResepsi) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Konsep / Tema Pernikahan</label><input class="form-control" id="pfKonsep" value="' + UI.escHtml(p.konsep) + '" ' + dis + '></div>';
      html += '<div class="form-group"><label class="form-label">Target Jumlah Tamu (Pax)</label><input type="number" min="0" class="form-control" id="pfTarget" value="' + UI.escHtml(p.targetTamu) + '" ' + dis + '></div>';
      html += '</div>';
      if (editable) {
        html += '<div class="modal-actions"><button type="submit" class="btn btn-primary" id="btnSaveProfile">Simpan Profil Pernikahan</button></div>';
      } else {
        html += '<p class="muted-text" style="margin-top:10px;">Hanya peran Pasangan yang dapat mengubah profil utama pernikahan.</p>';
      }
      html += '</form></div>';
      container.innerHTML = html;

      var form = document.getElementById('profileForm');
      if (form && editable) {
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var btn = document.getElementById('btnSaveProfile');
          UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Profil Pernikahan');
          Api.call('profile.save', {
            pria: document.getElementById('pfPria').value.trim(),
            wanita: document.getElementById('pfWanita').value.trim(),
            tanggalAkad: document.getElementById('pfTglAkad').value,
            jamAkad: document.getElementById('pfJamAkad').value,
            tanggalResepsi: document.getElementById('pfTglResepsi').value,
            jamResepsi: document.getElementById('pfJamResepsi').value,
            lokasiAkad: document.getElementById('pfLokAkad').value.trim(),
            lokasiResepsi: document.getElementById('pfLokResepsi').value.trim(),
            konsep: document.getElementById('pfKonsep').value.trim(),
            targetTamu: parseInt(document.getElementById('pfTarget').value || '0', 10)
          }).then(function () {
            Api.invalidatePrefixes(['profile.', 'dashboard.', 'recap.']);
            UI.toast('Profil pernikahan berhasil disimpan.', 'success');
            renderProfile(container, true);
          }).catch(function (err) {
            UI.toast(err.message, 'error');
          }).finally(function () {
            UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Profil Pernikahan');
          });
        });
      }
    }).catch(function (err) {
      container.innerHTML = '<div class="card"><p class="muted-text">' + UI.escHtml(err.message) + '</p></div>';
    });
  }

  /* ========================================================================
   * 3. WEDDING CHECKLIST & AUTO CHECKLIST (#3, #34)
   * ====================================================================== */
  var checklistState = { search: '', filter: 'ALL', filter2: 'ALL', offset: 0, limit: 25 };

  function renderChecklist(container, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'WO']);
    var html = '<div class="card"><div class="toolbar"><div class="toolbar-filters">' +
      '<input class="form-control" style="max-width:220px;" id="chkSearch" placeholder="Cari tugas / PIC / fase..." value="' + UI.escHtml(checklistState.search) + '">' +
      '<select class="form-control" style="max-width:150px;" id="chkStatus"><option value="ALL">Semua Status</option><option value="Belum">Belum</option><option value="Proses">Proses</option><option value="Selesai">Selesai</option></select>' +
      '<select class="form-control" style="max-width:150px;" id="chkPrio"><option value="ALL">Semua Prioritas</option><option value="Tinggi">Tinggi</option><option value="Sedang">Sedang</option><option value="Rendah">Rendah</option></select>' +
      '</div><div class="toolbar-actions">';
    if (editable) {
      html += '<button type="button" class="btn btn-secondary" id="btnAutoChecklist">' + UI.svgIcon('spark', 15) + ' Generate Otomatis</button>';
      html += '<button type="button" class="btn btn-primary" id="btnAddChecklist">' + UI.svgIcon('plus', 15) + ' Tambah Tugas</button>';
    }
    html += '</div></div><div id="chkTableArea"><p class="muted-text">Memuat checklist...</p></div></div>';
    container.innerHTML = html;
    document.getElementById('chkStatus').value = checklistState.filter;
    document.getElementById('chkPrio').value = checklistState.filter2;

    function loadList(force) {
      Api.call('checklist.list', checklistState, { useCache: !force }).then(function (res) {
        var area = document.getElementById('chkTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada tugas checklist yang cocok. Klik "Generate Otomatis" untuk membuat jadwal berdasarkan tanggal acara.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID &amp; Fase</th><th>Tugas Persiapan</th><th>Deadline &amp; PIC</th><th>Prioritas</th><th>Status</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          t += '<tr>';
          t += '<td><div class="cell-primary num-tabular">' + UI.escHtml(r[0]) + '</div><div class="cell-meta">' + UI.escHtml(r[3]) + ' &bull; ' + UI.escHtml(r[2]) + '</div></td>';
          t += '<td><div class="cell-primary">' + UI.escHtml(r[1]) + '</div>' + (r[9] ? '<div class="cell-meta">' + UI.escHtml(r[9]) + '</div>' : '') + '</td>';
          t += '<td class="num-tabular">' + UI.escHtml(r[4] || '-') + '<div class="cell-meta">PIC: ' + UI.escHtml(r[6]) + '</div></td>';
          t += '<td><span class="' + UI.badgeClass(r[5]) + '">' + UI.escHtml(r[5]) + '</span></td>';
          t += '<td><span class="' + UI.badgeClass(r[7]) + '">' + UI.escHtml(r[7]) + '</span></td>';
          if (editable) {
            t += '<td><div class="row-actions">' +
              (r[7] !== 'Selesai' ? '<button type="button" class="btn btn-secondary btn-sm" data-action="done" data-id="' + UI.escHtml(r[0]) + '">Selesai</button>' : '') +
              '<button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-action="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button></div></td>';
          }
          t += '</tr>';
        }
        t += '</tbody></table></div>' + UI.renderPagination(res.total, res.limit, res.offset);
        area.innerHTML = t;

        area.querySelectorAll('[data-page-dir]').forEach(function (pb) {
          pb.addEventListener('click', function () {
            checklistState.offset = pb.getAttribute('data-page-dir') === 'next'
              ? checklistState.offset + checklistState.limit
              : Math.max(0, checklistState.offset - checklistState.limit);
            loadList(false);
          });
        });

        area.querySelectorAll('[data-action]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var act = btn.getAttribute('data-action');
            var id = btn.getAttribute('data-id');
            var item = res.rows.find(function (x) { return x[0] === id; });
            if (act === 'edit' && item) openChecklistModal(item, function () { loadList(true); });
            if (act === 'done' && item) {
              // Optimistic UI update immediately
              item[7] = 'Selesai';
              var trEl = btn.closest('tr');
              if (trEl) {
                var badgeEl = trEl.querySelectorAll('td')[4] && trEl.querySelectorAll('td')[4].querySelector('.badge');
                if (badgeEl) {
                  badgeEl.className = UI.badgeClass('Selesai');
                  badgeEl.textContent = 'Selesai';
                }
                btn.remove();
              }
              Api.call('checklist.save', {
                id: item[0], judul: item[1], kategori: item[2], fase: item[3], deadline: item[4],
                prioritas: item[5], pic: item[6], status: 'Selesai', isAuto: item[8], catatan: item[9]
              }).then(function () {
                Api.invalidatePrefixes(['checklist.', 'dashboard.']);
                UI.toast('Tugas ditandai selesai.', 'success');
              }).catch(function (e) {
                UI.toast(e.message, 'error');
                loadList(true);
              });
            }
            if (act === 'del') {
              UI.confirmDialog('Hapus Tugas', 'Hapus tugas ' + id + '?', function () {
                Api.call('checklist.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['checklist.', 'dashboard.']);
                  UI.toast('Tugas dihapus.', 'success');
                  loadList(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      }).catch(function (err) {
        document.getElementById('chkTableArea').innerHTML = '<p class="muted-text">' + UI.escHtml(err.message) + '</p>';
      });
    }

    document.getElementById('chkSearch').addEventListener('input', function (e) {
      checklistState.search = e.target.value;
      checklistState.offset = 0;
      loadList(false);
    });
    document.getElementById('chkStatus').addEventListener('change', function (e) {
      checklistState.filter = e.target.value;
      checklistState.offset = 0;
      loadList(false);
    });
    document.getElementById('chkPrio').addEventListener('change', function (e) {
      checklistState.filter2 = e.target.value;
      checklistState.offset = 0;
      loadList(false);
    });
    if (editable) {
      document.getElementById('btnAddChecklist').addEventListener('click', function () {
        openChecklistModal(null, function () { loadList(true); });
      });
      document.getElementById('btnAutoChecklist').addEventListener('click', function () {
        var b = document.getElementById('btnAutoChecklist');
        UI.setButtonLoading(b, true, 'Membuat...', 'Generate Otomatis');
        Api.call('checklist.generateAuto', {}).then(function (r) {
          Api.invalidatePrefixes(['checklist.', 'dashboard.']);
          UI.toast('Berhasil menambahkan ' + r.added + ' tugas persiapan otomatis.', 'success');
          loadList(true);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(b, false, 'Membuat...', 'Generate Otomatis'); });
      });
    }
    loadList(!!forceRefresh);
  }

  function openChecklistModal(item, onSaved) {
    var html = '<form id="chkModalForm"><div class="form-grid">' +
      '<div class="form-group full"><label class="form-label">Judul Tugas *</label><input class="form-control" id="fChkJudul" required value="' + UI.escHtml(item ? item[1] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Kategori</label><input class="form-control" id="fChkKat" value="' + UI.escHtml(item ? item[2] : 'Umum') + '"></div>' +
      '<div class="form-group"><label class="form-label">Fase Timeline</label><input class="form-control" id="fChkFase" placeholder="cth: H-60" value="' + UI.escHtml(item ? item[3] : 'H-30') + '"></div>' +
      '<div class="form-group"><label class="form-label">Deadline</label><input type="date" class="form-control" id="fChkDeadline" value="' + UI.escHtml(item ? item[4] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Prioritas</label><select class="form-control" id="fChkPrio"><option>Tinggi</option><option>Sedang</option><option>Rendah</option></select></div>' +
      '<div class="form-group"><label class="form-label">Penanggung Jawab (PIC)</label><input class="form-control" id="fChkPic" value="' + UI.escHtml(item ? item[6] : 'Pasangan') + '"></div>' +
      '<div class="form-group"><label class="form-label">Status</label><select class="form-control" id="fChkStatus"><option>Belum</option><option>Proses</option><option>Selesai</option></select></div>' +
      '<div class="form-group full"><label class="form-label">Catatan</label><textarea class="form-control" id="fChkCatatan">' + UI.escHtml(item ? item[9] : '') + '</textarea></div>' +
      '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelChk">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveChk">Simpan Tugas</button></div></form>';
    UI.openModal(item ? 'Edit Tugas (' + item[0] + ')' : 'Tambah Tugas Checklist', html);
    document.getElementById('fChkPrio').value = item ? item[5] : 'Sedang';
    document.getElementById('fChkStatus').value = item ? item[7] : 'Belum';
    document.getElementById('btnCancelChk').onclick = UI.closeModal;
    document.getElementById('chkModalForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('btnSaveChk');
      UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Tugas');
      Api.call('checklist.save', {
        id: item ? item[0] : '',
        judul: document.getElementById('fChkJudul').value.trim(),
        kategori: document.getElementById('fChkKat').value.trim(),
        fase: document.getElementById('fChkFase').value.trim(),
        deadline: document.getElementById('fChkDeadline').value,
        prioritas: document.getElementById('fChkPrio').value,
        pic: document.getElementById('fChkPic').value.trim(),
        status: document.getElementById('fChkStatus').value,
        isAuto: item ? item[8] : 'FALSE',
        catatan: document.getElementById('fChkCatatan').value.trim()
      }).then(function () {
        Api.invalidatePrefixes(['checklist.', 'dashboard.']);
        UI.closeModal();
        UI.toast('Tugas checklist berhasil disimpan.', 'success');
        onSaved();
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Tugas'); });
    });
  }

  /* ========================================================================
   * 4. WEDDING BUDGET (#4)
   * ====================================================================== */
  var budgetState = { search: '', filter: 'ALL', offset: 0, limit: 30 };

  function renderBudget(container, forceRefresh) {
    var editable = canEdit(['PASANGAN']);
    var html = '<div id="budgetKpi"></div><div class="card"><div class="toolbar"><div class="toolbar-filters">' +
      '<input class="form-control" style="max-width:240px;" id="bdgSearch" placeholder="Cari kategori / item anggaran..." value="' + UI.escHtml(budgetState.search) + '">' +
      '</div><div class="toolbar-actions">' +
      (editable ? '<button type="button" class="btn btn-primary" id="btnAddBudget">' + UI.svgIcon('plus', 15) + ' Tambah Anggaran</button>' : '') +
      '</div></div><div id="bdgTableArea"><p class="muted-text">Memuat anggaran...</p></div></div>';
    container.innerHTML = html;

    function loadList(force) {
      Api.call('budget.list', budgetState, { useCache: !force }).then(function (res) {
        var s = res.summary || { totalAnggaranAwal: 0, totalEstimasi: 0 };
        document.getElementById('budgetKpi').innerHTML = '<div class="kpi-grid-2">' +
          kpiCard('Total Anggaran Awal', UI.formatRp(s.totalAnggaranAwal), 'Plafon dana pernikahan yang direncanakan', 'wallet') +
          kpiCard('Total Estimasi Biaya', UI.formatRp(s.totalEstimasi), 'Selisih perencanaan: ' + UI.formatRp(s.totalAnggaranAwal - s.totalEstimasi), 'doc') +
          '</div>';

        var area = document.getElementById('bdgTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada pos anggaran.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID &amp; Kategori</th><th>Item Anggaran</th><th>Anggaran Awal</th><th>Estimasi Biaya</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          t += '<tr><td><div class="cell-primary num-tabular">' + UI.escHtml(r[0]) + '</div><div class="cell-meta">' + UI.escHtml(r[1]) + '</div></td>' +
            '<td><div class="cell-primary">' + UI.escHtml(r[2]) + '</div>' + (r[5] ? '<div class="cell-meta">' + UI.escHtml(r[5]) + '</div>' : '') + '</td>' +
            '<td class="num-tabular">' + UI.formatRp(r[3]) + '</td>' +
            '<td class="num-tabular">' + UI.formatRp(r[4]) + '</td>' +
            (editable ? '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button><button type="button" class="btn btn-ghost btn-sm" data-action="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button></div></td>' : '') +
            '</tr>';
        }
        t += '</tbody></table></div>' + UI.renderPagination(res.total, res.limit, res.offset);
        area.innerHTML = t;

        area.querySelectorAll('[data-page-dir]').forEach(function (pb) {
          pb.addEventListener('click', function () {
            budgetState.offset = pb.getAttribute('data-page-dir') === 'next' ? budgetState.offset + budgetState.limit : Math.max(0, budgetState.offset - budgetState.limit);
            loadList(false);
          });
        });
        area.querySelectorAll('[data-action]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var item = res.rows.find(function (x) { return x[0] === id; });
            if (btn.getAttribute('data-action') === 'edit' && item) openBudgetModal(item, function () { loadList(true); });
            if (btn.getAttribute('data-action') === 'del') {
              UI.confirmDialog('Hapus Anggaran', 'Hapus pos anggaran ' + id + '?', function () {
                Api.call('budget.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['budget.', 'dashboard.', 'finance.']);
                  UI.toast('Anggaran dihapus.', 'success');
                  loadList(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }

    document.getElementById('bdgSearch').addEventListener('input', function (e) {
      budgetState.search = e.target.value;
      budgetState.offset = 0;
      loadList(false);
    });
    if (editable) {
      document.getElementById('btnAddBudget').addEventListener('click', function () {
        openBudgetModal(null, function () { loadList(true); });
      });
    }
    loadList(!!forceRefresh);
  }

  function openBudgetModal(item, onSaved) {
    var html = '<form id="bdgForm"><div class="form-grid">' +
      '<div class="form-group"><label class="form-label">Kategori *</label><input class="form-control" id="fBdgKat" required placeholder="Venue / Catering / Dekorasi" value="' + UI.escHtml(item ? item[1] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Item Anggaran *</label><input class="form-control" id="fBdgItem" required value="' + UI.escHtml(item ? item[2] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Anggaran Awal (Rp)</label><input type="number" min="0" class="form-control" id="fBdgAwal" value="' + UI.escHtml(item ? item[3] : '0') + '"></div>' +
      '<div class="form-group"><label class="form-label">Estimasi Biaya (Rp)</label><input type="number" min="0" class="form-control" id="fBdgEst" value="' + UI.escHtml(item ? item[4] : '0') + '"></div>' +
      '<div class="form-group full"><label class="form-label">Catatan</label><textarea class="form-control" id="fBdgCat">' + UI.escHtml(item ? item[5] : '') + '</textarea></div>' +
      '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelBdg">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveBdg">Simpan</button></div></form>';
    UI.openModal(item ? 'Edit Anggaran (' + item[0] + ')' : 'Tambah Pos Anggaran', html);
    document.getElementById('btnCancelBdg').onclick = UI.closeModal;
    document.getElementById('bdgForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('btnSaveBdg');
      UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan');
      Api.call('budget.save', {
        id: item ? item[0] : '',
        kategori: document.getElementById('fBdgKat').value.trim(),
        item: document.getElementById('fBdgItem').value.trim(),
        anggaranAwal: document.getElementById('fBdgAwal').value,
        estimasi: document.getElementById('fBdgEst').value,
        catatan: document.getElementById('fBdgCat').value.trim()
      }).then(function () {
        Api.invalidatePrefixes(['budget.', 'dashboard.', 'finance.']);
        UI.closeModal();
        UI.toast('Anggaran disimpan.', 'success');
        onSaved();
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan'); });
    });
  }

  /* ========================================================================
   * 5. VENDOR MANAGEMENT (#5)
   * ====================================================================== */
  var vendorState = { search: '', filter: 'ALL', offset: 0, limit: 25 };

  function renderVendors(container, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'WO']);
    var canDel = canEdit(['PASANGAN']);
    var html = '<div class="card"><div class="toolbar"><div class="toolbar-filters">' +
      '<input class="form-control" style="max-width:220px;" id="vndSearch" placeholder="Cari vendor / paket / kontak..." value="' + UI.escHtml(vendorState.search) + '">' +
      '<select class="form-control" style="max-width:170px;" id="vndStatus"><option value="ALL">Semua Status</option><option>Survey / Penawaran</option><option>Deal / DP</option><option>Lunas</option><option>Batal</option></select>' +
      '</div><div class="toolbar-actions">' +
      (editable ? '<button type="button" class="btn btn-primary" id="btnAddVendor">' + UI.svgIcon('plus', 15) + ' Tambah Vendor</button>' : '') +
      '</div></div><div id="vndTableArea"><p class="muted-text">Memuat vendor...</p></div></div>';
    container.innerHTML = html;
    document.getElementById('vndStatus').value = vendorState.filter;

    function loadList(force) {
      Api.call('vendors.list', vendorState, { useCache: !force }).then(function (res) {
        var area = document.getElementById('vndTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada data vendor.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Vendor &amp; Kategori</th><th>Paket &amp; Harga</th><th>Kontak / WA</th><th>Status</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          var waUrl = UI.normalizeWaUrl(r[4], 'Halo ' + r[3] + ' (' + r[1] + '), kami ingin koordinasi persiapan pernikahan.');
          t += '<tr>';
          t += '<td><div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[0]) + ' &bull; ' + UI.escHtml(r[2]) + '</div></td>';
          t += '<td><div>' + UI.escHtml(r[5] || '-') + '</div><div class="cell-primary num-tabular">' + UI.formatRp(r[6]) + '</div></td>';
          t += '<td><div>' + UI.escHtml(r[3] || '-') + '</div>' + (waUrl ? '<a class="btn btn-ghost btn-sm" style="margin-top:4px;" target="_blank" rel="noopener" href="' + UI.escHtml(waUrl) + '">Chat WA</a>' : '') + '</td>';
          t += '<td><span class="' + UI.badgeClass(r[7]) + '">' + UI.escHtml(r[7]) + '</span></td>';
          if (editable) {
            t += '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button>' +
              (canDel ? '<button type="button" class="btn btn-ghost btn-sm" data-action="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button>' : '') + '</div></td>';
          }
          t += '</tr>';
        }
        t += '</tbody></table></div>' + UI.renderPagination(res.total, res.limit, res.offset);
        area.innerHTML = t;

        area.querySelectorAll('[data-page-dir]').forEach(function (pb) {
          pb.addEventListener('click', function () {
            vendorState.offset = pb.getAttribute('data-page-dir') === 'next' ? vendorState.offset + vendorState.limit : Math.max(0, vendorState.offset - vendorState.limit);
            loadList(false);
          });
        });
        area.querySelectorAll('[data-action]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var item = res.rows.find(function (x) { return x[0] === id; });
            if (btn.getAttribute('data-action') === 'edit' && item) openVendorModal(item, function () { loadList(true); });
            if (btn.getAttribute('data-action') === 'del') {
              UI.confirmDialog('Hapus Vendor', 'Hapus vendor ' + id + '?', function () {
                Api.call('vendors.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['vendors.', 'dashboard.', 'vendorPayments.']);
                  UI.toast('Vendor dihapus.', 'success');
                  loadList(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }

    document.getElementById('vndSearch').addEventListener('input', function (e) { vendorState.search = e.target.value; vendorState.offset = 0; loadList(false); });
    document.getElementById('vndStatus').addEventListener('change', function (e) { vendorState.filter = e.target.value; vendorState.offset = 0; loadList(false); });
    if (editable) {
      document.getElementById('btnAddVendor').addEventListener('click', function () { openVendorModal(null, function () { loadList(true); }); });
    }
    loadList(!!forceRefresh);
  }

  function openVendorModal(item, onSaved) {
    var html = '<form id="vndForm"><div class="form-grid">' +
      '<div class="form-group"><label class="form-label">Nama Vendor *</label><input class="form-control" id="fVndNama" required value="' + UI.escHtml(item ? item[1] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Kategori</label><input class="form-control" id="fVndKat" placeholder="Catering / Dekorasi / MUA / Foto" value="' + UI.escHtml(item ? item[2] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Nama Kontak / PIC</label><input class="form-control" id="fVndKontak" value="' + UI.escHtml(item ? item[3] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">No. WhatsApp</label><input class="form-control" id="fVndWa" placeholder="0812..." value="' + UI.escHtml(item ? item[4] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Layanan / Paket</label><input class="form-control" id="fVndPaket" value="' + UI.escHtml(item ? item[5] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Harga Paket (Rp)</label><input type="number" min="0" class="form-control" id="fVndHarga" value="' + UI.escHtml(item ? item[6] : '0') + '"></div>' +
      '<div class="form-group"><label class="form-label">Status Pemesanan</label><select class="form-control" id="fVndStatus"><option>Survey / Penawaran</option><option>Deal / DP</option><option>Lunas</option><option>Batal</option></select></div>' +
      '<div class="form-group full"><label class="form-label">Catatan</label><textarea class="form-control" id="fVndCat">' + UI.escHtml(item ? item[8] : '') + '</textarea></div>' +
      '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelVnd">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveVnd">Simpan Vendor</button></div></form>';
    UI.openModal(item ? 'Edit Vendor (' + item[0] + ')' : 'Tambah Vendor Baru', html);
    document.getElementById('fVndStatus').value = item ? item[7] : 'Survey / Penawaran';
    document.getElementById('btnCancelVnd').onclick = UI.closeModal;
    document.getElementById('vndForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('btnSaveVnd');
      UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Vendor');
      Api.call('vendors.save', {
        id: item ? item[0] : '',
        nama: document.getElementById('fVndNama').value.trim(),
        kategori: document.getElementById('fVndKat').value.trim(),
        kontak: document.getElementById('fVndKontak').value.trim(),
        whatsapp: document.getElementById('fVndWa').value.trim(),
        paket: document.getElementById('fVndPaket').value.trim(),
        harga: document.getElementById('fVndHarga').value,
        status: document.getElementById('fVndStatus').value,
        catatan: document.getElementById('fVndCat').value.trim()
      }).then(function () {
        Api.invalidatePrefixes(['vendors.', 'dashboard.', 'vendorPayments.']);
        UI.closeModal();
        UI.toast('Vendor berhasil disimpan.', 'success');
        onSaved();
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Vendor'); });
    });
  }

  /* ========================================================================
   * 6 & 7. GUEST MANAGEMENT & RSVP + QR CODE + WHATSAPP (#6, #7)
   * ====================================================================== */
  var guestState = { search: '', filter: 'ALL', filter2: 'ALL', offset: 0, limit: 25 };

  function renderGuests(container, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'KELUARGA', 'WO']);
    var canDel = canEdit(['PASANGAN']);
    var html = '<div id="guestKpi"></div><div class="card"><div class="toolbar"><div class="toolbar-filters">' +
      '<input class="form-control" style="max-width:220px;" id="gstSearch" placeholder="Cari nama tamu / QR / WA..." value="' + UI.escHtml(guestState.search) + '">' +
      '<select class="form-control" style="max-width:170px;" id="gstRsvp"><option value="ALL">Semua RSVP</option><option>Belum Konfirmasi</option><option>Hadir</option><option>Ragu</option><option>Tidak Hadir</option></select>' +
      '</div><div class="toolbar-actions">' +
      (editable ? '<button type="button" class="btn btn-primary" id="btnAddGuest">' + UI.svgIcon('plus', 15) + ' Tambah Tamu</button>' : '') +
      '</div></div><div id="gstTableArea"><p class="muted-text">Memuat daftar tamu...</p></div></div>';
    container.innerHTML = html;
    document.getElementById('gstRsvp').value = guestState.filter;

    function loadList(force) {
      Api.call('guests.list', guestState, { useCache: !force }).then(function (res) {
        var s = res.summary || {};
        document.getElementById('guestKpi').innerHTML = '<div class="kpi-grid">' +
          kpiCard('Total Undangan', String(s.totalUndangan || 0) + ' Grup', (s.totalPax || 0) + ' total pax diundang', 'users') +
          kpiCard('Perkiraan Hadir (RSVP)', String(s.rsvpHadirPax || 0) + ' Pax', 'Ragu: ' + (s.rsvpRagu || 0) + ' &bull; Tidak Hadir: ' + (s.rsvpTidak || 0), 'checklist') +
          kpiCard('Sudah Check-in Hari-H', String(s.checkinHadirPax || 0) + ' Pax', 'Belum konfirmasi: ' + (s.rsvpBelum || 0) + ' undangan', 'qr') +
          '</div>';

        var area = document.getElementById('gstTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada tamu yang cocok.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tamu &amp; Kode QR</th><th>Kategori &amp; Pax</th><th>RSVP</th><th>Check-in</th><th>Aksi</th></tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          t += '<tr>';
          t += '<td><div class="cell-primary">' + UI.escHtml(r[2]) + '</div><div class="cell-meta num-tabular">' + UI.escHtml(r[1]) + (r[12] ? ' &bull; Meja: ' + UI.escHtml(r[12]) : '') + '</div></td>';
          t += '<td><div>' + UI.escHtml(r[3]) + '</div><div class="cell-meta num-tabular">' + UI.escHtml(r[4]) + ' undangan &bull; est. ' + UI.escHtml(r[8]) + ' hadir</div></td>';
          t += '<td><span class="' + UI.badgeClass(r[7]) + '">' + UI.escHtml(r[7]) + '</span></td>';
          t += '<td><span class="' + UI.badgeClass(r[9]) + '">' + UI.escHtml(r[9]) + '</span>' + (r[10] ? '<div class="cell-meta num-tabular">' + UI.escHtml(r[10]) + '</div>' : '') + '</td>';
          t += '<td><div class="row-actions">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-action="qr" data-id="' + UI.escHtml(r[0]) + '">QR &amp; WA</button>' +
            (editable ? '<button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button>' : '') +
            (canDel ? '<button type="button" class="btn btn-ghost btn-sm" data-action="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button>' : '') +
            '</div></td></tr>';
        }
        t += '</tbody></table></div>' + UI.renderPagination(res.total, res.limit, res.offset);
        area.innerHTML = t;

        area.querySelectorAll('[data-page-dir]').forEach(function (pb) {
          pb.addEventListener('click', function () {
            guestState.offset = pb.getAttribute('data-page-dir') === 'next' ? guestState.offset + guestState.limit : Math.max(0, guestState.offset - guestState.limit);
            loadList(false);
          });
        });
        area.querySelectorAll('[data-action]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var act = btn.getAttribute('data-action');
            var id = btn.getAttribute('data-id');
            var item = res.rows.find(function (x) { return x[0] === id; });
            if (act === 'qr' && item) openGuestQrModal(item);
            if (act === 'edit' && item) openGuestModal(item, function () { loadList(true); });
            if (act === 'del') {
              UI.confirmDialog('Hapus Tamu', 'Hapus tamu ' + (item ? item[2] : id) + '?', function () {
                Api.call('guests.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['guests.', 'dashboard.', 'recap.']);
                  UI.toast('Tamu dihapus.', 'success');
                  loadList(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }

    document.getElementById('gstSearch').addEventListener('input', function (e) { guestState.search = e.target.value; guestState.offset = 0; loadList(false); });
    document.getElementById('gstRsvp').addEventListener('change', function (e) { guestState.filter = e.target.value; guestState.offset = 0; loadList(false); });
    if (editable) {
      document.getElementById('btnAddGuest').addEventListener('click', function () { openGuestModal(null, function () { loadList(true); }); });
    }
    loadList(!!forceRefresh);
  }

  function openGuestQrModal(item) {
    var msg = 'Assalamualaikum / Salam hangat Bapak/Ibu/Saudara/i ' + item[2] + '.\n' +
      'Kami mengundang Anda untuk menghadiri acara pernikahan kami.\n' +
      'Kode Check-in QR Anda: ' + item[1] + ' (' + item[4] + ' orang).\n' +
      'Mohon konfirmasi kehadiran (RSVP) melalui balasan pesan ini. Terima kasih.';
    var waUrl = UI.normalizeWaUrl(item[5], msg);
    var html = '<div class="qr-preview-box">' +
      '<div style="text-align:center;"><div style="font-size:18px;font-weight:700;">' + UI.escHtml(item[2]) + '</div>' +
      '<div class="muted-text">Kode Tamu: <strong class="num-tabular">' + UI.escHtml(item[1]) + '</strong> &bull; ' + UI.escHtml(item[3]) + ' (' + UI.escHtml(item[4]) + ' pax)</div></div>' +
      '<div id="guestQrCanvas" style="padding:10px;background:#fff;border-radius:10px;border:1px solid #E6DFD5;"></div>' +
      '<div class="row-actions">' +
      '<button type="button" class="btn btn-primary" id="btnDownloadQr">Unduh PNG QR</button>' +
      (waUrl ? '<a class="btn btn-secondary" target="_blank" rel="noopener" href="' + UI.escHtml(waUrl) + '">Kirim via WhatsApp</a>' : '<span class="muted-text">Nomor WA belum diisi</span>') +
      '</div></div>';
    UI.openModal('Kartu QR Tamu Undangan', html);

    var targetEl = document.getElementById('guestQrCanvas');
    if (typeof QRCode !== 'undefined') {
      new QRCode(targetEl, {
        text: item[1],
        width: 196,
        height: 196,
        colorDark: '#1E2422',
        colorLight: '#FFFFFF'
      });
    } else {
      targetEl.textContent = item[1];
    }

    document.getElementById('btnDownloadQr').addEventListener('click', function () {
      var canvas = targetEl.querySelector('canvas');
      var img = targetEl.querySelector('img');
      var dataUrl = canvas ? canvas.toDataURL('image/png') : (img ? img.src : '');
      if (!dataUrl) {
        UI.toast('Gambar QR belum siap.', 'error');
        return;
      }
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'QR-' + item[1] + '-' + item[2].replace(/[^a-zA-Z0-9]/g, '_') + '.png';
      a.click();
    });
  }

  function openGuestModal(item, onSaved) {
    var html = '<form id="gstForm"><div class="form-grid">' +
      '<div class="form-group"><label class="form-label">Nama Tamu / Keluarga *</label><input class="form-control" id="fGstNama" required value="' + UI.escHtml(item ? item[2] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Kategori Undangan</label><select class="form-control" id="fGstKat"><option>Keluarga Pria</option><option>Keluarga Wanita</option><option>VIP Keluarga</option><option>Teman / Rekan Kerja</option><option>Tetangga / Umum</option></select></div>' +
      '<div class="form-group"><label class="form-label">Jumlah Tamu Undangan</label><input type="number" min="1" class="form-control" id="fGstJml" value="' + UI.escHtml(item ? item[4] : '2') + '"></div>' +
      '<div class="form-group"><label class="form-label">No. WhatsApp</label><input class="form-control" id="fGstWa" placeholder="0812..." value="' + UI.escHtml(item ? item[5] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Status RSVP</label><select class="form-control" id="fGstRsvp"><option>Belum Konfirmasi</option><option>Hadir</option><option>Ragu</option><option>Tidak Hadir</option></select></div>' +
      '<div class="form-group"><label class="form-label">Perkiraan Hadir (Pax)</label><input type="number" min="0" class="form-control" id="fGstEst" value="' + UI.escHtml(item ? item[8] : '2') + '"></div>' +
      '<div class="form-group"><label class="form-label">Meja / Sesi</label><input class="form-control" id="fGstMeja" placeholder="cth: VIP-1 / Sesi Siang" value="' + UI.escHtml(item ? item[12] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Alamat</label><input class="form-control" id="fGstAlamat" value="' + UI.escHtml(item ? item[6] : '') + '"></div>' +
      '<div class="form-group full"><label class="form-label">Catatan</label><textarea class="form-control" id="fGstCat">' + UI.escHtml(item ? item[13] : '') + '</textarea></div>' +
      '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelGst">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveGst">Simpan Tamu</button></div></form>';
    UI.openModal(item ? 'Edit Tamu (' + item[1] + ')' : 'Tambah Tamu Undangan', html);
    if (item) {
      document.getElementById('fGstKat').value = item[3];
      document.getElementById('fGstRsvp').value = item[7];
    }
    document.getElementById('btnCancelGst').onclick = UI.closeModal;
    document.getElementById('gstForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('btnSaveGst');
      UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Tamu');
      Api.call('guests.save', {
        id: item ? item[0] : '',
        kodeQr: item ? item[1] : '',
        nama: document.getElementById('fGstNama').value.trim(),
        kategori: document.getElementById('fGstKat').value,
        jumlahUndangan: document.getElementById('fGstJml').value,
        whatsapp: document.getElementById('fGstWa').value.trim(),
        alamat: document.getElementById('fGstAlamat').value.trim(),
        statusRsvp: document.getElementById('fGstRsvp').value,
        perkiraanHadir: document.getElementById('fGstEst').value,
        statusCheckin: item ? item[9] : 'Belum',
        waktuCheckin: item ? item[10] : '',
        jumlahAktual: item ? item[11] : '0',
        mejaSesi: document.getElementById('fGstMeja').value.trim(),
        catatan: document.getElementById('fGstCat').value.trim()
      }).then(function () {
        Api.invalidatePrefixes(['guests.', 'dashboard.', 'recap.']);
        UI.closeModal();
        UI.toast('Data tamu & QR Code berhasil disimpan.', 'success');
        onSaved();
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Tamu'); });
    });
  }

  /* ========================================================================
   * 8 & 9. WEDDING CALENDAR & TIMELINE (#8, #9)
   * ====================================================================== */
  var calTab = 'calendar';

  function renderCalendarTimeline(container, forceRefresh) {
    var html = '<div class="subtab-bar">' +
      '<button type="button" class="subtab-btn ' + (calTab === 'calendar' ? 'active' : '') + '" data-caltab="calendar">Wedding Calendar</button>' +
      '<button type="button" class="subtab-btn ' + (calTab === 'timeline' ? 'active' : '') + '" data-caltab="timeline">Wedding Timeline (Tahapan H-)</button>' +
      '</div><div id="calTimelineBody"></div>';
    container.innerHTML = html;
    container.querySelectorAll('[data-caltab]').forEach(function (b) {
      b.addEventListener('click', function () {
        calTab = b.getAttribute('data-caltab');
        renderCalendarTimeline(container, false);
      });
    });

    var body = document.getElementById('calTimelineBody');
    if (calTab === 'calendar') renderCalendarTab(body, forceRefresh);
    else renderTimelineTab(body, forceRefresh);
  }

  function renderCalendarTab(body, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'KELUARGA', 'WO']);
    var canDel = canEdit(['PASANGAN', 'WO']);
    body.innerHTML = '<div class="card"><div class="toolbar"><div class="toolbar-filters"><input class="form-control" style="max-width:240px;" id="calSearch" placeholder="Cari agenda / lokasi / PIC..."></div>' +
      '<div class="toolbar-actions">' + (editable ? '<button type="button" class="btn btn-primary" id="btnAddCal">' + UI.svgIcon('plus', 15) + ' Tambah Agenda</button>' : '') + '</div></div>' +
      '<div id="calTableArea"><p class="muted-text">Memuat kalender...</p></div></div>';

    var calState = { search: '', filter: 'ALL', offset: 0, limit: 30 };
    function loadCal(force) {
      Api.call('calendar.list', calState, { useCache: !force }).then(function (res) {
        var area = document.getElementById('calTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada agenda kalender.</div>';
          return;
        }
        var rows = res.rows.slice().sort(function (a, b) { return a[3] > b[3] ? 1 : -1; });
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal &amp; Jam</th><th>Agenda</th><th>Lokasi &amp; PIC</th><th>Status</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          t += '<tr><td class="num-tabular"><strong>' + UI.escHtml(r[3]) + '</strong><div class="cell-meta">' + UI.escHtml((r[4] || '-') + ' - ' + (r[5] || '-')) + '</div></td>' +
            '<td><div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + '</div></td>' +
            '<td><div>' + UI.escHtml(r[6] || '-') + '</div><div class="cell-meta">PIC: ' + UI.escHtml(r[7] || '-') + '</div></td>' +
            '<td><span class="' + UI.badgeClass(r[8]) + '">' + UI.escHtml(r[8]) + '</span></td>' +
            (editable ? '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button>' + (canDel ? '<button type="button" class="btn btn-ghost btn-sm" data-action="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button>' : '') + '</div></td>' : '') +
            '</tr>';
        }
        t += '</tbody></table></div>';
        area.innerHTML = t;
        area.querySelectorAll('[data-action]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var item = rows.find(function (x) { return x[0] === id; });
            if (btn.getAttribute('data-action') === 'edit' && item) openCalendarModal(item, function () { loadCal(true); });
            if (btn.getAttribute('data-action') === 'del') {
              UI.confirmDialog('Hapus Agenda', 'Hapus agenda ' + id + '?', function () {
                Api.call('calendar.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['calendar.', 'dashboard.']);
                  UI.toast('Agenda dihapus.', 'success');
                  loadCal(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }
    document.getElementById('calSearch').addEventListener('input', function (e) { calState.search = e.target.value; loadCal(false); });
    if (editable) {
      document.getElementById('btnAddCal').addEventListener('click', function () { openCalendarModal(null, function () { loadCal(true); }); });
    }
    loadCal(!!forceRefresh);
  }

  function openCalendarModal(item, onSaved) {
    var html = '<form id="calForm"><div class="form-grid">' +
      '<div class="form-group full"><label class="form-label">Judul Agenda *</label><input class="form-control" id="fCalJudul" required value="' + UI.escHtml(item ? item[1] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Jenis Kegiatan</label><select class="form-control" id="fCalJenis"><option>Pertemuan Vendor</option><option>Pembayaran Vendor</option><option>Fitting &amp; Trial</option><option>Survei &amp; Test Food</option><option>Administrasi KUA</option><option>Agenda Persiapan</option></select></div>' +
      '<div class="form-group"><label class="form-label">Tanggal *</label><input type="date" class="form-control" id="fCalTgl" required value="' + UI.escHtml(item ? item[3] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Jam Mulai</label><input type="time" class="form-control" id="fCalMulai" value="' + UI.escHtml(item ? item[4] : '10:00') + '"></div>' +
      '<div class="form-group"><label class="form-label">Jam Selesai</label><input type="time" class="form-control" id="fCalSelesai" value="' + UI.escHtml(item ? item[5] : '12:00') + '"></div>' +
      '<div class="form-group"><label class="form-label">Lokasi</label><input class="form-control" id="fCalLok" value="' + UI.escHtml(item ? item[6] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">PIC</label><input class="form-control" id="fCalPic" value="' + UI.escHtml(item ? item[7] : 'Pasangan') + '"></div>' +
      '<div class="form-group"><label class="form-label">Status</label><select class="form-control" id="fCalStatus"><option>Terjadwal</option><option>Selesai</option><option>Batal</option></select></div>' +
      '<div class="form-group full"><label class="form-label">Catatan</label><textarea class="form-control" id="fCalCat">' + UI.escHtml(item ? item[10] : '') + '</textarea></div>' +
      '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelCal">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveCal">Simpan Agenda</button></div></form>';
    UI.openModal(item ? 'Edit Agenda (' + item[0] + ')' : 'Tambah Agenda Kalender', html);
    if (item) {
      document.getElementById('fCalJenis').value = item[2];
      document.getElementById('fCalStatus').value = item[8];
    }
    document.getElementById('btnCancelCal').onclick = UI.closeModal;
    document.getElementById('calForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('btnSaveCal');
      UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Agenda');
      Api.call('calendar.save', {
        id: item ? item[0] : '',
        judul: document.getElementById('fCalJudul').value.trim(),
        jenis: document.getElementById('fCalJenis').value,
        tanggal: document.getElementById('fCalTgl').value,
        jamMulai: document.getElementById('fCalMulai').value,
        jamSelesai: document.getElementById('fCalSelesai').value,
        lokasi: document.getElementById('fCalLok').value.trim(),
        pic: document.getElementById('fCalPic').value.trim(),
        status: document.getElementById('fCalStatus').value,
        catatan: document.getElementById('fCalCat').value.trim()
      }).then(function () {
        Api.invalidatePrefixes(['calendar.', 'dashboard.']);
        UI.closeModal();
        UI.toast('Agenda berhasil disimpan.', 'success');
        onSaved();
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Agenda'); });
    });
  }

  function renderTimelineTab(body, forceRefresh) {
    body.innerHTML = '<div class="card"><p class="muted-text">Menyusun tahapan timeline persiapan...</p></div>';
    Api.call('checklist.list', { limit: 200, offset: 0 }, { useCache: !forceRefresh }).then(function (res) {
      var groups = {};
      var order = [];
      for (var i = 0; i < res.rows.length; i++) {
        var fase = res.rows[i][3] || 'Lainnya';
        if (!groups[fase]) {
          groups[fase] = [];
          order.push(fase);
        }
        groups[fase].push(res.rows[i]);
      }
      if (!order.length) {
        body.innerHTML = '<div class="card"><div class="empty-state">Belum ada tugas di Checklist untuk disusun menjadi Timeline.</div></div>';
        return;
      }
      var html = '<div class="card"><div class="card-header"><h3 class="card-title">Tahapan Persiapan Menuju Hari-H</h3><button type="button" class="btn btn-ghost btn-sm" id="btnGoChecklist">Kelola di Checklist</button></div><div class="timeline-list">';
      for (var g = 0; g < order.length; g++) {
        var fName = order[g];
        var tasks = groups[fName];
        var doneCount = tasks.filter(function (x) { return x[7] === 'Selesai'; }).length;
        html += '<div class="timeline-item"><span class="timeline-dot"></span>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong>Fase ' + UI.escHtml(fName) + '</strong><span class="badge badge-neutral">' + doneCount + ' / ' + tasks.length + ' selesai</span></div>';
        for (var k = 0; k < tasks.length; k++) {
          var tk = tasks[k];
          html += '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px dashed #E6DFD5;font-size:12.5px;">' +
            '<span>' + UI.escHtml(tk[1]) + ' <span class="muted-text">(' + UI.escHtml(tk[4] || '-') + ')</span></span>' +
            '<span class="' + UI.badgeClass(tk[7]) + '">' + UI.escHtml(tk[7]) + '</span></div>';
        }
        html += '</div>';
      }
      html += '</div></div>';
      body.innerHTML = html;
      document.getElementById('btnGoChecklist').addEventListener('click', function () {
        window.navigateTo('checklist');
      });
    });
  }

  /* ========================================================================
   * 10. WEDDING DOCUMENTS & KUA (#10)
   * ====================================================================== */
  var docState = { search: '', filter: 'ALL', offset: 0, limit: 30 };

  function renderDocuments(container, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'WO']);
    var canDel = canEdit(['PASANGAN']);
    container.innerHTML = '<div class="card"><div class="toolbar"><div class="toolbar-filters">' +
      '<input class="form-control" style="max-width:220px;" id="docSearch" placeholder="Cari dokumen KUA / arsip..." value="' + UI.escHtml(docState.search) + '">' +
      '<select class="form-control" style="max-width:160px;" id="docStatus"><option value="ALL">Semua Status</option><option>Belum</option><option>Proses</option><option>Lengkap</option></select>' +
      '</div><div class="toolbar-actions">' + (editable ? '<button type="button" class="btn btn-primary" id="btnAddDoc">' + UI.svgIcon('plus', 15) + ' Tambah Dokumen</button>' : '') + '</div></div>' +
      '<div id="docTableArea"><p class="muted-text">Memuat dokumen...</p></div></div>';
    document.getElementById('docStatus').value = docState.filter;

    function loadDocs(force) {
      Api.call('documents.list', docState, { useCache: !force }).then(function (res) {
        var area = document.getElementById('docTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada dokumen administrasi.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Dokumen</th><th>Kategori &amp; Pihak</th><th>Batas Waktu</th><th>Status &amp; Arsip</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          t += '<tr><td><div class="cell-primary">' + UI.escHtml(r[1]) + '</div>' + (r[7] ? '<div class="cell-meta">' + UI.escHtml(r[7]) + '</div>' : '') + '</td>' +
            '<td><div>' + UI.escHtml(r[2]) + '</div><div class="cell-meta">' + UI.escHtml(r[3]) + '</div></td>' +
            '<td class="num-tabular">' + UI.escHtml(r[4] || '-') + '</td>' +
            '<td><span class="' + UI.badgeClass(r[5]) + '">' + UI.escHtml(r[5]) + '</span>' + (r[6] ? '<div style="margin-top:4px;"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + UI.escHtml(r[6]) + '">Buka Arsip</a></div>' : '') + '</td>' +
            (editable ? '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button>' + (canDel ? '<button type="button" class="btn btn-ghost btn-sm" data-action="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button>' : '') + '</div></td>' : '') +
            '</tr>';
        }
        t += '</tbody></table></div>';
        area.innerHTML = t;
        area.querySelectorAll('[data-action]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var item = res.rows.find(function (x) { return x[0] === id; });
            if (btn.getAttribute('data-action') === 'edit' && item) openDocModal(item, function () { loadDocs(true); });
            if (btn.getAttribute('data-action') === 'del') {
              UI.confirmDialog('Hapus Dokumen', 'Hapus dokumen ' + id + '?', function () {
                Api.call('documents.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['documents.']);
                  UI.toast('Dokumen dihapus.', 'success');
                  loadDocs(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }
    document.getElementById('docSearch').addEventListener('input', function (e) { docState.search = e.target.value; loadDocs(false); });
    document.getElementById('docStatus').addEventListener('change', function (e) { docState.filter = e.target.value; loadDocs(false); });
    if (editable) {
      document.getElementById('btnAddDoc').addEventListener('click', function () { openDocModal(null, function () { loadDocs(true); }); });
    }
    loadDocs(!!forceRefresh);
  }

  function openDocModal(item, onSaved) {
    var html = '<form id="docForm"><div class="form-grid">' +
      '<div class="form-group full"><label class="form-label">Nama Dokumen *</label><input class="form-control" id="fDocNama" required value="' + UI.escHtml(item ? item[1] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Kategori</label><select class="form-control" id="fDocKat"><option>Persyaratan KUA</option><option>Catatan Sipil</option><option>Kontrak Vendor</option><option>Surat Izin Venue</option><option>Administrasi Lainnya</option></select></div>' +
      '<div class="form-group"><label class="form-label">Pihak Terkait</label><input class="form-control" id="fDocPihak" value="' + UI.escHtml(item ? item[3] : 'Mempelai Pria & Wanita') + '"></div>' +
      '<div class="form-group"><label class="form-label">Batas Waktu</label><input type="date" class="form-control" id="fDocBatas" value="' + UI.escHtml(item ? item[4] : '') + '"></div>' +
      '<div class="form-group"><label class="form-label">Status Kelengkapan</label><select class="form-control" id="fDocStatus"><option>Belum</option><option>Proses</option><option>Lengkap</option></select></div>' +
      '<div class="form-group full"><label class="form-label">Link Arsip Google Drive / Scan</label><input class="form-control" id="fDocLink" placeholder="https://drive.google.com/..." value="' + UI.escHtml(item ? item[6] : '') + '"></div>' +
      '<div class="form-group full"><label class="form-label">Catatan</label><textarea class="form-control" id="fDocCat">' + UI.escHtml(item ? item[7] : '') + '</textarea></div>' +
      '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelDoc">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveDoc">Simpan Dokumen</button></div></form>';
    UI.openModal(item ? 'Edit Dokumen (' + item[0] + ')' : 'Tambah Dokumen', html);
    if (item) {
      document.getElementById('fDocKat').value = item[2];
      document.getElementById('fDocStatus').value = item[5];
    }
    document.getElementById('btnCancelDoc').onclick = UI.closeModal;
    document.getElementById('docForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('btnSaveDoc');
      UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Dokumen');
      Api.call('documents.save', {
        id: item ? item[0] : '',
        nama: document.getElementById('fDocNama').value.trim(),
        kategori: document.getElementById('fDocKat').value,
        pihak: document.getElementById('fDocPihak').value.trim(),
        batasWaktu: document.getElementById('fDocBatas').value,
        status: document.getElementById('fDocStatus').value,
        linkArsip: document.getElementById('fDocLink').value.trim(),
        catatan: document.getElementById('fDocCat').value.trim()
      }).then(function () {
        Api.invalidatePrefixes(['documents.']);
        UI.closeModal();
        UI.toast('Dokumen disimpan.', 'success');
        onSaved();
      }).catch(function (e) { UI.toast(e.message, 'error'); })
        .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Dokumen'); });
    });
  }

  return {
    renderDashboard: renderDashboard,
    renderProfile: renderProfile,
    renderChecklist: renderChecklist,
    renderBudget: renderBudget,
    renderVendors: renderVendors,
    renderGuests: renderGuests,
    renderCalendarTimeline: renderCalendarTimeline,
    renderDocuments: renderDocuments
  };
})();
