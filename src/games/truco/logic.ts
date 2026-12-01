// Truco argentino, sin flor, para 2, 4 o 6 jugadores (mano a mano, parejas o tríos).
// Corre en el celu del anfitrión y no depende de React.
import type { PlayerId, Result } from '../../core/types';
import { shuffle } from '../../lib/util';

// ---------- cartas ----------
export type Suit = 'espada' | 'basto' | 'oro' | 'copa';
export const SUITS: Suit[] = ['espada', 'basto', 'oro', 'copa'];
export const NUMS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
/** Una carta es "número-palo", por ejemplo "1-espada". */
export type CardId = string;
export const cardOf = (c: CardId) => { const [n, s] = c.split('-'); return { n: Number(n), s: s as Suit }; };
export const deck = (): CardId[] => SUITS.flatMap((s) => NUMS.map((n) => `${n}-${s}`));

/** Jerarquía del truco: más alto, mejor. */
export function rank(c: CardId): number {
  const { n, s } = cardOf(c);
  if (n === 1 && s === 'espada') return 14;
  if (n === 1 && s === 'basto') return 13;
  if (n === 7 && s === 'espada') return 12;
  if (n === 7 && s === 'oro') return 11;
  if (n === 3) return 10;
  if (n === 2) return 9;
  if (n === 1) return 8;
  if (n === 12) return 7;
  if (n === 11) return 6;
  if (n === 10) return 5;
  if (n === 7) return 4;
  return n - 3; // 6 → 3, 5 → 2, 4 → 1
}

/** Envido de tres cartas: dos del mismo palo suman 20 + sus valores (las figuras valen 0); si no, la más alta. */
export function envidoOf(cards: CardId[]): number {
  const v = (c: CardId) => { const n = cardOf(c).n; return n <= 7 ? n : 0; };
  let best = Math.max(...cards.map(v));
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
    if (cardOf(cards[i]).s === cardOf(cards[j]).s) best = Math.max(best, 20 + v(cards[i]) + v(cards[j]));
  }
  return best;
}

// ---------- estado ----------
export type Team = 0 | 1;
export type EnvCall = 'E' | 'R' | 'F';
export const ENV_NAME: Record<EnvCall, string> = { E: 'Envido', R: 'Real envido', F: 'Falta envido' };
export const TRUCO_NAME: Record<number, string> = { 2: 'Truco', 3: 'Retruco', 4: 'Vale cuatro' };

export interface Hand {
  dealt: Record<PlayerId, CardId[]>;
  cards: Record<PlayerId, CardId[]>;
  /** Cartas jugadas en cada baza, en orden. */
  bazas: { pid: PlayerId; card: CardId }[][];
  /** Resultado de cada baza terminada. */
  winners: (Team | 'parda')[];
  turn: PlayerId;
  mano: PlayerId;
  /** Puntos en juego por el truco (1 si nadie cantó). */
  truco: number;
  /** El equipo que hizo el último canto de truco aceptado (el otro es el que puede subir). */
  trucoBy: Team | null;
  trucoPending: { level: 2 | 3 | 4; by: PlayerId } | null;
  envido: { chain: EnvCall[]; by: PlayerId | null; done: boolean; pending: boolean; result: { winner: Team; points: number; values: Record<PlayerId, number> | null; accepted: boolean } | null };
  over: { winner: Team; points: number; why: string } | null;
}

export interface State {
  players: PlayerId[];
  /** Orden de la mesa: así se juega (los compañeros quedan intercalados). */
  seats: PlayerId[];
  team: Record<PlayerId, Team>;
  target: 0 | 15 | 30;
  score: [number, number];
  dealer: number;
  hand: Hand | null;
  handNo: number;
  log: { n: number; text: string }[];
  /** Último canto, para mostrarlo en grande. */
  shout: { n: number; by: PlayerId; text: string } | null;
  done: boolean;
  winner: Team | null;
}

export type Action =
  | { t: 'target'; v: 15 | 30 }
  | { t: 'play'; card: CardId }
  | { t: 'truco' }
  | { t: 'envido'; k: EnvCall }
  | { t: 'answer'; v: 'quiero' | 'noquiero' }
  | { t: 'mazo' }
  | { t: 'next' };

// ---------- ayudas ----------
const nm = (p: PlayerId) => `{{${p}}}`;
function log(st: State, text: string) {
  st.log.push({ n: (st.log.at(-1)?.n ?? 0) + 1, text });
  if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
}
function shout(st: State, by: PlayerId, text: string) { st.shout = { n: (st.shout?.n ?? 0) + 1, by, text }; log(st, `${nm(by)}: «${text}»`); }
const next = (st: State, p: PlayerId, k = 1) => st.seats[(st.seats.indexOf(p) + k) % st.seats.length];
const other = (t: Team): Team => (t === 0 ? 1 : 0);
export const teamName = (t: Team) => (t === 0 ? 'Equipo A' : 'Equipo B');

