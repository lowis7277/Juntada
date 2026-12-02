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
  bait: 'Ocupa el lugar de una carta de fuerza que jugaste y esa vuelve a tu mano',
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

export function CardFace({ id, w = 64, onClick, dim, pick, tag }: { id: CardId; w?: number; onClick?: () => void; dim?: boolean; pick?: boolean; tag?: string }) {
  const k = kindOf(id);
  const force = isForce(id);
  const cls = `hcard k-${k} ${force ? 'force' : 'fate'} ${onClick ? 'tap' : ''} ${dim ? 'dim' : ''} ${pick ? 'pick' : ''}`;
  const inner = (
    <>
      {force ? <b className="hc-n">{k}</b> : (
        <>
          <svg className="hc-i" viewBox="0 0 48 48" aria-hidden="true">{ICONS[k]}</svg>
          <span className="hc-t">{KIND_NAME[k]}</span>
        </>
      )}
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
