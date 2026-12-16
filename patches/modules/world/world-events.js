/* Module: world/world-events.js — Event Dunia Dinamis (Bulan Merah, Badai Petir, Kabut Pekat, Gerhana Perak) + Fisika Hujan/Bara/Meteor */
(() => {
  'use strict';
  if (window.__nbWorldEventsLoaded) return;
  window.__nbWorldEventsLoaded = true;
  const NB = window.NB = window.NB || {};
  NB.fn = NB.fn || {};
  const G = NB.G = NB.G || {};

  const EVENTS = {
    blood_moon: {
      id: 'blood_moon',
      nameId: '🩸 Bulan Merah',
      nameEn: '🩸 Blood Moon',
      descId: 'Langit memerah! Energi gelap bangkit — Bonus EXP +35%',
      descEn: 'The sky bleeds crimson! Dark energy rises — +35% EXP Bonus',
      duration: 95,
      wind: 2.6,
      moonHex: 0xff2244,
      haloHex: 0xdc2626,
      halo2Hex: 0x991b1b,
      sunHex: 0xff7b89,
      sunInt: 1.38,
      hemiSky: 0x9e3044,
      hemiGnd: 0x26080d,
      fogHex: 0x1e080e,
      fogDensity: 0.022,
      skyColors: ['#160208', '#3d0914', '#5c111e'],
      particleMode: 'embers',
      lightning: true
    },
    thunderstorm: {
      id: 'thunderstorm',
      nameId: '⛈️ Badai Petir Batavia',
      nameEn: '⛈️ Batavia Thunderstorm',
      descId: 'Hujan deras & angin kencang menerjang — kilat menyambar langit!',
      descEn: 'Torrential rain & fierce wind strike — lightning tears the sky!',
      duration: 85,
      wind: 5.2,
      moonHex: 0x94a3b8,
      haloHex: 0x475569,
      halo2Hex: 0x334155,
      sunHex: 0xb8d4f0,
      sunInt: 0.88,
      hemiSky: 0x475e78,
      hemiGnd: 0x101822,
      fogHex: 0x0d1520,
      fogDensity: 0.026,
      skyColors: ['#060b14', '#142033', '#233247'],
      particleMode: 'rain',
      lightning: true
    },
    thick_fog: {
      id: 'thick_fog',
      nameId: '🌫️ Kabut Pekat Tengah Malam',
      nameEn: '🌫️ Midnight Thick Fog',
      descId: 'Kabut putih tebal menyelimuti tanah — andalkan cahaya lenteramu.',
      descEn: 'Dense silver mist blankets the ground — rely on your lantern.',
      duration: 80,
      wind: 0.9,
      moonHex: 0xe2e8f0,
      haloHex: 0x94a3b8,
      halo2Hex: 0x64748b,
      sunHex: 0xcbd5e1,
      sunInt: 0.72,
      hemiSky: 0x7c8ea3,
      hemiGnd: 0x1a222b,
      fogHex: 0x1b2633,
      fogDensity: 0.036,
      skyColors: ['#0f1722', '#263445', '#3d4f63'],
      particleMode: 'mist_spores',
      lightning: false
    },
    silver_eclipse: {
      id: 'silver_eclipse',
      nameId: '✨ Gerhana Perak & Meteor',
      nameEn: '✨ Silver Eclipse & Meteors',
      descId: 'Hujan bintang melintas di langit malam — stamina pulih lebih cepat.',
      descEn: 'Shooting stars streak across the night sky — faster stamina recovery.',
      duration: 90,
      wind: 1.1,
      moonHex: 0xf8fafc,
      haloHex: 0x38bdf8,
      halo2Hex: 0x818cf8,
      sunHex: 0xe0f2fe,
      sunInt: 1.25,
      hemiSky: 0x7da4e0,
      hemiGnd: 0x151829,
      fogHex: 0x0c1124,
      fogDensity: 0.016,
      skyColors: ['#040714', '#0f1b3d', '#1c2b52'],
      particleMode: 'meteors',
      lightning: false
    }
  };

  const EVENT_ORDER = ['blood_moon', 'thunderstorm', 'thick_fog', 'silver_eclipse'];

  let inited = false;
  let evRoot = null;
  let rainLines = null, rainGeo = null, rainPos = null;
  let emberPts = null, emberGeo = null, emberPos = null, emberVel = null;
  let meteorLines = null, meteorGeo = null, meteorPos = null, meteorData = [];
  let boltLight = null;
  let bannerEl = null;

  let activeEvent = null;
  let eventTimer = 0;
  let nextEventCountdown = 28; // Event pertama (Bulan Merah) muncul 28 detik setelah masuk map!
  let eventCursor = 0;
  let nextBoltAt = 0;
  let boltPhase = 0;
  let savedFogHex = null, savedFogDensity = null;

  const _isMobEv = (typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '')) || (typeof window !== 'undefined' && window.innerWidth <= 960);
  const RAIN_COUNT = _isMobEv ? 120 : 240;
  const EMBER_COUNT = _isMobEv ? 48 : 100;
  const METEOR_COUNT = _isMobEv ? 5 : 8;

  function ensureBanner() {
    if (typeof document === 'undefined' || !document.body || bannerEl) return;
    bannerEl = document.createElement('div');
    bannerEl.id = 'nbEventBanner';
    bannerEl.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:14px;border:1px solid rgba(255,90,110,0.65);background:rgba(16,8,14,0.82);color:#fecdd3;font:inherit;font-size:11.5px;font-weight:700;letter-spacing:.03em;pointer-events:none;z-index:8;display:none;white-space:nowrap;text-shadow:0 1px 3px #000;';
    document.body.appendChild(bannerEl);
  }

  function playThunderAudio(distMeters) {
    if ((typeof document !== 'undefined' && document.hidden) || (typeof zPaused !== 'undefined' && zPaused) || window.__nbSoloPaused || window.__nbCfgOpen) return;
    if (typeof state !== 'undefined' && state !== 'play') return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = window.__nbSfxCtx || (window.__nbSfxCtx = new AC());
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const dur = 1.65;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.pow(1 - i / data.length, 1.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = Math.max(95, 220 - (distMeters || 300) * 0.18);
      const gain = ctx.createGain();
      gain.gain.value = Math.max(0.08, Math.min(0.28, 95 / Math.max(150, distMeters || 300)));
      src.connect(filt); filt.connect(gain); gain.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  function initWorldEvents() {
    if (inited || typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
    inited = true;
    ensureBanner();

    evRoot = new THREE.Group();
    evRoot.name = 'NBWorldEventsRoot';
    scene.add(evRoot);

    // 1. 3D Slanted Rain Streaks (dipengaruhi gravitasi 9.81 m/s^2 + NB.Physics.wind!)
    rainPos = new Float32Array(RAIN_COUNT * 2 * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 44;
      rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx; rainPos[i * 6 + 4] = ry - 0.85; rainPos[i * 6 + 5] = rz;
    }
    rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.48 });
    rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    rainLines.frustumCulled = false;
    evRoot.add(rainLines);

    // 2. Crimson Blood-Moon Embers / Fog Spores
    emberPos = new Float32Array(EMBER_COUNT * 3);
    emberVel = new Float32Array(EMBER_COUNT * 3);
    for (let i = 0; i < EMBER_COUNT; i++) {
      emberPos[i * 3] = (Math.random() - 0.5) * 46;
      emberPos[i * 3 + 1] = 0.5 + Math.random() * 14;
      emberPos[i * 3 + 2] = (Math.random() - 0.5) * 46;
      emberVel[i * 3] = (Math.random() - 0.5) * 0.6;
      emberVel[i * 3 + 1] = 0.6 + Math.random() * 1.4;
      emberVel[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    }
    emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const emberMat = new THREE.PointsMaterial({
      color: 0xff4d6d, size: 0.55, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    emberPts = new THREE.Points(emberGeo, emberMat);
    emberPts.visible = false;
    emberPts.frustumCulled = false;
    evRoot.add(emberPts);

    // 3. Shooting Stars / Meteors (Gerhana Perak)
    meteorPos = new Float32Array(METEOR_COUNT * 2 * 3);
    meteorData = [];
    for (let i = 0; i < METEOR_COUNT; i++) {
      meteorData.push({
        x: (Math.random() - 0.5) * 140,
        y: 38 + Math.random() * 28,
        z: (Math.random() - 0.5) * 140,
        vx: -26 - Math.random() * 18,
        vy: -9 - Math.random() * 6,
        vz: 14 + Math.random() * 12
      });
    }
    meteorGeo = new THREE.BufferGeometry();
    meteorGeo.setAttribute('position', new THREE.BufferAttribute(meteorPos, 3));
    const meteorMat = new THREE.LineBasicMaterial({
      color: 0xe0f2fe, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending
    });
    meteorLines = new THREE.LineSegments(meteorGeo, meteorMat);
    meteorLines.visible = false;
    meteorLines.frustumCulled = false;
    evRoot.add(meteorLines);

    // 4. Lightning Flash (pakai overlay CSS ringan tanpa tambah/toggle DirectionalLight agar 0% shader recompile & 0 kedip!)
    boltLight = null;
  }

  function applyEventAtmosphere(ev) {
    if (!ev) return;
    if (NB.fn.setWindProfile) NB.fn.setWindProfile(ev.wind, ev.id === 'thunderstorm' ? 0.65 : 0.35);

    if (G.moonCore && G.moonCore.material && G.moonCore.material.color) {
      G.moonCore.material.color.setHex(ev.moonHex);
      const ms = ev.id === 'blood_moon' ? 1.55 : (ev.id === 'silver_eclipse' ? 1.38 : 1.05);
      G.moonCore.scale.set(ms, ms, 1);
    }
    if (G.moonHalo && G.moonHalo.material && G.moonHalo.material.color) {
      G.moonHalo.material.color.setHex(ev.haloHex);
      G.moonHalo.material.opacity = ev.id === 'blood_moon' ? 0.82 : 0.55;
    }
    if (G.moonHalo2 && G.moonHalo2.material && G.moonHalo2.material.color) {
      G.moonHalo2.material.color.setHex(ev.halo2Hex);
      G.moonHalo2.visible = true;
    }
    if (G.nbSunL && G.nbSunL.color) {
      G.nbSunL.color.setHex(ev.sunHex);
      G.nbSunL.intensity = ev.sunInt;
    }
    if (G.nbHemiL && G.nbHemiL.color) {
      G.nbHemiL.color.setHex(ev.hemiSky);
      if (G.nbHemiL.groundColor) G.nbHemiL.groundColor.setHex(ev.hemiGnd);
    }
    if (G.skyMat && NB.fn.getSkyTex) {
      const isMax = Boolean(NB.fn.isMaxGfx && NB.fn.isMaxGfx());
      G.skyMat.map = NB.fn.getSkyTex('ev_' + ev.id, ev.skyColors[0], ev.skyColors[1], ev.skyColors[2], true, isMax);
      G.skyMat.needsUpdate = true;
    }
    if (typeof scene !== 'undefined' && scene && scene.fog) {
      if (savedFogHex === null && scene.fog.color) savedFogHex = scene.fog.color.getHex();
      if (savedFogDensity === null && typeof scene.fog.density === 'number') savedFogDensity = scene.fog.density;
      if (scene.fog.color) scene.fog.color.setHex(ev.fogHex);
      if (typeof scene.fog.density === 'number') scene.fog.density = ev.fogDensity;
    }
    if (G.motePts) G.motePts.visible = false;
    if (emberPts && emberPts.material && emberPts.material.color) {
      emberPts.material.color.setHex(ev.id === 'blood_moon' ? 0xff4d6d : 0xa7f3d0);
    }
  }

  function clearEventAtmosphere() {
    activeEvent = null;
    window.__nbActiveEvent = null;
    if (NB.fn.setWindProfile) NB.fn.setWindProfile(1.2, 0.45);
    if (rainLines) rainLines.visible = false;
    if (emberPts) emberPts.visible = false;
    if (meteorLines) meteorLines.visible = false;
    boltPhase = 0;
    _lastBannerSec = -1;
    if (boltLight) { boltLight.intensity = 0; boltLight.visible = false; }
    if (bannerEl) bannerEl.style.display = 'none';
    if (G.motePts) G.motePts.visible = true;
    if (typeof scene !== 'undefined' && scene && scene.fog) {
      if (savedFogHex !== null && scene.fog.color) scene.fog.color.setHex(savedFogHex);
      if (savedFogDensity !== null && typeof scene.fog.density === 'number') scene.fog.density = savedFogDensity;
    }
    savedFogHex = null;
    savedFogDensity = null;
    G.lastPaletteKey = ''; // kembalikan atmosfer asli realm secara halus!
  }

  function triggerWorldEvent(id) {
    if (!inited) initWorldEvents();
    const ev = EVENTS[id] || EVENTS.blood_moon;
    activeEvent = ev;
    eventTimer = ev.duration;
    window.__nbActiveEvent = ev.id;
    applyEventAtmosphere(ev);

    _lastBannerSec = -1;
    if (bannerEl) {
      const borderCol = ev.id === 'blood_moon' ? 'rgba(255,60,90,0.75)'
        : ev.id === 'thunderstorm' ? 'rgba(96,165,250,0.75)'
        : ev.id === 'silver_eclipse' ? 'rgba(165,180,252,0.75)' : 'rgba(148,163,184,0.75)';
      bannerEl.style.borderColor = borderCol;
      const label = NB.fn.T ? NB.fn.T(ev.nameId, ev.nameEn) : ev.nameId;
      bannerEl.textContent = label + ' · ' + Math.ceil(eventTimer) + 's';
      bannerEl.style.display = 'block';
    }
    if (NB.fn.toast) {
      const tName = NB.fn.T ? NB.fn.T(ev.nameId, ev.nameEn) : ev.nameId;
      const tDesc = NB.fn.T ? NB.fn.T(ev.descId, ev.descEn) : ev.descId;
      NB.fn.toast(tName + ' — ' + tDesc);
    }
    if (ev.id === 'blood_moon' && NB.fn.flashScreenVfx) {
      NB.fn.flashScreenVfx('rgba(220,38,38,0.42)', 450);
    }
    boltPhase = 0;
    if (boltLight) { boltLight.intensity = 0; boltLight.visible = false; }
    nextBoltAt = 0;
  }

  let _weSkip = false, _weDt = 0, _lastBannerSec = -1;
  function tickWorldEvents(now, dt) {
    if (window.__nbCfgOpen || window.__nbSoloPaused || (typeof zPaused !== 'undefined' && zPaused)) return;
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) dt = 0.016;
    if (_isMobEv) {
      _weDt += dt;
      _weSkip = !_weSkip;
      if (_weSkip) return;
      dt = Math.min(0.12, _weDt);
      _weDt = 0;
    }
    if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
    if (!inited) initWorldEvents();

    const st = typeof state !== 'undefined' ? state : 'idle';
    const isPlay = (st === 'play');
    const gfx = typeof zGfx !== 'undefined' ? zGfx : 'med';
    const isLow = !(NB.fn.isMaxGfx && NB.fn.isMaxGfx()) && gfx === 'low';

    if (!isPlay) {
      if (activeEvent) clearEventAtmosphere();
      if (evRoot) evRoot.visible = false;
      if (bannerEl) bannerEl.style.display = 'none';
      _lastBannerSec = -1;
      return;
    }
    if (evRoot) evRoot.visible = !isLow;

    if (!activeEvent) {
      nextEventCountdown -= dt;
      if (nextEventCountdown <= 0) {
        const nextId = EVENT_ORDER[eventCursor % EVENT_ORDER.length];
        eventCursor++;
        triggerWorldEvent(nextId);
      }
      return;
    }

    eventTimer -= dt;
    if (eventTimer <= 0) {
      activeEvent = null;
      window.__nbActiveEvent = null;
      clearEventAtmosphere();
      nextEventCountdown = 70; // jeda tenang sebelum event berikutnya
      return;
    }

    if (bannerEl) {
      const sec = Math.ceil(eventTimer);
      if (sec !== _lastBannerSec) {
        _lastBannerSec = sec;
        const label = NB.fn.T ? NB.fn.T(activeEvent.nameId, activeEvent.nameEn) : activeEvent.nameId;
        bannerEl.textContent = label + ' · ' + sec + 's';
      }
      if (bannerEl.style.display !== 'block') bannerEl.style.display = 'block';
    }

    // Bonus stamina halus saat Gerhana Perak
    if (activeEvent.id === 'silver_eclipse' && typeof zStam === 'number' && zStam < 100) {
      zStam = Math.min(100, zStam + dt * 4.5);
    }

    if (isLow) return;

    const px = (typeof P !== 'undefined' && P && P.position) ? P.position.x : 0;
    const pz = (typeof P !== 'undefined' && P && P.position) ? P.position.z : 0;
    const wind = (NB.Physics && NB.Physics.wind) ? NB.Physics.wind : { x: 1.5, z: 0.5 };
    const grav = (NB.Physics && NB.Physics.gravity) ? NB.Physics.gravity : 9.81;

    // 1. Update 3D Rain with Real Gravity & Wind Slant
    const showRain = (activeEvent.particleMode === 'rain');
    if (rainLines) {
      rainLines.visible = showRain;
      if (showRain) {
        const fallV = grav * 2.4;
        const slantX = wind.x * 0.14;
        const slantZ = wind.z * 0.14;
        for (let i = 0; i < RAIN_COUNT; i++) {
          let x = rainPos[i * 6] + wind.x * dt * 2.2;
          let y = rainPos[i * 6 + 1] - fallV * dt;
          let z = rainPos[i * 6 + 2] + wind.z * dt * 2.2;
          if (y < 0.1 || Math.abs(x - px) > 24 || Math.abs(z - pz) > 24) {
            x = px + (Math.random() - 0.5) * 44;
            y = 14 + Math.random() * 10;
            z = pz + (Math.random() - 0.5) * 44;
          }
          rainPos[i * 6] = x; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 2] = z;
          rainPos[i * 6 + 3] = x - slantX; rainPos[i * 6 + 4] = y - 0.95; rainPos[i * 6 + 5] = z - slantZ;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
    }

    // 2. Update Blood Moon Embers / Fog Spores with Wind Drift
    const showEmbers = (activeEvent.particleMode === 'embers' || activeEvent.particleMode === 'mist_spores');
    if (emberPts) {
      emberPts.visible = showEmbers;
      if (showEmbers) {
        for (let i = 0; i < EMBER_COUNT; i++) {
          let x = emberPos[i * 3] + (emberVel[i * 3] + wind.x * 0.55) * dt;
          let y = emberPos[i * 3 + 1] + emberVel[i * 3 + 1] * dt;
          let z = emberPos[i * 3 + 2] + (emberVel[i * 3 + 2] + wind.z * 0.55) * dt;
          if (y > 16 || Math.abs(x - px) > 25 || Math.abs(z - pz) > 25) {
            x = px + (Math.random() - 0.5) * 46;
            y = 0.4 + Math.random() * 2.5;
            z = pz + (Math.random() - 0.5) * 46;
          }
          emberPos[i * 3] = x; emberPos[i * 3 + 1] = y; emberPos[i * 3 + 2] = z;
        }
        emberGeo.attributes.position.needsUpdate = true;
      }
    }

    // 3. Update Shooting Stars / Meteors (Gerhana Perak)
    const showMeteors = (activeEvent.particleMode === 'meteors');
    if (meteorLines) {
      meteorLines.visible = showMeteors;
      if (showMeteors) {
        for (let i = 0; i < METEOR_COUNT; i++) {
          const m = meteorData[i];
          m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
          if (m.y < 14 || Math.abs(m.x - px) > 110) {
            m.x = px + 45 + Math.random() * 45;
            m.y = 42 + Math.random() * 28;
            m.z = pz + (Math.random() - 0.5) * 120;
          }
          meteorPos[i * 6] = m.x; meteorPos[i * 6 + 1] = m.y; meteorPos[i * 6 + 2] = m.z;
          meteorPos[i * 6 + 3] = m.x - m.vx * 0.16; meteorPos[i * 6 + 4] = m.y - m.vy * 0.16; meteorPos[i * 6 + 5] = m.z - m.vz * 0.16;
        }
        meteorGeo.attributes.position.needsUpdate = true;
      }
    }

    // 4. Real-Physics Lightning Flash + Speed-of-Sound Delayed Thunder (343 m/s — 0% shader recompile!)
    if (activeEvent.lightning) {
      const safeNow = (typeof now === 'number' && Number.isFinite(now)) ? now : ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
      if (nextBoltAt === 0) nextBoltAt = safeNow + 4500;
      if (safeNow >= nextBoltAt && boltPhase === 0) {
        boltPhase = 1;
        const interval = activeEvent.id === 'thunderstorm' ? (5000 + Math.random() * 6500) : (10000 + Math.random() * 9000);
        nextBoltAt = safeNow + interval;
        if (NB.fn.flashScreenVfx) NB.fn.flashScreenVfx('rgba(224,242,254,0.22)', 160);
        const stormDist = 200 + Math.random() * 340;
        if (NB.fn.scheduleThunderByDistance) {
          NB.fn.scheduleThunderByDistance(stormDist, playThunderAudio);
        }
      }
      if (boltPhase > 0) {
        boltPhase += dt * 7.5;
        if (boltPhase >= 3.1) boltPhase = 0;
      }
    }
  }

  if (NB.Engine && typeof NB.Engine.register === 'function') {
    NB.Engine.register('world', 'worldEvents', tickWorldEvents, 20);
  }

  NB.fn.initWorldEvents = initWorldEvents;
  NB.fn.triggerWorldEvent = triggerWorldEvent;
  NB.fn.clearEventAtmosphere = clearEventAtmosphere;
  NB.fn.tickWorldEvents = tickWorldEvents;
  NB.fn.getActiveWorldEvent = () => activeEvent ? activeEvent.id : null;
})();
