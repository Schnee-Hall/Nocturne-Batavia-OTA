/* Module: graphics/models-3d.js — Sinkronisasi model 3D (.glb) Detektif, NPC, Monster, Bos, & Tunggangan */
(() => {
  'use strict';
  if (window.__nbModels3dLoaded) return;
  window.__nbModels3dLoaded = true;
  const NB = window.NB = window.NB || {};
  NB.fn = NB.fn || {};
  const G = NB.G = NB.G || {};
  const IS_MOB_UA = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');

  // =========================================================================
  // 0. GENSHIN-STYLE CHARACTER TEXTURES, FABRIC BUMP, HAIR STRANDS & OUTLINE
  // =========================================================================
  let charTexCache = null;
  function getCharDetailTextures() {
    if (charTexCache || typeof THREE === 'undefined' || typeof document === 'undefined') return charTexCache;
    try {
      // A. Tekstur Kain Tenun Victorian + Lipatan + Jahitan Emas Halus (256x256)
      const fc = document.createElement('canvas');
      fc.width = 256; fc.height = 256;
      const fctx = fc.getContext('2d');
      if (!fctx) return null;
      fctx.fillStyle = '#dcdcdc';
      fctx.fillRect(0, 0, 256, 256);

      // Serat tenun silang mikro (menghilangkan kesan plastik licin!)
      for (let y = 0; y < 256; y += 4) {
        fctx.fillStyle = (y % 8 === 0) ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
        fctx.fillRect(0, y, 256, 2);
      }
      for (let x = 0; x < 256; x += 4) {
        fctx.fillStyle = (x % 8 === 0) ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)';
        fctx.fillRect(x, 0, 2, 256);
      }
      // Garis lipatan kain diagonal lembut & motif ornamen halus
      fctx.strokeStyle = 'rgba(0,0,0,0.14)';
      fctx.lineWidth = 3;
      for (let i = -64; i < 320; i += 32) {
        fctx.beginPath();
        fctx.moveTo(i, 0);
        fctx.lineTo(i + 48, 256);
        fctx.stroke();
      }
      // Garis jahitan putus-putus vertikal
      fctx.strokeStyle = 'rgba(255,235,190,0.28)';
      fctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 12) {
        fctx.beginPath(); fctx.moveTo(128, y); fctx.lineTo(128, y + 6); fctx.stroke();
      }

      const fabricMap = new THREE.CanvasTexture(fc);
      if (THREE.RepeatWrapping) {
        fabricMap.wrapS = THREE.RepeatWrapping;
        fabricMap.wrapT = THREE.RepeatWrapping;
      }
      if (fabricMap.repeat && fabricMap.repeat.set) fabricMap.repeat.set(3, 3);
      fabricMap.minFilter = THREE.LinearMipmapLinearFilter || THREE.LinearFilter;
      fabricMap.magFilter = THREE.LinearFilter;

      // B. Tekstur Helai Rambut Anime + Kilau Angel-Ring khas Genshin (256x256)
      const hc = document.createElement('canvas');
      hc.width = 256; hc.height = 256;
      const hctx = hc.getContext('2d');
      if (!hctx) return null;
      const hbg = hctx.createLinearGradient(0, 0, 0, 256);
      hbg.addColorStop(0.0, '#b8b8c0');
      hbg.addColorStop(0.32, '#f2f2f8'); // kilau pita cahaya rambut anime
      hbg.addColorStop(0.46, '#ffffff');
      hbg.addColorStop(0.62, '#c8c8d4');
      hbg.addColorStop(1.0, '#9a9aa8');
      hctx.fillStyle = hbg;
      hctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 3) {
        hctx.fillStyle = (x % 6 === 0) ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.12)';
        hctx.fillRect(x, 0, 1.5, 256);
      }
      const hairMap = new THREE.CanvasTexture(hc);
      if (THREE.RepeatWrapping) {
        hairMap.wrapS = THREE.RepeatWrapping;
        hairMap.wrapT = THREE.RepeatWrapping;
      }
      if (hairMap.repeat && hairMap.repeat.set) hairMap.repeat.set(2, 1);
      hairMap.minFilter = THREE.LinearFilter;
      hairMap.magFilter = THREE.LinearFilter;

      // C. Material Garis Tepi Anime Tipis (1 material bersama untuk semua karakter -> 0 lag!)
      const outlineMat = new THREE.MeshBasicMaterial({
        color: 0x151122,
        side: THREE.BackSide
      });
      outlineMat.userData = { shared: true, isAnimeOutline: true };

      charTexCache = { fabricMap, hairMap, outlineMat };
    } catch (e) {
      charTexCache = null;
    }
    return charTexCache;
  }

  function classifyCharPart(meshName, mat) {
    const n = String(meshName || '').toLowerCase();
    if (n.indexOf('eye') !== -1 || n.indexOf('pupil') !== -1 || n.indexOf('lash') !== -1 || n.indexOf('mouth') !== -1) return 'detail';
    if (n.indexOf('hair') !== -1 || n.indexOf('poni') !== -1 || n.indexOf('bang') !== -1 || n.indexOf('rambut') !== -1) return 'hair';
    if (n.indexOf('skin') !== -1 || n.indexOf('face') !== -1 || n.indexOf('wajah') !== -1 || n.indexOf('hand') !== -1) return 'skin';
    if (n.indexOf('gold') !== -1 || n.indexOf('metal') !== -1 || n.indexOf('buckle') !== -1 || n.indexOf('button') !== -1 || n.indexOf('emas') !== -1) return 'metal';
    if (mat && mat.color) {
      const r = mat.color.r || 0, g = mat.color.g || 0, b = mat.color.b || 0;
      // Warna kulit hangat (peach/cream)
      if (r > 0.68 && g > 0.48 && g < 0.85 && b > 0.34 && b < 0.72 && (r - b) > 0.12) return 'skin';
      // Warna emas/kuningan
      if (r > 0.65 && g > 0.48 && b < 0.35 && (r - b) > 0.32) return 'metal';
      // Rambut gelap pada node Head
      if (n.indexOf('head') !== -1 && r < 0.25 && g < 0.22 && b < 0.26) return 'hair';
    }
    return 'cloth';
  }

  function attachDetectiveGenshinDetails(nodes) {
    if (!nodes || !nodes.Torso || nodes._nbGenshinAccBuilt || typeof THREE === 'undefined') return;
    nodes._nbGenshinAccBuilt = true;
    try {
      const useStd = typeof THREE.MeshStandardMaterial === 'function';
      const Mat = useStd ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial;
      const goldMat = new Mat(useStd ? { color: 0xeec15c, roughness: 0.24, metalness: 0.86 } : { color: 0xeec15c });
      const gemMat = new Mat(useStd ? { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95, roughness: 0.12, metalness: 0.2 } : { color: 0x38bdf8 });
      const beltMat = new Mat(useStd ? { color: 0x261a14, roughness: 0.72, metalness: 0.12 } : { color: 0x261a14 });
      goldMat.userData = { shared: true }; gemMat.userData = { shared: true }; beltMat.userData = { shared: true };

      const accGrp = new THREE.Group();
      accGrp.name = 'nbDetectiveGenshinAcc';

      // 1. Bros Vision Celestial di Dada (khas Genshin Impact!)
      const broochFrame = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), goldMat);
      broochFrame.scale.set(0.95, 1.15, 0.32);
      broochFrame.position.set(0.08, 0.26, 0.145);
      accGrp.add(broochFrame);

      const broochGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), gemMat);
      broochGem.scale.set(0.85, 1.08, 0.45);
      broochGem.position.set(0.08, 0.26, 0.155);
      accGrp.add(broochGem);

      // 2. Epaulette Bahu Emas Kiri & Kanan
      for (let s = -1; s <= 1; s += 2) {
        const ep = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.026, 8), goldMat);
        ep.position.set(s * 0.20, 0.36, 0.0);
        ep.rotation.z = -s * 0.22;
        accGrp.add(ep);

        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), gemMat);
        pin.position.set(s * 0.22, 0.375, 0.02);
        accGrp.add(pin);
      }

      // 3. Sabuk Pinggang Victorian + Gesper Emas
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.165, 0.055, 14), beltMat);
      belt.position.set(0, 0.04, 0);
      accGrp.add(belt);

      const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12), goldMat);
      buckle.position.set(0, 0.04, 0.162);
      accGrp.add(buckle);

      nodes.Torso.add(accGrp);
    } catch (e) {}
  }

  function applyGenshinCharacterStyle(root, nodes, isPlayer) {
    if (!root || typeof THREE === 'undefined') return;
    root.userData = root.userData || {};
    if (root.userData.__nbGenshinStyled) return;
    root.userData.__nbGenshinStyled = true;
    const tLib = getCharDetailTextures();
    if (!tLib) return;

    const toOutline = [];
    root.traverse(function (o) {
      if (!o || !o.isMesh || !o.material || (o.userData && o.userData.isAnimeOutline)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      let mainKind = 'cloth';
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (!m || m.transparent) continue;
        const kind = classifyCharPart(o.name, m);
        if (i === 0) mainKind = kind;

        if (kind === 'cloth') {
          if (!m.map) m.map = tLib.fabricMap;
          if (!m.bumpMap) {
            m.bumpMap = tLib.fabricMap;
            m.bumpScale = 0.045;
          }
          if (typeof m.roughness === 'number') m.roughness = 0.86;
          if (typeof m.metalness === 'number') m.metalness = 0.04;
          if (typeof m.envMapIntensity === 'number') m.envMapIntensity = 0.25;
          m.needsUpdate = true;
        } else if (kind === 'hair') {
          if (!m.map) m.map = tLib.hairMap;
          if (!m.bumpMap) {
            m.bumpMap = tLib.hairMap;
            m.bumpScale = 0.032;
          }
          if (typeof m.roughness === 'number') m.roughness = 0.56;
          if (typeof m.metalness === 'number') m.metalness = 0.04;
          m.needsUpdate = true;
        } else if (kind === 'skin') {
          if (typeof m.roughness === 'number') m.roughness = 0.78;
          if (typeof m.metalness === 'number') m.metalness = 0.0;
          m.needsUpdate = true;
        } else if (kind === 'metal') {
          if (typeof m.roughness === 'number') m.roughness = 0.24;
          if (typeof m.metalness === 'number') m.metalness = 0.85;
          m.needsUpdate = true;
        }
      }

      // Outline BackSide hanya di Desktop agar draw call HP tetap ringan 50-60 FPS
      const isMobChar = Boolean((typeof zDev !== 'undefined' && zDev && zDev.mob) || IS_MOB_UA);
      o.userData = o.userData || {};
      if (!isMobChar && mainKind !== 'detail' && o.geometry && !o.userData.__nbHasOutline) {
        toOutline.push(o);
      }
    });

    for (let i = 0; i < toOutline.length; i++) {
      const msh = toOutline[i];
      msh.userData.__nbHasOutline = true;
      const out = new THREE.Mesh(msh.geometry, tLib.outlineMat);
      out.name = (msh.name || 'mesh') + '_outline';
      out.scale.setScalar(1.028);
      out.frustumCulled = false;
      out.userData = { isAnimeOutline: true };
      msh.add(out);
    }

    if (isPlayer && nodes) {
      attachDetectiveGenshinDetails(nodes);
    }
  }

  function loadGlbPlayerModel() {
    if (G.ultraPlayerGrp || G.ultraPlayerLoading || typeof P === 'undefined' || !P || !window.NBGlbLoader) return;
    G.ultraPlayerLoading = true;
    window.NBGlbLoader.load('models/detective.glb').then(function (res) {
      if (!res || !res.scene) { G.ultraPlayerLoading = false; return; }
      G.ultraPlayerGrp = res.scene;
      G.ultraPlayerNodes = res.nodes || {};
      window.__nbDetArmL = G.ultraPlayerNodes.ArmL || null;
      G.ultraPlayerGrp.scale.set(1.12, 1.14, 1.12);
      G.ultraPlayerGrp.traverse(function (o) { if (o) o.frustumCulled = false; });
      applyGenshinCharacterStyle(G.ultraPlayerGrp, G.ultraPlayerNodes, true);
      G.ultraPlayerGrp.visible = false;
      P.add(G.ultraPlayerGrp);
      G.lastGfxMode = '';
    }).catch(function (err) {
      G.ultraPlayerLoading = false;
      console.warn('GLB detective load failed:', err);
    });
  }
  // =========================================================================
  // 4. MODEL 3D ASLI (.GLB) UNTUK 3 NPC (WIRYO, RATIH, LELAKI BERKERUDUNG)
  // =========================================================================
  let npcUpgraded = false;
  function upgradeNpcCharacters() {
    if (npcUpgraded || typeof NP === 'undefined' || !Array.isArray(NP) || NP.length === 0 || !window.NBGlbLoader) return;
    let allReady = true;
    for (let i = 0; i < NP.length; i++) {
      if (!NP[i] || !NP[i].R || !NP[i].g) { allReady = false; break; }
    }
    if (!allReady) return;
    npcUpgraded = true;

    const npcFiles = ['models/npc_wiryo.glb', 'models/npc_ratih.glb', 'models/npc_penjaga.glb'];
    NP.forEach(function (n, idx) {
      const file = npcFiles[idx] || npcFiles[0];
      const origChildren = n.g.children.slice();
      window.NBGlbLoader.load(file).then(function (res) {
        if (!res || !res.scene) return;
        const glbRoot = res.scene;
        glbRoot.traverse(function (o) { if (o) o.frustumCulled = false; });
        applyGenshinCharacterStyle(glbRoot, res.nodes || {}, false);
        glbRoot.visible = false;
        n.g.add(glbRoot);
        if (!Array.isArray(G.glbNpcs)) G.glbNpcs = [];
        G.glbNpcs.push({
          npc: n,
          glbRoot: glbRoot,
          nodes: res.nodes || {},
          origChildren: origChildren
        });
        G.lastGfxMode = '';
      }).catch(function (err) {
        console.warn('GLB NPC load failed (' + file + '):', err);
      });
    });
  }

  // =========================================================================
  // 5. MODEL 3D ASLI (.GLB) MONSTER, BOS MAP, PHOENIX, PEGASUS, GARUDA & MOUNT
  // =========================================================================
  let monsterGlbsPreloaded = false;
  let monsterRosterRequested = false;
  const BEAST_URLS = ['models/phoenix.glb', 'models/pegasus.glb', 'models/garuda.glb'];

  function ensureMonsterRosterLoaded() {
    if (NB.fn.getMonsterSpec || window.__nbMonsterRosterLoaded || monsterRosterRequested) return;
    if (typeof document === 'undefined' || !document.createElement) return;
    monsterRosterRequested = true;
    try {
      const s = document.createElement('script');
      s.src = 'modules/monsters/monster-roster.js';
      s.async = false;
      s.onload = function () {
        if (NB.fn.preloadMonsterRoster) NB.fn.preloadMonsterRoster();
      };
      s.onerror = function () {};
      (document.head || document.body || document.documentElement).appendChild(s);
    } catch (_) {}
  }
  ensureMonsterRosterLoaded();

  function preloadMonsterGlbs() {
    ensureMonsterRosterLoaded();
    if (NB.fn.preloadMonsterRoster) NB.fn.preloadMonsterRoster();
    if (monsterGlbsPreloaded || !window.NBGlbLoader || !window.NBGlbLoader.preload) return;
    monsterGlbsPreloaded = true;
    const urls = [
      'models/phoenix.glb',
      'models/pegasus.glb',
      'models/garuda.glb',
      'models/boss_priest.glb',
      'models/boss_wendigo.glb',
      'models/monster_wraith.glb'
    ];
    for (let i = 0; i < urls.length; i++) {
      window.NBGlbLoader.preload(urls[i]).catch(function () {});
    }
  }

  function attachGlbToContainer(container, url, scaleVal, yOff, zOff) {
    if (!container || !window.NBGlbLoader || !window.NBGlbLoader.cloneSync) return null;
    if (container._nbGlbData && container._nbGlbData.url === url) return container._nbGlbData;
    const cloned = window.NBGlbLoader.cloneSync(url);
    if (!cloned || !cloned.scene) return null;
    if (container._nbGlbData && container._nbGlbData.root && typeof container.remove === 'function') {
      container.remove(container._nbGlbData.root);
    }
    const origChildren = container.children.slice();
    cloned.scene.scale.setScalar(scaleVal || 1.0);
    cloned.scene.position.set(0, yOff || 0, zOff || 0);
    cloned.scene.visible = false;
    container.add(cloned.scene);
    container._nbGlbData = {
      url: url,
      root: cloned.scene,
      nodes: cloned.nodes || {},
      origChildren: origChildren
    };
    return container._nbGlbData;
  }

  function setGlbSwapVisible(container, data, showGlb) {
    if (!container || !data || !data.root) return;
    data.root.visible = showGlb;
    const ch = container.children;
    for (let i = 0; i < ch.length; i++) {
      if (ch[i] && ch[i] !== data.root) {
        ch[i].visible = !showGlb;
      }
    }
  }

  function ensureBirdMountLegs(root, nodes, idx) {
    if (!root || !nodes || (idx !== 0 && idx !== 2) || nodes._nbLegsBuilt || typeof THREE === 'undefined') return;
    nodes._nbLegsBuilt = true;
    const parentNode = nodes.Torso || root;
    const isPhoenix = (idx === 0);
    const legMat = new THREE.MeshLambertMaterial({ color: isPhoenix ? 0xd97706 : 0xc9963b });
    const clawMat = new THREE.MeshLambertMaterial({ color: isPhoenix ? 0x92400e : 0x5c3d16 });
    const thighGeo = new THREE.CylinderGeometry(0.062, 0.044, 0.24, 8);
    const shinGeo = new THREE.CylinderGeometry(0.040, 0.030, 0.26, 8);
    const toeGeo = new THREE.CylinderGeometry(0.015, 0.008, 0.16, 6);
    legMat.userData = { shared: true }; clawMat.userData = { shared: true };
    thighGeo.userData = { shared: true }; shinGeo.userData = { shared: true }; toeGeo.userData = { shared: true };

    function makeBirdLeg(side) {
      const hip = new THREE.Group();
      // Pasang tepat di pangkal perut bawah (Torso local y: 0.14..0.19) agar menyatu tanpa melayang/tembus
      hip.position.set(side * 0.22, isPhoenix ? 0.28 : 0.25, -0.10);
      const thigh = new THREE.Mesh(thighGeo, legMat);
      thigh.position.set(0, -0.11, 0.02);
      thigh.rotation.x = -0.16;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.set(0, -0.22, 0.04);
      const shin = new THREE.Mesh(shinGeo, legMat);
      shin.position.set(0, -0.12, -0.02);
      shin.rotation.x = 0.14;
      knee.add(shin);
      const foot = new THREE.Group();
      foot.position.set(0, -0.24, -0.03);
      [-0.34, 0, 0.34].forEach(function (ang) {
        const toe = new THREE.Mesh(toeGeo, clawMat);
        toe.rotation.x = Math.PI / 2 - 0.08;
        toe.rotation.z = -ang;
        toe.position.set(Math.sin(ang) * 0.055, -0.005, 0.075);
        foot.add(toe);
      });
      const backToe = new THREE.Mesh(toeGeo, clawMat);
      backToe.rotation.x = -Math.PI / 2 + 0.12;
      backToe.scale.setScalar(0.75);
      backToe.position.set(0, -0.005, -0.055);
      foot.add(backToe);
      knee.add(foot);
      hip.add(knee);
      hip.userData.knee = knee;
      hip.traverse(function (o) { if (o) o.frustumCulled = false; });
      parentNode.add(hip);
      return hip;
    }
    nodes.nbLegL = makeBirdLeg(-1);
    nodes.nbLegR = makeBirdLeg(1);
  }

  function lerpRot(cur, tgt, k) {
    return cur + (tgt - cur) * k;
  }

  function applyFoldedWings(nodes, walkT, mv, idleBreath) {
    // Lipat sayap rapi ke belakang (-Z) & merapat ke sisi tubuh secara mulus (interpolasi halus tanpa patah!)
    const swayY = Math.sin(walkT * 2) * 0.06 * mv;
    const swayZ = idleBreath * 0.7 + Math.sin(walkT * 2) * 0.05 * mv;
    const k = 0.22;
    if (nodes.WingL) {
      nodes.WingL.rotation.order = 'YXZ';
      nodes.WingL.rotation.y = lerpRot(nodes.WingL.rotation.y, -1.12 - swayY, k);
      nodes.WingL.rotation.z = lerpRot(nodes.WingL.rotation.z, 0.34 + swayZ, k);
      nodes.WingL.rotation.x = lerpRot(nodes.WingL.rotation.x, 0.14, k);
    }
    if (nodes.WingR) {
      nodes.WingR.rotation.order = 'YXZ';
      nodes.WingR.rotation.y = lerpRot(nodes.WingR.rotation.y, 1.12 + swayY, k);
      nodes.WingR.rotation.z = lerpRot(nodes.WingR.rotation.z, -0.34 - swayZ, k);
      nodes.WingR.rotation.x = lerpRot(nodes.WingR.rotation.x, 0.14, k);
    }
  }

  function applySpreadFlapWings(nodes, flap) {
    const k = 0.28;
    if (nodes.WingL) {
      nodes.WingL.rotation.order = 'YXZ';
      nodes.WingL.rotation.y = lerpRot(nodes.WingL.rotation.y, 0, k);
      nodes.WingL.rotation.x = lerpRot(nodes.WingL.rotation.x, 0, k);
      nodes.WingL.rotation.z = lerpRot(nodes.WingL.rotation.z, -flap, 0.38);
    }
    if (nodes.WingR) {
      nodes.WingR.rotation.order = 'YXZ';
      nodes.WingR.rotation.y = lerpRot(nodes.WingR.rotation.y, 0, k);
      nodes.WingR.rotation.x = lerpRot(nodes.WingR.rotation.x, 0, k);
      nodes.WingR.rotation.z = lerpRot(nodes.WingR.rotation.z, flap, 0.38);
    }
  }

  function animateMythicalBeast(nodes, idx, now, speedMult, isMount, isFlying, moveAmp, root) {
    const spd = speedMult || 1.0;
    const t = now * 0.0055 * spd;
    const isBird = (idx === 0 || idx === 2);
    const mv = Math.max(0, Math.min(1, moveAmp || 0));
    const walkT = now * 0.0095;
    const idleBreath = Math.sin(now * 0.0028) * 0.035;

    if (isMount && isBird) {
      ensureBirdMountLegs(root, nodes, idx);
      if (!isFlying) {
        // Mode Jalan burung (Phoenix & Garuda): sayap terlipat rapi ke belakang, kaki melangkah halus menapak tanah!
        const step = Math.sin(walkT) * mv;
        const lift = Math.abs(Math.sin(walkT)) * mv;
        applyFoldedWings(nodes, walkT, mv, idleBreath);
        if (nodes.Torso) {
          nodes.Torso.rotation.z = step * 0.045;
          nodes.Torso.rotation.x = 0.04 * mv + idleBreath * 0.4;
        }
        if (nodes.Head) {
          nodes.Head.rotation.x = -0.04 + Math.sin(walkT * 2 + 0.6) * 0.08 * mv + idleBreath;
          nodes.Head.rotation.y = step * 0.05;
        }
        if (nodes.Tail) {
          nodes.Tail.rotation.x = -0.08 + Math.sin(walkT * 2) * 0.10 * mv;
        }
        if (nodes.nbLegL && nodes.nbLegR) {
          nodes.nbLegL.rotation.x = step * 0.50;
          nodes.nbLegR.rotation.x = -step * 0.50;
          if (nodes.nbLegL.userData.knee) nodes.nbLegL.userData.knee.rotation.x = Math.max(0, -step) * 0.45;
          if (nodes.nbLegR.userData.knee) nodes.nbLegR.userData.knee.rotation.x = Math.max(0, step) * 0.45;
        }
        if (root) {
          root.position.y = lift * 0.06;
        }
        return;
      } else {
        // Mode Terbang burung: sayap terbentang penuh & mengepak gagah, kaki ditekuk rapi ke belakang!
        const flap = Math.sin(t * 1.1) * 0.56;
        applySpreadFlapWings(nodes, flap);
        if (nodes.Torso) {
          nodes.Torso.rotation.z = 0;
          nodes.Torso.rotation.x = -0.04 + Math.sin(t * 1.1) * 0.035;
        }
        if (nodes.Head) {
          nodes.Head.rotation.x = Math.sin(t * 0.6) * 0.08;
          nodes.Head.rotation.y = 0;
        }
        if (nodes.Tail) nodes.Tail.rotation.x = Math.sin(t * 0.85) * 0.15;
        if (nodes.nbLegL && nodes.nbLegR) {
          nodes.nbLegL.rotation.x = 0.90;
          nodes.nbLegR.rotation.x = 0.90;
          if (nodes.nbLegL.userData.knee) nodes.nbLegL.userData.knee.rotation.x = -0.45;
          if (nodes.nbLegR.userData.knee) nodes.nbLegR.userData.knee.rotation.x = -0.45;
        }
        if (root) {
          root.position.y = Math.sin(t * 1.1) * 0.05;
        }
        return;
      }
    }

    // Pegasus (idx === 1) saat ditunggangi: tekuk sayap rapi saat Mode Jalan, bentangkan saat Mode Terbang!
    if (isMount && idx === 1) {
      if (!isFlying) {
        applyFoldedWings(nodes, walkT, mv, idleBreath);
        const gal = Math.sin(walkT * 1.05) * 0.46 * mv;
        if (nodes.LegFL) nodes.LegFL.rotation.x = gal;
        if (nodes.LegFR) nodes.LegFR.rotation.x = -gal * 0.88;
        if (nodes.LegBL) nodes.LegBL.rotation.x = -gal;
        if (nodes.LegBR) nodes.LegBR.rotation.x = gal * 0.88;
        if (nodes.Head) nodes.Head.rotation.x = Math.sin(walkT * 2) * 0.06 * mv + idleBreath;
        if (nodes.Tail) nodes.Tail.rotation.x = Math.sin(walkT * 1.5) * 0.12 * mv;
        if (root) root.position.y = Math.abs(Math.sin(walkT * 1.05)) * 0.05 * mv;
      } else {
        applySpreadFlapWings(nodes, Math.sin(t) * 0.48);
        const gal = Math.sin(t * 1.4) * 0.35;
        if (nodes.LegFL) nodes.LegFL.rotation.x = -0.35 + gal * 0.5;
        if (nodes.LegFR) nodes.LegFR.rotation.x = -0.35 - gal * 0.5;
        if (nodes.LegBL) nodes.LegBL.rotation.x = 0.35 - gal * 0.5;
        if (nodes.LegBR) nodes.LegBR.rotation.x = 0.35 + gal * 0.5;
        if (nodes.Head) nodes.Head.rotation.x = Math.sin(t * 0.6) * 0.08;
        if (nodes.Tail) nodes.Tail.rotation.x = Math.sin(t * 0.85) * 0.16;
        if (root) root.position.y = Math.sin(t) * 0.05;
      }
      return;
    }

    // Domain Bosses (selalu terbang/melayang)
    const flap = Math.sin(t) * (idx === 1 ? 0.42 : 0.56);
    applySpreadFlapWings(nodes, flap);
    if (nodes.Tail) nodes.Tail.rotation.x = Math.sin(t * 0.85) * 0.16;
    if (nodes.Head) nodes.Head.rotation.x = Math.sin(t * 0.6) * 0.08;
    if (idx === 1) {
      const gal = Math.sin(t * 1.4) * 0.48;
      if (nodes.LegFL) nodes.LegFL.rotation.x = gal;
      if (nodes.LegFR) nodes.LegFR.rotation.x = -gal * 0.85;
      if (nodes.LegBL) nodes.LegBL.rotation.x = -gal;
      if (nodes.LegBR) nodes.LegBR.rotation.x = gal * 0.85;
    }
  }

  function horrorizeMonsters(now) {
    if (typeof THREE === 'undefined' || !window.NBGlbLoader) return;
    preloadMonsterGlbs();

    const gfx = typeof zGfx !== 'undefined' ? zGfx : 'med';
    const isMax = Boolean(NB.fn.isMaxGfx && NB.fn.isMaxGfx());
    const useGlb = (gfx === 'high' || gfx === 'ultra' || gfx === 'max' || isMax);
    const isPaused = Boolean((typeof zPaused !== 'undefined' && zPaused) || window.__nbSoloPaused);

    // A. Regular Chasing Monsters (wr[]) -> pusat di modules/monsters/monster-roster.js (fallback aman ke monster_wraith.glb)
    if (typeof wr !== 'undefined' && Array.isArray(wr)) {
      for (let i = 0; i < wr.length; i++) {
        const w = wr[i];
        if (!w || !w.m || w.deadT > 0) continue;
        const spec = (typeof NB.fn.getMonsterSpec === 'function') ? NB.fn.getMonsterSpec(i) : null;
        const mUrl = (spec && spec.url) ? spec.url : 'models/monster_wraith.glb';
        const mScale = (spec && typeof spec.scale === 'number') ? spec.scale : 1.05;
        const mY = (spec && typeof spec.yOff === 'number') ? spec.yOff : 0.0;
        const mZ = (spec && typeof spec.zOff === 'number') ? spec.zOff : -0.25;
        let data = attachGlbToContainer(w.m, mUrl, mScale, mY, mZ);
        if (!data && mUrl !== 'models/monster_wraith.glb') {
          data = attachGlbToContainer(w.m, 'models/monster_wraith.glb', 1.05, 0.0, -0.25);
        }
        if (data) {
          setGlbSwapVisible(w.m, data, useGlb);
          if (!isPaused && useGlb && data.nodes) {
            const stunned = Boolean(w.stun && w.stun > 0);
            if (spec && data.url === spec.url && typeof NB.fn.animateMonsterSpec === 'function') {
              NB.fn.animateMonsterSpec(spec, data, i, now, stunned, w.m);
            } else {
              const t = now * 0.0042 + i * 1.7;
              const twitch = Math.sin(now * 0.023 + i * 3.1);
              const snap = (!stunned && Math.abs(twitch) > 0.93) ? (twitch * 0.32) : 0;
              data.root.position.y = Math.sin(t) * 0.11;
              if (data.nodes.ArmL) data.nodes.ArmL.rotation.x = stunned ? 0.42 : (-0.28 + Math.sin(t * 1.8) * 0.28);
              if (data.nodes.ArmR) data.nodes.ArmR.rotation.x = stunned ? 0.42 : (-0.28 - Math.sin(t * 1.8) * 0.28);
              if (data.nodes.Head) {
                data.nodes.Head.rotation.z = stunned ? 0.34 : (Math.sin(t * 2.1) * 0.09 + snap);
                data.nodes.Head.rotation.y = snap * 0.6;
              }
            }
          }
        }
      }
    }

    // B. Map Boss (Pendeta Lonceng / Wendigo, termasuk Menara Lonceng & Hutan Gamelan)
    if (typeof boss !== 'undefined' && boss && boss.m && (boss.hp === undefined || boss.hp > 0)) {
      const isForest = (window.__nbRealm === 'gamelan') || (window.__nbRealm !== 'lonceng' && typeof MAP !== 'undefined' && MAP);
      const bUrl = isForest ? 'models/boss_wendigo.glb' : 'models/boss_priest.glb';
      const bData = attachGlbToContainer(boss.m, bUrl, 1.08, 0.0, isForest ? -0.08 : 0.0);
      if (bData) {
        setGlbSwapVisible(boss.m, bData, useGlb);
        if (!isPaused && useGlb && bData.nodes) {
          const t = now * 0.0034;
          const twitch = Math.sin(now * 0.019);
          const snap = Math.abs(twitch) > 0.94 ? twitch * 0.26 : 0;
          bData.root.position.y = isForest ? 0.0 : Math.sin(t) * 0.16;
          if (bData.nodes.ArmL) bData.nodes.ArmL.rotation.x = -0.25 + Math.sin(t * 1.4) * 0.24;
          if (bData.nodes.ArmR) bData.nodes.ArmR.rotation.x = -0.25 - Math.sin(t * 1.4) * 0.24;
          if (bData.nodes.Head) {
            bData.nodes.Head.rotation.y = Math.sin(t * 0.8) * 0.16;
            bData.nodes.Head.rotation.z = snap;
          }
        }
      }
    }

    // C. Domain Mythical Bosses (Phoenix, Pegasus, Garuda) — kalibrasi presisi dengan domSpawn (y=2.4, scale 1.8)
    if (typeof dm !== 'undefined' && dm && dm.b && dm.b.m && (dm.b.hp === undefined || dm.b.hp > 0) && typeof dm.i === 'number') {
      const dIdx = dm.i;
      const dUrl = BEAST_URLS[dIdx] || BEAST_URLS[0];
      const dScale = 1.75;
      const dYOff = dIdx === 0 ? -0.59 * dScale : dIdx === 1 ? -0.25 * dScale : -0.69 * dScale;
      const dZOff = dIdx === 0 ?  0.55 * dScale : dIdx === 1 ?  0.19 * dScale :  0.32 * dScale;
      const dData = attachGlbToContainer(dm.b.m, dUrl, dScale, dYOff, dZOff);
      if (dData) {
        setGlbSwapVisible(dm.b.m, dData, useGlb);
        if (!isPaused && useGlb && dData.nodes) {
          animateMythicalBeast(dData.nodes, dIdx, now, 1.15);
        }
      }
    }

    // D. Ridable Mythical Mounts (MR[0..2]) — aktif di Medium/High/Ultra/MAX dengan animasi jalan vs terbang yang luwes!
    if (typeof MR !== 'undefined' && Array.isArray(MR)) {
      const useGlbMount = (gfx !== 'low') || isMax;
      const isFlyingNow = (typeof fy !== 'undefined' && fy > 0.35);
      const curAct = (typeof mAct === 'number') ? mAct : 0;
      const moveAmp = isFlyingNow ? 1.0 : Math.min(1, Math.max(0, curAct));
      const actSpd = 0.85 + curAct * 0.75;
      for (let q = 0; q < 3; q++) {
        if (!MR[q] || !MR[q].g) continue;
        const mZ = q === 0 ? 0.55 * 1.28 : q === 1 ? 0.19 * 1.28 : 0.32 * 1.28;
        const mData = attachGlbToContainer(MR[q].g, BEAST_URLS[q], 1.28, 0.0, mZ);
        if (mData) {
          setGlbSwapVisible(MR[q].g, mData, useGlbMount);
          if (!isPaused && useGlbMount && mData.nodes && MR[q].g.visible !== false) {
            animateMythicalBeast(mData.nodes, q, now, actSpd, true, isFlyingNow, moveAmp, mData.root);
          }
        }
      }
    }
  }

  NB.fn.applyGenshinCharacterStyle = applyGenshinCharacterStyle;
  NB.fn.loadGlbPlayerModel = loadGlbPlayerModel;
  NB.fn.upgradeNpcCharacters = upgradeNpcCharacters;
  NB.fn.preloadMonsterGlbs = preloadMonsterGlbs;
  NB.fn.attachGlbToContainer = attachGlbToContainer;
  NB.fn.setGlbSwapVisible = setGlbSwapVisible;
  NB.fn.animateMythicalBeast = animateMythicalBeast;
  NB.fn.horrorizeMonsters = horrorizeMonsters;
})();
