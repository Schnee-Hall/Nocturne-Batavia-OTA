/* Module: audio/voice-sfx.js — Suara NPC (TTS Android/Web) & SFX Horor/Parry */
(() => {
  'use strict';
  if (window.__nbVoiceSfxLoaded) return;
  window.__nbVoiceSfxLoaded = true;
  const NB = window.NB = window.NB || { fn: {}, G: {}, W: {} };
  NB.fn = NB.fn || {};
  const W = NB.W = NB.W || {};
  // =========================================================================
  // 3. NPC BERSUARA (WEB SPEECH API + FALLBACK WEB AUDIO)
  // =========================================================================
  function playNpcVoiceCadence(text, npcIdx) {
    if (!text || (typeof document !== 'undefined' && document.hidden)) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = window.__nbSfxCtx || (window.__nbSfxCtx = new AC());
      W.audioCtx = ctx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const base = npcIdx === 1 ? 320 : npcIdx === 0 ? 205 : 155;
      const count = Math.min(12, Math.max(5, Math.floor(text.length / 8)));
      const t0 = W.audioCtx.currentTime;
      for (let i = 0; i < count; i++) {
        const o = W.audioCtx.createOscillator();
        const g = W.audioCtx.createGain();
        o.type = npcIdx === 1 ? 'sine' : 'triangle';
        const f = base + ((text.charCodeAt((i * 4) % text.length) % 7) - 3) * 16;
        const st = t0 + i * 0.085;
        o.frequency.setValueAtTime(f, st);
        o.frequency.exponentialRampToValueAtTime(f * 0.92, st + 0.068);
        g.gain.setValueAtTime(0.15, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.08);
        o.connect(g); g.connect(W.audioCtx.destination);
        o.start(st); o.stop(st + 0.085);
      }
    } catch (e) {}
  }

  function speakNpcText(text, npcIdx) {
    if (typeof document !== 'undefined' && document.hidden) return;
    let raw = String(text || '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    const isEn = typeof NB.fn.isEn === 'function' && NB.fn.isEn();
    const clean = (isEn && typeof NB.fn.translateIdToEn === 'function') ? NB.fn.translateIdToEn(raw) : raw;
    if (!clean || clean === W.lastSpoken) return;
    W.lastSpoken = clean;
    const langTag = isEn ? 'en-US' : 'id-ID';
    // NPC 0: Tuan Wiryo (Pria dewasa), NPC 1: Ratih (Wanita), NPC 2: Penjaga Lentera (Pria berat)
    const gender = npcIdx === 1 ? 'female' : 'male';
    const variantIdx = npcIdx === 2 ? 1 : 0;
    const rate = npcIdx === 1 ? 1.03 : npcIdx === 0 ? 0.96 : 0.91;
    const pitch = npcIdx === 1 ? 1.18 : npcIdx === 0 ? 0.90 : 0.78;
    let usedTts = false;

    // 1. Prioritas utama: Native Android TextToSpeech (suara Pria & Wanita berbeda!)
    try {
      if (window.AndroidTTS && typeof window.AndroidTTS.speak === 'function') {
        usedTts = !!window.AndroidTTS.speak(clean, langTag, gender, variantIdx, pitch, rate);
      }
    } catch (e) {}

    // 2. Fallback browser desktop: Web Speech API
    if (!usedTts) {
      try {
        if (window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
          const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
          if (voices && voices.length > 0) {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(clean);
            u.lang = langTag;
            u.rate = rate;
            u.pitch = pitch;
            u.volume = 0.95;
            window.speechSynthesis.speak(u);
            usedTts = true;
          }
        }
      } catch (e) {}
    }

    // 3. Fallback terakhir jika perangkat tidak punya mesin TTS
    if (!usedTts) playNpcVoiceCadence(clean, npcIdx);
  }

  function stopNpcSpeech() {
    try { if (window.AndroidTTS && typeof window.AndroidTTS.stop === 'function') window.AndroidTTS.stop(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    W.lastSpoken = '';
  }

  // =========================================================================
  // 4. AUDIO HOROR & PARRY SFX
  // =========================================================================
  function playHorrorSfx(kind) {
    if (typeof document !== 'undefined' && document.hidden) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = window.__nbSfxCtx || (window.__nbSfxCtx = new AC());
      W.audioCtx = ctx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = W.audioCtx.currentTime;

      if (kind === 'parry') {
        const o1 = W.audioCtx.createOscillator(), o2 = W.audioCtx.createOscillator();
        const g = W.audioCtx.createGain();
        o1.type = 'triangle'; o2.type = 'sine';
        o1.frequency.setValueAtTime(920, now); o1.frequency.exponentialRampToValueAtTime(1640, now + 0.14);
        o2.frequency.setValueAtTime(1380, now); o2.frequency.exponentialRampToValueAtTime(2200, now + 0.18);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        o1.connect(g); o2.connect(g); g.connect(W.audioCtx.destination);
        o1.start(now); o2.start(now); o1.stop(now + 0.3); o2.stop(now + 0.3);
      } else if (kind === 'gong') {
        [146.8, 155.5, 293.6].forEach((freq, idx) => {
          const o = W.audioCtx.createOscillator(), g = W.audioCtx.createGain();
          o.type = idx === 0 ? 'sawtooth' : 'sine';
          o.frequency.setValueAtTime(freq, now);
          o.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 1.3);
          g.gain.setValueAtTime(idx === 0 ? 0.08 : 0.11, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
          o.connect(g); g.connect(W.audioCtx.destination);
          o.start(now); o.stop(now + 1.4);
        });
      } else if (kind === 'bell') {
        [110, 220, 277.18].forEach((freq, idx) => {
          const o = W.audioCtx.createOscillator(), g = W.audioCtx.createGain();
          o.type = idx === 0 ? 'triangle' : 'sine';
          o.frequency.setValueAtTime(freq, now);
          o.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 1.6);
          g.gain.setValueAtTime(idx === 0 ? 0.14 : 0.08, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
          o.connect(g); g.connect(W.audioCtx.destination);
          o.start(now); o.stop(now + 1.7);
        });
      }
    } catch (e) {}
  }

  NB.fn.playNpcVoiceCadence = playNpcVoiceCadence;
  NB.fn.speakNpcText = speakNpcText;
  NB.fn.stopNpcSpeech = stopNpcSpeech;
  NB.fn.playHorrorSfx = playHorrorSfx;
})();
