'use strict';
// Utilidades compartidas: almacenamiento, sonido, vibración, pantalla encendida y "mantener para ver".
window.J = window.J || {};
(function (J) {
  const params = new URLSearchParams(location.search);
  // ?p=2 separa el almacenamiento: sirve para probar dos jugadores en el mismo navegador.
  const prof = (params.get('p') || '').replace(/[^\w-]/g, '').slice(0, 8);
  const NS = 'juntada' + (prof ? '.' + prof : '') + '.';
  J.params = params;

  J.store = {
    get(k, d = null) { try { const v = localStorage.getItem(NS + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
    del(k) { try { localStorage.removeItem(NS + k); } catch (e) { /* nada */ } },
  };

  J.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  J.$ = (sel, root = document) => root.querySelector(sel);
  J.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  J.pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rnd = (n) => { try { return crypto.getRandomValues(new Uint32Array(n)); } catch (e) { return Array.from({ length: n }, () => Math.floor(Math.random() * 2 ** 32)); } };
  J.rid = (n) => { const c = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; for (const x of rnd(n)) s += c[x % c.length]; return s; };
  J.newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (const x of rnd(4)) s += A[x % A.length]; return s; };
  J.cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 16);
  J.hash = (s) => { let h = 5381; for (const ch of s) h = ((h << 5) + h + ch.codePointAt(0)) | 0; return (h >>> 0).toString(36); };
  J.plural = (n, uno, varios) => (n === 1 ? uno : varios || uno + 's');

  J.toast = (msg, ms = 2600) => {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(J._toastT); J._toastT = setTimeout(() => t.classList.remove('on'), ms);
  };

  // Posiciones con empates (1, 1, 3...).
  J.ranks = (list, key = 'score') => { let rank = 0; return list.map((r, i) => { if (i === 0 || r[key] !== list[i - 1][key]) rank = i + 1; return rank; }); };

  // ---------- sonido y vibración ----------
  const fx = (J.fx = { muted: !!J.store.get('muted', false), ctx: null });
  fx.vib = (p) => {
    try {
      const act = navigator.userActivation;
      if (navigator.vibrate && (!act || act.hasBeenActive)) navigator.vibrate(p);
    } catch (e) { /* no soportado */ }
  };
  fx.audio = () => {
    if (fx.muted) return null;
    try {
      if (!fx.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; fx.ctx = new AC(); }
      if (fx.ctx.state === 'suspended') fx.ctx.resume();
      return fx.ctx;
    } catch (e) { return null; }
  };
  fx.unlock = () => { if (!fx.muted) fx.audio(); };
  function tone(f0, dur, o = {}) {
    const ac = fx.audio(); if (!ac) return;
    const t = ac.currentTime + (o.delay || 0);
    const osc = ac.createOscillator(); const g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f0, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain ?? 0.16, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + dur + 0.03);
  }
  function noise(dur, o = {}) {
    const ac = fx.audio(); if (!ac) return;
    const t = ac.currentTime + (o.delay || 0);
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(o.freq || 1500, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(o.gain ?? 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(ac.destination); src.start(t); src.stop(t + dur + 0.03);
  }
  const bubbles = (n, delay = 0) => { for (let i = 0; i < n; i++) { const f = 280 + Math.random() * 420; tone(f, 0.09, { to: f * 2.3, gain: 0.11, delay: delay + i * 0.075 + Math.random() * 0.03 }); } };
  fx.sounds = {
    bubble: () => bubbles(3),
    blue: () => { noise(0.42, { freq: 2600, to: 380, gain: 0.32 }); bubbles(3, 0.12); tone(784, 0.12, { type: 'triangle', gain: 0.1, delay: 0.32 }); tone(1047, 0.24, { type: 'triangle', gain: 0.1, delay: 0.43 }); },
    red: () => { noise(0.35, { freq: 1800, to: 260, gain: 0.3 }); tone(330, 0.7, { type: 'sawtooth', to: 62, gain: 0.1, delay: 0.1 }); },
    coin: () => { tone(988, 0.09, { type: 'square', gain: 0.05 }); tone(1319, 0.3, { type: 'square', gain: 0.05, delay: 0.08 }); },
    chime: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.09, delay: i * 0.09 })); },
  };
  fx.play = (name) => { if (fx.muted) return; try { fx.sounds[name] && fx.sounds[name](); } catch (e) { /* sin audio */ } };
  fx.setMuted = (m) => { fx.muted = !!m; J.store.set('muted', fx.muted); if (!m) fx.audio(); };

  // ---------- pantalla encendida ----------
  const wake = (J.wake = { lock: null, want: false });
  wake.on = async () => {
    wake.want = true;
    if (wake.lock || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try { wake.lock = await navigator.wakeLock.request('screen'); wake.lock.addEventListener('release', () => { wake.lock = null; }); } catch (e) { /* no se pudo */ }
  };
  wake.off = () => { wake.want = false; try { wake.lock && wake.lock.release(); } catch (e) { /* nada */ } wake.lock = null; };
  document.addEventListener('visibilitychange', () => { if (wake.want && document.visibilityState === 'visible') wake.on(); });

  // ---------- burbujas y capa de "mantener para ver" ----------
  J.bubbleField = (n, cls = '') => {
    let h = '';
    for (let i = 0; i < n; i++) {
      const s = 6 + Math.random() * (cls === 'mini' ? 14 : 26);
      const dur = (cls === 'mini' ? 2.2 : 4) + Math.random() * 3;
      h += `<span class="bub" style="left:${(Math.random() * 96).toFixed(1)}%;width:${s.toFixed(0)}px;height:${s.toFixed(0)}px;animation-duration:${dur.toFixed(2)}s;animation-delay:-${(Math.random() * dur).toFixed(2)}s"></span>`;
    }
    return `<span class="bubbles ${cls}" aria-hidden="true">${h}</span>`;
  };

  J.overlay = {
    el: null, on: false,
    show(html) {
      if (!this.el) { this.el = document.createElement('div'); this.el.className = 'ov'; this.el.setAttribute('role', 'dialog'); document.getElementById('layer').appendChild(this.el); }
      this.el.innerHTML = J.bubbleField(16) + `<div class="ov-in">${html}</div>`;
      void this.el.offsetWidth; // reinicia las animaciones
      this.el.classList.add('on'); this.on = true;
    },
    hide() { if (this.el) this.el.classList.remove('on'); this.on = false; },
  };
  // Si el botón se redibuja mientras está apretado, soltar en cualquier lado igual esconde.
  ['pointerup', 'pointercancel', 'blur'].forEach((t) => window.addEventListener(t, () => { if (J.overlay.on) J.overlay.hide(); }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') J.overlay.hide(); });

  // Mantener apretado: show() al apretar, hide() al soltar, onLong() si se mantiene minMs.
  J.hold = (el, { show, hide, onLong, minMs = 350 }) => {
    if (!el) return;
    let on = false, timer = null;
    const start = (e) => {
      if (on) return; on = true;
      if (e && e.cancelable) e.preventDefault();
      try { if (e && e.pointerId !== undefined) el.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
      J.fx.unlock();
      el.classList.add('held'); show && show();
      if (onLong) timer = setTimeout(onLong, minMs);
    };
    const end = () => { if (!on) return; on = false; clearTimeout(timer); el.classList.remove('held'); hide && hide(); };
    el.addEventListener('pointerdown', start);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => el.addEventListener(t, end));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
    el.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') end(); });
    el.addEventListener('blur', end);
  };
})(window.J);
