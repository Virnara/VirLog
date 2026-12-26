/* =====================================================================
   VirLog v1.4 — Konfigurasi Inti, 16 Tema, 37 Kategori Bawaan & Ikon SVG
   100% lokal tanpa dependensi eksternal / kompatibel Android WebView
   ===================================================================== */
(function (global) {
  'use strict';

  var APP_VERSION = '1.4.0';

  var STORAGE_KEYS = {
    tx: 'virlog_tx_v2',
    settings: 'virlog_settings_v2',
    profile: 'virlog_profile_v2',
    customCategories: 'virlog_custom_cats_v2'
  };

  /* 16 Tema Estetik (selaras dengan css/theme.css) */
  var THEMES = [
    { id: 'yin',         name: 'Yin',         desc: 'Gelap hijau tenang',     meta: '#0b0f0e', swatches: ['#0b0f0e', '#121816', '#38b585', '#c9a96e'] },
    { id: 'yang',        name: 'Yang',        desc: 'Terang kertas hangat',   meta: '#f4f0e6', swatches: ['#f4f0e6', '#fcfaf4', '#1d7d57', '#9d7530'] },
    { id: 'retro-pixel', name: 'Retro Pixel', desc: '8-bit malam nostalgia',  meta: '#1a1c2c', swatches: ['#1a1c2c', '#24283e', '#ffcd75', '#38b764'] },
    { id: 'xianxia',     name: 'Xianxia',     desc: 'Giok gelap & emas kuno', meta: '#0c1412', swatches: ['#0c1412', '#14221e', '#4ecfa0', '#d4af64'] },
    { id: 'anime',       name: 'Anime',       desc: 'Sakura cerah lembut',    meta: '#fff5f8', swatches: ['#fff5f8', '#ffffff', '#e04f8a', '#3c8ce7'] },
    { id: 'cyberpunk',   name: 'Cyberpunk',   desc: 'Neon biru & magenta',    meta: '#0a0912', swatches: ['#0a0912', '#151226', '#00e5ff', '#ff2e88'] },
    { id: 'matcha',      name: 'Matcha',      desc: 'Teh hijau alami',        meta: '#eff4ea', swatches: ['#eff4ea', '#fbfdf8', '#4c8244', '#a67c3b'] },
    { id: 'wuxia',       name: 'Wuxia',       desc: 'Tinta bambu & merah',    meta: '#efe9dc', swatches: ['#efe9dc', '#f9f5ec', '#a62b2b', '#2c6e53'] },
    { id: 'arcane',      name: 'Arcane',      desc: 'Hextech biru & emas',    meta: '#0c1220', swatches: ['#0c1220', '#162038', '#0ac8b9', '#c89b3c'] },
    { id: 'lofi',        name: 'Lo-Fi',       desc: 'Kafe malam hangat',      meta: '#1e1923', swatches: ['#1e1923', '#2c2534', '#e3a787', '#88c9a1'] },
    { id: 'ocean',       name: 'Ocean',       desc: 'Samudra biru dalam',     meta: '#08151e', swatches: ['#08151e', '#0f2534', '#3db8d9', '#3bd1a7'] },
    { id: 'matrix',      name: 'Matrix',      desc: 'Terminal hijau retro',   meta: '#040a05', swatches: ['#040a05', '#08170b', '#00e65c', '#aaff00'] },
    { id: 'paper',       name: 'Paper',       desc: 'Buku catatan minimalis', meta: '#f6f6f3', swatches: ['#f6f6f3', '#ffffff', '#222220', '#216e4e'] },
    { id: 'synthwave',   name: 'Synthwave',   desc: 'Retrowave 80-an',        meta: '#170c29', swatches: ['#170c29', '#261442', '#ff4fa3', '#36f1cd'] },
    { id: 'brutalist',   name: 'Brutalist',   desc: 'Tegas kontras tinggi',   meta: '#fffdf5', swatches: ['#fffdf5', '#ffffff', '#ffe047', '#111111'] },
    { id: 'nordic',      name: 'Nordic',      desc: 'Minimalis sejuk es',     meta: '#eceff4', swatches: ['#eceff4', '#f8f9fb', '#5e81ac', '#5a9462'] }
  ];

  /* Pustaka Ikon SVG Monokrom (viewBox 0 0 24 24) */
  var ICONS = {
    /* Navigasi & UI */
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    chart: '<path d="M12 3v9h9"/><path d="M20.5 14.5A9 9 0 1 1 9.5 3.5"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14"/><path d="M10 11v6M14 11v6"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    chevronLeft: '<path d="M15 18l-6-6 6-6"/>',
    chevronRight: '<path d="M9 18l6-6-6-6"/>',
    arrowDownLeft: '<path d="M17 7L7 17"/><path d="M17 17H7V7"/>',
    arrowUpRight: '<path d="M7 17L17 7"/><path d="M7 7h10v10"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 1 0 0 20 2 2 0 0 0 2-2c0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.2a2 2 0 0 1 2-2h2.5A4.5 4.5 0 0 0 22 11c0-5-4.5-9-10-9z"/>',
    sparkles: '<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.7L12 3z"/><path d="M5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9L5 17z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2"/><rect x="3" y="8" width="18" height="12" rx="2"/><circle cx="16.5" cy="14" r="1.2"/>',

    /* Ikon Kategori (37 Bawaan + Tambahan untuk Kustom) */
    food: '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M7 20h10"/><path d="M8 7c0-1.5 1-2 1-3M12 7c0-1.5 1-2 1-3M16 7c0-1.5 1-2 1-3"/>',
    coffee: '<path d="M4 8h12v6a6 6 0 0 1-12 0V8z"/><path d="M16 9h2a3 3 0 0 1 0 6h-2"/><path d="M6 20h10"/>',
    basket: '<path d="M5 10h14l-1.5 9a2 2 0 0 1-2 1.7H8.5a2 2 0 0 1-2-1.7L5 10z"/><path d="M8 10l4-6 4 6"/><path d="M10 14v3M14 14v3"/>',
    bus: '<rect x="5" y="4" width="14" height="14" rx="2"/><path d="M5 11h14M8 18v2M16 18v2"/><circle cx="9" cy="14.5" r=".8"/><circle cx="15" cy="14.5" r=".8"/>',
    fuel: '<path d="M4 20V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14"/><path d="M2 20h14M6 8h6M14 10h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
    graduation: '<path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/><path d="M21 10v5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
    printer: '<path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M6 15h12v5H6z"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/>',
    homeAlt: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
    health: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/><path d="M12 9.5v5M9.5 12h5"/>',
    droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11z"/>',
    shirt: '<path d="M8 4l4 2 4-2 4 3-2.5 3.5L16 9.5V20H8V9.5L6.5 10.5 4 7l4-3z"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    gamepad: '<rect x="2" y="7" width="20" height="10" rx="5"/><path d="M8 10v4M6 12h4"/><circle cx="15.5" cy="11" r=".8"/><circle cx="17.5" cy="13" r=".8"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
    heart: '<path d="M12 20.5s-7.5-4.8-7.5-10.2a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.4-7.5 10.2-7.5 10.2z"/>',
    handHeart: '<path d="M12 10.5s-3.5-2.3-3.5-4.6a2 2 0 0 1 3.5-1.3 2 2 0 0 1 3.5 1.3c0 2.3-3.5 4.6-3.5 4.6z"/><path d="M3 14h5l3 2h5a2 2 0 0 1 0 4H9l-6-2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 19c.8-3 3.2-5 6-5s5.2 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c2 .2 4 1.6 4.7 4"/>',
    tag: '<path d="M3 12V4h8l9 9-8 8-9-9z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1 1.2-1.5 2.5-1.5s2.5.6 2.5 1.5-1 1.4-2.5 1.5-2.5.6-2.5 1.5 1.2 1.5 2.5 1.5 2.5-.6 2.5-1.5"/>',
    code: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12h14v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8z"/><path d="M12 8v13"/><path d="M12 8c-2 0-4-.8-4-2.5S9.5 3 12 8zm0 0c2 0 4-.8 4-2.5S14.5 3 12 8z"/>',
    trendingUp: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    store: '<path d="M4 9l1-5h14l1 5"/><path d="M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"/><path d="M5 11v9h14v-9"/><path d="M10 20v-5h4v5"/>',
    ribbon: '<circle cx="12" cy="9" r="5"/><path d="M9.5 13.5L8 21l4-2 4 2-1.5-7.5"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 1 1 0 12h-3"/>',
    piggy: '<path d="M19 11a6 6 0 0 0-6-6H9a5 5 0 0 0-5 5v2a4 4 0 0 0 2 3.5V19h3v-2h5v2h3v-3.2A5.5 5.5 0 0 0 19 13h2v-2h-2z"/><circle cx="8" cy="10" r=".8"/>',
    banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
    smartphone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    arrowSwap: '<path d="M4 8h16l-3.5-3.5"/><path d="M20 16H4l3.5 3.5"/>',
    handshake: '<path d="M3 11l4-4 4 3 4-3 6 4"/><path d="M7 14l4 4a2 2 0 0 0 2.8 0l5.2-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
    hourglass: '<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>',
    music: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    camera: '<path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8z"/><circle cx="12" cy="13.5" r="3.5"/>',
    leaf: '<path d="M20 4C11 4 5 9.5 5 18c8.5 0 14-6 15-14z"/><path d="M5 18l9-9"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2-2 2.6-2.6z"/>',
    cart: '<path d="M3 4h2l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 7H6"/><circle cx="9.5" cy="19.5" r="1.2"/><circle cx="17.5" cy="19.5" r="1.2"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'
  };

  /* Pilihan ikon untuk kategori kustom */
  var CUSTOM_ICON_CHOICES = [
    'tag', 'star', 'food', 'coffee', 'basket', 'cart', 'bus', 'fuel',
    'book', 'graduation', 'wifi', 'bolt', 'health', 'shirt', 'cpu',
    'wrench', 'gamepad', 'music', 'camera', 'heart', 'leaf', 'compass',
    'coin', 'briefcase', 'gift', 'store', 'piggy', 'moon'
  ];

  /* 10 Avatar Lokal (Profil tanpa login cloud) */
  var AVATARS = [
    { id: 'taiji', name: 'Yin-Yang', isEmblem: true },
    { id: 'lotus', name: 'Teratai', svg: '<path d="M12 4c2.5 3.5 2.5 7 0 10-2.5-3-2.5-6.5 0-10z"/><path d="M12 14c-3.5-1-6-3.5-7-7 3.5.5 6 2.5 7 7z"/><path d="M12 14c3.5-1 6-3.5 7-7-3.5.5-6 2.5-7 7z"/><path d="M5 16c2 2 5 3 7 3s5-1 7-3"/>' },
    { id: 'bamboo', name: 'Bambu', svg: '<path d="M12 3v18"/><path d="M9 8h6M9 14h6"/><path d="M12 7c2.5-2 5-2 6-1-1 1.5-3 2.5-6 1z"/><path d="M12 13c-2.5-2-5-2-6-1 1 1.5 3 2.5 6 1z"/>' },
    { id: 'sword', name: 'Pedang Dao', svg: '<path d="M19 4L9 14"/><path d="M19 4l-4 1-7 7 3 3 7-7 1-4z"/><path d="M6.5 11.5l6 6"/><path d="M4 20l4-4"/>' },
    { id: 'crescent', name: 'Bulan Sabit', svg: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z"/><path d="M17 5l.6 1.4L19 7l-1.4.6L17 9l-.6-1.4L15 7l1.4-.6L17 5z"/>' },
    { id: 'compass', name: 'Kompas', svg: ICONS.compass },
    { id: 'cpu', name: 'Sirkuit', svg: ICONS.cpu },
    { id: 'book', name: 'Pustaka', svg: ICONS.book },
    { id: 'coin', name: 'Koin Giok', svg: ICONS.coin },
    { id: 'leaf', name: 'Daun Hijau', svg: ICONS.leaf }
  ];

  /* 37 KATEGORI BAWAAN (21 Pengeluaran + 9 Pemasukan + 7 Netral = 37) */
  var DEFAULT_CATEGORIES = [
    /* --- PENGELUARAN (21) --- */
    { id: 'makan',        name: 'Makan & Minum',       type: 'expense', icon: 'food',       builtin: true, keywords: ['makan', 'nasi', 'mie', 'ayam', 'bakso', 'soto', 'warteg', 'padang', 'bubur', 'roti', 'sarapan', 'siang', 'malam', 'lauk', 'geprek', 'seblak', 'sate', 'gorengan', 'minum', 'aqua', 'galon', 'es teh', 'jus', 'lunch', 'dinner'] },
    { id: 'jajan',        name: 'Jajan & Kopi',        type: 'expense', icon: 'coffee',     builtin: true, keywords: ['jajan', 'kopi', 'coffee', 'matcha', 'coklat', 'chocolate', 'boba', 'teh', 'snack', 'cemilan', 'camilan', 'kue', 'martabak', 'eskrim', 'es krim', 'cafe', 'nongkrong', 'indomaret', 'alfamart'] },
    { id: 'dapur',        name: 'Belanja Dapur',       type: 'expense', icon: 'basket',     builtin: true, keywords: ['dapur', 'sayur', 'telur', 'beras', 'minyak', 'gula', 'bumbu', 'pasar', 'belanja bulanan', 'sembako', 'bahan masakan', 'gas lpg', 'lpg'] },
    { id: 'transport',    name: 'Transportasi',        type: 'expense', icon: 'bus',        builtin: true, keywords: ['angkot', 'ojol', 'gojek', 'grab', 'maxim', 'kereta', 'krl', 'bus', 'transjakarta', 'bis', 'transport', 'ongkos', 'grabcar', 'goride', 'taksi', 'tol'] },
    { id: 'bensin',       name: 'Bensin & Parkir',     type: 'expense', icon: 'fuel',       builtin: true, keywords: ['bensin', 'pertalite', 'pertamax', 'bbm', 'spbu', 'pertamina', 'parkir', 'servis motor', 'oli', 'tambal ban', 'cuci motor'] },
    { id: 'kuliah',       name: 'Kuliah & Kampus',     type: 'expense', icon: 'graduation', builtin: true, keywords: ['kuliah', 'kampus', 'spp', 'ukt', 'sks', 'kas kelas', 'bem', 'organisasi', 'seminar', 'acara kampus', 'event', 'tugas', 'praktikum', 'iuran'] },
    { id: 'buku',         name: 'Buku & Alat Tulis',   type: 'expense', icon: 'book',       builtin: true, keywords: ['buku', 'pulpen', 'pensil', 'note', 'binder', 'kertas', 'spidol', 'alat tulis', 'atk', 'modul', 'jurnal', 'ebook'] },
    { id: 'cetak',        name: 'Fotokopi & Cetak',    type: 'expense', icon: 'printer',    builtin: true, keywords: ['fotokopi', 'fc', 'print', 'cetak', 'jilid', 'scan', 'laminating', 'map', 'amplop', 'stempel'] },
    { id: 'internet',     name: 'Kuota & Internet',    type: 'expense', icon: 'wifi',       builtin: true, keywords: ['kuota', 'paket data', 'pulsa', 'wifi', 'indihome', 'internet', 'telkomsel', 'indosat', 'xl', 'tri', 'axis', 'smartfren', 'data'] },
    { id: 'utilitas',     name: 'Listrik & Air',       type: 'expense', icon: 'bolt',       builtin: true, keywords: ['listrik', 'token', 'pln', 'pdam', 'air', 'lampu', 'utilitas', 'tagihan rumah'] },
    { id: 'kos',          name: 'Sewa & Kos',          type: 'expense', icon: 'homeAlt',    builtin: true, keywords: ['kos', 'kontrakan', 'sewa', 'kamar', 'hunian', 'kost', 'asrama'] },
    { id: 'kesehatan',    name: 'Kesehatan & Obat',    type: 'expense', icon: 'health',     builtin: true, keywords: ['obat', 'apotek', 'dokter', 'klinik', 'puskesmas', 'rs', 'rumah sakit', 'vitamin', 'masker', 'tolak angin', 'paracetamol', 'periksa', 'bpjs'] },
    { id: 'perawatan',    name: 'Perawatan Diri',      type: 'expense', icon: 'droplet',    builtin: true, keywords: ['sabun', 'sampo', 'shampoo', 'pasta gigi', 'odol', 'sikat gigi', 'skincare', 'cukur', 'potong rambut', 'laundry', 'parfum', 'deodoran', 'tisu'] },
    { id: 'pakaian',      name: 'Pakaian & Aksesoris', type: 'expense', icon: 'shirt',      builtin: true, keywords: ['baju', 'kaos', 'kemeja', 'celana', 'jaket', 'sepatu', 'sandal', 'tas', 'topi', 'gelang', 'jam', 'helm', 'pdh', 'outfit', 'pakaian'] },
    { id: 'elektronik',   name: 'Elektronik & DIY',    type: 'expense', icon: 'cpu',        builtin: true, keywords: ['esp32', 'sensor', 'kabel', 'charger', 'mouse', 'keyboard', 'headset', 'tws', 'solder', 'pcb', 'led', 'baterai', 'elektronik', 'komponen', 'laptop', 'hp', 'casing', 'arduino', 'flashdisk', 'ssd', 'ram'] },
    { id: 'hiburan',      name: 'Hiburan & Game',      type: 'expense', icon: 'gamepad',    builtin: true, keywords: ['game', 'topup game', 'diamond', 'mlbb', 'mobile legends', 'pubg', 'valorant', 'steam', 'bioskop', 'cgv', 'nonton', 'tiket', 'wisata', 'jalan jalan', 'hiburan', 'komik', 'novel'] },
    { id: 'langganan',    name: 'Langganan Digital',   type: 'expense', icon: 'layers',     builtin: true, keywords: ['langganan', 'hosting', 'domain', 'vps', 'cloud', 'spotify', 'youtube', 'netflix', 'wibuku', 'canva', 'capcut', 'google one', 'premium', 'subscribe', 'server'] },
    { id: 'sosial',       name: 'Kencan & Sosial',     type: 'expense', icon: 'heart',      builtin: true, keywords: ['pacar', 'date', 'kencan', 'kado', 'ulang tahun', 'ultah', 'anniversary', 'hadiah teman', 'patungan', 'traktir', 'teman', 'nongki'] },
    { id: 'donasi',       name: 'Sedekah & Donasi',    type: 'expense', icon: 'handHeart',  builtin: true, keywords: ['sedekah', 'infaq', 'infak', 'zakat', 'wakaf', 'donasi', 'amal', 'kotak amal', 'masjid', 'santunan', 'baitulmaal'] },
    { id: 'keluarga',     name: 'Keluarga',            type: 'expense', icon: 'users',      builtin: true, keywords: ['ibu', 'ayah', 'bapak', 'mama', 'papa', 'adik', 'kakak', 'orang tua', 'ortu', 'keluarga', 'kiriman rumah', 'oleh oleh'] },
    { id: 'keluar_lain',  name: 'Lainnya (Keluar)',    type: 'expense', icon: 'tag',        builtin: true, keywords: ['lainnya', 'admin', 'biaya admin', 'pajak', 'denda', 'hilang', 'tak terduga', 'lain'] },

    /* --- PEMASUKAN (9) --- */
    { id: 'gaji',         name: 'Gaji & Honor',        type: 'income',  icon: 'briefcase',  builtin: true, keywords: ['gaji', 'honor', 'upah', 'salary', 'bayaran bulanan', 'tunjangan'] },
    { id: 'uang_saku',    name: 'Uang Saku',           type: 'income',  icon: 'coin',       builtin: true, keywords: ['uang saku', 'sangu', 'jajan dari', 'kiriman ortu', 'dikasih ortu', 'dikasih ayah', 'dikasih ibu', 'allowance'] },
    { id: 'proyek',       name: 'Proyek & Freelance',  type: 'income',  icon: 'code',       builtin: true, keywords: ['proyek', 'project', 'freelance', 'joki', 'web', 'coding', 'klien', 'client', 'jasa', 'service', 'dp proyek'] },
    { id: 'bonus',        name: 'Bonus & THR',         type: 'income',  icon: 'gift',       builtin: true, keywords: ['bonus', 'thr', 'insentif', 'reward', 'uang lelah', 'tip', 'lembur'] },
    { id: 'komisi',       name: 'Komisi & Afiliasi',   type: 'income',  icon: 'trendingUp', builtin: true, keywords: ['komisi', 'affiliate', 'afiliasi', 'cashback', 'referral', 'bunga', 'dividen', 'bagi hasil'] },
    { id: 'jualan',       name: 'Hasil Jualan',        type: 'income',  icon: 'store',      builtin: true, keywords: ['jualan', 'laku', 'omset', 'omzet', 'dagang', 'penjualan', 'jual', 'laba', 'profit', 'orderan'] },
    { id: 'hadiah',       name: 'Hadiah & Pemberian',  type: 'income',  icon: 'ribbon',     builtin: true, keywords: ['hadiah', 'angpao', 'dikasih', 'pemberian', 'menang', 'lomba', 'beasiswa', 'rejeki', 'rezeki'] },
    { id: 'refund',       name: 'Pengembalian Dana',   type: 'income',  icon: 'undo',       builtin: true, keywords: ['refund', 'retur', 'kembalian', 'cashback', 'ganti rugi', 'reimburse', 'dana kembali'] },
    { id: 'masuk_lain',   name: 'Lainnya (Masuk)',     type: 'income',  icon: 'sparkles',   builtin: true, keywords: ['pemasukan', 'masuk', 'dapat', 'terima', 'pendapatan'] },

    /* --- NETRAL / MUTASI & UTANG-PIUTANG (7) --- */
    { id: 'tabungan',     name: 'Tabungan',            type: 'neutral', icon: 'piggy',      builtin: true, keywords: ['tabung', 'nabung', 'tabungan', 'celengan', 'sisihkan', 'simpan', 'deposito', 'emas'] },
    { id: 'tarik_tunai',  name: 'Tarik Tunai',         type: 'neutral', icon: 'banknote',   builtin: true, keywords: ['tarik tunai', 'tarik atm', 'atm', 'ambil uang', 'setor tunai', 'cash'] },
    { id: 'topup',        name: 'Top Up E-Wallet',     type: 'neutral', icon: 'smartphone', builtin: true, keywords: ['top up', 'topup', 'isi dana', 'isi gopay', 'isi ovo', 'isi shopeepay', 'isi qris', 'dana', 'gopay', 'ovo', 'shopeepay', 'linkaja', 'flazz', 'emoney', 'e-money'] },
    { id: 'mutasi',       name: 'Pindah Saldo',        type: 'neutral', icon: 'arrowSwap',  builtin: true, keywords: ['transfer', 'pindah saldo', 'mutasi', 'rekening', 'pindah uang', 'geser saldo'] },
    { id: 'utang',        name: 'Pinjam / Utang',      type: 'neutral', icon: 'handshake',  builtin: true, keywords: ['pinjam', 'ngutang', 'utang', 'hutang', 'pinjaman', 'paylater'] },
    { id: 'bayar_utang',  name: 'Bayar Utang',         type: 'neutral', icon: 'checkCircle',builtin: true, keywords: ['bayar utang', 'bayar hutang', 'lunas', 'cicilan', 'balikin uang', 'kembalikan pinjaman'] },
    { id: 'piutang',      name: 'Piutang / Dipinjamkan', type: 'neutral', icon: 'hourglass', builtin: true, keywords: ['piutang', 'dipinjam', 'minjemin', 'pinjamin', 'talangin', 'ditalangin', 'bayarin dulu'] }
  ];

  var DEFAULT_SETTINGS = {
    theme: 'yin',
    currency: 'Rp',
    showPreview: true,
    hideBalance: false,
    demoLoaded: false
  };

  var DEFAULT_PROFILE = {
    name: 'Pengguna VirLog',
    motto: 'Tenang mencatat, seimbang melangkah.',
    avatarId: 'taiji',
    monthlyTarget: 1500000
  };

  var QUICK_EXAMPLES = [
    'mie ayam 18rb',
    'kopi susu 15k kemarin',
    '+uang saku 500rb',
    'bensin 25.000',
    'nabung 100rb',
    '+proyek web 1,2jt'
  ];

  global.VirLog = global.VirLog || {};
  global.VirLog.Config = {
    APP_VERSION: APP_VERSION,
    STORAGE_KEYS: STORAGE_KEYS,
    THEMES: THEMES,
    ICONS: ICONS,
    CUSTOM_ICON_CHOICES: CUSTOM_ICON_CHOICES,
    AVATARS: AVATARS,
    DEFAULT_CATEGORIES: DEFAULT_CATEGORIES,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_PROFILE: DEFAULT_PROFILE,
    QUICK_EXAMPLES: QUICK_EXAMPLES
  };
})(window);
