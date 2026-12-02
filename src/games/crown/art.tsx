// Arte original de Heavy is the Crown: corona, sellos, la escena del salón del trono y las cartas.
import { CARD } from './cards';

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

// ---------- cartas ----------
// Cada carta lleva un ícono según lo que hace. Las del rey son púrpura con marco dorado
// y las de los nobles verde azulado con marco plateado.

export type IconKind = 'coin' | 'dagger' | 'die' | 'eye' | 'shield' | 'scroll' | 'helm' | 'hourglass' | 'crown' | 'skull' | 'cards' | 'chain' | 'bomb' | 'mask';

export const CARD_ICON: Record<string, IconKind> = {
  aliado: 'coin', malaSangre: 'chain', donMendigo: 'coin', traicion: 'dagger', traicionRey: 'crown', consejoReal: 'scroll',
  derechoDivino: 'die', rencor: 'dagger', manoAmiga: 'cards', reflexion: 'hourglass', icaro: 'die', endeudado: 'chain',
  aislamiento: 'shield', coronador: 'crown', caballero: 'helm', ojoPorOjo: 'die', campeon: 'crown', bombaReal: 'bomb',
  explorador: 'hourglass', tratadoSombrio: 'coin', subRosa: 'eye', subsidios: 'coin', suprimir: 'die', diezmo: 'coin',
  desprotegido: 'die', furia: 'dagger', susurros: 'eye', dobleAgente: 'mask', selloFalso: 'mask', llamado: 'scroll',
  ratero: 'dagger', contrabando: 'coin', espia: 'eye', escudo: 'shield',
  pesteNegra: 'skull', dientePorDiente: 'dagger', hincar: 'crown', manoAmigaRey: 'cards', caballeroRey: 'helm', anclados: 'chain',
  canLeal: 'coin', reyLoco: 'skull', recaudador: 'coin', loroReal: 'coin', marea: 'chain', viboras: 'scroll',
  subRosaRey: 'eye', chivo: 'scroll', ojoRey: 'eye', cabalgamos: 'die', confesionario: 'eye', inquisicion: 'eye',
  censo: 'scroll', edicto: 'scroll', impuesto: 'coin', favorReal: 'coin', destierro: 'chain', cizana: 'mask',
  castigo: 'dagger', guardia: 'shield',
};

/** Ícono de una carta, dibujado en 40×40 con el color de tinta que se le pase. */
export function CardIcon({ kind, s = 28, c = '#f6f1e4' }: { kind: IconKind; s?: number; c?: string }) {
  const g = (() => {
    switch (kind) {
      case 'coin': return <><circle cx="16" cy="22" r="10" fill={c} /><circle cx="25" cy="17" r="10" fill={c} stroke="rgba(0,0,0,.35)" strokeWidth="1.5" /><text x="25" y="21.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="rgba(0,0,0,.45)">$</text></>;
      case 'dagger': return <g fill={c}><path d="M20 3L23.5 24H16.5Z" /><rect x="11" y="24" width="18" height="3.5" rx="1.7" /><rect x="18" y="27.5" width="4" height="7" rx="1.5" /><circle cx="20" cy="36.5" r="2.4" /></g>;
      case 'die': return <><rect x="7" y="7" width="26" height="26" rx="6" fill={c} /><g fill="rgba(0,0,0,.5)"><circle cx="14" cy="14" r="2.6" /><circle cx="20" cy="20" r="2.6" /><circle cx="26" cy="26" r="2.6" /></g></>;
      case 'eye': return <><path d="M3 20C10 9 30 9 37 20C30 31 10 31 3 20Z" fill={c} /><circle cx="20" cy="20" r="7" fill="rgba(0,0,0,.5)" /><circle cx="22" cy="18" r="2" fill={c} /></>;
      case 'shield': return <path d="M20 3L34 8V19C34 28 28 34 20 37C12 34 6 28 6 19V8Z" fill={c} stroke="rgba(0,0,0,.3)" strokeWidth="1.5" />;
      case 'scroll': return <g fill={c}><rect x="9" y="8" width="22" height="25" rx="2" /><circle cx="9" cy="8" r="3.5" /><circle cx="31" cy="33" r="3.5" /><g stroke="rgba(0,0,0,.4)" strokeWidth="2"><path d="M13 15H27M13 20H27M13 25H23" /></g></g>;
      case 'helm': return <g fill={c}><path d="M8 32V18C8 10 13 5 20 5C27 5 32 10 32 18V32Z" /><rect x="11" y="17" width="18" height="3.5" rx="1.5" fill="rgba(0,0,0,.5)" /><rect x="18.5" y="20" width="3" height="10" fill="rgba(0,0,0,.5)" /></g>;
      case 'hourglass': return <g fill={c}><rect x="9" y="4" width="22" height="4" rx="2" /><rect x="9" y="32" width="22" height="4" rx="2" /><path d="M12 8H28L21.5 20L28 32H12L18.5 20Z" /><path d="M15 31H25L20 25Z" fill="rgba(0,0,0,.35)" /></g>;
      case 'crown': return <g fill={c}><path d="M6 30L4 11L13 19L20 7L27 19L36 11L34 30Z" /><rect x="6" y="30" width="28" height="4" /></g>;
      case 'skull': return <g fill={c}><path d="M20 4C11 4 6 10 6 18C6 23 9 26 12 27V33H28V27C31 26 34 23 34 18C34 10 29 4 20 4Z" /><g fill="rgba(0,0,0,.55)"><circle cx="14.5" cy="18" r="4" /><circle cx="25.5" cy="18" r="4" /><path d="M20 22L22 26H18Z" /></g></g>;
      case 'cards': return <g><rect x="6" y="9" width="17" height="24" rx="3" fill={c} transform="rotate(-12 14 21)" /><rect x="17" y="7" width="17" height="24" rx="3" fill={c} stroke="rgba(0,0,0,.35)" strokeWidth="1.5" transform="rotate(10 25 19)" /></g>;
      case 'chain': return <g fill="none" stroke={c} strokeWidth="4"><rect x="4" y="13" width="18" height="12" rx="6" /><rect x="18" y="15" width="18" height="12" rx="6" /></g>;
      case 'bomb': return <g fill={c}><circle cx="18" cy="23" r="12" /><rect x="22" y="8" width="7" height="6" rx="1.5" transform="rotate(35 25 11)" /><path d="M29 8Q32 3 36 5" stroke={c} strokeWidth="2" fill="none" /></g>;
      case 'mask': return <g fill={c}><path d="M3 14C10 10 30 10 37 14C37 24 30 28 25 26L20 22L15 26C10 28 3 24 3 14Z" /><g fill="rgba(0,0,0,.55)"><ellipse cx="12.5" cy="17" rx="4" ry="2.6" /><ellipse cx="27.5" cy="17" rx="4" ry="2.6" /></g></g>;
    }
  })();
  return <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true">{g}</svg>;
}

