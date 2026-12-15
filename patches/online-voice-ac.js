/* Nocturne Batavia — Online Jarak Jauh (WebRTC Kode Room), On Mic (Voice Chat), & Anti-Cheat */
(() => {
  'use strict';
  if (window.__nbOnlineVoiceLoaded) return;
  window.__nbOnlineVoiceLoaded = true;

  const MAX_PLAYERS = 4;
  const COLORS = ['#f0b95a', '#5eead4', '#fb7185', '#7dd3fc'];
  const PREFIX = 'nocturne-batavia-';

  function toast(msg) {
    if (typeof say === 'function') say(msg);
  }

  // =========================================================================
  // 1. ANTI-CHEAT (Validasi Paket Host + Integritas Save Lokal)
  // =========================================================================
  const ac = {
    stats: Object.create(null),
    get(id) {
      if (!this.stats[id]) {
        this.stats[id] = {
          lx: 0, lz: 0, lst: '', lmp: -1, lt: 0,
          lastBossT: 0, lastLootT: 0, lastHealT: 0,
          strikes: 0, lastStrikeT: 0, banned: false
        };
      }
      return this.stats[id];
    },
    clearPeer(id) {
      delete this.stats[id];
    },
    strike(id, reason, kickFn) {
      const s = this.get(id);
      const now = performance.now();
      // Strike lama luruh otomatis tiap 12 detik agar lag sesaat tidak menyebabkan salah kick
      if (s.lastStrikeT > 0 && now - s.lastStrikeT > 12000) {
        s.strikes = Math.max(0, s.strikes - Math.floor((now - s.lastStrikeT) / 12000));
      }
      s.lastStrikeT = now;
      s.strikes++;
      if (s.strikes >= 6 && !s.banned) {
        s.banned = true;
        toast('Anti-Cheat: Pemain mencurigakan diblokir (' + reason + ')');
        if (typeof kickFn === 'function') kickFn(id);
      }
      return !s.banned;
    },
    validate(id, m, kickFn) {
      if (!id || !m || typeof m !== 'object') return false;
      const s = this.get(id);
      if (s.banned) return false;
      const now = performance.now();

      if (m.t === 'pos') {
        const x = Number(m.x) || 0, z = Number(m.z) || 0;
        const st = m.st || '';
        const mp = Number(m.mp) || 0;
        // Batas koordinat sesuai peta asli: Batavia/Hutan (±65), Balai Lentera (z≈200), Domain (±760)
        // Kompatibel lintas versi & map ekspansi (Batavia, Hutan, Gamelan, Lonceng, Balai Lentera, Domain)
        const outOfBounds = (Math.abs(x) > 850 || Math.abs(z) > 850);
        if (outOfBounds) return this.strike(id, 'koordinat ilegal', kickFn) && false;

        if (m.hp !== undefined && Number.isFinite(Number(m.hp))) m.hp = Math.max(0, Math.min(2500, Number(m.hp)));
        if (m.mhp !== undefined && Number.isFinite(Number(m.mhp))) m.mhp = Math.max(20, Math.min(2500, Number(m.mhp)));

        // Hanya cek kecepatan jika peta & state sama (tidak pindah Batavia <-> Hutan / Domain / respawn)
        if (s.lt > 0 && s.lst === st && s.lmp === mp && (now - s.lt) > 45 && (now - s.lt) < 1500) {
          const dist = Math.hypot(x - s.lx, z - s.lz);
          const spd = dist / ((now - s.lt) / 1000);
          // Batas aman: Dash + Sprint + Pegasus terbang maks ~42 m/s; flag di atas 58 m/s
          if (spd > 58) {
            this.strike(id, 'speed/teleport', kickFn);
          }
        }
        s.lx = x; s.lz = z; s.lst = st; s.lmp = mp; s.lt = now;
        return true;
      }

      if (m.t === 'bossDmg') {
        const d = Number(m.d) || 0;
        if (d <= 0 || d > 120 || now - s.lastBossT < 80) {
          if (d > 120) this.strike(id, 'damage ilegal', kickFn);
          m.d = Math.max(0, Math.min(100, d));
          if (now - s.lastBossT < 80) return false;
        }
        s.lastBossT = now;
        return true;
      }

      if (m.t === 'loot') {
        const lx = Number(m.x) || 0, lm = Number(m.m) || 0, ls = Number(m.s) || 0;
        if (lx < 0 || lx > 1500 || lm < 0 || lm > 12 || ls < 0 || ls > 8 || now - s.lastLootT < 850) {
          this.strike(id, 'loot ilegal', kickFn);
          m.x = Math.max(0, Math.min(1500, lx));
          m.m = Math.max(0, Math.min(12, lm));
          m.s = Math.max(0, Math.min(8, ls));
          if (now - s.lastLootT < 850) return false;
        }
        s.lastLootT = now;
        return true;
      }

      if (m.t === 'heal') {
        const amt = Number(m.amt) || 0;
        if (amt <= 0 || amt > 45 || now - s.lastHealT < 5500) {
          this.strike(id, 'heal ilegal', kickFn);
          return false;
        }
        s.lastHealT = now;
        return true;
      }

      return true;
    }
  };
  window.__nbAC = ac;

  // Local save checksum integrity guard (FNV-1a ringan pada SV)
  function fnvHash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(36);
  }
  function svSig(sv) {
    return fnvHash([sv.J, sv.lv, sv.xp, sv.mat, sv.es, (sv.mt || []).join(','), 'NB87'].join('|'));
  }
  if (typeof window.persist === 'function' && !window.__origPersistAC) {
    window.__origPersistAC = window.persist;
    window.persist = function (c) {
      if (typeof SV !== 'undefined' && SV) {
        SV.lv = Math.max(0, Math.min(9, Math.floor(Number(SV.lv) || 0)));
        SV.xp = Math.max(0, Math.min(999999, Math.floor(Number(SV.xp) || 0)));
        SV.mat = Math.max(0, Math.min(9999, Math.floor(Number(SV.mat) || 0)));
        SV.es = Math.max(0, Math.min(9999, Math.floor(Number(SV.es) || 0)));
        SV._ac = svSig(SV);
      }
      return window.__origPersistAC(c);
    };
  }
  setTimeout(() => {
    if (typeof SV !== 'undefined' && SV && SV._ac && SV._ac !== svSig(SV)) {
      SV.lv = Math.max(0, Math.min(9, Math.floor(Number(SV.lv) || 0)));
      SV.xp = Math.max(0, Math.min(5000, Math.floor(Number(SV.xp) || 0)));
      SV.mat = Math.max(0, Math.min(100, Math.floor(Number(SV.mat) || 0)));
      SV.es = Math.max(0, Math.min(100, Math.floor(Number(SV.es) || 0)));
      SV._ac = svSig(SV);
      if (typeof window.persist === 'function') window.persist(false);
      toast('Anti-Cheat: Anomali save lokal diperbaiki.');
    }
  }, 1200);

  // Wrap onLanMsg untuk validasi Anti-Cheat pada mode LAN & Client Online (tanpa validasi ganda!)
  if (typeof window.onLanMsg === 'function' && !window.__origOnLanMsgAC) {
    window.__origOnLanMsgAC = window.onLanMsg;
    window.onLanMsg = function (raw, alreadyValidated) {
      try {
        const m = JSON.parse(raw);
        if (m && m.t === 'voice') {
          playLanVoiceChunk(m.d, m.from || 'lan', m.sr);
          return;
        }
        if (!alreadyValidated && m && m.from && !ac.validate(m.from, m, null)) return;
        return window.__origOnLanMsgAC(JSON.stringify(m));
      } catch (e) {
        return window.__origOnLanMsgAC(raw);
      }
    };
  }

  // =========================================================================
  // 2. ONLINE JARAK JAUH (WebRTC PeerJS — Kode Room 6 Karakter)
  // =========================================================================
  const online = {
    active: false,
    role: 'none', // none | host | client
    peer: null,
    code: '',
    myId: '',
    myName: 'Detektif',
    conns: new Map(), // peerId -> { conn, id, name, color, slot }
    hostConn: null,
    roster: [],
    calls: new Map() // peerId -> MediaConnection
  };

  let peerJsPromise = null;
  function loadPeerJs() {
    if (typeof window.Peer !== 'undefined') return Promise.resolve();
    if (peerJsPromise) return peerJsPromise;
    peerJsPromise = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
      sc.onload = () => resolve();
      sc.onerror = () => { peerJsPromise = null; reject(new Error('Butuh koneksi internet untuk mode Online.')); };
      document.head.appendChild(sc);
    });
    return peerJsPromise;
  }

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = 'NB';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function onlineEmitStatus(connected, err) {
    const st = {
      role: online.role,
      connected,
      id: online.myId,
      ip: online.code ? ('Kode: ' + online.code) : '',
      max: MAX_PLAYERS,
      error: err || '',
      players: online.roster
    };
    if (typeof window.onLanStatus === 'function') {
      window.onLanStatus(JSON.stringify(st));
    }
    updateMicBtnVis(connected);
  }

  function onlineFreeSlot() {
    const used = new Set([0]);
    online.conns.forEach(c => used.add(c.slot));
    for (let i = 1; i < MAX_PLAYERS; i++) if (!used.has(i)) return i;
    return -1;
  }

  function onlineSyncHostRoster() {
    const arr = [{ id: 'p1', name: online.myName, color: COLORS[0], peerId: online.peer ? online.peer.id : '' }];
    online.conns.forEach((info, pid) => {
      arr.push({ id: info.id, name: info.name, color: info.color, peerId: pid });
    });
    online.roster = arr;
    const msg = JSON.stringify({ t: 'roster', players: arr });
    online.conns.forEach(info => {
      if (info.conn && info.conn.open) {
        try { info.conn.send(msg); } catch (e) {}
      }
    });
    onlineEmitStatus(true, '');
  }

  function stopOnline(notify) {
    stopAllVoice();
    if (online.reaper) { clearInterval(online.reaper); online.reaper = null; }
    online.conns.forEach(info => { try { info.conn.close(); } catch (e) {} });
    online.conns.clear();
    if (online.hostConn) { try { online.hostConn.close(); } catch (e) {} online.hostConn = null; }
    if (online.peer) { try { online.peer.destroy(); } catch (e) {} online.peer = null; }
    online.active = false;
    online.role = 'none';
    online.code = '';
    online.myId = '';
    online.roster = [];
    if (notify) onlineEmitStatus(false, '');
  }

  function sendOnline(jsonStr) {
    if (!online.active) return;
    try {
      if (online.role === 'host') {
        let out = jsonStr;
        try {
          const obj = JSON.parse(jsonStr);
          if (!obj.from) obj.from = 'p1';
          out = JSON.stringify(obj);
        } catch (e) {}
        online.conns.forEach(info => {
          if (info.conn && info.conn.open) {
            try { info.conn.send(out); } catch (e) {}
          }
        });
      } else if (online.role === 'client' && online.hostConn && online.hostConn.open) {
        online.hostConn.send(jsonStr);
      }
    } catch (e) {}
  }

  // Daftar transport adapter aman (tanpa Proxy ke objek Java WebView!)
  window.__nbOnlineTransport = {
    isActive: () => online.active,
    send: (json) => sendOnline(json),
    stop: () => stopOnline(true),
    setPlayerName: (name) => {
      online.myName = String(name || 'Detektif').slice(0, 16);
      if (online.active) {
        if (online.role === 'host') onlineSyncHostRoster();
        else if (online.hostConn && online.hostConn.open) {
          online.hostConn.send(JSON.stringify({ t: 'rename', name: online.myName }));
        }
      }
    }
  };

  async function startOnlineHost(playerName) {
    if (window.LanBridge && !online.active) { try { window.LanBridge.stop(); } catch (e) {} }
    stopOnline(false);
    setModalErr('Menghubungkan ke server Online...');
    try {
      await loadPeerJs();
    } catch (e) {
      setModalErr(e.message);
      return;
    }
    const code = genCode();
    online.active = true;
    online.role = 'host';
    online.code = code;
    online.myId = 'p1';
    online.myName = (playerName || 'Host').trim().slice(0, 16) || 'Host';
    online.roster = [{ id: 'p1', name: online.myName, color: COLORS[0] }];

    const PEER_ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' }] };
    const peer = new window.Peer(PREFIX + code, { debug: 0, config: PEER_ICE });
    online.peer = peer;

    peer.on('open', () => {
      setModalErr('');
      onlineSyncHostRoster();
      toast('Room Online aktif! Kode: ' + code);
    });

    peer.on('call', call => {
      attachIncomingCall(call);
    });

    // Pembersih otomatis pemain hantu (koneksi mati/gantung >14 detik langsung dihapus!)
    if (online.reaper) clearInterval(online.reaper);
    online.reaper = setInterval(() => {
      if (!online.active || online.role !== 'host') { clearInterval(online.reaper); online.reaper = null; return; }
      const nowT = Date.now();
      let changed = false;
      online.conns.forEach((info, pid) => {
        if (!info.conn || !info.conn.open || (nowT - info.lastSeen > 14000)) {
          try { if (info.conn) info.conn.close(); } catch (e) {}
          online.conns.delete(pid);
          ac.clearPeer(info.id);
          changed = true;
          const left = JSON.stringify({ t: 'leave', from: info.id, name: info.name });
          online.conns.forEach(o => { if (o.conn && o.conn.open) { try { o.conn.send(left); } catch (e) {} } });
          if (typeof window.onLanMsg === 'function') window.onLanMsg(left, true);
        }
      });
      if (changed) onlineSyncHostRoster();
    }, 4000);

    peer.on('connection', conn => {
      // Hapus koneksi lama dari peerId yang sama agar pemain tidak pernah mengganda!
      if (online.conns.has(conn.peer)) {
        const old = online.conns.get(conn.peer);
        try { if (old && old.conn) old.conn.close(); } catch (e) {}
        online.conns.delete(conn.peer);
      }
      // Bersihkan slot mati sebelum alokasi
      online.conns.forEach((o, pid) => { if (!o.conn || !o.conn.open) online.conns.delete(pid); });

      const slot = onlineFreeSlot();
      if (slot < 0) {
        const rejectFull = () => {
          try { conn.send(JSON.stringify({ t: 'err', msg: 'Room penuh (maks 4 pemain)' })); } catch (e) {}
          setTimeout(() => { try { conn.close(); } catch (e) {} }, 200);
        };
        if (conn.open) rejectFull(); else conn.on('open', rejectFull);
        return;
      }
      const id = 'p' + (slot + 1);
      ac.clearPeer(id);
      const info = { conn, id, name: 'Detektif ' + (slot + 1), color: COLORS[slot % COLORS.length], slot, lastSeen: Date.now(), opened: false };
      online.conns.set(conn.peer, info);

      const handleOpen = () => {
        if (info.opened) return;
        info.opened = true;
        info.lastSeen = Date.now();
        onlineSyncHostRoster();
        try { conn.send(JSON.stringify({ t: 'welcome', id, players: online.roster, pv: 32 })); } catch (e) {}
        if (voice.on && voice.stream) callOnlinePeer(conn.peer);
      };
      if (conn.open) handleOpen();
      else conn.on('open', handleOpen);

      const handleClose = () => {
        const rem = online.conns.get(conn.peer);
        if (!rem || rem.conn !== conn) return;
        online.conns.delete(conn.peer);
        ac.clearPeer(rem.id);
        onlineSyncHostRoster();
        const left = JSON.stringify({ t: 'leave', from: rem.id, name: rem.name });
        online.conns.forEach(o => { if (o.conn && o.conn.open) { try { o.conn.send(left); } catch (e) {} } });
        if (typeof window.onLanMsg === 'function') window.onLanMsg(left, true);
      };

      conn.on('data', raw => {
        try {
          info.lastSeen = Date.now();
          const m = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (!m || typeof m !== 'object') return;
          if (m.t === 'hello' || m.t === 'rename') {
            info.name = String(m.name || info.name).trim().slice(0, 16) || info.name;
            onlineSyncHostRoster();
            // Selalu balas welcome pada hello agar klien beda versi langsung login tanpa macet!
            if (m.t === 'hello') {
              try { conn.send(JSON.stringify({ t: 'welcome', id: info.id, players: online.roster, pv: 32 })); } catch (e) {}
            }
            return;
          }
          const kickFn = () => { try { conn.close(); } catch (e) {} };
          if (!ac.validate(info.id, m, kickFn)) return;
          m.from = info.id;
          const relayed = JSON.stringify(m);
          online.conns.forEach((other, pid) => {
            if (pid !== conn.peer && other.conn && other.conn.open) {
              try { other.conn.send(relayed); } catch (e) {}
            }
          });
          if (typeof window.onLanMsg === 'function') window.onLanMsg(relayed, true);
        } catch (e) {}
      });

      conn.on('close', handleClose);
      conn.on('error', handleClose);
    });

    peer.on('error', err => {
      setModalErr('Online error: ' + (err && err.type ? err.type : 'gagal terhubung'));
    });
  }

  async function joinOnlineRoom(rawCode, playerName) {
    const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) { setModalErr('Masukkan Kode Room Online (contoh: NB4829).'); return; }
    if (window.LanBridge && !online.active) { try { window.LanBridge.stop(); } catch (e) {} }
    stopOnline(false);
    setModalErr('Menghubungkan ke Room ' + code + '...');
    try {
      await loadPeerJs();
    } catch (e) {
      setModalErr(e.message);
      return;
    }
    online.active = true;
    online.role = 'client';
    online.code = code;
    online.myId = '';
    online.myName = (playerName || 'Detektif').trim().slice(0, 16) || 'Detektif';

    const PEER_ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' }] };
    const peer = new window.Peer(undefined, { debug: 0, config: PEER_ICE });
    online.peer = peer;

    peer.on('call', call => attachIncomingCall(call));

    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'raw' });
      online.hostConn = conn;
      let welcomed = false;
      let helloTries = 0;
      let helloTimer = null;
      const sendHello = () => {
        if (!online.active || !conn.open || welcomed || helloTries >= 5) {
          if (helloTimer) { clearInterval(helloTimer); helloTimer = null; }
          return;
        }
        helloTries++;
        try { conn.send(JSON.stringify({ t: 'hello', name: online.myName, pv: 32 })); } catch (e) {}
      };
      const onClientOpen = () => {
        setModalErr('');
        sendHello();
        if (!helloTimer) helloTimer = setInterval(sendHello, 1200);
        onlineEmitStatus(true, '');
        toast('Terhubung ke Room Online ' + code + '!');
      };
      if (conn.open) onClientOpen();
      else conn.on('open', onClientOpen);
      conn.on('data', raw => {
        try {
          const str = typeof raw === 'string' ? raw : JSON.stringify(raw);
          const m = JSON.parse(str);
          if (m.t === 'welcome') {
            welcomed = true;
            if (helloTimer) { clearInterval(helloTimer); helloTimer = null; }
            online.myId = m.id || 'p2';
          }
          if (m.t === 'roster' || m.t === 'welcome') {
            if (Array.isArray(m.players)) {
              online.roster = m.players;
              onlineEmitStatus(true, '');
              if (voice.on && voice.stream) callAllOnlinePeers();
            }
          }
          if (m.t === 'err') {
            setModalErr(m.msg || 'Ditolak oleh Host');
            stopOnline(true);
            return;
          }
          if (typeof window.onLanMsg === 'function') window.onLanMsg(str, false);
        } catch (e) {}
      });
      conn.on('close', () => {
        if (online.active) {
          stopOnline(false);
          onlineEmitStatus(false, 'Terputus dari Room Online');
        }
      });
    });

    peer.on('error', err => {
      setModalErr('Gagal masuk room ' + code + ' (' + (err && err.type ? err.type : 'offline') + ')');
      stopOnline(false);
      onlineEmitStatus(false, '');
    });
  }

  // =========================================================================
  // 3. ON MIC (VOICE CHAT — WebRTC untuk Online & Audio Ringan untuk LAN!)
  // =========================================================================
  const voice = {
    on: false,
    stream: null,
    audioEls: new Map(),
    lanCtx: null,
    lanProc: null,
    lanGain: null,
    playCtx: null,
    nextPlayT: 0,
    peerNextT: Object.create(null),
    vadHangover: 0
  };

  const micStyle = document.createElement('style');
  micStyle.textContent = `
    #bMic{position:fixed;top:calc(env(safe-area-inset-top,0px) + 44px);right:calc(env(safe-area-inset-right,0px) + 298px);height:34px;padding:0 11px;border-radius:17px;border:1px solid #f0b95a99;background:rgba(14,16,20,.84);color:#d8ccb4;font:inherit;font-size:12px;z-index:6;cursor:pointer;display:none;align-items:center;gap:4px;white-space:nowrap}
    #bMic.on{border-color:#4ade80;color:#4ade80;background:rgba(14,30,20,.9)}
  `;
  document.head.appendChild(micStyle);

  const bMic = document.createElement('button');
  bMic.id = 'bMic';
  bMic.textContent = 'Mic: Off';
  bMic.title = 'Aktifkan / Matikan Mikrofon (Voice Chat)';
  document.body.appendChild(bMic);

  let lastMicVis = false;
  function updateMicBtnVis(connected) {
    if (connected !== lastMicVis) {
      lastMicVis = connected;
      bMic.style.display = connected ? 'flex' : 'none';
      if (!connected) stopAllVoice();
    }
  }

  if (typeof window.onLanStatus === 'function' && !window.__origOnLanStatusMic) {
    window.__origOnLanStatusMic = window.onLanStatus;
    window.onLanStatus = function (raw) {
      try {
        const st = JSON.parse(raw);
        updateMicBtnVis(!!st.connected);
      } catch (e) {}
      return window.__origOnLanStatusMic(raw);
    };
  }

  // Mixer tunggal WebAudio + DynamicsCompressor khusus paket suara LAN (bebas tabrakan antar pembicara & hemat AudioContext)
  function ensureVoiceMixer() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!voice.playCtx || voice.playCtx.state === 'closed') {
        try {
          voice.playCtx = new AC({ latencyHint: 'interactive' });
        } catch (e) {
          voice.playCtx = new AC();
        }
        voice.compressor = null;
        voice.masterGain = null;
      }
      if (voice.playCtx.state === 'suspended') voice.playCtx.resume().catch(() => {});
      if (!voice.compressor) {
        const comp = voice.playCtx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.14;
        const mg = voice.playCtx.createGain();
        mg.gain.value = 0.90;
        comp.connect(mg);
        mg.connect(voice.playCtx.destination);
        voice.compressor = comp;
        voice.masterGain = mg;
      }
      return voice.playCtx;
    } catch (e) {
      return null;
    }
  }

  // Pastikan AudioContext BGM game tidak ikut tersuspend saat mic/call aktif (TANPA memaksa play lagu yang sedang mati!)
  function keepBgmCtxActive() {
    try {
      if (window.__nbBgmCtx && window.__nbBgmCtx.state === 'suspended') {
        window.__nbBgmCtx.resume().catch(() => {});
      }
      if (window._hAC && window._hAC.state === 'suspended') {
        window._hAC.resume().catch(() => {});
      }
    } catch (e) {}
  }

  function attachIncomingCall(call) {
    if (!call) return;
    try { call.answer(voice.stream || undefined); } catch (e) {}
    call.on('stream', remoteStream => {
      let a = voice.audioEls.get(call.peer);
      if (!a) {
        a = document.createElement('audio');
        a.dataset.nbVoicePeer = '1';
        a.autoplay = true;
        a.playsInline = true;
        document.body.appendChild(a);
        voice.audioEls.set(call.peer, a);
      }
      a.srcObject = remoteStream;
      a.muted = false;
      a.volume = 0.88;
      a.play().catch(() => {});
      // Turunkan target jitter buffer WebRTC agar suara mic online tidak delay!
      try {
        const pc = call.peerConnection;
        if (pc && typeof pc.getReceivers === 'function') {
          pc.getReceivers().forEach(r => {
            if (r && r.track && r.track.kind === 'audio' && 'playoutDelayHint' in r) {
              r.playoutDelayHint = 0.02;
            }
          });
        }
      } catch (e) {}
      setTimeout(keepBgmCtxActive, 180);
    });
    call.on('close', () => {
      const a = voice.audioEls.get(call.peer);
      if (a) { a.remove(); voice.audioEls.delete(call.peer); }
      online.calls.delete(call.peer);
    });
    online.calls.set(call.peer, call);
  }

  function resumeAllPeerAudio() {
    try {
      if (voice.playCtx && voice.playCtx.state === 'suspended') voice.playCtx.resume().catch(() => {});
    } catch (e) {}
    voice.audioEls.forEach(a => {
      try {
        a.muted = false;
        a.volume = 0.88;
        const pr = a.play();
        if (pr && typeof pr.catch === 'function') pr.catch(() => {});
      } catch (e) {}
    });
    keepBgmCtxActive();
  }

  function callOnlinePeer(remotePeerId, forceUpgrade) {
    if (!online.peer || !voice.stream || !remotePeerId || remotePeerId === online.peer.id) return;
    const existing = online.calls.get(remotePeerId);
    if (existing) {
      // Coba upgrade track audio secara langsung bila sudah ada sender
      const track = voice.stream.getAudioTracks()[0] || null;
      let replaced = false;
      try {
        const pc = existing.peerConnection;
        if (pc && typeof pc.getSenders === 'function' && track) {
          const sender = pc.getSenders().find(s => s && s.track && s.track.kind === 'audio');
          if (sender && typeof sender.replaceTrack === 'function') {
            sender.replaceTrack(track).catch(() => {});
            replaced = true;
          }
        }
      } catch (e) {}
      if (replaced || !forceUpgrade) {
        resumeAllPeerAudio();
        return;
      }
      // Call lama masih receive-only (diterima saat Mic Off) -> tutup lalu buat call 2-arah baru!
      try { existing.close(); } catch (e) {}
      online.calls.delete(remotePeerId);
    }
    try {
      const call = online.peer.call(remotePeerId, voice.stream);
      if (call) attachIncomingCall(call);
    } catch (e) {}
    resumeAllPeerAudio();
  }

  function callAllOnlinePeers(forceUpgrade) {
    if (!online.peer || !voice.stream) return;
    online.roster.forEach(p => {
      if (p.peerId && p.peerId !== online.peer.id) callOnlinePeer(p.peerId, forceUpgrade);
    });
    resumeAllPeerAudio();
  }

  // LAN Offline Smooth Voice Streaming (Exact 8kHz Linear Resample + 500ms VAD Hangover + Jitter Buffer + De-Click)
  function startLanVoiceCapture() {
    if (!voice.stream || online.active) return;
    try {
      const sharedCtx = ensureVoiceMixer();
      if (!sharedCtx) return;
      voice.lanCtx = sharedCtx;
      const src = voice.lanCtx.createMediaStreamSource(voice.stream);
      // Buffer 1024 (~21ms @ 48kHz, 4x lebih responsif dibanding 4096!) agar mic LAN bebas delay
      const proc = voice.lanCtx.createScriptProcessor(1024, 1, 1);
      const silentGain = voice.lanCtx.createGain();
      silentGain.gain.value = 0; // Mencegah echo/feedback lokal di speaker HP
      const TARGET_SR = 8000;
      const inSr = voice.lanCtx.sampleRate || 48000;
      const step = inSr / TARGET_SR;
      voice.vadHangover = 0;

      proc.onaudioprocess = ev => {
        if (!voice.on || online.active || !window.LanBridge) return;
        const inp = ev.inputBuffer.getChannelData(0);
        let peak = 0;
        for (let i = 0; i < inp.length; i += 4) {
          const a = Math.abs(inp[i]);
          if (a > peak) peak = a;
        }
        // VAD hangover 14 frame (~300ms @ 1024 samples) agar suku kata tetap halus tapi respons instan
        if (peak >= 0.012) {
          voice.vadHangover = 14;
        } else if (voice.vadHangover > 0) {
          voice.vadHangover--;
        } else {
          return;
        }
        // Linear-interpolation resampling ke TEPAT 8000Hz (bebas gap di HP 44.1kHz maupun 48kHz & kompatibel versi lama)
        const outLen = Math.max(1, Math.round(inp.length / step));
        const chars = new Array(outLen);
        let prev = 0;
        for (let i = 0; i < outLen; i++) {
          const pos = i * step;
          const idx = Math.floor(pos);
          const frac = pos - idx;
          const s0 = inp[idx] || 0;
          const s1 = inp[Math.min(inp.length - 1, idx + 1)] || s0;
          const interp = s0 + (s1 - s0) * frac;
          // Anti-aliasing lembut agar suara bersih tanpa noise tajam
          const smooth = prev * 0.25 + interp * 0.75;
          prev = smooth;
          const v = Math.max(-1, Math.min(1, smooth));
          chars[i] = String.fromCharCode(Math.round((v + 1) * 127.5));
        }
        try {
          window.LanBridge.send(JSON.stringify({ t: 'voice', d: btoa(chars.join('')), sr: TARGET_SR }));
        } catch (e) {}
      };
      src.connect(proc);
      proc.connect(silentGain);
      silentGain.connect(voice.lanCtx.destination);
      voice.lanProc = proc;
      voice.lanGain = silentGain;
    } catch (e) {}
  }

  function playLanVoiceChunk(b64, peerKey, srHint) {
    if (!b64 || b64.length > 4096) return;
    try {
      if (!ensureVoiceMixer()) return;
      const now = voice.playCtx.currentTime;
      const pk = peerKey || 'lan';
      let nextT = voice.peerNextT[pk] || 0;
      // Jika antrean sempat tertinggal > 130ms karena lag Wi-Fi, langsung snap ke real-time (22ms) agar tidak delay permanen!
      if (nextT > now + 0.13) nextT = now + 0.022;
      // Jitter pre-buffer ultra-rendah 22ms (turun dari 95ms) agar suara langsung terdengar real-time
      if (nextT < now + 0.006) nextT = now + 0.022;

      const bin = atob(b64);
      const len = bin.length;
      if (len < 8) return;
      const sr = (typeof srHint === 'number' && srHint >= 6000 && srHint <= 24000) ? srHint : 8000;
      const buf = voice.playCtx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      const fadeN = Math.min(16, Math.floor(len * 0.12)); // ~2ms edge de-click fade
      let lp = 0;
      for (let i = 0; i < len; i++) {
        let s = (bin.charCodeAt(i) / 127.5) - 1;
        // 1-pole low-pass filter untuk menghaluskan kuantisasi 8-bit
        lp = lp * 0.32 + s * 0.68;
        let env = 1;
        if (i < fadeN) env = i / fadeN;
        else if (i >= len - fadeN) env = (len - 1 - i) / fadeN;
        ch[i] = lp * env;
      }
      const src = voice.playCtx.createBufferSource();
      src.buffer = buf;
      src.connect(voice.compressor || voice.playCtx.destination);
      src.start(nextT);
      voice.peerNextT[pk] = nextT + buf.duration;
    } catch (e) {}
  }

  // Hanya matikan mikrofon lokal (tetap mendengar teman bicara & tidak merusak call online!)
  function muteLocalMic(hardStop) {
    voice.on = false;
    bMic.classList.remove('on');
    bMic.textContent = 'Mic: Off';
    if (voice.lanProc) { try { voice.lanProc.disconnect(); } catch (e) {} voice.lanProc = null; }
    if (voice.lanGain) { try { voice.lanGain.disconnect(); } catch (e) {} voice.lanGain = null; }
    if (voice.lanCtx && voice.lanCtx !== voice.playCtx) { try { voice.lanCtx.close(); } catch (e) {} } voice.lanCtx = null;
    if (voice.stream) {
      if (hardStop || !online.active) {
        voice.stream.getAudioTracks().forEach(t => { t.enabled = false; t.stop(); });
        voice.stream = null;
      } else {
        // Di mode Online, cukup disable track lokal agar panggilan WebRTC 2-arah tetap sinkron lintas versi!
        voice.stream.getAudioTracks().forEach(t => { t.enabled = false; });
      }
    }
    resumeAllPeerAudio();
  }

  // Tutup seluruh panggilan suara saat keluar dari room
  function stopAllVoice() {
    muteLocalMic(true);
    voice.compressor = null; voice.masterGain = null;
    if (voice.playCtx) { try { voice.playCtx.close(); } catch (e) {} voice.playCtx = null; voice.nextPlayT = 0; voice.peerNextT = Object.create(null); }
    online.calls.forEach(c => { try { c.close(); } catch (e) {} });
    online.calls.clear();
    voice.audioEls.forEach(a => a.remove());
    voice.audioEls.clear();
  }

  bMic.onclick = async () => {
    if (voice.on) {
      muteLocalMic(false);
      toast('Mikrofon dimatikan (kamu tetap bisa mendengar teman).');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('Mikrofon tidak didukung di perangkat ini.');
      return;
    }
    try {
      const hasLiveTrack = voice.stream && voice.stream.getAudioTracks().some(t => t.readyState === 'live');
      if (hasLiveTrack) {
        voice.stream.getAudioTracks().forEach(t => { t.enabled = true; });
      } else {
        try {
          voice.stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, latency: 0.02, channelCount: 1 }
          });
        } catch (gumErr) {
          voice.stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false }
          });
        }
      }
      voice.on = true;
      bMic.classList.add('on');
      bMic.textContent = 'Mic: On';
      toast('Mikrofon aktif! Teman di room bisa mendengarmu.');
      if (online.active) callAllOnlinePeers(true);
      else startLanVoiceCapture();
      // Pastikan playback suara teman tetap aktif di Android WebView setelah mic menyala
      setTimeout(resumeAllPeerAudio, 150);
      setTimeout(resumeAllPeerAudio, 600);
      if (!voice.bgmGuardTimer) {
        voice.bgmGuardTimer = setInterval(() => {
          if (voice.on || online.calls.size > 0) keepBgmCtxActive();
        }, 800);
      }
    } catch (e) {
      toast('Izin mikrofon diperlukan untuk On Mic.');
    }
  };

  // =========================================================================
  // 4. TAMBAHKAN KARTU ONLINE JARAK JAUH KE MODAL LAN (#lanModal)
  // =========================================================================
  function setModalErr(msg) {
    const e = document.getElementById('lanErr');
    if (e) e.textContent = msg || '';
  }

  const idleView = document.getElementById('lanIdleView');
  if (idleView && !document.getElementById('nbOnlineCard')) {
    const card = document.createElement('div');
    card.id = 'nbOnlineCard';
    card.className = 'lanCard';
    card.innerHTML = `
      <div style="color:#5eead4;font-weight:700;margin-bottom:5px">Online Jarak Jauh (Beda Wi-Fi / Kuota • Anti-Cheat Aktif)</div>
      <div class="lanRow" style="margin:4px 0">
        <button id="nbOnHostBtn" class="lanBtn pri" type="button">Buat Room Online</button>
        <input id="nbOnCodeIn" class="lanIn" maxlength="8" placeholder="Kode Room (NBxxxx)" style="text-transform:uppercase">
        <button id="nbOnJoinBtn" class="lanBtn" type="button">Gabung Online</button>
      </div>
      <div class="lanSub">Bagikan kode 6 huruf ke maks 3 teman. Tombol <b>Mic</b> muncul otomatis saat terhubung.</div>
    `;
    idleView.appendChild(card);

    document.getElementById('nbOnHostBtn').onclick = () => {
      const nm = (document.getElementById('lanName') && document.getElementById('lanName').value) || 'Host';
      startOnlineHost(nm);
    };
    document.getElementById('nbOnJoinBtn').onclick = () => {
      const code = document.getElementById('nbOnCodeIn').value;
      const nm = (document.getElementById('lanName') && document.getElementById('lanName').value) || 'Detektif';
      joinOnlineRoom(code, nm);
    };
  }
})();
