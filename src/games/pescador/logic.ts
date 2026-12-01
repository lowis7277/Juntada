// Reglas de El Pescador. Corren en el celu del anfitrión; no dependen de React ni del navegador.
import type { PlayerId, Result } from '../../core/types';
import { hash, pick, shuffle, store } from '../../lib/util';
import { CATS, PREGUNTAS, type Cat } from './preguntas';

export const LAPS = 2;

export interface Question { c: Cat; q: string; a: string }
export const Q: Record<string, Question> = {};
export const QIDS: string[] = [];
for (const [c, q, a] of PREGUNTAS) {
  const id = hash(q);
  if (Q[id]) continue;
  Q[id] = { c, q, a };
  QIDS.push(id);
}

export type EndType = 'red' | 'stop' | 'all' | 'skip';
export type Ev =
  | { n: number; type: 'round' | 'stop' | 'skip' | 'done' }
  | { n: number; type: 'catch'; x: PlayerId; color: 'red' | 'blue'; end?: boolean };

export interface Round {
  pesc: PlayerId;
  q: string;
  red: PlayerId;
  /** Orden en que responden los peces. */
  speak: PlayerId[];
  caught: PlayerId[];
  pot: number;
  phase: 'play' | 'reveal';
  result: { type: EndType; d: Record<PlayerId, number> } | null;
}

export interface State {
  players: PlayerId[];
  order: PlayerId[];
  ti: number;
  turns: number;
  scores: Record<PlayerId, number>;
  deck: string[];
  di: number;
  debug: boolean;
  ev: Ev;
  r: Round;
  done: boolean;
}

export type Action =
  | { t: 'catch'; x: PlayerId; ti: number }
  | { t: 'stop'; ti: number }
  | { t: 'skip'; ti: number }
  | { t: 'next'; ti: number };

export interface View {
  ti: number;
  turns: number;
  pesc: PlayerId;
  speak: PlayerId[];
  caught: PlayerId[];
  pot: number;
  phase: 'play' | 'reveal';
  scores: Record<PlayerId, number>;
  players: PlayerId[];
  ev: Ev;
  cat: string;
  question: string;
  done: boolean;
  /** Solo para los peces. */
  color?: 'red' | 'blue';
  /** Para los peces, y para todos en la revelación. */
  answer?: string;
  /** Solo en la revelación. */
  red?: PlayerId;
  result?: Round['result'];
  final?: Result[];
}

// ---------- mazo: no repetir preguntas entre partidas (se guarda en el celu del anfitrión) ----------
function newDeck(debug: boolean): string[] {
  let used = debug ? [] : store.get<string[]>('pesc.used', []);
  if (!Array.isArray(used)) used = [];
  let pool = QIDS.filter((id) => !used.includes(id));
  if (pool.length < 24) { store.set('pesc.used', []); pool = QIDS.slice(); }
  return shuffle(pool);
}
function markUsed(id: string, debug: boolean) {
  if (debug) return;
  const used = store.get<string[]>('pesc.used', []);
  if (Array.isArray(used) && !used.includes(id)) { used.push(id); store.set('pesc.used', used); }
}

function bump(st: State, ev: Omit<Extract<Ev, { type: 'catch' }>, 'n'> | { type: 'round' | 'stop' | 'skip' | 'done' }) {
  st.ev = { ...ev, n: st.ev.n + 1 } as Ev;
}

function newRound(st: State) {
  const pesc = st.order[st.ti % st.order.length];
  const fish = st.players.filter((id) => id !== pesc);
  const q = st.deck[st.di++ % st.deck.length];
  markUsed(q, st.debug);
  st.r = { pesc, q, red: pick(fish), speak: shuffle(fish), caught: [], pot: 0, phase: 'play', result: null };
  bump(st, { type: 'round' });
}

function endRound(st: State, type: Exclude<EndType, 'skip'>) {
  const r = st.r; const d: Record<PlayerId, number> = {};
  const survivors = r.speak.filter((id) => id !== r.red && !r.caught.includes(id));
  if (type === 'red') { d[r.red] = 1; survivors.forEach((id) => { d[id] = 1; }); }
  if (type === 'stop') { if (r.pot) d[r.pesc] = r.pot; survivors.forEach((id) => { d[id] = 1; }); }
  if (type === 'all' && r.pot) d[r.pesc] = r.pot;
  for (const id in d) st.scores[id] = (st.scores[id] ?? 0) + d[id];
  r.result = { type, d }; r.phase = 'reveal';
}

export function create(ids: PlayerId[], opts: { debug: boolean }): State {
  const st = {
    players: ids.slice(), order: shuffle(ids), ti: 0, turns: ids.length * LAPS, scores: {} as Record<PlayerId, number>,
    deck: newDeck(opts.debug), di: 0, debug: !!opts.debug, ev: { n: 0, type: 'round' } as Ev, done: false,
  } as State;
  ids.forEach((id) => { st.scores[id] = 0; });
  newRound(st);
  return st;
}

export function act(st: State, pid: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (st.done || !a || a.ti !== st.ti) return false; // a.ti evita dobles toques de una ronda vieja
  const r = st.r;
  if (r.phase === 'play') {
    if (a.t === 'catch' && pid === r.pesc) {
      const x = a.x;
      if (!r.speak.includes(x) || r.caught.includes(x)) return false;
      r.caught.push(x);
      if (x === r.red) { endRound(st, 'red'); bump(st, { type: 'catch', x, color: 'red', end: true }); return true; }
      r.pot++;
      const left = r.speak.filter((id) => !r.caught.includes(id));
      if (left.length === 1 && left[0] === r.red) { endRound(st, 'all'); bump(st, { type: 'catch', x, color: 'blue', end: true }); }
      else bump(st, { type: 'catch', x, color: 'blue' });
      return true;
    }
    if (a.t === 'stop' && pid === r.pesc) { endRound(st, 'stop'); bump(st, { type: 'stop' }); return true; }
    if (a.t === 'skip' && ctx.isHost) { r.result = { type: 'skip', d: {} }; r.phase = 'reveal'; bump(st, { type: 'skip' }); return true; }
    return false;
  }
  if (a.t === 'next' && (pid === r.pesc || ctx.isHost)) {
    st.ti++;
    if (st.ti >= st.turns) { st.done = true; bump(st, { type: 'done' }); } else newRound(st);
    return true;
  }
  return false;
}

export function results(st: State): Result[] {
  return st.players.map((id) => ({ id, score: st.scores[id] ?? 0 })).sort((a, b) => b.score - a.score);
}

/** Cada jugador recibe solo lo que puede ver: el pescador nunca recibe la respuesta ni quién es el rojo. */
export function view(st: State, pid: PlayerId): View {
  const r = st.r; const q = Q[r.q] ?? { c: 'g', q: '¿?', a: '¿?' };
  const v: View = {
    ti: st.ti, turns: st.turns, pesc: r.pesc, speak: r.speak, caught: r.caught, pot: r.pot, phase: r.phase,
    scores: st.scores, players: st.players, ev: st.ev, cat: CATS[q.c] ?? '', question: q.q, done: st.done,
  };
  if (pid !== r.pesc) { v.color = pid === r.red ? 'red' : 'blue'; v.answer = q.a; }
  if (r.phase === 'reveal') { v.answer = q.a; v.red = r.red; v.result = r.result; }
  if (st.done) v.final = results(st);
  return v;
}
