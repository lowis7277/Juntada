// Arte de Hilt: cartas y fichas dibujadas para Juntada (no usa nada del arte original).
import type { ReactNode } from 'react';
import { COLOR_NAME, FAVOR, isForce, kindOf, type CardId, type Color, type Kind } from './logic';

export const KIND_NAME: Record<Kind | 'favor', string> = {
  '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '10': '10',
  bait: 'Bait', fury: 'Fury', legend: 'Legend', winter: 'Winter', crows: 'Crows', doves: 'Doves', favor: 'Favor',
};

/** Lo que hace cada carta de destino, en una línea para la mano. */
export const KIND_HINT: Record<Kind | 'favor', string> = {
  '1': '', '2': '', '3': '', '4': '', '5': '', '6': '', '10': '',
  bait: 'Una carta de fuerza que jugaste vuelve a tu mano',
  fury: 'Duplica tus cartas de fuerza',
  legend: 'Vale 10; ni Winter ni Fury la tocan',
  winter: 'Toda carta de fuerza vale 1',
  crows: 'Termina ya: gana quien va arriba',
  doves: 'Termina ya: nadie gana',
  favor: 'Vale 1 y elige la ficha',
};

const ICONS: Record<string, ReactNode> = {
  // anzuelo
  bait: <path d="M30 8v26a10 10 0 1 1-10-10M20 24l-6-6M20 24l6-6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
  // llama
  fury: <path d="M24 6c2 9 12 12 12 24a12 12 0 0 1-24 0c0-6 4-9 6-13 1 4 3 5 5 5-2-6-1-11 1-16z" fill="currentColor" />,
  // corona
  legend: <path d="M6 34 10 14l10 10 4-14 4 14 10-10 4 20z M8 38h32v4H8z" fill="currentColor" />,
  // copo de nieve
  winter: <g stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="M24 4v40M7 14l34 20M7 34l34-20" /><path d="M18 6l6 5 6-5M18 42l6-5 6 5" fill="none" /></g>,
  // cuervo
  crows: <path d="M4 26c8-2 12-8 16-14 2 6 6 8 12 8l10-4-6 8c0 8-8 16-18 16 4-4 4-8 2-10-4 2-10 2-16-4z" fill="currentColor" />,
  // paloma
  doves: <path d="M44 14c-4 2-8 2-10 0 4-2 6-6 6-10-6 2-10 6-12 10C24 8 16 8 10 14c4 0 8 2 8 6C10 20 4 26 4 34c8-4 14-4 18-2-2 4-6 8-12 10 14 0 24-6 28-18 2-4 4-8 6-10z" fill="currentColor" />,
  // pluma
  favor: <path d="M38 6C20 6 10 18 10 32l-4 10 6-2c2-6 6-8 10-8-2-2-3-4-3-6 8 2 14-2 19-8-4 2-8 2-12 1 8-2 12-8 12-13z" fill="currentColor" />,
};

/** Lo que dice una carta cuando la mantenés apretada. */
export const KIND_INFO: Record<Kind | 'favor', string> = {
  '1': '', '2': '', '3': '', '4': '', '5': '', '6': '', '10': '',
  bait: 'Elegí una carta de fuerza de tu fila: vuelve a tu mano y el Bait queda en su lugar. Vale 0, pero cuenta como carta jugada. Solo se puede jugar si ya tenés una carta de fuerza en tu fila.',
  fury: 'Duplica la suma de tus cartas de fuerza en esta batalla. No duplica la Legend ni el Favor. Cada uno puede jugar una sola por batalla.',
  legend: 'Vale 10. No la afectan Winter ni Fury.',
  winter: 'Va al centro de la mesa: hasta que termine la batalla, cada carta de fuerza de todos vale 1. Hay una sola por batalla.',
  crows: 'Termina la batalla en el momento. Gana quien va arriba en ese instante.',
  doves: 'Termina la batalla en el momento y nadie gana. La misma ficha se juega en la próxima batalla.',
  favor: 'Lo tiene quien ganó la última batalla. Elige qué ficha se juega y vale 1 de fuerza. No cuenta como carta jugada.',
};

const forceInfo = (n: string) => `Carta de fuerza: suma ${n}. Con Winter en la mesa vale 1. Con tu Fury vale el doble.`;
export const infoOf = (id: CardId) => { const k = kindOf(id); return isForce(id) ? forceInfo(k) : KIND_INFO[k]; };

/** La carta en grande con su explicación (para mantener apretado). `now` agrega cuánto vale en esta batalla. */
export function CardInfo({ id, now }: { id: CardId; now?: string | null }) {
  const k = kindOf(id);
  return (
    <>
      <CardFace id={id} w={150} />
      <h3>{isForce(id) ? `Fuerza ${k}` : KIND_NAME[k]}</h3>
      <span className="peek-kind">{isForce(id) ? 'Carta de fuerza' : k === 'favor' ? 'Carta especial' : 'Carta de destino'}</span>
      <p>{infoOf(id)}</p>
      {now && <p className="peek-now">{now}</p>}
    </>
  );
}

