// Arte propio de Deep Regrets: siluetas, cartas de peces, dorsos, dados, Remordimientos y objetos.
// Nada sale de las imágenes del juego: formas simples en SVG y tipografía.
import type { CSSProperties } from 'react';
import { DIE_NAME, FISH_BY_ID, ITEM_BY_ID, REGRET_NAMES, SIZE_NAME, fishLines, itemText, type DieKind, type ItemKind, type Size } from './cards';

const DEPTH_BG = ['#1d5a6b', '#173f5c', '#1c1f45'];
const DEPTH_INK = ['#8fe0e6', '#7fb4f0', '#b39bf0'];

/** Silueta de pez: chico, mediano o grande (la sombra que muestra el dorso). */
export function FishSil({ size, color = 'currentColor', w = 60 }: { size: Size | null; color?: string; w?: number }) {
  if (!size) {
    return (
      <svg viewBox="0 0 60 40" width={w} height={(w * 2) / 3} aria-hidden="true">
        <path d="M8 30 Q30 4 52 30" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <circle cx="30" cy="30" r="3" fill={color} />
      </svg>
    );
  }
  const k = size === 'S' ? 0.55 : size === 'M' ? 0.78 : 1;
  return (
    <svg viewBox="0 0 60 40" width={w} height={(w * 2) / 3} aria-hidden="true">
      <g transform={`translate(30 20) scale(${k}) translate(-30 -20)`}>
        <path d="M6 20 Q20 4 40 12 L54 4 Q50 20 54 36 L40 28 Q20 36 6 20Z" fill={color} />
        <circle cx="15" cy="18" r="2.4" fill="rgba(0,0,0,.55)" />
      </g>
    </svg>
  );
}

/** Dorso de un pez del Mar: color de la profundidad y la sombra del tamaño. */
export function FishBack({ depth, size, n }: { depth: number; size: Size; n?: number }) {
  return (
    <div className="dr-back" style={{ background: DEPTH_BG[depth - 1], color: DEPTH_INK[depth - 1] } as CSSProperties}>
      <span className="dr-back-d">{['I', 'II', 'III'][depth - 1]}</span>
      <FishSil size={size} w={46} />
      {n !== undefined && <span className="dr-back-n">{n}</span>}
    </div>
  );
}

/** Frente de un pez: nombre, tamaño, tipo, valor y dificultad. */
export function FishCard({ id, small, value, diff }: { id: string; small?: boolean; value?: number | null; diff?: number | null }) {
  const f = FISH_BY_ID[id];
  if (!f) return null;
  const foul = f.foul === true;
  const event = f.size === null;
  const v = value !== undefined ? value : f.value;
  const d = diff !== undefined ? diff : f.diff;
  return (
    <div className={`dr-card ${foul ? 'foul' : event ? 'event' : 'fair'} ${small ? 'small' : ''}`}>
      <div className="dr-card-top">
        <span className="dr-card-d">{['I', 'II', 'III'][f.depth - 1]}</span>
        {d !== null && <span className="dr-card-diff" title="Dificultad">⚓{d}</span>}
      </div>
      <FishSil size={f.size} w={small ? 40 : 64} color={foul ? '#6b2f5e' : event ? '#7a6a3a' : '#20606b'} />
      <b className="dr-card-name">{f.name}</b>
      <div className="dr-card-foot">
        <span>{event ? 'Evento' : `${SIZE_NAME[f.size!]} · ${foul ? 'maldito' : 'justo'}`}</span>
        {v !== null && <span className="dr-card-val">{v}$</span>}
      </div>
    </div>
  );
}

/** La carta en grande con su texto, para mantener apretado. */
export function FishInfo({ id, extra }: { id: string; extra?: string }) {
  const f = FISH_BY_ID[id];
  if (!f) return null;
  const lines = fishLines(f);
  return (
    <div className="dr-info">
      <FishCard id={id} />
      <div className="dr-info-t">
        {extra && <p className="dr-info-x">{extra}</p>}
        {lines.length ? lines.map((l, i) => <p key={i}><b>{l.tag}:</b> {l.text}</p>) : <p>Sin habilidades.</p>}
        <p className="dr-info-en"><b>{f.nameEn}</b> · {f.en}</p>
      </div>
    </div>
  );
}

