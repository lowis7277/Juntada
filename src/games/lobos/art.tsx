// Arte original de Noche de Lobos: íconos de cada rol y el pueblo de noche.
import type { Role } from './roles';

export const ROLE_COLOR: Record<Role, string> = {
  lobo: '#c9402f', alfa: '#e0503a', lobovidente: '#d0607a', traidor: '#b0485a', solitario: '#8a8fa8',
  vidente: '#9b7be8', curandera: '#5fd39a', cazador: '#e0a04a', aldeano: '#9dbcc0', bruja: '#7fc85a', anciano: '#c8b48a',
  tonto: '#f5c451', alcalde: '#4fb3e8', nina: '#f0a5c4', hermano: '#6fd0c8', licantropo: '#a58ad0', cupido: '#ff7aa8',
};
/** Los roles sin dibujo propio usan un emoji sobre el círculo de su color. */
const GLYPH: Partial<Record<Role, string>> = { alfa: '👑', lobovidente: '👁️', traidor: '🗡️', solitario: '🌑', bruja: '🧪', anciano: '🦯', tonto: '🃏', alcalde: '🎩', nina: '🔍', hermano: '👬', licantropo: '🌗', cupido: '💘' };

export function RoleIcon({ role, s = 64 }: { role: Role | null; s?: number }) {
  const c = role ? ROLE_COLOR[role] : '#5f7d80';
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#0b1a24" stroke={c} strokeWidth="3" />
      {role === 'lobo' && (
        <g fill={c}>
          <path d="M14 22L20 8L26 20L38 20L44 8L50 22C52 30 50 40 44 46L32 54L20 46C14 40 12 30 14 22Z" />
          <path d="M22 30L28 33L22 35Z M42 30L36 33L42 35Z" fill="#f5e1a0" />
          <path d="M28 44L32 48L36 44Z" fill="#0b1a24" />
        </g>
      )}
      {role === 'vidente' && (
        <g>
          <circle cx="32" cy="30" r="14" fill={c} opacity=".35" stroke={c} strokeWidth="2" />
          <path d="M20 30C24 24 40 24 44 30C40 36 24 36 20 30Z" fill="#f6f1e4" />
          <circle cx="32" cy="30" r="4.5" fill={c} />
          <path d="M22 50H42L38 44H26Z" fill={c} />
        </g>
      )}
      {role === 'curandera' && (
        <g>
          <path d="M26 14H38V22C44 25 47 31 46 38C45 46 39 52 32 52C25 52 19 46 18 38C17 31 20 25 26 22Z" fill={c} opacity=".85" />
          <rect x="24" y="10" width="16" height="5" rx="2" fill="#7a4a2a" />
          <path d="M32 30V44M25 37H39" stroke="#0b1a24" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {role === 'cazador' && (
        <g stroke={c} strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M20 12C36 20 36 44 20 52" />
          <path d="M20 12L20 52" strokeWidth="1.5" />
          <path d="M14 32H50" />
          <path d="M44 27L50 32L44 37" />
        </g>
      )}
      {role === 'aldeano' && (
        <g fill={c}>
          <path d="M14 34L32 18L50 34V50H14Z" />
          <rect x="27" y="38" width="10" height="12" fill="#0b1a24" />
          <rect x="18" y="38" width="6" height="6" fill="#f5c451" />
        </g>
      )}
      {role && GLYPH[role] && <text x="32" y="43" textAnchor="middle" fontSize="28">{GLYPH[role]}</text>}
      {!role && <text x="32" y="42" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize="28" fill={c}>?</text>}
    </svg>
  );
}

/** El pueblo de noche, con luna llena y un lobo en la loma. */
export function Village({ day = false }: { day?: boolean }) {
  return (
    <svg className="lake" viewBox="0 0 400 220" role="img" aria-label={day ? 'El pueblo de día' : 'Un pueblo de noche bajo la luna llena, con un lobo en la loma'}>
      <defs>
        <linearGradient id={day ? 'lb-sky-d' : 'lb-sky-n'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={day ? '#5fa8d3' : '#0a0f24'} /><stop offset="1" stopColor={day ? '#cfe8f2' : '#2a2050'} />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill={`url(#lb-sky-${day ? 'd' : 'n'})`} />
      {day ? <circle cx="320" cy="50" r="24" fill="#f5c451" /> : <><circle cx="300" cy="58" r="34" fill="#f6f1e4" /><circle cx="290" cy="50" r="6" fill="#ddd5c0" /><circle cx="312" cy="68" r="4" fill="#ddd5c0" /></>}
      {!day && [[40, 30], [90, 60], [150, 22], [200, 50], [360, 120], [250, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#f6f1e4" opacity=".8" />)}
      <path d="M0 150Q60 110 130 140T260 120T400 130V220H0Z" fill={day ? '#4f7a3a' : '#141a2e'} />
      <path d="M232 118L238 100L244 112L252 108L250 120L258 126L240 128Z" fill={day ? '#2f4a22' : '#05070f'} />
      {[[40, 160], [90, 170], [150, 158], [320, 166], [370, 160]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x - 18} ${y}L${x} ${y - 16}L${x + 18} ${y}V${y + 22}H${x - 18}Z`} fill={day ? '#a5651e' : '#1d2340'} />
          <rect x={x - 5} y={y + 4} width="10" height="9" fill={day ? '#e9d8b0' : '#f5c451'} opacity={day ? 1 : 0.9} />
        </g>
      ))}
      {[[200, 175], [260, 185], [110, 195]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 30}L${x - 12} ${y}H${x + 12}Z`} fill={day ? '#2f5a2a' : '#0c1222'} />)}
    </svg>
  );
}
