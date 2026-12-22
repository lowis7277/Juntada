// Wavelength: uno ve dónde está el blanco entre dos extremos, da una pista hablada y los demás mueven la aguja.
import type { PlayerId, Result } from '../../core/types';
import { shuffle as mix } from '../../lib/util';
import { CARDS, type Card } from './cards';

export const ROUNDS = 7;
export const GOAL = 10;
/** Cuánto se puede alejar la aguja del centro (el dial va de 0 a 100) para sacar 4, 3 o 2. */
export const BANDS: [number, number][] = [[3.5, 4], [10, 3], [16.5, 2]];
export const bandOf = (dial: number, target: number) => BANDS.find(([d]) => Math.abs(dial - target) <= d)?.[1] ?? 0;

/** clue: uno mira el blanco y da la pista. guess: mueven la aguja. side: el otro equipo dice izquierda o derecha. */
export type Phase = 'setup' | 'clue' | 'guess' | 'side' | 'result' | 'done';
export type Side = 'left' | 'right';
export interface State {
  players: PlayerId[];
  phase: Phase;
  /** Cambia con cada acción: un doble toque no cuenta dos veces. */
  ti: number;
  /** Dos equipos, o todos juntos contra el puntaje. */
  teams: boolean;
  deck: Card[];
  card: Card;
  target: number;
  dial: number;
  side: Side | null;
  /** Juntos se usa solo el primero. */
  score: [number, number];
  turn: 0 | 1;
  /** Juntos: tarjetas que quedan, contando la de ahora. */
  left: number;
  round: number;
  /** Lo que sumó cada uno en la última. */
  gain: [number, number];
  /** Desempate: turnos jugados (0, 1 o 2), o null si no hay. */
  sudden: number | null;
  /** El mismo equipo juega otra vez (sacó 4 y sigue atrás). */
  again: boolean;
}
export type Action =
  | { t: 'mode'; teams: boolean } | { t: 'start' }
  | { t: 'swap'; ti: number } | { t: 'given'; ti: number } | { t: 'back'; ti: number }
  | { t: 'set'; dial: number; ti: number } | { t: 'side'; side: Side; ti: number } | { t: 'next'; ti: number };

export const keyOf = (c: Card) => c.join('|');

/** `used`: tarjetas que ya salieron en este celu. Van al fondo del mazo. */
export function create(ids: PlayerId[], used: string[] = []): State {
  const seen = new Set(used);
  const all = mix(CARDS);
  const deck = [...all.filter((c) => !seen.has(keyOf(c))), ...all.filter((c) => seen.has(keyOf(c)))];
  return {
    players: ids, phase: 'setup', ti: 0, teams: false, deck, card: deck[0], target: 50, dial: 50, side: null,
    score: [0, 0], turn: 0, left: ROUNDS, round: 0, gain: [0, 0], sudden: null, again: false,
  };
}

function draw(st: State) {
  if (!st.deck.length) st.deck = mix(CARDS);
  st.card = st.deck.shift()!;
}
function deal(st: State) {
  draw(st);
  st.target = 4 + Math.floor(Math.random() * 93);
  st.dial = 50; st.side = null; st.gain = [0, 0]; st.again = false;
  st.round++; st.phase = 'clue';
}
function score(st: State) {
  const b = bandOf(st.dial, st.target);
  if (!st.teams) {
    // Juntos, el centro vale 3 y además suma una tarjeta.
    st.gain = [Math.min(3, b), 0];
    if (b === 4) st.left++;
  } else {
    const other = st.turn === 0 ? 1 : 0;
    st.gain = [0, 0];
    st.gain[st.turn] = b;
    // El otro equipo no suma si le dieron al centro.
    if (b !== 4 && (st.target < st.dial ? 'left' : 'right') === st.side) st.gain[other] = 1;
    if (st.sudden !== null) st.sudden++;
  }
  st.score = [st.score[0] + st.gain[0], st.score[1] + st.gain[1]];
  st.again = st.teams && st.sudden === null && b === 4 && st.score[st.turn] < st.score[st.turn === 0 ? 1 : 0] && !over(st);
  st.phase = 'result';
}
/** ¿Con esto termina la partida? */
function over(st: State): boolean {
  if (!st.teams) return st.left <= 1;
  const [a, b] = st.score;
  if (a === b) return false;
  return st.sudden === null ? Math.max(a, b) >= GOAL : st.sudden === 2;
}

export function act(st: State, _pid: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!ctx.isHost) return false;
  if ('ti' in a && a.ti !== st.ti) return false;
  switch (a.t) {
    case 'mode': if (st.phase !== 'setup' || st.teams === a.teams) return false; st.teams = a.teams; break;
    // El equipo que arranca empieza en 0 y el otro en 1.
    case 'start': if (st.phase !== 'setup') return false; st.score = [0, st.teams ? 1 : 0]; deal(st); break;
    case 'swap': if (st.phase !== 'clue') return false; draw(st); break;
    case 'given': if (st.phase !== 'clue') return false; st.phase = 'guess'; break;
    case 'back':
      if (st.phase === 'guess') st.phase = 'clue'; else if (st.phase === 'side') st.phase = 'guess'; else return false;
      break;
    case 'set':
      if (st.phase !== 'guess' || !Number.isFinite(a.dial) || a.dial < 0 || a.dial > 100) return false;
      st.dial = a.dial;
      if (st.teams) st.phase = 'side'; else score(st);
      break;
    case 'side':
      if (st.phase !== 'side' || (a.side !== 'left' && a.side !== 'right')) return false;
      st.side = a.side; score(st);
      break;
    case 'next': {
      if (st.phase !== 'result') return false;
      if (over(st)) { st.phase = 'done'; break; }
      if (!st.teams) st.left--;
      else {
        const [x, y] = st.score;
        // Empate con 10 o más, o desempate que siguió igual: un turno más para cada uno.
        if (x === y && ((st.sudden === null && x >= GOAL) || st.sudden === 2)) st.sudden = 0;
        if (!st.again) st.turn = st.turn === 0 ? 1 : 0;
      }
      deal(st);
      break;
    }
    default: return false;
  }
  st.ti++;
  return true;
}

export interface View {
  phase: Phase; ti: number; teams: boolean; card: Card; dial: number; side: Side | null;
  /** Solo mientras lo mira el que da la pista, y al destaparlo. */
  target: number | null;
  score: [number, number]; turn: 0 | 1; left: number; round: number; gain: [number, number];
  sudden: boolean; again: boolean; last: boolean;
}
export function view(st: State): View {
  const res = st.phase === 'result';
  return {
    phase: st.phase, ti: st.ti, teams: st.teams, card: st.card, dial: st.dial, side: st.side,
    target: st.phase === 'clue' || res ? st.target : null,
    score: st.score, turn: st.turn, left: st.left, round: st.round, gain: st.gain,
    sudden: st.sudden !== null, again: st.again, last: res && over(st),
  };
}
/** Los puntos son de los equipos, no de los de la sala: los muestra la pantalla final. */
export const results = (st: State): Result[] => st.players.map((id) => ({ id, score: st.score[0] }));
