/* Module: ui/main-menu.js — Prolog sinematik + Menu Utama (Main / Opsi / Jalur)
 *
 * Alur: buka game -> [Prolog (prolog.html dalam iframe)] -> Menu Utama.
 *  - Prolog diputar sekali (pertama kali), atau sesuai pilihan di Opsi: Setiap membuka game / Dimatikan.
 *    prolog.html mengirim postMessage({nbProlog:'end'|'skip'}) ke induk saat selesai/dilewati.
 *  - Menu Utama = lapisan di atas #ov (layar awal bawaan). Ia tampil setiap kali #ov tampil
 *    (buka game, selesai petualangan, keluar ke menu) dan menampilkan pesan hasil dari #t / #d.
 *  - Main  : lanjut (#ct). Jika belum punya Jalur -> buka layar Jalur dulu.
 *  - Opsi  : Grafik & Performa (#cfg), Musik (#mu), mode Prolog, putar ulang Prolog, Cara Bermain, Hapus save.
 *  - Jalur : 3 Jalur asli + 22 Pathway resmi (modules/ui/lotm-paths.js). Bisa diganti selama tidak ada petualangan berjalan.
 *  Jika modul ini gagal dimuat, #ov bawaan tetap berfungsi seperti biasa (CSS penyembunyi baru dipasang setelah menu berhasil dibangun).
 */
