// Dibujos propios de Cartógrafos: los símbolos de terreno son los mismos que los de los mapas impresos.
import type { Goal, Shape, Terrain } from './cards';

export const COLOR: Record<string, string> = { bosque: '#2f8f55', aldea: '#c8452f', granja: '#d9a02c', agua: '#2f86c9', monstruo: '#8a45a8', montana: '#7a5636', lleno: '#7f8f94' };
const S = { fill: 'none', stroke: '#fff', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** El símbolo de un terreno en una caja de 24×24. */
function Mark({ t }: { t: string }) {
  switch (t) {
    case 'bosque': return <g {...S}>{[[7, 7], [17, 7], [12, 15]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="3" /><path d={`M${x} ${y + 3}v3.6`} /></g>)}</g>;
    case 'aldea': return <path {...S} d="M7.5 19.5v-7.5h-3L12 4.5l7.5 7.5h-3v7.5z" />;
    case 'granja': return <path {...S} d="M3 8L8 3M3 14.5L14.5 3M3 21L21 3M9.5 21L21 9.5M16 21l5-5" />;
    case 'agua': return <g {...S}>{[6.5, 12, 17.5].map((y) => <path key={y} d={`M3 ${y}q2.25-3 4.5 0t4.5 0t4.5 0t4.5 0`} />)}</g>;
    case 'monstruo': return <path {...S} d="M3.5 5l4.5 5h8l4.5-5-1.5 10-7 6-7-6zM8 13.5l2.5 1.5M16 13.5l-2.5 1.5" />;
    case 'montana': return <path {...S} d="M3 18.5l6-11 3.5 6 2.5-4 6 9z" />;
    default: return null;
  }
}
function Cell({ t, x = 0, y = 0 }: { t: string; x?: number; y?: number }) {
  return <g transform={`translate(${x} ${y})`}><rect x=".6" y=".6" width="22.8" height="22.8" rx="3" fill={COLOR[t]} /><Mark t={t} /></g>;
}
export function Tile({ t, s = 56 }: { t: Terrain; s?: number }) {
  return <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><Cell t={t} /></svg>;
}

/** Una forma para dibujar en el mapa. */
export function ShapeArt({ shape, cell = 26, t }: { shape: Shape; cell?: number; t?: Terrain }) {
  const w = shape.rows[0].length, h = shape.rows.length;
  return (
    <svg width={w * cell} height={h * cell} viewBox={`0 0 ${w * 24} ${h * 24}`} aria-hidden="true">
      {shape.rows.flatMap((r, y) => [...r].map((c, x) => c === '#' && (t
        ? <Cell key={`${x}-${y}`} t={t} x={x * 24} y={y * 24} />
        : <rect key={`${x}-${y}`} x={x * 24 + 1} y={y * 24 + 1} width="22" height="22" rx="2" fill="#d7c7a0" stroke="#13303a" strokeWidth="2" />)))}
    </svg>
  );
}
export function Coin({ s = 26 }: { s?: number }) {
  return <svg width={s} height={s} viewBox="0 0 24 24" role="img" aria-label="una moneda"><circle cx="12" cy="12" r="10.5" fill="#f5c451" stroke="#8a6410" strokeWidth="2" /><circle cx="12" cy="12" r="6" fill="none" stroke="#8a6410" strokeWidth="1.6" /></svg>;
}
const RuinPath = ({ c }: { c: string }) => <path d="M4 5h9M5.5 5v13M11.5 5v13M8.5 8v7M3.5 19.5h10M16 11v7M20 12.5V18M14.8 19.5h6.4" fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round" />;
export function Ruin({ s = 64, c = '#13303a' }: { s?: number; c?: string }) { return <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><RuinPath c={c} /></svg>; }

const CODE: Record<string, string> = { F: 'bosque', V: 'aldea', G: 'granja', R: 'granja', W: 'agua', M: 'monstruo', m: 'montana', '#': 'lleno' };
/** El mapita de ejemplo de un objetivo, con las estrellas que da cada espacio. */
export function GoalArt({ g, cell = 40 }: { g: Goal; cell?: number }) {
  const h = g.ex.length, w = g.ex[0].length;
  const L = g.stars.some((s) => s[1] < 0) ? 1 : 0, R = g.stars.some((s) => s[1] >= w) ? 1 : 0, B = g.stars.some((s) => s[0] >= h) ? 1 : 0;
  const W = (w + L + R) * 24 + 4, H = (h + B) * 24 + 4;
  return (
    <svg className="cg-ex" width={(W / 24) * cell} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Ejemplo: ${g.stars.reduce((n, s) => n + s[2], 0)} estrellas`}>
      <g transform={`translate(${2 + L * 24} 2)`}>
        <rect x="-1" y="-1" width={w * 24 + 2} height={h * 24 + 2} rx="3" fill="#efe6cd" />
        {g.ex.flatMap((r, y) => [...r].map((c, x) => {
          const k = `${x}-${y}`;
          if (c === '.' || c === 'r') return <g key={k} transform={`translate(${x * 24} ${y * 24})`}><rect x="1.5" y="1.5" width="21" height="21" rx="2" fill="none" stroke="#a8987a" strokeWidth="1" strokeDasharray="3 2.5" />{c === 'r' && <RuinPath c="#6d5c3c" />}</g>;
          return <g key={k}><Cell t={CODE[c]} x={x * 24} y={y * 24} />{c === 'R' && <g transform={`translate(${x * 24} ${y * 24})`}><RuinPath c="#3a2700" /></g>}</g>;
        }))}
        <rect x="-1" y="-1" width={w * 24 + 2} height={h * 24 + 2} rx="3" fill="none" stroke="#13303a" strokeWidth="2" />
        {g.stars.map(([y, x, n], i) => (
          <g key={i} transform={`translate(${x * 24 + 12} ${y * 24 + 12})`}>
            <path d="M0-10.5l3 6.6 7.2.8-5.4 4.9 1.5 7.1L0 5.3l-6.3 3.6 1.5-7.1-5.4-4.9 7.2-.8z" fill="#ffd862" stroke="#5c4305" strokeWidth="1.2" strokeLinejoin="round" />
            <text y="3.6" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#3a2700">{n}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}
export function BoxArt() {
  return (
    <svg viewBox="0 0 96 72" width="96" height="72" aria-hidden="true">
      <rect x="6" y="6" width="84" height="60" rx="6" fill="#efe6cd" />
      {(['bosque', 'bosque', 'agua', 'aldea', 'granja'] as const).map((t, i) => <Cell key={i} t={t} x={[12, 12, 36, 60, 60][i]} y={[12, 36, 36, 12, 36][i]} />)}
    </svg>
  );
}