/** Orden desde la mano: sirve para desempatar (gana el más cercano a la mano). */
function fromMano(st: State, h: Hand): PlayerId[] { return Array.from({ length: st.seats.length }, (_, i) => next(st, h.mano, i)); }

// ---------- armado ----------
export function create(ids: PlayerId[]): State {
  // Los compañeros se sientan intercalados: A B A B…
  const order = shuffle(ids);
  const team: Record<PlayerId, Team> = {};
  order.forEach((p, i) => { team[p] = (i % 2) as Team; });
  return { players: ids.slice(), seats: order, team, target: 0, score: [0, 0], dealer: 0, hand: null, handNo: 0, log: [], shout: null, done: false, winner: null };
}

function deal(st: State) {
  st.handNo++;
  const d = shuffle(deck());
  const dealt: Record<PlayerId, CardId[]> = {};
  st.seats.forEach((p) => { dealt[p] = d.splice(0, 3); });
  const mano = next(st, st.seats[st.dealer]);
  st.hand = {
    dealt, cards: Object.fromEntries(st.seats.map((p) => [p, dealt[p].slice()])),
    bazas: [[]], winners: [], turn: mano, mano,
    truco: 1, trucoBy: null, trucoPending: null,
    envido: { chain: [], by: null, done: false, pending: false, result: null },
    over: null,
  };
  log(st, `— Mano ${st.handNo}. Reparte ${nm(st.seats[st.dealer])}; es mano ${nm(mano)}. —`);
}

function addPoints(st: State, t: Team, n: number, why: string) {
  st.score[t] = Math.min(st.target, st.score[t] + n);
  log(st, `${teamName(t)} suma ${n} (${why}).`);
  if (st.score[t] >= st.target) { st.done = true; st.winner = t; log(st, `🏆 ¡${teamName(t)} llegó a ${st.target} y gana la partida!`); }
}

function endHand(st: State, winner: Team, points: number, why: string) {
  const h = st.hand!;
  h.over = { winner, points, why };
  addPoints(st, winner, points, why);
}

// ---------- bazas ----------
/** ¿Ya se sabe quién gana la mano por las bazas? */
export function decide(w: (Team | 'parda')[], manoTeam: Team): Team | null {
  const [a, b, c] = w;
  if (w.length < 2) return null;
  if (a === 'parda') {
    if (b !== 'parda') return b;
    if (w.length < 3) return null;
    return c === 'parda' ? manoTeam : c;
  }
  if (b === 'parda') return a;
  if (a === b) return a;
  if (w.length < 3) return null;
  return c === 'parda' ? a : c;
}

function closeBaza(st: State) {
  const h = st.hand!;
  const plays = h.bazas[h.bazas.length - 1];
  const top = Math.max(...plays.map((x) => rank(x.card)));
  const best = plays.filter((x) => rank(x.card) === top);
  const teams = new Set(best.map((x) => st.team[x.pid]));
  const res: Team | 'parda' = teams.size > 1 ? 'parda' : st.team[best[0].pid];
  h.winners.push(res);
  // Sale el que ganó la baza; si fue parda, el más cercano a la mano entre los que empardaron.
  const order = fromMano(st, h);
  const leader = res === 'parda' ? order.find((p) => best.some((x) => x.pid === p))! : best.sort((x, y) => order.indexOf(x.pid) - order.indexOf(y.pid))[0].pid;
  log(st, res === 'parda' ? `Baza ${h.winners.length}: parda.` : `Baza ${h.winners.length}: la gana ${nm(leader)} (${teamName(res)}).`);
  const win = decide(h.winners, st.team[h.mano]);
  if (win !== null) { endHand(st, win, h.truco, h.truco > 1 ? `${TRUCO_NAME[h.truco]} querido` : 'la mano'); return; }
  h.bazas.push([]);
  h.turn = leader;
}