(function () {
  'use strict';

  const LS_MODE = 'nb_prolog_mode';   // 'first' | 'always' | 'never'
  const LS_SEEN = 'nb_prolog_seen';   // '1' setelah prolog selesai/dilewati
  const MODES = ['first', 'always', 'never'];
  const MODE_LABEL = { first: 'Hanya pertama kali', always: 'Setiap membuka game', never: 'Dimatikan' };

  const $ = function (id) { return document.getElementById(id); };
  const store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  };
  function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(label, sub, cls, onclick) {
    const b = h('button', 'nbBtn' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    b.appendChild(document.createTextNode(label));
    if (sub) b.appendChild(h('small', null, sub));
    b.onclick = onclick;
    return b;
  }

  let menuEl = null, toastEl = null, prologEl = null, toastT = 0;
  let screen = 'main', prologActive = false, shown = false, howOpen = false;
  let heldPaused = false, heldSolo = false, held = false;

  function isMulti() {
    try { return typeof window.__nbIsMultiplayer === 'function' && !!window.__nbIsMultiplayer(); } catch (_) { return false; }
  }

  // Tahan/lepas audio game induk lewat window.__nbMusicHold (dipasang di index.html, dalam blok audio game).
  // Variabel audio game (C, ael, want) ada di dalam closure index.html, jadi tidak bisa diakses dari sini.
  function musicHold(on) {
    try { if (typeof window.__nbMusicHold === 'function') window.__nbMusicHold(on); } catch (_) {}
  }

  // Selama prolog: game induk (render 3D + musik) ditahan supaya tidak lag & tidak ada suara dobel.
  // Render 3D dihentikan lewat zPaused (loop() langsung return); dilewati saat mabar agar jaringan tidak terputus.
  function holdGame(on) {
    if (on === held) return;
    held = on;
    try {
      if (on) {
        heldPaused = (typeof zPaused !== 'undefined') ? !!zPaused : false;
        heldSolo = !!window.__nbSoloPaused;
        if (!isMulti()) {
          if (typeof zPaused !== 'undefined') zPaused = true;
          window.__nbSoloPaused = true;
        }
      } else {
        if (typeof zPaused !== 'undefined' && !isMulti()) zPaused = heldPaused;
        window.__nbSoloPaused = heldSolo;
      }
    } catch (_) {}
    musicHold(on);
  }

  // ---------- data dari game ----------
  function hasSV() { return typeof SV !== 'undefined' && SV; }
  function hasPath() { return hasSV() && SV.J >= 0; }
  function runActive() { return hasSV() && !!SV.run; }
  function lp() { return (window.NB && window.NB.LotmPaths) || null; }
  function mode() { const m = store.get(LS_MODE); return MODES.indexOf(m) >= 0 ? m : 'first'; }
  function txt(id) { const e = $(id); return e ? (e.textContent || '').trim() : ''; }

  function title() { return txt('t') || '!Nocturne Batavia!'; }
  function subtitle() {
    const d = txt('d');
    if (!d || d.indexOf('Batavia, 1887') === 0) return 'Batavia, 1887. Kumpulkan tujuh kartu Pagi sebelum para hantu menemukanmu.';
    return d; // pesan hasil petualangan (menang/kalah) yang diisi game ke #d
  }

  function originals() {
    const L = lp();
    if (L && L.originals) { const o = L.originals(); if (o.length) return o; }
    if (typeof JL !== 'undefined') return JL.slice(0, 3).map(function (j, i) { return { slot: i, n: j.n, b: j.b, r: j.r.slice() }; });
    return [];
  }
  function infoFor(key) {
    const L = lp();
    if (key && /^o[0-2]$/.test(key)) {
      const o = originals()[+key.charAt(1)];
      return o ? { n: o.n, ladder: o.r[0] + ' \u2192 ' + o.r[9], bonus: o.b } : null;
    }
    if (L && key) {
      for (let i = 0; i < L.list.length; i++) {
        if (L.list[i].id === key) {
          const p = L.list[i];
          return { n: p.n, ladder: p.r[0] + ' \u2192 ' + p.r[9], bonus: 'bonus ' + L.slotNames[p.a] };
        }
      }
    }
    return null;
  }
  function currentKey() {
    const L = lp();
    if (!hasPath()) return null;
    if (L && L.current) return L.current();
    return 'o' + SV.J;
  }
  function pathLabel() {
    const i = infoFor(currentKey());
    return i ? i.n : 'Belum dipilih';
  }

  // ---------- toast ----------
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  // ---------- navigasi ----------
  function go(name) { screen = name; howOpen = false; render(); }

  function doPlay() {
    if (!hasSV()) return;
    if (!hasPath()) { go('path'); return; }
    const ct = $('ct');
    if (ct) ct.click();        // bawaan game: resume() bila ada run, jika tidak toHub()
  }

  function selectPath(key) {
    if (hasPath() && runActive()) { toast('Jalur terkunci selama petualangan berjalan.'); return; }
    const wasNew = !hasPath();
    const L = lp();
    let ok = false;
    if (/^o[0-2]$/.test(key)) {
      const slot = +key.charAt(1);
      if (L && L.pick) ok = L.pick(slot);
      else if (hasSV()) { SV.J = slot; if (typeof sync === 'function') sync(); if (typeof persist === 'function') persist(true); ok = true; }
    } else if (L && L.pick) {
      ok = L.pick(key);
    }
    if (!ok) return;
    if (wasNew) {
      if (typeof toHub === 'function') toHub(true);   // sama seperti memilih Jalur pertama kali di versi lama
    } else {
      const i = infoFor(currentKey());
      toast('Jalur: ' + (i ? i.n : '?'));
      go('main');
    }
  }

  // ---------- render ----------
  function clearEl(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  function renderMain() {
    const img = h('img', 'nbCard');
    img.src = 'loading-card.png';
    img.alt = '';
    img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); };
    menuEl.appendChild(img);

    const col = h('div', 'nbCol');
    col.appendChild(h('h1', null, title()));
    col.appendChild(h('p', 'nbSub', subtitle()));
    col.appendChild(btn('Main', hasPath() ? (txt('ct') || 'Masuk Balai Lentera') : 'Pilih Jalur dulu', 'pri', doPlay));
    col.appendChild(btn('Opsi', 'Grafik, suara, prolog', null, function () { go('opt'); }));
    col.appendChild(btn('Jalur', pathLabel(), null, function () { go('path'); }));
    const st = txt('sv');
    if (st) col.appendChild(h('p', 'nbStats', st));
    menuEl.appendChild(col);
  }

  function head(label) {
    const row = h('div', 'nbHead');
    const back = h('button', 'nbBack', '\u2039 Kembali');
    back.type = 'button';
    back.onclick = function () { go('main'); };
    row.appendChild(back);
    row.appendChild(h('h2', null, label));
    return row;
  }

  function howText() {
    const ov = $('ov');
    if (!ov) return '';
    const ps = ov.querySelectorAll('p');
    for (let i = 0; i < ps.length; i++) {
      const t = (ps[i].textContent || '').trim();
      if (t.indexOf('Joystick') === 0) return t;
    }
    return '';
  }

  function renderOpt() {
    const col = h('div', 'nbCol');
    col.appendChild(head('Opsi'));
    col.appendChild(btn('Grafik & Performa', 'Kualitas, batas FPS, kamera', null, function () {
      if (typeof openCfg === 'function') openCfg(true); else toast('Pengaturan belum siap.');
    }));
    const mu = $('mu');
    const musicOn = !(mu && mu.classList.contains('off'));
    col.appendChild(btn('Musik: ' + (musicOn ? 'Nyala' : 'Mati'), null, null, function () {
      if (mu) mu.click();
      setTimeout(render, 60);
    }));
    col.appendChild(btn('Prolog: ' + MODE_LABEL[mode()], 'Ketuk untuk mengganti', null, function () {
      store.set(LS_MODE, MODES[(MODES.indexOf(mode()) + 1) % MODES.length]);
      render();
    }));
    col.appendChild(btn('Putar Prolog sekarang', null, null, startProlog));
    col.appendChild(btn('Cara Bermain', null, null, function () { howOpen = !howOpen; render(); }));
    if (howOpen) col.appendChild(h('p', 'nbHow', howText() || 'Petunjuk tidak tersedia.'));
    const ds = $('ds');
    col.appendChild(btn((ds && ds.textContent) || 'Hapus save', null, 'danger', function () {
      if (ds) ds.click();
      setTimeout(render, 30);
    }));
    menuEl.appendChild(col);
  }

  function pickBtn(key, i, active, locked) {
    const b = h('button', 'nbPick' + (active ? ' on' : '') + (locked && !active ? ' lock' : ''));
    b.type = 'button';
    b.setAttribute('aria-pressed', active ? 'true' : 'false');
    b.appendChild(document.createTextNode(i.n));
    b.appendChild(h('small', null, i.ladder));
    b.appendChild(h('small', null, i.bonus));
    b.onclick = function () { selectPath(key); };
    return b;
  }

  function renderPath() {
    const col = h('div', 'nbCol wide');
    col.appendChild(head('Pilih Jalur'));
    const locked = hasPath() && runActive();
    col.appendChild(h('p', 'nbSub',
      !hasPath() ? 'Pilih satu Jalur untuk memulai petualangan.'
        : locked ? 'Jalur terkunci selama petualangan berjalan. Selesaikan atau akhiri dulu.'
          : 'Jalur bisa diganti selama tidak ada petualangan berjalan.'));
    const cur = currentKey();

    col.appendChild(h('h3', null, 'Jalur Asli'));
    const g1 = h('div', 'nbGrid');
    ['o0', 'o1', 'o2'].forEach(function (k) {
      const i = infoFor(k);
      if (i) g1.appendChild(pickBtn(k, i, cur === k, locked));
    });
    col.appendChild(g1);

    const L = lp();
    if (L && L.list && L.list.length) {
      col.appendChild(h('h3', null, 'Pathway Resmi Lord of the Mystery (' + L.list.length + ')'));
      const g2 = h('div', 'nbGrid');
      L.list.forEach(function (p) {
        const i = infoFor(p.id);
        if (i) g2.appendChild(pickBtn(p.id, i, cur === p.id, locked));
      });
      col.appendChild(g2);
    }
    menuEl.appendChild(col);
  }

  function render() {
    if (!menuEl) return;
    clearEl(menuEl);
    menuEl.className = (shown ? 'show ' : '') + 'scr-' + screen;
    if (screen === 'opt') renderOpt();
    else if (screen === 'path') renderPath();
    else renderMain();
    menuEl.appendChild(toastEl);
  }

  // ---------- tampil/sembunyi mengikuti #ov ----------
  function syncVisibility() {
    if (!menuEl) return;
    const ov = $('ov');
    let vis = false;
    try { vis = !!ov && getComputedStyle(ov).display !== 'none'; } catch (_) {}
    const want = vis && !prologActive;
    const opening = want && !shown;
    shown = want;
    try { document.documentElement.classList.toggle('nbMenuOn', shown); } catch (_) {}
    if (opening) { screen = 'main'; howOpen = false; }
    render();
  }

  // ---------- prolog ----------
  function onMsg(e) {
    const d = e && e.data;
    if (!d || typeof d !== 'object' || !d.nbProlog) return;
    const fr = prologEl && prologEl.querySelector('iframe');
    if (fr && e.source && e.source !== fr.contentWindow) return;
    finishProlog(String(d.nbProlog));
  }

  function finishProlog(why) {
    if (!prologActive) return;
    window.removeEventListener('message', onMsg);
    if (prologEl && prologEl.parentNode) prologEl.parentNode.removeChild(prologEl);
    prologEl = null;
    prologActive = false;
    holdGame(false);
    if (why !== 'missing') store.set(LS_SEEN, '1');
    syncVisibility();
  }

  function startProlog() {
    if (prologActive || !document.body) return;
    prologActive = true;
    holdGame(true);
    prologEl = h('div');
    prologEl.id = 'nbProlog';
    const loadEl = h('div', 'nbLoad', 'Memuat prolog\u2026');
    prologEl.appendChild(loadEl);
    function dropLoad() { try { if (loadEl.parentNode) loadEl.parentNode.removeChild(loadEl); } catch (_) {} }
    setTimeout(dropLoad, 2500);   // jaga-jaga bila onload tidak terpanggil
    const fr = document.createElement('iframe');
    fr.title = 'Prolog Nocturne Batavia';
    fr.setAttribute('allow', 'autoplay');
    fr.onload = function () {
      dropLoad();
      // Aset tidak ada (halaman 404 dari loader) -> jangan menahan pemain di layar hitam
      try {
        const d = fr.contentDocument;
        if (d && d.location && d.location.href !== 'about:blank' && !d.getElementById('c')) finishProlog('missing');
      } catch (_) {}
    };
    fr.src = 'prolog.html?embed=1';
    prologEl.appendChild(fr);
    document.body.appendChild(prologEl);
    window.addEventListener('message', onMsg);
    syncVisibility();
  }

  // ---------- CSS ----------
  function injectCss(final) {
    if (final) {
      if (document.getElementById('nbMenuCss2')) return;
      const st2 = document.createElement('style');
      st2.id = 'nbMenuCss2';
      // Sembunyikan pilihan Jalur bawaan di #ov (diganti layar Jalur). Dipasang HANYA bila menu berhasil dibangun.
      st2.textContent = '#ov #jl,#ov #lotmDet{display:none!important}html.nbMenuOn #ov{background:transparent!important}html.nbMenuOn #ov>*{visibility:hidden!important}html.nbMenuOn #bLan{top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 12px)!important;right:calc(env(safe-area-inset-right,0px) + 14px)!important}';
      document.head.appendChild(st2);
      return;
    }
    if (document.getElementById('nbMenuCss')) return;
    const st = document.createElement('style');
    st.id = 'nbMenuCss';
    st.textContent =
      '#nbProlog{position:fixed;inset:0;z-index:9000;background:#000}' +
      '#nbProlog iframe{display:block;position:relative;z-index:1;border:0;width:100%;height:100%;background:#000}' +
      '#nbProlog .nbLoad{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);text-align:center;color:#f0b95a;font:italic 16px Georgia,serif;opacity:.75;z-index:0;pointer-events:none}' +
      '#nbMenu{position:fixed;inset:0;z-index:6;display:none;align-items:flex-start;justify-content:center;gap:4vw;' +
        'padding:calc(env(safe-area-inset-top,0px) + 12px) calc(env(safe-area-inset-right,0px) + 18px) calc(env(safe-area-inset-bottom,0px) + 12px) calc(env(safe-area-inset-left,0px) + 18px);' +
        'box-sizing:border-box;background:radial-gradient(circle at 50% 40%,rgb(27,32,44),rgb(9,11,16) 80%);' +
        'color:var(--ink);font-family:inherit;overflow-y:auto;touch-action:pan-y;-webkit-tap-highlight-color:transparent}' +
      '#nbMenu.show{display:flex}' +
      '#nbMenu .nbCard,#nbMenu .nbCol{margin-top:auto;margin-bottom:auto}' +
      '#nbMenu .nbCard{height:min(64vh,300px);max-width:34vw;object-fit:contain;border-radius:8px;box-shadow:0 0 28px rgba(240,185,90,.42),0 10px 30px rgba(0,0,0,.8);animation:nbMFloat 3s ease-in-out infinite}' +
      '@keyframes nbMFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}' +
      '#nbMenu .nbCol{display:flex;flex-direction:column;align-items:center;gap:10px;width:min(86vw,360px);text-align:center}' +
      '#nbMenu .nbCol.wide{width:min(94vw,780px)}' +
      '#nbMenu h1{margin:0;font-size:32px;font-weight:400;color:var(--lamp);letter-spacing:.05em;text-shadow:0 0 14px rgba(240,185,90,.4)}' +
      '#nbMenu h2{margin:0;font-size:24px;font-weight:400;color:var(--lamp)}' +
      '#nbMenu h3{margin:6px 0 0;font-size:16px;font-weight:400;color:var(--lamp);opacity:.9;align-self:flex-start}' +
      '#nbMenu .nbSub{margin:0;font-size:14px;opacity:.82;max-width:48ch;line-height:1.45}' +
      '#nbMenu .nbStats{margin:2px 0 0;font-size:12px;opacity:.65;white-space:pre-line}' +
      '#nbMenu .nbHow{margin:0;font-size:13px;opacity:.85;line-height:1.5;text-align:left;max-height:34vh;overflow-y:auto;padding:8px 10px;border:1px solid rgba(240,185,90,.35);border-radius:4px}' +
      '#nbMenu .nbBtn{font:inherit;font-size:21px;width:100%;padding:10px 16px;border:2px solid var(--lamp);background:rgba(240,185,90,.06);color:var(--lamp);border-radius:4px;cursor:pointer}' +
      '#nbMenu .nbBtn.pri{background:rgba(240,185,90,.2);font-size:26px}' +
      '#nbMenu .nbBtn.danger{border-color:#c2413b;color:#e8a29d;background:transparent;font-size:17px}' +
      '#nbMenu .nbBtn small{display:block;font-size:13px;color:var(--ink);opacity:.75}' +
      '#nbMenu .nbHead{display:flex;align-items:center;gap:12px;width:100%}' +
      '#nbMenu .nbBack{font:inherit;font-size:16px;padding:6px 12px;border:1px solid rgba(240,185,90,.6);background:transparent;color:var(--lamp);border-radius:4px;cursor:pointer}' +
      '#nbMenu .nbGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;width:100%}' +
      '#nbMenu .nbPick{font:inherit;font-size:16px;padding:8px 6px;border:2px solid var(--lamp);background:transparent;color:var(--lamp);border-radius:4px;text-align:center;cursor:pointer}' +
      '#nbMenu .nbPick small{display:block;font-size:12px;color:inherit;opacity:.8}' +
      '#nbMenu .nbPick.on{background:var(--lamp);color:#120d06}' +
      '#nbMenu .nbPick.lock{opacity:.5}' +
      '#nbMenu button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
      '#nbToast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);transform:translateX(-50%);max-width:88vw;padding:8px 16px;border-radius:18px;background:rgba(240,185,90,.95);color:#120d06;font-size:15px;opacity:0;pointer-events:none;transition:opacity .25s}' +
      '#nbToast.on{opacity:1}' +
      '@media (max-height:420px){#nbMenu h1{font-size:26px}#nbMenu .nbBtn{font-size:19px;padding:7px 14px}#nbMenu .nbBtn.pri{font-size:23px}}' +
      '@media (max-width:640px) and (orientation:portrait){#nbMenu{flex-direction:column;align-items:center}#nbMenu .nbCard{max-width:60vw;height:30vh}}';
    document.head.appendChild(st);
  }

  // ---------- init ----------
  function init() {
    const ov = $('ov');
    if (!ov || menuEl) return;
    try {
      injectCss(false);
      menuEl = h('div');
      menuEl.id = 'nbMenu';
      menuEl.setAttribute('role', 'dialog');
      menuEl.setAttribute('aria-label', 'Menu Utama');
      toastEl = h('div');
      toastEl.id = 'nbToast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(menuEl);

      try { new MutationObserver(syncVisibility).observe(ov, { attributes: true, attributeFilter: ['style', 'class'] }); } catch (_) {}

      // Saat game memperbarui menu() (hapus save, simpan, dll.) segarkan teks menu bila sedang tampil
      if (typeof window.menu === 'function') {
        const om = window.menu;
        window.menu = function () {
          const r = om.apply(this, arguments);
          try { if (shown) render(); } catch (_) {}
          return r;
        };
      }

      document.addEventListener('visibilitychange', function () {
        if (held && !document.hidden) musicHold(true);   // game induk baru saja membangunkan audio; tahan lagi selama prolog
      });

      addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (prologActive) finishProlog('skip');
        else if (shown && screen !== 'main') go('main');
      });

      injectCss(true);   // baru sekarang #jl bawaan disembunyikan
    } catch (err) {
      try { if (menuEl && menuEl.parentNode) menuEl.parentNode.removeChild(menuEl); } catch (_) {}
      menuEl = null;
      return;            // gagal -> UI bawaan #ov tetap dipakai
    }

    const m = mode();
    if (m === 'always' || (m === 'first' && store.get(LS_SEEN) !== '1')) startProlog();
    else syncVisibility();
  }

  window.NB = window.NB || {};
  window.NB.MainMenu = { startProlog: startProlog, go: go, show: syncVisibility };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
