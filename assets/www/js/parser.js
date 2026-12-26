/* =====================================================================
   VirLog v1.4 — Parser Input Cepat Gaya Chat (Berbasis Regex Lokal)
   Mengenali nominal (rb, k, jt, titik/koma), arah (+/-/~), tanggal,
   dan pencocokan otomatis terhadap 37 kategori bawaan + kategori kustom.
   ===================================================================== */
(function (global) {
  'use strict';

  var Storage = global.VirLog.Storage;

  var INCOME_HINTS = [
    'gaji', 'honor', 'uang saku', 'sangu', 'bonus', 'thr', 'komisi',
    'refund', 'cashback', 'reimburse', 'jualan', 'laku', 'omset', 'omzet',
    'dapat', 'dpt', 'terima', 'dikasih', 'kiriman', 'pemasukan', 'masuk',
    'menang', 'beasiswa', 'profit', 'laba', 'freelance', 'proyek', 'project'
  ];

  var NEUTRAL_HINTS = [
    'nabung', 'tabung', 'tabungan', 'celengan', 'sisihkan',
    'tarik tunai', 'tarik atm', 'setor tunai',
    'top up', 'topup', 'isi dana', 'isi gopay', 'isi ovo', 'isi shopeepay',
    'pindah saldo', 'mutasi', 'transfer sendiri',
    'bayar utang', 'bayar hutang', 'cicilan', 'lunas utang',
    'ngutang', 'utang', 'hutang', 'pinjam uang', 'piutang', 'minjemin', 'pinjamin', 'talangin'
  ];

  function toISODate(dateObj) {
    return dateObj.getFullYear() + '-' +
      String(dateObj.getMonth() + 1).padStart(2, '0') + '-' +
      String(dateObj.getDate()).padStart(2, '0');
  }

  function extractDate(text) {
    var lower = text.toLowerCase();
    var cleaned = text;
    var now = new Date();
    var dateStr = toISODate(now);
    var matched = null;

    /* YYYY-MM-DD */
    var mIso = lower.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (mIso) {
      dateStr = mIso[0];
      matched = mIso[0];
      return { date: dateStr, cleaned: cleaned.replace(new RegExp(mIso[0], 'i'), ' ') };
    }

    /* DD/MM/YYYY atau DD-MM-YYYY atau DD/MM */
    var mDmy = lower.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/);
    if (mDmy) {
      var dd = parseInt(mDmy[1], 10);
      var mm = parseInt(mDmy[2], 10);
      var yyyy = mDmy[3] ? parseInt(mDmy[3], 10) : now.getFullYear();
      if (yyyy < 100) yyyy += 2000;
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
        var dt = new Date(yyyy, mm - 1, dd);
        dateStr = toISODate(dt);
        matched = mDmy[0];
        return { date: dateStr, cleaned: cleaned.replace(mDmy[0], ' ') };
      }
    }

    /* N hari lalu */
    var mAgo = lower.match(/\b(\d{1,2})\s*hari\s*(?:yg\s+|yang\s+)?lalu\b/);
    if (mAgo) {
      var n = parseInt(mAgo[1], 10);
      var dAgo = new Date(now);
      dAgo.setDate(dAgo.getDate() - n);
      return { date: toISODate(dAgo), cleaned: cleaned.replace(new RegExp(mAgo[0], 'i'), ' ') };
    }

    if (/\bkemarin\s*lusa\b|\b2\s*hari\s*lalu\b/.test(lower)) {
      var d2 = new Date(now);
      d2.setDate(d2.getDate() - 2);
      return { date: toISODate(d2), cleaned: cleaned.replace(/\bkemarin\s*lusa\b|\b2\s*hari\s*lalu\b/i, ' ') };
    }

    if (/\bkemarin\b|\bkemaren\b/.test(lower)) {
      var d1 = new Date(now);
      d1.setDate(d1.getDate() - 1);
      return { date: toISODate(d1), cleaned: cleaned.replace(/\bkemarin\b|\bkemaren\b/i, ' ') };
    }

    if (/\bhari\s*ini\b|\btadi\b/.test(lower)) {
      return { date: toISODate(now), cleaned: cleaned.replace(/\bhari\s*ini\b|\btadi\b/i, ' ') };
    }

    return { date: dateStr, cleaned: cleaned, matched: matched };
  }

  function parseNumberValue(numStr, unit) {
    var clean = numStr.trim();
    var u = (unit || '').toLowerCase();

    if (u === 'jt' || u === 'juta') {
      /* 1,5jt atau 1.5jt */
      var fJt = parseFloat(clean.replace(/\./g, '.').replace(/,/g, '.'));
      return isNaN(fJt) ? 0 : Math.round(fJt * 1000000);
    }

    if (u === 'k' || u === 'rb' || u === 'ribu') {
      /* 12.5k atau 12,5rb -> 12500 */
      if (/^\d+[.,]\d{1,2}$/.test(clean)) {
        var fK = parseFloat(clean.replace(',', '.'));
        return isNaN(fK) ? 0 : Math.round(fK * 1000);
      }
      var iK = parseInt(clean.replace(/[.,]/g, ''), 10);
      return isNaN(iK) ? 0 : iK * 1000;
    }

    /* Angka ribuan standar Indonesia: 25.000 atau 1.250.000 atau 25,000 */
    if (/^\d{1,3}([.,]\d{3})+$/.test(clean)) {
      var iTh = parseInt(clean.replace(/[.,]/g, ''), 10);
      return isNaN(iTh) ? 0 : iTh;
    }

    var plain = parseInt(clean.replace(/[.,]/g, ''), 10);
    return isNaN(plain) ? 0 : plain;
  }

  function extractAmount(text) {
    /* Prioritas 1: nominal dengan satuan (jt/juta/rb/ribu/k) atau prefix Rp */
    var reUnit = /(?:([+\-~])\s*)?(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(juta|jt|ribu|rb|k)\b/i;
    var m1 = text.match(reUnit);
    if (m1) {
      var val1 = parseNumberValue(m1[2], m1[3]);
      if (val1 > 0) {
        return {
          amount: val1,
          sign: m1[1] || '',
          rawToken: m1[0],
          cleaned: text.replace(m1[0], ' ')
        };
      }
    }

    /* Prioritas 2: nominal dengan prefix Rp */
    var reRp = /(?:([+\-~])\s*)?rp\.?\s*(\d{1,3}(?:[.,]\d{3})+|\d+)\b/i;
    var m2 = text.match(reRp);
    if (m2) {
      var val2 = parseNumberValue(m2[2], '');
      if (val2 > 0) {
        return {
          amount: val2,
          sign: m2[1] || '',
          rawToken: m2[0],
          cleaned: text.replace(m2[0], ' ')
        };
      }
    }

    /* Prioritas 3: angka dengan pemisah ribuan (25.000) atau >= 3 digit */
    var reAll = /(?:([+\-~])\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{3,})\b/g;
    var match;
    var lastValid = null;
    while ((match = reAll.exec(text)) !== null) {
      var val3 = parseNumberValue(match[2], '');
      if (val3 >= 100) {
        lastValid = {
          amount: val3,
          sign: match[1] || '',
          rawToken: match[0],
          index: match.index
        };
      }
    }
    if (lastValid) {
      var before = text.slice(0, lastValid.index);
      var after = text.slice(lastValid.index + lastValid.rawToken.length);
      return {
        amount: lastValid.amount,
        sign: lastValid.sign,
        rawToken: lastValid.rawToken,
        cleaned: before + ' ' + after
      };
    }

    /* Prioritas 4: angka apa pun tersisa (1..99 dianggap nominal langsung) */
    var mAny = text.match(/(?:([+\-~])\s*)?\b(\d+)\b/);
    if (mAny) {
      var val4 = parseInt(mAny[2], 10);
      if (val4 > 0) {
        return {
          amount: val4,
          sign: mAny[1] || '',
          rawToken: mAny[0],
          cleaned: text.replace(mAny[0], ' ')
        };
      }
    }

    return null;
  }

  function scoreCategory(textLower, cat, preferredType) {
    var score = 0;
    var kws = cat.keywords || [];
    for (var i = 0; i < kws.length; i++) {
      var kw = String(kws[i]).toLowerCase().trim();
      if (!kw) continue;
      if (kw.indexOf(' ') !== -1) {
        if (textLower.indexOf(kw) !== -1) score += 10 + kw.length;
      } else {
        var re = new RegExp('(?:^|[^a-z0-9])' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:$|[^a-z0-9])', 'i');
        if (re.test(textLower)) {
          score += 6 + Math.min(kw.length, 6);
        } else if (kw.length >= 4 && textLower.indexOf(kw) !== -1) {
          score += 3;
        }
      }
    }
    if (preferredType && cat.type === preferredType && score > 0) {
      score += 4;
    }
    /* Sedikit bonus untuk kategori kustom buatan pengguna */
    if (!cat.builtin && score > 0) score += 2;
    return score;
  }

  function detectTypeAndCategory(rawLower, noteLower, explicitSign) {
    var preferredType = '';
    if (explicitSign === '+') preferredType = 'income';
    else if (explicitSign === '-') preferredType = 'expense';
    else if (explicitSign === '~') preferredType = 'neutral';

    if (!preferredType) {
      var i;
      for (i = 0; i < NEUTRAL_HINTS.length; i++) {
        if (rawLower.indexOf(NEUTRAL_HINTS[i]) !== -1) {
          preferredType = 'neutral';
          break;
        }
      }
      if (!preferredType) {
        for (i = 0; i < INCOME_HINTS.length; i++) {
          if (rawLower.indexOf(INCOME_HINTS[i]) !== -1) {
            preferredType = 'income';
            break;
          }
        }
      }
    }

    var cats = Storage.getAllCategories();
    var bestCat = null;
    var bestScore = 0;

    for (var c = 0; c < cats.length; c++) {
      var cat = cats[c];
      if (explicitSign && cat.type !== preferredType) continue;
      var sc = scoreCategory(noteLower, cat, preferredType);
      if (sc > bestScore) {
        bestScore = sc;
        bestCat = cat;
      }
    }

    if (bestCat) {
      return {
        type: explicitSign ? preferredType : bestCat.type,
        categoryId: bestCat.id,
        categoryName: bestCat.name,
        confidence: bestScore >= 10 ? 'high' : 'medium'
      };
    }

    var finalType = preferredType || 'expense';
    var fbId = Storage.fallbackCategoryId(finalType);
    var fbCat = Storage.getCategoryById(fbId);
    return {
      type: finalType,
      categoryId: fbId,
      categoryName: fbCat ? fbCat.name : 'Lainnya',
      confidence: 'low'
    };
  }

  function cleanNoteText(text) {
    var s = text
      .replace(/^\s*[+\-~]\s*/, '')
      .replace(/\s+/g, ' ')
      .replace(/^[\s,;:\-–]+|[\s,;:\-–]+$/g, '')
      .trim();
    if (!s) return 'Catatan transaksi';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function parseLine(input) {
    var raw = String(input || '').trim();
    if (!raw) {
      return { ok: false, error: 'Masukkan keterangan dan nominal transaksi.', rawInput: raw };
    }

    /* Cek tanda arah di awal kalimat */
    var leadSign = '';
    var working = raw;
    if (/^[+\-~]/.test(working)) {
      leadSign = working.charAt(0);
      working = working.slice(1).trim();
    }

    /* Ekstrak tanggal dulu agar angka tanggal tidak terbaca sebagai nominal */
    var dateRes = extractDate(working);
    working = dateRes.cleaned;

    /* Ekstrak nominal */
    var amtRes = extractAmount(working);
    if (!amtRes || !amtRes.amount) {
      return { ok: false, error: 'Nominal tidak ditemukan (contoh: "mie ayam 18rb" atau "+gaji 2jt").', rawInput: raw };
    }

    var sign = leadSign || amtRes.sign || '';
    var noteClean = cleanNoteText(amtRes.cleaned);
    var catInfo = detectTypeAndCategory(raw.toLowerCase(), noteClean.toLowerCase(), sign);

    return {
      ok: true,
      type: catInfo.type,
      amount: amtRes.amount,
      categoryId: catInfo.categoryId,
      categoryName: catInfo.categoryName,
      confidence: catInfo.confidence,
      date: dateRes.date,
      note: noteClean,
      rawInput: raw
    };
  }

  function parseMultiLine(text) {
    var lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var results = [];
    for (var i = 0; i < lines.length; i++) {
      results.push(parseLine(lines[i]));
    }
    return results;
  }

  global.VirLog = global.VirLog || {};
  global.VirLog.Parser = {
    parseLine: parseLine,
    parseMultiLine: parseMultiLine
  };
})(window);
