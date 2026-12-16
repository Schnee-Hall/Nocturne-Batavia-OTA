/* Nocturne Batavia — Buku Kartu Tarot Limited (10% Drop Kill, Permanen Selama Belum Dipakai), Tangan Bergantian, Animasi Lempar, & Hologram Perisai */
(() => {
  'use strict';
  if (window.__nbTarotBookLoaded) return;
  window.__nbTarotBookLoaded = true;

  const MAX_SLOTS = 14;
  const DROP_CHANCE = 0.03; // 3% peluang drop saat membunuh musuh/bos
  const VAULT_KEY = 'nb_tarot_vault_v1';
  const VAULT_STACK_KEY = 'nb_tarot_vault_stack_v1';
  const MAX_STACK_PER_CARD = 99;

  const CARD_DEFS = {
    zepharion: {
      id: 'zepharion', arcana: 'I', name: 'Zepharion', short: 'Zepharion',
      color: '#38bdf8', hex: 0x38bdf8, glb: 'models/cards/card_01_Zepharion.glb',
      desc: 'Pusaran topan mendorong & melumpuhkan hantu 4.8 dtk + damage AoE.',
      radius: 7.4, stunType: 'wind', stunDur: 4.8, wDmg: 9, bDmg: 10, dDmg: 3, heal: 0, pull: -0.35, disrupt: 0, coreShape: 'pillar'
    },
    nythera: {
      id: 'nythera', arcana: 'II', name: 'Nythera', short: 'Nythera',
      color: '#a855f7', hex: 0xa855f7, glb: 'models/cards/card_02_Nythera.glb',
      desc: 'Ledakan bayangan malam damage tinggi + kacaukan AI hantu & bos.',
      radius: 6.8, stunType: 'ult', stunDur: 4.2, wDmg: 12, bDmg: 12, dDmg: 4, heal: 0, pull: 0, disrupt: 0.4, coreShape: 'pillar'
    },
    valtor: {
      id: 'valtor', arcana: 'III', name: 'Valtor', short: 'Valtor',
      color: '#f97316', hex: 0xf97316, glb: 'models/cards/card_03_Valtor.glb',
      desc: 'Sambaran petir merah, damage besar ke bos & stun berat 4.5 dtk.',
      radius: 7.0, stunType: 'lightning', stunDur: 4.5, wDmg: 10, bDmg: 13, dDmg: 4, heal: 0, pull: 0, disrupt: 0, coreShape: 'pillar'
    },
    sylvanna: {
      id: 'sylvanna', arcana: 'IV', name: 'Sylvanna', short: 'Sylvanna',
      color: '#4ade80', hex: 0x4ade80, glb: 'models/cards/card_04_Sylvanna.glb',
      desc: 'Akar rimba suci mengikat hantu 5.2 dtk + pulihkan 30 HP pemain.',
      radius: 7.5, stunType: 'holy', stunDur: 5.2, wDmg: 8, bDmg: 9, dDmg: 3, heal: 30, pull: 0, disrupt: 0, coreShape: 'sphere'
    },
    thalassor: {
      id: 'thalassor', arcana: 'V', name: 'Thalassor', short: 'Thalassor',
      color: '#06b6d4', hex: 0x06b6d4, glb: 'models/cards/card_05_Thalassor.glb',
      desc: 'Gelombang abyss radius ekstra luas + bekukan musuh 4.8 dtk.',
      radius: 8.6, stunType: 'wind', stunDur: 4.8, wDmg: 9, bDmg: 10, dDmg: 3, heal: 0, pull: 0.35, disrupt: 0, coreShape: 'sphere'
    },
    umbra: {
      id: 'umbra', arcana: 'VI', name: 'Umbra', short: 'Umbra',
      color: '#818cf8', hex: 0x818cf8, glb: 'models/cards/card_06_Umbra.glb',
      desc: 'Pusaran gerhana menarik semua hantu ke pusat + damage kritikal.',
      radius: 7.6, stunType: 'ult', stunDur: 5.0, wDmg: 12, bDmg: 11, dDmg: 4, heal: 0, pull: 0.65, disrupt: 0.25, coreShape: 'pillar'
    },
    auriel: {
      id: 'auriel', arcana: 'VII', name: 'Auriel', short: 'Auriel',
      color: '#facc15', hex: 0xfacc15, glb: 'models/cards/card_07_Auriel.glb',
      desc: 'Cahaya fajar malaikat radius sangat luas + pulihkan 35 HP pemain.',
      radius: 8.8, stunType: 'holy', stunDur: 4.4, wDmg: 9, bDmg: 10, dDmg: 3, heal: 35, pull: 0, disrupt: 0, coreShape: 'sphere'
    },
    drakthar: {
      id: 'drakthar', arcana: 'VIII', name: 'Drakthar', short: 'Drakthar',
      color: '#ef4444', hex: 0xef4444, glb: 'models/cards/card_08_Drakthar.glb',
      desc: 'Napas api naga dengan damage tertinggi ke bos & hantu di area.',
      radius: 7.4, stunType: 'lightning', stunDur: 4.2, wDmg: 14, bDmg: 15, dDmg: 5, heal: 0, pull: 0, disrupt: 0, coreShape: 'pillar'
    },
    morvaxis: {
      id: 'morvaxis', arcana: 'IX', name: 'Morvaxis', short: 'Morvaxis',
      color: '#c084fc', hex: 0xc084fc, glb: 'models/cards/card_09_Morvaxis.glb',
      desc: 'Kutukan abadi melumpuhkan hantu 5 dtk + kacaukan AI bos.',
      radius: 7.2, stunType: 'ult', stunDur: 5.0, wDmg: 11, bDmg: 12, dDmg: 4, heal: 0, pull: 0, disrupt: 0.45, coreShape: 'pillar'
    },
    xaldris: {
      id: 'xaldris', arcana: 'X', name: 'Xaldris', short: 'Xaldris',
      color: '#2dd4bf', hex: 0x2dd4bf, glb: 'models/cards/card_10_Xaldris.glb',
      desc: 'Ledakan bintang kosmik, damage masif + pulihkan 20 HP & stun 4.5 dtk.',
      radius: 8.0, stunType: 'holy', stunDur: 4.5, wDmg: 12, bDmg: 13, dDmg: 4, heal: 20, pull: 0.3, disrupt: 0.2, coreShape: 'sphere'
    },
    tower: {
      id: 'tower', arcana: 'XVI', name: 'Menara Petir', short: 'Petir',
      color: '#60a5fa', hex: 0x60a5fa,
      desc: 'Ledakan petir AoE, stun berat 4.5 dtk & damage besar.',
      radius: 6.6, stunType: 'lightning', stunDur: 4.5, wDmg: 7, bDmg: 10, dDmg: 3, heal: 0, pull: 0, disrupt: 0, coreShape: 'pillar'
    },
    sun: {
      id: 'sun', arcana: 'XIX', name: 'Matahari Pagi', short: 'Surya',
      color: '#fbbf24', hex: 0xfbbf24,
      desc: 'Ledakan cahaya fajar luas + pulihkan 25 HP pemain.',
      radius: 8.2, stunType: 'holy', stunDur: 3.8, wDmg: 7, bDmg: 8, dDmg: 2, heal: 25, pull: 0, disrupt: 0, coreShape: 'sphere'
    },
    wheel: {
      id: 'wheel', arcana: 'XI', name: 'Roda Takdir', short: 'Takdir',
      color: '#5eead4', hex: 0x5eead4,
      desc: 'Pusaran takdir menarik & membekukan hantu 5 dtk.',
      radius: 7.2, stunType: 'wind', stunDur: 5.0, wDmg: 7, bDmg: 8, dDmg: 2, heal: 0, pull: 0.55, disrupt: 0, coreShape: 'pillar'
    },
    moon: {
      id: 'moon', arcana: 'XIII', name: 'Bulan Gerhana', short: 'Gerhana',
      color: '#c084fc', hex: 0xc084fc,
      desc: 'Damage sangat tinggi ke hantu & bos + kacaukan AI.',
      radius: 6.6, stunType: 'ult', stunDur: 3.8, wDmg: 12, bDmg: 12, dDmg: 4, heal: 0, pull: 0, disrupt: 0.35, coreShape: 'pillar'
    }
  };
  const CARD_KEYS = Object.keys(CARD_DEFS);
  const GLB_CARD_KEYS = CARD_KEYS.filter(k => !!CARD_DEFS[k].glb);

  function getCardThumbUrl(def) {
    if (!def || !def.glb || !window.NBGlbLoader || !window.NBGlbLoader.getImageUrls) return 'tarot-book.png';
    const urls = window.NBGlbLoader.getImageUrls(def.glb);
    return (urls && urls[0]) ? urls[0] : 'tarot-book.png';
  }

  let _cardsPreloaded = false;
  function preloadCardGlbs() {
    if (_cardsPreloaded || !window.NBGlbLoader) return;
    _cardsPreloaded = true;
    GLB_CARD_KEYS.forEach((k, idx) => {
      const def = CARD_DEFS[k];
      setTimeout(() => {
        window.NBGlbLoader.preload(def.glb).then(() => {
          if (tb.open) {
            const g = document.getElementById('tbGuide');
            if (g) g.dataset.ready = '';
            renderBookModal();
          }
        }).catch(() => {});
      }, 400 + idx * 140);
    });
  }

  function toast(msg) {
    if (typeof say === 'function') say(msg);
  }

  // =========================================================================
  // 1. BRANKAS PERMANEN BUKU TAROT (TIDAK HILANG SELAMA BELUM DIPAKAI)
  // =========================================================================
  const tb = {
    open: false,
    selSlot: 0,
    holdMode: 'weapon', // 'weapon' | 'book' (bergantian, tidak pernah tumpang tindih)
    lastMgSel: -1,
    hadBoss: false,
    lastDwSum: -1,
    projectiles: [], // { mesh, key, vx, vz, life }
    fx: [], // { mesh, mat, vx, vy, vz, life, maxLife, grow, ring }
    bookMesh: null,
    fpBook: null,
    bookAura: null,
    coverTex: null,
    audioCtx: null,
    weaponHooked: false,
    throwAnim: null // { key, elapsed, launched, tpCard, fpCard }
  };

  function readVaultBackup() {
    try {
      const raw = localStorage.getItem(VAULT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;
      const out = new Array(MAX_SLOTS).fill(null);
      for (let i = 0; i < MAX_SLOTS; i++) {
        out[i] = (parsed[i] && CARD_DEFS[parsed[i]]) ? parsed[i] : null;
      }
      return out;
    } catch (e) {
      return null;
    }
  }

  function readStackBackup() {
    try {
      const raw = localStorage.getItem(VAULT_STACK_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const out = {};
      Object.keys(parsed).forEach(k => {
        if (!CARD_DEFS[k]) return;
        const n = Math.floor(Number(parsed[k]) || 0);
        if (n > 0) out[k] = Math.min(MAX_STACK_PER_CARD, n);
      });
      return out;
    } catch (e) {
      return {};
    }
  }

  function saveVaultBackup(arr, stacks) {
    try {
      const clean = new Array(MAX_SLOTS).fill(null);
      const cleanStack = {};
      const stObj = stacks || (typeof SV !== 'undefined' && SV && SV.tbStack ? SV.tbStack : {});
      for (let i = 0; i < MAX_SLOTS; i++) {
        const k = (arr && arr[i] && CARD_DEFS[arr[i]]) ? arr[i] : null;
        clean[i] = k;
        if (k) {
          const n = Math.floor(Number(stObj[k]) || 1);
          cleanStack[k] = Math.max(1, Math.min(MAX_STACK_PER_CARD, n));
        }
      }
      try { localStorage.setItem(VAULT_KEY, JSON.stringify(clean)); } catch (e) {}
      try { localStorage.setItem(VAULT_STACK_KEY, JSON.stringify(cleanStack)); } catch (e) {}
    } catch (e) {}
  }

  function compactAndStackBook(arr, stacks) {
    // Gabungkan kartu duplikat dari save lama menjadi 1 slot unik per kartu (anti numpuk!)
    const seen = {};
    const mergedStacks = {};
    let changed = false;

    for (let i = 0; i < arr.length; i++) {
      const k = arr[i];
      if (!k || !CARD_DEFS[k]) {
        if (arr[i] !== null) { arr[i] = null; changed = true; }
        continue;
      }
      if (!seen[k]) {
        seen[k] = true;
        const baseQty = Math.floor(Number(stacks[k]) || 1);
        mergedStacks[k] = Math.max(1, Math.min(MAX_STACK_PER_CARD, baseQty));
      } else {
        // Duplikat di slot lain: gabungkan ke stack kartu yang sudah ada
        mergedStacks[k] = Math.min(MAX_STACK_PER_CARD, (mergedStacks[k] || 1) + 1);
        arr[i] = null;
        changed = true;
      }
    }

    // Pad atau potong agar panjang selalu MAX_SLOTS
    while (arr.length < MAX_SLOTS) { arr.push(null); changed = true; }
    if (arr.length > MAX_SLOTS) { arr.length = MAX_SLOTS; changed = true; }

    // Sinkronkan objek stacks agar hanya menyimpan kartu aktif
    Object.keys(stacks).forEach(k => {
      if (!mergedStacks[k]) { delete stacks[k]; changed = true; }
    });
    Object.keys(mergedStacks).forEach(k => {
      if (stacks[k] !== mergedStacks[k]) { stacks[k] = mergedStacks[k]; changed = true; }
    });
    return changed;
  }

  function ensureBookData() {
    if (typeof SV === 'undefined' || !SV) return null;
    if (!SV.tbStack || typeof SV.tbStack !== 'object' || Array.isArray(SV.tbStack)) {
      SV.tbStack = readStackBackup();
    }
    if (!Array.isArray(SV.tb)) {
      const backup = readVaultBackup();
      SV.tb = backup ? backup.slice() : new Array(MAX_SLOTS).fill(null);
      compactAndStackBook(SV.tb, SV.tbStack);
      saveVaultBackup(SV.tb, SV.tbStack);
      if (typeof window.persist === 'function') window.persist(false);
    } else {
      const hasAnyInSv = SV.tb.some(k => k && CARD_DEFS[k]);
      if (!hasAnyInSv) {
        const backup = readVaultBackup();
        if (backup && backup.some(k => k && CARD_DEFS[k])) {
          for (let i = 0; i < MAX_SLOTS; i++) SV.tb[i] = backup[i];
          const bStack = readStackBackup();
          Object.keys(bStack).forEach(k => { SV.tbStack[k] = bStack[k]; });
          compactAndStackBook(SV.tb, SV.tbStack);
          saveVaultBackup(SV.tb, SV.tbStack);
          if (typeof window.persist === 'function') window.persist(false);
          return SV.tb;
        }
      }
      if (compactAndStackBook(SV.tb, SV.tbStack)) {
        saveVaultBackup(SV.tb, SV.tbStack);
        if (typeof window.persist === 'function') window.persist(false);
      }
    }
    return SV.tb;
  }

  function getCardStack(key) {
    const arr = ensureBookData();
    if (!arr || !key || !CARD_DEFS[key]) return 0;
    if (arr.indexOf(key) === -1) return 0;
    const n = Math.floor(Number(SV.tbStack && SV.tbStack[key]) || 1);
    return Math.max(1, Math.min(MAX_STACK_PER_CARD, n));
  }

  function countBookSlots() {
    const arr = ensureBookData();
    if (!arr) return 0;
    let c = 0;
    for (let i = 0; i < MAX_SLOTS; i++) if (arr[i] && CARD_DEFS[arr[i]]) c++;
    return c;
  }

  function countBookCards() {
    const arr = ensureBookData();
    if (!arr) return 0;
    let total = 0;
    for (let i = 0; i < MAX_SLOTS; i++) {
      if (arr[i] && CARD_DEFS[arr[i]]) total += getCardStack(arr[i]);
    }
    return total;
  }

  function getActiveSlot() {
    const arr = ensureBookData();
    if (!arr) return -1;
    if (tb.selSlot >= 0 && tb.selSlot < MAX_SLOTS && arr[tb.selSlot] && CARD_DEFS[arr[tb.selSlot]]) {
      return tb.selSlot;
    }
    for (let i = 0; i < MAX_SLOTS; i++) {
      if (arr[i] && CARD_DEFS[arr[i]]) {
        tb.selSlot = i;
        return i;
      }
    }
    return -1;
  }

  function storeCardInBook(key, qty) {
    const arr = ensureBookData();
    if (!arr || !CARD_DEFS[key]) return false;
    const addQty = Math.max(1, Math.floor(Number(qty) || 1));
    // Jika kartu jenis ini sudah ada di Buku Tarot, langsung STACK di slot yang sama (tidak bikin slot baru!)
    const existingIdx = arr.indexOf(key);
    if (existingIdx !== -1) {
      const cur = Math.max(1, Math.floor(Number(SV.tbStack[key]) || 1));
      if (cur >= MAX_STACK_PER_CARD) return false;
      SV.tbStack[key] = Math.min(MAX_STACK_PER_CARD, cur + addQty);
      if (getActiveSlot() < 0) tb.selSlot = existingIdx;
      saveVaultBackup(arr, SV.tbStack);
      if (typeof window.persist === 'function') window.persist(false);
      return true;
    }
    // Jika belum punya kartu ini, tempatkan di slot kosong pertama
    for (let i = 0; i < MAX_SLOTS; i++) {
      if (!arr[i]) {
        arr[i] = key;
        SV.tbStack[key] = Math.min(MAX_STACK_PER_CARD, addQty);
        if (getActiveSlot() < 0) tb.selSlot = i;
        saveVaultBackup(arr, SV.tbStack);
        if (typeof window.persist === 'function') window.persist(false);
        return true;
      }
    }
    return false;
  }

  function cycleSelectedCard() {
    if (typeof zPaused !== 'undefined' && zPaused) return;
    const arr = ensureBookData();
    if (!arr) return;
    const filled = [];
    for (let i = 0; i < MAX_SLOTS; i++) {
      if (arr[i] && CARD_DEFS[arr[i]]) filled.push(i);
    }
    if (!filled.length) {
      toast('Buku Tarot kosong! Kalahkan musuh/bos untuk peluang drop 3% Kartu Limited.');
      return;
    }
    const cur = getActiveSlot();
    const pos = filled.indexOf(cur);
    const nextSlot = filled[(pos + 1) % filled.length];
    tb.selSlot = nextSlot;
    setHoldMode('book', false);
    refreshHudButtons();
    if (tb.open) renderBookModal();
    const def = CARD_DEFS[arr[nextSlot]];
    if (def) {
      toast('Kartu dipilih: ' + def.arcana + ' ' + def.name + ' (Limited 1x pakai)');
    }
  }

  // =========================================================================
  // 2. SISTEM DROP ULTRA-LIMITED 0,1% DARI KILL MUSUH / BOS
  // =========================================================================
  function rollRareTarotDrop(sourceLabel) {
    let mult = 1;
    try {
      if (window.NB && window.NB.ota && typeof window.NB.ota.getMultipliers === 'function') {
        mult = Math.max(1, Number(window.NB.ota.getMultipliers().tarotDropMult) || 1);
      }
    } catch (e) {}
    if (Math.random() >= DROP_CHANCE * mult) return;
    const pool = (GLB_CARD_KEYS.length && Math.random() < 0.85) ? GLB_CARD_KEYS : CARD_KEYS;
    const key = pool[Math.floor(Math.random() * pool.length)];
    const def = CARD_DEFS[key];
    if (storeCardInBook(key)) {
      playTarotSfx('drop');
      toast('★ LIMITED DROP dari ' + sourceLabel + '! ' + def.arcana + ' ' + def.name + ' disimpan permanen ke Buku Tarot!');
      refreshHudButtons();
      if (tb.open) renderBookModal();
    } else {
      toast('★ LIMITED DROP muncul tapi Buku Tarot penuh (' + MAX_SLOTS + '/' + MAX_SLOTS + ')! Pakai kartu dulu untuk ruang kosong.');
    }
  }

  function checkKillDrops(st) {
    // 1. Kill hantu (wr): deteksi transisi deadT dari <= 0 menjadi > 0
    if (typeof wr !== 'undefined' && Array.isArray(wr)) {
      for (let i = 0; i < wr.length; i++) {
        const w = wr[i];
        if (!w) continue;
        const isDead = typeof w.deadT === 'number' && w.deadT > 0;
        if (isDead && !w._tbWasDead) {
          w._tbWasDead = true;
          if (typeof window.__nbDailyTrack === 'function') window.__nbDailyTrack('ghost', 1);
          rollRareTarotDrop('Hantu');
        } else if (!isDead && w._tbWasDead) {
          w._tbWasDead = false;
        }
      }
    }

    // 2. Kill bos utama (Batavia / Hutan Pinus)
    const hasLiveBoss = (st === 'play' && typeof boss !== 'undefined' && boss && boss.hp > 0);
    if (hasLiveBoss) {
      tb.hadBoss = true;
    } else if (tb.hadBoss) {
      tb.hadBoss = false;
      // Hanya hitung sebagai kill jika masih di sesi menang/bermain (bukan keluar ke hub/menu)
      if (st === 'play' || st === 'win') {
        if (typeof window.__nbDailyTrack === 'function') window.__nbDailyTrack('boss', 1);
        if (typeof window.__nbDailyTrack === 'function') window.__nbDailyTrack('round', 1);
        rollRareTarotDrop('Bos');
      }
    }

    // 3. Kill bos Domain (terdeteksi dari kenaikan total kemenangan SV.dw)
    if (typeof SV !== 'undefined' && SV && Array.isArray(SV.dw)) {
      let sum = 0;
      for (let i = 0; i < SV.dw.length; i++) sum += (SV.dw[i] || 0);
      if (tb.lastDwSum === -1) {
        tb.lastDwSum = sum;
      } else if (sum > tb.lastDwSum) {
        const diff = sum - tb.lastDwSum;
        tb.lastDwSum = sum;
        for (let k = 0; k < diff; k++) {
          if (typeof window.__nbDailyTrack === 'function') window.__nbDailyTrack('boss', 1);
          if (typeof window.__nbDailyTrack === 'function') window.__nbDailyTrack('round', 1);
          rollRareTarotDrop('Bos Domain');
        }
      }
    }
  }

  // =========================================================================
  // 3. MODEL 3D BUKU KARTU TAROT DI TANGAN KIRI (BERGANTIAN DENGAN SENJATA)
  // =========================================================================
  function syncLeftHandEquipment() {
    const isBook = tb.holdMode === 'book';
    const st = typeof state !== 'undefined' ? state : 'idle';
    const vis = (st === 'hub' || st === 'talk' || st === 'play' || st === 'dom');
    const fp = (typeof zCamMode === 'number' && zCamMode === 0);

    // 3P: Pasang Buku Tarot ke tangan kiri detective.glb (ArmL) agar terlihat saat mode 3P
    if (tb.bookMesh) {
      if (window.__nbDetArmL && tb.bookMesh.parent !== window.__nbDetArmL) {
        window.__nbDetArmL.add(tb.bookMesh);
        tb.bookMesh.position.set(0.03, -0.44, 0.14);
        tb.bookMesh.rotation.set(0.32, 0.25, -0.18);
      }
      tb.bookMesh.visible = isBook && !fp && vis;
    }
    if (typeof mgVisG !== 'undefined' && mgVisG) mgVisG.visible = !isBook;

    // 1P (zAL): Buku Tarot vs Senjata Sihir
    if (tb.fpBook) tb.fpBook.visible = isBook;
    if (typeof mgVisFP !== 'undefined' && mgVisFP) mgVisFP.visible = !isBook;

    if (typeof zAL !== 'undefined' && zAL && fp) {
      // Tampilkan tangan kiri + senjata/buku selalu terlihat saat mode 1P agar senjata 3D jelas tampil!
      zAL.visible = vis;
    }
  }

  function setHoldMode(mode, notify) {
    const next = mode === 'book' ? 'book' : 'weapon';
    const changed = tb.holdMode !== next;
    tb.holdMode = next;
    window.NB = window.NB || { fn: {}, G: {} };
    window.NB.tarotHoldMode = next;
    syncLeftHandEquipment();
    if (changed && notify) {
      if (next === 'book') toast('Tangan kiri: Pegang Buku Kartu Tarot');
      else {
        const wName = (typeof MGW !== 'undefined' && typeof mgSel === 'number' && MGW[mgSel]) ? MGW[mgSel].n : 'Senjata';
        toast('Tangan kiri: Pegang ' + wName);
      }
    }
    if (tb.open) renderBookModal();
  }

  function hookWeaponButtons() {
    if (typeof window.applyCamVis === 'function' && !window.__tbWrappedCamVis) {
      window.__tbWrappedCamVis = true;
      const origApplyCamVis = window.applyCamVis;
      window.applyCamVis = function () {
        origApplyCamVis.apply(this, arguments);
        syncLeftHandEquipment();
      };
    }
    if (tb.weaponHooked) return;
    const bMs = document.getElementById('bMs');
    const bMg = document.getElementById('bMg');
    if (!bMs && !bMg) return;
    tb.weaponHooked = true;
    if (bMs) bMs.addEventListener('pointerdown', () => setHoldMode('weapon', false), true);
    if (bMg) bMg.addEventListener('pointerdown', () => setHoldMode('weapon', false), true);
  }

  function attachBookToLeftHand() {
    if (tb.bookMesh || typeof THREE === 'undefined') return;
    if (typeof elbL === 'undefined' || !elbL) return;

    const tex = new THREE.TextureLoader().load('tarot-book.png');
    tex.encoding = THREE.sRGBEncoding || THREE.LinearEncoding;
    tb.coverTex = tex;

    const grp = new THREE.Group();
    const leather = new THREE.MeshLambertMaterial({ color: 0x5c3618 });
    const pages = new THREE.MeshLambertMaterial({ color: 0xe8d9b5 });
    const cover = new THREE.MeshLambertMaterial({ map: tex });
    const gold = new THREE.MeshBasicMaterial({ color: 0xf0b95a });

    const bookGeo = new THREE.BoxGeometry(0.24, 0.34, 0.065);
    const mats = [pages, leather, pages, pages, cover, leather];
    const book = new THREE.Mesh(bookGeo, mats);
    grp.add(book);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.252, 0.02, 0.072), gold);
    trim.position.y = 0.165;
    grp.add(trim);

    const auraMat = new THREE.MeshBasicMaterial({ color: 0xf0b95a, transparent: true, opacity: 0.22, wireframe: false });
    const aura = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.37, 0.085), auraMat);
    aura.visible = false;
    grp.add(aura);

    grp.position.set(-0.02, -0.36, 0.15);
    grp.rotation.set(0.32, 0.38, -0.18);
    grp.visible = (tb.holdMode === 'book');
    elbL.add(grp);

    if (typeof zAL !== 'undefined' && zAL) {
      const fpBook = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.034), mats);
      fpBook.position.set(-0.075, -0.025, -0.24);
      fpBook.rotation.set(-0.22, 0.45, 0.12);
      fpBook.visible = (tb.holdMode === 'book');
      zAL.add(fpBook);
      tb.fpBook = fpBook;
    }

    tb.bookMesh = grp;
    tb.bookAura = aura;
    syncLeftHandEquipment();
  }

  // =========================================================================
  // 4. LEMPAR KARTU TAROT (ANIMASI AMBIL DARI BUKU -> LEMPAR) & EFEK 3D
  // =========================================================================
  function playTarotSfx(type) {
    if (typeof document !== 'undefined' && document.hidden) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = window.__nbSfxCtx || (window.__nbSfxCtx = new AC());
      tb.audioCtx = ctx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      if (type === 'drop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.1);
        osc.frequency.setValueAtTime(1046, now + 0.2);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      } else if (type === 'draw') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.13);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      } else if (type === 'throw') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.13);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      } else if (type === 'sigil') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
        g.gain.setValueAtTime(0.10, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
        // Harmonik pola sihir mistis (fifth + octave shimmer)
        const osc2 = tb.audioCtx.createOscillator();
        const g2 = tb.audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(659.25, now + 0.03);
        osc2.frequency.exponentialRampToValueAtTime(1318.5, now + 0.26);
        g2.gain.setValueAtTime(0.07, now + 0.03);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc2.connect(g2); g2.connect(tb.audioCtx.destination);
        osc2.start(now + 0.03); osc2.stop(now + 0.34);
      } else if (type === 'launch') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(820, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.18);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      } else {
        osc.type = type === 'tower' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(type === 'sun' ? 520 : 280, now);
        osc.frequency.exponentialRampToValueAtTime(54, now + 0.40);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        // Lapisan kilau sihir Tarot saat meledak
        const osc2 = tb.audioCtx.createOscillator();
        const g2 = tb.audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(987, now);
        osc2.frequency.exponentialRampToValueAtTime(392, now + 0.34);
        g2.gain.setValueAtTime(0.08, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc2.connect(g2); g2.connect(tb.audioCtx.destination);
        osc2.start(now); osc2.stop(now + 0.38);
      }
      osc.connect(g);
      g.connect(tb.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } catch (e) {}
  }

  function spawnTarotExplosion(key, x, y, z) {
    if (typeof THREE === 'undefined' || typeof scene === 'undefined') return;
    const def = CARD_DEFS[key] || CARD_DEFS.tower;
    playTarotSfx(key);

    triggerTarotFlash(def.color || '#f0b95a', 0.44);

    // 1. Segel Mandala Sihir Raksasa di Lantai (bertahan 1.25 detik, berputar megah!)
    const sigilFloor = createMagicSigilMesh(def, 1.95);
    sigilFloor.rotation.x = -Math.PI / 2;
    sigilFloor.position.set(x, y + 0.18, z);
    scene.add(sigilFloor);
    tb.fx.push({
      mesh: sigilFloor, mats: sigilFloor.userData.mats || [],
      vx: 0, vy: 0, vz: 0, life: 1.25, maxLife: 1.25,
      grow: 4.8, ring: true, spinZ: 4.8
    });

    const g = getVfxGeo();

    // 2. Gelombang kejut cincin ganda di lantai (shared geo)
    const rMat = new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(g.expRing, rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.26, z);
    scene.add(ring);
    tb.fx.push({ mesh: ring, mat: rMat, vx: 0, vy: 0, vz: 0, life: 0.78, maxLife: 0.78, grow: 15.0, ring: true });

    // 3. 3 Cincin Sihir 3D Miring (shared geo)
    const haloAngles = [[0.72, 0.2, 0], [-0.72, 0.9, 0.4], [0.2, 1.4, -0.65]];
    for (let h = 0; h < 3; h++) {
      const hMat = new THREE.MeshBasicMaterial({ color: h === 1 ? 0xffffff : (h === 0 ? 0xfef08a : def.hex), transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending });
      const halo = new THREE.Mesh(g.expHalo, hMat);
      halo.scale.setScalar(1 + h * 0.18);
      halo.position.set(x, y + 1.55, z);
      halo.rotation.set(haloAngles[h][0], haloAngles[h][1], haloAngles[h][2]);
      scene.add(halo);
      tb.fx.push({ mesh: halo, mat: hMat, vx: 0, vy: 0, vz: 0, life: 0.74 + h * 0.08, maxLife: 0.74 + h * 0.08, grow: 5.2, ring: true, spinY: (h % 2 === 0 ? 7.5 : -7.5) });
    }

    // 4. Pilar Langit / Kubah Supernova Arcana (shared geo)
    const pMat = new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending });
    const isSphere = def.coreShape === 'sphere';
    const core = new THREE.Mesh(isSphere ? g.expSphere : g.expPillar, pMat);
    core.position.set(x, y + (isSphere ? 1.4 : 6.4), z);
    scene.add(core);
    tb.fx.push({ mesh: core, mat: pMat, vx: 0, vy: 0, vz: 0, life: 0.74, maxLife: 0.74, grow: isSphere ? 6.5 : 3.0, ring: false, spinY: 4.5 });

    const innerBeamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending });
    const innerBeam = new THREE.Mesh(g.expInnerBeam, innerBeamMat);
    innerBeam.position.set(x, y + 6.8, z);
    scene.add(innerBeam);
    tb.fx.push({ mesh: innerBeam, mat: innerBeamMat, vx: 0, vy: 0, vz: 0, life: 0.50, maxLife: 0.50, grow: 1.8, ring: false });

    // 5. Ledakan 16 Kristal Sihir Tarot (shared geo + 2 shared materials -> 60 FPS mulus!)
    const mSpA = new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending });
    const mSpB = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending });
    mSpA.userData = { shared: true };
    mSpB.userData = { shared: true };
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 4.5 + Math.random() * 8.0;
      const mat = i % 2 === 0 ? mSpA : mSpB;
      const sp = new THREE.Mesh(g.sparkOcta, mat);
      sp.scale.setScalar(i % 2 === 0 ? 0.26 : 0.16);
      sp.position.set(x, y + 1.15, z);
      scene.add(sp);
      tb.fx.push({
        mesh: sp, mat: i < 2 ? mat : null,
        disposeMats: i === 0 ? [mSpA, mSpB] : null,
        vx: Math.cos(ang) * spd,
        vy: 3.8 + Math.random() * 6.8,
        vz: Math.sin(ang) * spd,
        life: 0.78, maxLife: 0.78, grow: 0, ring: false
      });
    }

    const tierDmgScale = (typeof window.__nbGetTierProfile === 'function') ? window.__nbGetTierProfile().dmgScale : 1;
    const radius = def.radius || 7.0;
    const stunType = def.stunType || 'ult';
    const stunDur = def.stunDur || 4.2;
    const pullAmt = def.pull || 0;
    const healAmt = def.heal || 0;
    const disruptAmt = def.disrupt || 0;
    let hits = 0;

    if (typeof wr !== 'undefined' && Array.isArray(wr)) {
      for (let i = 0; i < wr.length; i++) {
        const w = wr[i];
        if (!w || !w.m || w.deadT > 0) continue;
        const d = Math.hypot(w.m.position.x - x, w.m.position.z - z);
        if (d <= radius) {
          hits++;
          if (pullAmt !== 0) {
            const pDx = (x - w.m.position.x) * pullAmt;
            const pDz = (z - w.m.position.z) * pullAmt;
            const pSteps = Math.max(1, Math.ceil(Math.hypot(pDx, pDz) / 0.35));
            const chkBlk = (NB_REF && NB_REF.fn && typeof NB_REF.fn.isSkillBlocked === 'function')
              ? NB_REF.fn.isSkillBlocked
              : ((bx, bz) => (typeof mBlk === 'function' ? mBlk(bx, bz) : false));
            for (let ps = 0; ps < pSteps; ps++) {
              const nx = w.m.position.x + pDx / pSteps;
              const nz = w.m.position.z + pDz / pSteps;
              if (chkBlk(nx, nz, 0.58)) break;
              w.m.position.x = nx;
              w.m.position.z = nz;
            }
          }
          if (typeof w.hp === 'number') {
            w.hp = Math.max(0, w.hp - Math.max(1, Math.round((def.wDmg || 8) * tierDmgScale)));
          }
          w._hitCd = 0;
          if (typeof window.setStunFx === 'function') {
            window.setStunFx(w, stunType, stunDur);
          }
        }
      }
    }

    if (typeof state !== 'undefined' && state === 'dom' && typeof dm !== 'undefined' && dm && dm.b && dm.b.m && dm.b.hp > 0) {
      const db = dm.b;
      const dd = Math.hypot(db.m.position.x - x, db.m.position.z - z);
      if (dd <= radius + 3.0 && typeof zBossHit === 'function') {
        hits++;
        zBossHit(def.dDmg || 3, 99);
      }
    } else if (typeof boss !== 'undefined' && boss && boss.m && boss.hp > 0) {
      const bd = Math.hypot(boss.m.position.x - x, boss.m.position.z - z);
      if (bd <= radius + 2.0) {
        hits++;
        boss.hp = Math.max(0, boss.hp - Math.max(1, Math.round((def.bDmg || 10) * tierDmgScale)));
        const bb = document.getElementById('bb');
        if (bb && bb.firstChild && boss.mhp > 0) bb.firstChild.style.width = (boss.hp / boss.mhp * 100) + '%';
        if (boss.hp <= 0 && typeof end === 'function') {
          if (typeof scene !== 'undefined') scene.remove(boss.m);
          disposeMeshSafe(boss.m);
          boss = null;
          if (typeof gain === 'function') gain((typeof MAP !== 'undefined' && MAP) ? 200 : 120, (typeof MAP !== 'undefined' && MAP) ? 1 : 0, (typeof MAP !== 'undefined' && MAP) ? 2 : 1);
          end(true);
        }
      }
    }

    if (disruptAmt > 0 && typeof window.__nbDisruptAi === 'function') {
      window.__nbDisruptAi(disruptAmt);
    }
    if (healAmt > 0 && typeof hp === 'number' && hp > 0 && typeof MH === 'function') {
      hp = Math.min(MH(), hp + healAmt);
      if (typeof hud === 'function') hud();
    }

    toast(def.arcana + ' ' + def.name + ' meledak!' + (hits > 0 ? ' (' + hits + ' musuh terkena)' : '') + (healAmt > 0 ? ' +' + healAmt + ' HP' : ''));
  }

  function disposeMeshSafe(obj) {
    if (!obj) return;
    if (obj.parent) obj.parent.remove(obj);
    if (obj.userData && obj.userData.isGlbCard) return;
    if (typeof obj.traverse === 'function') {
      obj.traverse(ch => {
        if (!ch || (ch.userData && ch.userData.isGlbCard)) return;
        if (ch.geometry && !(ch.geometry.userData && ch.geometry.userData.shared)) {
          try { ch.geometry.dispose(); } catch (e) {}
        }
        if (ch.material) {
          if (Array.isArray(ch.material)) {
            ch.material.forEach(m => { if (m && !(m.userData && m.userData.shared)) try { m.dispose(); } catch (e) {} });
          } else if (!(ch.material.userData && ch.material.userData.shared)) {
            try { ch.material.dispose(); } catch (e) {}
          }
        }
      });
      return;
    }
    if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.shared)) {
      try { obj.geometry.dispose(); } catch (e) {}
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach(m => { if (m && !(m.userData && m.userData.shared)) try { m.dispose(); } catch (e) {} });
      } else if (!(obj.material.userData && obj.material.userData.shared)) {
        try { obj.material.dispose(); } catch (e) {}
      }
    }
  }

  function resetBookPose() {
    if (tb.bookMesh) {
      tb.bookMesh.position.set(-0.02, -0.36, 0.15);
      tb.bookMesh.rotation.set(0.32, 0.38, -0.18);
    }
    if (tb.fpBook) {
      tb.fpBook.position.set(-0.075, -0.025, -0.24);
      tb.fpBook.rotation.set(-0.22, 0.45, 0.12);
    }
  }

  function makeGlbCardInstance(def, scale, upright) {
    if (!def || !def.glb || !window.NBGlbLoader) return null;
    const cloned = window.NBGlbLoader.cloneSync(def.glb);
    if (!cloned || !cloned.scene) {
      window.NBGlbLoader.preload(def.glb).catch(() => {});
      return null;
    }
    const wrap = new THREE.Group();
    wrap.userData = { isGlbCard: true };
    cloned.scene.scale.setScalar(scale);
    if (upright) cloned.scene.rotation.x = -Math.PI / 2;
    wrap.add(cloned.scene);
    return wrap;
  }

  function makeDrawCardMesh(def, w, h, d) {
    const glbCard = makeGlbCardInstance(def, h / 0.14, true);
    if (glbCard) return glbCard;
    return new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ map: tb.coverTex }),
        new THREE.MeshBasicMaterial({ color: def.hex })
      ]
    );
  }

  // Flash kilatan sihir tipis di pinggir layar saat transformasi & ledakan Tarot
  let flashEl = document.getElementById('nbTarotFlash');
  if (!flashEl && typeof document !== 'undefined' && document.body) {
    flashEl = document.createElement('div');
    flashEl.id = 'nbTarotFlash';
    flashEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:12;opacity:0;transition:opacity 0.22s ease-out';
    document.body.appendChild(flashEl);
  }
  function triggerTarotFlash(colorCss, peakOp) {
    if (!flashEl) return;
    flashEl.style.background = 'radial-gradient(circle at center, transparent 36%, ' + (colorCss || '#f0b95a') + ' 100%)';
    flashEl.style.transition = 'none';
    flashEl.style.opacity = String(peakOp || 0.42);
    requestAnimationFrame(() => {
      if (!flashEl) return;
      flashEl.style.transition = 'opacity 0.34s ease-out';
      flashEl.style.opacity = '0';
    });
  }

  // === Cache Geometri Bersama (0 alokasi VBO baru saat pakai skill -> anti patah-patah di HP!) ===
  let _vfxGeo = null;
  function getVfxGeo() {
    if (_vfxGeo || typeof THREE === 'undefined') return _vfxGeo;
    const mk = g => { g.userData = g.userData || {}; g.userData.shared = true; return g; };
    _vfxGeo = {
      sparkOcta: mk(new THREE.OctahedronGeometry(1, 0)),
      sigilOuterRing: mk(new THREE.RingGeometry(0.76, 0.92, 24)),
      sigilOuterHalo: mk(new THREE.TorusGeometry(0.95, 0.038, 5, 24)),
      sigilSoftAura: mk(new THREE.CircleGeometry(0.92, 20)),
      sigilMidRing: mk(new THREE.RingGeometry(0.46, 0.56, 20)),
      sigilSq: mk(new THREE.RingGeometry(0.56, 0.74, 4)),
      sigilTri: mk(new THREE.RingGeometry(0.28, 0.44, 3)),
      sigilCoreRing: mk(new THREE.TorusGeometry(0.34, 0.028, 5, 16)),
      expRing: mk(new THREE.RingGeometry(0.55, 1.25, 24)),
      expHalo: mk(new THREE.TorusGeometry(1.35, 0.065, 5, 24)),
      expSphere: mk(new THREE.SphereGeometry(1.35, 12, 10)),
      expPillar: mk(new THREE.CylinderGeometry(0.45, 1.45, 13.0, 12)),
      expInnerBeam: mk(new THREE.CylinderGeometry(0.18, 0.55, 14.0, 10)),
      linkBeam: mk(new THREE.CylinderGeometry(0.035, 0.085, 1.35, 8)),
      trailRing: mk(new THREE.RingGeometry(0.32, 0.44, 16))
    };
    return _vfxGeo;
  }

  function createMagicSigilMesh(def, radiusScale) {
    const grp = new THREE.Group();
    const g = getVfxGeo();
    const s = radiusScale || 1.0;
    const mkMat = (hex, op) => new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: op,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const cMain = def ? def.hex : 0xf0b95a;
    const mMain = mkMat(cMain, 0.92);
    const mGold = mkMat(0xfef08a, 0.88);
    const mCore = mkMat(0xffffff, 0.96);
    const mAura = mkMat(cMain, 0.16);
    const mats = [mMain, mGold, mCore, mAura];

    const root = new THREE.Group();
    root.scale.setScalar(s);

    // 1. Lingkaran Rune Luar Ganda
    root.add(new THREE.Mesh(g.sigilOuterRing, mMain));
    root.add(new THREE.Mesh(g.sigilOuterHalo, mGold));
    root.add(new THREE.Mesh(g.sigilSoftAura, mAura));

    // 2. Bintang 8-Sudut (Octagram) + Hexagram Berputar Berlawanan
    const innerGrp = new THREE.Group();
    innerGrp.add(new THREE.Mesh(g.sigilMidRing, mGold));
    innerGrp.add(new THREE.Mesh(g.sigilSq, mMain));
    const sq2 = new THREE.Mesh(g.sigilSq, mGold);
    sq2.rotation.z = Math.PI / 4;
    innerGrp.add(sq2);
    innerGrp.add(new THREE.Mesh(g.sigilTri, mCore));
    const tri2 = new THREE.Mesh(g.sigilTri, mMain);
    tri2.rotation.z = Math.PI;
    innerGrp.add(tri2);
    root.add(innerGrp);

    // 3. 8 Kristal Rune Mengorbit (memakai 1 geometri bersama!)
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const node = new THREE.Mesh(g.sparkOcta, i % 2 === 0 ? mCore : mGold);
      node.scale.setScalar(0.08);
      node.position.set(Math.cos(ang) * 0.86, Math.sin(ang) * 0.86, 0);
      root.add(node);
    }

    // 4. Inti Kristal Arcana + Halo Miring 3D
    const core = new THREE.Mesh(g.sparkOcta, mCore);
    core.scale.setScalar(0.24);
    root.add(core);
    const coreRing = new THREE.Mesh(g.sigilCoreRing, mMain);
    coreRing.rotation.x = Math.PI / 3;
    root.add(coreRing);

    grp.add(root);
    grp.userData = { innerGrp, core, coreRing, mats, isSigil: true };
    return grp;
  }

  function spawnMagicSpark(x, y, z, hex, speed, size, life) {
    if (typeof THREE === 'undefined' || typeof scene === 'undefined') return;
    if (tb.fx.length >= 42) return;
    const g = getVfxGeo();
    const m = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sp = new THREE.Mesh(g.sparkOcta, m);
    sp.scale.setScalar(size || 0.08);
    sp.position.set(x, y, z);
    scene.add(sp);
    const a = Math.random() * Math.PI * 2;
    const spd = speed || 1.6;
    tb.fx.push({
      mesh: sp, mat: m,
      vx: Math.cos(a) * spd,
      vy: 0.5 + Math.random() * 1.4,
      vz: Math.sin(a) * spd,
      life: life || 0.26, maxLife: life || 0.26,
      grow: 0, ring: false, noGravity: true
    });
  }

  function launchTarotProjectile(key, existingSigil, startPos, aimYaw) {
    if (typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof P === 'undefined' || !P) return;
    const def = CARD_DEFS[key] || CARD_DEFS.tower;

    const yAng = (typeof aimYaw === 'number') ? aimYaw : (typeof yaw !== 'undefined' ? yaw : P.rotation.y);
    let dx = -Math.sin(yAng);
    let dz = -Math.cos(yAng);
    const safeD = (NB_REF && NB_REF.fn && typeof NB_REF.fn.safeForwardDist === 'function')
      ? NB_REF.fn.safeForwardDist(P.position.x, P.position.z, dx, dz, 1.55, 0.28)
      : 1.55;
    const chkStartBlk = (NB_REF && NB_REF.fn && typeof NB_REF.fn.isSkillBlocked === 'function')
      ? NB_REF.fn.isSkillBlocked
      : ((bx, bz) => (typeof mBlk === 'function' ? mBlk(bx, bz) : false));
    const useStart = startPos && !chkStartBlk(startPos.x, startPos.z, 0.25);
    const sx = useStart ? startPos.x : (P.position.x + dx * safeD);
    const sy = useStart ? startPos.y : (P.position.y + 1.44);
    const sz = useStart ? startPos.z : (P.position.z + dz * safeD);

    // Bantu bidik lembut (aim-assist ringan 18°) ke musuh di depan agar pola sihir tepat sasaran!
    let bestDot = 0.94, bestDirX = dx, bestDirZ = dz;
    const checkTarget = (tx, tz) => {
      const vx = tx - sx, vz = tz - sz;
      const dist = Math.hypot(vx, vz);
      if (dist < 1.2 || dist > 26) return;
      const nx = vx / dist, nz = vz / dist;
      const dot = nx * dx + nz * dz;
      if (dot > bestDot) { bestDot = dot; bestDirX = nx; bestDirZ = nz; }
    };
    if (typeof wr !== 'undefined' && Array.isArray(wr)) {
      for (let i = 0; i < wr.length; i++) {
        if (wr[i] && wr[i].m && !(wr[i].deadT > 0)) checkTarget(wr[i].m.position.x, wr[i].m.position.z);
      }
    }
    if (typeof boss !== 'undefined' && boss && boss.m && boss.hp > 0) checkTarget(boss.m.position.x, boss.m.position.z);
    if (typeof dm !== 'undefined' && dm && dm.b && dm.b.m && dm.b.hp > 0) checkTarget(dm.b.m.position.x, dm.b.m.position.z);
    dx = bestDirX;
    dz = bestDirZ;

    const sigil = existingSigil || createMagicSigilMesh(def, 0.95);
    sigil.position.set(sx, sy, sz);
    sigil.rotation.set(0, Math.atan2(dx, dz), 0);
    if (!sigil.parent) scene.add(sigil);

    playTarotSfx('launch');
    // Kilatan energi saat Pola Sihir meluncur!
    for (let i = 0; i < 6; i++) {
      spawnMagicSpark(sx, sy, sz, i % 2 === 0 ? def.hex : 0xfef08a, 3.4, 0.11, 0.30);
    }

    tb.projectiles.push({
      mesh: sigil,
      key,
      hex: def.hex,
      vx: dx * 29,
      vz: dz * 29,
      life: 1.05,
      trailT: 0
    });
  }

  function cleanupThrowAnim(a) {
    if (!a) return;
    disposeMeshSafe(a.tpCard);
    disposeMeshSafe(a.fpCard);
    disposeMeshSafe(a.worldCard);
    disposeMeshSafe(a.handSigil);
    disposeMeshSafe(a.linkBeam);
    if (!a.launched && a.worldSigil) disposeMeshSafe(a.worldSigil);
    resetBookPose();
  }

  function tickThrowAnim(dt) {
    const a = tb.throwAnim;
    if (!a) return;
    // 4 Fase Sinematik:
    // 1) 0.00 - 0.18s : Ambil kartu dari Buku Tarot
    // 2) 0.18 - 0.34s : Lempar kartu melayang ke depan, tangan satunya mulai membentuk pola sihir
    // 3) 0.34 - 0.66s : Tangan satunya menggambar pola sihir -> Kartu berubah menjadi Pola Sihir 3D
    // 4) 0.66s        : Pola Sihir meluncur cepat ke arah musuh!
    const DRAW_END = 0.06;
    const TOSS_END = 0.13;
    const MORPH_END = 0.22;
    const RECOVER_END = 0.30;
    a.elapsed += dt;

    const def = CARD_DEFS[a.key] || CARD_DEFS.tower;
    const yAng = (typeof yaw !== 'undefined') ? yaw : (P ? P.rotation.y : 0);
    const fx = -Math.sin(yAng);
    const fz = -Math.cos(yAng);
    const px = P ? P.position.x : 0;
    const py = P ? P.position.y : 0;
    const pz = P ? P.position.z : 0;

    const curStThrow = typeof state !== 'undefined' ? state : 'idle';
    if (tb.holdMode !== 'book' || (curStThrow !== 'play' && curStThrow !== 'dom')) {
      if (!a.launched) {
        a.launched = true;
        launchTarotProjectile(a.key, a.worldSigil, a.worldSigil ? a.worldSigil.position : null, yAng);
        a.worldSigil = null;
      }
      cleanupThrowAnim(a);
      tb.throwAnim = null;
      return;
    }

    // FASE 1: Ambil kartu dari buku
    if (a.elapsed < DRAW_END) {
      const u = a.elapsed / DRAW_END;
      const p = 1 - Math.pow(1 - u, 3);
      if (tb.bookMesh) {
        tb.bookMesh.position.set(-0.02, -0.36 + 0.13 * p, 0.15 + 0.14 * p);
        tb.bookMesh.rotation.set(0.32 - 0.44 * p, 0.38 - 0.22 * p, -0.18 + 0.12 * p);
      }
      if (tb.fpBook) {
        tb.fpBook.position.set(-0.075 + 0.05 * p, -0.025 + 0.045 * p, -0.24 + 0.03 * p);
        tb.fpBook.rotation.set(-0.22 - 0.36 * p, 0.45 - 0.26 * p, 0.12 - 0.16 * p);
      }
      if (a.tpCard) {
        a.tpCard.position.set(0.05 * p, 0.04 + 0.40 * p, 0.045 + 0.09 * p);
        a.tpCard.rotation.set(0.32 * p, 0.72 * p, -0.24 * p);
      }
      if (a.fpCard) {
        a.fpCard.position.set(0.03 * p, 0.02 + 0.20 * p, 0.025 + 0.04 * p);
        a.fpCard.rotation.set(0.35 * p, 0.62 * p, -0.22 * p);
      }
      return;
    }

    // Transisi Fase 1 -> Fase 2: Lepas kartu dari buku ke udara di depan pemain!
    if (!a.tossed) {
      a.tossed = true;
      disposeMeshSafe(a.tpCard);
      disposeMeshSafe(a.fpCard);
      a.tpCard = null;
      a.fpCard = null;
      playTarotSfx('throw');

      const wCard = makeGlbCardInstance(def, 4.2, true) || makeDrawCardMesh(def, 0.26, 0.40, 0.02);
      wCard.position.set(px + fx * 0.65, py + 1.32, pz + fz * 0.65);
      scene.add(wCard);
      a.worldCard = wCard;

      // Pola sihir mini di tangan satunya saat menggambar mantra
      const hSigil = createMagicSigilMesh(def, 0.34);
      hSigil.position.set(px + fx * 0.65, py + 1.48, pz + fz * 0.65);
      scene.add(hSigil);
      a.handSigil = hSigil;
    }

    // FASE 2: Lempar kartu melayang ke titik depan (~1.65m) sambil tangan satunya terangkat
    if (a.elapsed < TOSS_END) {
      const u = (a.elapsed - DRAW_END) / (TOSS_END - DRAW_END);
      const ease = 1 - Math.pow(1 - u, 3);
      const dist = 0.65 + 1.05 * ease;
      if (a.worldCard) {
        a.worldCard.position.set(px + fx * dist, py + 1.32 + Math.sin(u * Math.PI) * 0.24 + 0.14 * ease, pz + fz * dist);
        a.worldCard.rotation.set(0, yAng + u * Math.PI * 3.0, Math.sin(u * Math.PI) * 0.35);
      }
      if (a.handSigil) {
        const rx = Math.cos(yAng), rz = -Math.sin(yAng);
        a.handSigil.position.set(px + fx * 0.72 - rx * 0.28, py + 1.42 + 0.10 * ease, pz + fz * 0.72 - rz * 0.28);
        a.handSigil.rotation.set(0, yAng, u * 5.0);
        a.handSigil.scale.setScalar(0.25 + 0.75 * ease);
      }
      return;
    }

    // Transisi Fase 2 -> Fase 3: Munculkan Mandala Pola Sihir 3D + Sinar Energi dari Tangan ke Kartu!
    if (!a.sigilSpawned) {
      a.sigilSpawned = true;
      playTarotSfx('sigil');
      triggerTarotFlash(def.color || '#f0b95a', 0.24);
      const wSigil = createMagicSigilMesh(def, 1.22);
      wSigil.position.set(px + fx * 2.05, py + 1.52, pz + fz * 2.05);
      wSigil.scale.setScalar(0.18);
      scene.add(wSigil);
      a.worldSigil = wSigil;

      // Sinar energi penghubung dari pola tangan kiri ke kartu yang berubah jadi Mandala!
      const beamMat = new THREE.MeshBasicMaterial({
        color: def.hex, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending
      });
      const beam = new THREE.Mesh(getVfxGeo().linkBeam, beamMat);
      beam.rotation.x = Math.PI / 2;
      scene.add(beam);
      a.linkBeam = beam;

      for (let i = 0; i < 12; i++) {
        spawnMagicSpark(px + fx * 2.05, py + 1.52, pz + fz * 2.05, i % 2 === 0 ? def.hex : 0xffffff, 3.2, 0.11, 0.36);
      }
    }

    // FASE 3: Tangan satunya membuat pola sihir -> Sinar energi menyalur -> Kartu berubah jadi Mandala Sihir 3D!
    if (a.elapsed < MORPH_END) {
      const u = (a.elapsed - TOSS_END) / (MORPH_END - TOSS_END);
      const ease = 1 - Math.pow(1 - u, 2);
      const tx = px + fx * 2.05;
      const ty = py + 1.52 + Math.sin(u * Math.PI) * 0.12;
      const tz = pz + fz * 2.05;
      const rx = Math.cos(yAng), rz = -Math.sin(yAng);

      // Tangan satunya menggambar pola melingkar bercahaya di depan tubuh
      const traceAng = u * Math.PI * 2.5;
      const hx = px + fx * 0.88 + rx * (-0.24 + Math.cos(traceAng) * 0.22);
      const hy = py + 1.50 + Math.sin(traceAng) * 0.22;
      const hz = pz + fz * 0.88 + rz * (-0.24 + Math.cos(traceAng) * 0.22);
      if (a.handSigil) {
        a.handSigil.position.set(hx, hy, hz);
        a.handSigil.rotation.set(0, yAng, u * 12.0);
        a.handSigil.scale.setScalar(0.55 + Math.sin(u * Math.PI) * 0.35);
        if (a.handSigil.userData && a.handSigil.userData.innerGrp) {
          a.handSigil.userData.innerGrp.rotation.z = -u * 18.0;
        }
      }

      // Sinar energi menyambung dari pola tangan ke Mandala kartu!
      if (a.linkBeam) {
        a.linkBeam.position.set((hx + tx) * 0.5, (hy + ty) * 0.5, (hz + tz) * 0.5);
        a.linkBeam.rotation.set(Math.PI / 2, yAng, 0);
        const pulse = 0.75 + Math.sin(u * Math.PI * 6) * 0.35;
        a.linkBeam.scale.set(pulse, 1.0, pulse);
      }

      // Kartu berputar hiper-cepat lalu terserap ke inti Mandala!
      if (a.worldCard) {
        a.worldCard.position.set(tx, ty, tz);
        a.worldCard.rotation.y += dt * (20 + u * 34);
        const cardScale = Math.max(0.01, 1.25 - ease * 1.24);
        a.worldCard.scale.setScalar(cardScale);
        if (u > 0.82) a.worldCard.visible = false;
      }

      // Mandala Sihir 3D membesar megah menggantikan kartu!
      if (a.worldSigil) {
        a.worldSigil.position.set(tx, ty, tz);
        a.worldSigil.rotation.set(0, yAng, u * 8.5);
        const sPop = 0.20 + ease * 1.15 + Math.sin(u * Math.PI) * 0.18;
        a.worldSigil.scale.setScalar(sPop);
        if (a.worldSigil.userData && a.worldSigil.userData.innerGrp) {
          a.worldSigil.userData.innerGrp.rotation.z = -u * 15.0;
        }
        if (a.worldSigil.userData && a.worldSigil.userData.core) {
          a.worldSigil.userData.core.rotation.x += dt * 12;
          a.worldSigil.userData.core.rotation.y += dt * 15;
        }
        if (a.worldSigil.userData && a.worldSigil.userData.coreRing) {
          a.worldSigil.userData.coreRing.rotation.y += dt * 14;
        }
      }

      // Pusaran partikel berkilau deras saat transformasi
      if (Math.random() < 0.85) {
        spawnMagicSpark(tx + (Math.random() - 0.5) * 0.9, ty + (Math.random() - 0.5) * 0.9, tz + (Math.random() - 0.5) * 0.9, Math.random() < 0.45 ? def.hex : (Math.random() < 0.5 ? 0xfef08a : 0xffffff), 2.4, 0.095, 0.32);
      }
      return;
    }

    // FASE 4: Luncurkan Mandala Sihir 3D raksasa ke musuh!
    if (!a.launched) {
      a.launched = true;
      disposeMeshSafe(a.worldCard);
      disposeMeshSafe(a.handSigil);
      disposeMeshSafe(a.linkBeam);
      a.worldCard = null;
      a.handSigil = null;
      a.linkBeam = null;
      triggerTarotFlash(def.color || '#f0b95a', 0.30);
      const launchPos = a.worldSigil ? a.worldSigil.position.clone() : new THREE.Vector3(px + fx * 2.05, py + 1.52, pz + fz * 2.05);
      if (a.worldSigil) a.worldSigil.scale.setScalar(1.18);
      launchTarotProjectile(a.key, a.worldSigil, launchPos, yAng);
      a.worldSigil = null;
    }

    const tRec = (a.elapsed - MORPH_END) / (RECOVER_END - MORPH_END);
    if (tRec < 1) {
      const back = 1 - tRec;
      if (tb.bookMesh) {
        tb.bookMesh.position.set(-0.02, -0.36 + 0.10 * back, 0.15 + 0.12 * back);
        tb.bookMesh.rotation.set(0.32 - 0.32 * back, 0.38 - 0.16 * back, -0.18 + 0.08 * back);
      }
      if (tb.fpBook) {
        tb.fpBook.position.set(-0.075 + 0.04 * back, -0.025 + 0.03 * back, -0.24 + 0.02 * back);
        tb.fpBook.rotation.set(-0.22 - 0.26 * back, 0.45 - 0.18 * back, 0.12 - 0.10 * back);
      }
    } else {
      resetBookPose();
      tb.throwAnim = null;
    }
  }

  function throwEquippedCard() {
    if (typeof zPaused !== 'undefined' && zPaused) return;
    if (typeof hp === 'number' && hp <= 0) return;
    const st = typeof state !== 'undefined' ? state : 'idle';
    if (st !== 'play' && st !== 'dom') {
      toast('Kartu Tarot hanya bisa dilempar saat di Batavia, Hutan Pinus, atau Domain.');
      return;
    }
    if (tb.throwAnim && !tb.throwAnim.launched) return;
    if (tb.holdMode !== 'book') {
      toast(window.__nbLang === 'en'
        ? '🔒 Hold the Tarot Book first to throw a card! (Open Book → Hold Book)'
        : '🔒 Pegang Buku Tarot dulu untuk melempar kartu! (Buka Buku → Pegang Buku)');
      return;
    }
    const slot = getActiveSlot();
    if (slot < 0) {
      toast('Buku Tarot kosong! Kalahkan musuh/bos untuk peluang drop 3% Kartu Limited.');
      return;
    }

    const arr = ensureBookData();
    const key = arr[slot];
    const def = CARD_DEFS[key];
    // Kurangi 1 dari stack saat dilempar; slot hanya kosong jika stack habis (0)
    const rem = Math.max(0, getCardStack(key) - 1);
    if (rem > 0) {
      SV.tbStack[key] = rem;
    } else {
      arr[slot] = null;
      if (SV.tbStack) delete SV.tbStack[key];
    }
    saveVaultBackup(arr, SV.tbStack);
    if (typeof window.persist === 'function') window.persist(false);
    refreshHudButtons();
    if (tb.open) renderBookModal();

    if (typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof P === 'undefined' || !P) return;
    if (!tb.coverTex) tb.coverTex = new THREE.TextureLoader().load('tarot-book.png');

    if (tb.throwAnim) {
      cleanupThrowAnim(tb.throwAnim);
      tb.throwAnim = null;
    }

    if (!tb.bookMesh) attachBookToLeftHand();
    syncLeftHandEquipment();
    let tpCard = null, fpCard = null;
    if (tb.bookMesh) {
      tpCard = makeDrawCardMesh(def, 0.18, 0.28, 0.016);
      tpCard.position.set(0, 0.04, 0.045);
      tb.bookMesh.add(tpCard);
    }
    if (tb.fpBook) {
      fpCard = makeDrawCardMesh(def, 0.085, 0.13, 0.008);
      fpCard.position.set(0, 0.02, 0.025);
      tb.fpBook.add(fpCard);
    }

    if (typeof window.__nbRecordAiEvent === 'function') window.__nbRecordAiEvent('tarot');
    if (typeof window.__nbDailyTrack === 'function') window.__nbDailyTrack('tarot', 1);
    playTarotSfx('draw');
    tb.throwAnim = {
      key, elapsed: 0, tossed: false, sigilSpawned: false, launched: false,
      tpCard, fpCard, worldCard: null, worldSigil: null, handSigil: null
    };
  }

  // =========================================================================
  // 5. UI RAPI: TOMBOL BUKU TAROT, PILIH & LEMPAR KARTU, & MENU BUKU LIMITED
  // =========================================================================
  const css = document.createElement('style');
  css.textContent = `
    #bBook{position:fixed;left:calc(env(safe-area-inset-left,0px) + 16px);top:calc(env(safe-area-inset-top,0px) + 92px);height:28px;padding:0 11px;border-radius:16px;border:1.5px solid #f0b95aaa;background:rgba(20,16,12,.86);color:#f0b95a;font:inherit;font-size:12px;font-weight:700;z-index:7;cursor:pointer;display:none;align-items:center;gap:6px;white-space:nowrap;user-select:none;-webkit-user-select:none}
    #bBook.holding{border-color:#5eead4;box-shadow:0 0 10px rgba(94,234,212,.35)}
    #bBook:active{transform:scale(.95)}
    #bBook img{width:14px;height:20px;border-radius:2px;object-fit:cover;border:1px solid #f0b95a88}
    #bThrow{position:fixed;right:calc(env(safe-area-inset-right,0px) + 250px);bottom:calc(env(safe-area-inset-bottom,0px) + 26px);width:54px;height:54px;border-radius:50%;border:2px solid #f0b95acc;background:rgba(24,18,14,.88);color:#f0b95a;font:inherit;font-size:11px;font-weight:700;line-height:1.15;text-align:center;z-index:6;cursor:pointer;display:none;flex-direction:column;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none}
    #bThrow:active{transform:scale(.92)}
    #bThrow.empty{opacity:.42;border-color:#f0b95a44;color:#b8ad94}
    #bThrow.need-book{opacity:.46;border-style:dashed;border-color:#f0b95a66;filter:grayscale(.35)}
    #bThrowSel{position:fixed;right:calc(env(safe-area-inset-right,0px) + 250px);bottom:calc(env(safe-area-inset-bottom,0px) + 86px);max-width:96px;padding:3px 9px;border-radius:12px;border:1px solid #f0b95aaa;background:rgba(16,18,24,.9);color:#f0e2c0;font:inherit;font-size:10.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:7;cursor:pointer;display:none;user-select:none;-webkit-user-select:none}
    #bThrowSel:active{transform:scale(.94)}
    #tbModal{position:fixed;inset:0;z-index:35;touch-action:pan-y;background:rgba(8,7,10,.86);display:none;align-items:center;justify-content:center;padding:12px}
    #tbModal.open{display:flex}
    .tbBook{width:min(680px,96vw);max-height:90vh;overflow-y:auto;background:linear-gradient(135deg,#241a12 0%,#1a1410 50%,#221811 100%);border:2px solid #d4a04a;border-radius:14px;padding:14px;color:#efe3c6;font-family:inherit;position:relative;box-shadow:0 14px 40px rgba(0,0,0,.75)}
    .tbHead{display:flex;align-items:center;gap:10px;border-bottom:1px solid #d4a04a44;padding-bottom:8px;margin-bottom:10px}
    .tbHead img{width:34px;height:54px;border-radius:4px;border:1px solid #f0b95a;object-fit:cover}
    .tbHead h2{margin:0;font-size:18px;color:#f0b95a;font-weight:600;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .tbSub{font-size:11.5px;color:#cfc2a4;opacity:.88;line-height:1.35}
    .tbX{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:50%;border:1px solid #d4a04a88;background:#2b1f15;color:#f0b95a;font-size:15px;cursor:pointer}
    .tbPages{display:grid;grid-template-columns:1.25fr 1fr;gap:12px}
    @media (max-width:600px){.tbPages{grid-template-columns:1fr}}
    .tbPage{background:rgba(14,11,9,.68);border:1px solid #d4a04a44;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px}
    .tbPage h3{margin:0;font-size:13.5px;color:#f0b95a;display:flex;justify-content:space-between;align-items:center}
    .tbGrid{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}
    .tbSlot{background:#1c1612;border:1px solid #d4a04a33;border-radius:8px;padding:7px;cursor:pointer;display:flex;flex-direction:column;gap:3px;min-height:68px;transition:border-color .15s}
    .tbSlot.active{border-color:#5eead4;background:#172222}
    .tbSlot.empty{opacity:.52;border-style:dashed;cursor:default;justify-content:center;align-items:center;text-align:center;font-size:11px;color:#a89b82}
    .tbSlotTop{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700}
    .tbBadge{font-size:9.5px;padding:1px 6px;border-radius:6px;background:rgba(240,185,90,.16);color:#f0b95a;border:1px solid #f0b95a44}
    .tbRare{background:rgba(192,132,252,.18);color:#e9d5ff;border-color:#c084fc88}
    .tbSlotDesc{font-size:10.5px;color:#d6c9ae;line-height:1.25}
    .tbDetailBox{background:rgba(255,255,255,.04);border:1px solid rgba(212,160,74,.28);border-radius:8px;padding:9px}
    .tbHoldBtn{width:100%;padding:8px 10px;border-radius:8px;border:1px solid #f0b95aaa;background:#2b1f15;color:#f0b95a;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
    .tbHoldBtn.bookOn{border-color:#5eead4;background:#142828;color:#5eead4}
    .tbGuideList{display:flex;flex-direction:column;gap:5px}
    .tbGuideItem{font-size:11px;padding:5px 7px;border-radius:6px;background:rgba(255,255,255,.035);border:1px solid rgba(212,160,74,.16);line-height:1.3;display:flex;align-items:center;gap:8px}
    .tbThumb{width:30px;height:52px;border-radius:4px;object-fit:cover;border:1px solid #d4a04a88;flex-shrink:0;background:#120e0b}
    .tbDetailRow{display:flex;align-items:center;gap:10px}
    .tbDetailThumb{width:46px;height:80px;border-radius:6px;object-fit:cover;border:1.5px solid #f0b95a;flex-shrink:0;box-shadow:0 4px 14px rgba(0,0,0,.55)}
    .tbSlotRow{display:flex;align-items:center;gap:7px}
  `;
  document.head.appendChild(css);

  const bBook = document.createElement('button');
  bBook.id = 'bBook';
  bBook.innerHTML = '<img src="tarot-book.png" alt=""><span>Buku (0)</span>';
  bBook.title = 'Buka Buku Kartu Tarot (K)';
  document.body.appendChild(bBook);
  const bBookLbl = bBook.querySelector('span');

  const bThrowSel = document.createElement('button');
  bThrowSel.id = 'bThrowSel';
  bThrowSel.textContent = '⇄ Pilih';
  bThrowSel.title = 'Ganti Kartu Tarot yang Dilempar';
  document.body.appendChild(bThrowSel);

  const bThrow = document.createElement('button');
  bThrow.id = 'bThrow';
  bThrow.innerHTML = '<span>Lempar</span><small style="font-size:9.5px;opacity:.85">0x</small>';
  bThrow.title = 'Lempar Kartu Tarot Limited 1x Pakai (T)';
  document.body.appendChild(bThrow);

  const modal = document.createElement('div');
  modal.id = 'tbModal';
  modal.innerHTML = `
    <div class="tbBook">
      <button class="tbX" id="tbClose">✕</button>
      <div class="tbHead">
        <img src="tarot-book.png" alt="Buku Tarot">
        <div>
          <h2>Buku Kartu Tarot <span class="tbBadge tbRare">LIMITED • 3% Drop</span></h2>
          <div class="tbSub">Kartu <b>tersimpan permanen</b> dan tidak akan hilang selama belum dipakai. Hanya bisa diperoleh dari kill musuh/bos dengan peluang <b>3%</b>.</div>
        </div>
      </div>
      <div class="tbPages">
        <div class="tbPage">
          <h3><span>Brankas Kartu Limited</span><span id="tbCount" class="tbBadge">0/14</span></h3>
          <div class="tbGrid" id="tbGrid"></div>
        </div>
        <div class="tbPage">
          <h3><span>Kartu Dipilih &amp; Tangan</span><span class="tbBadge" id="tbHoldTag">Senjata</span></h3>
          <div class="tbDetailBox" id="tbDetail"></div>
          <button class="tbHoldBtn" id="tbGiveawayBtn" style="display:none;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;border-color:#fde68a">🎁 Klaim Giveaway 10 Kartu 3D</button>
          <button class="tbHoldBtn" id="tbHoldBtn">Pegang Buku Tarot</button>
          <h3 style="margin-top:4px"><span>Catatan Efek Kartu</span></h3>
          <div class="tbGuideList" id="tbGuide"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  function openBook() {
    tb.open = true;
    setHoldMode('book', false);
    modal.classList.add('open');
    renderBookModal();
  }
  function closeBook() {
    tb.open = false;
    modal.classList.remove('open');
  }

  bBook.onclick = openBook;
  document.getElementById('tbClose').onclick = closeBook;
  modal.onclick = e => { if (e.target === modal) closeBook(); };
  document.getElementById('tbHoldBtn').onclick = () => {
    setHoldMode(tb.holdMode === 'book' ? 'weapon' : 'book', true);
    refreshHudButtons();
  };
  bThrowSel.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cycleSelectedCard(); });
  bThrow.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); throwEquippedCard(); });
  addEventListener('keydown', e => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.repeat) return;
    if (e.code === 'KeyT') throwEquippedCard();
    if (e.code === 'KeyY') cycleSelectedCard();
    if (e.code === 'KeyK') { if (tb.open) closeBook(); else { const stK = typeof state !== 'undefined' ? state : 'idle'; if (stK === 'hub' || stK === 'play' || stK === 'dom') openBook(); } }
  });

  function renderBookModal() {
    const arr = ensureBookData() || [];
    const active = getActiveSlot();
    const total = countBookCards();
    const usedSlots = countBookSlots();
    document.getElementById('tbCount').textContent = usedSlots + '/' + MAX_SLOTS + ' · ' + total + 'x';

    const grid = document.getElementById('tbGrid');
    grid.innerHTML = arr.map((key, idx) => {
      const def = key && CARD_DEFS[key];
      if (!def) {
        return `<div class="tbSlot empty">Slot ${idx + 1}<br>Kosong</div>`;
      }
      const isSel = idx === active;
      const qty = getCardStack(key);
      const thumb = getCardThumbUrl(def);
      return `<div class="tbSlot ${isSel ? 'active' : ''}" data-slot="${idx}">
        <div class="tbSlotRow">
          <img class="tbThumb" src="${thumb}" alt="${def.name}">
          <div style="flex:1;min-width:0">
            <div class="tbSlotTop" style="color:${def.color}">
              <span>${def.arcana} ${def.name}</span>
              <span class="tbBadge">${isSel ? ('Siap · x' + qty) : ('x' + qty)}</span>
            </div>
            <div class="tbSlotDesc">${def.desc}</div>
          </div>
        </div>
      </div>`;
    }).join('');

    grid.querySelectorAll('[data-slot]').forEach(el => {
      el.onclick = () => {
        tb.selSlot = Number(el.getAttribute('data-slot'));
        setHoldMode('book', false);
        renderBookModal();
        refreshHudButtons();
        const def = CARD_DEFS[arr[tb.selSlot]];
        if (def) toast('Kartu siap lempar: ' + def.arcana + ' ' + def.name + ' (Limited 1x pakai)');
      };
    });

    const activeDef = (active >= 0 && arr[active]) ? CARD_DEFS[arr[active]] : null;
    const detail = document.getElementById('tbDetail');
    if (activeDef) {
      const dThumb = getCardThumbUrl(activeDef);
      detail.innerHTML = `
        <div class="tbDetailRow">
          <img class="tbDetailThumb" src="${dThumb}" alt="${activeDef.name}">
          <div>
            <div style="font-weight:700;font-size:13px;color:${activeDef.color};margin-bottom:3px">${activeDef.arcana} ${activeDef.name} <span class="tbBadge tbRare">Stack x${getCardStack(arr[active])}</span></div>
            <div class="tbSub">${activeDef.desc}</div>
          </div>
        </div>
      `;
    } else {
      detail.innerHTML = `
        <div style="font-weight:700;font-size:12.5px;color:#cfc2a4;margin-bottom:3px">Belum Ada Kartu Limited</div>
        <div class="tbSub">Kalahkan hantu atau bos untuk peluang drop <b>3%</b>. Kartu yang sudah didapat tersimpan permanen sampai dipakai.</div>
      `;
    }

    const holdTag = document.getElementById('tbHoldTag');
    const holdBtn = document.getElementById('tbHoldBtn');
    const isBook = tb.holdMode === 'book';
    holdTag.textContent = isBook ? 'Buku Tarot' : 'Senjata';
    holdBtn.classList.toggle('bookOn', isBook);
    holdBtn.textContent = isBook ? 'Beralih ke Senjata (Lepas Buku)' : 'Pegang Buku Tarot di Tangan Kiri';

    const gvBtn = document.getElementById('tbGiveawayBtn');
    if (gvBtn) {
      const ev = window.__nbOtaEvent;
      const canGv = !!(ev && ev.id && ev.reward && ev.reward.grantAllCards);
      const gvKey = canGv ? ('nb_tarot_gv_done_' + ev.id) : '';
      let gvDone = false;
      try { gvDone = !!(gvKey && localStorage.getItem(gvKey)); } catch (_) {}
      const missingCards = GLB_CARD_KEYS.some(k => arr.indexOf(k) === -1);
      if (canGv && (!gvDone || missingCards)) {
        gvBtn.style.display = 'block';
        gvBtn.textContent = '🎁 Klaim Giveaway 10 Kartu 3D (' + (ev.title || 'Event 1 Jam') + ')';
        gvBtn.onclick = () => {
          const added = window.__nbGrantAllTarotCards('all_glb');
          try { if (gvKey) localStorage.setItem(gvKey, String(Date.now())); } catch (_) {}
          renderBookModal();
          refreshHudButtons();
          toast(added > 0 ? ('🎁 Giveaway diklaim! +' + added + ' Kartu Tarot 3D masuk ke Buku Tarot!') : '✓ Semua 10 Kartu Tarot 3D sudah ada di Brankas!');
        };
      } else {
        gvBtn.style.display = 'none';
      }
    }

    const guide = document.getElementById('tbGuide');
    if (!guide.dataset.ready) {
      guide.dataset.ready = '1';
      guide.innerHTML = CARD_KEYS.map(k => {
        const d = CARD_DEFS[k];
        const gThumb = getCardThumbUrl(d);
        return `<div class="tbGuideItem"><img class="tbThumb" src="${gThumb}" alt="${d.name}"><div><b style="color:${d.color}">${d.arcana} ${d.name}</b><br><span style="color:#d6c9ae">${d.desc}</span></div></div>`;
      }).join('');
    }
  }

  // =========================================================================
  // 6. UPDATE LOOP RINGAN (CACHED DOM + KILL DROP 0,1% + ANIMASI + PROYEKTIL)
  // =========================================================================
  let lastBookVis = null, lastThrowVis = null, lastSelVis = null;
  let lastBookTxt = '', lastThrowHtml = '', lastThrowEmpty = null, lastThrowNeedBook = null, lastSelTxt = '', lastSelCol = '', lastHoldClass = null;

  function refreshHudButtons() {
    const st = typeof state !== 'undefined' ? state : 'idle';
    const showBook = (st === 'hub' || st === 'play' || st === 'dom');
    const showThrow = (st === 'play' || st === 'dom');
    const total = countBookCards();
    const activeSlot = getActiveSlot();
    const arr = ensureBookData();
    const activeDef = (activeSlot >= 0 && arr) ? CARD_DEFS[arr[activeSlot]] : null;

    if (showBook !== lastBookVis) { lastBookVis = showBook; bBook.style.display = showBook ? 'flex' : 'none'; }
    if (showThrow !== lastThrowVis) { lastThrowVis = showThrow; bThrow.style.display = showThrow ? 'flex' : 'none'; }

    const showSel = showThrow && total > 0;
    if (showSel !== lastSelVis) { lastSelVis = showSel; bThrowSel.style.display = showSel ? 'block' : 'none'; }

    const bTxt = 'Buku (' + total + ')';
    if (bTxt !== lastBookTxt) { lastBookTxt = bTxt; bBookLbl.textContent = bTxt; }

    const isHoldingBook = tb.holdMode === 'book';
    if (isHoldingBook !== lastHoldClass) { lastHoldClass = isHoldingBook; bBook.classList.toggle('holding', isHoldingBook); }

    const isEmpty = !activeDef;
    if (isEmpty !== lastThrowEmpty) { lastThrowEmpty = isEmpty; bThrow.classList.toggle('empty', isEmpty); }

    const needBook = !isHoldingBook;
    if (needBook !== lastThrowNeedBook) { lastThrowNeedBook = needBook; bThrow.classList.toggle('need-book', needBook); }

    const lockPrefix = needBook ? '🔒' : '';
    const activeQty = activeDef ? getCardStack(arr[activeSlot]) : 0;
    const tHtml = activeDef
      ? `<span style="color:${activeDef.color}">${lockPrefix}${activeDef.short}</span><small style="font-size:9.5px;color:#efe3c6">x${activeQty}</small>`
      : `<span>${lockPrefix}Lempar</span><small style="font-size:9.5px">0x</small>`;
    if (tHtml !== lastThrowHtml) {
      lastThrowHtml = tHtml;
      bThrow.innerHTML = tHtml;
      bThrow.style.borderColor = activeDef ? activeDef.color : '';
    }

    if (activeDef) {
      const sTxt = '⇄ ' + activeDef.short;
      if (sTxt !== lastSelTxt) { lastSelTxt = sTxt; bThrowSel.textContent = sTxt; }
      if (activeDef.color !== lastSelCol) { lastSelCol = activeDef.color; bThrowSel.style.borderColor = activeDef.color; }
    }

    if (tb.bookAura) {
      tb.bookAura.visible = !!activeDef && isHoldingBook;
      if (activeDef) tb.bookAura.material.color.setHex(activeDef.hex);
    }
  }

  let lastT = performance.now();
  let pickupAnimT = 0;
  let lastPickupGot = -1;
  const PICKUP_DUR = 0.42;

  const NB_REF = window.NB = window.NB || { fn: {}, G: {}, W: {} };
  NB_REF.fn = NB_REF.fn || {};
  window.__nbGrantAllTarotCards = NB_REF.fn.grantTarotCards = function (listOrMode) {
    const arr = ensureBookData();
    if (!arr) return 0;
    const keys = (listOrMode === 'all_glb')
      ? GLB_CARD_KEYS.slice()
      : (listOrMode === 'all' ? CARD_KEYS.slice() : (Array.isArray(listOrMode) ? listOrMode : []));
    let added = 0;
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      if (!CARD_DEFS[key]) continue;
      if (storeCardInBook(key, 1)) added++;
    }
    if (added > 0) {
      playTarotSfx('drop');
      refreshHudButtons();
      if (tb.open) renderBookModal();
    }
    return added;
  };

  NB_REF.fn.applyCardAnimPose = function (armRNode, armLNode) {
    // 1. Animasi tangan mengambil Kartu Pagi (reach & angkat kartu emas dengan mulus!)
    if (pickupAnimT > 0) {
      const u = 1 - (pickupAnimT / PICKUP_DUR);
      const wave = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
      if (armRNode && armRNode.rotation) {
        armRNode.rotation.x = armRNode.rotation.x * (1 - wave) + (-1.18) * wave;
        armRNode.rotation.z = (armRNode.rotation.z || 0) * (1 - wave) + (0.28) * wave;
      }
      if (armLNode && armLNode.rotation) {
        armLNode.rotation.x = armLNode.rotation.x * (1 - wave * 0.5) + (-0.42) * (wave * 0.5);
      }
      return true;
    }
    // 2. Animasi 2 tangan: Ambil kartu -> Lempar kartu -> Tangan satunya membuat pola sihir -> Dorong meluncur!
    if (tb.throwAnim) {
      const a = tb.throwAnim;
      const t = a.elapsed;
      if (t < 0.06) {
        // Fase 1: Tangan kanan mengambil kartu dari Buku Tarot di tangan kiri
        const p = Math.sin((t / 0.06) * Math.PI * 0.5);
        if (armLNode && armLNode.rotation) armLNode.rotation.x = -0.88 * p;
        if (armRNode && armRNode.rotation) {
          armRNode.rotation.x = -1.05 * p;
          armRNode.rotation.z = 0.32 * p;
        }
      } else if (t < 0.13) {
        // Fase 2: Tangan kanan melempar kartu ke depan, tangan kiri mulai naik
        const u = (t - 0.06) / 0.07;
        const flick = Math.sin(u * Math.PI);
        if (armRNode && armRNode.rotation) {
          armRNode.rotation.x = -1.05 - 0.45 * flick;
          armRNode.rotation.z = 0.32 * (1 - u);
        }
        if (armLNode && armLNode.rotation) {
          armLNode.rotation.x = -0.88 - 0.38 * u;
        }
      } else if (t < 0.22) {
        // Fase 3: Tangan kiri menggambar pola sihir melingkar di udara!
        const u = (t - 0.13) / 0.09;
        const ang = u * Math.PI * 2;
        if (armLNode && armLNode.rotation) {
          armLNode.rotation.x = -1.28 + Math.sin(ang) * 0.28;
          armLNode.rotation.z = -0.22 + Math.cos(ang) * 0.32;
        }
        if (armRNode && armRNode.rotation) {
          armRNode.rotation.x = -1.18 + Math.sin(u * Math.PI) * 0.16;
          armRNode.rotation.z = 0.12;
        }
      } else {
        // Fase 4: Dorongan meluncur lalu kembali normal
        const u = Math.min(1, (t - 0.22) / 0.08);
        const k = 1 - u;
        if (armLNode && armLNode.rotation) {
          armLNode.rotation.x = -1.45 * k;
          armLNode.rotation.z = 0;
        }
        if (armRNode && armRNode.rotation) {
          armRNode.rotation.x = -1.35 * k;
          armRNode.rotation.z = 0;
        }
      }
      return true;
    }
    return false;
  };

  function tarotTick(now, engineDt) {
    let dt = engineDt;
    if (typeof dt !== 'number') {
      if (NB_REF.Engine && typeof NB_REF.Engine.register === 'function') {
        NB_REF.Engine.register('world', 'tarotTick', tarotTick, 15);
      } else {
        requestAnimationFrame(tarotTick);
      }
      if (now < lastT) lastT = now;
      dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
    }
    if (window.__nbSoloPaused || (typeof zPaused !== 'undefined' && zPaused)) { lastT = now; return; }
    preloadCardGlbs();

    // Deteksi ambil Kartu Pagi -> jalankan animasi tangan halus + kilau emas!
    const curSt = typeof state !== 'undefined' ? state : 'idle';
    if (curSt === 'play' && typeof got === 'number') {
      if (lastPickupGot >= 0 && got > lastPickupGot) {
        pickupAnimT = PICKUP_DUR;
        if (NB_REF.fn.spawnVfxBurst && typeof P !== 'undefined' && P && P.position) {
          NB_REF.fn.spawnVfxBurst(P.position.x, (P.position.y || 0) + 1.15, P.position.z, 0xfbbf24, 4.2);
        }
      }
      lastPickupGot = got;
    } else {
      lastPickupGot = -1;
    }
    if (pickupAnimT > 0) pickupAnimT = Math.max(0, pickupAnimT - dt);

    if (!tb.bookMesh) attachBookToLeftHand();
    hookWeaponButtons();

    if (typeof mgSel === 'number') {
      if (tb.lastMgSel === -1) tb.lastMgSel = mgSel;
      else if (mgSel !== tb.lastMgSel) {
        tb.lastMgSel = mgSel;
        if (tb.holdMode === 'book') setHoldMode('weapon', false);
      }
    }
    if (typeof mgCastT === 'number' && mgCastT > 0.05 && tb.holdMode === 'book') {
      setHoldMode('weapon', false);
    }

    syncLeftHandEquipment();
    tickThrowAnim(dt);
    tickHoloShield(dt, now);
    refreshHudButtons();

    const st = typeof state !== 'undefined' ? state : 'idle';
    checkKillDrops(st);

    // 1. Gerakan proyektil kartu yang dilempar (sub-step anti-tembus tembok & musuh di semua map)
    if (st !== 'play' && st !== 'dom' && tb.projectiles.length) {
      for (let i = tb.projectiles.length - 1; i >= 0; i--) {
        disposeMeshSafe(tb.projectiles[i].mesh);
      }
      tb.projectiles.length = 0;
    }
    const chkTarotWall = (NB_REF && NB_REF.fn && typeof NB_REF.fn.isSkillBlocked === 'function')
      ? NB_REF.fn.isSkillBlocked
      : ((x, z) => (st === 'play' && typeof mBlk === 'function' && mBlk(x, z)));
    for (let i = tb.projectiles.length - 1; i >= 0; i--) {
      const pr = tb.projectiles[i];
      pr.life -= dt;
      let hit = pr.life <= 0;
      if (!hit) {
        const mx = pr.vx * dt, mz = pr.vz * dt;
        const dist = Math.hypot(mx, mz);
        const steps = Math.max(1, Math.ceil(dist / 0.35));
        const sx = mx / steps, sz = mz / steps;
        for (let s = 0; s < steps; s++) {
          const nx = pr.mesh.position.x + sx;
          const nz = pr.mesh.position.z + sz;
          if (chkTarotWall(nx, nz, 0.30)) {
            hit = true;
            break;
          }
          pr.mesh.position.x = nx;
          pr.mesh.position.z = nz;
          if (typeof wr !== 'undefined' && Array.isArray(wr)) {
            for (let j = 0; j < wr.length; j++) {
              const w = wr[j];
              if (!w || !w.m || w.deadT > 0) continue;
              if (Math.hypot(w.m.position.x - nx, w.m.position.z - nz) < 1.9) {
                hit = true; break;
              }
            }
          }
          if (!hit && st === 'dom' && typeof dm !== 'undefined' && dm && dm.b && dm.b.m && dm.b.hp > 0) {
            if (Math.hypot(dm.b.m.position.x - nx, dm.b.m.position.z - nz) < 3.4) hit = true;
          }
          if (!hit && typeof boss !== 'undefined' && boss && boss.m && boss.hp > 0) {
            if (Math.hypot(boss.m.position.x - nx, boss.m.position.z - nz) < 2.8) hit = true;
          }
          if (hit) break;
        }
      }
      pr.mesh.rotation.z += dt * 16;
      if (pr.mesh.userData && pr.mesh.userData.innerGrp) {
        pr.mesh.userData.innerGrp.rotation.z -= dt * 24;
      }
      pr.trailT = (pr.trailT || 0) + dt;
      if (!hit && pr.trailT >= 0.042) {
        pr.trailT = 0;
        spawnMagicSpark(
          pr.mesh.position.x + (Math.random() - 0.5) * 0.45,
          pr.mesh.position.y + (Math.random() - 0.5) * 0.45,
          pr.mesh.position.z + (Math.random() - 0.5) * 0.45,
          pr.hex || 0xf0b95a,
          1.6, 0.10, 0.28
        );
        // Jejak cincin sihir tipis (shared geo -> 0 stutter!)
        if (tb.fx.length < 42) {
          const trMat = new THREE.MeshBasicMaterial({ color: pr.hex || 0xf0b95a, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
          const trRing = new THREE.Mesh(getVfxGeo().trailRing, trMat);
          trRing.position.set(pr.mesh.position.x, pr.mesh.position.y, pr.mesh.position.z);
          trRing.rotation.set(0, pr.mesh.rotation.y, 0);
          scene.add(trRing);
          tb.fx.push({ mesh: trRing, mat: trMat, vx: 0, vy: 0, vz: 0, life: 0.24, maxLife: 0.24, grow: 2.2, ring: true });
        }
      }
      if (hit) {
        const px = pr.mesh.position.x, pz = pr.mesh.position.z;
        const py = (typeof gFloor === 'function' && st === 'play') ? gFloor(px, pz) : 0;
        disposeMeshSafe(pr.mesh);
        tb.projectiles.splice(i, 1);
        spawnTarotExplosion(pr.key, px, py, pz);
      }
    }

    // 2. Animasi & cleanup efek ledakan & partikel sihir 3D (mendukung Mesh & Group)
    for (let i = tb.fx.length - 1; i >= 0; i--) {
      const f = tb.fx[i];
      f.life -= dt;
      if (f.life <= 0) {
        disposeMeshSafe(f.mesh);
        if (f.disposeMats) {
          for (let dmI = 0; dmI < f.disposeMats.length; dmI++) {
            try { f.disposeMats[dmI].dispose(); } catch (e) {}
          }
        }
        tb.fx.splice(i, 1);
      } else {
        const p = f.life / f.maxLife;
        if (f.mat) f.mat.opacity = p * 0.9;
        if (f.mats && f.mats.length) {
          for (let m = 0; m < f.mats.length; m++) f.mats[m].opacity = p * 0.9;
        }
        if (f.spinZ) f.mesh.rotation.z += dt * f.spinZ;
        if (f.spinY) f.mesh.rotation.y += dt * f.spinY;
        if (f.mesh.userData && f.mesh.userData.innerGrp) {
          f.mesh.userData.innerGrp.rotation.z -= dt * 6.5;
        }
        if (f.grow > 0) {
          const s = 1 + (1 - p) * f.grow;
          if (f.ring) f.mesh.scale.set(s, s, 1);
          else f.mesh.scale.set(s, 1 + (1 - p) * 0.5, s);
        } else {
          f.mesh.position.x += f.vx * dt;
          f.mesh.position.y += f.vy * dt;
          f.mesh.position.z += f.vz * dt;
          if (!f.noGravity) f.vy -= 12 * dt;
          f.mesh.rotation.x += dt * 8;
          f.mesh.rotation.y += dt * 8;
        }
      }
    }
  }

  // =========================================================================
  // 7. EFEK HOLOGRAM PERISAI 3D + INDIKATOR HUD SAAT PERISAI PERAK AKTIF
  // =========================================================================
  const holoStyle = document.createElement('style');
  holoStyle.textContent = `
    #nbShieldEdge{position:fixed;inset:0;pointer-events:none;z-index:5;display:none;border:3px solid rgba(94,234,212,.55);box-shadow:inset 0 0 28px rgba(94,234,212,.28)}
    #nbShieldTag{position:fixed;top:calc(env(safe-area-inset-top,0px) + 14px);left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:14px;border:1px solid #5eead4cc;background:rgba(10,24,30,.84);color:#7dd3fc;font:inherit;font-size:12px;font-weight:700;letter-spacing:.03em;pointer-events:none;z-index:8;display:none;white-space:nowrap}
  `;
  document.head.appendChild(holoStyle);

  const shEdge = document.createElement('div');
  shEdge.id = 'nbShieldEdge';
  document.body.appendChild(shEdge);

  const shTag = document.createElement('div');
  shTag.id = 'nbShieldTag';
  document.body.appendChild(shTag);

  let holoGrp = null, holoDome = null, holoWire = null, holoRing1 = null, holoRing2 = null;
  let lastShVis = false, lastShTxt = '';

  function ensureHoloShield() {
    if (holoGrp || typeof THREE === 'undefined' || typeof P === 'undefined' || !P) return;
    holoGrp = new THREE.Group();
    holoGrp.position.y = 1.18;

    const domeGeo = new THREE.IcosahedronGeometry(1.36, 1);
    holoDome = new THREE.Mesh(
      domeGeo,
      new THREE.MeshBasicMaterial({
        color: 0x5eead4,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    holoGrp.add(holoDome);

    holoWire = new THREE.Mesh(
      domeGeo,
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        wireframe: true,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    holoWire.scale.setScalar(1.015);
    holoGrp.add(holoWire);

    holoRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.03, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.78, depthWrite: false })
    );
    holoRing1.rotation.x = Math.PI / 2 + 0.35;
    holoGrp.add(holoRing1);

    holoRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.32, 0.025, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0xf0d27a, transparent: true, opacity: 0.72, depthWrite: false })
    );
    holoRing2.rotation.x = Math.PI / 2 - 0.38;
    holoGrp.add(holoRing2);

    holoGrp.visible = false;
    P.add(holoGrp);
  }

  function tickHoloShield(dt, now) {
    if (!holoGrp) ensureHoloShield();
    const stSh = typeof state !== 'undefined' ? state : 'idle';
    const active = (stSh === 'play' || stSh === 'dom') && !(typeof hp === 'number' && hp <= 0) && typeof mgShieldT === 'number' && mgShieldT > 0;

    if (active !== lastShVis) {
      lastShVis = active;
      shEdge.style.display = active ? 'block' : 'none';
      shTag.style.display = active ? 'block' : 'none';
      if (holoGrp) holoGrp.visible = active;
    }
    if (!active) return;

    const blink = mgShieldT < 0.7 ? (0.4 + 0.6 * Math.abs(Math.sin(now * 0.022))) : 1;
    if (holoGrp) {
      holoDome.rotation.y += dt * 0.9;
      holoWire.rotation.y -= dt * 1.3;
      holoWire.rotation.x += dt * 0.45;
      holoRing1.rotation.z += dt * 2.8;
      holoRing2.rotation.z -= dt * 3.4;
      const pulse = 1 + Math.sin(now * 0.01) * 0.03;
      holoGrp.scale.setScalar(pulse);
      holoDome.material.opacity = 0.16 * blink;
      holoWire.material.opacity = 0.58 * blink;
      holoRing1.material.opacity = 0.78 * blink;
      holoRing2.material.opacity = 0.72 * blink;
    }
    const txt = 'Perisai Hologram • ' + mgShieldT.toFixed(1) + ' dtk';
    if (txt !== lastShTxt) {
      lastShTxt = txt;
      shTag.textContent = txt;
    }
  }

  // =========================================================================
  // 8. MENU EVENT HARIAN & MISI HARIAN (HADIAH 1 KARTU TAROT, EXP, EMBUN, ESENS)
  // =========================================================================
  const DAILY_KEY = 'nb-daily-missions-v1';
  const DAILY_MISSIONS = [
    { id: 'ghost', title: 'Pemburu Kabut', desc: 'Kalahkan 5 Hantu di Batavia / Hutan Pinus', target: 5, tarot: 1, xp: 150, mat: 1, es: 1 },
    { id: 'round', title: 'Penjelajah Malam', desc: 'Selesaikan 1 Ronde (Batavia / Hutan Pinus / Domain)', target: 1, tarot: 0, xp: 80, mat: 2, es: 2 },
    { id: 'boss', title: 'Penakluk Bos', desc: 'Kalahkan 1 Bos Utama atau Bos Domain', target: 1, tarot: 1, xp: 220, mat: 3, es: 3 },
    { id: 'tarot', title: 'Ahli Mantra Tarot', desc: 'Lempar 1 Kartu Tarot ke musuh', target: 1, tarot: 0, xp: 120, mat: 2, es: 2 }
  ];

  function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function loadDailyState() {
    const tk = todayKey();
    let st = { date: tk, prog: {}, claimed: {} };
    try {
      const raw = localStorage.getItem(DAILY_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && p.date === tk) st = p;
      }
    } catch (e) {}
    if (!st.prog || typeof st.prog !== 'object') st.prog = {};
    if (!st.claimed || typeof st.claimed !== 'object') st.claimed = {};
    return st;
  }

  let dailyState = loadDailyState();
  function saveDailyState() {
    try { localStorage.setItem(DAILY_KEY, JSON.stringify(dailyState)); } catch (e) {}
  }

  function syncDailyDate() {
    const tk = todayKey();
    if (dailyState.date !== tk) {
      dailyState = { date: tk, prog: {}, claimed: {} };
      saveDailyState();
    }
  }

  const dailyCss = document.createElement('style');
  dailyCss.textContent = `
    #bDailyEvent{position:fixed;left:calc(env(safe-area-inset-left,0px) + 136px);top:calc(env(safe-area-inset-top,0px) + 106px);height:28px;padding:0 11px;border-radius:14px;border:1.5px solid #fbbf24aa;background:rgba(22,16,12,.88);color:#fde68a;font:inherit;font-size:11.5px;font-weight:700;z-index:7;cursor:pointer;display:none;align-items:center;gap:6px;white-space:nowrap;user-select:none;-webkit-user-select:none}
    #bDailyEvent:active{transform:scale(.95)}
    #bDailyDot{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 6px #34d399;display:none}
    #nbDailyModal{position:fixed;inset:0;z-index:38;background:rgba(8,8,12,.86);display:none;align-items:center;justify-content:center;padding:14px}
    #nbDailyModal.open{display:flex}
    .nbDailyBox{width:min(480px,95vw);max-height:88vh;overflow-y:auto;background:linear-gradient(145deg,#211710,#131620);border:2px solid #f0b95a;border-radius:14px;padding:15px;color:#efe3c6;font-family:inherit;position:relative;box-shadow:0 16px 40px rgba(0,0,0,.78)}
    .nbDailyItem{background:rgba(14,12,10,.72);border:1px solid #d4a04a44;border-radius:10px;padding:10px;margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:10px}
    .nbDailyBtn{padding:6px 12px;border-radius:8px;border:1px solid #f0b95a;background:#2b1f15;color:#f0b95a;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap}
    .nbDailyBtn.ready{background:linear-gradient(135deg,#059669,#047857);border-color:#6ee7b7;color:#fff}
    .nbDailyBtn:disabled{opacity:.48;cursor:default}
  `;
  document.head.appendChild(dailyCss);

  const oldDailyBtn = document.getElementById('bDailyEvent');
  if (oldDailyBtn) oldDailyBtn.remove();
  const bDaily = document.createElement('button');
  bDaily.id = 'bDailyEvent';
  bDaily.type = 'button';
  bDaily.innerHTML = '<span>🎯 Misi Harian</span><span id="bDailyDot"></span>';
  document.body.appendChild(bDaily);

  const oldDailyModal = document.getElementById('nbDailyModal');
  if (oldDailyModal) oldDailyModal.remove();
  const dailyModal = document.createElement('div');
  dailyModal.id = 'nbDailyModal';
  dailyModal.innerHTML = '<div class="nbDailyBox"><button class="tbX" id="nbDailyClose" type="button">✕</button><h2 style="margin:0 0 4px;font-size:18px;color:#fbbf24">🎯 Event &amp; Misi Harian</h2><div class="tbSub" id="nbDailySub"></div><div id="nbDailyList"></div></div>';
  document.body.appendChild(dailyModal);

  function hasClaimableDaily() {
    syncDailyDate();
    for (let i = 0; i < DAILY_MISSIONS.length; i++) {
      const m = DAILY_MISSIONS[i];
      const cur = Math.min(m.target, Number(dailyState.prog[m.id]) || 0);
      if (cur >= m.target && !dailyState.claimed[m.id]) return true;
    }
    return false;
  }

  let lastDailyVis = null, lastDailyDot = null, cachedDailyDot = null;
  function refreshDailyBadge() {
    const st = typeof state !== 'undefined' ? state : 'idle';
    const show = (st === 'hub' || st === 'talk');
    if (show !== lastDailyVis) {
      lastDailyVis = show;
      bDaily.style.display = show ? 'flex' : 'none';
    }
    if (!show) return;
    if (!cachedDailyDot) cachedDailyDot = document.getElementById('bDailyDot');
    const claimable = hasClaimableDaily();
    if (cachedDailyDot && claimable !== lastDailyDot) {
      lastDailyDot = claimable;
      cachedDailyDot.style.display = claimable ? 'inline-block' : 'none';
    }
  }

  function claimDailyMission(m) {
    syncDailyDate();
    const cur = Math.min(m.target, Number(dailyState.prog[m.id]) || 0);
    if (cur < m.target || dailyState.claimed[m.id]) return;

    let grantedCard = null;
    if (m.tarot > 0) {
      const pool = GLB_CARD_KEYS.length ? GLB_CARD_KEYS : CARD_KEYS;
      const key = pool[Math.floor(Math.random() * pool.length)];
      if (!storeCardInBook(key)) {
        toast('Buku Tarot penuh (' + MAX_SLOTS + '/' + MAX_SLOTS + ')! Pakai 1 kartu dulu untuk klaim hadiah Tarot.');
        return;
      }
      grantedCard = CARD_DEFS[key];
    }

    dailyState.claimed[m.id] = true;
    saveDailyState();

    if (typeof window.gain === 'function') {
      window.gain(m.xp || 0, m.mat || 0, m.es || 0);
    } else if (typeof SV !== 'undefined' && SV) {
      SV.xp = (SV.xp || 0) + (m.xp || 0);
      SV.mat = (SV.mat || 0) + (m.mat || 0);
      SV.es = (SV.es || 0) + (m.es || 0);
      if (typeof window.__nbSyncAc === 'function') window.__nbSyncAc();
      if (typeof window.persist === 'function') window.persist(false);
      if (typeof window.hud === 'function') window.hud();
    }
    playTarotSfx('drop');
    refreshHudButtons();
    if (tb.open) renderBookModal();
    renderDailyModal();
    refreshDailyBadge();
    toast(
      '🎉 Klaim ' + m.title + '!' +
      (grantedCard ? (' Dapat Kartu ' + grantedCard.arcana + ' ' + grantedCard.name + '!') : '') +
      ' (+' + m.xp + ' EXP, +' + m.mat + ' Embun, +' + m.es + ' Esens)'
    );
  }

  function renderDailyModal() {
    syncDailyDate();
    const sub = document.getElementById('nbDailySub');
    const list = document.getElementById('nbDailyList');
    if (sub) sub.textContent = 'Reset setiap hari (' + dailyState.date + ') • Selesaikan misi untuk mendapat Kartu Tarot, EXP, Embun & Esens!';
    if (!list) return;
    list.innerHTML = '';
    DAILY_MISSIONS.forEach(m => {
      const cur = Math.min(m.target, Number(dailyState.prog[m.id]) || 0);
      const done = cur >= m.target;
      const claimed = !!dailyState.claimed[m.id];
      const rewardParts = [];
      if (m.tarot > 0) rewardParts.push('🃏 +' + m.tarot + ' Kartu Tarot');
      if (m.xp > 0) rewardParts.push('✨ +' + m.xp + ' EXP');
      if (m.mat > 0) rewardParts.push('💧 +' + m.mat + ' Embun');
      if (m.es > 0) rewardParts.push('🔮 +' + m.es + ' Esens');

      const row = document.createElement('div');
      row.className = 'nbDailyItem';
      row.innerHTML = `
        <div style="min-width:0">
          <div style="font-size:13px;font-weight:700;color:#fde68a">${m.title} <span style="font-size:11px;color:#94a3b8">(${cur}/${m.target})</span></div>
          <div style="font-size:11px;color:#d6c9ae;margin-top:2px">${m.desc}</div>
          <div style="font-size:10.5px;color:#5eead4;margin-top:4px">${rewardParts.join(' • ')}</div>
        </div>
        <button type="button" class="nbDailyBtn ${done && !claimed ? 'ready' : ''}" ${(!done || claimed) ? 'disabled' : ''}>
          ${claimed ? '✓ Diklaim' : (done ? 'Klaim' : cur + '/' + m.target)}
        </button>`;
      const btn = row.querySelector('button');
      if (done && !claimed) btn.onclick = () => claimDailyMission(m);
      list.appendChild(row);
    });
  }

  window.__nbOpenDailyEvent = function () {
    renderDailyModal();
    dailyModal.classList.add('open');
  };
  window.__nbDailyTrack = function (id, inc) {
    syncDailyDate();
    const m = DAILY_MISSIONS.find(x => x.id === id);
    if (!m) return;
    const prev = Number(dailyState.prog[id]) || 0;
    const next = Math.min(m.target, prev + (Number(inc) || 1));
    if (next !== prev) {
      dailyState.prog[id] = next;
      saveDailyState();
      refreshDailyBadge();
      if (next >= m.target && prev < m.target && !dailyState.claimed[id]) {
        toast('🎯 Misi Harian selesai: ' + m.title + '! Buka Event Harian untuk klaim.');
      }
    }
  };

  bDaily.onclick = window.__nbOpenDailyEvent;
  document.getElementById('nbDailyClose').onclick = () => dailyModal.classList.remove('open');
  dailyModal.addEventListener('click', e => { if (e.target === dailyModal) dailyModal.classList.remove('open'); });

  // Refresh badge secara ringan di tarotTick
  const _origRefreshHudButtons = refreshHudButtons;
  refreshHudButtons = function () {
    _origRefreshHudButtons();
    refreshDailyBadge();
  };

  requestAnimationFrame(tarotTick);
})();
