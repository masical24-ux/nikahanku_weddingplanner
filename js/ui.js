/**
 * NikahanKu — Shared UI Helpers, Inline SVG Icons, Modals, Toasts & Export Engine
 * Aturan Keras: Tidak ada nested template literals, tidak ada alert()/confirm(),
 * semua teks eksternal di-escape via escHtml(), seluruh ikon menggunakan SVG inline.
 */

window.NikahanUI = (function () {
  function escHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRp(num) {
    var n = parseFloat(String(num || '0').replace(/[^0-9.-]/g, '')) || 0;
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function normalizeWaUrl(phone, text) {
    var digits = String(phone || '').replace(/[^0-9]/g, '');
    if (!digits) return '';
    if (digits.indexOf('0') === 0) digits = '62' + digits.substring(1);
    else if (digits.indexOf('62') !== 0) digits = '62' + digits;
    var url = 'https://wa.me/' + digits;
    if (text) url += '?text=' + encodeURIComponent(text);
    return url;
  }

  function svgIcon(name, size) {
    var s = size || 18;
    if (name === 'doveRings') {
      return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 80 80" fill="none" aria-hidden="true">' +
        /* Left tilted 3D ring */
        '<g transform="translate(30 43) rotate(-32)">' +
        '<ellipse cx="0" cy="0" rx="18" ry="11" stroke="#FAF8F5" stroke-width="2.2"/>' +
        '<ellipse cx="0" cy="0" rx="14.5" ry="7.8" stroke="#E5C07B" stroke-width="1.45"/>' +
        '<path d="M-16.5 -2 A18 11 0 0 1 14 -6" stroke="#FFFFFF" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>' +
        '</g>' +
        /* Right tilted 3D ring (interlocked) */
        '<g transform="translate(46 47) rotate(28)">' +
        '<ellipse cx="0" cy="0" rx="18" ry="11" stroke="#FAF8F5" stroke-width="2.2"/>' +
        '<ellipse cx="0" cy="0" rx="14.5" ry="7.8" stroke="#E5C07B" stroke-width="1.45"/>' +
        '<path d="M-14 6.5 A18 11 0 0 0 16.5 1.5" stroke="#FFFFFF" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>' +
        '</g>' +
        /* Over/under pass on left ring top arc */
        '<g transform="translate(30 43) rotate(-32)">' +
        '<path d="M 3 -10.8 A 18 11 0 0 1 17.8 0.5" stroke="#295246" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M 3 -10.8 A 18 11 0 0 1 17.8 0.5" stroke="#FAF8F5" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M 2.5 -7.7 A 14.5 7.8 0 0 1 14.3 0.2" stroke="#E5C07B" stroke-width="1.45" stroke-linecap="round"/>' +
        '</g>' +
        /* Delicate cursive swirl forming small heart */
        '<path d="M46 31 C50 28, 53 33, 55.5 31.5 C57.5 29.8, 55.5 24, 58 23.5 C60.5 23, 60.5 27.5, 58.2 31.5 C61 28.5, 64.5 25.5, 66.2 27.2 C67.8 28.8, 63 32.5, 58.2 33.2" stroke="#E5C07B" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        /* Tiny floating mini hearts */
        '<path d="M68 31.5 c0-.9 1.2-1.2 1.5-.3 c.3-.9 1.5-.6 1.5.3 c0 .9-1.5 1.9-1.5 1.9 s-1.5-1-1.5-1.9z" fill="#E5C07B"/>' +
        '<path d="M71.5 29 c0-.7.9-.9 1.1-.2 c.2-.7 1.1-.5 1.1.2 c0 .7-1.1 1.4-1.1 1.4 s-1.1-.7-1.1-1.4z" fill="#FAF8F5" opacity="0.92"/>' +
        '<path d="M65.5 35 c0-.6.8-.8 1-.2 c.2-.6 1-.4 1 .2 c0 .6-1 1.2-1 1.2 s-1-.6-1-1.2z" fill="#FAF8F5" opacity="0.88"/>' +
        '<path d="M70 35.5 c0-.5.7-.7.9-.15 c.2-.55.9-.35.9.15 c0 .5-.9 1.1-.9 1.1 s-.9-.6-.9-1.1z" fill="#E5C07B" opacity="0.92"/>' +
        '</svg>';
    }
    var paths = {
      rings: '<circle cx="9.2" cy="14" r="5.2"/><circle cx="14.8" cy="14" r="5.2"/><path d="M12 4.5l1.5 1.8L12 8.1l-1.5-1.8z"/>',
      heart: '<path d="M12 21s-7-4.35-9.33-8.54C.74 9.01 2.24 4.5 6.5 4.5c2.12 0 4.02 1.15 5.5 2.9 1.48-1.75 3.38-2.9 5.5-2.9 4.26 0 5.76 4.51 3.83 7.96C19 16.65 12 21 12 21z"/>',
      search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
      chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
      chevronRight: '<polyline points="9 18 15 12 9 6"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/>',
      logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
      dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
      checklist: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
      wallet: '<path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5z"/><path d="M16 12h5"/>',
      users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
      doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
      box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>',
      qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h3"/>',
      bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
      refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
      menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
      close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
      plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
      spark: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
      clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
      phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
      more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'
    };
    var d = paths[name] || paths.heart;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  }

  function toast(message, type) {
    var stack = document.getElementById('toastStack');
    if (!stack) return;
    var div = document.createElement('div');
    div.className = 'toast ' + (type === 'error' ? 'toast-error' : (type === 'success' ? 'toast-success' : ''));
    div.textContent = message;
    stack.appendChild(div);
    setTimeout(function () {
      if (div.parentNode) div.parentNode.removeChild(div);
    }, 3600);
  }

  function openModal(title, htmlContent) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = htmlContent;
    document.getElementById('modalOverlay').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modalOverlay').classList.add('hidden');
    document.getElementById('modalBody').innerHTML = '';
  }

  function confirmDialog(title, message, onConfirm) {
    var overlay = document.getElementById('confirmOverlay');
    document.getElementById('confirmTitle').textContent = title || 'Konfirmasi';
    document.getElementById('confirmMessage').textContent = message || 'Yakin melanjutkan?';
    overlay.classList.remove('hidden');

    var okBtn = document.getElementById('btnConfirmOk');
    var cancelBtn = document.getElementById('btnConfirmCancel');

    function cleanup() {
      overlay.classList.add('hidden');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
    }

    cancelBtn.onclick = cleanup;
    okBtn.onclick = function () {
      cleanup();
      if (typeof onConfirm === 'function') onConfirm();
    };
  }

  function badgeClass(status) {
    var s = String(status || '').toLowerCase();
    if (s === 'selesai' || s === 'hadir' || s === 'lunas' || s === 'lengkap' || s === 'siap' || s === 'aktif' || s === 'sudah dikirim' || s === 'diterima' || s === 'terkonfirmasi') {
      return 'badge badge-success';
    }
    if (s === 'proses' || s === 'deal / dp' || s === 'cicilan' || s === 'berlangsung' || s === 'ragu' || s === 'produksi' || s === 'menunggu_persetujuan') {
      return 'badge badge-gold';
    }
    if (s === 'tinggi' || s === 'mendesak' || s === 'tidak hadir' || s === 'nonaktif' || s === 'batal') {
      return 'badge badge-danger';
    }
    if (s === 'sedang' || s === 'peringatan') {
      return 'badge badge-warn';
    }
    return 'badge badge-neutral';
  }

  function setButtonLoading(btn, isLoading, loadingText, defaultText) {
    if (!btn) return;
    if (isLoading) {
      btn.dataset.origText = defaultText || btn.textContent;
      btn.disabled = true;
      btn.textContent = loadingText || 'Menyimpan...';
    } else {
      btn.disabled = false;
      btn.textContent = btn.dataset.origText || defaultText || 'Simpan';
    }
  }

  function renderPagination(total, limit, offset) {
    var page = Math.floor(offset / limit) + 1;
    var totalPages = Math.max(1, Math.ceil(total / limit));
    return '<div class="pagination-bar">' +
      '<span>Menampilkan ' + (total === 0 ? 0 : offset + 1) + ' - ' + Math.min(total, offset + limit) + ' dari ' + total + ' data (Hal. ' + page + '/' + totalPages + ')</span>' +
      '<div class="row-actions">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-page-dir="prev" ' + (offset <= 0 ? 'disabled' : '') + '>Sebelumnya</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-page-dir="next" ' + (offset + limit >= total ? 'disabled' : '') + '>Berikutnya</button>' +
      '</div></div>';
  }

  function exportExcelWorkbook(filename, sheetsArray) {
    if (typeof XLSX === 'undefined') {
      toast('Library Excel (SheetJS) belum termuat. Cek koneksi internet.', 'error');
      return;
    }
    var wb = XLSX.utils.book_new();
    for (var i = 0; i < sheetsArray.length; i++) {
      var s = sheetsArray[i];
      var data = [s.headers].concat(s.rows || []);
      var ws = XLSX.utils.aoa_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, String(s.sheetName || 'Data').substring(0, 31));
    }
    XLSX.writeFile(wb, filename);
    toast('File Excel berhasil diunduh: ' + filename, 'success');
  }

  function exportPdfReport(filename, title, subtitle, sections) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      toast('Library PDF (jsPDF) belum termuat. Cek koneksi internet.', 'error');
      return;
    }
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.setFontSize(16);
    doc.setTextColor(47, 93, 80);
    doc.text(title || 'NikahanKu Report', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(95, 104, 100);
    doc.text(subtitle || '', 14, 24);

    var y = 30;
    for (var i = 0; i < sections.length; i++) {
      var sec = sections[i];
      if (y > 260) {
        doc.addPage();
        y = 18;
      }
      if (sec.heading) {
        doc.setFontSize(12);
        doc.setTextColor(30, 36, 34);
        doc.text(sec.heading, 14, y);
        y += 4;
      }
      if (sec.summaryLines && sec.summaryLines.length > 0) {
        doc.setFontSize(9.5);
        doc.setTextColor(77, 87, 83);
        for (var l = 0; l < sec.summaryLines.length; l++) {
          doc.text(sec.summaryLines[l], 14, y + 4);
          y += 5;
        }
        y += 2;
      }
      if (sec.headers && sec.rows) {
        doc.autoTable({
          startY: y,
          head: [sec.headers],
          body: sec.rows,
          styles: { fontSize: 8.5, cellPadding: 2.2 },
          headStyles: { fillColor: [47, 93, 80], textColor: [250, 248, 245] },
          margin: { left: 14, right: 14 }
        });
        y = doc.lastAutoTable.finalY + 10;
      }
    }
    doc.save(filename);
    toast('File PDF berhasil diunduh: ' + filename, 'success');
  }

  return {
    escHtml: escHtml,
    formatRp: formatRp,
    normalizeWaUrl: normalizeWaUrl,
    svgIcon: svgIcon,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirmDialog: confirmDialog,
    badgeClass: badgeClass,
    setButtonLoading: setButtonLoading,
    renderPagination: renderPagination,
    exportExcelWorkbook: exportExcelWorkbook,
    exportPdfReport: exportPdfReport
  };
})();
