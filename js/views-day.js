/**
 * NikahanKu — Wedding Day Execution (#23 - #27) & Post-Wedding Views (#28 - #31)
 * Mencakup Live Camera QR Scanner (Html5Qrcode), Event Monitoring, Rundown,
 * Emergency Contacts, Task Coordinator, Post-Wedding, Thank You, Archive & Final Recap.
 */

window.NikahanViewsDay = (function () {
  var Api = window.NikahanApi;
  var UI = window.NikahanUI;
  var activeDayTab = 'checkin';
  var activePostTab = 'postTasks';
  var activeQrScanner = null;
  var lastScanCode = '';
  var lastScanAt = 0;

  function canEdit(roles) {
    var u = Api.getSavedUser();
    return u && roles.indexOf(u.role) !== -1;
  }

  function stopActiveScanner() {
    if (activeQrScanner) {
      try {
        activeQrScanner.stop().catch(function () {});
      } catch (e) {}
      activeQrScanner = null;
    }
  }
  window.stopActiveScanner = stopActiveScanner;

  /* ========================================================================
   * 4. PELAKSANAAN HARI PERNIKAHAN (#23 - #27)
   * ====================================================================== */
  function renderWeddingDay(container, forceRefresh, subTabOverride) {
    stopActiveScanner();
    if (subTabOverride) activeDayTab = subTabOverride;

    var tabs = [
      { id: 'checkin', label: 'Guest Check-in (QR Live)' },
      { id: 'rundown', label: 'Rundown & Event Monitoring' },
      { id: 'emergency', label: 'Emergency Contact' },
      { id: 'coordinator', label: 'Task Coordinator' }
    ];
    var html = '<div class="subtab-bar">';
    for (var i = 0; i < tabs.length; i++) {
      html += '<button type="button" class="subtab-btn ' + (activeDayTab === tabs[i].id ? 'active' : '') + '" data-dtab="' + tabs[i].id + '">' + tabs[i].label + '</button>';
    }
    html += '</div><div id="dayBody"></div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-dtab]').forEach(function (b) {
      b.addEventListener('click', function () {
        stopActiveScanner();
        activeDayTab = b.getAttribute('data-dtab');
        renderWeddingDay(container, false);
      });
    });

    var body = document.getElementById('dayBody');
    if (activeDayTab === 'checkin') renderGuestCheckin(body, forceRefresh);
    else if (activeDayTab === 'rundown') renderRundownMonitoring(body, forceRefresh);
    else if (activeDayTab === 'emergency') renderEmergencyContacts(body, forceRefresh);
    else renderTaskCoordinator(body, forceRefresh);
  }

  /* #24 Guest Check-in (Live Camera QR + Manual/Name Search) */
  function renderGuestCheckin(body, forceRefresh) {
    var html = '<div class="two-col-grid">';
    // Left: Live QR Scanner + Manual Code
    html += '<div class="card"><div class="card-header"><h3 class="card-title">Live Camera QR Scanner (#24)</h3></div>' +
      '<div class="scanner-box">' +
      '<div id="qrReader"></div>' +
      '<div class="row-actions" style="justify-content:center;margin-bottom:10px;">' +
      '<button type="button" class="btn btn-primary" id="btnStartCamera">' + UI.svgIcon('qr', 15) + ' Mulai Kamera QR</button>' +
      '<button type="button" class="btn btn-ghost hidden" id="btnStopCamera">Hentikan Kamera</button>' +
      '</div>' +
      '<p class="muted-text">Pastikan izin kamera browser aktif (berjalan di HTTPS Vercel / GitHub Pages / localhost).</p>' +
      '</div>' +
      '<form id="manualCheckinForm" style="margin-top:14px;">' +
      '<div class="form-group"><label class="form-label">Atau Masukkan Kode QR / Nama Persis / ID Tamu</label>' +
      '<div style="display:flex;gap:8px;"><input class="form-control" id="chkManualQuery" placeholder="cth: WED-202612-001 atau Budi Santoso" required>' +
      '<button type="submit" class="btn btn-secondary" id="btnManualCheckin">Check-in</button></div></div></form>' +
      '<div id="checkinResultBox"></div>' +
      '</div>';

    // Right: Quick Search & Guest Check-in List
    html += '<div class="card"><div class="card-header"><h3 class="card-title">Pencarian Cepat Tamu</h3></div>' +
      '<div class="toolbar"><div class="toolbar-filters"><input class="form-control" id="chkGuestSearch" placeholder="Ketik nama / kode QR / meja..."></div></div>' +
      '<div id="chkGuestList"><p class="muted-text">Memuat daftar tamu...</p></div></div>';
    html += '</div>';
    body.innerHTML = html;

    function processCheckin(queryVal, jmlAktual, forceUpdate) {
      var resBox = document.getElementById('checkinResultBox');
      resBox.innerHTML = '<p class="muted-text">Memproses check-in...</p>';
      Api.call('checkin.scan', {
        query: queryVal,
        jumlahAktual: jmlAktual || '',
        forceUpdate: !!forceUpdate
      }).then(function (res) {
        Api.invalidatePrefixes(['guests.', 'dashboard.', 'recap.']);
        var g = res.guest;
        var alertBg = res.alreadyCheckedIn ? '#FDF5E6' : '#EAF1EE';
        var alertColor = res.alreadyCheckedIn ? '#7C5C2A' : '#24493F';
        resBox.innerHTML = '<div style="margin-top:12px;padding:12px;border-radius:10px;background:' + alertBg + ';color:' + alertColor + ';border:1px solid #D4C9BA;">' +
          '<strong>' + UI.escHtml(res.message) + '</strong>' +
          '<div style="font-size:12px;margin-top:4px;">Kategori: ' + UI.escHtml(g[3]) + ' &bull; Meja/Sesi: ' + UI.escHtml(g[12] || '-') + ' &bull; Jam: ' + UI.escHtml(g[10]) + '</div>' +
          '</div>';
        UI.toast(res.message, res.alreadyCheckedIn ? '' : 'success');
        loadGuests(true);
      }).catch(function (err) {
        resBox.innerHTML = '<div style="margin-top:12px;padding:12px;border-radius:10px;background:#FBECE9;color:#993A2B;"><strong>' + UI.escHtml(err.message) + '</strong></div>';
        UI.toast(err.message, 'error');
      });
    }

    function loadGuests(force) {
      var q = document.getElementById('chkGuestSearch') ? document.getElementById('chkGuestSearch').value : '';
      Api.call('guests.list', { search: q, filter: 'ALL', limit: 30, offset: 0 }, { useCache: !force }).then(function (res) {
        var area = document.getElementById('chkGuestList');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Tidak ada tamu yang cocok.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tamu &amp; QR</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          t += '<tr><td><div class="cell-primary">' + UI.escHtml(r[2]) + '</div><div class="cell-meta num-tabular">' + UI.escHtml(r[1]) + ' &bull; ' + UI.escHtml(r[4]) + ' pax &bull; ' + UI.escHtml(r[12] || '-') + '</div></td>' +
            '<td><span class="' + UI.badgeClass(r[9]) + '">' + UI.escHtml(r[9]) + '</span>' + (r[10] ? '<div class="cell-meta num-tabular">' + UI.escHtml(r[10]) + '</div>' : '') + '</td>' +
            '<td><button type="button" class="btn btn-primary btn-sm" data-checkin-id="' + UI.escHtml(r[0]) + '" data-checkin-pax="' + UI.escHtml(r[4]) + '">' + (r[9] === 'Hadir' ? 'Update' : 'Check-in') + '</button></td></tr>';
        }
        t += '</tbody></table></div>';
        area.innerHTML = t;

        area.querySelectorAll('[data-checkin-id]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var gid = btn.getAttribute('data-checkin-id');
            var pax = btn.getAttribute('data-checkin-pax');
            processCheckin(gid, pax, true);
          });
        });
      });
    }

    document.getElementById('btnStartCamera').addEventListener('click', function () {
      if (typeof Html5Qrcode === 'undefined') {
        UI.toast('Library Live QR Scanner belum termuat.', 'error');
        return;
      }
      stopActiveScanner();
      activeQrScanner = new Html5Qrcode('qrReader');
      activeQrScanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        function (decodedText) {
          var now = Date.now();
          if (decodedText === lastScanCode && now - lastScanAt < 2800) return;
          lastScanCode = decodedText;
          lastScanAt = now;
          document.getElementById('chkManualQuery').value = decodedText;
          processCheckin(decodedText, '', false);
        },
        function () {}
      ).then(function () {
        document.getElementById('btnStartCamera').classList.add('hidden');
        document.getElementById('btnStopCamera').classList.remove('hidden');
      }).catch(function (err) {
        UI.toast('Gagal membuka kamera: ' + err, 'error');
      });
    });

    document.getElementById('btnStopCamera').addEventListener('click', function () {
      stopActiveScanner();
      document.getElementById('btnStartCamera').classList.remove('hidden');
      document.getElementById('btnStopCamera').classList.add('hidden');
      document.getElementById('qrReader').innerHTML = '';
    });

    document.getElementById('manualCheckinForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = document.getElementById('chkManualQuery').value.trim();
      if (!q) return;
      processCheckin(q, '', false);
    });

    document.getElementById('chkGuestSearch').addEventListener('input', function () {
      loadGuests(false);
    });

    loadGuests(!!forceRefresh);
  }

  /* #23 Wedding Day Rundown & #27 Event Monitoring */
  function renderRundownMonitoring(body, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'KELUARGA', 'WO']);
    var canDel = canEdit(['PASANGAN', 'WO']);
    var state = { search: '', filter: 'ALL', offset: 0, limit: 60 };
    body.innerHTML = '<div id="rndKpi"></div><div class="card"><div class="card-header"><h3 class="card-title">Wedding Day Rundown &amp; Event Monitoring (#23, #27)</h3></div>' +
      '<div class="toolbar"><div class="toolbar-filters"><input class="form-control" style="max-width:220px;" id="rndSearch" placeholder="Cari kegiatan / PIC / lokasi...">' +
      '<select class="form-control" style="max-width:170px;" id="rndStatus"><option value="ALL">Semua Status</option><option>Belum Mulai</option><option>Berlangsung</option><option>Selesai</option></select></div>' +
      '<div class="toolbar-actions">' + (editable ? '<button type="button" class="btn btn-primary" id="btnAddRnd">' + UI.svgIcon('plus', 15) + ' Tambah Sesi Rundown</button>' : '') + '</div></div>' +
      '<div id="rndTableArea"><p class="muted-text">Memuat rundown...</p></div></div>';

    function load(force) {
      Api.call('rundown.list', state, { useCache: !force }).then(function (res) {
        var rows = res.rows.slice().sort(function (a, b) { return a[2] > b[2] ? 1 : -1; });
        var cBelum = 0; var cRun = 0; var cDone = 0;
        for (var i = 0; i < rows.length; i++) {
          if (rows[i][8] === 'Selesai') cDone++;
          else if (rows[i][8] === 'Berlangsung') cRun++;
          else cBelum++;
        }
        document.getElementById('rndKpi').innerHTML = '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Belum Mulai</span></div><div class="kpi-value">' + cBelum + ' Sesi</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Sedang Berlangsung</span></div><div class="kpi-value">' + cRun + ' Sesi</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Selesai</span></div><div class="kpi-value">' + cDone + ' / ' + rows.length + '</div></div>' +
          '</div>';

        var area = document.getElementById('rndTableArea');
        if (!rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada rundown acara.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Waktu &amp; Sesi</th><th>Kegiatan &amp; Lokasi</th><th>PIC &amp; Vendor</th><th>Monitoring Live</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var j = 0; j < rows.length; j++) {
          var r = rows[j];
          t += '<tr><td class="num-tabular"><div class="cell-primary">' + UI.escHtml(r[2]) + ' - ' + UI.escHtml(r[3]) + '</div><div class="cell-meta">' + UI.escHtml(r[1]) + '</div></td>' +
            '<td><div class="cell-primary">' + UI.escHtml(r[4]) + '</div><div class="cell-meta">' + UI.escHtml(r[5] || '-') + (r[9] ? ' &bull; ' + UI.escHtml(r[9]) : '') + '</div></td>' +
            '<td><div>' + UI.escHtml(r[6] || '-') + '</div><div class="cell-meta">' + UI.escHtml(r[7] || '-') + '</div></td>' +
            '<td><span class="' + UI.badgeClass(r[8]) + '">' + UI.escHtml(r[8]) + '</span>' +
            (editable ? '<div class="row-actions" style="margin-top:5px;">' +
              (r[8] !== 'Berlangsung' ? '<button type="button" class="btn btn-secondary btn-sm" data-setst="Berlangsung" data-id="' + UI.escHtml(r[0]) + '">Mulai</button>' : '') +
              (r[8] !== 'Selesai' ? '<button type="button" class="btn btn-primary btn-sm" data-setst="Selesai" data-id="' + UI.escHtml(r[0]) + '">Selesai</button>' : '') +
              '</div>' : '') + '</td>' +
            (editable ? '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-act="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button>' + (canDel ? '<button type="button" class="btn btn-ghost btn-sm" data-act="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button>' : '') + '</div></td>' : '') +
            '</tr>';
        }
        t += '</tbody></table></div>';
        area.innerHTML = t;

        area.querySelectorAll('[data-setst]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var newSt = btn.getAttribute('data-setst');
            var item = rows.find(function (x) { return x[0] === id; });
            if (!item) return;
            // Optimistic UI update immediately
            item[8] = newSt;
            var trEl = btn.closest('tr');
            if (trEl) {
              var monCell = trEl.querySelectorAll('td')[3];
              var badgeEl = monCell && monCell.querySelector('.badge');
              if (badgeEl) {
                badgeEl.className = UI.badgeClass(newSt);
                badgeEl.textContent = newSt;
              }
              btn.remove();
            }
            Api.call('rundown.save', {
              id: item[0], sesi: item[1], waktuMulai: item[2], waktuSelesai: item[3],
              kegiatan: item[4], lokasi: item[5], pic: item[6], vendor: item[7], status: newSt, catatan: item[9]
            }).then(function () {
              Api.invalidatePrefixes(['rundown.', 'recap.']);
              UI.toast('Status acara diperbarui: ' + newSt, 'success');
            }).catch(function (e) {
              UI.toast(e.message, 'error');
              load(true);
            });
          });
        });

        area.querySelectorAll('[data-act]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var item = rows.find(function (x) { return x[0] === id; });
            if (btn.getAttribute('data-act') === 'edit' && item) openRndModal(item, function () { load(true); });
            if (btn.getAttribute('data-act') === 'del') {
              UI.confirmDialog('Hapus Sesi Rundown', 'Hapus sesi ' + id + '?', function () {
                Api.call('rundown.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['rundown.', 'recap.']);
                  UI.toast('Sesi rundown dihapus.', 'success');
                  load(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }

    function openRndModal(item, onSaved) {
      var html = '<form id="rndForm"><div class="form-grid">' +
        '<div class="form-group"><label class="form-label">Sesi Acara</label><select class="form-control" id="fRndSesi"><option>Persiapan Pagi</option><option>Akad Nikah</option><option>Ramah Tamah</option><option>Resepsi</option><option>Penutupan</option></select></div>' +
        '<div class="form-group"><label class="form-label">Status Pelaksanaan</label><select class="form-control" id="fRndSt"><option>Belum Mulai</option><option>Berlangsung</option><option>Selesai</option></select></div>' +
        '<div class="form-group"><label class="form-label">Waktu Mulai</label><input type="time" class="form-control" id="fRndMulai" value="' + UI.escHtml(item ? item[2] : '08:00') + '"></div>' +
        '<div class="form-group"><label class="form-label">Waktu Selesai</label><input type="time" class="form-control" id="fRndSelesai" value="' + UI.escHtml(item ? item[3] : '09:00') + '"></div>' +
        '<div class="form-group full"><label class="form-label">Nama Kegiatan *</label><input class="form-control" id="fRndKeg" required value="' + UI.escHtml(item ? item[4] : '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Lokasi</label><input class="form-control" id="fRndLok" value="' + UI.escHtml(item ? item[5] : '') + '"></div>' +
        '<div class="form-group"><label class="form-label">PIC</label><input class="form-control" id="fRndPic" value="' + UI.escHtml(item ? item[6] : '') + '"></div>' +
        '<div class="form-group full"><label class="form-label">Vendor Terkait</label><input class="form-control" id="fRndVnd" value="' + UI.escHtml(item ? item[7] : '') + '"></div>' +
        '<div class="form-group full"><label class="form-label">Catatan</label><textarea class="form-control" id="fRndCat">' + UI.escHtml(item ? item[9] : '') + '</textarea></div>' +
        '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelRnd">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveRnd">Simpan</button></div></form>';
      UI.openModal(item ? 'Edit Rundown (' + item[0] + ')' : 'Tambah Sesi Rundown', html);
      if (item) {
        document.getElementById('fRndSesi').value = item[1];
        document.getElementById('fRndSt').value = item[8];
      }
      document.getElementById('btnCancelRnd').onclick = UI.closeModal;
      document.getElementById('rndForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnSaveRnd');
        UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan');
        Api.call('rundown.save', {
          id: item ? item[0] : '',
          sesi: document.getElementById('fRndSesi').value,
          waktuMulai: document.getElementById('fRndMulai').value,
          waktuSelesai: document.getElementById('fRndSelesai').value,
          kegiatan: document.getElementById('fRndKeg').value.trim(),
          lokasi: document.getElementById('fRndLok').value.trim(),
          pic: document.getElementById('fRndPic').value.trim(),
          vendor: document.getElementById('fRndVnd').value.trim(),
          status: document.getElementById('fRndSt').value,
          catatan: document.getElementById('fRndCat').value.trim()
        }).then(function () {
          Api.invalidatePrefixes(['rundown.', 'recap.']);
          UI.closeModal();
          UI.toast('Rundown disimpan.', 'success');
          onSaved();
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan'); });
      });
    }

    document.getElementById('rndSearch').addEventListener('input', function (e) { state.search = e.target.value; load(false); });
    document.getElementById('rndStatus').addEventListener('change', function (e) { state.filter = e.target.value; load(false); });
    if (editable) document.getElementById('btnAddRnd').addEventListener('click', function () { openRndModal(null, function () { load(true); }); });
    load(!!forceRefresh);
  }

  /* #25 Emergency Contact */
  function renderEmergencyContacts(body, forceRefresh) {
    window.NikahanViewsLogistics.renderGenericModule(body, forceRefresh, {
      listAction: 'emergency.list', saveAction: 'emergency.save', delAction: 'emergency.delete', cachePrefix: 'emergency.',
      title: 'Emergency Contact (Keluarga, WO, Vendor & Koordinator) (#25)', roles: ['PASANGAN', 'KELUARGA', 'WO'], delRoles: ['PASANGAN', 'WO'],
      headers: ['Nama & Peran', 'Kategori & Prioritas', 'Hubungi Cepat'],
      rowMap: function (r) {
        var wa = UI.normalizeWaUrl(r[4], 'Halo ' + r[1] + ', koordinasi darurat acara pernikahan.');
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + (r[6] ? ' &bull; ' + UI.escHtml(r[6]) : '') + '</div>',
          '<div>' + UI.escHtml(r[3]) + '</div><span class="' + UI.badgeClass(r[5]) + '">' + UI.escHtml(r[5]) + '</span>',
          '<div class="row-actions">' + (r[4] ? '<a class="btn btn-primary btn-sm" href="tel:+' + UI.escHtml(r[4]) + '">Telepon</a>' : '') + (wa ? '<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="' + UI.escHtml(wa) + '">WA</a>' : '') + '</div>'
        ];
      },
      fields: [
        { key: 'nama', label: 'Nama Kontak *', req: true, colIdx: 1 },
        { key: 'peran', label: 'Peran / Jabatan', colIdx: 2 },
        { key: 'kategori', label: 'Kategori', type: 'select', options: ['WO', 'Keluarga', 'Vendor', 'Koordinator', 'Medis / Keamanan'], colIdx: 3 },
        { key: 'teleponWa', label: 'No. Telepon / WhatsApp', colIdx: 4 },
        { key: 'prioritas', label: 'Prioritas', type: 'select', options: ['Utama', 'Cadangan'], colIdx: 5 },
        { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 6 }
      ]
    });
  }

  /* #26 Task Coordinator */
  function renderTaskCoordinator(body, forceRefresh) {
    window.NikahanViewsLogistics.renderGenericModule(body, forceRefresh, {
      listAction: 'coordinator.list', saveAction: 'coordinator.save', delAction: 'coordinator.delete', cachePrefix: 'coordinator.',
      title: 'Pembagian Tugas Keluarga, Panitia & WO (#26)', roles: ['PASANGAN', 'KELUARGA', 'WO'], delRoles: ['PASANGAN', 'WO'],
      headers: ['Tugas & Sesi Waktu', 'Ditugaskan Kepada', 'Kontak PIC', 'Status'],
      rowMap: function (r) {
        var wa = UI.normalizeWaUrl(r[6], 'Halo ' + r[2] + ', pengingat tugas: ' + r[1]);
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[4] || '-') + (r[7] ? ' &bull; ' + UI.escHtml(r[7]) : '') + '</div>',
          '<div class="cell-primary">' + UI.escHtml(r[2]) + '</div><div class="cell-meta">' + UI.escHtml(r[3]) + '</div>',
          wa ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + UI.escHtml(wa) + '">WA PIC</a>' : '-',
          '<span class="' + UI.badgeClass(r[5]) + '">' + UI.escHtml(r[5]) + '</span>'
        ];
      },
      fields: [
        { key: 'tugas', label: 'Nama Tugas *', req: true, colIdx: 1 },
        { key: 'ditugaskanKe', label: 'Ditugaskan Kepada', colIdx: 2 },
        { key: 'peranPenerima', label: 'Peran Penerima', type: 'select', options: ['Keluarga', 'Panitia', 'WO'], colIdx: 3 },
        { key: 'sesiWaktu', label: 'Sesi / Jam Tugas', colIdx: 4 },
        { key: 'status', label: 'Status Tugas', type: 'select', options: ['Ditugaskan', 'Berlangsung', 'Selesai'], colIdx: 5 },
        { key: 'kontakPic', label: 'No. WA PIC', colIdx: 6 },
        { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 7 }
      ]
    });
  }

  /* ========================================================================
   * 5. SETELAH PERNIKAHAN (#28 - #31)
   * ====================================================================== */
  function renderPostWedding(container, forceRefresh, subTabOverride) {
    stopActiveScanner();
    if (subTabOverride) activePostTab = subTabOverride;

    var tabs = [
      { id: 'postTasks', label: 'Post-Wedding Tasks' },
      { id: 'thankYou', label: 'Thank You Management' },
      { id: 'archive', label: 'Wedding Archive' },
      { id: 'finalRecap', label: 'Final Wedding Recap' }
    ];
    var html = '<div class="subtab-bar">';
    for (var i = 0; i < tabs.length; i++) {
      html += '<button type="button" class="subtab-btn ' + (activePostTab === tabs[i].id ? 'active' : '') + '" data-ptab="' + tabs[i].id + '">' + tabs[i].label + '</button>';
    }
    html += '</div><div id="postBody"></div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-ptab]').forEach(function (b) {
      b.addEventListener('click', function () {
        activePostTab = b.getAttribute('data-ptab');
        renderPostWedding(container, false);
      });
    });

    var body = document.getElementById('postBody');
    if (activePostTab === 'postTasks') {
      window.NikahanViewsLogistics.renderGenericModule(body, forceRefresh, {
        listAction: 'postWedding.list', saveAction: 'postWedding.save', delAction: 'postWedding.delete', cachePrefix: 'postWedding.',
        title: 'Pekerjaan Setelah Acara (Sewa & Pelunasan) (#28)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN', 'WO'],
        headers: ['Pekerjaan & Kategori', 'PIC & Deadline', 'Biaya/Denda', 'Status'],
        rowMap: function (r) {
          return [
            '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + (r[7] ? ' &bull; ' + UI.escHtml(r[7]) : '') + '</div>',
            '<div>' + UI.escHtml(r[3] || '-') + '</div><div class="cell-meta num-tabular">' + UI.escHtml(r[4] || '-') + '</div>',
            '<span class="num-tabular">' + UI.formatRp(r[6]) + '</span>',
            '<span class="' + UI.badgeClass(r[5]) + '">' + UI.escHtml(r[5]) + '</span>'
          ];
        },
        fields: [
          { key: 'pekerjaan', label: 'Nama Pekerjaan *', req: true, colIdx: 1 },
          { key: 'kategori', label: 'Kategori', type: 'select', options: ['Pengembalian Sewa', 'Pelunasan Vendor', 'Ambil Hasil Foto/Video', 'Administrasi KUA', 'Lainnya'], colIdx: 2 },
          { key: 'pic', label: 'PIC', colIdx: 3 },
          { key: 'deadline', label: 'Deadline', type: 'date', colIdx: 4 },
          { key: 'status', label: 'Status', type: 'select', options: ['Belum', 'Proses', 'Selesai'], colIdx: 5 },
          { key: 'biayaDenda', label: 'Biaya Tambahan / Denda (Rp)', type: 'number', colIdx: 6 },
          { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 7 }
        ]
      });
    } else if (activePostTab === 'thankYou') {
      window.NikahanViewsLogistics.renderGenericModule(body, forceRefresh, {
        listAction: 'thankYou.list', saveAction: 'thankYou.save', delAction: 'thankYou.delete', cachePrefix: 'thankYou.',
        title: 'Daftar Ucapan Terima Kasih Tamu & Panitia (#29)', roles: ['PASANGAN', 'KELUARGA', 'WO'], delRoles: ['PASANGAN'],
        headers: ['Penerima & Kategori', 'Kontribusi / Hadiah', 'Media & Tanggal', 'Status'],
        rowMap: function (r) {
          return [
            '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + '</div>',
            '<div>' + UI.escHtml(r[3] || '-') + '</div>' + (r[7] ? '<div class="cell-meta">' + UI.escHtml(r[7]) + '</div>' : ''),
            '<div>' + UI.escHtml(r[4]) + '</div><div class="cell-meta num-tabular">' + UI.escHtml(r[6] || '-') + '</div>',
            '<span class="' + UI.badgeClass(r[5]) + '">' + UI.escHtml(r[5]) + '</span>'
          ];
        },
        fields: [
          { key: 'penerima', label: 'Nama Penerima *', req: true, colIdx: 1 },
          { key: 'kategori', label: 'Kategori', type: 'select', options: ['Tamu', 'Keluarga', 'Panitia / WO', 'Vendor'], colIdx: 2 },
          { key: 'kontribusi', label: 'Kontribusi / Hadiah', colIdx: 3 },
          { key: 'media', label: 'Media Ucapan', type: 'select', options: ['WhatsApp', 'Kartu Ucapan', 'Telepon', 'Kunjungan Langsung'], colIdx: 4 },
          { key: 'status', label: 'Status Kirim', type: 'select', options: ['Belum', 'Sudah Dikirim'], colIdx: 5 },
          { key: 'tanggalKirim', label: 'Tanggal Kirim', type: 'date', colIdx: 6 },
          { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 7 }
        ]
      });
    } else if (activePostTab === 'archive') {
      window.NikahanViewsLogistics.renderGenericModule(body, forceRefresh, {
        listAction: 'archive.list', saveAction: 'archive.save', delAction: 'archive.delete', cachePrefix: 'archive.',
        title: 'Arsip Dokumen, Foto, Video & Kontrak Pernikahan (#30)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN'],
        headers: ['Judul Arsip & Kategori', 'Tanggal & Format', 'Tautan Google Drive'],
        rowMap: function (r) {
          return [
            '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + (r[6] ? ' &bull; ' + UI.escHtml(r[6]) : '') + '</div>',
            '<div class="num-tabular">' + UI.escHtml(r[3]) + '</div><div class="cell-meta">' + UI.escHtml(r[4]) + '</div>',
            r[5] ? '<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="' + UI.escHtml(r[5]) + '">Buka Arsip</a>' : '-'
          ];
        },
        fields: [
          { key: 'judul', label: 'Judul Arsip *', req: true, colIdx: 1 },
          { key: 'kategori', label: 'Kategori Arsip', type: 'select', options: ['Foto & Video', 'Dokumen KUA & Sipil', 'Kontrak Vendor', 'Kwitansi Pembayaran', 'Catatan Acara'], colIdx: 2 },
          { key: 'tanggal', label: 'Tanggal Dokumen', type: 'date', colIdx: 3 },
          { key: 'format', label: 'Format File', type: 'select', options: ['Folder Google Drive', 'PDF', 'Album Foto / RAW', 'Video MP4', 'Dokumen Fisik'], colIdx: 4 },
          { key: 'linkDrive', label: 'Link Google Drive / Cloud', full: true, colIdx: 5 },
          { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 6 }
        ]
      });
    } else {
      renderFinalRecap(body, forceRefresh);
    }
  }

  function renderFinalRecap(body, forceRefresh) {
    body.innerHTML = '<div class="card"><p class="muted-text">Menyusun rangkuman akhir pernikahan...</p></div>';
    Api.call('recap.get', {}, { useCache: !forceRefresh }).then(function (res) {
      var d = res.data;
      var html = '<div class="card"><div class="card-header"><div><h3 class="card-title">Final Wedding Recap (#31)</h3>' +
        '<p class="muted-text">' + UI.escHtml(d.profile.pria) + ' &amp; ' + UI.escHtml(d.profile.wanita) + ' &bull; ' + UI.escHtml(d.profile.tanggalResepsi || d.profile.tanggalAkad || '-') + '</p></div>' +
        '<div class="row-actions"><button type="button" class="btn btn-secondary btn-sm" id="btnRecapPdf">' + UI.svgIcon('download', 14) + ' Unduh PDF</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="btnRecapXls">' + UI.svgIcon('download', 14) + ' Unduh Excel</button></div></div>';

      html += '<div class="kpi-grid">' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Pengeluaran Aktual</span></div><div class="kpi-value">' + UI.formatRp(d.finance.totalPengeluaran) + '</div><div class="kpi-foot">Dana Masuk: ' + UI.formatRp(d.finance.totalDanaMasuk) + '</div></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Angpao &amp; Kado</span></div><div class="kpi-value">' + UI.formatRp(d.gifts.totalAngpao) + '</div><div class="kpi-foot">' + d.gifts.totalPemberi + ' pemberi &bull; ' + d.gifts.totalKadoBarang + ' kado barang</div></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Kehadiran Tamu Aktual</span></div><div class="kpi-value">' + d.guests.totalPaxAttended + ' / ' + d.guests.totalPaxInvited + ' Pax</div><div class="kpi-foot">RSVP Hadir: ' + d.guests.totalPaxRsvp + ' pax</div></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Vendor &amp; Rundown</span></div><div class="kpi-value">' + d.vendorsTotal + ' Vendor</div><div class="kpi-foot">Rundown selesai: ' + d.rundown.done + '/' + d.rundown.total + '</div></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Pekerjaan Pasca-Nikah</span></div><div class="kpi-value">' + d.postWedding.done + ' / ' + d.postWedding.total + '</div><div class="kpi-foot">Sisa tagihan vendor: ' + UI.formatRp(d.finance.sisaTagihanVendor) + '</div></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Ucapan Terima Kasih &amp; Arsip</span></div><div class="kpi-value">' + d.thankYou.done + ' / ' + d.thankYou.total + '</div><div class="kpi-foot">' + d.archiveTotal + ' berkas tersimpan di Arsip</div></div>' +
        '</div></div>';

      body.innerHTML = html;

      document.getElementById('btnRecapPdf').addEventListener('click', function () {
        UI.exportPdfReport('Final-Wedding-Recap-NikahanKu.pdf', 'Final Wedding Recap — NikahanKu', d.profile.pria + ' & ' + d.profile.wanita, [
          {
            heading: 'Ringkasan Akhir Acara & Keuangan',
            headers: ['Aspek', 'Ringkasan Hasil'],
            rows: [
              ['Total Dana Masuk', UI.formatRp(d.finance.totalDanaMasuk)],
              ['Total Pengeluaran Aktual', UI.formatRp(d.finance.totalPengeluaran)],
              ['Sisa Dana Akhir', UI.formatRp(d.finance.sisaDana)],
              ['Sisa Tagihan Vendor', UI.formatRp(d.finance.sisaTagihanVendor)],
              ['Total Angpao Terkumpul', UI.formatRp(d.gifts.totalAngpao) + ' (' + d.gifts.totalKadoBarang + ' kado barang)'],
              ['Kehadiran Tamu', d.guests.totalPaxAttended + ' pax hadir dari ' + d.guests.totalPaxInvited + ' pax diundang'],
              ['Pelaksanaan Rundown', d.rundown.done + ' / ' + d.rundown.total + ' sesi selesai'],
              ['Tugas Pasca-Nikah', d.postWedding.done + ' / ' + d.postWedding.total + ' selesai'],
              ['Ucapan Terima Kasih', d.thankYou.done + ' / ' + d.thankYou.total + ' terkirim']
            ]
          }
        ]);
      });

      document.getElementById('btnRecapXls').addEventListener('click', function () {
        UI.exportExcelWorkbook('Final-Wedding-Recap-NikahanKu.xlsx', [
          {
            sheetName: 'Final Wedding Recap',
            headers: ['Aspek', 'Nilai / Ringkasan'],
            rows: [
              ['Mempelai', d.profile.pria + ' & ' + d.profile.wanita],
              ['Total Dana Masuk', d.finance.totalDanaMasuk],
              ['Total Pengeluaran Aktual', d.finance.totalPengeluaran],
              ['Sisa Dana Akhir', d.finance.sisaDana],
              ['Total Angpao', d.gifts.totalAngpao],
              ['Kado Barang (Item)', d.gifts.totalKadoBarang],
              ['Tamu Diundang (Pax)', d.guests.totalPaxInvited],
              ['Tamu Hadir Aktual (Pax)', d.guests.totalPaxAttended],
              ['Total Vendor', d.vendorsTotal],
              ['Arsip Tersimpan', d.archiveTotal]
            ]
          }
        ]);
      });
    });
  }

  return {
    renderWeddingDay: renderWeddingDay,
    renderPostWedding: renderPostWedding
  };
})();