// ---------- quién puede qué ----------
const handOn = (st: State) => !!st.hand && !st.hand.over && !st.done;
/** ¿Se puede cantar envido? Solo en la primera baza, antes de jugar tu carta, y si el truco no se aceptó. */
export function canEnvido(st: State, p: PlayerId): EnvCall[] {
  const h = st.hand; if (!handOn(st) || !h) return [];
  if (h.envido.done || h.envido.pending || h.bazas.length > 1 || h.truco > 1) return [];
  const played = h.bazas[0].some((x) => x.pid === p);
  if (played) return [];
  const myTurn = h.turn === p && !h.trucoPending;
  // "El envido está primero": se puede contestar un truco con envido.
  const answeringTruco = !!h.trucoPending && h.trucoPending.level === 2 && st.team[h.trucoPending.by] !== st.team[p];
  return myTurn || answeringTruco ? ['E', 'R', 'F'] : [];
}
/** Siguientes cantos posibles de envido estando uno pendiente. */
function envidoRaises(chain: EnvCall[]): EnvCall[] {
  const last = chain.at(-1);
  if (last === 'F') return [];
  if (last === 'R') return ['F'];
  const es = chain.filter((x) => x === 'E').length;
  return es >= 2 ? ['R', 'F'] : ['E', 'R', 'F'];
}
/** Próximo nivel de truco que puede cantar p (null si no puede). */
export function canTruco(st: State, p: PlayerId): 2 | 3 | 4 | null {
  const h = st.hand; if (!handOn(st) || !h || h.envido.pending) return null;
  const myTeam = st.team[p];
  if (h.trucoPending) {
    // Contestar subiendo: solo el equipo al que le cantaron.
    if (st.team[h.trucoPending.by] === myTeam) return null;
    return h.trucoPending.level < 4 ? ((h.trucoPending.level + 1) as 3 | 4) : null;
  }
  if (h.turn !== p) return null;
  if (h.trucoBy === myTeam) return null; // el que cantó último no puede volver a subir
  return h.truco < 4 ? (Math.max(2, h.truco + 1) as 2 | 3 | 4) : null;
}
/** ¿p tiene que contestar algo? */
export function mustAnswer(st: State, p: PlayerId): 'envido' | 'truco' | null {
  const h = st.hand; if (!handOn(st) || !h) return null;
  if (h.envido.pending) return st.team[h.envido.by!] !== st.team[p] ? 'envido' : null;
  if (h.trucoPending) return st.team[h.trucoPending.by] !== st.team[p] ? 'truco' : null;
  return null;
}

function faltaPoints(st: State) { return st.target - Math.max(st.score[0], st.score[1]); }
function envidoValue(st: State, chain: EnvCall[]): number {
  if (chain.includes('F')) return faltaPoints(st);
  return chain.reduce((s, c) => s + (c === 'E' ? 2 : 3), 0);
}

function resolveEnvido(st: State, accepted: boolean) {
  const h = st.hand!;
  const callerTeam = st.team[h.envido.by!];
  h.envido.pending = false; h.envido.done = true;
  if (!accepted) {
    const pts = Math.max(1, envidoValue(st, h.envido.chain.slice(0, -1)));
    h.envido.result = { winner: callerTeam, points: pts, values: null, accepted: false };
    addPoints(st, callerTeam, pts, `${h.envido.chain.map((c) => ENV_NAME[c]).join(' + ')} no querido`);
    return;
  }
  const values = Object.fromEntries(st.seats.map((p) => [p, envidoOf(h.dealt[p])]));
  const order = fromMano(st, h);
  let best = order[0];
  for (const p of order) if (values[p] > values[best]) best = p;
  const winner = st.team[best];
  const pts = envidoValue(st, h.envido.chain);
  h.envido.result = { winner, points: pts, values, accepted: true };
  log(st, `Envido: ${order.map((p) => `${nm(p)} ${values[p]}`).join(', ')}.`);
  addPoints(st, winner, pts, `envido de ${values[best]}`);
}

