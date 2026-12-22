// Time's Up: los mismos personajes en tres rondas (hablando, una palabra, mímica). El celu es mazo, reloj y tanteador.
import { gameNow } from '../../core/clock';
import type { PlayerId, Result } from '../../core/types';
import { shuffle as mix } from '../../lib/util';
import { NAMES } from './names';

export const ROUNDS = 3;
export const SIZES = [20, 30, 40];
export const SECS = [30, 45, 60];
export const TEAMS = ['Verde', 'Naranja', 'Violeta', 'Celeste'] as const;
export const MAXLEN = 32;
export const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAXLEN);

let clock = () => gameNow();
export function __setClock(fn: () => number) { clock = fn; }

/** ready: qué se puede hacer en la ronda. play: corre el reloj. review: qué sacaron, y le toca al próximo. */
export type Phase = 'setup' | 'ready' | 'play' | 'review' | 'done';
export interface Got { name: string; ok: boolean }
export interface State {
  players: PlayerId[];
  phase: Phase;
  /** Cambia con cada acción: un doble toque no cuenta dos veces. */
  ti: number;
  teams: number;
  size: number;
  secs: number;
  /** Todos los de la partida, y los de reserva para cambiar uno que no conocen. */
  all: string[];
  rest: string[];
  /** Los que faltan en esta ronda, con el de ahora adelante. */
  deck: string[];
  /** Pasados en este turno: vuelven al mazo cuando termina. */
  aside: string[];
  got: Got[];
  /** El que tenían en la mano cuando sonó. Si lo dijeron justo, vale. */
  last: Got | null;
  round: number;
  turn: number;
  deadline: number;
  /** Puntos por equipo y ronda. */
  score: number[][];
  /** Los que ya salieron en este celu. */
  used: string[];
}
export type Action =
  | { t: 'set'; teams?: number; size?: number; secs?: number }
  | { t: 'start'; own?: string[] }
  | { t: 'go'; ti: number } | { t: 'got'; ti: number } | { t: 'pass'; ti: number } | { t: 'swap'; ti: number }
  | { t: 'fix'; i: number; ti: number } | { t: 'next'; ti: number };

/** Los propios sin estrenar entran primero; después los nuestros sin estrenar; al final, los que ya salieron. */
export function pool(own: string[], used: string[]): string[] {
  const seen = new Set(used), fresh = (n: string) => !seen.has(n);
  const extra = own.filter((n) => !NAMES.includes(n));
  return [...mix(extra.filter(fresh)), ...mix(NAMES.filter(fresh)), ...mix([...extra, ...NAMES].filter((n) => !fresh(n)))];
}

export function create(ids: PlayerId[], used: string[] = []): State {
  return {
    players: ids, phase: 'setup', ti: 0, teams: 2, size: 30, secs: 30, all: [], rest: [], deck: [], aside: [], got: [], last: null,
    round: 0, turn: 0, deadline: 0, score: [], used,
  };
}

function play(st: State) {
  st.got = []; st.last = null; st.aside = [];
  st.deadline = clock() + st.secs * 1000;
  st.phase = 'play';
}
/** Se termina el turno. `ring`: sonó el reloj con uno en la mano. */
function stop(st: State, ring: boolean) {
  st.last = ring && st.deck.length ? { name: st.deck.shift()!, ok: false } : null;
  st.phase = 'review';
}
/** Lo que quedaría en el mazo con lo marcado en el repaso. */
const back = (st: State) => [...st.deck, ...st.aside, ...st.got.filter((g) => !g.ok).map((g) => g.name), ...(st.last && !st.last.ok ? [st.last.name] : [])];
const won = (st: State) => st.got.filter((g) => g.ok).length + (st.last?.ok ? 1 : 0);

export function tick(st: State, now: number): boolean {
  if (st.phase !== 'play' || now < st.deadline) return false;
  stop(st, true); st.ti++;
  return true;
}

