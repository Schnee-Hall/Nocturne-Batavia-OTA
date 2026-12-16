/* Module: graphics/lighting-gfx.js — Play Store-Grade Graphics Engine (Baked IBL, Blob Shadows, Shader Pre-Warm, Atmospheric Contrast, Sky Dome & Smart DRS) */
(() => {
  'use strict';
  if (window.__nbLightingGfxLoaded) return;
  window.__nbLightingGfxLoaded = true;
  const NB = window.NB = window.NB || {};
  NB.fn = NB.fn || {};
  const G = NB.G = NB.G || {};
  const IS_MOB_UA = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  Object.assign(G, {
    gfxInit: false,
    skyDome: null, skyMat: null, moonGrp: null, moonCore: null, moonHalo: null, moonHalo2: null,
    motePts: null, moteMat: null,
    nbHemiL: null, nbSunL: null, nbLanternL: null, nbBaseWorldUpgraded: false,
    nbEnvTex: null, shadersPrewarmed: false,
    blobGeo: null, blobMat: null, blobPool: [],
    ultraPlayerGrp: null, ultraPlayerNodes: null, ultraPlayerLoading: false,
    glbNpcs: [], origPlayerBodyMeshes: [], npcDetailGrps: [],
    lastPaletteKey: '', lastGfxMode: '', autoDprOffset: 0, highFpsStreak: 0
  });

  function makeSkyTexture(topHex, midHex, botHex, withCloudsAndStars, isMaxSky) {
    const w = isMaxSky ? 1024 : (withCloudsAndStars ? 512 : 32);
    const h = isMaxSky ? 512 : 256;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0.0, topHex);
    grd.addColorStop(0.45, midHex);
    grd.addColorStop(0.75, botHex);
    grd.addColorStop(1.0, botHex);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    if (withCloudsAndStars) {
      const syScale = h / 256, sxScale = w / 512;
      const starCount = isMaxSky ? 160 : 95;
      for (let i = 0; i < starCount; i++) {
        const sx = (i * 73.13 * sxScale) % w;
        const sy = (((i * 29.7) % 105) + 6) * syScale;
        const sr = ((i % 3 === 0) ? 1.4 : 0.8) * Math.min(1.5, syScale);
        ctx.fillStyle = `rgba(255,248,230,${0.28 + (i % 5) * 0.14})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      const cloudCount = isMaxSky ? 36 : 24;
      for (let i = 0; i < cloudCount; i++) {
        const cx = (i * 53 * sxScale + 20) % w;
        const cy = (70 + (i % 6) * 18) * syScale;
        const rx = (42 + (i % 4) * 24) * sxScale;
        const ry = (10 + (i % 3) * 6) * syScale;
        const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
        cg.addColorStop(0, 'rgba(255,215,205,0.16)');
        cg.addColorStop(0.55, 'rgba(180,120,150,0.08)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  const SKY_CACHE = {};
  function getSkyTex(key, topHex, midHex, botHex, ultraClouds, isMaxSky) {
    const k = key + (isMaxSky ? '_m' : (ultraClouds ? '_u' : '_s'));
    if (!SKY_CACHE[k]) SKY_CACHE[k] = makeSkyTexture(topHex, midHex, botHex, ultraClouds, isMaxSky);
    return SKY_CACHE[k];
  }

  // =========================================================================
  // 1. BAKED ENVIRONMENT MAP (IBL) — Pantulan Cahaya Malam & Lentera (0% FPS Cost)
  // =========================================================================
  function buildBakedEnvMap() {
    if (G.nbEnvTex) return G.nbEnvTex;
    if (typeof THREE === 'undefined' || typeof ren === 'undefined' || !ren) return null;
    if (typeof THREE.PMREMGenerator !== 'function') return null;
    try {
      const pmrem = new THREE.PMREMGenerator(ren);
      if (typeof pmrem.compileEquirectangularShader === 'function') {
        pmrem.compileEquirectangularShader();
      }
      const envScene = new THREE.Scene();
      const skyGeo = new THREE.SphereGeometry(12, 16, 12);
      const skyMat = new THREE.MeshBasicMaterial({
        map: getSkyTex('env_ibl', '#0a1226', '#1e2c4d', '#3b2b28', false, false),
        side: THREE.BackSide
      });
      envScene.add(new THREE.Mesh(skyGeo, skyMat));

      const moonGeo = new THREE.SphereGeometry(2.2, 10, 8);
      const moonMat = new THREE.MeshBasicMaterial({ color: 0xffeacc });
      const moonOrb = new THREE.Mesh(moonGeo, moonMat);
      moonOrb.position.set(-5, 6, -6);
      envScene.add(moonOrb);

      const lanternGeo = new THREE.SphereGeometry(1.8, 10, 8);
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
      const lanternOrb = new THREE.Mesh(lanternGeo, lanternMat);
      lanternOrb.position.set(5, 2.5, 5);
      envScene.add(lanternOrb);

      const coolGeo = new THREE.SphereGeometry(2.4, 10, 8);
      const coolMat = new THREE.MeshBasicMaterial({ color: 0x4b74b8 });
      const coolOrb = new THREE.Mesh(coolGeo, coolMat);
      coolOrb.position.set(0, 8, 2);
      envScene.add(coolOrb);

      const rt = pmrem.fromScene(envScene, 0.04);
      G.nbEnvTex = rt ? rt.texture : null;

      skyGeo.dispose(); skyMat.dispose();
      moonGeo.dispose(); moonMat.dispose();
      lanternGeo.dispose(); lanternMat.dispose();
      coolGeo.dispose(); coolMat.dispose();
      pmrem.dispose();
      return G.nbEnvTex;
    } catch (e) {
      return null;
    }
  }

  // =========================================================================
  // 2. CONTACT / BLOB SHADOWS RINGAN — Kedalaman 3D Tanpa Beban ShadowMap HP
  // =========================================================================
  const MAX_BLOB_SHADOWS = 22;

  function initBlobShadowPool() {
    if (G.blobGeo || typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
    try {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0.0, 'rgba(6, 8, 16, 0.62)');
      g.addColorStop(0.55, 'rgba(6, 8, 16, 0.28)');
      g.addColorStop(1.0, 'rgba(6, 8, 16, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);

      const tex = new THREE.CanvasTexture(c);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;

      const geo = new THREE.PlaneGeometry(1, 1);
      if (typeof geo.rotateX === 'function') geo.rotateX(-Math.PI / 2);
      geo.userData = geo.userData || {};
      geo.userData.shared = true;

      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1
      });
      mat.userData = mat.userData || {};
      mat.userData.shared = true;

      G.blobGeo = geo;
      G.blobMat = mat;
      G.blobPool = [];

      for (let i = 0; i < MAX_BLOB_SHADOWS; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.visible = false;
        m.renderOrder = 1;
        m.frustumCulled = false;
        m.userData = { dynamic: true, isBlobShadow: true };
        scene.add(m);
        G.blobPool.push(m);
      }
    } catch (e) {}
  }

  function updateBlobShadows(isLow) {
    if (!G.blobPool || !G.blobPool.length) return;
    const realShadowsOn = Boolean(typeof ren !== 'undefined' && ren && ren.shadowMap && ren.shadowMap.enabled);
    if (isLow || realShadowsOn) {
      for (let i = 0; i < G.blobPool.length; i++) {
        if (G.blobPool[i].visible) G.blobPool[i].visible = false;
      }
      return;
    }

    let idx = 0;
    const placeBlob = (x, y, z, radius) => {
      if (idx >= G.blobPool.length) return;
      const m = G.blobPool[idx++];
      const h = Math.max(0, y || 0);
      const fade = Math.max(0.28, 1 - h * 0.09);
      const s = radius * (0.85 + fade * 0.35);
      m.position.set(x, 0.04, z);
      m.scale.set(s, 1, s);
      m.visible = h < 9.5;
    };

    const px = (typeof P !== 'undefined' && P && P.position) ? P.position.x : 0;
    const py = (typeof P !== 'undefined' && P && P.position) ? P.position.y : 0;
    const pz = (typeof P !== 'undefined' && P && P.position) ? P.position.z : 0;

    // 1. Pemain utama
    if (typeof P !== 'undefined' && P && P.position) {
      const riding = (typeof SV !== 'undefined' && SV && SV.mq >= 0 && SV.mt && SV.mt[SV.mq]);
      placeBlob(px, py, pz, riding ? 2.5 : 1.55);
    }

    // 2. NPC di Lobi
    const st = typeof state !== 'undefined' ? state : 'idle';
    if (st === 'hub' && Array.isArray(G.glbNpcs)) {
      for (let i = 0; i < G.glbNpcs.length && idx < G.blobPool.length; i++) {
        const entry = G.glbNpcs[i];
        const root = entry && entry.npc && entry.npc.g ? entry.npc.g : (entry && entry.glbRoot ? entry.glbRoot.parent : null);
        if (root && root.position && root.visible !== false) {
          placeBlob(root.position.x, root.position.y, root.position.z, 1.45);
        }
      }
    }

    // 3. Musuh & Boss aktif (wr, mons, boss, dm.b — jarak <= 44m dari pemain)
    const maxDistSq = 44 * 44;
    if (typeof wr !== 'undefined' && Array.isArray(wr)) {
      for (let i = 0; i < wr.length && idx < G.blobPool.length; i++) {
        const w = wr[i];
        if (!w || w.deadT > 0 || !w.m || !w.m.position || w.m.visible === false) continue;
        const dx = w.m.position.x - px;
        const dz = w.m.position.z - pz;
        if (dx * dx + dz * dz > maxDistSq) continue;
        placeBlob(w.m.position.x, w.m.position.y, w.m.position.z, 1.8);
      }
    }
    if (typeof dm !== 'undefined' && dm && dm.b && dm.b.hp > 0 && dm.b.m && dm.b.m.position && dm.b.m.visible !== false) {
      placeBlob(dm.b.m.position.x, dm.b.m.position.y, dm.b.m.position.z, 3.8);
    }
    const bossMesh = (typeof boss !== 'undefined' && boss && boss.hp > 0) ? (boss.m || boss.g) : null;
    if (bossMesh && bossMesh.position && bossMesh.visible !== false) {
      placeBlob(bossMesh.position.x, bossMesh.position.y, bossMesh.position.z, 3.6);
    }
    if (typeof mons !== 'undefined' && Array.isArray(mons)) {
      for (let i = 0; i < mons.length && idx < G.blobPool.length; i++) {
        const mo = mons[i];
        if (!mo || mo.hp <= 0 || !mo.g || !mo.g.position || mo.g.visible === false) continue;
        const dx = mo.g.position.x - px;
        const dz = mo.g.position.z - pz;
        if (dx * dx + dz * dz > maxDistSq) continue;
        placeBlob(mo.g.position.x, mo.g.position.y, mo.g.position.z, mo.boss ? 3.2 : 1.75);
      }
    }
    if (typeof domBoss !== 'undefined' && domBoss && domBoss.hp > 0 && domBoss.g && domBoss.g.position && domBoss.g.visible !== false) {
      placeBlob(domBoss.g.position.x, domBoss.g.position.y, domBoss.g.position.z, 3.8);
    }

    for (let i = idx; i < G.blobPool.length; i++) {
      if (G.blobPool[i].visible) G.blobPool[i].visible = false;
    }
  }

  // =========================================================================
  // 3. SHADER PRE-WARMING — Cegah Freeze Sepersekian Detik Saat Skill Pertama
  // =========================================================================
  function prewarmShaders() {
    if (G.shadersPrewarmed) return;
    G.shadersPrewarmed = true;
    try {
      if (NB.fn && typeof NB.fn.getHdTex === 'function') NB.fn.getHdTex();
      if (typeof ren !== 'undefined' && ren && typeof ren.compile === 'function' && typeof scene !== 'undefined' && scene && typeof cam !== 'undefined' && cam) {
        ren.compile(scene, cam);
      }
    } catch (e) {}
  }

  function initGenshinHorrorGraphics() {
    if (G.gfxInit || typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof ren === 'undefined') return;
    G.gfxInit = true;

    const maxAniso = ren.capabilities ? Math.min(4, ren.capabilities.getMaxAnisotropy()) : 1;
    if (typeof cob !== 'undefined' && cob) {
      cob.anisotropy = maxAniso;
      cob.minFilter = THREE.LinearMipmapLinearFilter;
      cob.magFilter = THREE.LinearFilter;
      cob.needsUpdate = true;
    }

    // Baked IBL Environment Map (Desktop/MAX saja agar GPU HP tidak drop FPS!) & Contact Shadow Pool
    const isMobStartup = Boolean((typeof zDev !== 'undefined' && zDev && zDev.mob) || IS_MOB_UA);
    if (!isMobStartup) {
      const envTex = buildBakedEnvMap();
      if (envTex && scene) scene.environment = envTex;
    }
    initBlobShadowPool();

    // Sky Dome Seamless (radius 120 + cam.far >= 190 agar TIDAK pernah terpotong jadi lubang hitam!)
    G.skyMat = new THREE.MeshBasicMaterial({
      map: getSkyTex('batavia', '#090d18', '#162033', '#272433', false),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    });
    G.skyDome = new THREE.Mesh(new THREE.SphereGeometry(120, 24, 16), G.skyMat);
    G.skyDome.renderOrder = -2;
    scene.add(G.skyDome);

    G.moonGrp = new THREE.Group();
    G.moonCore = new THREE.Mesh(
      new THREE.CircleGeometry(8.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef3d6, fog: false, depthWrite: false })
    );
    const haloTex = (typeof gl !== 'undefined' && gl) ? gl : null;
    G.moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xb8c7f0,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false
      })
    );
    G.moonHalo.scale.set(36, 36, 1);
    G.moonHalo2 = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false
      })
    );
    G.moonHalo2.scale.set(60, 60, 1);
    G.moonGrp.add(G.moonCore, G.moonHalo, G.moonHalo2);
    scene.add(G.moonGrp);

    const count = 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 78;
      pos[i * 3 + 1] = 0.8 + Math.random() * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 78;
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    G.moteMat = new THREE.PointsMaterial({
      map: haloTex,
      color: 0xf7d07a,
      size: 0.9,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    G.motePts = new THREE.Points(mg, G.moteMat);
    scene.add(G.motePts);

    // === HD ATMOSPHERIC LIGHTING RIG + REAL-TIME SOFT SHADOWS ===
    try {
      const isMobInit = Boolean((typeof zDev !== 'undefined' && zDev && zDev.mob) || IS_MOB_UA);
      ren.shadowMap.enabled = !isMobInit;
      ren.shadowMap.type = THREE.PCFSoftShadowMap;
      G.nbHemiL = new THREE.HemisphereLight(0x88b4e6, 0x1e1613, 0.68);
      scene.add(G.nbHemiL);

      G.nbSunL = new THREE.DirectionalLight(0xffe9c4, 1.05);
      G.nbSunL.position.set(18, 34, 16);
      G.nbSunL.castShadow = !isMobInit;
      G.nbSunL.shadow.mapSize.width = 1024;
      G.nbSunL.shadow.mapSize.height = 1024;
      G.nbSunL.shadow.camera.near = 4;
      G.nbSunL.shadow.camera.far = 95;
      const d = 26;
      G.nbSunL.shadow.camera.left = -d;
      G.nbSunL.shadow.camera.right = d;
      G.nbSunL.shadow.camera.top = d;
      G.nbSunL.shadow.camera.bottom = -d;
      G.nbSunL.shadow.bias = -0.0008;
      scene.add(G.nbSunL);
      scene.add(G.nbSunL.target);

      G.nbLanternL = new THREE.PointLight(0xffc966, 1.62, 22, 1.45);
      G.nbLanternL.position.set(0, 2.3, 0);
      if (typeof P !== 'undefined' && P) P.add(G.nbLanternL);
      else scene.add(G.nbLanternL);
    } catch (e) { console.warn('Lighting rig init warn:', e); }

    if (NB.fn && typeof NB.fn.loadGlbPlayerModel === 'function') NB.fn.loadGlbPlayerModel();

    if (typeof window.applyGfx === 'function' && !window.__nbApplyGfxWrapped) {
      window.__nbApplyGfxWrapped = true;
      const origApplyGfx = window.applyGfx;
      window.applyGfx = function () {
        const res = origApplyGfx.apply(this, arguments);
        G.lastGfxMode = '';
        return res;
      };
    }

    // Jadwalkan Shader Pre-Warming saat lobi idle agar cast pertama bebas stutter
    if (typeof window !== 'undefined') {
      const schedule = typeof window.requestIdleCallback === 'function'
        ? (fn) => window.requestIdleCallback(fn, { timeout: 1600 })
        : (fn) => setTimeout(fn, 900);
      schedule(prewarmShaders);
    }
  }

  function applyAtmosphericFog(hex, density, enabled) {
    if (typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return;
    if (!enabled) {
      if (scene.fog && scene.fog.isFogExp2) scene.fog.density = 0;
      return;
    }
    if (scene.fog && scene.fog.isFogExp2) {
      scene.fog.color.setHex(hex);
      scene.fog.density = density;
    } else if (typeof THREE.FogExp2 === 'function') {
      scene.fog = new THREE.FogExp2(hex, density);
    }
  }

  function syncAtmosphereAndGfx(now, dt) {
    if (!G.gfxInit) return;
    const st = typeof state !== 'undefined' ? state : 'idle';
    const gfx = typeof zGfx !== 'undefined' ? zGfx : 'med';
    const isMob = Boolean(
      (typeof zDev !== 'undefined' && zDev && zDev.mob) ||
      IS_MOB_UA ||
      (typeof window !== 'undefined' && window.innerWidth <= 1024 && ('ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)))
    );
    const isPaused = Boolean((typeof zPaused !== 'undefined' && zPaused) || window.__nbSoloPaused);
    const isMax = Boolean((NB.fn.isMaxGfx && NB.fn.isMaxGfx()) || gfx === 'max');
    const isLow = !isMax && (gfx === 'low');
    const isHigh = !isMax && (gfx === 'high');
    const isUltra = isMax || (gfx === 'ultra');

    const effAutoDpr = isMob ? 0 : G.autoDprOffset;
    const targetKey = (isMax ? 'max' : gfx) + '|' + effAutoDpr + '|' + (typeof zFpsCap === 'number' ? zFpsCap : 0);
    if (targetKey !== G.lastGfxMode && typeof ren !== 'undefined' && ren) {
      G.lastGfxMode = targetKey;
      if (!window.__nbActiveEvent) G.lastPaletteKey = '';

      if (ren.domElement && ren.domElement.style.filter && ren.domElement.style.filter !== 'none') {
        ren.domElement.style.filter = 'none';
      }
      const fpsCap = typeof zFpsCap === 'number' ? zFpsCap : 0;
      const baseCap = isMob
        ? (isMax ? 1.25 : isLow ? 0.60 : gfx === 'med' ? 0.70 : isHigh ? 0.78 : 0.88)
        : (isMax ? 2.25 : isLow ? 1.00 : gfx === 'med' ? 1.25 : isHigh ? 1.55 : 1.90);
      const minFloor = isMax ? (isMob ? 1.05 : 1.20) : (isMob ? (isLow ? 0.50 : gfx === 'med' ? 0.55 : 0.64) : ((isHigh || isUltra) ? 0.68 : 0.58));
      // Di HP, kunci DPR tetap per preset agar 0% bug kedip layar (tanpa resize canvas mid-game)!
      const finalCap = isMob ? baseCap : Math.max(minFloor, baseCap - effAutoDpr);
      const wantDpr = Math.min(window.devicePixelRatio || 1, finalCap);
      const curDpr = (typeof ren.getPixelRatio === 'function') ? ren.getPixelRatio() : -1;
      if (Math.abs(curDpr - wantDpr) > 0.005) ren.setPixelRatio(wantDpr);
      ren.toneMapping = isLow ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
      ren.toneMappingExposure = isMax ? 1.16 : isLow ? 1.02 : isUltra ? 1.13 : 1.09;

      // Aktifkan Baked IBL Environment Reflection hanya di Desktop (di HP matikan agar FPS stabil 50-60!)
      if (typeof scene !== 'undefined' && scene) {
        scene.environment = (!isMob && !isLow) ? (G.nbEnvTex || buildBakedEnvMap()) : null;
      }

      if (ren.shadowMap) {
        // Mode MAX: real-time soft shadowMap; Ultra/High HP: Contact Blob Shadows ringan (~0% GPU)
        const allowShadows = isMax || (!isMob && (isHigh || isUltra));
        ren.shadowMap.enabled = allowShadows;
        if (allowShadows) ren.shadowMap.type = THREE.PCFSoftShadowMap;
        if (G.nbSunL) {
          G.nbSunL.castShadow = allowShadows;
          const wantShadowSz = (isMax && !isMob && ren.capabilities && ren.capabilities.maxTextureSize >= 4096) ? 2048 : 1024;
          if (G.nbSunL.shadow && G.nbSunL.shadow.mapSize.width !== wantShadowSz) {
            G.nbSunL.shadow.mapSize.width = wantShadowSz;
            G.nbSunL.shadow.mapSize.height = wantShadowSz;
            if (G.nbSunL.shadow.map) { G.nbSunL.shadow.map.dispose(); G.nbSunL.shadow.map = null; }
          }
        }
      }
      if (G.nbHemiL) G.nbHemiL.visible = isMob ? (isHigh || isUltra || isMax) : !isLow;

      // Redam AmbientLight datar bawaan engine agar kontras 3D & cahaya lentera tampak dramatis (tidak abu-abu pucat!)
      if (typeof scene !== 'undefined' && scene && scene.children) {
        for (let li = 0; li < scene.children.length; li++) {
          const obj = scene.children[li];
          if (obj && obj.isAmbientLight) {
            if (obj.userData.__origInt === undefined) obj.userData.__origInt = obj.intensity;
            obj.intensity = isMax
              ? Math.min(obj.userData.__origInt, 0.14)
              : (isUltra ? Math.min(obj.userData.__origInt, 0.16)
              : (isHigh ? Math.min(obj.userData.__origInt, 0.20) : obj.userData.__origInt));
          }
        }
      }
      if (G.nbLanternL) G.nbLanternL.visible = isMob ? (isUltra || isMax) : !isLow;

      if (isMob && (fpsCap === 0 || fpsCap >= 60)) {
        const vig = document.getElementById('zVig');
        if (vig && vig.style.display !== 'none') vig.style.display = 'none';
      }

      // Pastikan cam.far >= 190 agar Sky Dome & Bulan TIDAK PERNAH terpotong!
      const wantFar = isMax ? 240 : 195;
      if (typeof cam !== 'undefined' && cam && !isLow && cam.far < wantFar) {
        cam.far = wantFar;
        cam.updateProjectionMatrix();
      }

      if (G.skyDome) G.skyDome.visible = !isLow;
      if (G.moonGrp) G.moonGrp.visible = !isLow;
      if (G.moonHalo2) G.moonHalo2.visible = isUltra;
      if (G.motePts) {
        G.motePts.visible = isMob ? ((isHigh || isUltra || isMax) && !window.__nbActiveEvent) : !isLow;
        if (G.motePts.geometry) G.motePts.geometry.setDrawRange(0, isMax ? 180 : (isMob ? (isUltra ? 70 : 35) : (isUltra ? 110 : 55)));
      }
      if (typeof zUltraL !== 'undefined' && zUltraL) zUltraL.visible = isMob ? (isHigh || isUltra || isMax) : !isLow;
      // Rim Light hanya di Desktop/MAX agar GPU HP tetap ringan 60 FPS
      if (typeof zRimL !== 'undefined' && zRimL) zRimL.visible = isMob ? isMax : (isHigh || isUltra);

      for (let i = 0; i < G.npcDetailGrps.length; i++) {
        if (G.npcDetailGrps[i]) G.npcDetailGrps[i].visible = !isLow;
      }

      if (Array.isArray(window.__nbUltraGroups)) {
        for (let i = 0; i < window.__nbUltraGroups.length; i++) {
          if (window.__nbUltraGroups[i]) window.__nbUltraGroups[i].visible = isUltra;
        }
      }
      if (isMax && NB.fn.applyMaxMaterialBoost) NB.fn.applyMaxMaterialBoost();
    }

    // Update Contact/Blob Shadows ringan (0 alokasi per frame)
    updateBlobShadows(isLow);

    // Tampilkan Model 3D Asli (.glb) Detektif Victoria di SEMUA preset grafik saat 3P
    if (typeof bod !== 'undefined' && bod) {
      const inFp = (typeof zCamMode !== 'undefined' && zCamMode === 0);
      const hasGlbPlayer = Boolean(G.ultraPlayerGrp);
      const useGlbPlayer = hasGlbPlayer && !inFp;
      if (hasGlbPlayer) G.ultraPlayerGrp.visible = useGlbPlayer;
      bod.visible = !useGlbPlayer && !inFp;
      if (bod.visible && bod.children) {
        for (let bi = 0; bi < bod.children.length; bi++) {
          if (bod.children[bi] && bod.children[bi].visible === false) bod.children[bi].visible = true;
        }
      }
      if (useGlbPlayer) {
        const rideQ = (typeof SV !== 'undefined' && SV && SV.mq >= 0 && SV.mt && SV.mt[SV.mq]) ? SV.mq : -1;
        G.ultraPlayerGrp.position.copy(bod.position);
        G.ultraPlayerGrp.rotation.copy(bod.rotation);
        if (rideQ >= 0) {
          const seatY = (rideQ === 2) ? -0.74 : (rideQ === 1 ? -0.65 : -0.72);
          G.ultraPlayerGrp.position.y += seatY;
          const ry = bod.rotation.y || 0;
          const backOff = (rideQ === 1) ? 0.06 : 0.08;
          G.ultraPlayerGrp.position.x -= Math.sin(ry) * backOff;
          G.ultraPlayerGrp.position.z -= Math.cos(ry) * backOff;
        }
        if (G.ultraPlayerNodes) {
          const nL = G.ultraPlayerNodes.LegL, nR = G.ultraPlayerNodes.LegR;
          if (rideQ >= 0) {
            if (nL) { nL.rotation.order = 'ZXY'; nL.rotation.z = -0.44; nL.rotation.x = -0.26; }
            if (nR) { nR.rotation.order = 'ZXY'; nR.rotation.z = 0.44; nR.rotation.x = -0.26; }
          } else {
            if (nL && typeof legL !== 'undefined' && legL) { nL.rotation.z = 0; nL.rotation.x = Math.max(-0.42, Math.min(0.42, legL.rotation.x * 0.65)); }
            if (nR && typeof legR !== 'undefined' && legR) { nR.rotation.z = 0; nR.rotation.x = Math.max(-0.42, Math.min(0.42, legR.rotation.x * 0.65)); }
          }
          if (G.ultraPlayerNodes.ArmL && typeof armL !== 'undefined' && armL) G.ultraPlayerNodes.ArmL.rotation.x = rideQ >= 0 ? -0.42 : armL.rotation.x * 0.8;
          if (G.ultraPlayerNodes.ArmR && typeof armR !== 'undefined' && armR) {
            G.ultraPlayerNodes.ArmR.rotation.x = (rideQ >= 0 ? -0.42 : armR.rotation.x * 0.65 - 0.18) + Math.sin(now * 0.0024) * 0.04;
            G.ultraPlayerNodes.ArmR.rotation.z = 0;
          }
          if (NB.fn.applyMagicDrawPose) {
            NB.fn.applyMagicDrawPose(G.ultraPlayerNodes.ArmR, G.ultraPlayerNodes.ArmL);
          }
          if (NB.fn.applyCardAnimPose) {
            NB.fn.applyCardAnimPose(G.ultraPlayerNodes.ArmR, G.ultraPlayerNodes.ArmL);
          }
          if (!isPaused) {
            if (G.ultraPlayerNodes.Torso) {
              G.ultraPlayerNodes.Torso.scale.y = 1.0 + Math.sin(now * 0.0022) * 0.012;
            }
            if (G.ultraPlayerNodes.Head) {
              G.ultraPlayerNodes.Head.rotation.z = Math.sin(now * 0.0014) * 0.025;
            }
          }
        }
      }
    }

    // Sinkronkan 3 Model 3D Asli (.glb) NPC
    const useGlbNpc = true;
    for (let i = 0; i < G.glbNpcs.length; i++) {
      const entry = G.glbNpcs[i];
      if (!entry || !entry.glbRoot) continue;
      if (entry.glbRoot.visible !== useGlbNpc) {
        entry.glbRoot.visible = useGlbNpc;
        for (let k = 0; k < entry.origChildren.length; k++) {
          entry.origChildren[k].visible = !useGlbNpc;
        }
      }
      if (useGlbNpc && entry.nodes) {
        if (entry.nodes.Head && entry.npc && entry.npc.R && entry.npc.R.hd) {
          entry.nodes.Head.rotation.y = entry.npc.R.hd.rotation.y;
        }
        if (!isPaused) {
          if (entry.nodes.Torso) {
            entry.nodes.Torso.scale.y = 1.0 + Math.sin(now * 0.0018 + i * 1.7) * 0.014;
          }
          if (entry.nodes.ArmR) {
            entry.nodes.ArmR.rotation.x = -0.15 + Math.sin(now * 0.0016 + i) * 0.05;
          }
          if (entry.nodes.ArmL) {
            entry.nodes.ArmL.rotation.x = -0.10 - Math.sin(now * 0.0016 + i) * 0.04;
          }
        }
      }
    }

    if (typeof P !== 'undefined' && P && G.skyDome && G.moonGrp && !isLow) {
      G.skyDome.position.set(P.position.x, 0, P.position.z);
      G.moonGrp.position.set(P.position.x - 18, 46, P.position.z - 88);
      if (typeof cam !== 'undefined' && cam) G.moonCore.lookAt(cam.position);
    }

    const realm = window.__nbRealm || null;
    if (G.nbSunL && typeof P !== 'undefined' && P && P.position) {
      if (typeof ren !== 'undefined' && ren && ren.shadowMap && ren.shadowMap.enabled) {
        G.nbSunL.position.set(P.position.x + 16, 32, P.position.z + 14);
        G.nbSunL.target.position.set(P.position.x, 0, P.position.z);
        G.nbSunL.target.updateMatrixWorld();
      }
      if (G.nbLanternL && G.nbLanternL.parent !== P) P.add(G.nbLanternL);
    }

    // Upgrade 1x mesh Batavia & Hutan dasar dengan Shared Material Cache
    const hdTexPack = !G.nbBaseWorldUpgraded ? (window.__nbTex || (NB.fn.getHdTex && NB.fn.getHdTex())) : null;
    if (!G.nbBaseWorldUpgraded && hdTexPack) {
      const grpList = [];
      if (typeof BATG !== 'undefined' && BATG) grpList.push(BATG);
      if (typeof FOR !== 'undefined' && FOR) grpList.push(FOR);
      if (grpList.length) {
        G.nbBaseWorldUpgraded = true;
        const tLib = hdTexPack;
        const usePhong = !isMob || isMax;
        const allowShad = !isMob || isMax;
        const matCache = {};
        grpList.forEach(gr => gr.traverse(o => {
          if (!o.isMesh) return;
          const isGround = (o.geometry && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry')) || o.position.y <= 0.15;
          o.receiveShadow = allowShad;
          o.castShadow = allowShad && !isGround;
          if (o.material && o.material.isMeshLambertMaterial && !o.material.map && !o.material.transparent) {
            const cHex = o.material.color ? o.material.color.getHex() : 0x666666;
            const useBark = (o.geometry && o.geometry.type === 'CylinderGeometry');
            const useLeaf = (o.geometry && (o.geometry.type === 'ConeGeometry' || o.geometry.type === 'DodecahedronGeometry' || o.geometry.type === 'SphereGeometry'));
            const texKind = useLeaf ? 'L' : useBark ? 'B' : 'S';
            const cacheKey = (usePhong ? 'P' : 'M') + '|' + cHex + '|' + texKind;
            if (!matCache[cacheKey]) {
              const chosenMap = useLeaf ? tLib.leafTex : useBark ? tLib.barkTex : tLib.stoneTex;
              matCache[cacheKey] = usePhong
                ? new THREE.MeshPhongMaterial({
                    color: cHex,
                    map: chosenMap,
                    bumpMap: useLeaf ? null : (useBark ? tLib.barkTex : tLib.stoneBump),
                    bumpScale: 0.24,
                    specular: 0x384252,
                    shininess: 26
                  })
                : new THREE.MeshLambertMaterial({ color: cHex, map: chosenMap });
              matCache[cacheKey].userData = { shared: true };
            }
            o.material = matCache[cacheKey];
          }
          if (!o.userData || !o.userData.dynamic) {
            o.updateMatrix();
            o.matrixAutoUpdate = false;
          }
        }));
      }
    }

    const palKey = st + '|' + (realm || (typeof MAP !== 'undefined' && MAP ? 'forest' : 'batavia')) + '|' + (isMax ? 'm' : (isUltra ? 'u' : (isHigh ? 'h' : 's')));
    if (palKey !== G.lastPaletteKey && !isLow && !window.__nbActiveEvent) {
      G.lastPaletteKey = palKey;
      const mScale = isMax ? 1.32 : (isUltra ? 1.22 : 1.0);
      G.moonCore.scale.set(mScale, mScale, 1);
      const useFog = isMob ? isMax : (isHigh || isUltra || isMax);

      if (st === 'play' && realm === 'lonceng') {
        G.skyMat.map = getSkyTex('lonceng', '#0c0512', '#260d1f', '#3d1522', isUltra, isMax);
        G.moonCore.material.color.setHex(0xff5268);
        G.moonHalo.material.color.setHex(0xdc2626);
        G.moonHalo.material.opacity = isUltra ? 0.62 : 0.48;
        G.moonHalo2.material.color.setHex(0xf43f5e);
        G.moteMat.color.setHex(0xfb7185);
        if (!window.__nbActiveEvent) applyAtmosphericFog(0x1a0915, 0.013, useFog);
        if (typeof zHemi !== 'undefined' && zHemi) { zHemi.color.setHex(0x8a5d7e); zHemi.groundColor.setHex(0x1e0a14); zHemi.intensity = 0.72; }
        if (typeof zUltraL !== 'undefined' && zUltraL) { zUltraL.color.setHex(0xfda4af); zUltraL.intensity = 0.48; }
        if (G.nbHemiL) { G.nbHemiL.color.setHex(0xd8a8c8); G.nbHemiL.groundColor.setHex(0x200e17); G.nbHemiL.intensity = 0.56; }
        if (G.nbSunL) { G.nbSunL.color.setHex(0xffd2dc); G.nbSunL.intensity = 1.32; }
        if (typeof zRimL !== 'undefined' && zRimL) { zRimL.color.setHex(0xf59e0b); zRimL.intensity = 0.44; }
      } else if (st === 'play' && realm === 'gamelan') {
        G.skyMat.map = getSkyTex('gamelan', '#041212', '#0b2926', '#163d35', isUltra, isMax);
        G.moonCore.material.color.setHex(0xcffafe);
        G.moonHalo.material.color.setHex(0x10b981);
        G.moonHalo.material.opacity = isUltra ? 0.58 : 0.44;
        G.moonHalo2.material.color.setHex(0x34d399);
        G.moteMat.color.setHex(0x34d399);
        if (!window.__nbActiveEvent) applyAtmosphericFog(0x091d1a, 0.0125, useFog);
        if (typeof zHemi !== 'undefined' && zHemi) { zHemi.color.setHex(0x64a696); zHemi.groundColor.setHex(0x0b1f1a); zHemi.intensity = 0.74; }
        if (typeof zUltraL !== 'undefined' && zUltraL) { zUltraL.color.setHex(0xa7f3d0); zUltraL.intensity = 0.48; }
        if (G.nbHemiL) { G.nbHemiL.color.setHex(0x88d8be); G.nbHemiL.groundColor.setHex(0x102219); G.nbHemiL.intensity = 0.60; }
        if (G.nbSunL) { G.nbSunL.color.setHex(0xd6ffee); G.nbSunL.intensity = 1.34; }
        if (typeof zRimL !== 'undefined' && zRimL) { zRimL.color.setHex(0xfbbf24); zRimL.intensity = 0.40; }
      } else if (st === 'play' && typeof MAP !== 'undefined' && MAP) {
        G.skyMat.map = getSkyTex('forest', '#243038', '#52656b', '#93a39f', isUltra, isMax);
        G.moonCore.material.color.setHex(0xeef6f4);
        G.moonHalo.material.color.setHex(0x94a3b8);
        G.moonHalo.material.opacity = 0.36;
        G.moonHalo2.material.color.setHex(0xcbd5e1);
        G.moteMat.color.setHex(0xd1fae5);
        if (!window.__nbActiveEvent) applyAtmosphericFog(0x263438, 0.0115, useFog);
        if (typeof zHemi !== 'undefined' && zHemi) { zHemi.color.setHex(0xa2b8bc); zHemi.groundColor.setHex(0x1f2b25); zHemi.intensity = 0.72; }
        if (typeof zUltraL !== 'undefined' && zUltraL) { zUltraL.color.setHex(0xb8d4d8); zUltraL.intensity = 0.42; }
        if (G.nbHemiL) { G.nbHemiL.color.setHex(0x9ec0c6); G.nbHemiL.groundColor.setHex(0x1c2822); G.nbHemiL.intensity = 0.58; }
        if (G.nbSunL) { G.nbSunL.color.setHex(0xe8f4f0); G.nbSunL.intensity = 1.24; }
        if (typeof zRimL !== 'undefined' && zRimL) { zRimL.color.setHex(0xcbd5e1); zRimL.intensity = 0.36; }
      } else {
        G.skyMat.map = getSkyTex('batavia', '#070b18', '#141e36', '#262033', isUltra, isMax);
        G.moonCore.material.color.setHex(0xfef3d6);
        G.moonHalo.material.color.setHex(0x93a8d8);
        G.moonHalo.material.opacity = isUltra ? 0.56 : 0.42;
        G.moonHalo2.material.color.setHex(0xf0b95a);
        G.moteMat.color.setHex(0xf7d07a);
        if (!window.__nbActiveEvent) applyAtmosphericFog(0x121828, 0.0108, useFog);
        if (typeof zHemi !== 'undefined' && zHemi) { zHemi.color.setHex(0x7490bc); zHemi.groundColor.setHex(0x17121d); zHemi.intensity = 0.68; }
        if (typeof zUltraL !== 'undefined' && zUltraL) { zUltraL.color.setHex(0x9cb8dc); zUltraL.intensity = 0.44; }
        if (G.nbHemiL) { G.nbHemiL.color.setHex(0x88aedc); G.nbHemiL.groundColor.setHex(0x1e1612); G.nbHemiL.intensity = 0.56; }
        if (G.nbSunL) { G.nbSunL.color.setHex(0xffe3b5); G.nbSunL.intensity = 1.32; }
        if (typeof zRimL !== 'undefined' && zRimL) { zRimL.color.setHex(0xf0b95a); zRimL.intensity = 0.42; }
      }
      G.skyMat.needsUpdate = true;
    }

    if (G.motePts && G.motePts.visible && typeof P !== 'undefined' && P && !isPaused) {
      const safeDt = (typeof dt === 'number' && Number.isFinite(dt)) ? Math.min(0.1, Math.max(0, dt)) : 0;
      G.motePts.position.set(P.position.x, Math.sin(now * 0.0012) * 0.65, P.position.z);
      G.motePts.rotation.y += safeDt * 0.04;
    }
  }

  // =========================================================================
  // 4. DYNAMIC RESOLUTION SCALING (DRS) — Mulus Saat Pertarungan Ramai
  // =========================================================================
  let fpsTimer = 0, fpsFrames = 0;

  function stabilizeFps(dt) {
    if (typeof state === 'undefined' || (state !== 'play' && state !== 'dom' && state !== 'hub')) return;
    // Matikan dynamic DPR resize di HP Android agar layar tidak pernah berkedip (flicker)!
    const isMobStab = Boolean((typeof zDev !== 'undefined' && zDev && zDev.mob) || IS_MOB_UA);
    if (isMobStab) return;
    if ((typeof zPaused !== 'undefined' && zPaused) || window.__nbSoloPaused) return;
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) return;

    fpsTimer += dt;
    fpsFrames++;
    if (fpsTimer >= 1.25) {
      const avgFps = fpsFrames / fpsTimer;
      fpsTimer = 0;
      fpsFrames = 0;
      const isMobNow = IS_MOB_UA || (typeof window !== 'undefined' && window.innerWidth <= 960);
      const lowThresh = isMobNow ? 44 : 38;
      if (!isMobNow && avgFps < lowThresh && G.autoDprOffset < 0.45) {
        G.highFpsStreak = 0;
        const step = avgFps < 28 ? 0.14 : 0.08;
        G.autoDprOffset = Math.min(0.45, +(G.autoDprOffset + step).toFixed(2));
        G.lastGfxMode = '';
      } else if (!isMobNow && avgFps > 54 && G.autoDprOffset > 0) {
        G.highFpsStreak = (G.highFpsStreak || 0) + 1;
        if (G.highFpsStreak >= 2) {
          G.highFpsStreak = 0;
          G.autoDprOffset = Math.max(0, +(G.autoDprOffset - 0.05).toFixed(2));
          G.lastGfxMode = '';
        }
      } else {
        G.highFpsStreak = 0;
      }
    }
  }

  NB.fn.makeSkyTexture = makeSkyTexture;
  NB.fn.getSkyTex = getSkyTex;
  NB.fn.buildBakedEnvMap = buildBakedEnvMap;
  NB.fn.prewarmShaders = prewarmShaders;
  NB.fn.updateBlobShadows = updateBlobShadows;
  NB.fn.initGenshinHorrorGraphics = initGenshinHorrorGraphics;
  NB.fn.syncAtmosphereAndGfx = syncAtmosphereAndGfx;
  NB.fn.stabilizeFps = stabilizeFps;
})();