/** Dorso chiquito, para contar cartas en la mano. */
export function Back({ s = 12 }: { s?: number }) {
  return (
    <svg width={s} height={Math.round(s * 1.4)} viewBox="0 0 10 14" aria-hidden="true">
      <rect x=".5" y=".5" width="9" height="13" rx="1.6" fill="#1b4b5c" stroke="#f5c451" strokeWidth=".8" />
      <path d="M5 4l2 3-2 3-2-3z" fill="#f5c451" />
    </svg>
  );
}

export function FateIcon({ k, s = 20 }: { k: Kind | 'favor'; s?: number }) {
  return <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true">{ICONS[k]}</svg>;
}

const GOLD = '#d9a441';
const INK = '#3b2410';
const SHIELD = 'M50 30 L74 40 V62 C74 80 62 92 50 97 C38 92 26 80 26 62 V40 Z';

/** Lo que va detrás del medallón de cada carta de destino (con su color). */
const MOTIF: Record<string, ReactNode> = {
  // copos sueltos
  winter: <g fill="currentColor">{[[22, 30], [78, 34], [18, 84], [82, 88], [30, 100], [70, 24]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.4} />)}</g>,
  // lenguas de fuego que suben
  fury: <g fill="currentColor">{[20, 34, 66, 80].map((x, i) => <path key={i} d={`M${x} 104c-4-8 2-12 0-20 6 6 8 12 4 20z`} />)}</g>,
  // rayos de gloria
  legend: <g stroke="currentColor" strokeWidth="1.4">{Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return <path key={i} d={`M${50 + 34 * Math.cos(a)} ${62 + 34 * Math.sin(a)}L${50 + 46 * Math.cos(a)} ${62 + 46 * Math.sin(a)}`} />; })}</g>,
  // luna
  crows: <path d="M80 18a14 14 0 1 0 6 26 11 11 0 1 1-6-26z" fill="currentColor" />,
  // rama de olivo
  doves: <g fill="currentColor">{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={22 + i * 6} cy={100 - i * 5} rx="4" ry="1.8" transform={`rotate(-35 ${22 + i * 6} ${100 - i * 5})`} />)}<path d="M16 106 Q34 96 44 82" stroke="currentColor" strokeWidth="1.2" fill="none" /></g>,
  // olas
  bait: <g stroke="currentColor" strokeWidth="1.6" fill="none">{[94, 101].map((y) => <path key={y} d={`M14 ${y}q6-4 12 0t12 0 12 0 12 0 12 0 12 0`} />)}</g>,
  // sello de lacre
  favor: <g fill="currentColor"><circle cx="76" cy="96" r="7" /><path d="M72 102l-3 8 5-3 2 5 2-9z" /></g>,
};

/** Adornos de las cuatro esquinas del marco dorado. */
const Flourish = () => (
  <g stroke={GOLD} strokeWidth="1" fill="none">
    {[[12, 12, 1, 1], [88, 12, -1, 1], [12, 130, 1, -1], [88, 130, -1, -1]].map(([x, y, sx, sy], i) => (
      <g key={i} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
        <path d="M0 10V0h10" /><path d="M3 7c2-3 3-4 6-5" /><circle cx="2.5" cy="2.5" r="1.2" fill={GOLD} stroke="none" />
      </g>
    ))}
  </g>
);

function ForceArt({ k }: { k: string }) {
  const big = k === '10';
  return (
    <svg className="hc-svg" viewBox="0 0 100 142" aria-hidden="true">
      <rect x="4" y="4" width="92" height="134" rx="7" fill="none" stroke="#8a5a2b" strokeWidth="1.6" />
      <rect x="8" y="8" width="84" height="126" rx="5" fill="none" stroke="#8a5a2b" strokeWidth=".6" strokeDasharray={big ? undefined : '2 2'} />
      <path d={SHIELD} transform="translate(-8 -4) scale(1.16)" fill="#8a5a2b" opacity=".13" />
      <path d="M50 22v6M50 114v6" stroke="#8a5a2b" strokeWidth="1" />
      <text x="50" y="86" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize={big ? 48 : 60} fill={big ? '#6a3d0c' : INK}>{k}</text>
      <g fontFamily="Lilita One, sans-serif" fontSize="17" fill={INK}>
        <text x="11" y="25">{k}</text>
        <text x="89" y="117" transform="rotate(180 89 117)">{k}</text>
      </g>
      <path d="M15 30l3 4-3 4-3-4z M85 112l3 4-3 4-3-4z" fill="#b8301f" />
    </svg>
  );
}