// ---------- acciones ----------
export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!a || !st.players.includes(p)) return false;
  if (a.t === 'target') {
    if (st.target || !ctx.isHost || (a.v !== 15 && a.v !== 30)) return false;
    st.target = a.v;
    log(st, `Se juega a ${a.v}.`);
    deal(st);
    return true;
  }
  if (a.t === 'next') {
    if (st.done || !st.hand?.over) return false;
    st.dealer = (st.dealer + 1) % st.seats.length;
    deal(st);
    return true;
  }
  const h = st.hand; if (!handOn(st) || !h) return false;
  const myTeam = st.team[p];

  if (a.t === 'answer') {
    const what = mustAnswer(st, p); if (!what) return false;
    if (what === 'envido') {
      log(st, `${nm(p)}: «${a.v === 'quiero' ? 'Quiero' : 'No quiero'}».`);
      resolveEnvido(st, a.v === 'quiero');
      return true;
    }
    const tp = h.trucoPending!;
    if (a.v === 'quiero') {
      shout(st, p, 'Quiero');
      h.truco = tp.level; h.trucoBy = st.team[tp.by]; h.trucoPending = null;
    } else {
      shout(st, p, 'No quiero');
      h.trucoPending = null;
      endHand(st, st.team[tp.by], tp.level - 1, `${TRUCO_NAME[tp.level]} no querido`);
    }
    return true;
  }
  if (a.t === 'truco') {
    const lvl = canTruco(st, p); if (!lvl) return false;
    // Subir contestando cuenta como "quiero" lo anterior.
    if (h.trucoPending) { h.truco = h.trucoPending.level; h.trucoBy = st.team[h.trucoPending.by]; }
    h.trucoPending = { level: lvl, by: p };
    shout(st, p, lvl === 2 ? '¡Truco!' : lvl === 3 ? '¡Quiero retruco!' : '¡Quiero vale cuatro!');
    return true;
  }
  if (a.t === 'envido') {
    if (h.envido.pending) {
      // Subir el envido contestando.
      if (mustAnswer(st, p) !== 'envido' || !envidoRaises(h.envido.chain).includes(a.k)) return false;
    } else if (!canEnvido(st, p).includes(a.k)) return false;
    h.envido.chain.push(a.k); h.envido.by = p; h.envido.pending = true;
    shout(st, p, a.k === 'E' ? '¡Envido!' : a.k === 'R' ? '¡Real envido!' : '¡Falta envido!');
    return true;
  }
  if (a.t === 'mazo') {
    if (h.trucoPending || h.envido.pending) return false;
    shout(st, p, 'Me voy al mazo');
    endHand(st, other(myTeam), h.truco, 'se fueron al mazo');
    return true;
  }
  if (a.t === 'play') {
    if (h.turn !== p || h.trucoPending || h.envido.pending) return false;
    const i = h.cards[p].indexOf(a.card); if (i < 0) return false;
    h.cards[p].splice(i, 1);
    const baza = h.bazas[h.bazas.length - 1];
    baza.push({ pid: p, card: a.card });
    if (baza.length === st.seats.length) closeBaza(st);
    else h.turn = next(st, p);
    return true;
  }
  return false;
}

export function results(st: State): Result[] {
  return st.players.map((id) => ({ id, score: st.score[st.team[id]] })).sort((a, b) => b.score - a.score);
}

// ---------- vistas ----------
export interface View {
  seats: PlayerId[];
  team: Record<PlayerId, Team>;
  myTeam: Team;
  target: number;
  score: [number, number];
  dealer: PlayerId;
  handNo: number;
  done: boolean;
  winner: Team | null;
  hand: null | {
    mine: CardId[];
    counts: Record<PlayerId, number>;
    bazas: Hand['bazas'];
    winners: Hand['winners'];
    turn: PlayerId;
    mano: PlayerId;
    truco: number;
    trucoPending: Hand['trucoPending'];
    envido: { chain: EnvCall[]; by: PlayerId | null; done: boolean; pending: boolean; result: Hand['envido']['result'] };
    over: Hand['over'];
    myEnvido: number;
  };
  can: { play: boolean; truco: 2 | 3 | 4 | null; envido: EnvCall[]; answer: 'envido' | 'truco' | null; envidoRaise: EnvCall[]; mazo: boolean; next: boolean; target: boolean };
  log: State['log'];
  shout: State['shout'];
}

export function view(st: State, p: PlayerId, ctx: { isHost: boolean }): View {
  const h = st.hand;
  const answer = mustAnswer(st, p);
  return {
    seats: st.seats, team: st.team, myTeam: st.team[p], target: st.target, score: st.score,
    dealer: st.seats[st.dealer], handNo: st.handNo, done: st.done, winner: st.winner,
    hand: h ? {
      mine: h.cards[p] ?? [], counts: Object.fromEntries(st.seats.map((q) => [q, h.cards[q].length])),
      bazas: h.bazas, winners: h.winners, turn: h.turn, mano: h.mano, truco: h.truco, trucoPending: h.trucoPending,
      envido: h.envido, over: h.over, myEnvido: envidoOf(h.dealt[p] ?? []),
    } : null,
    can: {
      play: !!h && handOn(st) && h.turn === p && !h.trucoPending && !h.envido.pending,
      truco: canTruco(st, p),
      envido: canEnvido(st, p),
      answer,
      envidoRaise: answer === 'envido' && h ? envidoRaises(h.envido.chain) : [],
      mazo: !!h && handOn(st) && !h.trucoPending && !h.envido.pending,
      next: !!h?.over && !st.done,
      target: !st.target && ctx.isHost,
    },
    log: st.log.slice(-12),
    shout: st.shout,
  };
}
