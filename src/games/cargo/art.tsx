// Arte SVG original de Cargo de Conciencia: criaturas de ley, engendros, sombras y el bote.
import type { Kind, Size } from './content';

const W: Record<Size, number> = { s: 56, m: 74, l: 96 };

/** Una criatura destapada. Las de ley son peces; los engendros tienen ojos de más y tentáculos. */
export function Critter({ kind, size, w }: { kind: Kind; size: Size; w?: number }) {
  const ww = w ?? W[size];
  if (kind === 'f') {
    return (
      <svg className="critter" width={ww} height={Math.round(ww * 0.667)} viewBox="0 0 120 80" aria-hidden="true">
        <path d="M86 40C96 28 106 18 117 12C112 30 112 50 117 68C106 62 96 52 86 40Z" fill="var(--blue-d)" />
        <path d="M40 16C49 3 66 2 75 15C63 12 52 12 40 16Z" fill="var(--blue-d)" />
        <path d="M6 40C14 18 44 8 70 14C84 18 92 28 94 40C92 52 84 62 70 66C44 72 14 62 6 40Z" fill="var(--blue)" />
        <path d="M12 47C26 62 54 68 80 58C62 60 34 60 12 47Z" fill="#fff" opacity=".2" />
        <path d="M31 24C39 32 39 48 31 56" stroke="var(--blue-d)" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" />
        <circle cx="20" cy="35" r="7" fill="#fff" /><circle cx="18.6" cy="35.6" r="3.7" fill="#0b1c22" />
        <path d="M7 44q4 2.5 8 1" stroke="var(--blue-d)" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="critter" width={ww} height={Math.round(ww * 0.75)} viewBox="0 0 120 90" aria-hidden="true">
      <path d="M30 58q-6 18-16 22M46 62q-2 16-10 24M64 62q2 14 12 22M80 56q8 12 20 14" stroke="var(--foul-d)" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M90 36C100 24 108 14 117 10C113 28 113 44 117 60C106 54 98 46 90 36Z" fill="var(--foul-d)" />
      <path d="M8 38C12 14 46 4 72 10C88 14 96 26 96 38C96 52 84 62 66 64C40 68 12 60 8 38Z" fill="var(--foul)" />
      <path d="M28 14q4-8 10-2M46 9q4-8 10-1M64 10q6-7 10 1" stroke="var(--foul-d)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="30" r="7.5" fill="#fff6d8" /><circle cx="23" cy="31" r="3.6" fill="#1a1206" />
      <circle cx="42" cy="24" r="5" fill="#fff6d8" /><circle cx="43" cy="25" r="2.4" fill="#1a1206" />
      <circle cx="38" cy="42" r="4" fill="#fff6d8" /><circle cx="37" cy="42" r="2" fill="#1a1206" />
      <path d="M10 46q8 6 18 2" stroke="#1a1206" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M13 47l2 4 2-3 2 4 2-4 2 3" stroke="#fff6d8" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

/** La sombra que se ve antes de destapar: solo deja adivinar el tamaño. */
export function Shadow({ size, w }: { size: Size; w?: number }) {
  const ww = w ?? W[size];
  return (
    <svg className="critter shadow" width={ww} height={Math.round(ww * 0.667)} viewBox="0 0 120 80" aria-hidden="true">
      <path d="M86 40C96 28 106 18 117 12C112 30 112 50 117 68C106 62 96 52 86 40Z" />
      <path d="M6 40C14 18 44 8 70 14C84 18 92 28 94 40C92 52 84 62 70 66C44 72 14 62 6 40Z" />
    </svg>
  );
}

export function Boat({ h = 22 }: { h?: number }) {
  return (
    <svg width={Math.round(h * 1.6)} height={h} viewBox="0 0 48 30" aria-hidden="true">
      <path d="M22 2V20" stroke="var(--card)" strokeWidth="2" />
      <path d="M23 3L36 18H23Z" fill="var(--card)" />
      <path d="M2 20H46L40 29H8Z" fill="var(--gold)" />
    </svg>
  );
}

/** Ilustración para la tarjeta del juego en la sala. */
export function CargoArt() {
  return (
    <svg viewBox="0 0 360 180" aria-hidden="true">
      <defs>
        <linearGradient id="cg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c2733" /><stop offset="1" stopColor="#14404f" /></linearGradient>
        <linearGradient id="cg-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b3442" /><stop offset="1" stopColor="#020b10" /></linearGradient>
      </defs>
      <rect width="360" height="70" fill="url(#cg-sky)" />
      <circle cx="300" cy="30" r="14" fill="#f6f1e4" opacity=".85" />
      <rect y="70" width="360" height="110" fill="url(#cg-sea)" />
      <path d="M0 70q30-6 60 0t60 0 60 0 60 0 60 0 60 0" stroke="#4fb3e8" strokeWidth="2" fill="none" opacity=".5" />
      <g transform="translate(120 42)"><path d="M22 2V24" stroke="#f6f1e4" strokeWidth="2" /><path d="M23 3L38 22H23Z" fill="#f6f1e4" /><path d="M0 24H52L45 34H7Z" fill="#f5c451" /></g>
      <path d="M160 64Q190 80 205 150" stroke="#cfe3e6" strokeWidth="1.2" fill="none" />
      <g transform="translate(150 118) scale(.75)" opacity=".55">
        <path d="M8 38C12 14 46 4 72 10C88 14 96 26 96 38C96 52 84 62 66 64C40 68 12 60 8 38Z" fill="#5f9e62" />
        <circle cx="24" cy="30" r="7.5" fill="#fff6d8" /><circle cx="42" cy="24" r="5" fill="#fff6d8" /><circle cx="38" cy="42" r="4" fill="#fff6d8" />
      </g>
      <g transform="translate(40 100) scale(.4)" opacity=".7"><path d="M6 40C14 18 44 8 70 14C84 18 92 28 94 40C92 52 84 62 70 66C44 72 14 62 6 40Z" fill="#4fb3e8" /></g>
      <g transform="translate(270 140) scale(.6)" opacity=".35"><path d="M6 40C14 18 44 8 70 14C84 18 92 28 94 40C92 52 84 62 70 66C44 72 14 62 6 40Z" fill="#9dbcc0" /></g>
    </svg>
  );
}