/** Dorso de una carta (los caballeros boca abajo). */
export function KnightBack({ w = 14 }: { w?: number }) {
  return (
    <svg width={w} height={w * 1.4} viewBox="0 0 20 28" aria-hidden="true" className="kback">
      <rect x="1" y="1" width="18" height="26" rx="3" fill="#3a2160" stroke="#d6a93a" strokeWidth="1.4" />
      <rect x="3.5" y="3.5" width="13" height="21" rx="1.6" fill="none" stroke="#d6a93a" strokeWidth=".7" opacity=".7" />
      <path d="M6 17L5.4 10.5L8.2 13L10 9L11.8 13L14.6 10.5L14 17Z" fill="#f5c451" />
    </svg>
  );
}

export type CardSize = 'hand' | 'big' | 'small';

/** Etiquetas de cuándo se juega una carta. */
export function cardTags(id: string): string[] {
  const d = CARD[id];
  if (!d) return [];
  return [d.reaction && 'reacción', d.anytime && 'cuando quieras', d.knight && 'caballero', d.rounds && `ronda ${d.rounds.join('-')}`].filter(Boolean) as string[];
}

/** Una carta de Heavy is the Crown. Con onClick es un botón. */
export function CrownCard({ id, size = 'hand', selected, dim, ready, onClick, className = '' }: {
  id: string; size?: CardSize; selected?: boolean; dim?: boolean; ready?: boolean; onClick?: () => void; className?: string;
}) {
  const d = CARD[id];
  const cls = `cc ${d?.deck ?? 'noble'} cc-${size} ${selected ? 'sel' : ''} ${dim ? 'dim' : ''} ${ready ? 'ready' : ''} ${onClick ? 'tap' : ''} ${className}`;
  const body = !d ? <span className="cc-name">?</span> : (
    <>
      <span className="cc-head">
        <span className="cc-med"><CardIcon kind={CARD_ICON[id] ?? 'scroll'} s={size === 'big' ? 42 : size === 'small' ? 16 : 18} c="var(--cc-medink)" /></span>
        <span className="cc-name">{d.name}</span>
      </span>
      {size !== 'small' && <span className="cc-text"><span className="cc-tx">{d.text}</span></span>}
      {size !== 'small' && cardTags(id).length > 0 && <span className="cc-tags">{cardTags(id).map((t) => <i key={t}>{t}</i>)}</span>}
    </>
  );
  return onClick
    ? <button type="button" className={cls} onClick={onClick}>{body}</button>
    : <div className={cls}>{body}</div>;
}

/** Carta boca abajo en grande (un caballero que puede ser farol). */
export function CardBackBig() {
  return (
    <div className="cc king cc-big cc-back">
      <KnightBack w={90} />
      <span className="cc-text">Boca abajo. ¿Es un caballero de verdad?</span>
    </div>
  );
}