function FateArt({ k }: { k: Kind | 'favor' }) {
  return (
    <svg className="hc-svg" viewBox="0 0 100 142" aria-hidden="true">
      <rect x="4" y="4" width="92" height="134" rx="7" fill="none" stroke={GOLD} strokeWidth="2" />
      <rect x="9" y="9" width="82" height="124" rx="4" fill="none" stroke={GOLD} strokeWidth=".7" />
      <Flourish />
      <g opacity=".45">{MOTIF[k]}</g>
      <g stroke="currentColor" strokeWidth=".8" opacity=".35">
        {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6 + 0.26; return <path key={i} d={`M${50 + 31 * Math.cos(a)} ${62 + 31 * Math.sin(a)}L${50 + 38 * Math.cos(a)} ${62 + 38 * Math.sin(a)}`} />; })}
      </g>
      <circle cx="50" cy="62" r="28" fill="rgba(0,0,0,.32)" stroke={GOLD} strokeWidth="1.6" />
      <circle cx="50" cy="62" r="24" fill="none" stroke={GOLD} strokeWidth=".5" strokeDasharray="1.5 2" />
      <g transform="translate(30 42) scale(.84)">{ICONS[k]}</g>
      <path d="M10 104h80l-6 9 6 9H10l6-9z" fill={GOLD} />
      <path d="M16 106h68M16 120h68" stroke="#7a5414" strokeWidth=".5" />
      <text x="50" y="117.5" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="11" letterSpacing="1" fill="#2a1606">{KIND_NAME[k].toUpperCase()}</text>
      <g transform="translate(12 13) scale(.3)">{ICONS[k]}</g>
      {k === 'legend' && <text x="88" y="25" textAnchor="end" fontFamily="Lilita One, sans-serif" fontSize="15" fill={GOLD}>10</text>}
      {k === 'favor' && <text x="88" y="25" textAnchor="end" fontFamily="Lilita One, sans-serif" fontSize="15" fill={GOLD}>1</text>}
    </svg>
  );
}

export function CardFace({ id, w = 64, onClick, dim, pick, tag }: { id: CardId; w?: number; onClick?: () => void; dim?: boolean; pick?: boolean; tag?: string; corner?: boolean }) {
  const k = kindOf(id);
  const force = isForce(id);
  const cls = `hcard k-${k} ${force ? 'force' : 'fate'} ${onClick ? 'tap' : ''} ${dim ? 'dim' : ''} ${pick ? 'pick' : ''}`;
  const inner = (
    <>
      {force ? <ForceArt k={k} /> : <FateArt k={k} />}
      {tag && <i className="hc-tag">{tag}</i>}
    </>
  );
  const style = { width: w, height: Math.round(w * 1.42), fontSize: w } as const;
  if (onClick) return <button type="button" className={cls} style={style} onClick={onClick} aria-label={KIND_NAME[k]}>{inner}</button>;
  return <div className={cls} style={style} role="img" aria-label={KIND_NAME[k]}>{inner}</div>;
}

/** El Favor siempre va como primera carta de la fila del que lo tiene. */
export const isFavor = (id: CardId) => id === FAVOR;

export function Chip({ color, n, size = 20 }: { color: Color; n?: number; size?: number }) {
  return (
    <span className={`hchip c-${color}`} title={`${n ?? 1} ${COLOR_NAME[color]}`}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /><circle cx="12" cy="12" r="6.5" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.6" strokeDasharray="3 2.2" /></svg>
      {n !== undefined && <b>{n}</b>}
    </span>
  );
}

export function Art() {
  return (
    <svg className="lake" viewBox="0 0 400 220" role="img" aria-label="Cartas de fuerza y de destino con tres fichas de colores">
      <defs><linearGradient id="hl-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a1233" /><stop offset="1" stopColor="#0d1a2c" /></linearGradient></defs>
      <rect width="400" height="220" fill="url(#hl-bg)" />
      <g transform="translate(70 40) rotate(-12 40 60)"><rect width="80" height="114" rx="9" fill="#f6f1e4" /><text x="40" y="76" textAnchor="middle" fontSize="54" fontWeight="900" fill="#13303a" fontFamily="Lilita One, sans-serif">10</text></g>
      <g transform="translate(160 30)"><rect width="80" height="114" rx="9" fill="#13303a" stroke="#f5c451" strokeWidth="3" /><g transform="translate(16 26) scale(1.1)" color="#f5c451">{ICONS.fury}</g></g>
      <g transform="translate(250 40) rotate(12 40 60)"><rect width="80" height="114" rx="9" fill="#13303a" stroke="#4fb3e8" strokeWidth="3" /><g transform="translate(16 26) scale(1.1)" color="#4fb3e8">{ICONS.winter}</g></g>
      <circle cx="140" cy="186" r="16" fill="#f0503c" /><circle cx="200" cy="186" r="16" fill="#4fb3e8" /><circle cx="260" cy="186" r="16" fill="#f5c451" />
    </svg>
  );
}
