// Arte original de La Picada: cada fuente dibujada en SVG simple.
import type { DishId } from './logic';

export function DishArt({ id, s = 120 }: { id: DishId; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="78" rx="44" ry="12" fill="#e9e1cf" />
      <ellipse cx="50" cy="76" rx="36" ry="8" fill="#f6f1e4" />
      {id === 'empanadas' && [[30, 62], [50, 58], [70, 62]].map(([x, y], i) => (
        <g key={i}><path d={`M${x - 14} ${y + 10}A14 13 0 0 1 ${x + 14} ${y + 10}Z`} fill="#e0a04a" /><path d={`M${x - 12} ${y + 9}Q${x} ${y + 3} ${x + 12} ${y + 9}`} stroke="#b9741f" strokeWidth="2.4" fill="none" strokeDasharray="3 2" /></g>
      ))}
      {id === 'asado' && (
        <g><rect x="18" y="56" width="64" height="4" rx="2" fill="#555" /><path d="M24 54C24 42 44 40 52 44C62 38 78 44 76 54Z" fill="#8a3b22" /><path d="M30 50H70" stroke="#5a2210" strokeWidth="3" strokeLinecap="round" /><path d="M36 30q4 -8 0 -14M50 28q4 -8 0 -14M64 30q4 -8 0 -14" stroke="#cfd8dc" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".7" /></g>
      )}
      {id === 'flan' && (
        <g><path d="M32 70L38 42H62L68 70Z" fill="#f2c66b" /><path d="M38 42H62L60 50Q50 54 40 50Z" fill="#8a4b14" /><path d="M66 70C74 66 80 70 74 74" fill="#a5651e" /></g>
      )}
      {id === 'locro' && (
        <g><path d="M22 52H78C78 68 66 76 50 76C34 76 22 68 22 52Z" fill="#7a4a2a" /><ellipse cx="50" cy="52" rx="28" ry="7" fill="#e5a23a" /><path d="M58 50C64 44 70 46 70 50C66 50 62 52 58 50Z" fill="#c9402f" /><path d="M40 38q4 -8 0 -14M52 36q4 -8 0 -14" stroke="#cfd8dc" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".7" /></g>
      )}
      {id === 'pizza' && (
        <g><circle cx="50" cy="60" r="26" fill="#d9822b" /><circle cx="50" cy="60" r="22" fill="#f3c34f" />{[[42, 52], [58, 56], [48, 68], [62, 68], [40, 63]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="#b8301f" />)}<path d="M50 60L50 38M50 60L70 72M50 60L30 72" stroke="#d9822b" strokeWidth="1.5" /></g>
      )}
      {id === 'fernet' && (
        <g><path d="M36 30H64L60 76H40Z" fill="#cfe3e6" opacity=".35" /><path d="M38 44H62L60 76H40Z" fill="#3a1e14" /><path d="M37 36H63L62 44H38Z" fill="#c9a36b" /><text x="50" y="62" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize="16" fill="#f5c451">?</text></g>
      )}
      {id === 'torta' && (
        <g><rect x="28" y="50" width="44" height="24" rx="4" fill="#f0a5c4" /><rect x="28" y="50" width="44" height="7" rx="3" fill="#fff" /><rect x="48" y="34" width="4" height="16" fill="#4fb3e8" /><path d="M50 26C54 30 53 34 50 34C47 34 46 30 50 26Z" fill="#f5c451" /></g>
      )}
      {id === 'fiambres' && (
        <g><rect x="18" y="56" width="64" height="16" rx="5" fill="#a5651e" />{[[30, 58], [44, 56], [58, 58]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill="#b8475a" stroke="#f6d5dc" strokeWidth="1.5" />)}{[[68, 54], [74, 60], [66, 62]].map(([x, y], i) => <rect key={i} x={x - 4} y={y - 4} width="8" height="8" fill="#f5d36b" />)}</g>
      )}
      {id === 'ultima' && (
        <g><path d="M50 8L76 72H24Z" fill="#f5c451" opacity=".18" /><path d="M36 70A14 13 0 0 1 64 70Z" fill="#e0a04a" /><path d="M38 69Q50 63 62 69" stroke="#b9741f" strokeWidth="2.4" fill="none" strokeDasharray="3 2" /></g>
      )}
    </svg>
  );
}

export function Portion({ eaten }: { eaten?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="11" cy="11" r="9" fill={eaten ? 'none' : '#f5c451'} stroke="#f5c451" strokeWidth="2" strokeDasharray={eaten ? '3 2' : undefined} />
    </svg>
  );
}