const DIE_COLOR: Record<DieKind, [string, string]> = {
  player: ['#e8e4d8', '#2a3438'],
  teal: ['#5fd0d6', '#06343a'],
  green: ['#6fd38a', '#08361a'],
  orange: ['#f39a3d', '#3a1a00'],
  omen: ['#e0483a', '#fff'],
};
/** Un dado de 4 caras: rombo con su valor. */
export function DieFace({ kind, v, s = 40, dim, hide }: { kind: DieKind; v: number; s?: number; dim?: boolean; hide?: boolean }) {
  const [bg, ink] = DIE_COLOR[kind];
  return (
    <svg viewBox="0 0 40 40" width={s} height={s} className={`dr-die ${dim ? 'dim' : ''}`} role="img" aria-label={hide ? `Dado ${DIE_NAME[kind]}` : `Dado ${DIE_NAME[kind]}: ${v}`}>
      <path d="M20 2 L38 34 L2 34 Z" fill={bg} stroke="rgba(0,0,0,.35)" strokeWidth="1.5" strokeLinejoin="round" />
      <text x="20" y="29" textAnchor="middle" fontSize="16" fontWeight="900" fill={ink} fontFamily="Nunito, sans-serif">{hide ? '?' : v}</text>
    </svg>
  );
}

/** Carta de remordimiento: el valor solo lo ve su dueño. */
export function RegretCard({ v, small }: { v: number | null; small?: boolean }) {
  return (
    <div className={`dr-reg ${small ? 'small' : ''}`}>
      <span className="dr-reg-v">{v === null ? '?' : v}</span>
      {!small && v !== null && <span className="dr-reg-n">{REGRET_NAMES[v]}</span>}
    </div>
  );
}

const ITEM_ICON: Record<ItemKind, string> = {
  rod: 'M6 34 L34 4 M34 4 L34 22 M30 30 a4 4 0 1 0 0.1 0',
  reel: 'M20 8 a12 12 0 1 0 0.1 0 M20 14 a6 6 0 1 0 0.1 0 M20 20 L32 32',
  supply: 'M8 14 L32 14 L30 34 L10 34 Z M14 14 Q20 4 26 14',
  dink: 'M6 22 Q14 10 24 18 L34 10 L32 24 L34 34 L24 26 Q14 34 6 22Z',
};
export function ItemIcon({ kind, s = 22 }: { kind: ItemKind; s?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={s} height={s} aria-hidden="true">
      <path d={ITEM_ICON[kind]} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export const KIND_NAME: Record<ItemKind, string> = { rod: 'Caña', reel: 'Reel', supply: 'Provisión', dink: 'Cachivache' };

export function ItemCard({ id, on }: { id: string; on?: boolean }) {
  const it = ITEM_BY_ID[id];
  if (!it) return null;
  return (
    <div className={`dr-item k-${it.kind} ${on ? 'on' : ''}`}>
      <ItemIcon kind={it.kind} />
      <span>{it.name}</span>
    </div>
  );
}
export function ItemInfo({ id }: { id: string }) {
  const it = ITEM_BY_ID[id];
  if (!it) return null;
  return (
    <div className="dr-info">
      <div className={`dr-item big k-${it.kind}`}><ItemIcon kind={it.kind} s={40} /><span>{it.name}</span></div>
      <div className="dr-info-t">
        <p className="eyebrow">{KIND_NAME[it.kind]}</p>
        <p>{itemText(it)}</p>
        <p className="dr-info-en"><b>{it.nameEn}</b> · {it.en}</p>
      </div>
    </div>
  );
}

/** Dibujo de la sala: un bote sobre el abismo y un pez que mira desde abajo. */
export function Art() {
  return (
    <svg viewBox="0 0 120 80" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="drsea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d5a6b" />
          <stop offset="1" stopColor="#120f30" />
        </linearGradient>
      </defs>
      <rect x="0" y="22" width="120" height="58" fill="url(#drsea)" />
      <path d="M0 22 Q15 18 30 22 T60 22 T90 22 T120 22" fill="none" stroke="#8fe0e6" strokeWidth="1.5" opacity=".6" />
      <path d="M44 16 L76 16 L70 24 L50 24 Z" fill="#c98a4b" />
      <path d="M60 16 L60 4 L70 14 Z" fill="#eaf6f4" />
      <path d="M64 24 L64 52" stroke="#eaf6f4" strokeWidth=".8" strokeDasharray="2 2" />
      <g transform="translate(78 58) scale(-1 1)">
        <path d="M0 0 Q12 -12 28 -6 L40 -12 Q37 0 40 12 L28 6 Q12 12 0 0Z" fill="#b39bf0" opacity=".85" />
        <circle cx="8" cy="-2" r="2" fill="#f5c451" />
      </g>
    </svg>
  );
}
