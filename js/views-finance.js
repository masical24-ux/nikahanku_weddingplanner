/**
 * NikahanKu — Finance Management Views (#18 - #22)
 */

window.NikahanViewsFinance = (function () {
  var Api = window.NikahanApi;
  var UI = window.NikahanUI;
  var activeSubTab = 'transactions';

  function canEdit(roles) {
    var u = Api.getSavedUser();
    return u && roles.indexOf(u.role) !== -1;
  }

  function renderFinance(container, forceRefresh, subTabOverride) {
    if (subTabOverride) activeSubTab = subTabOverride;
    var u = Api.getSavedUser();
    var isWo = u && u.role === 'WO';

    var tabs = [
      { id: 'transactions', label: 'Transaction Management' },
      { id: 'vendorPayments', label: 'Vendor Payment' },
      { id: 'familyContrib', label: 'Family Contribution', hidden: isWo },
      { id: 'comparison', label: 'Budget Comparison' },
      { id: 'report', label: 'Financial Report' }
    ];

    var html = '<div class="subtab-bar">';
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].hidden) continue;
      html += '<button type="button" class="subtab-btn ' + (activeSubTab === tabs[i].id ? 'active' : '') + '" data-ftab="' + tabs[i].id + '">' + tabs[i].label + '</button>';
    }
    html += '</div><div id="financeBody"></div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-ftab]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeSubTab = b.getAttribute('data-ftab');
        renderFinance(container, false);
      });
    });

    var body = document.getElementById('financeBody');
    if (activeSubTab === 'transactions') renderTransactions(body, forceRefresh);
    else if (activeSubTab === 'vendorPayments') renderVendorPayments(body, forceRefresh);
    else if (activeSubTab === 'familyContrib' && !isWo) renderFamilyContributions(body, forceRefresh);
    else if (activeSubTab === 'comparison') renderFinanceReportTab(body, forceRefresh, true);
    else renderFinanceReportTab(body, forceRefresh, false);
  }

  /* #18 Transaction Management */
  function renderTransactions(body, forceRefresh) {
    var editable = canEdit(['PASANGAN']);
    var state = { search: '', filter: 'ALL', offset: 0, limit: 25 };
    body.innerHTML = '<div id="trxKpi"></div><div class="card"><div class="card-header"><h3 class="card-title">Pemasukan &amp; Pengeluaran Pernikahan (#18)</h3></div>' +
      '<div class="toolbar"><div class="toolbar-filters">' +
      '<input class="form-control" style="max-width:220px;" id="trxSearch" placeholder="Cari deskripsi / kategori...">' +
      '<select class="form-control" style="max-width:160px;" id="trxTipe"><option value="ALL">Semua Tipe</option><option>Pemasukan</option><option>Pengeluaran</option></select>' +
      '</div><div class="toolbar-actions">' + (editable ? '<button type="button" class="btn btn-primary" id="btnAddTrx">' + UI.svgIcon('plus', 15) + ' Catat Transaksi</button>' : '') + '</div></div>' +
      '<div id="trxTableArea"><p class="muted-text">Memuat transaksi...</p></div></div>';

    function load(force) {
      Api.call('transactions.list', state, { useCache: !force }).then(function (res) {
        var s = res.summary || {};
        document.getElementById('trxKpi').innerHTML = '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Pemasukan Transaksi</span></div><div class="kpi-value">' + UI.formatRp(s.totalPemasukan || 0) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Pengeluaran</span></div><div class="kpi-value">' + UI.formatRp(s.totalPengeluaran || 0) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Arus Kas Transaksi</span></div><div class="kpi-value">' + UI.formatRp(s.saldoTransaksi || 0) + '</div></div>' +
          '</div>';

        var area = document.getElementById('trxTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada catatan transaksi.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID &amp; Tanggal</th><th>Tipe &amp; Kategori</th><th>Deskripsi &amp; Sumber</th><th>Nominal</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          t += '<tr><td class="num-tabular"><div class="cell-primary">' + UI.escHtml(r[0]) + '</div><div class="cell-meta">' + UI.escHtml(r[1]) + '</div></td>' +
            '<td><span class="' + (r[2] === 'Pemasukan' ? 'badge badge-success' : 'badge badge-warn') + '">' + UI.escHtml(r[2]) + '</span><div class="cell-meta">' + UI.escHtml(r[3]) + '</div></td>' +
            '<td><div class="cell-primary">' + UI.escHtml(r[4]) + '</div><div class="cell-meta">' + UI.escHtml(r[6]) + ' &bull; ' + UI.escHtml(r[7]) + '</div></td>' +
            '<td class="num-tabular"><strong>' + UI.formatRp(r[5]) + '</strong></td>' +
            (editable ? '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-act="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button><button type="button" class="btn btn-ghost btn-sm" data-act="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button></div></td>' : '') +
            '</tr>';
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
            if (btn.getAttribute('data-act') === 'edit' && item) openTrxModal(item, function () { load(true); });
            if (btn.getAttribute('data-act') === 'del') {
              UI.confirmDialog('Hapus Transaksi', 'Hapus transaksi ' + id + '?', function () {
                Api.call('transactions.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['transactions.', 'finance.', 'dashboard.', 'recap.']);
                  UI.toast('Transaksi dihapus.', 'success');
                  load(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }

    function openTrxModal(item, onSaved) {
      var html = '<form id="trxForm"><div class="form-grid">' +
        '<div class="form-group"><label class="form-label">Tanggal *</label><input type="date" class="form-control" id="fTrxTgl" required value="' + UI.escHtml(item ? item[1] : new Date().toISOString().slice(0, 10)) + '"></div>' +
        '<div class="form-group"><label class="form-label">Tipe</label><select class="form-control" id="fTrxTipe"><option>Pengeluaran</option><option>Pemasukan</option></select></div>' +
        '<div class="form-group"><label class="form-label">Kategori</label><input class="form-control" id="fTrxKat" placeholder="Venue / Catering / Tabungan" value="' + UI.escHtml(item ? item[3] : '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Nominal (Rp) *</label><input type="number" min="1" class="form-control" id="fTrxNom" required value="' + UI.escHtml(item ? item[5] : '') + '"></div>' +
        '<div class="form-group full"><label class="form-label">Deskripsi *</label><input class="form-control" id="fTrxDesc" required value="' + UI.escHtml(item ? item[4] : '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Metode Pembayaran</label><input class="form-control" id="fTrxMet" value="' + UI.escHtml(item ? item[6] : 'Transfer Bank') + '"></div>' +
        '<div class="form-group"><label class="form-label">Sumber Dana</label><input class="form-control" id="fTrxSmb" value="' + UI.escHtml(item ? item[7] : 'Tabungan Bersama') + '"></div>' +
        '<div class="form-group full"><label class="form-label">Link Bukti Transfer (Opsional)</label><input class="form-control" id="fTrxBukti" value="' + UI.escHtml(item ? item[9] : '') + '"></div>' +
        '</div><div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelTrx">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveTrx">Simpan</button></div></form>';
      UI.openModal(item ? 'Edit Transaksi (' + item[0] + ')' : 'Catat Transaksi Baru', html);
      if (item) document.getElementById('fTrxTipe').value = item[2];
      document.getElementById('btnCancelTrx').onclick = UI.closeModal;
      document.getElementById('trxForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('btnSaveTrx');
        UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan');
        Api.call('transactions.save', {
          id: item ? item[0] : '',
          tanggal: document.getElementById('fTrxTgl').value,
          tipe: document.getElementById('fTrxTipe').value,
          kategori: document.getElementById('fTrxKat').value.trim(),
          nominal: document.getElementById('fTrxNom').value,
          deskripsi: document.getElementById('fTrxDesc').value.trim(),
          metode: document.getElementById('fTrxMet').value.trim(),
          sumberDana: document.getElementById('fTrxSmb').value.trim(),
          refId: item ? item[8] : '',
          buktiLink: document.getElementById('fTrxBukti').value.trim()
        }).then(function () {
          Api.invalidatePrefixes(['transactions.', 'finance.', 'dashboard.', 'recap.']);
          UI.closeModal();
          UI.toast('Transaksi tersimpan.', 'success');
          onSaved();
        }).catch(function (e) { UI.toast(e.message, 'error'); })
          .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan'); });
      });
    }

    document.getElementById('trxSearch').addEventListener('input', function (e) { state.search = e.target.value; state.offset = 0; load(false); });
    document.getElementById('trxTipe').addEventListener('change', function (e) { state.filter = e.target.value; state.offset = 0; load(false); });
    if (editable) document.getElementById('btnAddTrx').addEventListener('click', function () { openTrxModal(null, function () { load(true); }); });
    load(!!forceRefresh);
  }

  /* #19 Vendor Payment */
  function renderVendorPayments(body, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'WO']);
    var canDel = canEdit(['PASANGAN']);
    var state = { search: '', filter: 'ALL', offset: 0, limit: 25 };
    body.innerHTML = '<div id="vpKpi"></div><div id="vpBalanceCard"></div>' +
      '<div class="card"><div class="card-header"><h3 class="card-title">Riwayat Pembayaran Vendor (#19)</h3></div>' +
      '<div class="toolbar"><div class="toolbar-filters"><input class="form-control" style="max-width:220px;" id="vpSearch" placeholder="Cari vendor / jenis bayar..."></div>' +
      '<div class="toolbar-actions">' + (editable ? '<button type="button" class="btn btn-primary" id="btnAddVp">' + UI.svgIcon('plus', 15) + ' Catat Pembayaran Vendor</button>' : '') + '</div></div>' +
      '<div id="vpTableArea"><p class="muted-text">Memuat pembayaran vendor...</p></div></div>';

    function load(force) {
      Api.call('vendorPayments.list', state, { useCache: !force }).then(function (res) {
        var s = res.summary || {};
        document.getElementById('vpKpi').innerHTML = '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Kontrak Vendor</span></div><div class="kpi-value">' + UI.formatRp(s.totalTagihan || 0) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Sudah Dibayarkan</span></div><div class="kpi-value">' + UI.formatRp(s.totalDibayar || 0) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Sisa Tagihan Vendor</span></div><div class="kpi-value">' + UI.formatRp(s.sisaTagihan || 0) + '</div></div>' +
          '</div>';

        var bals = s.vendorBalances || [];
        if (bals.length > 0) {
          var bHtml = '<div class="card"><div class="card-header"><h3 class="card-title">Sisa Tagihan per Vendor Deal</h3></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Vendor</th><th>Total Tagihan</th><th>Sudah Bayar</th><th>Sisa Tagihan</th></tr></thead><tbody>';
          for (var b = 0; b < bals.length; b++) {
            var vb = bals[b];
            bHtml += '<tr><td><div class="cell-primary">' + UI.escHtml(vb.namaVendor) + '</div><div class="cell-meta">' + UI.escHtml(vb.vendorId) + ' &bull; ' + UI.escHtml(vb.kategori) + '</div></td>' +
              '<td class="num-tabular">' + UI.formatRp(vb.totalTagihan) + '</td>' +
              '<td class="num-tabular">' + UI.formatRp(vb.sudahBayar) + '</td>' +
              '<td class="num-tabular"><strong>' + UI.formatRp(vb.sisaTagihan) + '</strong></td></tr>';
          }
          bHtml += '</tbody></table></div></div>';
          document.getElementById('vpBalanceCard').innerHTML = bHtml;
        } else {
          document.getElementById('vpBalanceCard').innerHTML = '';
        }

        var area = document.getElementById('vpTableArea');
        if (!res.rows.length) {
          area.innerHTML = '<div class="empty-state">Belum ada pembayaran vendor tercatat.</div>';
          return;
        }
        var t = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID &amp; Tanggal</th><th>Vendor &amp; Jenis</th><th>Nominal Bayar</th><th>Jatuh Tempo &amp; Status</th>' + (editable ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>';
        for (var i = 0; i < res.rows.length; i++) {
          var r = res.rows[i];
          t += '<tr><td class="num-tabular"><div class="cell-primary">' + UI.escHtml(r[0]) + '</div><div class="cell-meta">' + UI.escHtml(r[6]) + '</div></td>' +
            '<td><div class="cell-primary">' + UI.escHtml(r[2]) + '</div><div class="cell-meta">' + UI.escHtml(r[4]) + (r[1] ? ' (' + UI.escHtml(r[1]) + ')' : '') + '</div></td>' +
            '<td class="num-tabular"><strong>' + UI.formatRp(r[5]) + '</strong></td>' +
            '<td><span class="' + UI.badgeClass(r[8]) + '">' + UI.escHtml(r[8]) + '</span><div class="cell-meta">Tempo: ' + UI.escHtml(r[7] || '-') + '</div></td>' +
            (editable ? '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-act="edit" data-id="' + UI.escHtml(r[0]) + '">Edit</button>' + (canDel ? '<button type="button" class="btn btn-ghost btn-sm" data-act="del" data-id="' + UI.escHtml(r[0]) + '">Hapus</button>' : '') + '</div></td>' : '') +
            '</tr>';
        }
        t += '</tbody></table></div>';
        area.innerHTML = t;

        area.querySelectorAll('[data-act]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id');
            var item = res.rows.find(function (x) { return x[0] === id; });
            if (btn.getAttribute('data-act') === 'edit' && item) openVpModal(item, function () { load(true); });
            if (btn.getAttribute('data-act') === 'del') {
              UI.confirmDialog('Hapus Pembayaran', 'Hapus catatan pembayaran ' + id + '?', function () {
                Api.call('vendorPayments.delete', { id: id }).then(function () {
                  Api.invalidatePrefixes(['vendorPayments.', 'transactions.', 'finance.', 'dashboard.']);
                  UI.toast('Pembayaran dihapus.', 'success');
                  load(true);
                }).catch(function (e) { UI.toast(e.message, 'error'); });
              });
            }
          });
        });
      });
    }

    function openVpModal(item, onSaved) {
      Api.call('vendors.list', { limit: 100, offset: 0 }, { useCache: true }).then(function (vRes) {
        var vOpts = '<option value="">-- Pilih Vendor atau Isi Manual --</option>';
        for (var i = 0; i < vRes.rows.length; i++) {
          var v = vRes.rows[i];
          var sel = item && item[1] === v[0] ? 'selected' : '';
          vOpts += '<option value="' + UI.escHtml(v[0]) + '" data-nama="' + UI.escHtml(v[1]) + '" data-harga="' + UI.escHtml(v[6]) + '" ' + sel + '>' + UI.escHtml(v[1]) + ' (' + UI.formatRp(v[6]) + ')</option>';
        }
        var html = '<form id="vpForm"><div class="form-grid">' +
          '<div class="form-group full"><label class="form-label">Pilih Vendor Terdaftar</label><select class="form-control" id="fVpSel">' + vOpts + '</select></div>' +
          '<div class="form-group"><label class="form-label">Nama Vendor *</label><input class="form-control" id="fVpNama" required value="' + UI.escHtml(item ? item[2] : '') + '"></div>' +
          '<div class="form-group"><label class="form-label">Total Tagihan Paket (Rp)</label><input type="number" min="0" class="form-control" id="fVpTot" value="' + UI.escHtml(item ? item[3] : '0') + '"></div>' +
          '<div class="form-group"><label class="form-label">Jenis Pembayaran</label><select class="form-control" id="fVpJenis"><option>DP</option><option>Cicilan</option><option>Pelunasan</option></select></div>' +
          '<div class="form-group"><label class="form-label">Nominal Dibayar (Rp) *</label><input type="number" min="1" class="form-control" id="fVpNom" required value="' + UI.escHtml(item ? item[5] : '') + '"></div>' +
          '<div class="form-group"><label class="form-label">Tanggal Bayar</label><input type="date" class="form-control" id="fVpTgl" value="' + UI.escHtml(item ? item[6] : new Date().toISOString().slice(0, 10)) + '"></div>' +
          '<div class="form-group"><label class="form-label">Jatuh Tempo Berikutnya</label><input type="date" class="form-control" id="fVpJt" value="' + UI.escHtml(item ? item[7] : '') + '"></div>' +
          '<div class="form-group"><label class="form-label">Status Pembayaran</label><select class="form-control" id="fVpSt"><option>Cicilan</option><option>Lunas</option></select></div>' +
          '<div class="form-group"><label class="form-label">Link Bukti Transfer</label><input class="form-control" id="fVpBukti" value="' + UI.escHtml(item ? item[9] : '') + '"></div>' +
          '</div><p class="muted-text">Pembayaran vendor otomatis tersinkron ke Transaction Management.</p>' +
          '<div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelVp">Batal</button><button type="submit" class="btn btn-primary" id="btnSaveVp">Simpan Pembayaran</button></div></form>';
        UI.openModal(item ? 'Edit Pembayaran (' + item[0] + ')' : 'Catat Pembayaran Vendor', html);
        if (item) {
          document.getElementById('fVpJenis').value = item[4];
          document.getElementById('fVpSt').value = item[8];
        }
        document.getElementById('fVpSel').addEventListener('change', function (e) {
          var opt = e.target.selectedOptions[0];
          if (opt && opt.value) {
            document.getElementById('fVpNama').value = opt.getAttribute('data-nama') || '';
            document.getElementById('fVpTot').value = opt.getAttribute('data-harga') || '0';
          }
        });
        document.getElementById('btnCancelVp').onclick = UI.closeModal;
        document.getElementById('vpForm').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var btn = document.getElementById('btnSaveVp');
          UI.setButtonLoading(btn, true, 'Menyimpan...', 'Simpan Pembayaran');
          Api.call('vendorPayments.save', {
            id: item ? item[0] : '',
            vendorId: document.getElementById('fVpSel').value,
            namaVendor: document.getElementById('fVpNama').value.trim(),
            totalTagihan: document.getElementById('fVpTot').value,
            jenisBayar: document.getElementById('fVpJenis').value,
            nominalBayar: document.getElementById('fVpNom').value,
            tanggalBayar: document.getElementById('fVpTgl').value,
            jatuhTempo: document.getElementById('fVpJt').value,
            statusBayar: document.getElementById('fVpSt').value,
            buktiLink: document.getElementById('fVpBukti').value.trim()
          }).then(function () {
            Api.invalidatePrefixes(['vendorPayments.', 'transactions.', 'finance.', 'dashboard.', 'recap.']);
            UI.closeModal();
            UI.toast('Pembayaran vendor tersimpan & tersinkron ke kas.', 'success');
            onSaved();
          }).catch(function (e) { UI.toast(e.message, 'error'); })
            .finally(function () { UI.setButtonLoading(btn, false, 'Menyimpan...', 'Simpan Pembayaran'); });
        });
      });
    }

    document.getElementById('vpSearch').addEventListener('input', function (e) { state.search = e.target.value; load(false); });
    if (editable) document.getElementById('btnAddVp').addEventListener('click', function () { openVpModal(null, function () { load(true); }); });
    load(!!forceRefresh);
  }

  /* #20 Family Contribution */
  function renderFamilyContributions(body, forceRefresh) {
    var editable = canEdit(['PASANGAN', 'KELUARGA']);
    var canDel = canEdit(['PASANGAN']);
    window.NikahanViewsLogistics.renderGenericModule(body, forceRefresh, {
      listAction: 'familyContributions.list',
      saveAction: 'familyContributions.save',
      delAction: 'familyContributions.delete',
      cachePrefix: 'familyContributions.',
      title: 'Kontribusi Dana Keluarga Pria & Wanita (#20)',
      roles: editable ? ['PASANGAN', 'KELUARGA'] : [],
      delRoles: canDel ? ['PASANGAN'] : [],
      summaryBuilder: function (s) {
        return '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Keluarga Pihak Pria</span></div><div class="kpi-value">' + UI.formatRp(s.totalPria || 0) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Keluarga Pihak Wanita</span></div><div class="kpi-value">' + UI.formatRp(s.totalWanita || 0) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Kontribusi Keluarga</span></div><div class="kpi-value">' + UI.formatRp(s.totalSemua || 0) + '</div></div>' +
          '</div>';
      },
      headers: ['Penyumbang & Tanggal', 'Pihak Keluarga', 'Jenis & Metode', 'Nominal'],
      rowMap: function (r) {
        return [
          '<div class="cell-primary">' + UI.escHtml(r[1]) + '</div><div class="cell-meta num-tabular">' + UI.escHtml(r[5]) + '</div>',
          '<span class="badge badge-gold">' + UI.escHtml(r[2]) + '</span>',
          '<div>' + UI.escHtml(r[3]) + '</div><div class="cell-meta">' + UI.escHtml(r[6]) + '</div>',
          '<strong class="num-tabular">' + UI.formatRp(r[4]) + '</strong>'
        ];
      },
      fields: [
        { key: 'namaPenyumbang', label: 'Nama Penyumbang *', req: true, colIdx: 1 },
        { key: 'pihak', label: 'Pihak Keluarga', type: 'select', options: ['Pihak Pria', 'Pihak Wanita', 'Kerabat / Lainnya'], colIdx: 2 },
        { key: 'jenis', label: 'Jenis Kontribusi', type: 'select', options: ['Dana Tunai / Transfer', 'Tanggungan Vendor Langsung', 'Perlengkapan'], colIdx: 3 },
        { key: 'nominal', label: 'Nominal (Rp) *', type: 'number', req: true, colIdx: 4 },
        { key: 'tanggal', label: 'Tanggal Terima', type: 'date', colIdx: 5 },
        { key: 'metode', label: 'Metode Terima', colIdx: 6 },
        { key: 'catatan', label: 'Catatan', type: 'textarea', full: true, colIdx: 7 }
      ]
    });
  }

  /* #21 Budget Comparison & #22 Financial Report */
  function renderFinanceReportTab(body, forceRefresh, comparisonOnly) {
    body.innerHTML = '<div class="card"><p class="muted-text">Menghitung laporan keuangan pernikahan...</p></div>';
    Api.call('finance.report', {}, { useCache: !forceRefresh }).then(function (res) {
      var d = res.data;
      var html = '<div class="kpi-grid">' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Dana Masuk</span></div><div class="kpi-value">' + UI.formatRp(d.totalDanaMasuk) + '</div><div class="kpi-foot">Pribadi ' + UI.formatRp(d.totalPemasukanTrx) + ' + Keluarga ' + UI.formatRp(d.totalFamilyContrib) + '</div></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Total Biaya Aktual</span></div><div class="kpi-value">' + UI.formatRp(d.totalPengeluaran) + '</div><div class="kpi-foot">Anggaran awal: ' + UI.formatRp(d.totalAnggaranAwal) + '</div></div>' +
        '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Sisa Dana Pernikahan</span></div><div class="kpi-value">' + UI.formatRp(d.sisaDana) + '</div><div class="kpi-foot">Varians budget: ' + UI.formatRp(d.variansTotal) + '</div></div>' +
        '</div>';

      html += '<div class="card"><div class="card-header"><div><h3 class="card-title">' + (comparisonOnly ? 'Perbandingan Anggaran Awal vs Biaya Aktual (#21)' : 'Laporan Keuangan Pernikahan (#22)') + '</h3></div>' +
        '<div class="row-actions"><button type="button" class="btn btn-secondary btn-sm" id="btnFinPdf">' + UI.svgIcon('download', 14) + ' Unduh PDF</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="btnFinXls">' + UI.svgIcon('download', 14) + ' Unduh Excel</button></div></div>';

      if (!d.comparison.length) {
        html += '<div class="empty-state">Belum ada data anggaran atau pengeluaran untuk dibandingkan.</div>';
      } else {
        html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kategori</th><th>Anggaran Awal</th><th>Estimasi</th><th>Pengeluaran Aktual</th><th>Selisih (Varians)</th></tr></thead><tbody>';
        for (var i = 0; i < d.comparison.length; i++) {
          var c = d.comparison[i];
          var cls = c.varians >= 0 ? 'badge badge-success' : 'badge badge-danger';
          html += '<tr><td class="cell-primary">' + UI.escHtml(c.kategori) + '</td>' +
            '<td class="num-tabular">' + UI.formatRp(c.anggaranAwal) + '</td>' +
            '<td class="num-tabular">' + UI.formatRp(c.estimasi) + '</td>' +
            '<td class="num-tabular"><strong>' + UI.formatRp(c.aktual) + '</strong></td>' +
            '<td class="num-tabular"><span class="' + cls + '">' + UI.formatRp(c.varians) + '</span></td></tr>';
        }
        html += '</tbody></table></div>';
      }
      html += '</div>';

      if (!comparisonOnly) {
        html += '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Kontribusi Pihak Pria</span></div><div class="kpi-value">' + UI.formatRp(d.contribPria) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Kontribusi Pihak Wanita</span></div><div class="kpi-value">' + UI.formatRp(d.contribWanita) + '</div></div>' +
          '<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">Sisa Tagihan Vendor</span></div><div class="kpi-value">' + UI.formatRp(d.sisaTagihanVendor) + '</div></div>' +
          '</div>';
      }

      body.innerHTML = html;

      document.getElementById('btnFinPdf').addEventListener('click', function () {
        var rows = d.comparison.map(function (c) {
          return [c.kategori, UI.formatRp(c.anggaranAwal), UI.formatRp(c.estimasi), UI.formatRp(c.aktual), UI.formatRp(c.varians)];
        });
        UI.exportPdfReport('Laporan-Keuangan-NikahanKu.pdf', 'Laporan Keuangan Pernikahan — NikahanKu', 'Dicetak pada ' + new Date().toLocaleString('id-ID'), [
          {
            heading: 'Ringkasan Arus Dana',
            summaryLines: [
              'Total Dana Masuk: ' + UI.formatRp(d.totalDanaMasuk) + ' (Pribadi: ' + UI.formatRp(d.totalPemasukanTrx) + ', Keluarga: ' + UI.formatRp(d.totalFamilyContrib) + ')',
              'Total Biaya Aktual: ' + UI.formatRp(d.totalPengeluaran) + ' | Sisa Dana: ' + UI.formatRp(d.sisaDana),
              'Sisa Tagihan Vendor Deal: ' + UI.formatRp(d.sisaTagihanVendor)
            ],
            headers: ['Kategori', 'Anggaran Awal', 'Estimasi', 'Aktual', 'Varians'],
            rows: rows
          }
        ]);
      });

      document.getElementById('btnFinXls').addEventListener('click', function () {
        var rows = d.comparison.map(function (c) {
          return [c.kategori, c.anggaranAwal, c.estimasi, c.aktual, c.varians];
        });
        UI.exportExcelWorkbook('Laporan-Keuangan-NikahanKu.xlsx', [
          { sheetName: 'Perbandingan Budget', headers: ['Kategori', 'Anggaran Awal', 'Estimasi', 'Pengeluaran Aktual', 'Varians'], rows: rows },
          { sheetName: 'Ringkasan Dana', headers: ['Metrik', 'Nilai (Rp)'], rows: [
            ['Total Dana Masuk', d.totalDanaMasuk],
            ['Kontribusi Keluarga Pria', d.contribPria],
            ['Kontribusi Keluarga Wanita', d.contribWanita],
            ['Total Pengeluaran Aktual', d.totalPengeluaran],
            ['Sisa Dana Pernikahan', d.sisaDana],
            ['Sisa Tagihan Vendor', d.sisaTagihanVendor]
          ] }
        ]);
      });
    });
  }

  return { renderFinance: renderFinance };
})();
