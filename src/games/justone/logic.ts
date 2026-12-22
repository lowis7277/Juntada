// Just One: el celu de la mesa muestra la palabra y lleva los puntos. Las pistas se escriben en papel.
import type { PlayerId, Result } from '../../core/types';
import { shuffle as mix } from '../../lib/util';
import { WORDS } from './words';

export const CARDS = 13;
export const PER_CARD = 5;
/** pick: el que adivina elige un número. word: los demás escriben. guess: adivina. result: qué pasó. */
export type Phase = 'setup' | 'pick' | 'word' | 'guess' | 'result' | 'done';
export type Out = 'ok' | 'pass' | 'bad';
export interface State {
  players: PlayerId[];
  phase: Phase;
  /** Cambia con cada acción: un doble toque no cuenta dos veces. */
  ti: number;
  /** Juegan 3: cada uno escribe dos pistas. */
  three: boolean;
  /** La primera es la de ahora. */
  deck: string[][];
  won: number;
  /** Número elegido, de 0 a 4. */
  n: number | null;
  /** Números que no servían porque alguien no conocía la palabra. */
  out: number[];
  last: Out | null;
  /** Cómo estaba antes de marcar el resultado, para poder corregirlo. */
  before: { deck: string[][]; won: number } | null;
}
export type Action =
  | { t: 'three'; on: boolean } | { t: 'start' }
  | { t: 'pick'; n: number; ti: number } | { t: 'other'; ti: number }
  | { t: 'compared'; ti: number } | { t: 'back'; ti: number }
  | { t: 'mark'; r: Out; ti: number } | { t: 'fix'; ti: number } | { t: 'next'; ti: number };

/** `used`: palabras que ya salieron en este celu. Se evitan mientras alcancen las demás. */
export function create(ids: PlayerId[], used: string[] = []): State {
  const need = CARDS * PER_CARD;
  const seen = new Set(used);
  const fresh = WORDS.filter((w) => !seen.has(w));
  const w = mix(fresh.length >= need ? fresh : WORDS).slice(0, need);
  return {
    players: ids, phase: 'setup', ti: 0, three: false, won: 0, n: null, out: [], last: null, before: null,
    deck: Array.from({ length: CARDS }, (_, i) => w.slice(i * PER_CARD, (i + 1) * PER_CARD)),
  };
}
export const wordOf = (st: State): string | null => (st.n === null ? null : st.deck[0]?.[st.n] ?? null);

export function act(st: State, _pid: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!ctx.isHost) return false;
  if ('ti' in a && a.ti !== st.ti) return false;
  switch (a.t) {
    case 'three': if (st.phase !== 'setup' || st.three === a.on) return false; st.three = a.on; break;
    case 'start': if (st.phase !== 'setup') return false; st.phase = 'pick'; break;
    case 'pick':
      if (st.phase !== 'pick' || !Number.isInteger(a.n) || a.n < 0 || a.n >= PER_CARD || st.out.includes(a.n)) return false;
      st.n = a.n; st.phase = 'word';
      break;
    case 'other':
      if (st.phase !== 'word' || st.out.length >= PER_CARD - 1) return false;
      st.out.push(st.n!); st.n = null; st.phase = 'pick';
      break;
    case 'compared': if (st.phase !== 'word') return false; st.phase = 'guess'; break;
    case 'back': if (st.phase !== 'guess') return false; st.phase = 'word'; break;
    case 'mark': {
      if (st.phase !== 'guess' || !['ok', 'pass', 'bad'].includes(a.r)) return false;
      st.before = { deck: st.deck, won: st.won };
      // Si se equivoca pierde también la carta siguiente; en la última, una de las ganadas.
      const lastCard = st.deck.length === 1;
      if (a.r === 'ok') st.won++;
      else if (a.r === 'bad' && lastCard) st.won = Math.max(0, st.won - 1);
      st.deck = st.deck.slice(a.r === 'bad' ? 2 : 1);
      st.last = a.r; st.phase = 'result';
      break;
    }
    case 'fix':
      if (st.phase !== 'result' || !st.before) return false;
      st.deck = st.before.deck; st.won = st.before.won; st.before = null; st.last = null; st.phase = 'guess';
      break;
    case 'next':
      if (st.phase !== 'result') return false;
      st.before = null; st.n = null; st.out = [];
      if (st.deck.length) { st.phase = 'pick'; st.last = null; } else st.phase = 'done';
      break;
    default: return false;
  }
  st.ti++;
  return true;
}

export interface View {
  phase: Phase; ti: number; three: boolean; won: number; left: number; n: number | null; out: number[]; last: Out | null;
  /** Solo la palabra elegida: nunca las otras cuatro. */
  word: string | null;
  /** Se equivocaron en la última carta: perdieron un punto en lugar de otra carta. */
  lostPoint: boolean;
  lostCard: boolean;
}
export function view(st: State): View {
  const b = st.before;
  return {
    phase: st.phase, ti: st.ti, three: st.three, won: st.won, left: st.deck.length, n: st.n, out: st.out, last: st.last,
    word: st.phase === 'result' && b ? b.deck[0][st.n!] : wordOf(st),
    lostPoint: !!b && st.won < b.won,
    lostCard: !!b && st.last === 'bad' && b.deck.length > 1,
  };
}
/** Es un solo equipo: los puntos los muestra la pantalla final. */
export const results = (st: State): Result[] => st.players.map((id) => ({ id, score: st.won }));