export function act(st: State, _pid: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!ctx.isHost) return false;
  if ('ti' in a && a.ti !== st.ti) return false;
  switch (a.t) {
    case 'set':
      if (st.phase !== 'setup') return false;
      if (a.teams !== undefined) { if (![2, 3, 4].includes(a.teams)) return false; st.teams = a.teams; }
      if (a.size !== undefined) { if (!SIZES.includes(a.size)) return false; st.size = a.size; }
      if (a.secs !== undefined) { if (!SECS.includes(a.secs)) return false; st.secs = a.secs; }
      break;
    case 'start': {
      if (st.phase !== 'setup') return false;
      const own = [...new Set((a.own ?? []).filter((n) => typeof n === 'string').map(clean).filter(Boolean))];
      const p = pool(own, st.used);
      st.all = p.slice(0, st.size); st.rest = p.slice(st.size); st.deck = mix(st.all);
      st.score = Array.from({ length: st.teams }, () => Array(ROUNDS).fill(0));
      st.round = 0; st.turn = 0; st.phase = 'ready';
      break;
    }
    case 'go': if (st.phase !== 'ready') return false; play(st); break;
    case 'got':
      if (st.phase !== 'play') return false;
      st.got.push({ name: st.deck.shift()!, ok: true });
      if (!st.deck.length) stop(st, false);
      break;
    // En la primera ronda no se puede pasar.
    case 'pass':
      if (st.phase !== 'play' || st.round === 0) return false;
      st.aside.push(st.deck.shift()!);
      if (!st.deck.length) stop(st, false);
      break;
    // Nadie está obligado a conocerlos a todos: en la primera se cambia por otro y sale de la partida.
    case 'swap': {
      if (st.phase !== 'play' || st.round !== 0 || !st.rest.length) return false;
      const n = st.rest.shift()!;
      st.all = [...st.all.filter((x) => x !== st.deck[0]), n]; st.deck[0] = n;
      break;
    }
    case 'fix': {
      if (st.phase !== 'review') return false;
      const g = a.i === -1 ? st.last : st.got[a.i];
      if (!g) return false;
      g.ok = !g.ok;
      break;
    }
    case 'next': {
      if (st.phase !== 'review') return false;
      st.score[st.turn][st.round] += won(st);
      const left = back(st);
      st.got = []; st.last = null; st.aside = [];
      st.turn = (st.turn + 1) % st.teams;
      if (left.length) { st.deck = mix(left); play(st); break; }
      if (st.round === ROUNDS - 1) { st.deck = []; st.phase = 'done'; break; }
      st.round++; st.deck = mix(st.all); st.phase = 'ready';
      break;
    }
    default: return false;
  }
  st.ti++;
  return true;
}

export interface View {
  phase: Phase; ti: number; teams: number; size: number; secs: number; round: number; turn: number; deadline: number;
  /** El personaje de ahora. */
  card: string | null;
  got: Got[];
  /** Si sonó con uno en la mano. El nombre no se dice: sigue en juego. */
  last: { ok: boolean } | null;
  /** Cuántos quedan en el mazo de la ronda. */
  left: number;
  /** Con lo marcado, la ronda se termina. */
  ends: boolean;
  score: number[][]; canSwap: boolean;
}
export function view(st: State): View {
  const rev = st.phase === 'review';
  return {
    phase: st.phase, ti: st.ti, teams: st.teams, size: st.size, secs: st.secs, round: st.round, turn: st.turn, deadline: st.deadline,
    card: st.phase === 'play' ? st.deck[0] : null, got: rev ? st.got : [], last: rev && st.last ? { ok: st.last.ok } : null,
    left: rev ? back(st).length : st.deck.length + st.aside.length, ends: rev && !back(st).length,
    score: st.score, canSwap: st.round === 0 && st.rest.length > 0,
  };
}
export const total = (s: number[]) => s.reduce((a, b) => a + b, 0);
/** Los puntos son de los equipos, no de los de la sala: los muestra la pantalla final. */
export const results = (st: State): Result[] => st.players.map((id) => ({ id, score: st.score[0] ? total(st.score[0]) : 0 }));
