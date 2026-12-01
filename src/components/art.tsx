// Arte SVG original: peces, anzuelo, lago de noche, logo e íconos.

const PAL = {
  blue: ['#4fb3e8', '#2b7fb6', '#b5e6fb'],
  red: ['#f0503c', '#b8301f', '#ffb9ab'],
  gray: ['#64858a', '#3f5c61', '#a3bcbf'],
  gold: ['#f5c451', '#b98a1d', '#ffe8a8'],
} as const;
export type FishColor = keyof typeof PAL;

export function Fish({ color = 'blue', w = 80, className }: { color?: FishColor; w?: number; className?: string }) {
  const [b, d, l] = PAL[color];
  return (
    <svg className={className} width={w} height={Math.round(w * 0.667)} viewBox="0 0 120 80" aria-hidden="true">
      <path d="M86 40C96 28 106 18 117 12C112 30 112 50 117 68C106 62 96 52 86 40Z" fill={d} />
      <path d="M40 16C49 3 66 2 75 15C63 12 52 12 40 16Z" fill={d} />
      <path d="M6 40C14 18 44 8 70 14C84 18 92 28 94 40C92 52 84 62 70 66C44 72 14 62 6 40Z" fill={b} />
      <path d="M12 47C26 62 54 68 80 58C62 60 34 60 12 47Z" fill="#fff" opacity=".2" />
      <path d="M50 28q7 6 0 12M61 26q7 7 0 14M72 28q6 6 0 12M56 42q6 6 0 11M67 41q6 6 0 12" stroke={d} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".5" />
      <path d="M31 24C39 32 39 48 31 56" stroke={d} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" />
      <path d="M45 48C53 58 63 61 67 55C59 52 51 49 45 48Z" fill={d} />
      <path d="M26 22C34 16 46 14 55 16" stroke={l} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity=".75" />
      <circle cx="20" cy="35" r="7" fill="#fff" /><circle cx="18.6" cy="35.6" r="3.7" fill="#0b1c22" /><circle cx="17.2" cy="34" r="1.3" fill="#fff" />
      <path d="M7 44q4 2.5 8 1" stroke={d} strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Línea con boya y anzuelo: el símbolo del pescador. */
export function Hook({ h = 40 }: { h?: number }) {
  return (
    <svg width={Math.round(h * 0.6)} height={h} viewBox="0 0 36 60" aria-hidden="true">
      <path d="M18 0V44" stroke="#cfe3e6" strokeWidth="1.6" />
      <path d="M8 20a10 10 0 0 1 20 0Z" fill="#f0503c" /><path d="M8 20a10 10 0 0 0 20 0Z" fill="#f6f1e4" />
      <path d="M18 40V50a7 7 0 1 1-12-5" stroke="#cfe3e6" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M6 45l-1 6 5-3" fill="#cfe3e6" />
    </svg>
  );
}

function LakeFish({ x, y, s, color, flip, cls }: { x: number; y: number; s: number; color: FishColor; flip?: boolean; cls: string }) {
  const [b, d] = PAL[color];
  return (
    <g className={cls}>
      <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
        <path d="M30 0C34-5 38-8 42-10C40-3 40 3 42 10C38 8 34 5 30 0Z" fill={d} />
        <path d="M-18 0C-15-9-3-13 9-11C19-9 24-5 26 0C24 5 19 9 9 11C-3 13-15 9-18 0Z" fill={b} />
        <circle cx="-11" cy="-2" r="2.6" fill="#fff" /><circle cx="-11.5" cy="-1.8" r="1.3" fill="#0b1c22" />
      </g>
    </g>
  );
}

const STARS: [number, number][] = [[30, 22], [70, 48], [118, 18], [160, 40], [250, 26], [292, 54], [356, 20], [380, 66], [210, 12], [96, 78]];

/** Lago de noche con boya y cardumen. */
export function Lake({ redX = 236 }: { redX?: number }) {
  return (
    <svg className="lake" viewBox="0 0 400 220" role="img" aria-label="Un lago de noche: una boya flota y abajo nadan peces azules y uno rojo">
      <defs>
        <linearGradient id="lk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#061620" /><stop offset="1" stopColor="#123a49" /></linearGradient>
        <linearGradient id="lk-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#145466" /><stop offset="1" stopColor="#05161e" /></linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#lk-sky)" />
      {STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.2 : 1.8} fill="#eaf6f4" opacity={i % 2 ? 0.55 : 0.85} />)}
      <circle cx="318" cy="46" r="22" fill="#f6f1e4" /><circle cx="309" cy="40" r="21" fill="#0d2c39" />
      <path d="M0 98Q50 80 100 92T210 86T310 90T400 84V104H0Z" fill="#0a2430" />
      <path d="M0 100L30 92L44 100Z M352 100L372 88L392 100Z" fill="#081c26" />
      <rect y="100" width="400" height="120" fill="url(#lk-w)" />
      <path d="M290 108H340M300 116H330M306 124H322" stroke="#f6f1e4" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 114H96M150 122H232M40 138H120M250 140H372" stroke="#eaf6f4" strokeOpacity=".1" strokeWidth="2" strokeLinecap="round" />
      <path d="M200 0V100" stroke="#cfe3e6" strokeOpacity=".7" strokeWidth="1.2" />
      <g className="bobber">
        <ellipse cx="200" cy="104" rx="12" ry="3.5" fill="#000" opacity=".3" />
        <path d="M190 101a10 10 0 0 1 20 0Z" fill="#f0503c" /><path d="M190 101a10 10 0 0 0 20 0Z" fill="#f6f1e4" />
      </g>
      <path d="M200 110V170" stroke="#cfe3e6" strokeOpacity=".3" strokeDasharray="3 4" />
      <LakeFish x={80} y={150} s={1} color="blue" cls="swim" />
      <LakeFish x={300} y={160} s={1.1} color="blue" flip cls="swim2" />
      <LakeFish x={140} y={192} s={0.85} color="blue" cls="swim2" />
      <LakeFish x={340} y={200} s={0.8} color="blue" flip cls="swim" />
      <LakeFish x={redX} y={186} s={1.05} color="red" cls="swim" />
      <LakeFish x={40} y={196} s={0.7} color="blue" cls="swim2" />
    </svg>
  );
}

