/* =====================================================================
   VirLog v1.4 — Penyimpanan Lokal (localStorage), Backup/Restore JSON & CSV
   100% offline. Kunci utama transaksi: virlog_tx_v2
   ===================================================================== */
(function (global) {
  'use strict';

  var Config = global.VirLog.Config;
  var KEYS = Config.STORAGE_KEYS;

  function safeGet(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function generateId(prefix) {
    return (prefix || 'tx') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  /* ---- Transaksi ---- */
  function normalizeTx(tx) {
    if (!tx || typeof tx !== 'object') return null;
    var amount = Math.round(Math.abs(Number(tx.amount) || 0));
    if (!amount) return null;
    var type = (tx.type === 'income' || tx.type === 'neutral') ? tx.type : 'expense';
    var dateStr = (typeof tx.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tx.date))
      ? tx.date
      : getTodayISO();
    return {
      id: typeof tx.id === 'string' && tx.id ? tx.id : generateId('tx'),
      type: type,
      amount: amount,
      categoryId: typeof tx.categoryId === 'string' && tx.categoryId ? tx.categoryId : fallbackCategoryId(type),
      note: typeof tx.note === 'string' ? tx.note.trim().slice(0, 140) : '',
      rawInput: typeof tx.rawInput === 'string' ? tx.rawInput.slice(0, 200) : '',
      date: dateStr,
      createdAt: Number(tx.createdAt) || Date.now(),
      updatedAt: Number(tx.updatedAt) || Date.now()
    };
  }

  function getTodayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function fallbackCategoryId(type) {
    if (type === 'income') return 'masuk_lain';
    if (type === 'neutral') return 'mutasi';
    return 'keluar_lain';
  }

  function getTransactions() {
    var data = safeGet(KEYS.tx, []);
    if (!Array.isArray(data)) return [];
    var out = [];
    for (var i = 0; i < data.length; i++) {
      var n = normalizeTx(data[i]);
      if (n) out.push(n);
    }
    return sortTransactions(out);
  }

  function sortTransactions(list) {
    return list.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  function saveTransactions(list) {
    return safeSet(KEYS.tx, sortTransactions(list));
  }

  function addTransaction(payload) {
    var list = getTransactions();
    var tx = normalizeTx(Object.assign({}, payload, {
      id: generateId('tx'),
      createdAt: Date.now(),
      updatedAt: Date.now()
    }));
    if (!tx) return null;
    list.unshift(tx);
    saveTransactions(list);
    return tx;
  }

  function addManyTransactions(payloads) {
    var list = getTransactions();
    var added = [];
    var now = Date.now();
    for (var i = 0; i < payloads.length; i++) {
      var tx = normalizeTx(Object.assign({}, payloads[i], {
        id: generateId('tx') + i,
        createdAt: now + i,
        updatedAt: now + i
      }));
      if (tx) {
        list.unshift(tx);
        added.push(tx);
      }
    }
    if (added.length) saveTransactions(list);
    return added;
  }

  function updateTransaction(id, updates) {
    var list = getTransactions();
    var idx = list.findIndex(function (item) { return item.id === id; });
    if (idx === -1) return null;
    var merged = normalizeTx(Object.assign({}, list[idx], updates, {
      id: list[idx].id,
      createdAt: list[idx].createdAt,
      updatedAt: Date.now()
    }));
    if (!merged) return null;
    list[idx] = merged;
    saveTransactions(list);
    return merged;
  }

  function deleteTransaction(id) {
    var list = getTransactions();
    var next = list.filter(function (item) { return item.id !== id; });
    if (next.length === list.length) return false;
    saveTransactions(next);
    return true;
  }

  function clearTransactions() {
    return saveTransactions([]);
  }

  /* ---- Kategori (37 Bawaan + Kustom) ---- */
  function getCustomCategories() {
    var raw = safeGet(KEYS.customCategories, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (c) {
      return c && typeof c.id === 'string' && typeof c.name === 'string' && c.name.trim();
    }).map(function (c) {
      return {
        id: c.id,
        name: c.name.trim().slice(0, 32),
        type: (c.type === 'income' || c.type === 'neutral') ? c.type : 'expense',
        icon: Config.ICONS[c.icon] ? c.icon : 'tag',
        builtin: false,
        keywords: Array.isArray(c.keywords) && c.keywords.length
          ? c.keywords
          : [c.name.trim().toLowerCase()]
      };
    });
  }

  function saveCustomCategories(cats) {
    return safeSet(KEYS.customCategories, cats);
  }

  function addCustomCategory(data) {
    var name = (data.name || '').trim().slice(0, 32);
    if (!name) return null;
    var type = (data.type === 'income' || data.type === 'neutral') ? data.type : 'expense';
    var icon = Config.ICONS[data.icon] ? data.icon : 'tag';
    var kwRaw = (data.keywords || '').trim();
    var keywords = kwRaw
      ? kwRaw.split(',').map(function (k) { return k.trim().toLowerCase(); }).filter(Boolean)
      : [name.toLowerCase()];
    if (keywords.indexOf(name.toLowerCase()) === -1) keywords.unshift(name.toLowerCase());

    var cats = getCustomCategories();
    var cat = {
      id: generateId('cat'),
      name: name,
      type: type,
      icon: icon,
      builtin: false,
      keywords: keywords
    };
    cats.push(cat);
    saveCustomCategories(cats);
    return cat;
  }

  function deleteCustomCategory(catId) {
    var cats = getCustomCategories();
    var target = cats.find(function (c) { return c.id === catId; });
    if (!target) return false;
    var next = cats.filter(function (c) { return c.id !== catId; });
    saveCustomCategories(next);

    /* Alihkan transaksi lama ke kategori cadangan bertipe sama */
    var fallbackId = fallbackCategoryId(target.type);
    var txs = getTransactions();
    var changed = false;
    for (var i = 0; i < txs.length; i++) {
      if (txs[i].categoryId === catId) {
        txs[i].categoryId = fallbackId;
        txs[i].updatedAt = Date.now();
        changed = true;
      }
    }
    if (changed) saveTransactions(txs);
    return true;
  }

  function getAllCategories() {
    return Config.DEFAULT_CATEGORIES.concat(getCustomCategories());
  }

  function getCategoryById(id) {
    var all = getAllCategories();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    return Config.DEFAULT_CATEGORIES[20]; /* Lainnya (Keluar) */
  }

  /* ---- Setelan ---- */
  function getSettings() {
    var saved = safeGet(KEYS.settings, {});
    return Object.assign({}, Config.DEFAULT_SETTINGS, saved && typeof saved === 'object' ? saved : {});
  }

  function saveSettings(partial) {
    var merged = Object.assign({}, getSettings(), partial || {});
    safeSet(KEYS.settings, merged);
    return merged;
  }

  /* ---- Profil Lokal ---- */
  function getProfile() {
    var saved = safeGet(KEYS.profile, {});
    var merged = Object.assign({}, Config.DEFAULT_PROFILE, saved && typeof saved === 'object' ? saved : {});
    merged.monthlyTarget = Math.max(0, Math.round(Number(merged.monthlyTarget) || 0));
    return merged;
  }

  function saveProfile(partial) {
    var merged = Object.assign({}, getProfile(), partial || {});
    merged.name = (String(merged.name || '').trim() || 'Pengguna VirLog').slice(0, 40);
    merged.motto = String(merged.motto || '').trim().slice(0, 90);
    merged.monthlyTarget = Math.max(0, Math.round(Number(merged.monthlyTarget) || 0));
    safeSet(KEYS.profile, merged);
    return merged;
  }

  /* ---- Backup & Restore JSON ---- */
  function buildBackupPayload() {
    return {
      app: 'VirLog',
      version: Config.APP_VERSION,
      schema: 'virlog_tx_v2',
      exportedAt: new Date().toISOString(),
      transactions: getTransactions(),
      customCategories: getCustomCategories(),
      settings: getSettings(),
      profile: getProfile()
    };
  }

  function parseBackupJSON(rawText) {
    var parsed = JSON.parse(rawText);
    /* Kompatibel mundur: file JSON array transaksi langsung (virlog v1.0–v1.1) */
    if (Array.isArray(parsed)) {
      var legacyTxs = parsed.map(normalizeTx).filter(Boolean);
      return {
        isLegacy: true,
        transactions: legacyTxs,
        customCategories: [],
        settings: null,
        profile: null
      };
    }
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Struktur JSON tidak dikenali.');
    }
    var rawTxs = Array.isArray(parsed.transactions) ? parsed.transactions : [];
    var txs = rawTxs.map(normalizeTx).filter(Boolean);
    var cats = Array.isArray(parsed.customCategories) ? parsed.customCategories : [];
    return {
      isLegacy: false,
      transactions: txs,
      customCategories: cats,
      settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : null,
      profile: parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : null
    };
  }

  function applyBackup(data, mode) {
    var existingTxs = mode === 'merge' ? getTransactions() : [];
    var map = {};
    var i;
    for (i = 0; i < existingTxs.length; i++) map[existingTxs[i].id] = existingTxs[i];
    var addedCount = 0;
    for (i = 0; i < data.transactions.length; i++) {
      var tx = data.transactions[i];
      if (!map[tx.id]) addedCount++;
      map[tx.id] = tx;
    }
    var finalTxs = Object.keys(map).map(function (k) { return map[k]; });
    saveTransactions(finalTxs);

    if (mode === 'replace') {
      saveCustomCategories(data.customCategories || []);
      if (data.settings) saveSettings(data.settings);
      if (data.profile) saveProfile(data.profile);
    } else if (data.customCategories && data.customCategories.length) {
      var curCats = getCustomCategories();
      var catMap = {};
      for (i = 0; i < curCats.length; i++) catMap[curCats[i].id] = curCats[i];
      for (i = 0; i < data.customCategories.length; i++) {
        if (data.customCategories[i] && data.customCategories[i].id) {
          catMap[data.customCategories[i].id] = data.customCategories[i];
        }
      }
      saveCustomCategories(Object.keys(catMap).map(function (k) { return catMap[k]; }));
    }

    return { total: finalTxs.length, added: addedCount };
  }

  /* ---- Ekspor CSV (UTF-8 BOM untuk Excel / Sheets) ---- */
  function csvCell(val) {
    var s = String(val == null ? '' : val);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function buildCSV(transactions) {
    var list = transactions || getTransactions();
    var header = ['ID', 'Tanggal', 'Tipe', 'Kategori', 'Nominal (IDR)', 'Catatan', 'Input Asli'];
    var rows = [header.map(csvCell).join(',')];
    for (var i = 0; i < list.length; i++) {
      var tx = list[i];
      var cat = getCategoryById(tx.categoryId);
      var typeLabel = tx.type === 'income' ? 'Pemasukan' : (tx.type === 'neutral' ? 'Netral' : 'Pengeluaran');
      rows.push([
        tx.id,
        tx.date,
        typeLabel,
        cat ? cat.name : tx.categoryId,
        tx.amount,
        tx.note,
        tx.rawInput
      ].map(csvCell).join(','));
    }
    return '\uFEFF' + rows.join('\r\n');
  }

  function triggerDownload(filename, content, mimeType) {
    try {
      var blob = new Blob([content], { type: mimeType });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      return true;
    } catch (err) {
      return false;
    }
  }

  /* ---- Data Contoh Opsional ---- */
  function getSampleTransactions() {
    function daysAgo(n) {
      var d = new Date();
      d.setDate(d.getDate() - n);
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function prevMonthDay(monthsBack, day) {
      var d = new Date();
      d.setMonth(d.getMonth() - monthsBack);
      d.setDate(Math.min(day, 28));
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    return [
      { type: 'income',  amount: 500000, categoryId: 'uang_saku',  note: 'Uang saku awal minggu',       date: daysAgo(1),  rawInput: '+uang saku 500rb' },
      { type: 'expense', amount: 18000,  categoryId: 'makan',      note: 'Mie ayam bakso pangsit',      date: daysAgo(0),  rawInput: 'mie ayam 18rb' },
      { type: 'expense', amount: 15000,  categoryId: 'jajan',      note: 'Matcha latte dingin',         date: daysAgo(0),  rawInput: 'matcha 15k' },
      { type: 'expense', amount: 25000,  categoryId: 'bensin',     note: 'Isi Pertalite motor',         date: daysAgo(1),  rawInput: 'bensin 25rb' },
      { type: 'expense', amount: 12000,  categoryId: 'cetak',      note: 'Print & jilid makalah',       date: daysAgo(2),  rawInput: 'print makalah 12k' },
      { type: 'expense', amount: 55000,  categoryId: 'internet',   note: 'Paket data bulanan',          date: daysAgo(3),  rawInput: 'kuota 55rb' },
      { type: 'neutral', amount: 100000, categoryId: 'tabungan',   note: 'Sisihkan ke tabungan',        date: daysAgo(3),  rawInput: 'nabung 100rb' },
      { type: 'expense', amount: 42000,  categoryId: 'elektronik', note: 'Sensor DHT22 & kabel jumper', date: daysAgo(5),  rawInput: 'sensor dht22 42rb' },
      { type: 'income',  amount: 350000, categoryId: 'proyek',     note: 'DP jasa landing page',        date: daysAgo(6),  rawInput: '+proyek web 350rb' },
      { type: 'expense', amount: 30000,  categoryId: 'donasi',     note: 'Sedekah Jumat',               date: daysAgo(7),  rawInput: 'sedekah 30k' },
      { type: 'expense', amount: 22000,  categoryId: 'makan',      note: 'Nasi padang lauk rendang',    date: prevMonthDay(1, 14), rawInput: 'nasi padang 22rb' },
      { type: 'income',  amount: 950000, categoryId: 'proyek',     note: 'Pelunasan web portofolio',    date: prevMonthDay(1, 10), rawInput: '+proyek 950rb' },
      { type: 'expense', amount: 140000, categoryId: 'kuliah',     note: 'Kas kelas & buku modul',      date: prevMonthDay(1, 8),  rawInput: 'kuliah 140rb' },
      { type: 'income',  amount: 800000, categoryId: 'uang_saku',  note: 'Uang saku bulanan',           date: prevMonthDay(2, 5),  rawInput: '+uang saku 800rb' },
      { type: 'expense', amount: 265000, categoryId: 'makan',      note: 'Rekap makan minggu pertama',  date: prevMonthDay(2, 12), rawInput: 'makan 265rb' }
    ];
  }

  function resetAllData() {
    Object.keys(KEYS).forEach(function (k) {
      try { global.localStorage.removeItem(KEYS[k]); } catch (e) {}
    });
  }

  global.VirLog = global.VirLog || {};
  global.VirLog.Storage = {
    getTodayISO: getTodayISO,
    getTransactions: getTransactions,
    addTransaction: addTransaction,
    addManyTransactions: addManyTransactions,
    updateTransaction: updateTransaction,
    deleteTransaction: deleteTransaction,
    clearTransactions: clearTransactions,
    getCustomCategories: getCustomCategories,
    addCustomCategory: addCustomCategory,
    deleteCustomCategory: deleteCustomCategory,
    getAllCategories: getAllCategories,
    getCategoryById: getCategoryById,
    getSettings: getSettings,
    saveSettings: saveSettings,
    getProfile: getProfile,
    saveProfile: saveProfile,
    buildBackupPayload: buildBackupPayload,
    parseBackupJSON: parseBackupJSON,
    applyBackup: applyBackup,
    buildCSV: buildCSV,
    triggerDownload: triggerDownload,
    getSampleTransactions: getSampleTransactions,
    resetAllData: resetAllData,
    fallbackCategoryId: fallbackCategoryId
  };
})(window);
