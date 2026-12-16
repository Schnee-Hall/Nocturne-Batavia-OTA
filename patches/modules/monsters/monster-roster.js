/* Module: monsters/monster-roster.js — Pusat data, folder monster, animasi halus (idle/jalan/stun), & OTA tambah/hapus monster dinamis */
(() => {
  'use strict';
  if (window.__nbMonsterRosterLoaded) return;
  window.__nbMonsterRosterLoaded = true;

  const NB = window.NB = window.NB || {};
  NB.fn = NB.fn || {};

  const CONFIG_URL = 'modules/monsters/monsters.json';

  // Fallback bawaan aman jika monsters.json gagal dimuat / offline
  const FALLBACK_WRAITH = {
    id: 'wraith',
    name: 'Hantu Kabut',
    url: 'models/monster_wraith.glb',
    scale: 1.05,
    yOff: 0.0,
    zOff: -0.25,
    anim: 'wraith',
    enabled: true
  };

  const DEFAULT_DEFS = {
    wraith: Object.assign({}, FALLBACK_WRAITH)
  };

  const DEFAULT_POOLS = {
    batavia: ['wraith'],
    forest:  ['wraith'],
    gamelan: ['wraith'],
    lonceng: ['wraith']
  };

  const activeDefs = {};
  const activePools = { batavia: [], forest: [], gamelan: [], lonceng: [] };
  const preloadedUrls = {};
  let lastOtaEventId = '';
  let lastBaseConfig = null;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothPulse(x) {
    // Gelombang halus berirama (tidak patah/kaku seperti floor/step kasar)
    const f = x - Math.floor(x);
    const s = f * f * (3 - 2 * f);
    return Math.floor(x) + s;
  }

  function sanitizeDef(key, raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || key || '').trim();
    const url = String(raw.url || '').trim();
    if (!id || !url || url.indexOf('..') !== -1) return null;
    if (id === '__proto__' || id === 'constructor' || id === 'prototype') return null;
    if (raw.enabled === false) return null;
    return {
      id: id,
      name: String(raw.name || id),
      url: url,
      scale: (typeof raw.scale === 'number' && Number.isFinite(raw.scale) && raw.scale > 0.1 && raw.scale < 5) ? raw.scale : 1.05,
      yOff: (typeof raw.yOff === 'number' && Number.isFinite(raw.yOff)) ? raw.yOff : 0.0,
      zOff: (typeof raw.zOff === 'number' && Number.isFinite(raw.zOff)) ? raw.zOff : -0.18,
      anim: String(raw.anim || 'wraith'),
      enabled: true
    };
  }

  function resetToDefaults() {
    Object.keys(activeDefs).forEach(k => delete activeDefs[k]);
    Object.keys(activePools).forEach(r => delete activePools[r]);
    Object.keys(DEFAULT_DEFS).forEach(k => {
      activeDefs[k] = Object.assign({}, DEFAULT_DEFS[k]);
    });
    Object.keys(DEFAULT_POOLS).forEach(r => {
      activePools[r] = DEFAULT_POOLS[r].slice();
    });
  }

  // Terapkan konfigurasi OTA (bisa tambah monster baru, ubah pool map, atau hapus/nonaktifkan monster!)
  function applyOtaMonsterConfig(cfg, isFullConfig) {
    if (!cfg || typeof cfg !== 'object') return false;

    if (isFullConfig) {
      resetToDefaults();
    }

    const addMap = cfg.defs || cfg.add;
    if (addMap && typeof addMap === 'object' && !Array.isArray(addMap)) {
      Object.keys(addMap).forEach(k => {
        const raw = addMap[k];
        if (!raw || raw.enabled === false) {
          delete activeDefs[k];
          return;
        }
        const clean = sanitizeDef(k, raw);
        if (clean) activeDefs[clean.id] = clean;
      });
    } else if (Array.isArray(addMap)) {
      for (let i = 0; i < addMap.length; i++) {
        const clean = sanitizeDef('', addMap[i]);
        if (clean) activeDefs[clean.id] = clean;
      }
    }

    const remList = Array.isArray(cfg.remove) ? cfg.remove : (Array.isArray(cfg.disabled) ? cfg.disabled : []);
    const remSet = {};
    for (let i = 0; i < remList.length; i++) {
      const id = String(remList[i] || '').trim();
      if (id) {
        remSet[id] = true;
        delete activeDefs[id];
      }
    }

    if (cfg.pools && typeof cfg.pools === 'object') {
      Object.keys(cfg.pools).forEach(realm => {
        if (realm === '__proto__' || realm === 'constructor' || realm === 'prototype') return;
        if (Array.isArray(cfg.pools[realm])) {
          activePools[realm] = cfg.pools[realm].map(x => String(x || '').trim()).filter(Boolean);
        }
      });
    }

    const validKeys = Object.keys(activeDefs);
    Object.keys(activePools).forEach(realm => {
      activePools[realm] = (activePools[realm] || []).filter(id => !remSet[id] && Object.prototype.hasOwnProperty.call(activeDefs, id));
      if (!activePools[realm].length) {
        activePools[realm] = validKeys.length ? [validKeys[0]] : ['wraith'];
      }
    });

    if (!Object.keys(activeDefs).length) {
      activeDefs.wraith = Object.assign({}, FALLBACK_WRAITH);
    }

    preloadMonsterRoster();
    return true;
  }

  function preloadMonsterRoster() {
    if (!window.NBGlbLoader || typeof window.NBGlbLoader.preload !== 'function') return;
    const keys = Object.keys(activeDefs);
    for (let i = 0; i < keys.length; i++) {
      const def = activeDefs[keys[i]];
      if (def && def.url && !preloadedUrls[def.url]) {
        preloadedUrls[def.url] = true;
        window.NBGlbLoader.preload(def.url).catch(function () {
          delete preloadedUrls[def.url];
        });
      }
    }
  }

  function restoreBaseRoster() {
    if (lastBaseConfig) {
      applyOtaMonsterConfig(lastBaseConfig, true);
    } else {
      resetToDefaults();
      preloadMonsterRoster();
    }
  }

  function syncLiveOtaEventMonsters() {
    const ev = window.__nbOtaEvent;
    const evId = (ev && ev.id) ? String(ev.id) : '';
    if (evId === lastOtaEventId) return;
    const prevId = lastOtaEventId;
    lastOtaEventId = evId;
    if (prevId) {
      restoreBaseRoster();
    }
    if (ev && ev.monsters && typeof ev.monsters === 'object') {
      applyOtaMonsterConfig(ev.monsters, false);
    }
  }

  function reloadMonsterRoster() {
    if (typeof fetch !== 'function') return Promise.resolve(false);
    return fetch(CONFIG_URL, { cache: 'no-store' })
      .then(res => {
        if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 0));
        return res.json();
      })
      .then(json => {
        lastBaseConfig = json;
        const ok = applyOtaMonsterConfig(json, true);
        lastOtaEventId = '';
        syncLiveOtaEventMonsters();
        return ok;
      })
      .catch(() => false);
  }

  function resolveCurrentRealm() {
    const r = window.__nbRealm;
    if (r === 'gamelan' || r === 'lonceng') return r;
    if (typeof MAP !== 'undefined' && MAP) return 'forest';
    return 'batavia';
  }

  function getMonsterSpec(index, realmOverride) {
    syncLiveOtaEventMonsters();
    const realm = (typeof realmOverride === 'string' && Object.prototype.hasOwnProperty.call(activePools, realmOverride))
      ? realmOverride
      : resolveCurrentRealm();
    const pool = (activePools[realm] && activePools[realm].length) ? activePools[realm] : ['wraith'];
    const safeIdx = (typeof index === 'number' && Number.isFinite(index) && index >= 0) ? Math.floor(index) : 0;
    const key = pool[safeIdx % pool.length];
    return (Object.prototype.hasOwnProperty.call(activeDefs, key) ? activeDefs[key] : null) || activeDefs.wraith || FALLBACK_WRAITH;
  }

  // Animasi halus berbasis kecepatan gerak nyata (transisi lembut idle <-> jalan <-> stun, tanpa patah/kaku)
  function animateMonsterSpec(spec, data, index, now, stunned, container) {
    if (!data || !data.root || !data.nodes) return;
    const nodes = data.nodes;
    const anim = (spec && spec.anim) ? spec.anim : 'wraith';
    const baseY = (spec && typeof spec.yOff === 'number' && Number.isFinite(spec.yOff)) ? spec.yOff : 0.0;
    const idx = (typeof index === 'number' && Number.isFinite(index)) ? index : 0;
    const safeNow = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();

    // Lacak kecepatan gerak nyata agar animasi diam (idle) dan berjalan/mengejar berbeda & menyatu mulus
    let st = data._nbAnimState;
    const hasPos = Boolean(container && container.position && Number.isFinite(container.position.x) && Number.isFinite(container.position.z));
    const cx = hasPos ? container.position.x : 0;
    const cz = hasPos ? container.position.z : 0;
    if (!st) {
      st = data._nbAnimState = {
        px: cx,
        pz: cz,
        lastNow: safeNow,
        moveBlend: 0,
        stunBlend: stunned ? 1 : 0,
        phase: idx * 1.7,
        idlePhase: idx * 1.3
      };
    }

    const dt = Math.min(0.08, Math.max(0.001, (safeNow - st.lastNow) * 0.001));
    st.lastNow = safeNow;

    let targetMove = 0;
    if (hasPos && !stunned) {
      const dist = Math.hypot(cx - st.px, cz - st.pz);
      st.px = cx;
      st.pz = cz;
      // Abaikan lonjakan teleport (> 4m per frame)
      if (dist < 4.0) {
        const speed = dist / dt;
        targetMove = Math.max(0, Math.min(1, (speed - 0.18) / 1.4));
      }
    } else if (hasPos) {
      st.px = cx;
      st.pz = cz;
    }

    const blendRate = 1 - Math.exp(-8.5 * dt);
    st.moveBlend = lerp(st.moveBlend, targetMove, blendRate);
    st.stunBlend = lerp(st.stunBlend, stunned ? 1 : 0, blendRate);

    const mv = st.moveBlend;
    const sb = st.stunBlend;

    // Akumulasi fase kontinu -> tidak pernah lompat/patah saat mulai jalan atau berhenti!
    st.idlePhase += dt * 1.9;
    st.phase += dt * (1.8 + 4.4 * mv);

    const ph = st.phase;
    const iph = st.idlePhase;
    const twitch = Math.sin(safeNow * 0.019 + idx * 3.1);
    const snap = (1 - sb) * (Math.abs(twitch) > 0.94 ? (twitch * 0.24) : 0);

    // Target pose: root (posisi Y & kemiringan badan utuh), Head, ArmL, ArmR
    let rootY = baseY;
    let rootRx = 0, rootRy = 0, rootRz = 0;
    let headRx = 0, headRy = 0, headRz = 0;
    let armLx = 0, armLz = 0, armRx = 0, armRz = 0;

    if (anim === 'pocong') {
      // Idle: goyang lembut menjaga keseimbangan & napas; Jalan: lompatan parabolik halus + condong depan saat tolakan
      const hopWave = Math.max(0, Math.sin(ph * 1.15));
      const hopCurve = Math.pow(hopWave, 1.35);
      const hopLift = hopCurve * 0.30 * mv;
      const idleBreath = Math.sin(iph) * 0.025 * (1 - mv);
      rootY = baseY + hopLift + idleBreath;
      rootRx = (0.04 + 0.16 * mv * Math.cos(ph * 1.15)) * (1 - sb);
      rootRz = lerp(Math.sin(iph * 0.8) * 0.05, Math.sin(ph * 0.575) * 0.10, mv);
      rootRy = Math.sin(iph * 0.6) * 0.04;
      headRx = -rootRx * 0.55 + Math.sin(iph * 1.1) * 0.04;
      headRz = Math.sin(iph * 0.9) * 0.07 + snap * 0.6;
      headRy = Math.sin(iph * 0.55) * 0.10 + snap * 0.4;
      armLx = 0.02; armRx = 0.02;
      armLz = 0.0; armRz = 0.0;
    } else if (anim === 'kuntilanak') {
      // Melayang tinggi organik; saat mengejar condong ke depan & tangan terulur bergelombang
      rootY = baseY + Math.sin(iph * 0.95) * lerp(0.14, 0.20, mv);
      rootRx = lerp(0.03, 0.17, mv) + Math.sin(ph * 0.8) * 0.03 * mv;
      rootRz = Math.sin(iph * 0.65) * lerp(0.05, 0.08, mv);
      rootRy = Math.sin(iph * 0.5) * 0.06;
      armLx = lerp(-0.18, -0.58, mv) + Math.sin(ph * 1.05) * lerp(0.06, 0.16, mv);
      armRx = lerp(-0.18, -0.58, mv) - Math.sin(ph * 1.05 + 0.4) * lerp(0.06, 0.16, mv);
      armLz = lerp(0.08, 0.15, mv) + Math.sin(iph * 0.9) * 0.04;
      armRz = -lerp(0.08, 0.15, mv) - Math.sin(iph * 0.9 + 0.5) * 0.04;
      headRx = -rootRx * 0.5 + Math.sin(iph) * 0.05;
      headRz = 0.14 + Math.sin(iph * 0.9) * 0.10 + snap;
      headRy = Math.sin(iph * 0.7) * 0.16;
    } else if (anim === 'wayang') {
      // Gerakan berirama dalang yang halus (smoothPulse) — tetap khas wayang tapi tidak patah/kaku
      const wPh = lerp(ph * 0.9, smoothPulse(ph * 0.9), mv);
      rootY = baseY + Math.sin(wPh * 1.2) * lerp(0.05, 0.12, mv);
      rootRx = lerp(0.02, 0.10, mv);
      rootRy = Math.sin(wPh * 0.85) * lerp(0.06, 0.14, mv);
      rootRz = Math.sin(wPh * 0.7) * lerp(0.03, 0.06, mv);
      armLx = lerp(-0.16, -0.40, mv) + Math.sin(wPh * 1.35) * lerp(0.08, 0.34, mv);
      armRx = lerp(-0.16, -0.40, mv) - Math.sin(wPh * 1.35) * lerp(0.08, 0.34, mv);
      armLz = lerp(0.14, 0.24, mv) + Math.cos(wPh * 1.35) * 0.06;
      armRz = -lerp(0.14, 0.24, mv) - Math.cos(wPh * 1.35) * 0.06;
      headRy = Math.sin(wPh * 0.95) * lerp(0.12, 0.22, mv);
      headRz = Math.sin(wPh * 0.6) * 0.06 + snap;
    } else if (anim === 'clockwork') {
      // Mekanis halus berdetak lembut (smoothPulse) agar terasa hidup & tidak kaku
      const cPh = lerp(ph * 1.05, smoothPulse(ph * 1.05), mv);
      rootY = baseY + Math.abs(Math.sin(cPh * 1.1)) * 0.06 * mv + Math.sin(iph * 1.5) * 0.015 * (1 - mv);
      rootRx = lerp(0.02, 0.11, mv);
      rootRy = Math.sin(cPh * 0.8) * 0.07 * mv;
      rootRz = Math.sin(cPh * 1.1) * 0.05 * mv;
      armLx = lerp(-0.14, -0.34, mv) + Math.sin(cPh * 1.25) * lerp(0.05, 0.30, mv);
      armRx = lerp(-0.14, -0.34, mv) - Math.sin(cPh * 1.25) * lerp(0.05, 0.30, mv);
      armLz = 0.08;
      armRz = -0.08;
      headRz = Math.sin(cPh * 0.75) * lerp(0.08, 0.15, mv) + snap * 0.5;
      headRy = Math.sin(iph * 0.6) * 0.10 + snap * 0.4;
    } else if (anim === 'genderuwo') {
      // Langkah berat menghentak dengan ayunan bahu & berat badan alami; diam bernapas berat
      const stride = Math.sin(ph * 1.05);
      rootY = baseY + Math.abs(stride) * 0.09 * mv + Math.sin(iph * 1.2) * 0.02 * (1 - mv);
      rootRx = lerp(0.08, 0.16, mv) + Math.sin(iph * 1.2) * 0.03 * (1 - mv);
      rootRy = stride * 0.11 * mv;
      rootRz = stride * lerp(0.03, 0.08, mv);
      armLx = lerp(-0.10, -0.26, mv) + stride * lerp(0.05, 0.36, mv);
      armRx = lerp(-0.10, -0.26, mv) - stride * lerp(0.05, 0.36, mv);
      armLz = lerp(0.10, 0.16, mv);
      armRz = -lerp(0.10, 0.16, mv);
      headRx = -rootRx * 0.5;
      headRy = Math.sin(iph * 0.65) * 0.14 - rootRy * 0.5;
      headRz = Math.sin(iph * 0.8) * 0.05;
    } else {
      // Default wraith: meluncur halus saat mengejar, melayang tenang saat diam
      rootY = baseY + Math.sin(iph * 1.05) * lerp(0.08, 0.13, mv);
      rootRx = lerp(0.03, 0.14, mv);
      rootRy = Math.sin(ph * 0.85) * 0.07 * mv;
      rootRz = Math.sin(ph * 0.85) * lerp(0.03, 0.06, mv);
      armLx = lerp(-0.14, -0.34, mv) + Math.sin(ph * 1.25) * lerp(0.06, 0.28, mv);
      armRx = lerp(-0.14, -0.34, mv) - Math.sin(ph * 1.25) * lerp(0.06, 0.28, mv);
      armLz = lerp(0.07, 0.12, mv);
      armRz = -lerp(0.07, 0.12, mv);
      headRx = -rootRx * 0.45;
      headRz = Math.sin(iph * 1.1) * 0.08 + snap;
      headRy = Math.sin(iph * 0.6) * 0.10 + snap * 0.5;
    }

    // Campurkan pose STUN secara halus (tidak kaku/mendadak)
    if (sb > 0.001) {
      const shiver = Math.sin(safeNow * 0.032 + idx * 2.3) * 0.05 * sb;
      rootRx = lerp(rootRx, -0.14, sb);
      rootRz = lerp(rootRz, 0.10 + shiver, sb);
      headRx = lerp(headRx, 0.24, sb);
      headRz = lerp(headRz, 0.32 + shiver, sb);
      armLx = lerp(armLx, 0.38 + shiver, sb);
      armRx = lerp(armRx, 0.38 - shiver, sb);
    }

    if (data.root.position) data.root.position.y = rootY;
    if (data.root.rotation) {
      data.root.rotation.x = rootRx;
      data.root.rotation.y = rootRy;
      data.root.rotation.z = rootRz;
    }

    if (nodes.Head && nodes.Head.rotation) {
      nodes.Head.rotation.x = headRx;
      nodes.Head.rotation.y = headRy;
      nodes.Head.rotation.z = headRz;
    }
    if (nodes.ArmL && nodes.ArmL.rotation) {
      nodes.ArmL.rotation.x = armLx;
      nodes.ArmL.rotation.z = armLz;
    }
    if (nodes.ArmR && nodes.ArmR.rotation) {
      nodes.ArmR.rotation.x = armRx;
      nodes.ArmR.rotation.z = armRz;
    }
  }

  // Inisialisasi bawaan + otomatis baca modules/monsters/monsters.json (termasuk hasil OTA overlay!)
  resetToDefaults();
  reloadMonsterRoster();

  NB.fn.getMonsterSpec = getMonsterSpec;
  NB.fn.preloadMonsterRoster = preloadMonsterRoster;
  NB.fn.animateMonsterSpec = animateMonsterSpec;
  NB.fn.applyOtaMonsterConfig = applyOtaMonsterConfig;
  NB.fn.reloadMonsterRoster = reloadMonsterRoster;
  NB.MONSTER_ROSTER = {
    configUrl: CONFIG_URL,
    defs: activeDefs,
    pools: activePools
  };
})();
