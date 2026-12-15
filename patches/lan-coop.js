/* Nocturne Batavia — 4-Player LAN Co-op Module (100% Offline Wi-Fi / Hotspot) */
(() => {
  'use strict';
  if (window.__nbLanCoopLoaded) return;
  window.__nbLanCoopLoaded = true;

  const MAX_PLAYERS = 4;
  const COLORS = ['#f0b95a', '#5eead4', '#fb7185', '#7dd3fc'];
  const MAP_NAMES = { hub: 'Balai Lentera', dom: 'Domain Bos', play0: 'Batavia', play1: 'Hutan Pinus' };

  const lan = {
    role: 'none',
    connected: false,
    id: '',
    ip: '',
    players: [],
    peers: Object.create(null), // id -> { name, color, x, y, z, ry, st, mp, hp, mhp, mv, mesh, label, lastSeen, lastHeal }
    rooms: [],
    modalOpen: false,
    lastSend: 0,
    lastBossRef: null,
    lastBossHp: 0,
    lastDomRef: null,
    lastDomHp: 0,
    lastDomIdx: -1,
    inRemoteDomEnd: false,
    inRemoteBossEnd: false,
    lastGot: 0,
    lastFright: 0,
    lastHealSent: 0,
    lastSentHp: -1,
    lastSentMhp: -1,
    versionNoticed: Object.create(null)
  };
  const PROTO_VER = 32;

  function getSavedName() {
    try { return localStorage.getItem('nb-lan-name') || 'Detektif'; } catch (e) { return 'Detektif'; }
  }
  let cachedMyName = getSavedName();
  function saveName(n) {
    cachedMyName = String(n || 'Detektif').trim() || 'Detektif';
    try { localStorage.setItem('nb-lan-name', cachedMyName); } catch (e) {}
  }

  // Inject CSS
  const style = document.createElement('style');
  style.textContent = `
    #bLan{position:fixed;top:calc(env(safe-area-inset-top,0px) + 44px);right:calc(env(safe-area-inset-right,0px) + 206px);height:34px;padding:0 11px;border-radius:17px;border:1px solid #f0b95a99;background:rgba(14,16,20,.82);color:#f0b95a;font:inherit;font-size:12px;letter-spacing:.03em;z-index:6;cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap}
    #bLan.on{border-color:#5eead4;color:#5eead4;background:rgba(14,26,28,.88)}
    #lanBar{position:fixed;top:calc(env(safe-area-inset-top,0px) + 84px);right:calc(env(safe-area-inset-right,0px) + 88px);z-index:5;display:none;flex-direction:column;align-items:flex-end;gap:5px;pointer-events:none}
    #lanBar.show{display:flex}
    .lanRoster{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}
    .lanPill{background:rgba(14,16,20,.78);border:1px solid #f0b95a55;border-radius:10px;padding:2px 7px;font-size:11px;color:#e8dfc8;display:flex;align-items:center;gap:4px}
    .lanDot{width:7px;height:7px;border-radius:50%;display:inline-block}
    .lanPings{display:flex;gap:4px;pointer-events:auto}
    .lanPings button{background:rgba(14,16,20,.82);border:1px solid #f0b95a77;color:#f0b95a;border-radius:10px;padding:3px 7px;font:inherit;font-size:11px;cursor:pointer}
    .lanPings button:active{transform:scale(.94)}
    #lanModal{position:fixed;inset:0;z-index:30;touch-action:pan-y;background:rgba(8,10,14,.84);display:none;align-items:center;justify-content:center;padding:14px}
    #lanModal.open{display:flex}
    .lanBox{width:min(520px,94vw);max-height:90vh;overflow-y:auto;background:#14171f;border:1px solid #f0b95a88;border-radius:14px;padding:14px 16px;color:#ede4cf;font-family:inherit;position:relative;box-shadow:0 12px 36px rgba(0,0,0,.6)}
    .lanBox h2{margin:0 0 8px;font-size:19px;color:#f0b95a;font-weight:400}
    .lanX{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:50%;border:1px solid #f0b95a66;background:#1d212b;color:#f0b95a;font-size:15px;cursor:pointer}
    .lanRow{display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap}
    .lanIn{flex:1;min-width:130px;padding:7px 10px;border-radius:8px;border:1px solid #f0b95a55;background:#0c0e13;color:#f3ebd8;font:inherit;font-size:14px}
    .lanBtn{padding:7px 13px;border-radius:8px;border:1px solid #f0b95a99;background:#232836;color:#f0b95a;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}
    .lanBtn.pri{background:#f0b95a;color:#12141a;font-weight:700}
    .lanBtn.dan{border-color:#fb7185aa;color:#fb7185}
    .lanBtn:active{transform:scale(.97)}
    .lanCard{background:#0e1118;border:1px solid #f0b95a33;border-radius:10px;padding:9px 11px;margin:8px 0;font-size:13px}
    .lanRoomItem{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;margin-top:6px;background:#171c26;border:1px solid #5eead444;border-radius:8px}
    .lanErr{color:#fb7185;font-size:12px;margin-top:4px;min-height:16px}
    .lanSub{font-size:12px;opacity:.75}
  `;
  document.head.appendChild(style);

  // Inject HUD Button + Quick Bar + Modal
  const bLan = document.createElement('button');
  bLan.id = 'bLan';
  bLan.textContent = 'LAN';
  bLan.title = 'Mabar LAN Co-op (Maks 4 Pemain)';
  document.body.appendChild(bLan);

  const lanBar = document.createElement('div');
  lanBar.id = 'lanBar';
  lanBar.innerHTML = `
    <div class="lanRoster" id="lanHudRoster"></div>
    <div class="lanPings">
      <button data-p="Tolong! HP kritis!">Tolong!</button>
      <button data-p="Ke sini!">Sini!</button>
      <button data-p="Bos di sini!">Bos!</button>
      <button data-p="Ayo maju bareng!">Maju!</button>
    </div>
  `;
  document.body.appendChild(lanBar);

  const modal = document.createElement('div');
  modal.id = 'lanModal';
  modal.innerHTML = `
    <div class="lanBox">
      <button class="lanX" id="lanClose">✕</button>
      <h2>Mabar LAN Co-op (Maks 4 Pemain)</h2>
      <div class="lanSub">Hubungkan semua HP ke Wi-Fi atau Hotspot yang sama (tanpa kuota).</div>
      <div class="lanRow">
        <input id="lanName" class="lanIn" maxlength="16" placeholder="Nama Detektifmu">
      </div>
      <div id="lanIdleView">
        <div class="lanRow">
          <button id="lanHostBtn" class="lanBtn pri">Buat Room (Host)</button>
          <button id="lanScanBtn" class="lanBtn">Cari Room</button>
        </div>
        <div class="lanCard">
          <div style="margin-bottom:5px;color:#f0b95a">Gabung via IP Host</div>
          <div class="lanRow" style="margin:0">
            <input id="lanIpIn" class="lanIn" placeholder="Contoh: 192.168.43.1">
            <button id="lanJoinBtn" class="lanBtn">Gabung</button>
          </div>
          <div id="lanRoomList" style="margin-top:8px"><span class="lanSub">Menunggu room di jaringan Wi-Fi/Hotspot...</span></div>
        </div>
      </div>
      <div id="lanActiveView" style="display:none">
        <div class="lanCard">
          <div id="lanActiveInfo" style="color:#5eead4;font-weight:700"></div>
          <div id="lanActiveList" style="margin-top:6px"></div>
        </div>
        <div class="lanRow">
          <button id="lanCopyIpBtn" class="lanBtn">Salin IP Room</button>
          <button id="lanStopBtn" class="lanBtn dan">Keluar / Putuskan</button>
        </div>
      </div>
      <div class="lanErr" id="lanErr"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const el = id => document.getElementById(id);
  el('lanName').value = getSavedName();

  function setErr(msg) { el('lanErr').textContent = msg || ''; }
  function toast(msg) {
    if (typeof say === 'function') say(msg);
  }

  function hasBridge() {
    return typeof window.LanBridge !== 'undefined' && window.LanBridge !== null;
  }

  function openModal() {
    lan.modalOpen = true;
    modal.classList.add('open');
    setErr('');
    if (!lan.connected && hasBridge()) {
      try { window.LanBridge.startScan(); } catch (e) {}
    }
    renderModal();
  }

  function closeModal() {
    lan.modalOpen = false;
    modal.classList.remove('open');
    if (hasBridge()) {
      try { window.LanBridge.stopScan(); } catch (e) {}
    }
  }

  bLan.onclick = openModal;
  el('lanClose').onclick = closeModal;
  modal.onclick = e => { if (e.target === modal) closeModal(); };

  el('lanHostBtn').onclick = () => {
    if (!hasBridge()) { setErr('Fitur LAN hanya aktif di aplikasi Android APK.'); return; }
    const name = el('lanName').value.trim() || 'Host';
    saveName(name);
    setErr('');
    try {
      const res = JSON.parse(window.LanBridge.startHost(name));
      if (!res.ok) setErr(res.error || 'Gagal membuat room');
      else toast('Room LAN aktif di ' + res.ip + ' (Maks 4 pemain)');
    } catch (e) {
      setErr('Gagal memulai server LAN');
    }
  };

  el('lanJoinBtn').onclick = () => {
    if (!hasBridge()) { setErr('Fitur LAN hanya aktif di aplikasi Android APK.'); return; }
    const ip = el('lanIpIn').value.trim();
    const name = el('lanName').value.trim() || 'Detektif';
    if (!ip) { setErr('Masukkan IP Host terlebih dahulu.'); return; }
    saveName(name);
    setErr('Menghubungkan ke ' + ip + '...');
    try { window.LanBridge.joinRoom(ip, name); } catch (e) { setErr('Gagal terhubung'); }
  };

  el('lanScanBtn').onclick = () => {
    if (!hasBridge()) { setErr('Fitur LAN hanya aktif di aplikasi Android APK.'); return; }
    setErr('');
    try { window.LanBridge.startScan(); } catch (e) {}
    el('lanRoomList').innerHTML = '<span class="lanSub">Memindai jaringan Wi-Fi/Hotspot...</span>';
  };

  el('lanStopBtn').onclick = () => {
    if (window.__nbOnlineTransport && window.__nbOnlineTransport.isActive()) {
      try { window.__nbOnlineTransport.stop(); } catch (e) {}
    }
    if (hasBridge()) { try { window.LanBridge.stop(); } catch (e) {} }
    clearAllPeers();
    lan.role = 'none';
    lan.connected = false;
    lan.players = [];
    renderModal();
    renderHud();
    toast('Terputus dari room LAN.');
  };

  el('lanCopyIpBtn').onclick = () => {
    const ip = lan.ip || (hasBridge() ? window.LanBridge.getLocalIp() : '');
    if (!ip) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ip).then(() => toast('IP disalin: ' + ip)).catch(() => toast('IP Room: ' + ip));
    } else {
      toast('IP Room: ' + ip);
    }
  };

  lanBar.querySelectorAll('.lanPings button').forEach(btn => {
    btn.onclick = () => {
      if (!lan.connected) return;
      const text = btn.getAttribute('data-p');
      const myName = cachedMyName || 'Detektif';
      sendLan({ t: 'ping', name: myName, text });
      toast(myName + ': ' + text);
    };
  });

  function sendLan(obj) {
    if (!lan.connected) return;
    const payload = JSON.stringify(obj);
    if (window.__nbOnlineTransport && window.__nbOnlineTransport.isActive()) {
      try { window.__nbOnlineTransport.send(payload); } catch (e) {}
      return;
    }
    if (!hasBridge()) return;
    try { window.LanBridge.send(payload); } catch (e) {}
  }

  function mapLabel(st, mp) {
    if (st === 'hub' || st === 'talk') return MAP_NAMES.hub;
    if (st === 'dom') return MAP_NAMES.dom;
    if (st === 'play') { const m = Number(mp || 0); return m === 1 ? MAP_NAMES.play1 : m === 2 ? 'Pendopo Gamelan' : m === 3 ? 'Menara Lonceng' : MAP_NAMES.play0; }
    return 'Menu';
  }

  let lastModalInfo = '', lastModalHtml = '', lastHudBtn = '', lastHudHtml = '', lastHudConn = null;
  function renderModal() {
    el('lanIdleView').style.display = lan.connected ? 'none' : 'block';
    el('lanActiveView').style.display = lan.connected ? 'block' : 'none';
    if (lan.connected) {
      const roleTxt = lan.role === 'host' ? 'HOST' : 'GABUNG';
      const infoTxt = `${roleTxt} • ${lan.ip} • Pemain: ${lan.players.length}/${MAX_PLAYERS}`;
      if (infoTxt !== lastModalInfo) { lastModalInfo = infoTxt; el('lanActiveInfo').textContent = infoTxt; }
      const html = lan.players.map(p => {
        const peer = lan.peers[p.id];
        const loc = p.id === lan.id
          ? mapLabel(typeof state !== 'undefined' ? state : 'idle', typeof MAP !== 'undefined' ? MAP : 0)
          : (peer ? mapLabel(peer.st, peer.mp) : 'Terhubung');
        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;border-bottom:1px solid #ffffff12">
          <span><i class="lanDot" style="background:${p.color || '#f0b95a'};margin-right:6px"></i>${esc(p.name)}${p.id === lan.id ? ' (Kamu)' : ''}</span>
          <span class="lanSub">${loc}</span>
        </div>`;
      }).join('');
      if (html !== lastModalHtml) { lastModalHtml = html; el('lanActiveList').innerHTML = html; }
    }
  }

  function renderHud() {
    if (lan.connected !== lastHudConn) {
      lastHudConn = lan.connected;
      bLan.classList.toggle('on', lan.connected);
      lanBar.classList.toggle('show', lan.connected);
    }
    if (lan.connected) {
      const isOnline = !!(window.__nbOnlineTransport && window.__nbOnlineTransport.isActive());
      const btnTxt = `${isOnline ? 'ONL' : 'LAN'} ${Math.max(1, lan.players.length)}/${MAX_PLAYERS}`;
      if (btnTxt !== lastHudBtn) { lastHudBtn = btnTxt; bLan.textContent = btnTxt; }
      const html = lan.players.map(p => {
        const peer = lan.peers[p.id];
        const hpTxt = p.id === lan.id
          ? (typeof hp !== 'undefined' ? Math.max(0, Math.ceil(hp)) : '')
          : (peer && typeof peer.hp === 'number' ? Math.max(0, Math.ceil(peer.hp)) : '');
        return `<span class="lanPill"><i class="lanDot" style="background:${p.color || '#f0b95a'}"></i>${esc(p.name)}${hpTxt !== '' ? ' · ' + hpTxt + 'HP' : ''}</span>`;
      }).join('');
      if (html !== lastHudHtml) { lastHudHtml = html; el('lanHudRoster').innerHTML = html; }
    } else if (lastHudBtn !== 'LAN') {
      lastHudBtn = 'LAN';
      bLan.textContent = 'LAN';
    }
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // 3D Remote Detective Avatar
  function makeLabelSprite(name, color) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.0, 0.5, 1);
    sp.position.y = 2.45;
    sp.userData = { canvas: c, ctx, tex, name, color, lastHpKey: '' };
    updateLabelSprite(sp, 100, 100);
    return sp;
  }

  function updateLabelSprite(sp, curHp, maxHp) {
    const u = sp.userData;
    const ratio = maxHp > 0 ? Math.max(0, Math.min(1, curHp / maxHp)) : 1;
    const key = Math.round(ratio * 50) + '|' + u.name;
    if (key === u.lastHpKey) return;
    u.lastHpKey = key;
    const ctx = u.ctx;
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = 'rgba(12,14,18,0.72)';
    ctx.fillRect(18, 6, 220, 48);
    ctx.strokeStyle = u.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 6, 220, 48);
    ctx.fillStyle = '#f4ecd8';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(u.name, 128, 30);
    ctx.fillStyle = '#2b2f3a';
    ctx.fillRect(36, 38, 184, 8);
    ctx.fillStyle = ratio < 0.35 ? '#fb7185' : u.color;
    ctx.fillRect(36, 38, Math.round(184 * ratio), 8);
    u.tex.needsUpdate = true;
  }

  function createPeerMesh(name, colorHex) {
    const g = new THREE.Group();
    const col = new THREE.Color(colorHex || '#5eead4');
    const lm = c => new THREE.MeshLambertMaterial({ color: c });
    const coat = lm(0x1f2430), shirt = lm(0xe8e4d8), skin = lm(0xe3cfb4);
    const hair = lm(0x0c0c0e), hm = lm(0x15161a), bootM = lm(0x0c0e13);
    const accent = lm(col);

    // Shadow
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 14),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    g.add(sh);

    const bod = new THREE.Group();
    const mk = (geo, mat, x, y, z) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      bod.add(o);
      return o;
    };

    // Coat skirt, torso, shirt, team-colored cravat
    const skirt = mk(new THREE.CylinderGeometry(0.3, 0.46, 0.85, 10), coat, 0, 0.9, 0);
    mk(new THREE.BoxGeometry(0.56, 0.55, 0.32), coat, 0, 1.4, 0);
    mk(new THREE.BoxGeometry(0.18, 0.28, 0.02), shirt, 0, 1.5, 0.17);
    mk(new THREE.BoxGeometry(0.22, 0.09, 0.06), accent, 0, 1.66, 0.15);

    // Head, hair, eyes, top hat
    mk(new THREE.SphereGeometry(0.23, 10, 8), skin, 0, 1.95, 0);
    const hMesh = mk(new THREE.SphereGeometry(0.25, 10, 8), hair, 0, 2.0, -0.03);
    hMesh.scale.y = 0.8;
    mk(new THREE.SphereGeometry(0.03, 6, 4), hair, -0.08, 1.96, 0.215);
    mk(new THREE.SphereGeometry(0.03, 6, 4), hair, 0.08, 1.96, 0.215);
    mk(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 14), hm, 0, 2.2, 0);
    mk(new THREE.CylinderGeometry(0.21, 0.24, 0.32, 12), hm, 0, 2.38, 0);
    // Thin team-colored hat band
    mk(new THREE.CylinderGeometry(0.245, 0.25, 0.05, 12), accent, 0, 2.24, 0);

    // Articulated Legs + Boots
    const mkLeg = x => {
      const lg = new THREE.Group();
      lg.position.set(x, 0.58, 0);
      lg.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.18).translate(0, -0.15, 0), hm));
      const k = new THREE.Group();
      k.position.set(0, -0.29, 0);
      k.add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.27, 0.15).translate(0, -0.135, 0), hm));
      const bt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.25), bootM);
      bt.position.set(0, -0.25, 0.04);
      k.add(bt);
      lg.add(k);
      bod.add(lg);
      return lg;
    };
    const legL = mkLeg(-0.14);
    const legR = mkLeg(0.14);

    // Smooth Articulated Arms (rounded Victorian sleeves) + Lantern in right hand
    const mkArm = (x, withLantern) => {
      const ag = new THREE.Group();
      ag.position.set(x, 1.58, 0);
      ag.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), coat));
      ag.add(new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.27, 14).translate(0, -0.135, 0), coat));
      const el = new THREE.Mesh(new THREE.SphereGeometry(0.053, 12, 10), coat);
      el.position.y = -0.27;
      ag.add(el);
      const fa = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.24, 14).translate(0, -0.12, 0), coat);
      fa.position.y = -0.27;
      ag.add(fa);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), skin);
      hand.scale.set(0.92, 1.05, 0.88);
      hand.position.y = -0.54;
      ag.add(hand);
      if (withLantern) {
        const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8), hm);
        lh.position.set(0, -0.63, 0.07);
        ag.add(lh);
        const lb = new THREE.Mesh(
          new THREE.SphereGeometry(0.10, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xffd58a })
        );
        lb.position.set(0, -0.75, 0.07);
        ag.add(lb);
        ag.rotation.x = -0.35;
      }
      bod.add(ag);
      return ag;
    };
    const armL = mkArm(-0.36, false);
    const armR = mkArm(0.36, true);

    g.add(bod);

    const label = makeLabelSprite(name, colorHex || '#5eead4');
    label.position.y = 2.95;
    g.add(label);

    g.traverse(o => { if (o) o.frustumCulled = false; });
    g.userData = { bod, skirt, legL, legR, armL, armR, label, phase: 0 };
    if (typeof scene !== 'undefined') scene.add(g);
    return g;
  }

  function removePeer(id) {
    const p = lan.peers[id];
    if (!p) return;
    if (p.mesh) {
      if (typeof scene !== 'undefined') scene.remove(p.mesh);
      p.mesh.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
    delete lan.peers[id];
  }

  function clearAllPeers() {
    Object.keys(lan.peers).forEach(removePeer);
  }

  // Callbacks from Java LanManager
  window.onLanStatus = function (raw) {
    try {
      const st = JSON.parse(raw);
      lan.role = st.role || 'none';
      lan.connected = !!st.connected;
      lan.id = st.id || lan.id;
      lan.ip = st.ip || lan.ip;
      lan.players = Array.isArray(st.players) ? st.players : [];
      if (st.error) setErr(st.error);
      else setErr('');

      // Sync peer metadata & prune disconnected peers
      const activeIds = new Set(lan.players.map(p => p.id));
      Object.keys(lan.peers).forEach(id => {
        if (!activeIds.has(id)) removePeer(id);
      });
      lan.players.forEach(p => {
        if (p.id === lan.id) return;
        if (!lan.peers[p.id]) {
          lan.peers[p.id] = {
            name: p.name, color: p.color || COLORS[1],
            x: 0, y: 0, z: 0, ry: 0, st: 'idle', mp: 0, hp: 100, mhp: 100, mv: 0,
            mesh: null, lastSeen: performance.now()
          };
        } else {
          lan.peers[p.id].name = p.name;
          lan.peers[p.id].color = p.color || lan.peers[p.id].color;
          if (lan.peers[p.id].mesh) {
            lan.peers[p.id].mesh.userData.label.userData.name = p.name;
          }
        }
      });

      if (!lan.connected) { clearAllPeers(); if (typeof persist === 'function') persist(); }
      renderModal();
      renderHud();
    } catch (e) {}
  };

  window.onLanRooms = function (raw) {
    try {
      lan.rooms = JSON.parse(raw) || [];
      if (!lan.modalOpen || lan.connected) return;
      const box = el('lanRoomList');
      if (!lan.rooms.length) {
        box.innerHTML = '<span class="lanSub">Belum ada room terdeteksi di Wi-Fi/Hotspot ini.</span>';
        return;
      }
      box.innerHTML = lan.rooms.map(r => `
        <div class="lanRoomItem">
          <div>
            <div style="color:#f0b95a">${esc(r.host)} <span class="lanSub">(${r.count}/${r.max})</span></div>
            <div class="lanSub">${esc(r.ip)}</div>
          </div>
          <button class="lanBtn pri" data-join="${esc(r.ip)}">Gabung</button>
        </div>
      `).join('');
      box.querySelectorAll('[data-join]').forEach(btn => {
        btn.onclick = () => {
          el('lanIpIn').value = btn.getAttribute('data-join');
          el('lanJoinBtn').click();
        };
      });
    } catch (e) {}
  };

  window.onLanMsg = function (raw) {
    try {
      const m = JSON.parse(raw);
      const from = m.from;
      if (!from || from === lan.id) return;

      if (m.t === 'leave') {
        removePeer(from);
        toast((m.name || 'Teman') + ' keluar dari room.');
        renderHud();
        return;
      }

      if (m.t === 'ping') {
        toast((m.name || 'Teman') + ': ' + (m.text || ''));
        return;
      }

      if (m.t === 'hpSync') {
        const p = lan.peers[from];
        if (p) {
          const nHp = Number(m.hp), nMhp = Number(m.mhp);
          if (Number.isFinite(nMhp) && nMhp > 0) p.mhp = Math.max(1, Math.round(nMhp));
          if (Number.isFinite(nHp) && nHp >= 0) p.hp = Math.max(0, Math.round(nHp));
          if (p.hp > p.mhp) p.mhp = p.hp;
          if (p.mesh && p.mesh.userData && p.mesh.userData.label) {
            updateLabelSprite(p.mesh.userData.label, p.hp, p.mhp);
          }
          renderHud();
        }
        return;
      }

      if (m.t === 'pos') {
        const safeNum = (v, fb) => { const n = Number(v); return Number.isFinite(n) ? n : fb; };
        const rx = safeNum(m.x, 0), ryPos = safeNum(m.y, 0), rz = safeNum(m.z, 0), rYaw = safeNum(m.ry, 0);
        const rHpRaw = safeNum(m.hp, NaN);
        const rMhpRaw = safeNum(m.mhp, NaN);
        const rMhp = Math.max(1, Math.round(Number.isFinite(rMhpRaw) ? Math.max(rMhpRaw, Number.isFinite(rHpRaw) ? rHpRaw : 0) : Math.max(100, Number.isFinite(rHpRaw) ? rHpRaw : 100)));
        const rHp = Math.max(0, Math.round(Number.isFinite(rHpRaw) ? rHpRaw : rMhp));
        let p = lan.peers[from];
        if (!p) {
          const info = lan.players.find(pl => pl.id === from) || { name: 'Teman', color: COLORS[1] };
          p = lan.peers[from] = {
            name: info.name, color: info.color,
            x: rx, y: ryPos, z: rz, ry: rYaw,
            st: m.st || 'idle', mp: safeNum(m.mp, 0), hp: rHp, mhp: rMhp, mv: m.mv ? 1 : 0,
            mesh: null, lastSeen: performance.now()
          };
        }
        // Deteksi beda versi secara ramah (tetap sinkron penuh tanpa memutus koneksi!)
        const peerPv = safeNum(m.pv, 0);
        if (peerPv !== PROTO_VER && !lan.versionNoticed[from]) {
          lan.versionNoticed[from] = true;
          toast(p.name + ' memakai versi berbeda — mode sinkron lintas versi aktif!');
        }
        const hpChanged = (p.hp !== rHp || p.mhp !== rMhp);
        p.tx = rx; p.ty = ryPos; p.tz = rz; p.try = rYaw;
        p.st = m.st || p.st || 'idle';
        p.mp = safeNum(m.mp, p.mp || 0);
        p.hp = rHp; p.mhp = rMhp; p.mv = m.mv ? 1 : 0;
        p.mnt = (typeof m.mnt === 'number' && m.mnt >= 0 && m.mnt <= 2) ? m.mnt : -1;
        p.fly = m.fly ? 1 : 0;
        p.lastSeen = performance.now();
        if (!p.mesh && typeof THREE !== 'undefined' && typeof scene !== 'undefined') {
          p.mesh = createPeerMesh(p.name, p.color);
          p.mesh.position.set(rx, ryPos, rz);
        }
        if (hpChanged) {
          if (p.mesh && p.mesh.userData && p.mesh.userData.label) {
            updateLabelSprite(p.mesh.userData.label, p.hp, p.mhp);
          }
          renderHud();
        }
        return;
      }

      if (m.t === 'monDmg' && typeof wr !== 'undefined' && Array.isArray(wr)) {
        const myProf = getTierProfile();
        const senderSeq = Number.isFinite(Number(m.seq)) ? Number(m.seq) : myProf.seq;
        const sameTier = (senderSeq === myProf.seq);
        let best = null, bestD = 9999;
        for (let i = 0; i < wr.length; i++) {
          const w = wr[i];
          if (!w || !w.m || w.deadT > 0) continue;
          const d = Math.hypot(w.m.position.x - (Number(m.x) || 0), w.m.position.z - (Number(m.z) || 0));
          if (d < bestD) { bestD = d; best = w; }
        }
        if (best && bestD < 14) {
          if (typeof best.mhp !== 'number' || best.mhp <= 0) {
            best.mhp = monMaxHp();
            best.hp = best.mhp;
          }
          const rawD = Math.max(0, Number(m.d) || 2);
          const scaledD = Math.max(0.4, rawD * myProf.dmgScale);
          let targetHp = Math.max(0, best.hp - scaledD);
          if (sameTier && Number.isFinite(Number(m.hp))) {
            targetHp = Math.min(targetHp, Math.max(0, Number(m.hp)));
          }
          best.hp = Math.min(best.hp, targetHp);
          ensureMonHpBar(best);
          if (best.hp <= 0) killMonster(best, true);
        }
        return;
      }

      if (m.t === 'bossDmg' && typeof boss !== 'undefined' && boss && boss.hp > 0) {
        const myProf = getTierProfile();
        const senderSeq = Number.isFinite(Number(m.seq)) ? Number(m.seq) : myProf.seq;
        const sameTier = (senderSeq === myProf.seq);
        const rawDmg = Number(m.d) || 0;
        const dmg = Math.max(0, rawDmg * myProf.dmgScale);
        if (dmg > 0 || (sameTier && (Number.isFinite(Number(m.hp)) || Number.isFinite(Number(m.pct))))) {
          let nextHp = Math.max(0, boss.hp - dmg);
          if (sameTier && Number.isFinite(Number(m.hp)) && Number(m.hp) >= 0) {
            nextHp = Math.min(nextHp, Number(m.hp));
          }
          if (sameTier && Number.isFinite(Number(m.pct)) && boss.mhp > 0) {
            nextHp = Math.min(nextHp, Math.max(0, Number(m.pct) * boss.mhp));
          }
          boss.hp = nextHp;
          lan.lastBossHp = boss.hp;
          const bb = document.getElementById('bb');
          if (bb && bb.firstChild && boss.mhp > 0) {
            bb.firstChild.style.width = (boss.hp / boss.mhp * 100) + '%';
          }
          if (boss.hp <= 0 && typeof end === 'function') {
            if (boss.m && typeof scene !== 'undefined') scene.remove(boss.m);
            boss = null;
            lan.inRemoteBossEnd = true;
            try { toast('Bos dikalahkan bersama tim!'); end(true); } finally { lan.inRemoteBossEnd = false; }
          }
        }
        return;
      }

      if (m.t === 'bossKill' && typeof state !== 'undefined' && state === 'play' && typeof end === 'function') {
        if (typeof boss !== 'undefined' && boss) {
          boss.hp = 0;
          lan.lastBossHp = 0;
          const bb = document.getElementById('bb');
          if (bb && bb.firstChild) bb.firstChild.style.width = '0%';
          if (boss.m && typeof scene !== 'undefined') scene.remove(boss.m);
          boss = null;
          lan.inRemoteBossEnd = true;
          try { toast('Bos dikalahkan bersama tim!'); end(true); } finally { lan.inRemoteBossEnd = false; }
        }
        return;
      }

      // Sinkronisasi HP & kematian Bos Domain (Phoenix / Pegasus / Garuda) antar semua pemain!
      if (m.t === 'domDmg' && typeof state !== 'undefined' && state === 'dom' && typeof dm !== 'undefined' && dm && dm.b && dm.b.hp > 0) {
        if (m.i !== undefined && dm.i !== m.i) return;
        const myProf = getTierProfile();
        const senderSeq = Number.isFinite(Number(m.seq)) ? Number(m.seq) : myProf.seq;
        const sameTier = (senderSeq === myProf.seq);
        const dmg = Math.max(0, (Number(m.d) || 0) * myProf.dmgScale);
        let nextHp = Math.max(0, dm.b.hp - dmg);
        if (sameTier && Number.isFinite(Number(m.hp)) && Number(m.hp) >= 0) {
          nextHp = Math.min(nextHp, Number(m.hp));
        }
        if (sameTier && Number.isFinite(Number(m.pct)) && dm.b.mhp > 0) {
          nextHp = Math.min(nextHp, Math.max(0, Number(m.pct) * dm.b.mhp));
        }
        dm.b.hp = nextHp;
        lan.lastDomHp = dm.b.hp;
        const bb = document.getElementById('bb');
        if (bb && bb.firstChild && dm.b.mhp > 0) {
          bb.firstChild.style.width = Math.max(0, (dm.b.hp / dm.b.mhp) * 100) + '%';
        }
        if (dm.b.hp <= 0 && typeof domEnd === 'function') {
          lan.inRemoteDomEnd = true;
          try { toast('Bos Domain dikalahkan bersama tim!'); domEnd(true); } finally { lan.inRemoteDomEnd = false; }
        }
        return;
      }

      if (m.t === 'domKill' && typeof state !== 'undefined' && state === 'dom' && typeof dm !== 'undefined' && dm && typeof domEnd === 'function') {
        if (m.i !== undefined && dm.i !== m.i) return;
        if (dm.b) dm.b.hp = 0;
        lan.lastDomHp = 0;
        const bb = document.getElementById('bb');
        if (bb && bb.firstChild) bb.firstChild.style.width = '0%';
        lan.inRemoteDomEnd = true;
        try { toast('Bos Domain dikalahkan bersama tim!'); domEnd(true); } finally { lan.inRemoteDomEnd = false; }
        return;
      }

      if (m.t === 'card' && typeof state !== 'undefined' && state === 'play' && typeof cards !== 'undefined' && cards.length) {
        let bestIdx = -1, bestD = 9999;
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i];
          if (!c || !c.position) continue;
          const d = Math.hypot(c.position.x - (m.x || 0), c.position.z - (m.z || 0));
          if (d < bestD) { bestD = d; bestIdx = i; }
        }
        if (bestIdx >= 0) {
          const rm = cards.splice(bestIdx, 1)[0];
          if (rm && typeof scene !== 'undefined') scene.remove(rm);
          if (typeof got !== 'undefined') {
            got++;
            lan.lastGot = got;
            if (typeof hud === 'function') hud();
            toast('Teman mengambil Kartu Pagi (' + got + '/' + (typeof cardsNeed !== 'undefined' ? cardsNeed : 7) + ')');
          }
        }
        return;
      }

      if (m.t === 'pellet' && typeof zFright !== 'undefined') {
        zFright = Math.max(zFright, 9.5);
        lan.lastFright = zFright;
        toast('Teman menyalakan Pelita Suci!');
        return;
      }

      if (m.t === 'loot' && typeof SV !== 'undefined') {
        const lx = Number(m.x) || 0, lm = Number(m.m) || 0, ls = Number(m.s) || 0;
        if (lx > 0 || lm > 0 || ls > 0) {
          lan.inRemoteLoot = true;
          try {
            if (typeof window.__origGain === 'function') window.__origGain(lx, lm, ls);
            else { SV.xp += lx; SV.mat += lm; SV.es += ls; if (typeof hud === 'function') hud(); }
            if (typeof persist === 'function') persist();
          } finally {
            lan.inRemoteLoot = false;
          }
          const parts = [];
          if (lx > 0) parts.push('+' + Math.round(lx) + ' EXP');
          if (lm > 0) parts.push('+' + lm + ' Embun');
          if (ls > 0) parts.push('+' + ls + ' Esens');
          toast('Bagi hasil tim (' + (m.name || 'Teman') + '): ' + parts.join(', '));
        }
        return;
      }

      if (m.t === 'monKill' && typeof wr !== 'undefined' && Array.isArray(wr)) {
        let best = null, bestD = 9999;
        for (let i = 0; i < wr.length; i++) {
          const w = wr[i];
          if (!w || !w.m || w.deadT > 0) continue;
          const d = Math.hypot(w.m.position.x - (m.x || 0), w.m.position.z - (m.z || 0));
          if (d < bestD) { bestD = d; best = w; }
        }
        if ((!best || bestD >= 14) && typeof m.idx === 'number' && wr[m.idx] && !(wr[m.idx].deadT > 0)) {
          best = wr[m.idx];
          bestD = 0;
        }
        if (best && bestD < 14) killMonster(best, true);
        return;
      }

      if (m.t === 'heal' && m.to === lan.id && typeof hp !== 'undefined' && typeof MH === 'function') {
        const amt = Number(m.amt) || 35;
        hp = Math.min(MH(), hp + amt);
        if (typeof hud === 'function') hud();
        toast((m.name || 'Teman') + ' memulihkanmu +' + amt + ' HP!');
      }
    } catch (e) {}
  };

    // Hook global gain(x, m, s) for Co-op Shared Loot + auto-save per player
  if (typeof window.gain === 'function' && !window.__origGain) {
    window.__origGain = window.gain;
    window.gain = function (x, m, s) {
      window.__origGain(x, m, s);
      if (lan.connected && !lan.inRemoteLoot) {
        if (typeof persist === 'function') persist();
        const myName = cachedMyName || 'Detektif';
        sendLan({ t: 'loot', x: Number(x) || 0, m: Number(m) || 0, s: Number(s) || 0, name: myName });
      }
    };
  }

  // Fix bug: setelah selesai Domain (menang/kalah), tombol selalu kembali ke Balai Lentera (bukan Batavia)
  if (typeof window.domEnd === 'function' && !window.__origDomEnd) {
    window.__origDomEnd = window.domEnd;
    window.__fromDom = false;
    window.domEnd = function (win) {
      const domIdx = (typeof dm !== 'undefined' && dm && typeof dm.i === 'number') ? dm.i : lan.lastDomIdx;
      if (win && lan.connected && !lan.inRemoteDomEnd) {
        sendLan({ t: 'domKill', i: domIdx });
      }
      window.__origDomEnd(win);
      window.__fromDom = true;
      const ct = document.getElementById('ct');
      if (ct) ct.textContent = 'Kembali ke Balai Lentera';
    };
    const ctBtn = document.getElementById('ct');
    if (ctBtn) {
      const origCtClick = ctBtn.onclick;
      ctBtn.onclick = function (e) {
        if (window.__fromDom) {
          window.__fromDom = false;
          if (typeof window.toHub === 'function') { window.toHub(false); return; }
        }
        if (typeof origCtClick === 'function') return origCtClick.call(this, e);
      };
    }
  }


  if (typeof window.end === 'function' && !window.__origEndSync) {
    window.__origEndSync = window.end;
    window.end = function (win) {
      if (win && lan.connected && !lan.inRemoteBossEnd && typeof state !== 'undefined' && state === 'play') {
        sendLan({ t: 'bossKill' });
      }
      return window.__origEndSync.apply(this, arguments);
    };
  }

  // === Sistem Tingkat (9 -> 1 Makin Susah) & Sinkronisasi Damage Mabar ===
  function getTierProfile() {
    const rawLv = (typeof SV !== 'undefined' && SV && typeof SV.lv === 'number')
      ? SV.lv
      : (typeof lv !== 'undefined' ? lv : 0);
    const clampedLv = Math.max(0, Math.min(9, Math.floor(Number(rawLv) || 0)));
    const seq = Math.max(1, Math.min(9, 9 - clampedLv)); // Tingkat 9 (termudah) -> Tingkat 1 (tersulit)
    const diffStep = 9 - seq; // 0 di Tingkat 9 -> 8 di Tingkat 1
    return {
      lv: clampedLv,
      seq,
      diffStep,
      monHpMult: Math.round((1 + diffStep * 0.28) * 100) / 100,   // 1.00x (T9) -> 3.24x (T1)
      hurtMult: Math.round((1 + diffStep * 0.18) * 100) / 100,    // 1.00x (T9) -> 2.44x (T1)
      dmgScale: Math.round((1 / (1 + diffStep * 0.15)) * 1000) / 1000, // 1.00x (T9) -> 0.455x (T1)
      spellSpdBonus: Math.round(diffStep * 0.035 * 1000) / 1000   // +0% (T9) -> +28% (T1)
    };
  }
  window.__nbGetTierProfile = getTierProfile;

  // === Monster HP, Floating HP Bar, Death & 8-Second Respawn ===
  function monMaxHp() {
    const st = typeof runStage !== 'undefined' ? Math.max(1, runStage) : 1;
    const prof = getTierProfile();
    const base = 6 + (st - 1) * 2 + prof.lv;
    return Math.max(6, Math.round(base * prof.monHpMult));
  }

  function ensureMonHpBar(w) {
    if (!w || !w.m || typeof THREE === 'undefined') return;
    if (typeof w.mhp !== 'number' || w.mhp <= 0) {
      w.mhp = monMaxHp();
      w.hp = w.mhp;
    }
    if (!w._hpSp) {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 20;
      const ctx = c.getContext('2d');
      const tex = new THREE.CanvasTexture(c);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.scale.set(1.5, 0.24, 1);
      sp.position.set(0, 2.75, 0);
      sp.visible = false;
      sp.userData = { ctx, tex, lastKey: '' };
      w.m.add(sp);
      w._hpSp = sp;
    }
    const sp = w._hpSp;
    const ratio = Math.max(0, Math.min(1, w.hp / w.mhp));
    sp.visible = w.hp > 0 && w.hp < w.mhp && !(w.deadT > 0);
    if (!sp.visible) return;
    const key = Math.round(ratio * 40) + '';
    if (key === sp.userData.lastKey) return;
    sp.userData.lastKey = key;
    const ctx = sp.userData.ctx;
    ctx.clearRect(0, 0, 128, 20);
    ctx.fillStyle = 'rgba(10,12,16,0.78)';
    ctx.fillRect(4, 4, 120, 12);
    ctx.fillStyle = ratio < 0.35 ? '#fb7185' : '#ef4444';
    ctx.fillRect(6, 6, Math.round(116 * ratio), 8);
    ctx.strokeStyle = '#f0b95a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(4, 4, 120, 12);
    sp.userData.tex.needsUpdate = true;
  }

  function killMonster(w, fromRemote) {
    if (!w || w.deadT > 0) return;
    if (typeof clearStunFx === 'function') clearStunFx(w);
    w.stun = 0;
    w.atkT = 0;
    w.deadT = 8.0; // Bangkit lagi dalam 8 detik
    w.hp = 0;
    if (w._hpSp) w._hpSp.visible = false;
    if (w.m) w.m.visible = false;
    if (!fromRemote) {
      if (typeof window.__nbRecordAiEvent === 'function') window.__nbRecordAiEvent('kill');
      if (typeof gain === 'function') gain(25, 0, 0);
      toast('Hantu tumbang! +25 EXP (bangkit 8 dtk)');
      if (lan.connected && w.m) {
        const wIdx = (typeof wr !== 'undefined' && Array.isArray(wr)) ? wr.indexOf(w) : -1; sendLan({ t: 'monKill', idx: wIdx, x: Math.round(w.m.position.x * 10) / 10, z: Math.round(w.m.position.z * 10) / 10 });
      }
    }
  }

  if (typeof window.setStunFx === 'function' && !window.__origSetStunFx) {
    window.__origSetStunFx = window.setStunFx;
    window.setStunFx = function (w, type, dur) {
      window.__origSetStunFx(w, type, dur);
      if (!w || w.deadT > 0) return;
      const now = performance.now();
      if (w._hitCd && now - w._hitCd < 260) return;
      w._hitCd = now;
      if (typeof w.mhp !== 'number' || w.mhp <= 0) {
        w.mhp = monMaxHp();
        w.hp = w.mhp;
      }
      const prof = getTierProfile();
      const bonus = typeof TB === 'function' ? TB('dmg') : 0;
      const base = (type === 'ult' || type === 'lightning' || type === 'wind') ? 5
        : (type === 'ice' || type === 'fire' || type === 'holy') ? 3 : 2;
      const rawDealt = base + bonus;
      const dealt = Math.max(0.5, Math.round(rawDealt * prof.dmgScale * 10) / 10);
      w.hp = Math.max(0, w.hp - dealt);
      ensureMonHpBar(w);
      if (w.hp <= 0) {
        killMonster(w, false);
      } else if (lan.connected && w.m) {
        sendLan({
          t: 'monDmg',
          seq: prof.seq,
          x: Math.round(w.m.position.x * 10) / 10,
          z: Math.round(w.m.position.z * 10) / 10,
          d: rawDealt,
          hp: Math.round(w.hp * 10) / 10,
          mhp: w.mhp
        });
      }
    };
  }



  // === Fitur Ganti Nama (Sinkron Pengaturan + LAN) & Dash (Elak Cepat) ===
  function applyPlayerName(raw) {
    const clean = String(raw || '').trim().replace(/[\r\n|<>]/g, '').slice(0, 16) || 'Detektif';
    saveName(clean);
    const lanIn = el('lanName');
    if (lanIn) lanIn.value = clean;
    const cfgIn = document.getElementById('nbNameIn');
    if (cfgIn) cfgIn.value = clean;
    if (window.__nbOnlineTransport) {
      try { window.__nbOnlineTransport.setPlayerName(clean); } catch (e) {}
    }
    if (hasBridge() && typeof window.LanBridge.setPlayerName === 'function') {
      try { window.LanBridge.setPlayerName(clean); } catch (e) {}
    }
    toast('Nama diganti menjadi: ' + clean);
  }

  // Tambahkan kolom Ganti Nama di menu Pengaturan (#cfg)
  const cfgBox = document.querySelector('#cfg .cfgBox');
  if (cfgBox && !document.getElementById('nbNameRow')) {
    const row = document.createElement('div');
    row.id = 'nbNameRow';
    row.className = 'cfgRow';
    row.style.marginTop = '8px';
    row.innerHTML = `<label style="display:flex;align-items:center;gap:6px;width:100%"><span style="white-space:nowrap">Nama</span><input id="nbNameIn" type="text" maxlength="16" style="flex:1;min-width:90px;padding:5px 8px;border-radius:7px;border:1px solid #f0b95a66;background:#0c0e13;color:#f3ebd8;font:inherit;font-size:13px"><button id="nbNameSave" type="button" style="padding:5px 10px;border-radius:7px;border:1px solid #f0b95a99;background:#f0b95a;color:#12141a;font:inherit;font-size:12px;font-weight:700;cursor:pointer">Simpan</button></label>`;
    const devInfo = cfgBox.querySelector('#devInfo');
    if (devInfo && devInfo.nextSibling) cfgBox.insertBefore(row, devInfo.nextSibling);
    else cfgBox.appendChild(row);
    document.getElementById('nbNameIn').value = getSavedName();
    document.getElementById('nbNameSave').onclick = () => applyPlayerName(document.getElementById('nbNameIn').value);
  }

  // Tombol Ganti Nama juga sinkron saat diubah di modal LAN
  const lanNameInput = el('lanName');
  if (lanNameInput) {
    lanNameInput.addEventListener('change', () => applyPlayerName(lanNameInput.value));
  }

  // CSS & Tombol Dash
  const dashStyle = document.createElement('style');
  dashStyle.textContent = `
    /* Tata letak tombol kanan bawah rapi 3 kolom tanpa tabrakan & tanpa box-shadow berat */
    #rb{right:calc(env(safe-area-inset-right,0px) + 18px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 18px) !important;width:72px !important;height:72px !important}
    #bUl{right:calc(env(safe-area-inset-right,0px) + 22px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 100px) !important;width:58px !important;height:58px !important;box-shadow:none !important}
    #bUs{right:calc(env(safe-area-inset-right,0px) + 14px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 164px) !important}
    #mb{right:calc(env(safe-area-inset-right,0px) + 24px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 194px) !important;width:52px !important;height:52px !important;font-size:11px !important}
    #bSp{right:calc(env(safe-area-inset-right,0px) + 100px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 24px) !important;width:56px !important;height:56px !important}
    #bMg{right:calc(env(safe-area-inset-right,0px) + 102px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 92px) !important;width:52px !important;height:52px !important}
    #bMs{right:calc(env(safe-area-inset-right,0px) + 92px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 150px) !important}
    #bEc{right:calc(env(safe-area-inset-right,0px) + 168px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 94px) !important;width:52px !important;height:52px !important;box-shadow:none !important}
    #bEcN{right:calc(env(safe-area-inset-right,0px) + 162px) !important;bottom:calc(env(safe-area-inset-bottom,0px) + 152px) !important}
    #bDash{position:fixed;right:calc(env(safe-area-inset-right,0px) + 118px);bottom:calc(env(safe-area-inset-bottom,0px) + 112px);width:52px;height:52px;border-radius:50%;border:2px solid #5eead4cc;background:rgba(14,18,24,.86);color:#5eead4;font:inherit;font-size:12px;font-weight:700;z-index:6;cursor:pointer;display:none;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none;touch-action:none}
    #bDash:active{transform:scale(.92)}
    #bDash.cd{opacity:.5;border-color:#f0b95a55;color:#d6ccb4}
  `;
  document.head.appendChild(dashStyle);

  const oldDashBtn = document.getElementById('bDash');
  if (oldDashBtn) oldDashBtn.remove();
  const bDash = document.createElement('button');
  bDash.id = 'bDash';
  bDash.type = 'button';
  bDash.textContent = 'Dash';
  bDash.title = 'Elak cepat (Q)';
  document.body.appendChild(bDash);

  const dashState = { t: 0, cd: 0, dx: 0, dz: 0, rings: [] };
  let dashAudioCtx = null;

  function playDashSfx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!dashAudioCtx) dashAudioCtx = new AC();
      if (dashAudioCtx.state === 'suspended') dashAudioCtx.resume();
      const now = dashAudioCtx.currentTime;
      const osc = dashAudioCtx.createOscillator();
      const gainN = dashAudioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
      gainN.gain.setValueAtTime(0.11, now);
      gainN.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gainN);
      gainN.connect(dashAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch (e) {}
  }

  function spawnDashRing() {
    if (typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof P === 'undefined' || !P) return;
    const mat = new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.52, 16), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(P.position.x, P.position.y + 0.12, P.position.z);
    scene.add(ring);
    dashState.rings.push({ m: ring, mat, life: 0.35 });
  }

  function triggerDash() {
    const nowMs = performance.now();
    if (dashState.lastTrigAt && nowMs - dashState.lastTrigAt < 450) return;
    if (lan.modalOpen || (aiLogModal && aiLogModal.style.display === 'flex')) return;
    const st = typeof state !== 'undefined' ? state : 'idle';
    if (st !== 'hub' && st !== 'play' && st !== 'dom') return;
    if (dashState.cd > 0 || dashState.t > 0) return;
    if (typeof step !== 'function' || typeof yaw === 'undefined') return;
    dashState.lastTrigAt = nowMs;

    let inRight = (typeof jx !== 'undefined' ? jx : 0) + ((typeof k !== 'undefined' && k.KeyD) ? 1 : 0) - ((typeof k !== 'undefined' && k.KeyA) ? 1 : 0);
    let inFwd = -(typeof jz !== 'undefined' ? jz : 0) + ((typeof k !== 'undefined' && (k.KeyW || k.ArrowUp)) ? 1 : 0) - ((typeof k !== 'undefined' && (k.KeyS || k.ArrowDown)) ? 1 : 0);
    const b = (typeof window.__nbCamBasisXZ === 'function')
      ? window.__nbCamBasisXZ()
      : { fx: -Math.sin(yaw), fz: -Math.cos(yaw), rx: Math.cos(yaw), rz: -Math.sin(yaw) };
    let m = Math.hypot(inRight, inFwd);
    if (m > 0.1) {
      inRight /= m; inFwd /= m;
      dashState.dx = inRight * b.rx + inFwd * b.fx;
      dashState.dz = inRight * b.rz + inFwd * b.fz;
    } else {
      dashState.dx = b.fx;
      dashState.dz = b.fz;
    }
    dashState.t = 0.18;
    const _crackedRelic = window.NB && window.NB.fn && typeof window.NB.fn.curRelic === 'function' && window.NB.fn.curRelic().id === 'cracked';
    dashState.cd = _crackedRelic ? 1.65 : 2.2;
    if (typeof inv !== 'undefined') inv = Math.max(inv, 0.42);
    // Catat dash ke Datalog Pemain + kecoh sesaat monster yang membaca polamu
    aiDatalog.dashes++;
    aiState.learn = Math.max(0.05, aiState.learn - 0.05);
    spawnDashRing();
    playDashSfx();
  }

  // Multi-touch friendly (tetap bisa Dash saat jari kiri pegang Joystick!) + Anti Auto-Dash (abaikan geseran kamera)
  let dashTap = null;
  bDash.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    try { if (bDash.setPointerCapture) bDash.setPointerCapture(e.pointerId); } catch (err) {}
    dashTap = { id: e.pointerId, x: e.clientX || 0, y: e.clientY || 0, at: performance.now() };
  }, { passive: false });
  bDash.addEventListener('pointerup', e => {
    if (!dashTap || e.pointerId !== dashTap.id) return;
    const dist = Math.hypot((e.clientX || 0) - dashTap.x, (e.clientY || 0) - dashTap.y);
    const dur = performance.now() - dashTap.at;
    dashTap = null;
    e.preventDefault();
    e.stopPropagation();
    try { if (bDash.releasePointerCapture) bDash.releasePointerCapture(e.pointerId); } catch (err) {}
    if (dist <= 16 && dur <= 340) {
      triggerDash();
    }
    try { bDash.blur(); } catch (err) {}
  }, { passive: false });
  bDash.addEventListener('pointercancel', e => { if (dashTap && e.pointerId === dashTap.id) dashTap = null; });
  bDash.addEventListener('pointerleave', e => { if (dashTap && e.pointerId === dashTap.id) dashTap = null; });
  addEventListener('keydown', e => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyQ' && !e.repeat) triggerDash();
  });

  let dashLastT = performance.now();
  let lastDashVis = null, lastDashTxt = 'Dash', lastDashCd = false;
  let lastMonChk = 0, lowFpsTicks = 0, autoPrApplied = false;

  function dashStep(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - dashLastT) / 1000));
    dashLastT = now;

    // 1. Cached visibility write for #bDash (0 DOM writes when unchanged!)
    const st = typeof state !== 'undefined' ? state : 'idle';
    const show = (st === 'hub' || st === 'play' || st === 'dom');
    if (show !== lastDashVis) {
      lastDashVis = show;
      bDash.style.display = show ? 'flex' : 'none';
    }

    // 2. Active Dash burst & rings
    if (dashState.t > 0) {
      const stepDt = Math.min(dt, dashState.t);
      dashState.t -= stepDt;
      const spd = 28;
      if (typeof step === 'function') {
        step(dashState.dx * spd * stepDt, 0);
        step(0, dashState.dz * spd * stepDt);
      }
      if (Math.random() < 0.35) spawnDashRing();
    }

    if (dashState.cd > 0) {
      dashState.cd = Math.max(0, dashState.cd - dt);
      const isCd = dashState.cd > 0;
      const txt = isCd ? dashState.cd.toFixed(1) : 'Dash';
      if (isCd !== lastDashCd) { lastDashCd = isCd; bDash.classList.toggle('cd', isCd); }
      if (txt !== lastDashTxt) { lastDashTxt = txt; bDash.textContent = txt; }
    }

    for (let i = dashState.rings.length - 1; i >= 0; i--) {
      const r = dashState.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        if (typeof scene !== 'undefined') scene.remove(r.m);
        r.m.geometry.dispose();
        r.mat.dispose();
        dashState.rings.splice(i, 1);
      } else {
        const s = 1 + (0.35 - r.life) * 3.5;
        r.m.scale.set(s, s, 1);
        r.mat.opacity = (r.life / 0.35) * 0.65;
      }
    }

    // 3. Periodic check every 500ms: monster respawn HP reset + Auto-FPS stabilizer for mobile WebView
    if (now - lastMonChk > 500) {
      lastMonChk = now;
      // Update Datalog Pemain & AI belajar terus-menerus lintas ronde!
      const inFight = (st === 'play' || st === 'dom');
      if (inFight && aiState.lastSt !== 'play' && aiState.lastSt !== 'dom') {
        aiDatalog.rounds++;
        aiState.learn = Math.max(aiState.learn, Math.min(0.85, aiDatalog.xpLearn));
        aiState.msg50 = aiState.learn >= 0.5;
        aiState.msg90 = aiState.learn >= 0.9;
        saveAiDatalog(true);
      }
      if (!inFight && (aiState.lastSt === 'play' || aiState.lastSt === 'dom')) {
        if (st === 'lose' || (typeof hp === 'number' && hp <= 0)) {
          aiDatalog.deaths++;
          aiDatalog.xpLearn = Math.min(1, aiDatalog.xpLearn + 0.025);
        }
        saveAiDatalog(true);
      }
      aiState.lastSt = st;
      if (inFight) {
        const prof = getTierProfile();
        // Skala HP Bos & Bos Domain sesuai Tingkat pemain (Tingkat 9 normal -> Tingkat 1 makin tebal)
        if (typeof boss !== 'undefined' && boss && boss.hp > 0 && !boss._nbTierScaled) {
          boss._nbTierScaled = true;
          boss.mhp = Math.max(10, Math.round((boss.mhp || 80) * prof.monHpMult));
          boss.hp = boss.mhp;
          const bb = document.getElementById('bb');
          if (bb && bb.firstChild) bb.firstChild.style.width = '100%';
        }
        if (st === 'dom' && typeof dm !== 'undefined' && dm && dm.b && dm.b.hp > 0 && !dm.b._nbTierScaled) {
          dm.b._nbTierScaled = true;
          dm.b.mhp = Math.max(10, Math.round((dm.b.mhp || 60) * prof.monHpMult));
          dm.b.hp = dm.b.mhp;
          const bb = document.getElementById('bb');
          if (bb && bb.firstChild) bb.firstChild.style.width = '100%';
        }

        // Rekam kebiasaan pemain ke Datalog (setiap 0.5 detik)
        aiDatalog.fightSec += 0.5;
        if (typeof zBeh !== 'undefined') {
          if (zBeh.turn < -0.08) aiDatalog.turnL += Math.abs(zBeh.turn);
          else if (zBeh.turn > 0.08) aiDatalog.turnR += Math.abs(zBeh.turn);
          if (zBeh.camp > 0.4) aiDatalog.campSec += 0.5;
          if (zBeh.spr > 0.4) aiDatalog.sprintSec += 0.5;
        }
        const habit = typeof zBeh !== 'undefined'
          ? (0.55 + Math.abs(zBeh.turn) * 0.45 + zBeh.camp * 0.55 + zBeh.spr * 0.25)
          : 0.6;
        aiState.learn = Math.min(1, aiState.learn + 0.005 * habit);
        aiDatalog.xpLearn = Math.min(1, aiDatalog.xpLearn + 0.0012 * habit);
        if (now - lastAiLogSave > 15000) {
          lastAiLogSave = now;
          saveAiDatalog(false);
        }
        const pct = Math.round(aiState.learn * 100);
        if (pct >= 50 && !aiState.msg50) { aiState.msg50 = true; toast('AI mempelajari polamu (' + getPlaystyleLabel() + ')!'); }
        if (pct >= 90 && !aiState.msg90) { aiState.msg90 = true; toast('AI telah menguasai pola gerakmu!'); }
        const aiTxt = 'T' + prof.seq + ' • AI: ' + pct + '%';
        if (aiBadge._vis !== true) { aiBadge._vis = true; aiBadge.style.display = 'block'; }
        if (aiBadge._txt !== aiTxt) { aiBadge._txt = aiTxt; aiBadge.textContent = aiTxt; }
      } else if (aiBadge._vis !== false) {
        aiBadge._vis = false;
        aiBadge.style.display = 'none';
      }
      if (typeof wr !== 'undefined' && Array.isArray(wr)) {
        for (let i = 0; i < wr.length; i++) {
          const w = wr[i];
          if (!w) continue;
          if (w.deadT > 0) w._wasDead = true;
          else if (w._wasDead) { w._wasDead = false; w.mhp = monMaxHp(); w.hp = w.mhp; ensureMonHpBar(w); }
          else if (w._hpSp && w._hpSp.visible) ensureMonHpBar(w);
        }
      }
      if (typeof zFpsV === 'number' && zFpsV > 0 && typeof ren !== 'undefined' && ren) {
        if (zFpsV < 24) {
          lowFpsTicks++;
          if (lowFpsTicks >= 2 && !autoPrApplied) {
            autoPrApplied = true;
            if (window.NB && window.NB.G && typeof window.NB.G.autoDprOffset === 'number') {
              window.NB.G.autoDprOffset = Math.max(window.NB.G.autoDprOffset, 0.20);
              window.NB.G.lastGfxMode = '';
            }
            if (ren.shadowMap) ren.shadowMap.enabled = false;
          }
        } else {
          lowFpsTicks = 0;
        }
      }
    }
  }

  // === Fix bug Pegasus / tunggangan miring & animasi belok halus mengikuti arah gerak ===
  if (typeof window.mountTick === 'function' && !window.__origMountTick) {
    window.__origMountTick = window.mountTick;
    let mtYaw = 0, mtInit = false, mtLX = 0, mtLZ = 0, mtBank = 0;
    window.mountTick = function (dt, T) {
      window.__origMountTick(dt, T);
      const q = (typeof SV !== 'undefined' && SV.mq >= 0 && SV.mt && SV.mt[SV.mq]) ? SV.mq : -1;
      if (q < 0) {
        mtInit = false;
        mtBank = 0;
        if (typeof bod !== 'undefined' && bod) {
          bod.rotation.x = 0;
          bod.rotation.z = 0;
        }
        return;
      }
      if (typeof MR === 'undefined' || !MR[q] || !MR[q].g || typeof P === 'undefined' || !P) return;
      const mg = MR[q].g;
      if (!mtInit) {
        mtInit = true;
        mtLX = P.position.x;
        mtLZ = P.position.z;
        mtYaw = typeof bod !== 'undefined' ? bod.rotation.y : 0;
      }
      const dx = P.position.x - mtLX;
      const dz = P.position.z - mtLZ;
      mtLX = P.position.x;
      mtLZ = P.position.z;
      const dist = Math.hypot(dx, dz);
      const wantYaw = dist > 0.015 ? Math.atan2(dx, dz) : (typeof bod !== 'undefined' ? bod.rotation.y : mtYaw);
      let diff = Math.atan2(Math.sin(wantYaw - mtYaw), Math.cos(wantYaw - mtYaw));
      mtYaw += diff * Math.min(1, dt * 10);

      // Tegak lurus saat di tanah; miring halus (maks ±12°) hanya saat berbelok di udara
      const flying = typeof fy !== 'undefined' && fy > 0.35;
      const tgtBank = flying ? Math.max(-0.22, Math.min(0.22, -diff * 0.45)) : 0;
      mtBank += (tgtBank - mtBank) * Math.min(1, dt * 8);

      // Kalibrasi tinggi tanah presisi: kaki/cakar & kuku menapak lantai (tidak melayang & tidak nembus tanah!)
      if (!flying) {
        mg.position.y = (q === 1) ? 0.06 : 0.24;
        if (typeof bod !== 'undefined' && bod) {
          bod.position.y = (q === 2) ? 1.48 : (q === 0 ? 1.38 : 1.32);
        }
      }
      mg.rotation.order = 'YXZ';
      mg.rotation.y = mtYaw;
      mg.rotation.z = mtBank;
      mg.rotation.x = flying && typeof fPit !== 'undefined' ? Math.max(-0.25, Math.min(0.25, fPit * 0.5)) : 0;
      if (typeof bod !== 'undefined' && bod) {
        bod.rotation.y = mtYaw;
        bod.rotation.z = mtBank * 0.45;
        bod.rotation.x = 0.1 + mg.rotation.x * 0.35;
      }
    };
  }

  // === Mode Jalan / Terbang untuk Pegasus & Tunggangan + Fix Tabrakan Tembus Pohon/Bangunan ===
  let mountFlyMode = false;

  const flyStyle = document.createElement('style');
  flyStyle.textContent = `
    #bFlyMode{position:fixed;right:calc(env(safe-area-inset-right,0px) + 176px);bottom:calc(env(safe-area-inset-bottom,0px) + 170px);height:32px;padding:0 12px;border-radius:18px;border:1.5px solid #f0b95aaa;background:rgba(14,16,22,.84);color:#f0b95a;font:inherit;font-size:12px;font-weight:700;z-index:7;cursor:pointer;display:none;align-items:center;justify-content:center;white-space:nowrap;user-select:none;-webkit-user-select:none}
    #bFlyMode.air{border-color:#7dd3fc;color:#7dd3fc;background:rgba(14,24,36,.88)}
    #bFlyMode:active{transform:scale(.95)}
  `;
  document.head.appendChild(flyStyle);

  const bFlyMode = document.createElement('button');
  bFlyMode.id = 'bFlyMode';
  bFlyMode.textContent = 'Mode: Jalan';
  bFlyMode.title = 'Ganti Mode Jalan / Terbang Tunggangan';
  document.body.appendChild(bFlyMode);

  function setMountFlyMode(on, notify) {
    mountFlyMode = !!on;
    bFlyMode.classList.toggle('air', mountFlyMode);
    bFlyMode.textContent = mountFlyMode ? 'Mode: Terbang' : 'Mode: Jalan';
    if (mountFlyMode) {
      const fl = (typeof gFloor === 'function' && typeof state !== 'undefined' && state === 'play' && typeof P !== 'undefined' && P)
        ? gFloor(P.position.x, P.position.z) : 0;
      if (typeof fy !== 'undefined' && fy < fl + 1.2) fy = fl + 1.4;
      if (typeof fvy !== 'undefined') fvy = Math.max(fvy, 2.5);
    } else {
      if (typeof fUp !== 'undefined') fUp = 0;
      if (typeof fDn !== 'undefined') fDn = 0;
    }
    if (notify) {
      toast(mountFlyMode ? 'Mode Terbang aktif! (Tahan ▲/▼ untuk atur tinggi)' : 'Mode Jalan aktif! Tunggangan mendarat.');
    }
  }

  bFlyMode.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    setMountFlyMode(!mountFlyMode, true);
  });

  // Fix phantom roofs: di map ekspansi (Hutan Gamelan & Menara Lonceng), gFloor selalu 0 agar tidak mental kena atap gedung Batavia gaib!
  if (typeof window.gFloor === 'function' && !window.__origGFloor) {
    window.__origGFloor = window.gFloor;
    window.gFloor = function (x, z) {
      if (window.__nbRealm) return 0;
      return window.__origGFloor(x, z);
    };
  }

  let nbHoverFy = 0;

  // Wrap flUi agar di Lobi (hub) & Domain (dom) fy tetap stabil tanpa kedip ke 0!
  if (typeof window.flUi === 'function' && !window.__origFlUi) {
    window.__origFlUi = window.flUi;
    window.flUi = function (dt, T) {
      const stNow = typeof state !== 'undefined' ? state : 'idle';
      const riding = (typeof SV !== 'undefined' && SV.mq >= 0 && SV.mt && SV.mt[SV.mq])
        && (stNow === 'play' || stNow === 'hub' || stNow === 'dom');
      if (riding !== window.__nbFlyVis) { window.__nbFlyVis = riding; bFlyMode.style.display = riding ? 'flex' : 'none'; }
      if (!riding && mountFlyMode) setMountFlyMode(false, false);

      if (stNow === 'play') {
        window.__origFlUi(dt, T);
        return;
      }

      // Di Lobi (hub) & Domain (dom): update ketinggian halus tanpa memanggil reset fy=0 dari __origFlUi!
      const wantUp = (typeof fUp !== 'undefined' && fUp) || (typeof k !== 'undefined' && k.KeyR);
      const wantDn = (typeof fDn !== 'undefined' && fDn) || (typeof k !== 'undefined' && k.KeyF);
      if (riding && !mountFlyMode && wantUp) setMountFlyMode(true, false);

      const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
      if (riding && mountFlyMode) {
        const u = (wantUp ? 1 : 0) - (wantDn ? 1 : 0);
        if (u !== 0) {
          nbHoverFy = Math.max(0, Math.min(8.5, nbHoverFy + u * 5.8 * safeDt));
        } else if (nbHoverFy < 2.4) {
          nbHoverFy = Math.min(2.6, nbHoverFy + 4.8 * safeDt);
        }
        if (wantDn && nbHoverFy <= 0.12) {
          nbHoverFy = 0;
          setMountFlyMode(false, false);
        }
      } else {
        nbHoverFy = Math.max(0, nbHoverFy - 12 * safeDt);
      }

      if (typeof fy !== 'undefined') fy = nbHoverFy;
      if (typeof fvy !== 'undefined') fvy = 0;
      if (typeof FSP !== 'undefined') FSP = (riding && mountFlyMode) ? 1.25 : 1;
      if (typeof P !== 'undefined' && P && P.position && riding) {
        P.position.y = nbHoverFy;
      }
      if (typeof sh !== 'undefined' && sh && typeof P !== 'undefined' && P) {
        if (nbHoverFy > 0.05) {
          sh.position.y = 0.03 - P.position.y;
          const sq = Math.max(0.35, 1 - nbHoverFy / 24);
          sh.scale.set(sq, sq, 1);
        } else {
          sh.position.y = 0.03;
          sh.scale.set(1, 1, 1);
        }
      }
      if (typeof altEl !== 'undefined' && altEl) {
        const tx = (riding && nbHoverFy > 0.4) ? ('Ketinggian ' + Math.round(nbHoverFy) + ' m') : '';
        if (altEl._nbTx !== tx) {
          altEl._nbTx = tx;
          altEl.textContent = tx;
          altEl.style.opacity = tx ? '1' : '0';
        }
      }
    };
  }

  // Wrap flTick dengan kontrol terbang halus anti-mental & anti-bouncing!
  if (typeof window.flTick === 'function' && !window.__origFlTick) {
    window.__origFlTick = window.flTick;
    window.flTick = function (dt, T) {
      const stNow = typeof state !== 'undefined' ? state : 'idle';
      const riding = (typeof SV !== 'undefined' && SV.mq >= 0 && SV.mt && SV.mt[SV.mq])
        && (stNow === 'play' || stNow === 'hub' || stNow === 'dom');
      if (riding !== window.__nbFlyVis) { window.__nbFlyVis = riding; bFlyMode.style.display = riding ? 'flex' : 'none'; }
      if (!riding) {
        nbHoverFy = 0;
        if (mountFlyMode) {
          mountFlyMode = false;
          bFlyMode.classList.remove('air');
          bFlyMode.textContent = 'Mode: Jalan';
        }
        return window.__origFlTick(dt, T);
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
      const wantUp = (typeof fUp !== 'undefined' && fUp) || (typeof k !== 'undefined' && k.KeyR);
      const wantDn = (typeof fDn !== 'undefined' && fDn) || (typeof k !== 'undefined' && k.KeyF);
      if (!mountFlyMode && wantUp) {
        mountFlyMode = true;
        bFlyMode.classList.add('air');
        bFlyMode.textContent = 'Mode: Terbang';
      }

      const fl = (typeof gFloor === 'function' && stNow === 'play' && typeof P !== 'undefined' && P)
        ? gFloor(P.position.x, P.position.z) : 0;

      if (!mountFlyMode) {
        // Mode Jalan: turun mulus ke permukaan tanah & nol kemiringan terbang
        if (typeof fy !== 'undefined') {
          fy = (fy > fl) ? Math.max(fl, fy - 12 * safeDt) : fl;
        }
        nbHoverFy = (typeof fy !== 'undefined') ? fy : 0;
        if (typeof fvy !== 'undefined') fvy = 0;
        if (typeof fBank !== 'undefined') fBank = 0;
        if (typeof fPit !== 'undefined') fPit = 0;
        if (typeof FSP !== 'undefined') FSP = 1;
        return;
      }

      // Mode Terbang stabil (hover rata, naik saat tahan ▲, turun saat tahan ▼ — ZERO mental naik-turun!)
      const q = SV.mq;
      const maxH = (typeof FLC !== 'undefined' && FLC[q] && FLC[q][0]) ? FLC[q][0] : 16;
      const climbSpd = (typeof FLC !== 'undefined' && FLC[q] && FLC[q][1]) ? Math.min(7.5, FLC[q][1]) : 6.0;
      const u = (wantUp ? 1 : 0) - (wantDn ? 1 : 0);

      let curFy = (typeof fy !== 'undefined') ? fy : 0;
      let curFvy = (typeof fvy !== 'undefined') ? fvy : 0;

      let tgtVy = u * climbSpd;
      // Saat baru lepas landas (di bawah 2.4m & tidak menekan turun), naik mulus ke ketinggian jelajah 2.6m lalu hover tenang
      if (u === 0 && curFy < fl + 2.4) {
        tgtVy = Math.min(4.8, (fl + 2.6 - curFy) * 3.0);
      }

      curFvy += (tgtVy - curFvy) * Math.min(1, safeDt * 6.5);
      curFy += curFvy * safeDt;

      // Jangan langsung snap/mental ke atas jika melintasi batas lantai — naik perlahan saja jika di bawah lantai
      if (curFy < fl) {
        curFy = Math.min(fl, curFy + 10 * safeDt);
        if (curFvy < 0) curFvy = 0;
      }
      if (curFy > maxH) {
        curFy = maxH;
        if (curFvy > 0) curFvy = 0;
      }

      if (wantDn && curFy <= fl + 0.14) {
        curFy = fl;
        curFvy = 0;
        mountFlyMode = false;
        bFlyMode.classList.remove('air');
        bFlyMode.textContent = 'Mode: Jalan';
      }

      if (typeof fy !== 'undefined') fy = curFy;
      if (typeof fvy !== 'undefined') fvy = curFvy;
      nbHoverFy = curFy;
      if (typeof FSP !== 'undefined') FSP = curFy > fl + 0.35 ? 1.28 : 1;
      if (typeof fBank !== 'undefined') fBank += (0 - fBank) * Math.min(1, safeDt * 6);
      if (typeof fPit !== 'undefined') {
        const tgtPit = Math.max(-0.28, Math.min(0.28, -curFvy * 0.04));
        fPit += (tgtPit - fPit) * Math.min(1, safeDt * 6);
      }
    };
  }

  // === Pemindai Otomatis Tabrakan Properti 3D (Tiang Lampu, Pohon Batavia, Kios, Peti/Tong Balai Lentera) ===
  const batProps = [];
  const hubProps = [];
  let propsScanned = false;

  function scanSceneProps() {
    if (propsScanned || typeof THREE === 'undefined' || typeof scene === 'undefined') return;
    propsScanned = true;
    const hz = typeof HZ !== 'undefined' ? HZ : 200;
    const box = new THREE.Box3();
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();

    function collectFrom(root, targetArr, isHub) {
      if (!root) return;
      root.updateMatrixWorld(true);
      root.traverse(obj => {
        if (!obj.isMesh || obj.isInstancedMesh || !obj.geometry) return;
        // Lewati karakter pemain, tunggangan, atau portal
        let cur = obj;
        while (cur) {
          if ((typeof P !== 'undefined' && cur === P) || (typeof FOR !== 'undefined' && cur === FOR)) return;
          cur = cur.parent;
        }
        box.setFromObject(obj);
        if (box.isEmpty()) return;
        box.getSize(sz);
        box.getCenter(ctr);
        // Filter: objek padat di ketinggian badan (bukan lantai, bukan langit/atap tinggi, bukan gedung utama)
        if (sz.y < 0.25 || box.min.y > 1.55 || box.max.y < 0.35) return;
        if (sz.x > 6.5 || sz.z > 6.5) return;
        if (sz.x < 0.06 && sz.z < 0.06) return;

        if (isHub) {
          const dHub = Math.hypot(ctr.x, ctr.z - hz);
          if (dHub > 20.5 || dHub < 2.2) return;
          // Lewati area portal & NPC (sudah punya tabrakan sendiri)
          if (typeof PO !== 'undefined' && PO.some(p => Math.hypot(ctr.x - p.x, ctr.z - p.z) < 2.2)) return;
          if (typeof NP !== 'undefined' && NP.some(n => Math.hypot(ctr.x - n.x, ctr.z - n.z) < 1.2)) return;
          targetArr.push({
            x: ctr.x, z: ctr.z,
            hx: Math.min(sz.x * 0.5, 1.4),
            hz: Math.min(sz.z * 0.5, 1.4),
            top: box.max.y
          });
        } else {
          if (Math.abs(ctr.x) > 57 || Math.abs(ctr.z) > 57) return;
          // Lewati yang berada di dalam gedung utama bl
          if (typeof bl !== 'undefined' && bl.some(b => Math.abs(ctr.x - b.x) < 5.2 && Math.abs(ctr.z - b.z) < 5.2)) return;
          // Untuk pohon / tiang tinggi, batasi radius ke batang/tiangnya agar daun tidak menghalangi
          const isTall = sz.y > 2.6;
          const hx = isTall ? Math.min(sz.x * 0.5, 0.45) : Math.min(sz.x * 0.5, 1.8);
          const hz2 = isTall ? Math.min(sz.z * 0.5, 0.45) : Math.min(sz.z * 0.5, 1.8);
          targetArr.push({ x: ctr.x, z: ctr.z, hx, hz: hz2, top: box.max.y });
        }
      });
    }

    if (typeof BATG !== 'undefined') collectFrom(BATG, batProps, false);
    collectFrom(scene, hubProps, true);
    window.__nbHubProps = hubProps;
  }
  setTimeout(scanSceneProps, 900);

  // === Datalog Pemain Persisten & AI Belajar Terus-Menerus di APK ===
  const AI_LOG_KEY = 'nb-ai-datalog-v1';
  function defaultAiDatalog() {
    return {
      v: 1,
      rounds: 0,
      fightSec: 0,
      dashes: 0,
      turnL: 0,
      turnR: 0,
      campSec: 0,
      sprintSec: 0,
      tarotThrows: 0,
      kills: 0,
      deaths: 0,
      xpLearn: 0.06,
      updatedAt: 0
    };
  }
  function loadAiDatalog() {
    let d = defaultAiDatalog();
    try {
      const raw = localStorage.getItem(AI_LOG_KEY);
      if (raw) Object.assign(d, JSON.parse(raw) || {});
    } catch (e) {}
    if (typeof SV !== 'undefined' && SV && SV.aiLog && typeof SV.aiLog === 'object') {
      if ((SV.aiLog.fightSec || 0) > (d.fightSec || 0)) Object.assign(d, SV.aiLog);
    }
    d.xpLearn = Math.max(0.05, Math.min(1, Number(d.xpLearn) || 0.06));
    return d;
  }
  const aiDatalog = loadAiDatalog();
  let lastAiLogSave = 0;
  function saveAiDatalog(forcePersist) {
    aiDatalog.updatedAt = Date.now();
    try { localStorage.setItem(AI_LOG_KEY, JSON.stringify(aiDatalog)); } catch (e) {}
    if (typeof SV !== 'undefined' && SV) {
      SV.aiLog = Object.assign({}, aiDatalog);
      if (forcePersist && typeof window.persist === 'function') {
        try { window.persist(false); } catch (e) {}
      }
    }
  }
  function getPlaystyleLabel() {
    const f = Math.max(1, aiDatalog.fightSec);
    if (aiDatalog.campSec / f > 0.42) return 'Bertahan / Camper';
    if (aiDatalog.sprintSec / f > 0.45) return 'Agresif Sprinter';
    const totT = aiDatalog.turnL + aiDatalog.turnR;
    if (totT > 15) {
      if (aiDatalog.turnL > aiDatalog.turnR * 1.35) return 'Penghindar Kiri';
      if (aiDatalog.turnR > aiDatalog.turnL * 1.35) return 'Penghindar Kanan';
    }
    if (aiDatalog.dashes > 8 && aiDatalog.dashes / Math.max(1, aiDatalog.rounds) >= 2.5) return 'Lincah / Dasher';
    return 'Seimbang';
  }
  window.__nbAiDatalog = aiDatalog;
  window.__nbRecordAiEvent = function (evt) {
    if (evt === 'tarot') aiDatalog.tarotThrows++;
    else if (evt === 'kill') aiDatalog.kills++;
    else if (evt === 'death') { aiDatalog.deaths++; aiDatalog.xpLearn = Math.min(1, aiDatalog.xpLearn + 0.025); }
    else if (evt === 'dash') aiDatalog.dashes++;
    saveAiDatalog(false);
  };

  // === Sistem Belajar AI Monster Progresif (Terus Belajar dari Datalog Pemain!) ===
  const aiState = { learn: Math.min(0.85, aiDatalog.xpLearn), msg50: false, msg90: false, lastSt: 'idle', lastUpd: 0 };
  window.__nbDisruptAi = amt => { aiState.learn = Math.max(0.05, aiState.learn - (Number(amt) || 0.25)); };
  const aiBadge = document.createElement('button');
  aiBadge.id = 'nbAiBadge';
  aiBadge.type = 'button';
  aiBadge.title = 'Klik untuk melihat Datalog Pemain & Adaptasi AI';
  aiBadge.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left,0px) + 16px);top:calc(env(safe-area-inset-top,0px) + 192px);font:inherit;font-size:11px;color:#f0e2c0;background:rgba(14,16,22,.72);border:1px solid #f0b95a55;border-radius:10px;padding:3px 8px;cursor:pointer;z-index:6;display:none;text-shadow:0 1px 2px #000';
  document.body.appendChild(aiBadge);

  // Modal Datalog Pemain & Status Tingkat
  const aiLogModal = document.createElement('div');
  aiLogModal.id = 'nbAiLogModal';
  aiLogModal.style.cssText = 'position:fixed;inset:0;z-index:36;background:rgba(8,10,14,.84);display:none;align-items:center;justify-content:center;padding:14px';
  aiLogModal.innerHTML = `<div class="lanBox" style="max-width:440px"><button class="lanX" id="nbAiLogClose">✕</button><h2 style="margin-bottom:6px">Datalog AI &amp; Tingkat</h2><div id="nbAiLogBody" style="font-size:12.5px;line-height:1.5;color:#e8dfc8"></div></div>`;
  document.body.appendChild(aiLogModal);
  function openAiLogModal() {
    const prof = getTierProfile();
    const body = document.getElementById('nbAiLogBody');
    if (body) {
      body.innerHTML = `
        <div class="lanCard">
          <div style="color:#f0b95a;font-weight:700;margin-bottom:4px">Tingkat Saat Ini: Tingkat ${prof.seq}</div>
          <div>• HP Musuh: <b>${prof.monHpMult.toFixed(2)}x</b> &nbsp;|&nbsp; Damage Diterima: <b>${prof.hurtMult.toFixed(2)}x</b></div>
          <div>• Kekuatan Seranganmu: <b>${Math.round(prof.dmgScale * 100)}%</b> ${prof.seq <= 3 ? '(Armor musuh sangat tebal!)' : ''}</div>
        </div>
        <div class="lanCard">
          <div style="color:#5eead4;font-weight:700;margin-bottom:4px">Memori Adaptasi AI: ${Math.round(aiState.learn * 100)}% (Datalog: ${Math.round(aiDatalog.xpLearn * 100)}%)</div>
          <div>• Gaya Terbaca: <b>${getPlaystyleLabel()}</b></div>
          <div>• Ronde: <b>${aiDatalog.rounds}</b> &nbsp;|&nbsp; Waktu Tempur: <b>${Math.round(aiDatalog.fightSec)} dtk</b></div>
          <div>• Dash: <b>${aiDatalog.dashes}</b> &nbsp;|&nbsp; Lempar Tarot: <b>${aiDatalog.tarotThrows}</b></div>
          <div>• Kill: <b>${aiDatalog.kills}</b> &nbsp;|&nbsp; Tumbang: <b>${aiDatalog.deaths}</b></div>
          <div>• Arah Elak (Kiri / Kanan): <b>${Math.round(aiDatalog.turnL)} / ${Math.round(aiDatalog.turnR)}</b></div>
        </div>
        <div class="lanRow" style="justify-content:space-between;margin-top:10px">
          <button type="button" class="lanBtn dan" id="nbAiLogReset">Reset Datalog</button>
          <button type="button" class="lanBtn pri" id="nbAiLogOk">Tutup</button>
        </div>`;
      const _rstBtn = document.getElementById('nbAiLogReset'); if (_rstBtn) _rstBtn.onclick = () => {
        Object.assign(aiDatalog, defaultAiDatalog());
        aiState.learn = aiDatalog.xpLearn;
        saveAiDatalog(true);
        toast('Datalog AI direset ke awal.');
        openAiLogModal();
      };
      const _okBtn = document.getElementById('nbAiLogOk'); if (_okBtn) _okBtn.onclick = () => { aiLogModal.style.display = 'none'; };
    }
    aiLogModal.style.display = 'flex';
  }
  aiBadge.onclick = openAiLogModal;
  const _clsBtn = document.getElementById('nbAiLogClose'); if (_clsBtn) _clsBtn.onclick = () => { aiLogModal.style.display = 'none'; };
  aiLogModal.addEventListener('click', e => { if (e.target === aiLogModal) aiLogModal.style.display = 'none'; });

  if (cfgBox && !document.getElementById('nbAiLogCfgBtn')) {
    const aiRow = document.createElement('div');
    aiRow.className = 'cfgRow';
    aiRow.style.marginTop = '8px';
    aiRow.innerHTML = `<button id="nbAiLogCfgBtn" type="button" style="width:100%;padding:7px 10px;border-radius:8px;border:1px solid #5eead4aa;background:#142228;color:#5eead4;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer">📊 Buka Datalog Pemain &amp; AI Adaptif</button>`;
    cfgBox.appendChild(aiRow);
    const _cfgBtn = document.getElementById('nbAiLogCfgBtn'); if (_cfgBtn) _cfgBtn.onclick = openAiLogModal;
  }

  // Wrap window.hurt & window.zBossHit agar setiap Tingkat (9 -> 1) terasa makin menantang!
  if (typeof window.hurt === 'function' && !window.__nbTierWrappedHurt) {
    window.__nbTierWrappedHurt = true;
    const origHurtTier = window.hurt;
    window.hurt = function (amt) {
      const prof = getTierProfile();
      const scaled = (typeof amt === 'number' && amt > 0) ? Math.max(1, Math.round(amt * prof.hurtMult)) : amt;
      return origHurtTier.call(this, scaled);
    };
  }
  if (typeof window.zBossHit === 'function' && !window.__nbTierWrappedBossHit) {
    window.__nbTierWrappedBossHit = true;
    const origBossHitTier = window.zBossHit;
    window.zBossHit = function (n, r) {
      const prof = getTierProfile();
      const scaled = (typeof n === 'number' && n > 0) ? Math.max(0.5, Math.round(n * prof.dmgScale * 10) / 10) : n;
      return origBossHitTier.call(this, scaled, r);
    };
  }

  // Override zPred: membaca dari Datalog Pemain + pembelajaran real-time (termasuk bias arah elak kiri/kanan!)
  if (typeof window.zPred === 'function' && !window.__origZPred) {
    window.__origZPred = window.zPred;
    window.zPred = function (sec) {
      if (typeof P === 'undefined' || !P || typeof zBeh === 'undefined') return window.__origZPred(sec);
      const prof = getTierProfile();
      const skill = Math.min(1, aiState.learn + prof.diffStep * 0.02);
      const leadFactor = 0.10 + skill * 0.80;
      const totTurn = aiDatalog.turnL + aiDatalog.turnR;
      const bias = totTurn > 10 ? ((aiDatalog.turnR - aiDatalog.turnL) / totTurn) * skill * 0.85 : 0;
      const jitter = (1 - skill * 0.86) * 2.2;
      const jxOff = (Math.random() - 0.5) * jitter + Math.cos(P.rotation.y || 0) * bias;
      const jzOff = (Math.random() - 0.5) * jitter - Math.sin(P.rotation.y || 0) * bias;
      return [
        P.position.x + zBeh.vx * sec * leadFactor + jxOff,
        P.position.z + zBeh.vz * sec * leadFactor + jzOff
      ];
    };
  }

  // Override spawnMonSpell: akurasi & kecepatan bola sihir meningkat seiring Datalog AI & Tingkat!
  if (typeof window.spawnMonSpell === 'function' && !window.__origSpawnMonSpell) {
    window.__origSpawnMonSpell = window.spawnMonSpell;
    window.spawnMonSpell = function (fromPos, tx, tz, fan) {
      const prof = getTierProfile();
      const skill = aiState.learn;
      const dx = tx - fromPos.x, dz = tz - fromPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const maxErr = 0.36 * (1 - skill * 0.84);
      const errAng = (Math.random() - 0.5) * 2 * maxErr;
      const baseA = Math.atan2(dx, dz) + errAng;
      const ntx = fromPos.x + Math.sin(baseA) * dist;
      const ntz = fromPos.z + Math.cos(baseA) * dist;
      const beforeLen = (typeof zMonPj !== 'undefined' && Array.isArray(zMonPj)) ? zMonPj.length : 0;
      window.__origSpawnMonSpell(fromPos, ntx, ntz, fan);
      if (typeof zMonPj !== 'undefined' && Array.isArray(zMonPj)) {
        const spdMul = 0.76 + skill * 0.24 + prof.spellSpdBonus;
        for (let i = beforeLen; i < zMonPj.length; i++) {
          zMonPj[i].vx *= spdMul;
          zMonPj[i].vz *= spdMul;
        }
      }
    };
  }

  // Wrap step(dx, dz) dengan sub-stepping + radius solid agar tidak tembus pohon, bangunan, atau NPC
  if (typeof window.step === 'function' && !window.__origStep) {
    window.__origStep = window.step;
    function solidBlocked(x, z) {
      const st = typeof state !== 'undefined' ? state : 'idle';
      const riding = typeof SV !== 'undefined' && SV.mq >= 0 && SV.mt && SV.mt[SV.mq];
      const pad = riding ? 0.92 : 0.58;
      const py = typeof P !== 'undefined' && P ? P.position.y : 0;

      if (st === 'hub') {
        const hz = typeof HZ !== 'undefined' ? HZ : 200;
        const r = Math.hypot(x, z - hz);
        if (r > (riding ? 19.8 : 20.5) || r < (riding ? 2.8 : 2.35)) return true;
        if (typeof NP !== 'undefined' && Array.isArray(NP)) {
          for (let i = 0; i < NP.length; i++) {
            const n = NP[i];
            if (Math.hypot(x - n.x, z - n.z) < (riding ? 1.35 : 0.95) && py < 2.2) return true;
          }
        }
        const pPad = riding ? 0.55 : 0.34;
        for (let i = 0; i < hubProps.length; i++) {
          const pr = hubProps[i];
          if (Math.abs(x - pr.x) < pr.hx + pPad && Math.abs(z - pr.z) < pr.hz + pPad && py < pr.top - 0.1) return true;
        }
        return false;
      }

      if (st === 'dom' && typeof dm !== 'undefined' && dm && dm.D) {
        const ar = typeof AR !== 'undefined' ? AR : 36;
        return Math.hypot(x - dm.D.cx, z - dm.D.cz) > ar - (riding ? 2.0 : 1.35);
      }

      // Batavia & Hutan Pinus
      if (Math.abs(x) > 56.5 || Math.abs(z) > 56.5) return true;
      const isFor = typeof MAP !== 'undefined' && MAP;
      if (isFor) {
        if (typeof TR !== 'undefined' && Array.isArray(TR)) {
          for (let i = 0; i < TR.length; i++) {
            const t = TR[i];
            const dx = x - t.x, dz = z - t.z;
            const trRad = Math.max(t.r || 0.45, t.sp ? 0.72 : 0.52) + pad;
            const trH = t.sp ? (9.5 * (t.s || 1)) : (t.h || 6);
            if (dx * dx + dz * dz < trRad * trRad && py < trH - 0.1) return true;
          }
        }
        return false;
      } else {
        if (typeof bl !== 'undefined' && Array.isArray(bl)) {
          const bPad = riding ? 6.05 : 5.72;
          for (let i = 0; i < bl.length; i++) {
            const b = bl[i];
            if (Math.abs(x - b.x) < bPad && Math.abs(z - b.z) < bPad && py < (b.t || 12) - 0.05) return true;
          }
        }
        if (typeof Kwat === 'function' && Kwat(x, z, riding ? 0.65 : 0.35) && py < 0.9) return true;
        const bPropPad = riding ? 0.55 : 0.32;
        for (let i = 0; i < batProps.length; i++) {
          const pr = batProps[i];
          if (Math.abs(x - pr.x) < pr.hx + bPropPad && Math.abs(z - pr.z) < pr.hz + bPropPad && py < pr.top - 0.1) return true;
        }
        if (py < 1.5 && typeof mBlk === 'function' && mBlk(x, z)) return true;
        return false;
      }
    }

    window.__nbPushOutSolid = function () {
      if (typeof P === 'undefined' || !P || !solidBlocked(P.position.x, P.position.z)) return;
      for (let rad = 0.5; rad <= 3.0; rad += 0.5) {
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const tx = P.position.x + Math.cos(ang) * rad;
          const tz = P.position.z + Math.sin(ang) * rad;
          if (!solidBlocked(tx, tz)) { P.position.x = tx; P.position.z = tz; return; }
        }
      }
    };

    window.step = function (dx, dz) {
      if (window.__nbSoloPaused) return;
      if (typeof P === 'undefined' || !P) return;
      if (solidBlocked(P.position.x, P.position.z)) window.__nbPushOutSolid();
      const dist = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.ceil(dist / 0.28));
      const sx = dx / steps, sz = dz / steps;
      for (let i = 0; i < steps; i++) {
        const nx = P.position.x + sx;
        const nz = P.position.z + sz;
        if (!solidBlocked(nx, nz)) {
          P.position.x = nx;
          P.position.z = nz;
        } else {
          // Coba meluncur di salah satu sumbu (sliding collision) agar tidak nyangkut kaku di pohon/tembok
          if (sx !== 0 && !solidBlocked(nx, P.position.z)) P.position.x = nx;
          else if (sz !== 0 && !solidBlocked(P.position.x, nz)) P.position.z = nz;
          else break;
        }
      }
    };
  }


  // Main Sync & Peer Interpolation Loop
  let lastHudRefresh = 0;
  window.__nbIsMultiplayer = () => Boolean(lan && lan.connected);

  function lanTick(now) {
    requestAnimationFrame(lanTick);
    dashStep(now);
    if (!lan.connected) return;

    const mySt = typeof state !== 'undefined' ? state : 'idle';
    const myMp = typeof MAP !== 'undefined' ? MAP : 0;

    // 1. Send local player state @ ~18 Hz (atau LANGSUNG saat HP berubah agar 100% sinkron!)
    const curMyHp = typeof hp !== 'undefined' ? Math.max(0, Math.round(hp)) : 100;
    const curMyMhp = typeof MH === 'function' ? Math.max(1, Math.round(MH())) : 100;
    const hpDirty = (curMyHp !== lan.lastSentHp || curMyMhp !== lan.lastSentMhp);
    if ((hpDirty || now - lan.lastSend >= 55) && typeof P !== 'undefined' && P && P.position) {
      lan.lastSend = now;
      lan.lastSentHp = curMyHp;
      lan.lastSentMhp = curMyMhp;
      if (hpDirty) {
        renderHud();
        sendLan({ t: 'hpSync', hp: curMyHp, mhp: curMyMhp });
      }
      const yaw = typeof zBodYaw !== 'undefined' ? zBodYaw : P.rotation.y;
      const mv = typeof zWalkAmp !== 'undefined' ? (zWalkAmp > 0.15 ? 1 : 0) : 0;
      const mnt = (typeof SV !== 'undefined' && SV && SV.mq >= 0 && SV.mt && SV.mt[SV.mq] && (mySt === 'play' || mySt === 'hub' || mySt === 'dom')) ? SV.mq : -1;
      const fly = (mnt >= 0 && typeof fy !== 'undefined' && fy > 0.35) ? 1 : 0;
      sendLan({
        t: 'pos',
        pv: PROTO_VER,
        x: Math.round(P.position.x * 100) / 100,
        y: Math.round(P.position.y * 100) / 100,
        z: Math.round(P.position.z * 100) / 100,
        ry: Math.round(yaw * 100) / 100,
        st: mySt,
        mp: myMp,
        hp: curMyHp,
        mhp: curMyMhp,
        mv,
        mnt,
        fly
      });

      // Detect local boss damage and broadcast (sertakan sisa HP + rasio pct agar beda level tetap 100% sinkron!)
      if (typeof boss !== 'undefined' && boss) {
        if (boss !== lan.lastBossRef) {
          lan.lastBossRef = boss;
          lan.lastBossHp = boss.hp;
        } else if (boss.hp < lan.lastBossHp) {
          const diff = lan.lastBossHp - boss.hp;
          lan.lastBossHp = boss.hp;
          const pct = boss.mhp > 0 ? Math.max(0, boss.hp / boss.mhp) : 0;
          sendLan({ t: 'bossDmg', seq: getTierProfile().seq, d: Math.round(diff * 10) / 10, hp: Math.max(0, Math.round(boss.hp * 10) / 10), mhp: boss.mhp, pct: Math.round(pct * 1000) / 1000 });
          if (boss.hp <= 0) sendLan({ t: 'bossKill' });
        }
      } else {
        lan.lastBossRef = null;
        lan.lastBossHp = 0;
      }

      // Detect local Domain Boss (Phoenix / Pegasus / Garuda) damage and broadcast!
      if (mySt === 'dom' && typeof dm !== 'undefined' && dm && dm.b) {
        lan.lastDomIdx = typeof dm.i === 'number' ? dm.i : -1;
        if (dm.b !== lan.lastDomRef) {
          lan.lastDomRef = dm.b;
          lan.lastDomHp = dm.b.hp;
        } else if (dm.b.hp < lan.lastDomHp) {
          const diff = lan.lastDomHp - dm.b.hp;
          lan.lastDomHp = dm.b.hp;
          const pct = dm.b.mhp > 0 ? Math.max(0, dm.b.hp / dm.b.mhp) : 0;
          sendLan({ t: 'domDmg', seq: getTierProfile().seq, i: dm.i, d: Math.round(diff * 10) / 10, hp: Math.max(0, Math.round(dm.b.hp * 10) / 10), mhp: dm.b.mhp, pct: Math.round(pct * 1000) / 1000 });
          if (dm.b.hp <= 0) sendLan({ t: 'domKill', i: dm.i });
        }
      } else {
        lan.lastDomRef = null;
        lan.lastDomHp = 0;
      }

      // Detect local card pickup and broadcast
      if (typeof got !== 'undefined') {
        if (mySt !== 'play') lan.lastGot = got;
        else if (got > lan.lastGot) {
          lan.lastGot = got;
          sendLan({ t: 'card', x: Math.round(P.position.x * 10) / 10, z: Math.round(P.position.z * 10) / 10 });
        }
      }

      // Detect local Pelita Suci trigger
      if (typeof zFright !== 'undefined') {
        if (zFright > 8.5 && lan.lastFright <= 2) {
          sendLan({ t: 'pellet' });
        }
        lan.lastFright = zFright;
      }
    }

    // 2. Interpolate remote peer 3D avatars + Fix keluar lobi kadang ketemu kadang tidak!
    const normSt = s => (s === 'talk' ? 'hub' : (s || 'idle'));
    const myNormSt = normSt(mySt);
    const myMapNum = Number(myMp || 0);
    const myName = el('lanName').value.trim() || 'Detektif';
    Object.keys(lan.peers).forEach(id => {
      const p = lan.peers[id];
      if (!p) return;
      // Sembunyikan avatar hanya jika pemain tidak mengirim sinyal > 30 detik (tahan lag spike!)
      if (p.lastSeen && now - p.lastSeen > 30000) {
        if (p.mesh) p.mesh.visible = false;
        return;
      }
      const pNormSt = normSt(p.st);
      const pMapNum = Number(p.mp || 0);
      const pWorldKey = pNormSt + ':' + (pNormSt === 'play' ? pMapNum : 0);
      if (p._lastWorldKey && p._lastWorldKey !== pWorldKey && (pNormSt === 'play' || pNormSt === 'dom')) {
        toast(p.name + ' masuk ke ' + mapLabel(pNormSt, pMapNum) + '!');
      }
      const worldChanged = p._lastWorldKey !== pWorldKey;
      p._lastWorldKey = pWorldKey;

      if (!p.mesh && typeof THREE !== 'undefined' && typeof scene !== 'undefined') {
        p.mesh = createPeerMesh(p.name, p.color);
      }
      if (!p.mesh) return;
      // Pastikan avatar teman selalu terpasang di scene aktif saat berpindah dari Lobi ke Map!
      if (typeof scene !== 'undefined' && scene && p.mesh.parent !== scene) {
        scene.add(p.mesh);
      }
      const pInSame = (pNormSt === myNormSt) || (pNormSt === 'idle' && p.lastSeen && (now - p.lastSeen) < 4000);
      const sameWorld = pInSame && (myNormSt !== 'play' || pMapNum === myMapNum) && (myNormSt === 'hub' || myNormSt === 'play' || myNormSt === 'dom');
      p.mesh.visible = sameWorld;
      if (!sameWorld) return;

      const tx = p.tx !== undefined ? p.tx : (p.x || 0);
      const ty = p.ty !== undefined ? p.ty : (p.y || 0);
      const tz = p.tz !== undefined ? p.tz : (p.z || 0);
      // Jika teman baru pindah map/keluar lobi (jarak > 18m), langsung snap posisi agar langsung terlihat!
      if (worldChanged || Math.hypot(tx - p.mesh.position.x, tz - p.mesh.position.z) > 18) {
        p.mesh.position.set(tx, ty, tz);
      } else {
        p.mesh.position.x += (tx - p.mesh.position.x) * 0.28;
        p.mesh.position.y += (ty - p.mesh.position.y) * 0.28;
        p.mesh.position.z += (tz - p.mesh.position.z) * 0.28;
      }
      if (p.try !== undefined) {
        let diff = p.try - p.mesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.mesh.rotation.y += diff * 0.25;
      }

      // Articulated Victorian Detective walk cycle + Remote Mount 3D (.glb) sync!
      const u = p.mesh.userData;
      u.phase += p.mv ? 0.19 : 0.04;
      const peerMnt = (typeof p.mnt === 'number' && p.mnt >= 0 && p.mnt <= 2) ? p.mnt : -1;
      if (peerMnt >= 0) {
        const PEER_MOUNT_URLS = ['models/phoenix.glb', 'models/pegasus.glb', 'models/garuda.glb'];
        if (!u.mountWrap) {
          u.mountWrap = new THREE.Group();
          u.mountWrap.name = 'peerMountWrap';
          p.mesh.add(u.mountWrap);
          u.curMnt = -1;
        }
        u.mountWrap.visible = true;
        if (u.curMnt !== peerMnt || !u.mountRoot) {
          // Lepas child lama TANPA memanggil dispose() pada shared GLB geometry/material
          while (u.mountWrap.children.length) u.mountWrap.remove(u.mountWrap.children[0]);
          u.mountRoot = null;
          u.mountNodes = null;
          u.curMnt = peerMnt;
          const url = PEER_MOUNT_URLS[peerMnt];
          if (window.NBGlbLoader && typeof window.NBGlbLoader.cloneSync === 'function') {
            const cloned = window.NBGlbLoader.cloneSync(url);
            if (cloned && cloned.scene) {
              const mZ = peerMnt === 0 ? 0.55 * 1.28 : (peerMnt === 1 ? 0.19 * 1.28 : 0.32 * 1.28);
              cloned.scene.scale.setScalar(1.28);
              cloned.scene.position.set(0, 0, mZ);
              u.mountWrap.add(cloned.scene);
              u.mountRoot = cloned.scene;
              u.mountNodes = cloned.nodes || {};
            } else if (typeof window.NBGlbLoader.preload === 'function') {
              window.NBGlbLoader.preload(url).catch(() => {});
            }
          }
        }
        if (u.mountRoot && u.mountNodes && window.NB && window.NB.fn && typeof window.NB.fn.animateMythicalBeast === 'function') {
          const isFly = !!p.fly;
          const moveAmp = isFly ? 1.0 : (p.mv ? 0.95 : 0.0);
          window.NB.fn.animateMythicalBeast(u.mountNodes, peerMnt, now, p.mv ? 1.45 : 0.9, true, isFly, moveAmp, u.mountRoot);
        }
        // Pose menunggang di atas pelana tunggangan
        u.legL.rotation.x = -0.68;
        u.legR.rotation.x = -0.68;
        u.legL.rotation.z = 0.24;
        u.legR.rotation.z = -0.24;
        u.armL.rotation.x = -0.58;
        u.armR.rotation.x = -0.45;
        u.bod.position.y = 1.02 + Math.sin(u.phase) * (p.fly ? 0.08 : 0.03);
        if (u.label) u.label.position.y = 3.85;
      } else {
        if (u.mountWrap) u.mountWrap.visible = false;
        const sw = p.mv ? Math.sin(u.phase) * 0.55 : 0;
        u.legL.rotation.x = sw;
        u.legR.rotation.x = -sw;
        u.legL.rotation.z = 0;
        u.legR.rotation.z = 0;
        u.armL.rotation.x = -sw * 0.7;
        u.armR.rotation.x = -0.35 + sw * 0.22;
        u.bod.position.y = p.mv ? Math.abs(Math.sin(u.phase)) * 0.06 : Math.sin(u.phase) * 0.015;
        if (u.label) u.label.position.y = 2.95;
      }
      updateLabelSprite(u.label, p.hp || 0, p.mhp || 100);

      // Co-op proximity heal if teammate is low HP (<45%) and within 3.4m
      if (typeof P !== 'undefined' && P && P.position && p.mhp > 0 && p.hp > 0 && p.hp < p.mhp * 0.45 && now - lan.lastHealSent > 7000) {
        const dist = Math.hypot(P.position.x - p.mesh.position.x, P.position.z - p.mesh.position.z);
        if (dist < 3.4) {
          lan.lastHealSent = now;
          sendLan({ t: 'heal', to: id, amt: 35, name: myName });
          toast('Kamu memulihkan ' + p.name + ' (+35 HP)!');
        }
      }
    });

    if (now - lastHudRefresh > 500) {
      lastHudRefresh = now;
      renderHud();
      if (lan.modalOpen) renderModal();
    }
  }
  requestAnimationFrame(lanTick);
})();
