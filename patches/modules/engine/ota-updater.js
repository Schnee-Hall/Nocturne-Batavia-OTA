/* Engine Module: engine/ota-updater.js — OTA Live Events (Event Terbatas, Bonus Multiplier, Klaim Hadiah) & Update Manager */
(() => {
  'use strict';
  const NB = window.NB = window.NB || { fn: {}, G: {}, W: {} };

  const CLAIM_KEY = 'nb_ota_claimed_events_v1';
  NB.ota = { getMultipliers: function () { return { tarotDropMult: activeEvent ? (Number(activeEvent.tarotDropMult) || 1) : 1 }; } };
  let eventsList = [];
  let activeEvent = null;
  let otaStatus = { version: 'builtin', updated: false, syncing: false, message: '' };
  let modalOpen = false;
  let gainHooked = false;

  function loadClaimed() {
    try { return JSON.parse(localStorage.getItem(CLAIM_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function markClaimed(evId) {
    try {
      const m = loadClaimed();
      m[evId] = Date.now();
      localStorage.setItem(CLAIM_KEY, JSON.stringify(m));
    } catch (_) {}
  }
  function isClaimed(evId) {
    return Boolean(evId && loadClaimed()[evId]);
  }

  function toast(msg) {
    if (NB.fn && typeof NB.fn.toast === 'function') NB.fn.toast(msg);
    else if (typeof window.say === 'function') window.say(msg);
  }

  function formatCountdown(ms) {
    if (ms <= 0) return 'Berakhir';
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (d > 0) return d + 'h ' + h + 'j';
    if (h > 0) return h + 'j ' + m + 'm';
    return Math.max(1, m) + 'm';
  }

  function pickActiveEvent() {
    const now = Date.now();
    let best = null;
    for (let i = 0; i < eventsList.length; i++) {
      const ev = eventsList[i];
      if (!ev || ev.enabled === false) continue;
      const st = ev.startAt ? Date.parse(ev.startAt) : 0;
      const en = ev.endAt ? Date.parse(ev.endAt) : (now + 86400000 * 365);
      if (Number.isFinite(st) && now < st) continue;
      if (Number.isFinite(en) && now > en) continue;
      best = ev;
      break;
    }
    activeEvent = best;
    window.__nbOtaEvent = activeEvent;
    renderBanner();
    if (modalOpen) renderModal();
  }

  function parseEventsJson(raw) {
    if (!raw) return;
    try {
      const parsed = (typeof raw === 'string') ? JSON.parse(raw) : raw;
      if (parsed && Array.isArray(parsed.events)) {
        eventsList = parsed.events;
        pickActiveEvent();
      }
    } catch (_) {}
  }

  // Inject CSS
  const css = document.createElement('style');
  css.id = 'nbOtaCss';
  css.textContent = `
    #nbOtaBanner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);z-index:8;display:none;align-items:center;gap:8px;padding:6px 13px;border-radius:18px;border:1.5px solid #fbbf24cc;background:linear-gradient(135deg,rgba(28,18,10,.92),rgba(16,14,22,.92));color:#fde68a;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.55);white-space:nowrap;max-width:86vw;overflow:hidden;text-overflow:ellipsis;touch-action:manipulation}
    #nbOtaBanner:active{transform:translateX(-50%) scale(.96)}
    #nbOtaBanner .otaTimer{padding:2px 7px;border-radius:10px;background:rgba(251,191,36,.18);color:#fff3c4;font-size:10.5px}
    #nbOtaModal{position:fixed;inset:0;z-index:42;display:none;align-items:center;justify-content:center;background:rgba(8,8,12,.84);padding:14px}
    #nbOtaModal.open{display:flex}
    .nbOtaCard{width:min(440px,94vw);max-height:86vh;overflow-y:auto;background:linear-gradient(155deg,#1d1610,#13151e);border:2px solid #f0b95a;border-radius:14px;padding:16px;color:#f3e7cb;font-family:inherit;box-shadow:0 16px 40px rgba(0,0,0,.75)}
    .nbOtaCard h3{margin:0 0 6px 0;font-size:17px;color:#fbbf24}
    .nbOtaMeta{font-size:11.5px;color:#cbd5e1;margin-bottom:10px}
    .nbOtaTags{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
    .nbOtaTag{padding:4px 9px;border-radius:10px;background:rgba(251,191,36,.14);border:1px solid rgba(251,191,36,.45);color:#fde68a;font-size:11px;font-weight:700}
    .nbOtaActions{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
    .nbOtaBtn{padding:8px 14px;border-radius:9px;border:1.5px solid #f0b95a;background:#262018;color:#fde68a;font:inherit;font-size:12px;font-weight:700;cursor:pointer;touch-action:manipulation}
    .nbOtaBtn.pri{background:linear-gradient(135deg,#d97706,#b45309);color:#fff;border-color:#fde68a}
    .nbOtaBtn:disabled{opacity:.45;cursor:default}
    #nbOtaCfgRow{margin-top:10px;padding:10px;border-radius:10px;background:rgba(20,24,34,.85);border:1px solid rgba(240,185,90,.35);font-size:11.5px;color:#e8dcc0}
    #nbOtaCfgRow .otaRowBtns{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
  `;
  document.head.appendChild(css);

  // Event Banner Pill (Lobby)
  const banner = document.createElement('button');
  banner.id = 'nbOtaBanner';
  banner.type = 'button';
  document.body.appendChild(banner);

  // Event Modal
  const modal = document.createElement('div');
  modal.id = 'nbOtaModal';
  modal.innerHTML = '<div class="nbOtaCard" id="nbOtaCardBody"></div>';
  document.body.appendChild(modal);

  function closeModal() {
    modalOpen = false;
    modal.classList.remove('open');
  }
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  function renderBanner() {
    const st = typeof state !== 'undefined' ? state : 'idle';
    if (!activeEvent || st !== 'hub') {
      banner.style.display = 'none';
      return;
    }
    const endMs = activeEvent.endAt ? (Date.parse(activeEvent.endAt) - Date.now()) : 0;
    const icon = activeEvent.icon || '🎉';
    const claimBadge = (activeEvent.reward && !isClaimed(activeEvent.id)) ? ' · 🎁' : '';
    banner.innerHTML = '<span>' + icon + ' ' + String(activeEvent.title || 'Event Terbatas').slice(0, 32) + claimBadge + '</span>'
      + (endMs > 0 ? '<span class="otaTimer">⏳ ' + formatCountdown(endMs) + '</span>' : '');
    banner.style.display = 'flex';
  }

  function claimEventReward(ev) {
    if (!ev || !ev.id || !ev.reward || isClaimed(ev.id)) return;
    const rw = ev.reward;
    const grantFn = (typeof window.__nbGrantAllTarotCards === 'function')
      ? window.__nbGrantAllTarotCards
      : (NB.fn && typeof NB.fn.grantTarotCards === 'function' ? NB.fn.grantTarotCards : null);

    const wantsCards = Boolean(rw.grantAllCards || (Array.isArray(rw.cards) && rw.cards.length));
    if (wantsCards && !grantFn) {
      toast('⚡ Tekan "Terapkan Update" di Pengaturan (atau tutup & buka ulang game) dulu sebelum klaim kartu!');
      return;
    }

    let cardsAdded = 0;
    if (wantsCards && grantFn) {
      try {
        cardsAdded = rw.grantAllCards ? grantFn('all_glb') : grantFn(rw.cards);
      } catch (_) {}
    }

    const xp = Math.max(0, Math.min(2000, Number(rw.xp) || 0));
    const mat = Math.max(0, Math.min(50, Number(rw.mat) || 0));
    const es = Math.max(0, Math.min(25, Number(rw.es) || 0));
    markClaimed(ev.id);
    try {
      if (typeof window.__origGain === 'function') {
        window.__origGain(xp, mat, es);
      } else if (typeof window.gain === 'function') {
        window.gain(xp, mat, es);
      } else if (typeof SV !== 'undefined' && SV) {
        SV.xp = (SV.xp || 0) + xp;
        SV.mat = (SV.mat || 0) + mat;
        SV.es = (SV.es || 0) + es;
        if (typeof window.hud === 'function') window.hud();
      }
    } catch (_) {}
    try { if (typeof window.persist === 'function') window.persist(true); } catch (_) {}

    const parts = [];
    if (cardsAdded > 0) parts.push('+' + cardsAdded + ' Kartu Tarot 3D');
    if (xp > 0) parts.push('+' + xp + ' EXP');
    if (mat > 0) parts.push('+' + mat + ' Embun');
    if (es > 0) parts.push('+' + es + ' Esens');
    toast('🎁 Hadiah Event diklaim: ' + (parts.join(', ') || 'Sukses!'));
    renderBanner();
    renderModal();
  }

  function renderModal() {
    const body = document.getElementById('nbOtaCardBody');
    if (!body || !activeEvent) return;
    const ev = activeEvent;
    const endMs = ev.endAt ? (Date.parse(ev.endAt) - Date.now()) : 0;
    const tags = [];
    if (ev.xpMult && ev.xpMult > 1) tags.push('✨ ' + ev.xpMult + 'x EXP');
    if (ev.matMult && ev.matMult > 1) tags.push('💧 ' + ev.matMult + 'x Embun');
    if (ev.esMult && ev.esMult > 1) tags.push('🔮 ' + ev.esMult + 'x Esens');
    if (ev.tarotDropMult && ev.tarotDropMult > 1) tags.push('🃏 ' + ev.tarotDropMult + 'x Drop Tarot');
    if (ev.reward && ev.reward.grantAllCards) tags.push('🎁 Klaim Semua 10 Kartu 3D');

    const hasRw = Boolean(ev.reward && (ev.reward.xp || ev.reward.mat || ev.reward.es || ev.reward.grantAllCards || (Array.isArray(ev.reward.cards) && ev.reward.cards.length)));
    const claimed = isClaimed(ev.id);

    body.innerHTML =
      '<h3>' + (ev.icon || '🎉') + ' ' + (ev.title || 'Event Terbatas') + '</h3>' +
      '<div class="nbOtaMeta">' + (endMs > 0 ? ('⏳ Sisa waktu: ' + formatCountdown(endMs)) : 'Event sedang berlangsung') + '</div>' +
      '<div style="font-size:13px;line-height:1.45;color:#efe3c6">' + (ev.description || '') + '</div>' +
      (tags.length ? '<div class="nbOtaTags">' + tags.map(t => '<span class="nbOtaTag">' + t + '</span>').join('') + '</div>' : '') +
      '<div class="nbOtaActions">' +
        (hasRw ? ('<button type="button" class="nbOtaBtn pri" id="nbOtaClaimBtn"' + (claimed ? ' disabled' : '') + '>' + (claimed ? '✓ Hadiah Sudah Diklaim' : '🎁 Klaim Hadiah Event') + '</button>') : '') +
        '<button type="button" class="nbOtaBtn" id="nbOtaCloseBtn">Tutup</button>' +
      '</div>';

    const closeBtn = document.getElementById('nbOtaCloseBtn');
    if (closeBtn) closeBtn.onclick = closeModal;
    const claimBtn = document.getElementById('nbOtaClaimBtn');
    if (claimBtn && !claimed) claimBtn.onclick = () => claimEventReward(ev);
  }

  banner.addEventListener('click', () => {
    if (!activeEvent) return;
    modalOpen = true;
    renderModal();
    modal.classList.add('open');
  });

  // Hook window.gain untuk menerapkan bonus Event Terbatas (EXP / Embun / Esens) secara aman!
  function ensureGainEventHook() {
    if (gainHooked || typeof window.gain !== 'function') return;
    gainHooked = true;
    const prevGain = window.gain;
    window.gain = function (x, m, s) {
      let nx = Number(x) || 0, nm = Number(m) || 0, ns = Number(s) || 0;
      if (activeEvent) {
        const xm = Math.max(1, Math.min(5, Number(activeEvent.xpMult) || 1));
        const mm = Math.max(1, Math.min(5, Number(activeEvent.matMult) || 1));
        const sm = Math.max(1, Math.min(5, Number(activeEvent.esMult) || 1));
        if (nx > 0) nx = Math.round(nx * xm);
        if (nm > 0) nm = Math.round(nm * mm);
        if (ns > 0) ns = Math.round(ns * sm);
      }
      return prevGain.call(this, nx, nm, ns);
    };
  }

  // Inject OTA Status & Controls inside #cfg (Settings)
  function ensureCfgOtaSection() {
    const cfg = document.getElementById('cfg');
    if (!cfg) return;
    const box = cfg.querySelector('.cfgBox') || cfg;
    let row = document.getElementById('nbOtaCfgRow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'nbOtaCfgRow';
      row.innerHTML =
        '<div><strong>📡 Update OTA & Event Live</strong> · <span id="nbOtaVerLbl">Bawaan APK</span></div>' +
        '<div id="nbOtaMsgLbl" style="margin-top:3px;font-size:11px;color:#94a3b8"></div>' +
        '<div class="otaRowBtns">' +
          '<button type="button" class="nbOtaBtn" id="nbOtaCheckBtn">🔄 Cek Update OTA</button>' +
          '<button type="button" class="nbOtaBtn pri" id="nbOtaApplyBtn" style="display:none">⚡ Terapkan Update</button>' +
          '<button type="button" class="nbOtaBtn" id="nbOtaResetBtn">🧹 Reset Cache OTA</button>' +
        '</div>';
      box.appendChild(row);

      document.getElementById('nbOtaCheckBtn').addEventListener('click', () => {
        if (window.OtaBridge && typeof window.OtaBridge.checkAndSync === 'function') {
          toast('📡 Memeriksa update OTA & Event terbaru...');
          window.OtaBridge.checkAndSync();
        } else {
          toast('Mode browser: OTA native hanya aktif di APK Android.');
        }
      });
      document.getElementById('nbOtaApplyBtn').addEventListener('click', () => {
        if (window.OtaBridge && typeof window.OtaBridge.reloadApp === 'function') {
          window.OtaBridge.reloadApp();
        } else {
          location.reload();
        }
      });
      document.getElementById('nbOtaResetBtn').addEventListener('click', () => {
        if (window.OtaBridge && typeof window.OtaBridge.resetOta === 'function') {
          window.OtaBridge.resetOta();
          toast('🧹 Cache OTA dibersihkan! Muat ulang game untuk memakai file bawaan APK.');
        }
      });
    }
    const verLbl = document.getElementById('nbOtaVerLbl');
    const msgLbl = document.getElementById('nbOtaMsgLbl');
    const applyBtn = document.getElementById('nbOtaApplyBtn');
    if (verLbl) verLbl.textContent = (otaStatus.version && otaStatus.version !== 'builtin') ? ('OTA ' + otaStatus.version) : 'Bawaan APK';
    if (msgLbl) msgLbl.textContent = otaStatus.message || (activeEvent ? ('Event aktif: ' + activeEvent.title) : 'Siap menerima event terbatas via OTA.');
    if (applyBtn) applyBtn.style.display = otaStatus.updated ? 'inline-block' : 'none';
  }

  // Callbacks dipanggil oleh OtaManager.java
  window.onOtaEvents = function (jsonStr) {
    parseEventsJson(jsonStr);
    ensureCfgOtaSection();
  };

  window.onOtaStatus = function (jsonStr) {
    try {
      const st = JSON.parse(jsonStr);
      otaStatus = Object.assign(otaStatus, st);
      ensureCfgOtaSection();
      if (st.updated) {
        toast('⚡ ' + (st.message || 'Update OTA siap! Buka Pengaturan -> Terapkan Update.'));
      }
    } catch (_) {}
  };

  function bootOta() {
    ensureGainEventHook();
    ensureCfgOtaSection();
    if (window.OtaBridge) {
      try {
        const cached = window.OtaBridge.getCachedEventsJson();
        if (cached) parseEventsJson(cached);
        const stRaw = window.OtaBridge.getStatusJson();
        if (stRaw) otaStatus = Object.assign(otaStatus, JSON.parse(stRaw));
      } catch (_) {}
    }
    setInterval(() => {
      ensureGainEventHook();
      ensureCfgOtaSection();
      pickActiveEvent();
    }, 2000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootOta);
  else bootOta();

  NB.Ota = {
    getActiveEvent: () => activeEvent,
    getStatus: () => otaStatus,
    checkNow: () => { if (window.OtaBridge) window.OtaBridge.checkAndSync(); }
  };
})();
