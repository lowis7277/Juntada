// Arte original del Truco: palos de la baraja española dibujados a mano, cartas y fósforos.
import type { CardId, Suit } from './logic';
import { cardOf } from './logic';

export const SUIT_COLOR: Record<Suit, string> = { espada: '#3d6f9e', basto: '#4f7a3a', oro: '#c99415', copa: '#b8301f' };

export function SuitIcon({ s, size = 32 }: { s: Suit; size?: number }) {
  const c = SUIT_COLOR[s];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {s === 'espada' && (
        <g>
          <path d="M20 3L23 8V27H17V8Z" fill="#cfd8dc" stroke={c} strokeWidth="1.5" />
          <rect x="11" y="26" width="18" height="4" rx="2" fill={c} />
          <rect x="18" y="30" width="4" height="6" rx="1" fill="#7a4a1c" />
          <circle cx="20" cy="37.5" r="2" fill={c} />
        </g>
      )}
      {s === 'basto' && (
        <g>
          <path d="M14 36C12 30 15 22 18 15C20 10 19 6 23 4C28 2 30 7 28 11C26 16 24 22 23 30C22 34 18 38 14 36Z" fill={c} />
          <circle cx="24" cy="12" r="2" fill="#2f4a22" /><circle cx="21" cy="21" r="1.8" fill="#2f4a22" /><circle cx="19" cy="29" r="1.6" fill="#2f4a22" />
        </g>
      )}
      {s === 'oro' && (
        <g>
          <circle cx="20" cy="20" r="16" fill={c} />
          <circle cx="20" cy="20" r="11" fill="none" stroke="#f5e1a0" strokeWidth="2" />
          <circle cx="20" cy="20" r="5" fill="#f5e1a0" />
          {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={20 + 13.5 * Math.cos((a * Math.PI) / 180)} cy={20 + 13.5 * Math.sin((a * Math.PI) / 180)} r="1.4" fill="#f5e1a0" />)}
        </g>
      )}
      {s === 'copa' && (
        <g>
          <path d="M9 5H31C31 15 27 21 20 22C13 21 9 15 9 5Z" fill={c} />
          <rect x="18" y="22" width="4" height="8" fill={c} />
          <path d="M12 36C12 32 15 30 20 30C25 30 28 32 28 36Z" fill={c} />
          <path d="M12 8H28" stroke="#ffd0c7" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

const LABEL: Record<number, string> = { 10: 'S', 11: 'C', 12: 'R' };

export function Card({ id, w = 72, onClick, disabled, dim, small }: { id: CardId; w?: number; onClick?: () => void; disabled?: boolean; dim?: boolean; small?: boolean }) {
  const { n, s } = cardOf(id);
  const c = SUIT_COLOR[s];
  const face = (
    <svg width={w} height={w * 1.45} viewBox="0 0 60 87" aria-label={`${n} de ${s}`}>
      <rect x="1.5" y="1.5" width="57" height="84" rx="7" fill="#faf6ec" stroke={c} strokeWidth="2.5" />
      <rect x="6" y="6" width="48" height="75" rx="4" fill="none" stroke={c} strokeOpacity=".25" />
      <text x="8" y="21" fontFamily="Lilita One, sans-serif" fontSize="17" fill={c}>{n}</text>
      <text x="52" y="80" fontFamily="Lilita One, sans-serif" fontSize="17" fill={c} textAnchor="end">{n}</text>
      {LABEL[n] && <text x="52" y="21" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="9" fill={c} textAnchor="end">{LABEL[n]}</text>}
      <g transform="translate(12 24)"><SuitIcon s={s} size={36} /></g>
    </svg>
  );
  if (!onClick) return <span className={`tcard ${small ? 'small' : ''} ${dim ? 'dim' : ''}`}>{face}</span>;
  return <button className={`tcard ${dim ? 'dim' : ''}`} onClick={onClick} disabled={disabled}>{face}</button>;
}

export function CardBack({ w = 30 }: { w?: number }) {
  return (
    <svg width={w} height={w * 1.45} viewBox="0 0 60 87" aria-hidden="true">
      <rect x="1.5" y="1.5" width="57" height="84" rx="7" fill="#7a2a38" stroke="#f5c451" strokeWidth="2" />
      <path d="M10 10H50V77H10Z" fill="none" stroke="#f5c451" strokeOpacity=".5" />
      <circle cx="30" cy="43.5" r="10" fill="none" stroke="#f5c451" strokeWidth="2" />
    </svg>
  );
}

/** Tantos con fósforos: cuadrados de 5 (cuatro lados y una diagonal). */
export function Fosforos({ n }: { n: number }) {
  const groups = Math.ceil(n / 5);
  return (
    <span className="fosforos" aria-label={`${n} puntos`}>
      {Array.from({ length: groups }, (_, g) => {
        const k = Math.min(5, n - g * 5);
        const sticks: [number, number, number, number][] = [[3, 3, 3, 25], [3, 3, 25, 3], [25, 3, 25, 25], [3, 25, 25, 25], [3, 25, 25, 3]];
        return (
          <svg key={g} width="24" height="24" viewBox="0 0 28 28">
            {sticks.slice(0, k).map(([x1, y1, x2, y2], i) => (
              <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e8d3a6" strokeWidth="2.6" strokeLinecap="round" /><circle cx={x2} cy={y2} r="2.2" fill="#c9402f" /></g>
            ))}
          </svg>
        );
      })}
    </span>
  );
}
