/**
 * NikahanKu — Wedding Needs & Logistics Views (#11 - #17)
 */

window.NikahanViewsLogistics = (function () {
  var Api = window.NikahanApi;
  var UI = window.NikahanUI;
  var activeSubTab = 'attire';

  function canEdit(roles) {
    var u = Api.getSavedUser();
    return u && roles.indexOf(u.role) !== -1;
  }

  function renderLogistics(container, forceRefresh, subTabOverride) {
    if (subTabOverride) activeSubTab = subTabOverride;
    var tabs = [
      { id: 'attire', label: 'Attire & Beauty' },
      { id: 'decoration', label: 'Decoration' },
      { id: 'catering', label: 'Catering' },
      { id: 'souvenirs', label: 'Souvenir' },
      { id: 'gifts', label: 'Gift & Angpao' },
      { id: 'media', label: 'Photo & Video' },
      { id: 'packing', label: 'Packing Checklist' }
    ];
    var html = '<div class="subtab-bar">';
    for (var i = 0; i < tabs.length; i++) {
      html += '<button type="button" class="subtab-btn ' + (activeSubTab === tabs[i].id ? 'active' : '') + '" data-ltab="' + tabs[i].id + '">' + tabs[i].label + '</button>';
    }
    html += '</div><div id="logisticsBody"></div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-ltab]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeSubTab = b.getAttribute('data-ltab');
        renderLogistics(container, false);
      });
    });

    var body = document.getElementById('logisticsBody');
    if (activeSubTab === 'attire') renderGenericModule(body, forceRefresh, {
      listAction: 'attire.list', saveAction: 'attire.save', delAction: 'attire.delete', cachePrefix: 'attire.',
      title: 'Busana Pengantin, MUA, Fitting & Aksesoris (#11)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN', 'WO'],
      headers: ['Kebutuhan & Untuk', 'Vendor / MUA & Fitting', 'Biaya', 'Status'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + (r[5] ? ' &bull; ' + UI.escHtml(r[5]) : '') + '</div>',
          '<div>' + UI.escHtml(r[3] || '-') + '</div><div class="cell-meta">' + UI.escHtml(r[4] || '-') + '</div>',
          '<span class="num-tabular">' + UI.formatRp(r[6]) + '</span>',
          '<span class="' + UI.badgeClass(r[7]) + '">' + UI.escHtml(r[7]) + '</span>'
        ];
      },
      fields: [
        { key: 'jenis', label: 'Jenis Kebutuhan *', req: true, colIdx: 1 },
        { key: 'untuk', label: 'Untuk Siapa', type: 'select', options: ['Pengantin', 'Orang Tua', 'Keluarga / Bridesmaid', 'Lainnya'], colIdx: 2 },
        { key: 'vendorMua', label: 'Vendor Busana / MUA', colIdx: 3 },
        { key: 'jadwalFitting', label: 'Jadwal Fitting / Trial', placeholder: '2027-04-12 10:00', colIdx: 4 },
        { key: 'biaya', label: 'Biaya (Rp)', type: 'number', colIdx: 6 },
        { key: 'status', label: 'Status', type: 'select', options: ['Rencana', 'Jadwal Fitting', 'Sudah Fitting', 'Siap Pakai', 'Selesai'], colIdx: 7 },
        { key: 'ukuranCatatan', label: 'Ukuran / Catatan Aksesoris', type: 'textarea', full: true, colIdx: 5 },
        { key: 'linkRef', label: 'Link Referensi Desain', full: true, colIdx: 8 }
      ]
    });

    else if (activeSubTab === 'decoration') renderGenericModule(body, forceRefresh, {
      listAction: 'decoration.list', saveAction: 'decoration.save', delAction: 'decoration.delete', cachePrefix: 'decoration.',
      title: 'Konsep Dekorasi, Tema, Warna & Pelaminan (#12)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN', 'WO'],
      headers: ['Area & Tema', 'Palet Warna & Pelaminan', 'Biaya', 'Status'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2] || '-') + '</div>',
          '<div>' + UI.escHtml(r[3] || '-') + '</div><div class="cell-meta">' + UI.escHtml(r[4] || '-') + '</div>',
          '<span class="num-tabular">' + UI.formatRp(r[6]) + '</span>',
          '<span class="' + UI.badgeClass(r[7]) + '">' + UI.escHtml(r[7]) + '</span>' + (r[8] ? '<div style="margin-top:4px;"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + UI.escHtml(r[8]) + '">Referensi</a></div>' : '')
        ];
      },
      fields: [
        { key: 'area', label: 'Area Dekorasi *', req: true, colIdx: 1 },
        { key: 'tema', label: 'Tema Konsep', colIdx: 2 },
        { key: 'paletWarna', label: 'Palet Warna', colIdx: 3 },
        { key: 'biaya', label: 'Biaya (Rp)', type: 'number', colIdx: 6 },
        { key: 'status', label: 'Status', type: 'select', options: ['Konsep Awal', 'Moodboard', 'Desain Disetujui', 'Loading', 'Selesai'], colIdx: 7 },
        { key: 'detailPelaminan', label: 'Detail Pelaminan & Bunga', type: 'textarea', full: true, colIdx: 4 },
        { key: 'linkRef', label: 'Link Referensi Desain', full: true, colIdx: 8 }
      ]
    });

    else if (activeSubTab === 'catering') renderGenericModule(body, forceRefresh, {
      listAction: 'catering.list', saveAction: 'catering.save', delAction: 'catering.delete', cachePrefix: 'catering.',
      title: 'Menu, Porsi & Kebutuhan Konsumsi Catering (#13)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN', 'WO'],
      summaryBuilder: function (s) {
        return '<div class="kpi-grid-2">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Porsi Dipesan</span></div><div class="kpi-value">' + UI.escHtml(String(s.totalPorsi || 0)) + ' Porsi</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Biaya Catering</span></div><div class="kpi-value">' + UI.formatRp(s.totalBiaya || 0) + '</div></div>' +
          '</div>';
      },
      headers: ['Menu & Sesi', 'Porsi x Harga', 'Total Biaya', 'Status'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + ' &bull; ' + UI.escHtml(r[3]) + (r[7] ? ' &bull; ' + UI.escHtml(r[7]) : '') + '</div>',
          '<span class="num-tabular">' + UI.escHtml(r[4]) + ' x ' + UI.formatRp(r[5]) + '</span>',
          '<strong class="num-tabular">' + UI.formatRp(r[6]) + '</strong>',
          '<span class="' + UI.badgeClass(r[8]) + '">' + UI.escHtml(r[8]) + '</span>'
        ];
      },
      fields: [
        { key: 'namaMenu', label: 'Nama Menu / Paket *', req: true, colIdx: 1 },
        { key: 'kategori', label: 'Kategori Menu', type: 'select', options: ['Buffet', 'Gubukan / Stall', 'Snack Box', 'VIP Table', 'Minuman'], colIdx: 2 },
        { key: 'sesi', label: 'Sesi Acara', type: 'select', options: ['Akad', 'Resepsi', 'Keluarga / Crew'], colIdx: 3 },
        { key: 'porsi', label: 'Jumlah Porsi', type: 'number', colIdx: 4 },
        { key: 'hargaPorsi', label: 'Harga per Porsi (Rp)', type: 'number', colIdx: 5 },
        { key: 'status', label: 'Status', type: 'select', options: ['Rencana', 'Test Food', 'Terkonfirmasi', 'Selesai'], colIdx: 8 },
        { key: 'dietKhusus', label: 'Catatan Diet / Alergi / Halal', type: 'textarea', full: true, colIdx: 7 }
      ]
    });

    else if (activeSubTab === 'souvenirs') renderGenericModule(body, forceRefresh, {
      listAction: 'souvenirs.list', saveAction: 'souvenirs.save', delAction: 'souvenirs.delete', cachePrefix: 'souvenirs.',
      title: 'Pesanan, Biaya & Distribusi Souvenir (#14)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN', 'WO'],
      summaryBuilder: function (s) {
        return '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Pesanan</span></div><div class="kpi-value">' + UI.escHtml(String(s.totalPesan || 0)) + ' pcs</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Sudah Terdistribusi</span></div><div class="kpi-value">' + UI.escHtml(String(s.totalDistribusi || 0)) + ' pcs</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Biaya Souvenir</span></div><div class="kpi-value">' + UI.formatRp(s.totalBiaya || 0) + '</div></div>' +
          '</div>';
      },
      headers: ['Souvenir & Vendor', 'Pesanan & Distribusi', 'Total Biaya', 'Status'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2] || '-') + ' &bull; ' + UI.escHtml(r[6] || '-') + '</div>',
          '<span class="num-tabular">' + UI.escHtml(r[3]) + ' pcs (Distribusi: ' + UI.escHtml(r[7]) + ')</span>',
          '<strong class="num-tabular">' + UI.formatRp(r[5]) + '</strong>',
          '<span class="' + UI.badgeClass(r[8]) + '">' + UI.escHtml(r[8]) + '</span>'
        ];
      },
      fields: [
        { key: 'nama', label: 'Nama Souvenir *', req: true, colIdx: 1 },
        { key: 'vendor', label: 'Nama Vendor', colIdx: 2 },
        { key: 'jumlahPesanan', label: 'Jumlah Pesanan', type: 'number', colIdx: 3 },
        { key: 'hargaSatuan', label: 'Harga Satuan (Rp)', type: 'number', colIdx: 4 },
        { key: 'targetDistribusi', label: 'Target / Lokasi Distribusi', colIdx: 6 },
        { key: 'sudahDistribusi', label: 'Sudah Terdistribusi', type: 'number', colIdx: 7 },
        { key: 'status', label: 'Status Produksi', type: 'select', options: ['Penawaran', 'Produksi', 'Siap', 'Selesai'], colIdx: 8 },
        { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 9 }
      ]
    });

    else if (activeSubTab === 'gifts') renderGenericModule(body, forceRefresh, {
      listAction: 'gifts.list', saveAction: 'gifts.save', delAction: 'gifts.delete', cachePrefix: 'gifts.',
      title: 'Gift & Angpao Tracker (#15)', roles: ['PASANGAN', 'KELUARGA', 'WO'], delRoles: ['PASANGAN'],
      summaryBuilder: function (s) {
        return '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Uang / Angpao</span></div><div class="kpi-value">' + UI.formatRp(s.totalUang || 0) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Kado Barang</span></div><div class="kpi-value">' + UI.escHtml(String(s.totalBarang || 0)) + ' Item</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Pemberi</span></div><div class="kpi-value">' + UI.escHtml(String(s.totalPemberi || 0)) + ' Tamu</div></div>' +
          '</div>';
      },
      headers: ['Pemberi & Tanggal', 'Jenis & Detail', 'Nominal', 'Status'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta num-tabular">' + UI.escHtml(r[6]) + ' &bull; ' + UI.escHtml(r[5] || '-') + '</div>',
          '<div>' + UI.escHtml(r[2]) + '</div>' + (r[4] ? '<div class="cell-meta">' + UI.escHtml(r[4]) + '</div>' : ''),
          '<strong class="num-tabular">' + UI.formatRp(r[3]) + '</strong>',
          '<span class="' + UI.badgeClass(r[7]) + '">' + UI.escHtml(r[7]) + '</span>'
        ];
      },
      fields: [
        { key: 'pemberi', label: 'Nama Pemberi *', req: true, colIdx: 1 },
        { key: 'jenis', label: 'Jenis Pemberian', type: 'select', options: ['Uang / Angpao', 'Barang / Kado', 'Uang & Barang'], colIdx: 2 },
        { key: 'nominal', label: 'Nominal Uang (Rp)', type: 'number', colIdx: 3 },
        { key: 'deskripsiBarang', label: 'Deskripsi Kado Barang', colIdx: 4 },
        { key: 'metodeLokasi', label: 'Metode / Kotak Amplop', colIdx: 5 },
        { key: 'tanggal', label: 'Tanggal Catat', type: 'date', colIdx: 6 },
        { key: 'statusTerima', label: 'Status Terima', type: 'select', options: ['Diterima', 'Dititipkan'], colIdx: 7 },
        { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 9 }
      ]
    });

    else if (activeSubTab === 'media') renderGenericModule(body, forceRefresh, {
      listAction: 'media.list', saveAction: 'media.save', delAction: 'media.delete', cachePrefix: 'media.',
      title: 'Photo & Video Management + Shotlist Wajib (#16)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN', 'WO'],
      headers: ['Judul Item & Tipe', 'Vendor & Jadwal', 'Status & Hasil'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">' + UI.escHtml(r[2]) + (r[7] ? ' &bull; ' + UI.escHtml(r[7]) : '') + '</div>',
          '<div>' + UI.escHtml(r[3] || '-') + '</div><div class="cell-meta">' + UI.escHtml(r[4] || '-') + '</div>',
          '<span class="' + UI.badgeClass(r[5]) + '">' + UI.escHtml(r[5]) + '</span>' + (r[6] ? '<div style="margin-top:4px;"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + UI.escHtml(r[6]) + '">Buka Hasil</a></div>' : '')
        ];
      },
      fields: [
        { key: 'judul', label: 'Judul Item / Foto Wajib *', req: true, colIdx: 1 },
        { key: 'tipe', label: 'Tipe', type: 'select', options: ['Daftar Foto Wajib', 'Prewedding', 'Dokumentasi Akad', 'Dokumentasi Resepsi', 'Hasil Editing'], colIdx: 2 },
        { key: 'vendor', label: 'Vendor Dokumentasi', colIdx: 3 },
        { key: 'jadwalUrutan', label: 'Jadwal / Urutan', colIdx: 4 },
        { key: 'status', label: 'Status', type: 'select', options: ['Terjadwal', 'Proses', 'Selesai'], colIdx: 5 },
        { key: 'linkHasil', label: 'Link Hasil Foto / Video', full: true, colIdx: 6 },
        { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 7 }
      ]
    });

    else renderGenericModule(body, forceRefresh, {
      listAction: 'packing.list', saveAction: 'packing.save', delAction: 'packing.delete', cachePrefix: 'packing.',
      title: 'Wedding Packing Checklist (Akad & Resepsi) (#17)', roles: ['PASANGAN', 'WO'], delRoles: ['PASANGAN', 'WO'],
      headers: ['Nama Barang & Sesi', 'Jumlah & Lokasi Simpan', 'PIC', 'Status'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta">Sesi: ' + UI.escHtml(r[2]) + (r[7] ? ' &bull; ' + UI.escHtml(r[7]) : '') + '</div>',
          '<div>' + UI.escHtml(r[3]) + '</div><div class="cell-meta">Simpan: ' + UI.escHtml(r[5] || '-') + '</div>',
          UI.escHtml(r[4] || '-'),
          '<span class="' + UI.badgeClass(r[6]) + '">' + UI.escHtml(r[6]) + '</span>'
        ];
      },
      fields: [
        { key: 'namaBarang', label: 'Nama Barang *', req: true, colIdx: 1 },
        { key: 'sesi', label: 'Kategori Sesi', type: 'select', options: ['Akad', 'Resepsi', 'Keduanya', 'Honeymoon / Menginap'], colIdx: 2 },
        { key: 'jumlah', label: 'Jumlah / Satuan', colIdx: 3 },
        { key: 'pic', label: 'Penanggung Jawab', colIdx: 4 },
        { key: 'lokasiSimpan', label: 'Lokasi Penyimpanan', colIdx: 5 },
        { key: 'status', label: 'Status Siap', type: 'select', options: ['Belum', 'Siap', 'Sudah di Venue'], colIdx: 6 },
        { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 7 }
      ]
    });
  }

  /* Reusable CRUD table + modal renderer for clean zero-duplication code */
  function renderGenericModule(body, forceRefresh, cfg) {
    var editable = canEdit(cfg.roles);
    var deletable = canEdit(cfg.delRoles || cfg.roles);
    var state = { search: '', filter: 'ALL', offset: 0, limit: 25 };

    body.innerHTML = '<div id="modSummary"></div><div class="card"><div class="card-header"><h3 class="card-title">' + UI.escHtml(cfg.title) + '</h3></div>' +
      '<div class="toolbar"><div class="toolbar-filters"><input class="form-control" style="max-width:250px;" id="modSearch" placeholder="Cari data..."></div>' +
      '<div class="toolbar-actions">' + (editable ? '<button type="button" class="btn btn-primary" id="btnModAdd">' + UI.svgIcon('plus', 15) + ' Tambah Data</button>' : '') + '</div></div>' +
      '<div id="modTableArea"><p class="muted-text">Memuat data...</p></div></div>';

    function load(force) {
      Api.call(cfg.listAction, state, { useCache: !force }).then(function (res) {
        if (cfg.summaryBuilder && res.summary) {
          document.getElementById('modSummary').innerHTML = cfg.summaryBuilder(res.summary);
        }
        var area = document.getElementById('modTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada data pada modul ini.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr>';
        for (var h = 0; h < cfg.headers.length; h++) t += '<th>' + UI.escHtml(cfg.headers[h]) + '</th>';
        if (editable) t += '<th>Aksi</th>';
        t += '</tr></thead><tbody>';

        for (var i = 0; i < res.rows.length; i++) {
          var row = res.rows[i];
          var cols = cfg.rowMap(row);
          t += '<tr>';
          for (var c = 0; c < cols.length; c++) t += '<td>' + cols[c] + '</td>';
          if (editable) {
            t += '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-act="edit" data-id="' + UI.escHtml(row[0]) + '">Edit</button>' +
              (deletable ? '<button type="button" class="btn btn-ghost btn-sm" data-act="del" data-id="' + UI.escHtml(row[0]) + '">Hapus</button>' : '') + '</div></td>';
          }
          t += '</tr>';
        }
        t += '</tbody></table></div>' + UI.renderPagination(res.total, res.limit, res.offset);
        area.innerHTML = t;

        area.querySelectorAll('[data-page-dir]').forEach(function (pb) {
          pb.addEventListener('click', function () {
            state.offset = pb.getAttribute('data-page-dir') === 'next' ? state.offset + state.limit : Math.max(0, state.offset - state.limit);
            load(false);
          });
        });
        area.querySelectorAll('[data-act]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var item = res.rows.find(function (x) { return x[0] === id; });
            if (btn.getAttribute('data-act') === 'edit' && item) openModal(item);
            if (btn.getAttribute('data-act') === 'del') {
              UI.confirmDialog('Hapus Data', 'Hapus item ' + id + '?', function () {
                Api.call(cfg.delAction, { id: id }).then(function () {
                  Api.invalidatePrefixes([cfg.cachePrefix, 'dashboard.', 'recap.']);
                  UI.toast('Data berhasil dihapus.', 'success');
                  load(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }

    function openModal(item) {
      var fHtml = '<form id="modForm"><div class="form-grid">';
      for (var i = 0; i < cfg.fields.length; i++) {
        var f = cfg.fields[i];
        var val = item ? (item[f.colIdx] || '') : '';
        fHtml += '<div class="form-group ' + (f.full ? 'full' : '') + '"><label class="form-label">' + UI.escHtml(f.label) + '</label>';
        if (f.type === 'select') {
          fHtml += '<select class="form-control" id="mf_' + f.key + '">';
          for (var o = 0; o < f.options.length; o++) {
            var opt = f.options[o];
            fHtml += '<option value="' + UI.escHtml(opt) + '" ' + (val === opt ? 'selected' : '') + '>' + UI.escHtml(opt) + '</option>';
          }
          fHtml += '</select>';
        } else if (f.type === 'textarea') {
          fHtml += '<textarea class="form-control" id="mf_' + f.key + '">' + UI.escHtml(val) + '</textarea>';
        } else {
          fHtml += '<input type="' + (f.type || 'text') + '" class="form-control" id="mf_' + f.key + '" ' + (f.req ? 'required' : '') + ' placeholder="' + UI.escHtml(f.placeholder || '') + '" value="' + UI.escHtml(val) + '">';
        }
        fHtml += '</div>';
      }
      fHtml += '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnModCancel">Batal</button><button type="submit" class="btn btn-primary" id="btnModSave">Simpan</button></div></form>';
      UI.openModal(item ? 'Edit Data (' + item[0] + ')' : 'Tambah Data', fHtml);
      document.getElementById('btnModCancel').onclick = UI.closeModal;
      document.getElementById('modForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnModSave');
        UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan');
        var payload = { id: item ? item[0] : '' };
        for (var j = 0; j < cfg.fields.length; j++) {
          var fd = cfg.fields[j];
          payload[fd.key] = document.getElementById('mf_' + fd.key).value.trim();
        }
        Api.call(cfg.saveAction, payload).then(function () {
          Api.invalidatePrefixes([cfg.cachePrefix, 'dashboard.', 'recap.']);
          UI.closeModal();
          UI.toast('Data berhasil disimpan.', 'success');
          load(true);
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan'); });
      });
    }

    document.getElementById('modSearch').addEventListener('input', function (e) { state.search = e.target.value; state.offset = 0; load(false); });
    if (editable) document.getElementById('btnModAdd').addEventListener('click', function () { openModal(null); });
    load(!!forceRefresh);
  }

  return {
    renderLogistics: renderLogistics,
    renderGenericModule: renderGenericModule
  };
})();
