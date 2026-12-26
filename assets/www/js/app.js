/* =====================================================================
   VirLog v1.4 — Controller Aplikasi Utama (5 Tab Mobile-First)
   Tab: Beranda, Riwayat, Rekap & Diagram, Setelan, Profil
   ===================================================================== */
(function (global) {
  'use strict';

  var Config = global.VirLog.Config;
  var Storage = global.VirLog.Storage;
  var Parser = global.VirLog.Parser;
  var UI = global.VirLog.UI;

  var state = {
    activeTab: 'beranda',
    selectedMonth: UI.getCurrentMonthYM(),
    filterType: 'all',
    filterCategory: 'all',
    filterQuery: '',
    chartType: 'expense',
    barMode: 'monthly6',
    selectedDonutCatId: null,
    selectedCustomIcon: 'tag',
    editingTxId: null,
    pendingImportData: null
  };

  /* ---- Helper Hitung Ringkasan ---- */
  function computeSummary(txList) {
    var income = 0;
    var expense = 0;
    var neutral = 0;
    for (var i = 0; i < txList.length; i++) {
      var t = txList[i];
      if (t.type === 'income') income += t.amount;
      else if (t.type === 'neutral') neutral += t.amount;
      else expense += t.amount;
    }
    return {
      income: income,
      expense: expense,
      neutral: neutral,
      net: income - expense,
      count: txList.length
    };
  }

  function computeBreakdown(txList, type) {
    var map = {};
    var total = 0;
    for (var i = 0; i < txList.length; i++) {
      var t = txList[i];
      if (t.type !== type) continue;
      if (!map[t.categoryId]) {
        var cat = Storage.getCategoryById(t.categoryId);
        map[t.categoryId] = {
          categoryId: t.categoryId,
          name: cat ? cat.name : t.categoryId,
          icon: cat ? cat.icon : 'tag',
          total: 0,
          count: 0
        };
      }
      map[t.categoryId].total += t.amount;
      map[t.categoryId].count += 1;
      total += t.amount;
    }
    var items = Object.keys(map).map(function (k) { return map[k]; });
    items.sort(function (a, b) { return b.total - a.total; });
    return { items: items, total: total };
  }

  function getMonthTransactions(ym) {
    var all = Storage.getTransactions();
    return all.filter(function (t) { return t.date.slice(0, 7) === ym; });
  }

  /* ---- Tema ---- */
  function applyTheme(themeId) {
    var valid = Config.THEMES.find(function (t) { return t.id === themeId; }) || Config.THEMES[0];
    document.documentElement.setAttribute('data-theme', valid.id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', valid.meta);
    Storage.saveSettings({ theme: valid.id });
    updateThemeUI(valid.id);
  }

  function updateThemeUI(activeId) {
    var cards = document.querySelectorAll('.theme-card');
    cards.forEach(function (card) {
      card.classList.toggle('active', card.getAttribute('data-theme-id') === activeId);
    });
  }

  /* ---- Navigasi 5 Tab ---- */
  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.tab-panel').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'tab-' + tabId);
    });
    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      var isAct = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    renderCurrentTab();
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCurrentTab() {
    if (state.activeTab === 'beranda') renderBeranda();
    else if (state.activeTab === 'riwayat') renderRiwayat();
    else if (state.activeTab === 'rekap') renderRekap();
    else if (state.activeTab === 'setelan') renderSetelan();
    else if (state.activeTab === 'profil') renderProfil();
  }

  /* ---- Render Item Transaksi ---- */
  function renderTxItemHTML(tx, currency) {
    var cat = Storage.getCategoryById(tx.categoryId);
    var signPrefix = tx.type === 'income' ? '+' : (tx.type === 'neutral' ? '~' : '-');
    var amtClass = tx.type === 'income' ? 'text-income' : (tx.type === 'neutral' ? 'text-neutral' : 'text-expense');
    var typeLabel = tx.type === 'income' ? 'Masuk' : (tx.type === 'neutral' ? 'Netral' : 'Keluar');
    var titleText = tx.note || (cat ? cat.name : 'Transaksi');

    return (
      '<div class="tx-item" data-tx-id="' + UI.escapeHtml(tx.id) + '" role="button" tabindex="0">' +
        '<div class="tx-icon ' + UI.escapeHtml(tx.type) + '">' + UI.svgIcon(cat ? cat.icon : 'tag') + '</div>' +
        '<div class="tx-body">' +
          '<div class="tx-title">' + UI.escapeHtml(titleText) + '</div>' +
          '<div class="tx-meta">' +
            '<span>' + UI.escapeHtml(cat ? cat.name : '-') + '</span>' +
            '<span>•</span>' +
            '<span>' + UI.escapeHtml(typeLabel) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="tx-amount tabular-nums ' + amtClass + '">' +
          UI.escapeHtml(signPrefix + UI.formatRupiah(tx.amount, currency)) +
        '</div>' +
      '</div>'
    );
  }

  function renderGroupedTxList(list, currency) {
    if (!list.length) {
      return (
        '<div class="empty-state">' +
          UI.svgIcon('wallet') +
          '<p class="fw-600">Belum ada transaksi tercatat</p>' +
          '<p class="text-xs mt-1">Ketik seperti "mie ayam 18rb" atau "+uang saku 500rb" di tab Beranda.</p>' +
        '</div>'
      );
    }
    var groups = {};
    var order = [];
    for (var i = 0; i < list.length; i++) {
      var d = list[i].date;
      if (!groups[d]) {
        groups[d] = [];
        order.push(d);
      }
      groups[d].push(list[i]);
    }
    var html = '';
    for (var g = 0; g < order.length; g++) {
      var dateKey = order[g];
      var items = groups[dateKey];
      var daySum = computeSummary(items);
      var netLabel = (daySum.net >= 0 ? '+' : '') + UI.formatShortRupiah(daySum.net);
      html += '<div class="tx-group-date"><span>' + UI.escapeHtml(UI.formatDateIndo(dateKey)) + '</span><span class="tabular-nums">' + UI.escapeHtml(netLabel) + '</span></div>';
      html += '<div class="tx-list">';
      for (var j = 0; j < items.length; j++) {
        html += renderTxItemHTML(items[j], currency);
      }
      html += '</div>';
    }
    return html;
  }

  /* ---- 1. TAB BERANDA ---- */
  function renderBeranda() {
    var settings = Storage.getSettings();
    var profile = Storage.getProfile();
    var cur = settings.currency || 'Rp';
    var allTx = Storage.getTransactions();
    var allSum = computeSummary(allTx);

    var thisYM = UI.getCurrentMonthYM();
    var monthTx = allTx.filter(function (t) { return t.date.slice(0, 7) === thisYM; });
    var monthSum = computeSummary(monthTx);

    var todayStr = Storage.getTodayISO();
    var todayTx = allTx.filter(function (t) { return t.date === todayStr; });
    var todaySum = computeSummary(todayTx);

    var balEl = document.getElementById('hero-balance');
    if (balEl) balEl.textContent = settings.hideBalance ? cur + ' ••••••' : UI.formatRupiah(allSum.net, cur);

    var toggleBtn = document.getElementById('btn-toggle-balance');
    if (toggleBtn) toggleBtn.textContent = settings.hideBalance ? 'Tampilkan' : 'Sembunyikan';

    var greetEl = document.getElementById('hero-greeting');
    if (greetEl) greetEl.textContent = profile.name + ' • ' + UI.formatMonthIndo(thisYM);

    setText('stat-month-income', settings.hideBalance ? '••••' : UI.formatRupiah(monthSum.income, cur));
    setText('stat-month-expense', settings.hideBalance ? '••••' : UI.formatRupiah(monthSum.expense, cur));
    setText('stat-today-expense', settings.hideBalance ? '••••' : UI.formatRupiah(todaySum.expense, cur));

    /* Progress target pengeluaran bulanan */
    var targetWrap = document.getElementById('budget-bar-wrap');
    if (targetWrap) {
      if (profile.monthlyTarget > 0) {
        var pct = Math.min(100, Math.round((monthSum.expense / profile.monthlyTarget) * 100));
        var rawPct = (monthSum.expense / profile.monthlyTarget) * 100;
        var fillCls = 'progress-fill' + (rawPct >= 100 ? ' over' : (rawPct >= 75 ? ' warn' : ''));
        targetWrap.classList.remove('hidden');
        setText('budget-label', 'Target keluar ' + UI.formatRupiah(monthSum.expense, cur) + ' / ' + UI.formatRupiah(profile.monthlyTarget, cur));
        setText('budget-pct', Math.round(rawPct) + '%');
        var fillEl = document.getElementById('budget-fill');
        if (fillEl) {
          fillEl.className = fillCls;
          fillEl.style.width = pct + '%';
        }
      } else {
        targetWrap.classList.add('hidden');
      }
    }

    /* Daftar 6 transaksi terbaru */
    var recentWrap = document.getElementById('home-recent-list');
    if (recentWrap) {
      var recent = allTx.slice(0, 6);
      if (!recent.length) {
        recentWrap.innerHTML =
          '<div class="empty-state">' +
            UI.svgIcon('sparkles') +
            '<p class="fw-600">Dompet lokal siap dicatat</p>' +
            '<p class="text-xs mt-1">Ketik transaksi di kolom chat di atas, atau coba data contoh untuk melihat diagram.</p>' +
            '<div class="mt-2"><button type="button" class="btn btn-sm" id="btn-home-demo">' + UI.svgIcon('chart') + ' Muat Data Contoh</button></div>' +
          '</div>';
        var demoBtn = document.getElementById('btn-home-demo');
        if (demoBtn) demoBtn.addEventListener('click', loadSampleData);
      } else {
        recentWrap.innerHTML = renderGroupedTxList(recent, cur);
        bindTxClicks(recentWrap);
      }
    }

    /* Quick example chips */
    var chipWrap = document.getElementById('quick-examples');
    if (chipWrap && !chipWrap.childElementCount) {
      chipWrap.innerHTML = Config.QUICK_EXAMPLES.map(function (ex) {
        return '<button type="button" class="chip" data-example="' + UI.escapeHtml(ex) + '">' + UI.escapeHtml(ex) + '</button>';
      }).join('');
      chipWrap.querySelectorAll('.chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var input = document.getElementById('chat-input');
          if (!input) return;
          input.value = btn.getAttribute('data-example');
          input.focus();
          updateChatPreview();
        });
      });
    }
  }

  function updateChatPreview() {
    var input = document.getElementById('chat-input');
    var prev = document.getElementById('chat-preview');
    var settings = Storage.getSettings();
    if (!input || !prev) return;
    var text = input.value.trim();
    if (!text || !settings.showPreview) {
      prev.classList.add('hidden');
      return;
    }

    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lines.length > 1) {
      var batch = Parser.parseMultiLine(text);
      var okCount = batch.filter(function (r) { return r.ok; }).length;
      prev.classList.remove('hidden');
      prev.innerHTML =
        '<span class="badge badge-accent">' + okCount + '/' + lines.length + ' baris siap dicatat</span>' +
        '<span class="text-muted">Input batch terdeteksi — klik Catat untuk menyimpan sekaligus.</span>';
      return;
    }

    var res = Parser.parseLine(text);
    prev.classList.remove('hidden');
    if (!res.ok) {
      prev.innerHTML = '<span class="badge badge-expense">Periksa</span><span class="text-muted">' + UI.escapeHtml(res.error) + '</span>';
      return;
    }

    var badgeCls = res.type === 'income' ? 'badge-income' : (res.type === 'neutral' ? 'badge-neutral' : 'badge-expense');
    var typeLabel = res.type === 'income' ? 'Pemasukan' : (res.type === 'neutral' ? 'Netral' : 'Pengeluaran');
    prev.innerHTML =
      '<span class="badge ' + badgeCls + '">' + UI.escapeHtml(typeLabel) + '</span>' +
      '<strong class="tabular-nums">' + UI.escapeHtml(UI.formatRupiah(res.amount, settings.currency)) + '</strong>' +
      '<span class="badge badge-accent">' + UI.escapeHtml(res.categoryName) + '</span>' +
      '<span class="text-muted">' + UI.escapeHtml(res.note) + ' • ' + UI.escapeHtml(UI.formatDateShort(res.date)) + '</span>';
  }

  function handleChatSubmit() {
    var input = document.getElementById('chat-input');
    if (!input) return;
    var raw = input.value.trim();
    if (!raw) {
      UI.showToast('Ketik transaksi dulu, misalnya: mie ayam 18rb', true);
      input.focus();
      return;
    }

    var results = Parser.parseMultiLine(raw);
    var valid = results.filter(function (r) { return r.ok; });
    var invalid = results.filter(function (r) { return !r.ok; });

    if (!valid.length) {
      UI.showToast(invalid[0] ? invalid[0].error : 'Format belum dikenali.', true);
      return;
    }

    Storage.addManyTransactions(valid);
    input.value = '';
    updateChatPreview();
    renderBeranda();

    if (valid.length === 1) {
      var t = valid[0];
      UI.showToast('Tercatat: ' + t.note + ' (' + UI.formatRupiah(t.amount, Storage.getSettings().currency) + ')');
    } else {
      UI.showToast(valid.length + ' transaksi berhasil dicatat' + (invalid.length ? ' (' + invalid.length + ' baris dilewati)' : ''));
    }
  }

  /* ---- 2. TAB RIWAYAT ---- */
  function populateCategorySelect(selEl, includeAll, typeFilter) {
    if (!selEl) return;
    var all = Storage.getAllCategories();
    var filtered = typeFilter && typeFilter !== 'all'
      ? all.filter(function (c) { return c.type === typeFilter; })
      : all;
    var currentVal = selEl.value;
    var html = includeAll ? '<option value="all">Semua Kategori</option>' : '';
    var groups = [
      { key: 'expense', label: 'Pengeluaran' },
      { key: 'income',  label: 'Pemasukan' },
      { key: 'neutral', label: 'Netral / Mutasi' }
    ];
    groups.forEach(function (g) {
      var sub = filtered.filter(function (c) { return c.type === g.key; });
      if (!sub.length) return;
      html += '<optgroup label="' + g.label + '">';
      sub.forEach(function (c) {
        html += '<option value="' + UI.escapeHtml(c.id) + '">' + UI.escapeHtml(c.name) + '</option>';
      });
      html += '</optgroup>';
    });
    selEl.innerHTML = html;
    if (currentVal && selEl.querySelector('option[value="' + CSS_ESC(currentVal) + '"]')) {
      selEl.value = currentVal;
    }
  }

  function CSS_ESC(s) {
    return String(s).replace(/["\\]/g, '\\$&');
  }

  function renderRiwayat() {
    var settings = Storage.getSettings();
    var cur = settings.currency || 'Rp';
    setText('history-month-label', UI.formatMonthIndo(state.selectedMonth));

    var catSel = document.getElementById('filter-category');
    if (catSel) {
      populateCategorySelect(catSel, true, state.filterType);
      catSel.value = state.filterCategory;
      if (catSel.value !== state.filterCategory) {
        state.filterCategory = 'all';
        catSel.value = 'all';
      }
    }

    var monthTxs = getMonthTransactions(state.selectedMonth);
    var q = state.filterQuery.trim().toLowerCase();
    var filtered = monthTxs.filter(function (t) {
      if (state.filterType !== 'all' && t.type !== state.filterType) return false;
      if (state.filterCategory !== 'all' && t.categoryId !== state.filterCategory) return false;
      if (q) {
        var cat = Storage.getCategoryById(t.categoryId);
        var hay = (t.note + ' ' + (cat ? cat.name : '') + ' ' + t.rawInput + ' ' + t.amount).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var sum = computeSummary(filtered);
    setText('history-count', filtered.length + ' transaksi');
    setText('history-income', UI.formatRupiah(sum.income, cur));
    setText('history-expense', UI.formatRupiah(sum.expense, cur));
    setText('history-net', UI.formatRupiah(sum.net, cur));

    var wrap = document.getElementById('history-list');
    if (wrap) {
      wrap.innerHTML = renderGroupedTxList(filtered, cur);
      bindTxClicks(wrap);
    }
  }

  /* ---- 3. TAB REKAP & DIAGRAM ---- */
  function renderRekap() {
    var settings = Storage.getSettings();
    var cur = settings.currency || 'Rp';
    setText('rekap-month-label', UI.formatMonthIndo(state.selectedMonth));

    var monthTxs = getMonthTransactions(state.selectedMonth);
    var sum = computeSummary(monthTxs);
    setText('rekap-income', UI.formatRupiah(sum.income, cur));
    setText('rekap-expense', UI.formatRupiah(sum.expense, cur));
    setText('rekap-neutral', UI.formatRupiah(sum.neutral, cur));

    /* Switch buttons */
    document.querySelectorAll('[data-chart-type]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-chart-type') === state.chartType);
    });
    document.querySelectorAll('[data-bar-mode]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-bar-mode') === state.barMode);
    });

    var bd = computeBreakdown(monthTxs, state.chartType);
    var typeLabel = state.chartType === 'income' ? 'Pemasukan' : (state.chartType === 'neutral' ? 'Netral' : 'Pengeluaran');
    if (state.selectedDonutCatId && !bd.items.some(function (x) { return x.categoryId === state.selectedDonutCatId; })) {
      state.selectedDonutCatId = null;
    }

    var donutWrap = document.getElementById('donut-chart-wrap');
    if (donutWrap) {
      donutWrap.innerHTML = UI.buildDonutSVG(bd.items, bd.total, state.selectedDonutCatId, typeLabel);
      donutWrap.querySelectorAll('.donut-slice').forEach(function (el) {
        el.addEventListener('click', function () {
          var cid = el.getAttribute('data-cat-id');
          state.selectedDonutCatId = state.selectedDonutCatId === cid ? null : cid;
          renderRekap();
        });
      });
    }

    var legendWrap = document.getElementById('donut-legend-list');
    var colors = UI.getChartColors();
    if (legendWrap) {
      if (!bd.items.length) {
        legendWrap.innerHTML = '<div class="empty-state"><p class="text-sm">Belum ada ' + UI.escapeHtml(typeLabel.toLowerCase()) + ' di bulan ini.</p></div>';
      } else {
        legendWrap.innerHTML = bd.items.map(function (item, idx) {
          var pct = bd.total > 0 ? ((item.total / bd.total) * 100).toFixed(1) : '0.0';
          var color = colors[idx % colors.length];
          var isAct = state.selectedDonutCatId === item.categoryId;
          return (
            '<div class="legend-item' + (isAct ? ' active' : '') + '" data-cat-id="' + UI.escapeHtml(item.categoryId) + '">' +
              '<span class="legend-swatch" style="background:' + UI.escapeHtml(color) + '"></span>' +
              '<span class="legend-name">' + UI.escapeHtml(item.name) + ' <span class="text-dim">(' + item.count + ')</span></span>' +
              '<span class="legend-pct tabular-nums">' + pct + '%</span>' +
              '<span class="legend-val tabular-nums">' + UI.escapeHtml(UI.formatShortRupiah(item.total)) + '</span>' +
            '</div>'
          );
        }).join('');
        legendWrap.querySelectorAll('.legend-item').forEach(function (el) {
          el.addEventListener('click', function () {
            var cid = el.getAttribute('data-cat-id');
            if (state.selectedDonutCatId === cid) {
              /* Klik kedua kali langsung filter ke Riwayat */
              state.filterType = state.chartType;
              state.filterCategory = cid;
              switchTab('riwayat');
            } else {
              state.selectedDonutCatId = cid;
              renderRekap();
            }
          });
        });
      }
    }

    var hintEl = document.getElementById('donut-hint');
    if (hintEl) {
      hintEl.textContent = state.selectedDonutCatId
        ? 'Ketuk lagi item terpilih di legenda untuk membuka daftar transaksinya di Riwayat.'
        : 'Ketuk irisan diagram atau legenda untuk menyorot porsi kategori.';
    }

    /* Grafik Batang SVG */
    var barSeries = [];
    if (state.barMode === 'monthly6') {
      var allTxs = Storage.getTransactions();
      for (var m = -5; m <= 0; m++) {
        var ym = UI.shiftMonthYM(state.selectedMonth, m);
        var sub = allTxs.filter(function (t) { return t.date.slice(0, 7) === ym; });
        var s = computeSummary(sub);
        barSeries.push({
          label: UI.formatMonthShort(ym),
          fullLabel: UI.formatMonthIndo(ym),
          income: s.income,
          expense: s.expense
        });
      }
    } else {
      var p = state.selectedMonth.split('-');
      var yNum = parseInt(p[0], 10);
      var mNum = parseInt(p[1], 10);
      var daysInMonth = new Date(yNum, mNum, 0).getDate();
      for (var d = 1; d <= daysInMonth; d++) {
        var iso = state.selectedMonth + '-' + String(d).padStart(2, '0');
        var dSub = monthTxs.filter(function (t) { return t.date === iso; });
        var ds = computeSummary(dSub);
        barSeries.push({
          label: String(d),
          fullLabel: UI.formatDateIndo(iso),
          income: ds.income,
          expense: ds.expense
        });
      }
    }

    var barWrap = document.getElementById('bar-chart-wrap');
    if (barWrap) {
      barWrap.innerHTML = UI.buildBarChartSVG(barSeries);
      barWrap.querySelectorAll('.bar-group').forEach(function (g) {
        g.addEventListener('click', function () {
          setText('bar-tooltip', g.getAttribute('data-bar-tip') || 'Ketuk batang untuk melihat rincian.');
        });
      });
    }
    setText('bar-tooltip', 'Ketuk batang grafik untuk melihat nominal Pemasukan & Pengeluaran.');
  }

  /* ---- 4. TAB SETELAN ---- */
  function renderSetelan() {
    var settings = Storage.getSettings();
    /* Render 16 Tema */
    var themeGrid = document.getElementById('theme-grid');
    if (themeGrid) {
      themeGrid.innerHTML = Config.THEMES.map(function (t) {
        var sw = t.swatches.map(function (hex) {
          return '<span style="background:' + UI.escapeHtml(hex) + '"></span>';
        }).join('');
        return (
          '<button type="button" class="theme-card' + (t.id === settings.theme ? ' active' : '') + '" data-theme-id="' + UI.escapeHtml(t.id) + '">' +
            '<div class="theme-swatch">' + sw + '</div>' +
            '<div><div class="theme-name">' + UI.escapeHtml(t.name) + '</div><div class="theme-sub">' + UI.escapeHtml(t.desc) + '</div></div>' +
          '</button>'
        );
      }).join('');
      themeGrid.querySelectorAll('.theme-card').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-theme-id');
          applyTheme(id);
          UI.showToast('Tema diubah ke ' + (btn.querySelector('.theme-name').textContent));
        });
      });
    }

    /* Switch Pratinjau Parser */
    var prevToggle = document.getElementById('toggle-parser-preview');
    if (prevToggle) prevToggle.checked = !!settings.showPreview;

    /* Statistik & Kategori (37 Bawaan + Kustom) */
    var allCats = Storage.getAllCategories();
    var customCats = Storage.getCustomCategories();
    setText('cat-count-badge', Config.DEFAULT_CATEGORIES.length + ' bawaan + ' + customCats.length + ' kustom');

    renderIconPicker();
    renderCategoryList(allCats);

    /* Info Penyimpanan */
    var txCount = Storage.getTransactions().length;
    setText('storage-summary', txCount + ' transaksi tersimpan lokal (kunci: ' + Config.STORAGE_KEYS.tx + ').');
  }

  function renderIconPicker() {
    var wrap = document.getElementById('custom-icon-picker');
    if (!wrap) return;
    wrap.innerHTML = Config.CUSTOM_ICON_CHOICES.map(function (iconKey) {
      return (
        '<button type="button" class="icon-opt' + (state.selectedCustomIcon === iconKey ? ' active' : '') + '" data-icon-key="' + UI.escapeHtml(iconKey) + '" title="' + UI.escapeHtml(iconKey) + '">' +
          UI.svgIcon(iconKey) +
        '</button>'
      );
    }).join('');
    wrap.querySelectorAll('.icon-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.selectedCustomIcon = btn.getAttribute('data-icon-key');
        wrap.querySelectorAll('.icon-opt').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
      });
    });
  }

  function renderCategoryList(allCats) {
    var wrap = document.getElementById('category-manager-list');
    if (!wrap) return;
    wrap.innerHTML = allCats.map(function (cat) {
      var colorCls = cat.type === 'income' ? 'text-income' : (cat.type === 'neutral' ? 'text-neutral' : 'text-expense');
      var delBtn = cat.builtin
        ? ''
        : '<button type="button" class="btn-icon" data-del-cat="' + UI.escapeHtml(cat.id) + '" title="Hapus kategori" style="width:24px;height:24px;color:var(--expense);">' + UI.svgIcon('close') + '</button>';
      return (
        '<div class="cat-item">' +
          '<span class="' + colorCls + '">' + UI.svgIcon(cat.icon) + '</span>' +
          '<span class="cat-item-name" title="' + UI.escapeHtml(cat.name) + '">' + UI.escapeHtml(cat.name) + '</span>' +
          delBtn +
        '</div>'
      );
    }).join('');
    wrap.querySelectorAll('[data-del-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-del-cat');
        if (confirm('Hapus kategori kustom ini? Transaksi lama akan dipindahkan ke kategori Lainnya.')) {
          Storage.deleteCustomCategory(id);
          renderSetelan();
          UI.showToast('Kategori kustom dihapus.');
        }
      });
    });
  }

  /* ---- 5. TAB PROFIL ---- */
  function renderProfil() {
    var profile = Storage.getProfile();
    var settings = Storage.getSettings();
    var cur = settings.currency || 'Rp';
    var allTx = Storage.getTransactions();
    var allSum = computeSummary(allTx);

    var avPreview = document.getElementById('profile-avatar-preview');
    if (avPreview) avPreview.innerHTML = UI.renderAvatar(profile.avatarId);

    setText('profile-display-name', profile.name);
    setText('profile-display-motto', profile.motto || 'Belum ada motto pribadi.');
    setText('profile-stat-tx', String(allTx.length));
    setText('profile-stat-cats', String(Storage.getAllCategories().length));
    setText('profile-stat-net', UI.formatShortRupiah(allSum.net));

    var nameInput = document.getElementById('profile-name-input');
    var mottoInput = document.getElementById('profile-motto-input');
    var targetInput = document.getElementById('profile-target-input');
    if (nameInput) nameInput.value = profile.name;
    if (mottoInput) mottoInput.value = profile.motto;
    if (targetInput) targetInput.value = profile.monthlyTarget ? String(profile.monthlyTarget) : '';

    var avGrid = document.getElementById('avatar-grid');
    if (avGrid) {
      avGrid.innerHTML = Config.AVATARS.map(function (a) {
        return (
          '<button type="button" class="avatar-choice' + (a.id === profile.avatarId ? ' active' : '') + '" data-avatar-id="' + UI.escapeHtml(a.id) + '" title="' + UI.escapeHtml(a.name) + '">' +
            UI.renderAvatar(a.id) +
          '</button>'
        );
      }).join('');
      avGrid.querySelectorAll('.avatar-choice').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Storage.saveProfile({ avatarId: btn.getAttribute('data-avatar-id') });
          renderProfil();
          UI.showToast('Avatar profil diperbarui.');
        });
      });
    }

    /* Progress target bulan ini di tab profil */
    var mSum = computeSummary(getMonthTransactions(UI.getCurrentMonthYM()));
    var targetInfo = document.getElementById('profile-target-info');
    if (targetInfo) {
      if (profile.monthlyTarget > 0) {
        var rem = profile.monthlyTarget - mSum.expense;
        targetInfo.textContent = rem >= 0
          ? 'Sisa ruang belanja bulan ini: ' + UI.formatRupiah(rem, cur)
          : 'Pengeluaran melewati target sebesar ' + UI.formatRupiah(Math.abs(rem), cur);
      } else {
        targetInfo.textContent = 'Isi 0 atau kosongkan jika tidak ingin menggunakan batas target bulanan.';
      }
    }
  }

  /* ---- Modal Tambah / Edit Transaksi ---- */
  function openTxModal(txId) {
    state.editingTxId = txId || null;
    var modal = document.getElementById('modal-tx');
    var delBtn = document.getElementById('btn-tx-delete');
    var titleEl = document.getElementById('modal-tx-title');
    var typeEl = document.getElementById('tx-type');
    var amtEl = document.getElementById('tx-amount');
    var catEl = document.getElementById('tx-category');
    var dateEl = document.getElementById('tx-date');
    var noteEl = document.getElementById('tx-note');
    if (!modal) return;

    if (txId) {
      var tx = Storage.getTransactions().find(function (x) { return x.id === txId; });
      if (!tx) return;
      titleEl.textContent = 'Edit Transaksi';
      typeEl.value = tx.type;
      populateCategorySelect(catEl, false, tx.type);
      catEl.value = tx.categoryId;
      amtEl.value = String(tx.amount);
      dateEl.value = tx.date;
      noteEl.value = tx.note;
      delBtn.classList.remove('hidden');
    } else {
      titleEl.textContent = 'Catat Manual';
      typeEl.value = 'expense';
      populateCategorySelect(catEl, false, 'expense');
      amtEl.value = '';
      dateEl.value = Storage.getTodayISO();
      noteEl.value = '';
      delBtn.classList.add('hidden');
    }
    modal.classList.remove('hidden');
    setTimeout(function () { if (amtEl) amtEl.focus(); }, 60);
  }

  function closeTxModal() {
    var modal = document.getElementById('modal-tx');
    if (modal) modal.classList.add('hidden');
    state.editingTxId = null;
  }

  function saveTxFromModal(e) {
    e.preventDefault();
    var type = document.getElementById('tx-type').value;
    var amount = parseInt(String(document.getElementById('tx-amount').value || '').replace(/\D/g, ''), 10);
    var categoryId = document.getElementById('tx-category').value;
    var date = document.getElementById('tx-date').value || Storage.getTodayISO();
    var note = document.getElementById('tx-note').value.trim();

    if (!amount || amount <= 0) {
      UI.showToast('Masukkan nominal yang valid (> 0).', true);
      return;
    }

    if (state.editingTxId) {
      Storage.updateTransaction(state.editingTxId, { type: type, amount: amount, categoryId: categoryId, date: date, note: note || Storage.getCategoryById(categoryId).name });
      UI.showToast('Transaksi diperbarui.');
    } else {
      Storage.addTransaction({ type: type, amount: amount, categoryId: categoryId, date: date, note: note || Storage.getCategoryById(categoryId).name, rawInput: '[manual]' });
      UI.showToast('Transaksi ditambahkan.');
    }
    closeTxModal();
    renderCurrentTab();
  }

  /* ---- Bagikan Rekap ---- */
  function openRecapModal() {
    var monthTxs = getMonthTransactions(state.selectedMonth);
    var sum = computeSummary(monthTxs);
    var bd = computeBreakdown(monthTxs, 'expense');
    var profile = Storage.getProfile();
    var cur = Storage.getSettings().currency || 'Rp';
    var text = UI.buildRecapText(state.selectedMonth, sum, bd.items, profile, cur);

    var pre = document.getElementById('recap-preview-text');
    if (pre) pre.textContent = text;
    var modal = document.getElementById('modal-recap');
    if (modal) modal.classList.remove('hidden');
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        UI.showToast('Teks disalin ke papan klip.');
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      UI.showToast('Teks disalin ke papan klip.');
    } catch (e) {
      UI.showToast('Gagal menyalin otomatis. Salin manual dari kotak pratinjau.', true);
    }
    document.body.removeChild(ta);
  }

  /* ---- Muat Data Contoh ---- */
  function loadSampleData() {
    var existing = Storage.getTransactions();
    if (existing.length > 0 && !confirm('Tambahkan 15 contoh transaksi untuk menguji diagram? Data lamamu tidak dihapus.')) {
      return;
    }
    Storage.addManyTransactions(Storage.getSampleTransactions());
    UI.showToast('15 contoh transaksi berhasil dimuat!');
    renderCurrentTab();
  }

  /* ---- Utilitas ---- */
  function setText(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function bindTxClicks(container) {
    container.querySelectorAll('.tx-item').forEach(function (item) {
      item.addEventListener('click', function () {
        openTxModal(item.getAttribute('data-tx-id'));
      });
      item.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openTxModal(item.getAttribute('data-tx-id'));
        }
      });
    });
  }

  /* ---- Inisialisasi Event ---- */
  function bindEvents() {
    /* Navigasi 5 tab */
    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    /* Topbar tambah manual */
    var topAdd = document.getElementById('btn-top-add');
    if (topAdd) topAdd.addEventListener('click', function () { openTxModal(null); });

    /* Toggle sembunyikan saldo */
    var togBal = document.getElementById('btn-toggle-balance');
    if (togBal) {
      togBal.addEventListener('click', function () {
        var curSet = Storage.getSettings();
        Storage.saveSettings({ hideBalance: !curSet.hideBalance });
        renderBeranda();
      });
    }

    /* Chat input */
    var chatInput = document.getElementById('chat-input');
    if (chatInput) {
      chatInput.addEventListener('input', updateChatPreview);
      chatInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && !ev.shiftKey) {
          ev.preventDefault();
          handleChatSubmit();
        }
      });
    }
    var sendBtn = document.getElementById('btn-chat-send');
    if (sendBtn) sendBtn.addEventListener('click', handleChatSubmit);

    var homeManual = document.getElementById('btn-open-manual');
    if (homeManual) homeManual.addEventListener('click', function () { openTxModal(null); });

    var seeAll = document.getElementById('btn-see-all-history');
    if (seeAll) seeAll.addEventListener('click', function () { switchTab('riwayat'); });

    /* Filter Riwayat */
    var hPrev = document.getElementById('history-month-prev');
    var hNext = document.getElementById('history-month-next');
    if (hPrev) hPrev.addEventListener('click', function () { state.selectedMonth = UI.shiftMonthYM(state.selectedMonth, -1); renderRiwayat(); });
    if (hNext) hNext.addEventListener('click', function () { state.selectedMonth = UI.shiftMonthYM(state.selectedMonth, 1); renderRiwayat(); });

    var fSearch = document.getElementById('filter-search');
    var fType = document.getElementById('filter-type');
    var fCat = document.getElementById('filter-category');
    if (fSearch) fSearch.addEventListener('input', function () { state.filterQuery = fSearch.value; renderRiwayat(); });
    if (fType) fType.addEventListener('change', function () { state.filterType = fType.value; state.filterCategory = 'all'; renderRiwayat(); });
    if (fCat) fCat.addEventListener('change', function () { state.filterCategory = fCat.value; renderRiwayat(); });

    /* Rekap controls */
    var rPrev = document.getElementById('rekap-month-prev');
    var rNext = document.getElementById('rekap-month-next');
    if (rPrev) rPrev.addEventListener('click', function () { state.selectedMonth = UI.shiftMonthYM(state.selectedMonth, -1); state.selectedDonutCatId = null; renderRekap(); });
    if (rNext) rNext.addEventListener('click', function () { state.selectedMonth = UI.shiftMonthYM(state.selectedMonth, 1); state.selectedDonutCatId = null; renderRekap(); });

    document.querySelectorAll('[data-chart-type]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.chartType = btn.getAttribute('data-chart-type');
        state.selectedDonutCatId = null;
        renderRekap();
      });
    });
    document.querySelectorAll('[data-bar-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.barMode = btn.getAttribute('data-bar-mode');
        renderRekap();
      });
    });

    var shareBtn = document.getElementById('btn-share-recap');
    if (shareBtn) shareBtn.addEventListener('click', openRecapModal);

    /* Setelan: toggle preview */
    var prevToggle = document.getElementById('toggle-parser-preview');
    if (prevToggle) {
      prevToggle.addEventListener('change', function () {
        Storage.saveSettings({ showPreview: prevToggle.checked });
        updateChatPreview();
      });
    }

    /* Setelan: tambah kategori kustom */
    var catForm = document.getElementById('form-custom-category');
    if (catForm) {
      catForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = document.getElementById('custom-cat-name').value.trim();
        var type = document.getElementById('custom-cat-type').value;
        var kw = document.getElementById('custom-cat-keywords').value.trim();
        if (!name) {
          UI.showToast('Nama kategori wajib diisi.', true);
          return;
        }
        Storage.addCustomCategory({ name: name, type: type, icon: state.selectedCustomIcon, keywords: kw });
        catForm.reset();
        renderSetelan();
        UI.showToast('Kategori "' + name + '" ditambahkan.');
      });
    }

    /* Backup JSON */
    var btnExpJson = document.getElementById('btn-export-json');
    if (btnExpJson) {
      btnExpJson.addEventListener('click', function () {
        var payload = Storage.buildBackupPayload();
        var filename = 'virlog-backup-' + Storage.getTodayISO() + '.json';
        var ok = Storage.triggerDownload(filename, JSON.stringify(payload, null, 2), 'application/json');
        UI.showToast(ok ? 'Backup JSON diunduh: ' + filename : 'Gagal mengunduh file backup.', !ok);
      });
    }

    /* Restore JSON */
    var btnImpJson = document.getElementById('btn-import-json');
    var inputImpFile = document.getElementById('input-import-file');
    if (btnImpJson && inputImpFile) {
      btnImpJson.addEventListener('click', function () { inputImpFile.click(); });
      inputImpFile.addEventListener('change', function () {
        var file = inputImpFile.files && inputImpFile.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = Storage.parseBackupJSON(String(reader.result || ''));
            state.pendingImportData = parsed;
            var info = document.getElementById('import-modal-info');
            if (info) {
              info.textContent = 'File terbaca: ' + parsed.transactions.length + ' transaksi' +
                (parsed.customCategories.length ? ' & ' + parsed.customCategories.length + ' kategori kustom' : '') +
                (parsed.isLegacy ? ' (format lama array JSON)' : '') +
                '. Pilih cara pemulihan:';
            }
            document.getElementById('modal-import').classList.remove('hidden');
          } catch (err) {
            UI.showToast('File JSON tidak valid: ' + err.message, true);
          }
          inputImpFile.value = '';
        };
        reader.readAsText(file, 'utf-8');
      });
    }

    var impMerge = document.getElementById('btn-import-merge');
    var impReplace = document.getElementById('btn-import-replace');
    var impClose = document.getElementById('btn-import-close');
    if (impMerge) impMerge.addEventListener('click', function () {
      if (!state.pendingImportData) return;
      var res = Storage.applyBackup(state.pendingImportData, 'merge');
      state.pendingImportData = null;
      document.getElementById('modal-import').classList.add('hidden');
      renderCurrentTab();
      UI.showToast('Digabungkan: +' + res.added + ' transaksi baru (total ' + res.total + ').');
    });
    if (impReplace) impReplace.addEventListener('click', function () {
      if (!state.pendingImportData) return;
      var res = Storage.applyBackup(state.pendingImportData, 'replace');
      state.pendingImportData = null;
      document.getElementById('modal-import').classList.add('hidden');
      applyTheme(Storage.getSettings().theme);
      renderCurrentTab();
      UI.showToast('Data dipulihkan penuh (' + res.total + ' transaksi).');
    });
    if (impClose) impClose.addEventListener('click', function () {
      state.pendingImportData = null;
      document.getElementById('modal-import').classList.add('hidden');
    });

    /* Ekspor CSV */
    var btnExpCsv = document.getElementById('btn-export-csv');
    if (btnExpCsv) {
      btnExpCsv.addEventListener('click', function () {
        var csv = Storage.buildCSV();
        var filename = 'virlog-transaksi-' + Storage.getTodayISO() + '.csv';
        var ok = Storage.triggerDownload(filename, csv, 'text/csv;charset=utf-8');
        UI.showToast(ok ? 'CSV diunduh: ' + filename : 'Gagal mengekspor CSV.', !ok);
      });
    }

    /* Muat demo & reset */
    var btnSetDemo = document.getElementById('btn-settings-demo');
    if (btnSetDemo) btnSetDemo.addEventListener('click', loadSampleData);

    var btnReset = document.getElementById('btn-reset-all');
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        if (confirm('Yakin hapus SEMUA transaksi, kategori kustom, profil, dan setelan lokal? Sebaiknya backup JSON dulu.')) {
          Storage.resetAllData();
          applyTheme(Config.DEFAULT_SETTINGS.theme);
          renderCurrentTab();
          UI.showToast('Semua data lokal telah dikosongkan.');
        }
      });
    }

    /* Profil form */
    var profForm = document.getElementById('form-profile');
    if (profForm) {
      profForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = document.getElementById('profile-name-input').value;
        var motto = document.getElementById('profile-motto-input').value;
        var target = parseInt(String(document.getElementById('profile-target-input').value || '').replace(/\D/g, ''), 10) || 0;
        Storage.saveProfile({ name: name, motto: motto, monthlyTarget: target });
        renderProfil();
        UI.showToast('Profil lokal berhasil disimpan.');
      });
    }

    /* Modal transaksi */
    var txForm = document.getElementById('form-tx-modal');
    var txType = document.getElementById('tx-type');
    var txClose = document.getElementById('btn-tx-close');
    var txDel = document.getElementById('btn-tx-delete');
    if (txForm) txForm.addEventListener('submit', saveTxFromModal);
    if (txType) txType.addEventListener('change', function () {
      populateCategorySelect(document.getElementById('tx-category'), false, txType.value);
    });
    if (txClose) txClose.addEventListener('click', closeTxModal);
    if (txDel) txDel.addEventListener('click', function () {
      if (state.editingTxId && confirm('Hapus transaksi ini?')) {
        Storage.deleteTransaction(state.editingTxId);
        closeTxModal();
        renderCurrentTab();
        UI.showToast('Transaksi dihapus.');
      }
    });

    /* Modal rekap */
    var recClose = document.getElementById('btn-recap-close');
    var recCopy = document.getElementById('btn-recap-copy');
    var recShare = document.getElementById('btn-recap-native-share');
    if (recClose) recClose.addEventListener('click', function () { document.getElementById('modal-recap').classList.add('hidden'); });
    if (recCopy) recCopy.addEventListener('click', function () {
      copyTextSafe(document.getElementById('recap-preview-text').textContent || '');
    });
    if (recShare) recShare.addEventListener('click', function () {
      var txt = document.getElementById('recap-preview-text').textContent || '';
      if (navigator.share) {
        navigator.share({ title: 'Rekap VirLog ' + UI.formatMonthIndo(state.selectedMonth), text: txt }).catch(function () {});
      } else {
        copyTextSafe(txt);
      }
    });

    /* Klik backdrop modal untuk tutup */
    document.querySelectorAll('.modal-backdrop').forEach(function (bd) {
      bd.addEventListener('click', function (ev) {
        if (ev.target === bd) {
          bd.classList.add('hidden');
          state.editingTxId = null;
          state.pendingImportData = null;
        }
      });
    });

    /* Escape untuk tutup modal */
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop').forEach(function (bd) { bd.classList.add('hidden'); });
        state.editingTxId = null;
        state.pendingImportData = null;
      }
    });
  }

  function hydrateIcons() {
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      var name = el.getAttribute('data-icon');
      el.innerHTML = UI.svgIcon(name);
    });
  }

  function init() {
    hydrateIcons();
    var settings = Storage.getSettings();
    applyTheme(settings.theme);
    bindEvents();
    renderBeranda();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