const BULBS: [number, number, string][] = [[19.2, 57.1, '#f5c451'], [34.2, 62.2, '#f0503c'], [50, 64, '#4fb3e8'], [65.8, 62.2, '#5fd39a'], [80.8, 57.1, '#f5c451']];

/** Logo: guirnalda de lamparitas bajo la luna. */
export function Logo({ s = 64 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="24" fill="#0c2733" />
      <circle cx="70" cy="30" r="14" fill="#f6f1e4" /><circle cx="63" cy="25" r="13" fill="#0c2733" />
      <circle cx="24" cy="22" r="1.6" fill="#eaf6f4" /><circle cx="40" cy="34" r="1.1" fill="#eaf6f4" opacity=".7" /><circle cx="86" cy="50" r="1.2" fill="#eaf6f4" opacity=".7" />
      <path d="M6 50Q50 78 94 50" stroke="#2c4b57" strokeWidth="2.5" fill="none" />
      {BULBS.map(([x, y, c]) => (
        <g key={x}>
          <circle cx={x} cy={y + 8} r="9" fill={c} opacity=".22" />
          <rect x={x - 2.2} y={y} width="4.4" height="4" rx="1" fill="#2c4b57" />
          <circle cx={x} cy={y + 8} r="5" fill={c} />
        </g>
      ))}
    </svg>
  );
}

export function Speaker({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4z" />
      {muted ? <path d="m22 9-6 6M16 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
    </svg>
  );
}
