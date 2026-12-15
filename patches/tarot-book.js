/* Nocturne Batavia — Buku Kartu Tarot Limited (10% Drop Kill, Permanen Selama Belum Dipakai), Tangan Bergantian, Animasi Lempar, & Hologram Perisai */
(() => {
  'use strict';

  const MAX_SLOTS = 14;
  const DROP_CHANCE = 0.10; // 10% peluang drop saat membunuh musuh/bos
  const VAULT_KEY = 'nb_tarot_vault_v1';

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

  function saveVaultBackup(arr) {
    try {
      const clean = new Array(MAX_SLOTS).fill(null);
      for (let i = 0; i < MAX_SLOTS; i++) {
        clean[i] = (arr && arr[i] && CARD_DEFS[arr[i]]) ? arr[i] : null;
      }
      try { localStorage.setItem(VAULT_KEY, JSON.stringify(clean)); } catch (e) {}
    } catch (e) {}
  }

  function ensureBookData() {
    if (typeof SV === 'undefined' || !SV) return null;
    if (!Array.isArray(SV.tb)) {
      // Pulihkan dari brankas permanen jika ada; jika save baru, mulai 0/8 (tanpa kartu gratis)
      const backup = readVaultBackup();
      SV.tb = backup ? backup.slice() : new Array(MAX_SLOTS).fill(null);
      saveVaultBackup(SV.tb);
      if (typeof window.persist === 'function') window.persist(false);
    } else {
      if (SV.tb.length < MAX_SLOTS) {
        while (SV.tb.length < MAX_SLOTS) SV.tb.push(null);
      }
      // Jika SV.tb kosong tapi brankas permanen masih punya kartu belum terpakai, pulihkan otomatis
      const hasAnyInSv = SV.tb.some(k => k && CARD_DEFS[k]);
      if (!hasAnyInSv) {
        const backup = readVaultBackup();
        if (backup && backup.some(k => k && CARD_DEFS[k])) {
          for (let i = 0; i < MAX_SLOTS; i++) SV.tb[i] = backup[i];
          if (typeof window.persist === 'function') window.persist(false);
        }
      }
    }
    return SV.tb;
  }

  function countBookCards() {
    const arr = ensureBookData();
    if (!arr) return 0;
    let c = 0;
    for (let i = 0; i < MAX_SLOTS; i++) if (arr[i] && CARD_DEFS[arr[i]]) c++;
    return c;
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

  function storeCardInBook(key) {
    const arr = ensureBookData();
    if (!arr || !CARD_DEFS[key]) return false;
    for (let i = 0; i < MAX_SLOTS; i++) {
      if (!arr[i]) {
        arr[i] = key;
        if (getActiveSlot() < 0) tb.selSlot = i;
        saveVaultBackup(arr);
        if (typeof window.persist === 'function') window.persist(false);
        return true;
      }
    }
    return false;
  }

  function cycleSelectedCard() {
    const arr = ensureBookData();
    if (!arr) return;
    const filled = [];
    for (let i = 0; i < MAX_SLOTS; i++) {
      if (arr[i] && CARD_DEFS[arr[i]]) filled.push(i);
    }
    if (!filled.length) {
      toast('Buku Tarot kosong! Kalahkan musuh/bos untuk peluang drop 10% Kartu Limited.');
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
        for (let k = 0; k < diff; k++) rollRareTarotDrop('Bos Domain');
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
      if (isBook) {
        zAL.visible = vis;
      } else {
        const casting = (typeof mgCastT === 'number' && mgCastT > 0);
        zAL.visible = vis && casting;
      }
    }
  }

  function setHoldMode(mode, notify) {
    const next = mode === 'book' ? 'book' : 'weapon';
    const changed = tb.holdMode !== next;
    tb.holdMode = next;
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
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!tb.audioCtx) tb.audioCtx = new AC();
      if (tb.audioCtx.state === 'suspended') tb.audioCtx.resume();
      const now = tb.audioCtx.currentTime;
      const osc = tb.audioCtx.createOscillator();
      const g = tb.audioCtx.createGain();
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
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      } else {
        osc.type = type === 'tower' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(type === 'sun' ? 520 : 280, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.36);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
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

    const rMat = new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.85, 24), rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.18, z);
    scene.add(ring);
    tb.fx.push({ mesh: ring, mat: rMat, vx: 0, vy: 0, vz: 0, life: 0.55, maxLife: 0.55, grow: 14, ring: true });

    const pMat = new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.72 });
    const isSphere = def.coreShape === 'sphere';
    const coreGeo = isSphere ? new THREE.SphereGeometry(0.9, 12, 10) : new THREE.CylinderGeometry(0.35, 0.85, 6.5, 12);
    const core = new THREE.Mesh(coreGeo, pMat);
    core.position.set(x, y + (isSphere ? 1.1 : 3.2), z);
    scene.add(core);
    tb.fx.push({ mesh: core, mat: pMat, vx: 0, vy: 0, vz: 0, life: 0.48, maxLife: 0.48, grow: isSphere ? 5.5 : 2.2, ring: false });

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 4.5 + Math.random() * 5.5;
      const m = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? def.hex : 0xfff5d6, transparent: true, opacity: 0.95 });
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), m);
      sp.position.set(x, y + 1.0, z);
      scene.add(sp);
      tb.fx.push({
        mesh: sp, mat: m,
        vx: Math.cos(ang) * spd,
        vy: 2.5 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        life: 0.52, maxLife: 0.52, grow: 0, ring: false
      });
    }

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
            w.m.position.x += (x - w.m.position.x) * pullAmt;
            w.m.position.z += (z - w.m.position.z) * pullAmt;
          }
          if (typeof w.hp === 'number') {
            w.hp = Math.max(0, w.hp - (def.wDmg || 8));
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
        boss.hp = Math.max(0, boss.hp - (def.bDmg || 10));
        const bb = document.getElementById('bb');
        if (bb && bb.firstChild && boss.mhp > 0) bb.firstChild.style.width = (boss.hp / boss.mhp * 100) + '%';
        if (boss.hp <= 0 && typeof end === 'function') {
          if (typeof scene !== 'undefined') scene.remove(boss.m);
          if (typeof disp === 'function') disp(boss.m);
          boss = null;
          if (typeof gain === 'function') gain((typeof MAP !== 'undefined' && MAP) ? 200 : 120, (typeof MAP !== 'undefined' && MAP) ? 1 : 0, (typeof MAP !== 'undefined' && MAP) ? 2 : 1);
          end(true);
        }
      }
    }

    if (disruptAmt > 0 && typeof window.__nbDisruptAi === 'function') {
      window.__nbDisruptAi(disruptAmt);
    }
    if (healAmt > 0 && typeof hp !== 'undefined' && typeof MH === 'function') {
      hp = Math.min(MH(), hp + healAmt);
      if (typeof hud === 'function') hud();
    }

    toast(def.arcana + ' ' + def.name + ' meledak!' + (hits > 0 ? ' (' + hits + ' musuh terkena)' : '') + (healAmt > 0 ? ' +' + healAmt + ' HP' : ''));
  }

  function disposeMeshSafe(obj) {
    if (!obj) return;
    if (obj.parent) obj.parent.remove(obj);
    if (obj.userData && obj.userData.isGlbCard) return;
    if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.shared)) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach(m => { if (m && !(m.userData && m.userData.shared)) m.dispose(); });
      } else if (!(obj.material.userData && obj.material.userData.shared)) {
        obj.material.dispose();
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

  function launchTarotProjectile(key) {
    if (typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof P === 'undefined' || !P) return;
    const def = CARD_DEFS[key] || CARD_DEFS.tower;
    if (!tb.coverTex) tb.coverTex = new THREE.TextureLoader().load('tarot-book.png');

    const yAng = typeof yaw !== 'undefined' ? yaw : P.rotation.y;
    const dx = -Math.sin(yAng);
    const dz = -Math.cos(yAng);

    const card = makeGlbCardInstance(def, 4.4, false) || new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.04, 0.52),
      [
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ map: tb.coverTex }),
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ color: def.hex }),
        new THREE.MeshBasicMaterial({ color: def.hex })
      ]
    );
    card.position.set(P.position.x + dx * 0.95, P.position.y + 1.38, P.position.z + dz * 0.95);
    scene.add(card);

    playTarotSfx('throw');
    tb.projectiles.push({
      mesh: card,
      key,
      vx: dx * 24,
      vz: dz * 24,
      life: 1.05
    });
  }

  function tickThrowAnim(dt) {
    const a = tb.throwAnim;
    if (!a) return;
    const DRAW_DUR = 0.20;
    const FLICK_DUR = 0.18;
    a.elapsed += dt;

    if (tb.holdMode !== 'book') {
      if (!a.launched) {
        a.launched = true;
        launchTarotProjectile(a.key);
      }
      disposeMeshSafe(a.tpCard);
      disposeMeshSafe(a.fpCard);
      resetBookPose();
      tb.throwAnim = null;
      return;
    }

    if (a.elapsed < DRAW_DUR) {
      const u = a.elapsed / DRAW_DUR;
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
        a.tpCard.position.set(0.05 * p, 0.04 + 0.38 * p, 0.045 + 0.08 * p);
        a.tpCard.rotation.set(0.32 * p, 0.72 * p, -0.24 * p);
      }
      if (a.fpCard) {
        a.fpCard.position.set(0.03 * p, 0.02 + 0.20 * p, 0.025 + 0.04 * p);
        a.fpCard.rotation.set(0.35 * p, 0.62 * p, -0.22 * p);
      }
      return;
    }

    if (!a.launched) {
      a.launched = true;
      disposeMeshSafe(a.tpCard);
      disposeMeshSafe(a.fpCard);
      a.tpCard = null;
      a.fpCard = null;
      launchTarotProjectile(a.key);
    }

    const t2 = (a.elapsed - DRAW_DUR) / FLICK_DUR;
    if (t2 < 1) {
      const flick = Math.sin(t2 * Math.PI);
      const back = 1 - t2;
      if (tb.bookMesh) {
        tb.bookMesh.position.set(-0.02, -0.36 + 0.13 * back, 0.15 + 0.14 * back + 0.16 * flick);
        tb.bookMesh.rotation.set(0.32 - 0.44 * back + 0.52 * flick, 0.38 - 0.22 * back, -0.18 + 0.12 * back);
      }
      if (tb.fpBook) {
        tb.fpBook.position.set(-0.075 + 0.05 * back, -0.025 + 0.045 * back - 0.02 * flick, -0.24 + 0.03 * back - 0.08 * flick);
        tb.fpBook.rotation.set(-0.22 - 0.36 * back - 0.48 * flick, 0.45 - 0.26 * back, 0.12 - 0.16 * back);
      }
    } else {
      resetBookPose();
      tb.throwAnim = null;
    }
  }

  function throwEquippedCard() {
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
      toast('Buku Tarot kosong! Kalahkan musuh/bos untuk peluang drop 10% Kartu Limited.');
      return;
    }

    const arr = ensureBookData();
    const key = arr[slot];
    const def = CARD_DEFS[key];
    // Hanya hilang saat benar-benar dipakai (dilempar)!
    arr[slot] = null;
    saveVaultBackup(arr);
    if (typeof window.persist === 'function') window.persist(false);
    refreshHudButtons();
    if (tb.open) renderBookModal();

    if (typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof P === 'undefined' || !P) return;
    if (!tb.coverTex) tb.coverTex = new THREE.TextureLoader().load('tarot-book.png');

    if (tb.throwAnim) {
      disposeMeshSafe(tb.throwAnim.tpCard);
      disposeMeshSafe(tb.throwAnim.fpCard);
      resetBookPose();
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

    playTarotSfx('draw');
    tb.throwAnim = { key, elapsed: 0, launched: false, tpCard, fpCard };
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
          <h2>Buku Kartu Tarot <span class="tbBadge tbRare">LIMITED • 10% Drop</span></h2>
          <div class="tbSub">Kartu <b>tersimpan permanen</b> dan tidak akan hilang selama belum dipakai. Hanya bisa diperoleh dari kill musuh/bos dengan peluang <b>10%</b>.</div>
        </div>
      </div>
      <div class="tbPages">
        <div class="tbPage">
          <h3><span>Brankas Kartu Limited</span><span id="tbCount" class="tbBadge">0/8</span></h3>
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
    if (e.code === 'KeyT') throwEquippedCard();
    if (e.code === 'KeyY') cycleSelectedCard();
    if (e.code === 'KeyK') { if (tb.open) closeBook(); else openBook(); }
  });

  function renderBookModal() {
    const arr = ensureBookData() || [];
    const active = getActiveSlot();
    const total = countBookCards();
    document.getElementById('tbCount').textContent = total + '/' + MAX_SLOTS;

    const grid = document.getElementById('tbGrid');
    grid.innerHTML = arr.map((key, idx) => {
      const def = key && CARD_DEFS[key];
      if (!def) {
        return `<div class="tbSlot empty">Slot ${idx + 1}<br>Kosong</div>`;
      }
      const isSel = idx === active;
      const thumb = getCardThumbUrl(def);
      return `<div class="tbSlot ${isSel ? 'active' : ''}" data-slot="${idx}">
        <div class="tbSlotRow">
          <img class="tbThumb" src="${thumb}" alt="${def.name}">
          <div style="flex:1;min-width:0">
            <div class="tbSlotTop" style="color:${def.color}">
              <span>${def.arcana} ${def.name}</span>
              <span class="tbBadge">${isSel ? 'Siap' : '1x'}</span>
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
            <div style="font-weight:700;font-size:13px;color:${activeDef.color};margin-bottom:3px">${activeDef.arcana} ${activeDef.name} <span class="tbBadge tbRare">Limited 1x</span></div>
            <div class="tbSub">${activeDef.desc}</div>
          </div>
        </div>
      `;
    } else {
      detail.innerHTML = `
        <div style="font-weight:700;font-size:12.5px;color:#cfc2a4;margin-bottom:3px">Belum Ada Kartu Limited</div>
        <div class="tbSub">Kalahkan hantu atau bos untuk peluang drop <b>10%</b>. Kartu yang sudah didapat tersimpan permanen sampai dipakai.</div>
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
    const tHtml = activeDef
      ? `<span style="color:${activeDef.color}">${lockPrefix}${activeDef.short}</span><small style="font-size:9.5px;color:#efe3c6">${total}x</small>`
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
      if (arr.indexOf(key) !== -1) continue; // sudah punya kartu ini
      if (storeCardInBook(key)) added++;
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
    // 2. Animasi tangan menarik & melempar Kartu Tarot dari Buku!
    if (tb.throwAnim) {
      const a = tb.throwAnim;
      const total = 0.38;
      const u = Math.min(1, a.elapsed / total);
      const drawP = u < 0.52 ? Math.sin((u / 0.52) * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.52) / 0.48);
      const flick = u >= 0.52 ? Math.sin(((u - 0.52) / 0.48) * Math.PI) : 0;
      if (armLNode && armLNode.rotation) {
        armLNode.rotation.x = armLNode.rotation.x * (1 - drawP) + (-0.95 - flick * 0.45) * drawP;
      }
      if (armRNode && armRNode.rotation) {
        armRNode.rotation.x = armRNode.rotation.x * (1 - drawP) + (-1.10 + flick * 0.72) * drawP;
      }
      return true;
    }
    return false;
  };

  function tarotTick(now) {
    preloadCardGlbs();
  requestAnimationFrame(tarotTick);
    if (window.__nbSoloPaused) { lastT = now; return; }
    if (now < lastT) lastT = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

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

    // 1. Gerakan proyektil kartu yang dilempar
    for (let i = tb.projectiles.length - 1; i >= 0; i--) {
      const pr = tb.projectiles[i];
      pr.life -= dt;
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.z += pr.vz * dt;
      pr.mesh.rotation.y += dt * 22;

      let hit = pr.life <= 0 || (st === 'play' && typeof mBlk === 'function' && mBlk(pr.mesh.position.x, pr.mesh.position.z));
      if (!hit && typeof wr !== 'undefined' && Array.isArray(wr)) {
        for (let j = 0; j < wr.length; j++) {
          const w = wr[j];
          if (!w || !w.m || w.deadT > 0) continue;
          if (Math.hypot(w.m.position.x - pr.mesh.position.x, w.m.position.z - pr.mesh.position.z) < 1.9) {
            hit = true; break;
          }
        }
      }
      if (!hit && st === 'dom' && typeof dm !== 'undefined' && dm && dm.b && dm.b.m && dm.b.hp > 0) {
        if (Math.hypot(dm.b.m.position.x - pr.mesh.position.x, dm.b.m.position.z - pr.mesh.position.z) < 3.4) {
          hit = true;
        }
      }
      if (!hit && typeof boss !== 'undefined' && boss && boss.m && boss.hp > 0) {
        if (Math.hypot(boss.m.position.x - pr.mesh.position.x, boss.m.position.z - pr.mesh.position.z) < 2.8) {
          hit = true;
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

    // 2. Animasi & cleanup efek ledakan 3D
    for (let i = tb.fx.length - 1; i >= 0; i--) {
      const f = tb.fx[i];
      f.life -= dt;
      if (f.life <= 0) {
        if (typeof scene !== 'undefined') scene.remove(f.mesh);
        f.mesh.geometry.dispose();
        f.mat.dispose();
        tb.fx.splice(i, 1);
      } else {
        const p = f.life / f.maxLife;
        f.mat.opacity = p * 0.9;
        if (f.grow > 0) {
          const s = 1 + (1 - p) * f.grow;
          if (f.ring) f.mesh.scale.set(s, s, 1);
          else f.mesh.scale.set(s, 1 + (1 - p) * 0.5, s);
        } else {
          f.mesh.position.x += f.vx * dt;
          f.mesh.position.y += f.vy * dt;
          f.mesh.position.z += f.vz * dt;
          f.vy -= 12 * dt;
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
    const active = typeof mgShieldT === 'number' && mgShieldT > 0;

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

  requestAnimationFrame(tarotTick);
})();
