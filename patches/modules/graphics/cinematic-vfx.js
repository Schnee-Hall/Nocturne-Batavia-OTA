/* Module: graphics/cinematic-vfx.js — Efek Visual Sinematik AAA (God-Rays, Kabut 3D, Petir, Jejak Tunggangan/Lari, Shockwave, & Vignette Horor) */
(() => {
  'use strict';
  if (window.__nbCinVfxLoaded) return;
  window.__nbCinVfxLoaded = true;
  const NB = window.NB = window.NB || {};
  NB.fn = NB.fn || {};
  const G = NB.G = NB.G || {};
  const W = NB.W = NB.W || {};
  const IS_MOB_UA = (typeof navigator !== 'undefined') && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  let pulseTimer = 0;
  let lastVigOp = '';
  let lastVigBg = '';

  let vfxInited = false;
  let vfxRoot = null;
  let godRayGrp = null;
  let mistGrp = null;
  let trailPts = null, trailGeo = null, trailPos = null, trailCol = null, trailLife = null;
  let trailVx = null, trailVy = null, trailVz = null, trailBaseCol = null;
  let trailCursor = 0, walkStepDist = 0, stepFootSign = 1, mobVfxSkip = false;
  let burstPool = [];
  let flashLight = null;
  let nextLightningAt = 0;
  let lightningPhase = 0;
  let overlayEl = null;
  let pulseOverlayEl = null;
  let lastPx = 0, lastPz = 0;
  let lastRealmKey = '';

  const TRAIL_MAX = 96;
  const BURST_POOL_MAX = 6;

  function makeRadialGlowTex(innerRgba, midRgba) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, innerRgba);
    g.addColorStop(0.42, midRgba);
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  }

  function makeGodRayTex() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.42)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.18)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    // Soft horizontal fade
    ctx.globalCompositeOperation = 'destination-in';
    const hg = ctx.createLinearGradient(0, 0, 64, 0);
    hg.addColorStop(0.0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.5, 'rgba(255,255,255,1)');
    hg.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  }

  function ensureOverlays() {
    if (typeof document === 'undefined' || overlayEl) return;
    overlayEl = document.createElement('div');
    overlayEl.id = 'nbCinematicVig';
    overlayEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:12;transition:opacity 0.35s ease;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(4,6,14,0.46) 100%);opacity:0;';
    pulseOverlayEl = document.createElement('div');
    pulseOverlayEl.id = 'nbVfxPulse';
    pulseOverlayEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:13;transition:opacity 0.22s ease;opacity:0;';
    document.body.appendChild(overlayEl);
    document.body.appendChild(pulseOverlayEl);
  }

  function flashScreenVfx(rgbaColor, durationMs) {
    ensureOverlays();
    if (!pulseOverlayEl) return;
    pulseOverlayEl.style.background = `radial-gradient(ellipse at center, rgba(0,0,0,0) 38%, ${rgbaColor} 100%)`;
    pulseOverlayEl.style.opacity = '0.88';
    if (pulseTimer) clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      pulseTimer = 0;
      if (pulseOverlayEl) pulseOverlayEl.style.opacity = '0';
    }, durationMs || 260);
  }

  function initCinematicVfx() {
    if (vfxInited || typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
    vfxInited = true;
    ensureOverlays();

    vfxRoot = new THREE.Group();
    vfxRoot.name = 'NBCinematicVfxRoot';
    scene.add(vfxRoot);

    // 1. Volumetric God-Rays (10 berkas cahaya bulan/mistis diagonal)
    const rayTex = makeGodRayTex();
    godRayGrp = new THREE.Group();
    const rayGeo = new THREE.PlaneGeometry(5.5, 28);
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const dist = 7 + (i % 3) * 11;
      const mat = new THREE.MeshBasicMaterial({
        map: rayTex,
        color: 0xbfe2ff,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false
      });
      const m = new THREE.Mesh(rayGeo, mat);
      m.position.set(Math.cos(ang) * dist, 12.5, Math.sin(ang) * dist);
      m.rotation.set(0.18, ang + 0.4, -0.22);
      m.userData = { baseOp: 0.10 + (i % 3) * 0.035, phase: i * 1.13, dynamic: true };
      godRayGrp.add(m);
    }
    vfxRoot.add(godRayGrp);

    // 2. Ground Rolling Mist Wisps (14 awan kabut 3D lembut yang melayang di atas tanah)
    const mistTex = makeRadialGlowTex('rgba(220,238,255,0.28)', 'rgba(170,200,230,0.12)');
    mistGrp = new THREE.Group();
    const mistGeo = new THREE.PlaneGeometry(14, 14);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xa7c5eb,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const m = new THREE.Mesh(mistGeo, mat);
      m.rotation.x = -Math.PI / 2;
      const ang = (i / 14) * Math.PI * 2;
      const rad = 5 + (i % 4) * 6.5;
      m.position.set(Math.cos(ang) * rad, 0.28 + (i % 3) * 0.16, Math.sin(ang) * rad);
      m.userData = { ang, rad, spd: (i % 2 ? 1 : -1) * (0.04 + (i % 3) * 0.02), baseY: m.position.y, dynamic: true };
      mistGrp.add(m);
    }
    vfxRoot.add(mistGrp);

    // 3. Walking, Sprint & Mount Arcane Footstep Particle Trail (Zero-GC Ring Buffer + Smooth Fade)
    function makeArcaneSparkTex() {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      // Soft glowing mist halo
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
      g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      g.addColorStop(0.28, 'rgba(255,245,210,0.75)');
      g.addColorStop(0.62, 'rgba(255,220,140,0.22)');
      g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      // Crisp 4-point arcane star core
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(64, 14); ctx.quadraticCurveTo(64, 64, 114, 64);
      ctx.quadraticCurveTo(64, 64, 64, 114); ctx.quadraticCurveTo(64, 64, 14, 64);
      ctx.quadraticCurveTo(64, 64, 64, 14);
      ctx.fill();
      const t = new THREE.CanvasTexture(c);
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      return t;
    }
    const sparkTex = makeArcaneSparkTex();
    trailPos = new Float32Array(TRAIL_MAX * 3);
    trailCol = new Float32Array(TRAIL_MAX * 3);
    trailBaseCol = new Float32Array(TRAIL_MAX * 3);
    trailVx = new Float32Array(TRAIL_MAX);
    trailVy = new Float32Array(TRAIL_MAX);
    trailVz = new Float32Array(TRAIL_MAX);
    trailLife = new Float32Array(TRAIL_MAX);
    for (let i = 0; i < TRAIL_MAX; i++) {
      trailPos[i * 3 + 1] = -999;
      trailLife[i] = 0;
    }
    trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
    const trailMat = new THREE.PointsMaterial({
      map: sparkTex,
      size: 0.62,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    trailPts = new THREE.Points(trailGeo, trailMat);
    trailPts.frustumCulled = false;
    vfxRoot.add(trailPts);

    // 4. Pooled 3D Expanding Shockwave Rings (for Gong, Bell, Interactables, Boss Skills)
    const ringGeo = new THREE.RingGeometry(0.65, 1.0, 28);
    for (let i = 0; i < BURST_POOL_MAX; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      vfxRoot.add(mesh);
      burstPool.push({ mesh, mat, life: 0, maxLife: 0.85, maxScale: 10 });
    }

    // 5. Dramatic Lightning Flash (pakai overlay CSS GPU-composited agar 0% WebGL shader recompile & 0 kedip!)
    flashLight = null;

    nextLightningAt = 0;
  }

  function spawnTrailSpark(x, y, z, r, g, b, vx, vy, vz) {
    if (!trailPos) return;
    const idx = trailCursor;
    trailCursor = (trailCursor + 1) % TRAIL_MAX;
    trailPos[idx * 3] = x + (Math.random() - 0.5) * 0.28;
    trailPos[idx * 3 + 1] = y + Math.random() * 0.16;
    trailPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.28;
    trailBaseCol[idx * 3] = r;
    trailBaseCol[idx * 3 + 1] = g;
    trailBaseCol[idx * 3 + 2] = b;
    trailCol[idx * 3] = r;
    trailCol[idx * 3 + 1] = g;
    trailCol[idx * 3 + 2] = b;
    trailVx[idx] = (typeof vx === 'number' ? vx : (Math.random() - 0.5) * 0.45);
    trailVy[idx] = (typeof vy === 'number' ? vy : (0.48 + Math.random() * 0.45));
    trailVz[idx] = (typeof vz === 'number' ? vz : (Math.random() - 0.5) * 0.45);
    trailLife[idx] = 1.0;
  }

  function spawnVfxBurst(x, y, z, colorHex, maxScale) {
    if (typeof THREE === 'undefined') return;
    if (!vfxInited) initCinematicVfx();
    const hex = typeof colorHex === 'number' ? colorHex : 0x34d399;
    const col = (spawnVfxBurst._c || (spawnVfxBurst._c = new THREE.Color())).setHex(hex);
    for (let i = 0; i < burstPool.length; i++) {
      const b = burstPool[i];
      if (b.life <= 0) {
        b.life = 1.0;
        b.maxScale = maxScale || 11;
        b.mesh.position.set(x, (y || 0.25) + 0.12, z);
        b.mesh.scale.set(0.5, 0.5, 0.5);
        b.mat.color.setHex(hex);
        b.mat.opacity = 0.92;
        b.mesh.visible = true;
        break;
      }
    }
    const isMax = Boolean(NB.fn.isMaxGfx && NB.fn.isMaxGfx());
    const sparks = isMax ? 24 : 14;
    for (let s = 0; s < sparks; s++) {
      const a = (s / sparks) * Math.PI * 2;
      const rad = 0.6 + Math.random() * 1.4;
      spawnTrailSpark(x + Math.cos(a) * rad, (y || 0.6) + Math.random() * 1.2, z + Math.sin(a) * rad, col.r, col.g, col.b);
    }
    const cssRgba = `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.34)`;
    flashScreenVfx(cssRgba, 240);
  }

  function getRealmVfxPalette() {
    const r = W.realm || '';
    if (r === 'gamelan') return { ray: 0x6ee7b7, mist: 0x34d399, flash: 0xa7f3d0, allowLightning: false };
    if (r === 'lonceng') return { ray: 0xfda4af, mist: 0xe11d48, flash: 0xfecdd3, allowLightning: true };
    if (typeof MAP !== 'undefined' && MAP) return { ray: 0xcbd5e1, mist: 0x94a3b8, flash: 0xe2e8f0, allowLightning: false };
    return { ray: 0x93c5fd, mist: 0x64748b, flash: 0xdbeafe, allowLightning: true };
  }

  function tickCinematicVfx(now, dt) {
    if (window.__nbCfgOpen || (typeof zPaused !== 'undefined' && zPaused) || window.__nbSoloPaused) return;
    if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
    if (!vfxInited) initCinematicVfx();
    if (!vfxRoot) return;

    const gfx = typeof zGfx !== 'undefined' ? zGfx : 'med';
    const isMax = Boolean(NB.fn.isMaxGfx && NB.fn.isMaxGfx());
    const isLow = !isMax && gfx === 'low';
    const isMob = IS_MOB_UA || (typeof window !== 'undefined' && window.innerWidth <= 960);
    const isRich = isMax || gfx === 'high' || gfx === 'ultra';
    const st = typeof state !== 'undefined' ? state : 'idle';
    const activePlay = (st === 'play' || st === 'dom');
    const activeWorld = activePlay || (st === 'hub');

    vfxRoot.visible = !isLow && activeWorld;
    if (overlayEl) {
      // Matikan CSS full-screen vignette di HP non-MAX agar tidak menambah beban compositor WebView (hemat 4-8 FPS!)
      const nextOp = (!isLow && activePlay && (!isMob || isMax)) ? (isMax ? '0.92' : '0.68') : '0';
      if (nextOp !== lastVigOp) {
        lastVigOp = nextOp;
        overlayEl.style.opacity = nextOp;
      }
    }
    if (!vfxRoot.visible) return;
    // Di HP non-MAX, update animasi VFX 30Hz (tiap 2 frame) agar CPU & upload buffer GPU hemat 50%!
    if (isMob && !isMax) {
      mobVfxSkip = !mobVfxSkip;
      if (mobVfxSkip) return;
      dt = Math.min(0.08, dt * 2);
    }

    const pal = getRealmVfxPalette();
    const rKey = st + '|' + (W.realm || 'base') + '|' + (typeof MAP !== 'undefined' ? MAP : 0) + '|' + (isMax ? 'm' : gfx);
    if (rKey !== lastRealmKey) {
      lastRealmKey = rKey;
      const showAtmo = activePlay && isRich;
      for (let i = 0; i < godRayGrp.children.length; i++) {
        godRayGrp.children[i].material.color.setHex(pal.ray);
        godRayGrp.children[i].visible = showAtmo && (isMax || i < (isMob ? 3 : 6));
      }
      for (let i = 0; i < mistGrp.children.length; i++) {
        mistGrp.children[i].material.color.setHex(pal.mist);
        mistGrp.children[i].visible = activePlay && (isMax || (isRich && i < (isMob ? 3 : 10)));
      }
      if (flashLight) flashLight.color.setHex(pal.flash);
    }

    const tSec = now * 0.001;
    const px = (typeof P !== 'undefined' && P && P.position) ? P.position.x : 0;
    const pz = (typeof P !== 'undefined' && P && P.position) ? P.position.z : 0;

    // 1. Animate God-Rays breathing
    if (godRayGrp && isRich) {
      for (let i = 0; i < godRayGrp.children.length; i++) {
        const ray = godRayGrp.children[i];
        if (!ray.visible) continue;
        const boost = isMax ? 1.38 : 1.0;
        ray.material.opacity = ray.userData.baseOp * boost * (0.72 + Math.sin(tSec * 0.85 + ray.userData.phase) * 0.28);
        ray.rotation.z = -0.22 + Math.sin(tSec * 0.35 + ray.userData.phase) * 0.05;
      }
    }

    // 2. Animate Ground Rolling Mist around player
    if (mistGrp) {
      mistGrp.position.set(px, 0, pz);
      for (let i = 0; i < mistGrp.children.length; i++) {
        const m = mistGrp.children[i];
        if (!m.visible) continue;
        const u = m.userData;
        const a = u.ang + tSec * u.spd;
        m.position.set(Math.cos(a) * u.rad, u.baseY + Math.sin(tSec * 0.7 + i) * 0.09, Math.sin(a) * u.rad);
        m.rotation.z = tSec * u.spd * 1.4;
      }
    }

    // 3. Organic Lantern Flame Flicker
    if (G.nbLanternL && G.nbLanternL.visible) {
      const baseInt = isMax ? 1.75 : 1.35;
      G.nbLanternL.intensity = baseInt + Math.sin(tSec * 11.3) * 0.12 + Math.sin(tSec * 23.7) * 0.06;
    }

    // 4. Walking, Sprint & Mount Arcane Footstep Particles (Muncul halus di setiap langkah!)
    const dxMove = px - lastPx, dzMove = pz - lastPz;
    const moved = Math.hypot(dxMove, dzMove);
    lastPx = px; lastPz = pz;
    if (moved > 0.015 && moved < 6.0 && typeof P !== 'undefined' && P) {
      walkStepDist += moved;
      const riding = (typeof SV !== 'undefined' && SV && SV.mq >= 0 && SV.mt && SV.mt[SV.mq]);
      const flying = riding && (typeof fy !== 'undefined' && fy > 0.35);
      const isSprint = moved > 0.17;
      const stepNeed = flying ? 0.38 : (isSprint ? 0.42 : 0.58);
      if (walkStepDist >= stepNeed) {
        walkStepDist = 0;
        stepFootSign = -stepFootSign;
        let cr = 0.96, cg = 0.82, cb = 0.48; // Emas lentera hangat (Lobi & Batavia)
        if (riding) {
          const mq = SV.mq;
          if (mq === 0) { cr = 1.0; cg = 0.48; cb = 0.14; }      // Phoenix bara api emas
          else if (mq === 1) { cr = 0.68; cg = 0.90; cb = 1.0; } // Pegasus bintang perak-biru
          else { cr = 0.26; cg = 0.96; cb = 0.68; }              // Garuda angin zamrud
        } else if (W.realm === 'gamelan') {
          cr = 0.24; cg = 0.94; cb = 0.66;                       // Cahaya zamrud Hutan Gamelan
        } else if (W.realm === 'lonceng') {
          cr = 0.98; cg = 0.36; cb = 0.50;                       // Mawar kirmizi Menara Lonceng
        } else if (st === 'play' && typeof MAP !== 'undefined' && MAP) {
          cr = 0.66; cg = 0.94; cb = 0.82;                       // Embun perak Hutan Pinus
        }
        const invM = 1 / Math.max(0.001, moved);
        const dirX = dxMove * invM, dirZ = dzMove * invM;
        const sideX = -dirZ * stepFootSign * 0.22;
        const sideZ = dirX * stepFootSign * 0.22;
        const pyNow = (typeof P !== 'undefined' && P && P.position) ? (P.position.y || 0) : 0;
        const baseY = pyNow + (flying ? 0.65 : (riding ? 0.18 : 0.10));
        // Partikel utama di jejak kaki/sayap + dorongan lembut ke belakang & atas
        spawnTrailSpark(px + sideX - dirX * 0.22, baseY, pz + sideZ - dirZ * 0.22, cr, cg, cb, -dirX * 0.35 + (Math.random() - 0.5) * 0.32, 0.42 + Math.random() * 0.36, -dirZ * 0.35 + (Math.random() - 0.5) * 0.32);
        // Percikan kilau kedua saat berlari/menunggang (halus & ringan!)
        if (isSprint || riding) {
          spawnTrailSpark(px - sideX * 0.6 - dirX * 0.30, baseY + 0.08, pz - sideZ * 0.6 - dirZ * 0.30, Math.min(1, cr * 1.1), Math.min(1, cg * 1.08), Math.min(1, cb * 1.15), (Math.random() - 0.5) * 0.55, 0.60 + Math.random() * 0.45, (Math.random() - 0.5) * 0.55);
        }
      }
    }

    // Update trail particles dengan gerakan melayang lembut & fade-out halus
    let trailDirty = false;
    for (let i = 0; i < TRAIL_MAX; i++) {
      if (trailLife[i] > 0) {
        trailLife[i] -= dt * 1.25;
        if (trailLife[i] <= 0) {
          trailLife[i] = 0;
          trailPos[i * 3 + 1] = -999;
          trailCol[i * 3] = 0;
          trailCol[i * 3 + 1] = 0;
          trailCol[i * 3 + 2] = 0;
        } else {
          const lf = trailLife[i];
          trailPos[i * 3] += trailVx[i] * dt;
          trailPos[i * 3 + 1] += trailVy[i] * dt;
          trailPos[i * 3 + 2] += trailVz[i] * dt;
          trailVx[i] *= 0.96;
          trailVz[i] *= 0.96;
          const fade = lf * lf;
          trailCol[i * 3] = trailBaseCol[i * 3] * fade;
          trailCol[i * 3 + 1] = trailBaseCol[i * 3 + 1] * fade;
          trailCol[i * 3 + 2] = trailBaseCol[i * 3 + 2] * fade;
        }
        trailDirty = true;
      }
    }
    if (trailDirty && trailGeo) {
      trailGeo.attributes.position.needsUpdate = true;
      trailGeo.attributes.color.needsUpdate = true;
    }

    // 5. Update Expanding Shockwave Rings
    for (let i = 0; i < burstPool.length; i++) {
      const b = burstPool[i];
      if (b.life > 0) {
        b.life -= dt / b.maxLife;
        if (b.life <= 0) {
          b.life = 0;
          b.mesh.visible = false;
        } else {
          const p = 1.0 - b.life;
          const sc = 0.6 + p * b.maxScale;
          b.mesh.scale.set(sc, sc, sc);
          b.mat.opacity = b.life * 0.85;
        }
      }
    }

    // 6. Atmospheric Distant Lightning (Batavia & Menara Lonceng — 0% shader recompile / kedip!)
    if (isRich && pal.allowLightning && (!isMob || isMax)) {
      const safeNow = (typeof now === 'number' && Number.isFinite(now)) ? now : ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
      if (nextLightningAt === 0) nextLightningAt = safeNow + 9000;
      if (safeNow >= nextLightningAt && lightningPhase === 0) {
        lightningPhase = 1;
        nextLightningAt = safeNow + 11000 + Math.random() * 14000;
        flashScreenVfx('rgba(219,234,254,0.16)', 150);
      }
      if (lightningPhase > 0) {
        lightningPhase += dt * 6.5;
        if (lightningPhase >= 3.4) lightningPhase = 0;
      }
    } else if (lightningPhase > 0) {
      lightningPhase = 0;
    }

    // 7. Dynamic Low-HP / Monster Proximity Horror Heartbeat Vignette (cached DOM write)
    if (overlayEl && isRich) {
      const hpLow = (typeof hp === 'number' && hp > 0 && hp <= 35);
      const nextBg = hpLow
        ? `radial-gradient(ellipse at center, rgba(0,0,0,0) 44%, rgba(159,18,57,${(0.45 + Math.abs(Math.sin(tSec * 4.2)) * 0.42).toFixed(2)}) 100%)`
        : 'radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(4,6,14,0.46) 100%)';
      if (nextBg !== lastVigBg) {
        lastVigBg = nextBg;
        overlayEl.style.background = nextBg;
      }
    }
  }

  if (NB.Engine && typeof NB.Engine.register === 'function') {
    NB.Engine.register('graphics', 'cinematicVfx', tickCinematicVfx, 25);
  }

  NB.fn.initCinematicVfx = initCinematicVfx;
  NB.fn.spawnVfxBurst = spawnVfxBurst;
  NB.fn.flashScreenVfx = flashScreenVfx;
  NB.fn.tickCinematicVfx = tickCinematicVfx;
})();
