// Sonidos sintetizados (sin archivos), vibración y pantalla encendida.
import { store } from './util';

export type SoundName = 'bubble' | 'blue' | 'red' | 'coin' | 'chime';

let ctx: AudioContext | null = null;
let muted = store.get('muted', false);

function audio(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface ToneOpts { type?: OscillatorType; to?: number; gain?: number; delay?: number }
function tone(f0: number, dur: number, o: ToneOpts = {}) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + (o.delay ?? 0);
  const osc = ac.createOscillator(); const g = ac.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(f0, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.16, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + dur + 0.03);
}

interface NoiseOpts { freq?: number; to?: number; gain?: number; delay?: number }
function noise(dur: number, o: NoiseOpts = {}) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + (o.delay ?? 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(o.freq ?? 1500, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(o.gain ?? 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ac.destination); src.start(t); src.stop(t + dur + 0.03);
}

function bubbles(n: number, delay = 0) {
  for (let i = 0; i < n; i++) {
    const f = 280 + Math.random() * 420;
    tone(f, 0.09, { to: f * 2.3, gain: 0.11, delay: delay + i * 0.075 + Math.random() * 0.03 });
  }
}

const SOUNDS: Record<SoundName, () => void> = {
  bubble: () => bubbles(3),
  blue: () => { noise(0.42, { freq: 2600, to: 380, gain: 0.32 }); bubbles(3, 0.12); tone(784, 0.12, { type: 'triangle', gain: 0.1, delay: 0.32 }); tone(1047, 0.24, { type: 'triangle', gain: 0.1, delay: 0.43 }); },
  red: () => { noise(0.35, { freq: 1800, to: 260, gain: 0.3 }); tone(330, 0.7, { type: 'sawtooth', to: 62, gain: 0.1, delay: 0.1 }); },
  coin: () => { tone(988, 0.09, { type: 'square', gain: 0.05 }); tone(1319, 0.3, { type: 'square', gain: 0.05, delay: 0.08 }); },
  chime: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.09, delay: i * 0.09 })); },
};

export const fx = {
  get muted() { return muted; },
  setMuted(m: boolean) { muted = m; store.set('muted', m); if (!m) audio(); },
  /** Llamar en un toque del usuario: los navegadores solo habilitan el audio después de uno. */
  unlock() { if (!muted) audio(); },
  play(name: SoundName) { if (muted) return; try { SOUNDS[name](); } catch { /* sin audio */ } },
  /** Vibración suave. iPhone no la soporta; Android solo después de que la persona tocó la pantalla. */
  vib(p: number | number[]) {
    try {
      const act = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
      if (navigator.vibrate && (!act || act.hasBeenActive)) navigator.vibrate(p);
    } catch { /* no soportado */ }
  },
};

// ---------- pantalla encendida ----------
let lock: WakeLockSentinel | null = null;
let want = false;
export const wake = {
  async on() {
    want = true;
    if (lock || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch { /* no se pudo */ }
  },
  off() {
    want = false;
    try { void lock?.release(); } catch { /* nada */ }
    lock = null;
  },
};
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (want && document.visibilityState === 'visible') void wake.on(); });
}
