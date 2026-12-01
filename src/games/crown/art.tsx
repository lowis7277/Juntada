// Arte original de Heavy is the Crown: corona, sellos y la escena del salón del trono.

export function Crown({ s = 28, color = '#f5c451' }: { s?: number; color?: string }) {
  return (
    <svg width={s} height={s * 0.8} viewBox="0 0 50 40" aria-hidden="true">
      <path d="M4 34L2 10L15 20L25 4L35 20L48 10L46 34Z" fill={color} />
      <path d="M4 34H46V39H4Z" fill="#b98a1d" />
      <circle cx="25" cy="25" r="3.5" fill="#f0503c" /><circle cx="13" cy="28" r="2.4" fill="#4fb3e8" /><circle cx="37" cy="28" r="2.4" fill="#4fb3e8" />
      <circle cx="2" cy="10" r="2.5" fill={color} /><circle cx="25" cy="4" r="2.5" fill={color} /><circle cx="48" cy="10" r="2.5" fill={color} />
    </svg>
  );
}

/** Sello de lacre: Lealtad (azul, con corona) o Conspiración (rojo, con daga). */
export function SealIcon({ seal, s = 96 }: { seal: 'leal' | 'cons' | null; s?: number }) {
  const c = seal === 'leal' ? ['#3b8fd0', '#22609a'] : seal === 'cons' ? ['#c9402f', '#8a2418'] : ['#5f7d80', '#3f5a5d'];
  return (
    <svg width={s} height={s} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 4C62 10 70 6 78 14C84 22 94 28 94 42C96 56 90 62 92 72C88 84 76 86 68 94C58 98 48 94 38 96C26 94 20 86 12 78C6 68 8 58 6 48C6 34 14 28 20 18C30 8 40 10 50 4Z" fill={c[0]} />
      <circle cx="50" cy="50" r="30" fill={c[1]} />
      <circle cx="50" cy="50" r="26" fill="none" stroke={c[0]} strokeWidth="2" strokeDasharray="3 3" />
      {seal === 'leal' && <path d="M32 60L30 40L40 48L50 34L60 48L70 40L68 60Z" fill="#f6f1e4" />}
      {seal === 'cons' && <g fill="#f6f1e4"><path d="M50 28L54 58H46Z" /><rect x="40" y="58" width="20" height="4" rx="2" /><rect x="47" y="62" width="6" height="10" rx="2" /></g>}
      {!seal && <text x="50" y="60" textAnchor="middle" fontSize="30" fontFamily="Lilita One, sans-serif" fill="#f6f1e4">?</text>}
    </svg>
  );
}

/** Salón del trono de noche, para la tarjeta del juego. */
export function ThroneRoom() {
  return (
    <svg className="lake" viewBox="0 0 400 220" role="img" aria-label="Un salón del trono iluminado por velas, con una corona dorada sobre un almohadón">
      <defs>
        <linearGradient id="tr-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1030" /><stop offset="1" stopColor="#2e1b44" /></linearGradient>
        <radialGradient id="tr-glow" cx="50%" cy="45%" r="55%"><stop offset="0" stopColor="#f5c451" stopOpacity=".35" /><stop offset="1" stopColor="#f5c451" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="400" height="220" fill="url(#tr-bg)" />
      <rect width="400" height="220" fill="url(#tr-glow)" />
      {[40, 120, 280, 360].map((x) => (
        <g key={x}>
          <rect x={x - 14} y="20" width="28" height="200" fill="#241536" />
          <rect x={x - 18} y="20" width="36" height="10" fill="#3a2450" />
        </g>
      ))}
      <path d="M150 220V90Q200 50 250 90V220Z" fill="#5a1f2c" />
      <path d="M160 220V100Q200 66 240 100V220Z" fill="#7a2a38" />
      <rect x="140" y="170" width="120" height="16" rx="4" fill="#3a2450" />
      <ellipse cx="200" cy="158" rx="40" ry="10" fill="#4b2a6a" />
      <g transform="translate(172 112)"><Crown s={56} /></g>
      {[[80, 150], [320, 150]].map(([x, y]) => (
        <g key={x} className="bobber">
          <rect x={x - 4} y={y} width="8" height="40" fill="#f6f1e4" />
          <path d={`M${x} ${y - 16}C${x + 6} ${y - 8} ${x + 5} ${y - 2} ${x} ${y}C${x - 5} ${y - 2} ${x - 6} ${y - 8} ${x} ${y - 16}Z`} fill="#f5c451" />
        </g>
      ))}
      <path d="M0 200H400V220H0Z" fill="#140c24" />
    </svg>
  );
}
