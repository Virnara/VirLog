/* =====================================================================
   VirLog v1.4 — Utilitas UI, Ikon SVG, Grafik SVG Interaktif & Format Rekap
   ===================================================================== */
(function (global) {
  'use strict';

  var Config = global.VirLog.Config;

  var MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  var MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(n) {
    var num = Math.round(Math.abs(Number(n) || 0));
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatRupiah(amount, currency) {
    var cur = currency || 'Rp';
    var n = Math.round(Number(amount) || 0);
    var sign = n < 0 ? '-' : '';
    return sign + cur + formatNumber(Math.abs(n));
  }

  function formatShortRupiah(amount) {
    var n = Math.abs(Number(amount) || 0);
    var sign = Number(amount) < 0 ? '-' : '';
    if (n >= 1000000) return sign + (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace('.', ',') + 'jt';
    if (n >= 1000) return sign + Math.round(n / 1000) + 'rb';
    return sign + String(Math.round(n));
  }

  function formatDateIndo(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '-';
    var parts = iso.split('-');
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    var dt = new Date(y, m - 1, d);
    return DAY_NAMES[dt.getDay()] + ', ' + d + ' ' + MONTH_SHORT[m - 1] + ' ' + y;
  }

  function formatDateShort(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '-';
    var p = iso.split('-');
    return parseInt(p[2], 10) + ' ' + MONTH_SHORT[parseInt(p[1], 10) - 1];
  }

  function formatMonthIndo(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '-';
    var p = ym.split('-');
    return MONTH_NAMES[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }

  function formatMonthShort(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '-';
    var p = ym.split('-');
    return MONTH_SHORT[parseInt(p[1], 10) - 1];
  }

  function getCurrentMonthYM() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function shiftMonthYM(ym, delta) {
    var p = ym.split('-');
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1 + delta, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function svgIcon(name, className) {
    var path = Config.ICONS[name] || Config.ICONS.tag;
    var cls = className ? ' class="' + escapeHtml(className) + '"' : '';
    return '<svg' + cls + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function renderAvatar(avatarId) {
    var av = Config.AVATARS.find(function (a) { return a.id === avatarId; }) || Config.AVATARS[0];
    if (av.isEmblem) {
      return '<img src="assets/icons/virlog-emblem.svg" alt="Lambang VirLog" />';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + av.svg + '</svg>';
  }

  function getChartColors() {
    var cs = global.getComputedStyle(document.documentElement);
    var out = [];
    for (var i = 1; i <= 8; i++) {
      var val = cs.getPropertyValue('--chart-' + i).trim();
      out.push(val || '#38b585');
    }
    return out;
  }

  function showToast(message, isError) {
    var wrap = document.getElementById('toast-container');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2800);
  }

  /* ---- Diagram Donut SVG Interaktif ---- */
  function buildDonutSVG(items, total, activeCatId, labelText) {
    var size = 220;
    var cx = 110;
    var cy = 110;
    var r = 78;
    var sw = 28;
    var circ = 2 * Math.PI * r;
    var colors = getChartColors();

    if (!total || !items.length) {
      return (
        '<svg class="donut-svg" viewBox="0 0 220 220" role="img" aria-label="Diagram belum ada data">' +
          '<circle cx="110" cy="110" r="78" fill="none" stroke="var(--surface-hover)" stroke-width="28"/>' +
          '<text x="110" y="106" text-anchor="middle" class="donut-center-label">Belum ada data</text>' +
          '<text x="110" y="126" text-anchor="middle" class="donut-center-val">Rp0</text>' +
        '</svg>'
      );
    }

    var offset = 0;
    var activeItem = activeCatId ? items.find(function (x) { return x.categoryId === activeCatId; }) : null;
    var slices = '';

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var frac = item.total / total;
      var dash = Math.max(frac * circ, 1.5);
      var gap = items.length > 1 ? 1.5 : 0;
      var seg = Math.max(dash - gap, 0.8);
      var color = colors[i % colors.length];
      var isAct = activeCatId && activeCatId === item.categoryId;
      var opacity = activeCatId ? (isAct ? '1' : '0.32') : '1';
      var strokeW = isAct ? (sw + 6) : sw;

          slices +=
        '<circle class="donut-slice' + (isAct ? ' active' : '') + '" ' +
          'data-cat-id="' + escapeHtml(item.categoryId) + '" ' +
          'cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' +
          'fill="none" stroke="' + escapeHtml(color) + '" ' +
          'stroke-width="' + strokeW + '" ' +
          'stroke-dasharray="' + seg.toFixed(2) + ' ' + circ.toFixed(2) + '" ' +
          'stroke-dashoffset="' + (-offset).toFixed(2) + '" ' +
          'stroke-opacity="' + opacity + '">' +
          '<title>' + escapeHtml(item.name) + ': ' + escapeHtml(formatRupiah(item.total)) + ' (' + (frac * 100).toFixed(1) + '%)</title>' +
        '</circle>';


      offset += dash;
    }

    var centerTitle = activeItem ? activeItem.name.slice(0, 16) : (labelText || 'Total');
    var centerValue = activeItem ? formatShortRupiah(activeItem.total) : formatShortRupiah(total);
    var centerSub = activeItem ? ((activeItem.total / total) * 100).toFixed(1) + '%' : items.length + ' kategori';

        return (
      '<svg class="donut-svg" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Diagram Donut ' + escapeHtml(labelText) + '">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--surface-hover)" stroke-width="' + sw + '" stroke-opacity="0.45"/>' +
        '<g transform="rotate(-90 ' + cx + ' ' + cy + ')">' +
          slices +
        '</g>' +
        '<text x="110" y="99" text-anchor="middle" class="donut-center-label">' + escapeHtml(centerTitle) + '</text>' +
        '<text x="110" y="119" text-anchor="middle" class="donut-center-val tabular-nums">' + escapeHtml(centerValue) + '</text>' +
        '<text x="110" y="136" text-anchor="middle" class="donut-center-label">' + escapeHtml(centerSub) + '</text>' +
      '</svg>'
    );

  }

  /* ---- Grafik Batang SVG Adaptif (Arus Kas 6 Bulan / Harian) ---- */
  function buildBarChartSVG(series) {
    /* series: [{ label, income, expense, fullLabel }] */
    var w = 520;
    var h = 210;
    var padL = 48;
    var padR = 14;
    var padT = 18;
    var padB = 34;
    var innerW = w - padL - padR;
    var innerH = h - padT - padB;

    var maxVal = 0;
    for (var i = 0; i < series.length; i++) {
      if (series[i].income > maxVal) maxVal = series[i].income;
      if (series[i].expense > maxVal) maxVal = series[i].expense;
    }
    if (maxVal === 0) maxVal = 100000;

    var grid = '';
    var steps = 3;
    for (var g = 0; g <= steps; g++) {
      var val = Math.round((maxVal / steps) * g);
      var y = padT + innerH - (innerH * (g / steps));
      grid +=
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" ' +
          'stroke="var(--border)" stroke-width="1" stroke-dasharray="' + (g === 0 ? '' : '3 3') + '"/>' +
        '<text x="' + (padL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--text-dim)">' +
          escapeHtml(formatShortRupiah(val)) +
        '</text>';
    }

    var n = series.length || 1;
    var slotW = innerW / n;
    var barGap = n > 12 ? 1 : 3;
    var barW = Math.max(3, Math.min(18, (slotW - (n > 12 ? 3 : 10) - barGap) / 2));
    var bars = '';

    for (var j = 0; j < series.length; j++) {
      var pt = series[j];
      var centerX = padL + slotW * j + slotW / 2;
      var incH = (pt.income / maxVal) * innerH;
      var expH = (pt.expense / maxVal) * innerH;
      var incY = padT + innerH - incH;
      var expY = padT + innerH - expH;
      var tipText = pt.fullLabel + ' • Masuk: ' + formatRupiah(pt.income) + ' | Keluar: ' + formatRupiah(pt.expense);

      bars +=
        '<g class="bar-group" data-bar-tip="' + escapeHtml(tipText) + '" style="cursor:pointer;">' +
          '<rect x="' + (centerX - slotW / 2).toFixed(1) + '" y="' + padT + '" width="' + slotW.toFixed(1) + '" height="' + innerH + '" fill="transparent"/>' +
          '<rect x="' + (centerX - barW - barGap / 2).toFixed(1) + '" y="' + incY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(incH, 0).toFixed(1) + '" rx="2" fill="var(--income)">' +
            '<title>' + escapeHtml(tipText) + '</title>' +
          '</rect>' +
          '<rect x="' + (centerX + barGap / 2).toFixed(1) + '" y="' + expY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(expH, 0).toFixed(1) + '" rx="2" fill="var(--expense)">' +
            '<title>' + escapeHtml(tipText) + '</title>' +
          '</rect>';

      var showLabel = n <= 12 || (j === 0 || j === n - 1 || (j + 1) % 5 === 0);
      if (showLabel) {
        bars +=
          '<text x="' + centerX.toFixed(1) + '" y="' + (h - 12) + '" text-anchor="middle" font-size="10" fill="var(--text-muted)">' +
            escapeHtml(pt.label) +
          '</text>';
      }
      bars += '</g>';
    }

    return (
      '<svg class="bar-chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Grafik batang arus kas">' +
        grid + bars +
      '</svg>'
    );
  }

  /* ---- Format Teks Rekap untuk Bagikan ---- */
  function buildRecapText(monthYM, summary, breakdownExpense, profile, currency) {
    var cur = currency || 'Rp';
    var lines = [];
    lines.push('=== Rekap Keuangan VirLog v' + Config.APP_VERSION + ' ===');
    lines.push('Periode : ' + formatMonthIndo(monthYM));
    if (profile && profile.name) lines.push('Pemilik : ' + profile.name);
    lines.push('--------------------------------');
    lines.push('Pemasukan   : ' + formatRupiah(summary.income, cur));
    lines.push('Pengeluaran : ' + formatRupiah(summary.expense, cur));
    lines.push('Netral/Mutasi: ' + formatRupiah(summary.neutral, cur));
    lines.push('Selisih Net : ' + formatRupiah(summary.net, cur));

    if (profile && profile.monthlyTarget > 0) {
      var pct = ((summary.expense / profile.monthlyTarget) * 100).toFixed(1);
      lines.push('Target Keluar: ' + formatRupiah(profile.monthlyTarget, cur) + ' (' + pct + '% terpakai)');
    }

    if (breakdownExpense.length) {
      lines.push('--------------------------------');
      lines.push('Top Kategori Pengeluaran:');
      var top = breakdownExpense.slice(0, 6);
      for (var i = 0; i < top.length; i++) {
        var share = summary.expense > 0 ? ((top[i].total / summary.expense) * 100).toFixed(1) : '0.0';
        lines.push((i + 1) + '. ' + top[i].name + ': ' + formatRupiah(top[i].total, cur) + ' (' + share + '%)');
      }
    }

    lines.push('--------------------------------');
    lines.push('Dicatat 100% lokal & offline di VirLog.');
    return lines.join('\n');
  }

  global.VirLog = global.VirLog || {};
  global.VirLog.UI = {
    escapeHtml: escapeHtml,
    formatNumber: formatNumber,
    formatRupiah: formatRupiah,
    formatShortRupiah: formatShortRupiah,
    formatDateIndo: formatDateIndo,
    formatDateShort: formatDateShort,
    formatMonthIndo: formatMonthIndo,
    formatMonthShort: formatMonthShort,
    getCurrentMonthYM: getCurrentMonthYM,
    shiftMonthYM: shiftMonthYM,
    svgIcon: svgIcon,
    renderAvatar: renderAvatar,
    getChartColors: getChartColors,
    showToast: showToast,
    buildDonutSVG: buildDonutSVG,
    buildBarChartSVG: buildBarChartSVG,
    buildRecapText: buildRecapText
  };
})(window);
