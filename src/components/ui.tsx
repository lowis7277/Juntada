// Piezas de interfaz compartidas por la sala y todos los juegos: fichas, encabezado, pestañas,
// paneles que suben desde abajo, oro animado y la pantalla que anuncia cada momento del juego.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { GameApi, Moment, NowLine, PlayerId, Tone } from '../core/types';
import { colorOf, glyphOf, LOOK_COLORS, LOOK_GLYPHS } from '../lib/looks';

// ---------- dibujos de los jugadores ----------
// Los dibujos viajan aparte (no en cada vista) y se guardan acá por ficha: en una sala no hay dos jugadores
// con el mismo color, así que la ficha identifica al jugador y todas las <Ficha> muestran su dibujo sin cambiar nada.
let PICS: Record<number, string> = {};
const picSubs = new Set<() => void>();
export function setPics(byLook: Record<number, string>) {
  const keys = Object.keys(byLook);
  if (keys.length === Object.keys(PICS).length && keys.every((k) => PICS[+k] === byLook[+k])) return;
  PICS = byLook; picSubs.forEach((f) => f());
}
const usePics = () => useSyncExternalStore((f) => { picSubs.add(f); return () => { picSubs.delete(f); }; }, () => PICS);

// ---------- fichas ----------
export function Ficha({ look, s = 36, ring, crown, dim, title, noPic }: { look: number; s?: number; ring?: string; crown?: boolean; dim?: boolean; title?: string; noPic?: boolean }) {
  const color = LOOK_COLORS[colorOf(look)];
  const g = LOOK_GLYPHS[glyphOf(look)];
  const pics = usePics();
  const pic = noPic ? undefined : pics[look];
  return (
    <span className={`ficha ${dim ? 'dim' : ''} ${pic ? 'has-pic' : ''}`} style={{ width: s, height: s, background: color, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }} title={title} aria-hidden={title ? undefined : true}>
      {pic
        ? <img src={pic} alt="" width={s} height={s} draggable={false} style={{ width: s - Math.max(4, s * 0.1), height: s - Math.max(4, s * 0.1) }} />
        : <svg width={s * 0.6} height={s * 0.6} viewBox="0 0 24 24" fill="none" stroke="#061520" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={g.d} /></svg>}
      {crown && (
        <svg className="ficha-crown" width={s * 0.7} height={s * 0.48} viewBox="0 0 26 18" aria-hidden="true">
          <path d="M2 16L1 4l6 5 6-8 6 8 6-5-1 12z" fill="#f5c451" stroke="#8a5f10" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

/** Ficha + nombre, la forma estándar de mostrar a un jugador. */
export function Who({ api, id, s = 26, you = true }: { api: GameApi; id: PlayerId; s?: number; you?: boolean }) {
  return <span className="who"><Ficha look={api.look(id)} s={s} /><b>{you && id === api.me ? 'Vos' : api.name(id)}</b></span>;
}

// ---------- encabezado de juego ----------
export function GameHeader({ eyebrow, title, right }: { eyebrow?: ReactNode; title: ReactNode; right?: ReactNode }) {
  return (
    <header className="ghead">
      <div className="ghead-t">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 key={String(title)} className="ghead-h">{title}</h1>
      </div>
      {right && <div className="ghead-r">{right}</div>}
    </header>
  );
}

/** Reloj circular. `left` y `total` en segundos. */
export function TimerRing({ left, total, s = 52 }: { left: number; total: number; s?: number }) {
  const r = s / 2 - 4; const c = 2 * Math.PI * r;
  const frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const low = left <= 10;
  return (
    <div className={`tring ${low ? 'low' : ''}`} role="timer" aria-label={`Quedan ${left} segundos`} style={{ width: s, height: s }}>
      <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden="true">
        <circle cx={s / 2} cy={s / 2} r={r} className="tr-bg" />
        <circle cx={s / 2} cy={s / 2} r={r} className="tr-fg" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform={`rotate(-90 ${s / 2} ${s / 2})`} />
      </svg>
      <span>{left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : left}</span>
    </div>
  );
}

// ---------- pestañas ----------
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; badge?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}{!!t.badge && <span className="badge">{t.badge}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- panel que sube desde abajo ----------
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="bsheet-bg" onClick={onClose}>
      <section className="bsheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <span className="bsheet-grip" aria-hidden="true" />
        {title && <h2 className="bsheet-t">{title}</h2>}
        <button className="iconbtn bsheet-x" onClick={onClose} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        {children}
      </section>
    </div>
  );
}

// ---------- números que se animan ----------
/** Un número que corre hacia su valor nuevo y deja flotando la diferencia (+200, −100). */
export function Count({ value, className = '' }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const [delta, setDelta] = useState<{ d: number; n: number } | null>(null);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current; const to = value; prev.current = value;
    if (from === to) return;
    setDelta((x) => ({ d: to - from, n: (x?.n ?? 0) + 1 }));
    const t0 = performance.now(); const dur = 650;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(from + (to - from) * e));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const clear = setTimeout(() => setDelta(null), 1600);
    return () => { cancelAnimationFrame(raf); clearTimeout(clear); setShown(to); };
  }, [value]);
  return (
    <span className={`num ${className} ${delta ? (delta.d > 0 ? 'up' : 'down') : ''}`}>
      {shown}
      {delta && <span key={delta.n} className="delta">{delta.d > 0 ? `+${delta.d}` : `−${-delta.d}`}</span>}
    </span>
  );
}

// ---------- el momento del juego ----------
const TONE_CLASS: Record<Tone, string> = { night: 't-night', day: 't-day', gold: 't-gold', red: 't-red', blue: 't-blue', green: 't-green' };

/** Pantalla corta que anuncia un momento ("Cae la noche", "Tu turno"). Se cierra sola o con un toque. */
export function MomentSplash({ m, api, onDone }: { m: Moment; api: GameApi; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, m.forMe ? 2100 : 1600); return () => clearTimeout(t); }, [m, onDone]);
  return (
    <div className={`splash ${TONE_CLASS[m.tone ?? 'blue']}`} onClick={onDone} role="status" aria-live="assertive">
      <div className="splash-in">
        {m.who && <Ficha look={api.look(m.who)} s={72} />}
        {m.eyebrow && <p className="eyebrow">{m.eyebrow}</p>}
        <h2>{m.title}</h2>
        {m.sub && <p className="splash-sub">{m.sub}</p>}
      </div>
    </div>
  );
}

/** Barra de "qué está pasando ahora". */
export function NowBar({ line, api }: { line: NowLine; api: GameApi }) {
  return (
    <div className={`nowbar ${line.me ? 'me' : ''} ${line.tone ? TONE_CLASS[line.tone] : ''}`} role="status" aria-live="polite">
      {line.who ? <Ficha look={api.look(line.who)} s={24} /> : <span className="pulse" aria-hidden="true" />}
      <span key={line.text} className="now-t">{line.text}</span>
    </div>
  );
}
