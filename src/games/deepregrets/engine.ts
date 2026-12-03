// Deep Regrets: estado y reglas básicas (dados, Regrets, locura, mar, dificultad, puntaje).
// Corre en el celu del anfitrión y no depende de React ni del navegador.
import type { PlayerId, Result } from '../../core/types';
import {
  BUCKS_MAX, FACES, FISH, FISH_BY_ID, ITEMS, ITEM_BY_ID, MOUNTS, REGRET_COUNTS, TACKLE_COUNTS, madness,
  type Depth, type DieKind, type FishDef, type ItemKind, type Op,
} from './cards';

// ---------- azar (los tests lo reemplazan) ----------
let rng = () => Math.random();
export function __setRng(fn: () => number) { rng = fn; }
export const rand = () => rng();
export function rshuffle<T>(a: readonly T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export const rint = (n: number) => Math.floor(rng() * n);

// ---------- tipos ----------
export interface Die { id: string; kind: DieKind; v: number }
export interface Reg { uid: string; v: number }
/** Una carta (pez u objeto): uid único y id del catálogo. */
export interface Card { uid: string; id: string }
/** Un pez en el Mar. Lo que le dejó su habilidad al revelarse queda anotado en la carta. */
export interface SeaCard extends Card {
  up: boolean;
  /** Brittle Lung: hay que atraparlo con exactamente n dados. */
  exact?: number;
  /** Qué pasa si el que lo tiene en el anzuelo no lo atrapa. */
  miss?: 'right' | 'left' | 'shuffle' | 'discard';
  /** Dificultad distinta por el turno en que se reveló (Fugu…). */
  rd?: { v: number; turn: number };
}

export interface Pl {
  id: PlayerId;
  loc: 'sea' | 'port';
  depth: Depth;
  fresh: Die[];
  spent: Die[];
  bucks: number;
  regrets: Reg[];
  hand: Card[];
  /** Peces a la vista (Orca, Colossal Squid, Amulet…). */
  shown: Card[];
  mounted: (Card | null)[];
  /** El pez chico montado sobre la Cloche. */
  cloche: Card | null;
  /** Cañas, reeles y provisiones. */
  items: Card[];
  dinks: Card[];
  rod: string | null;
  reel: string | null;
  reelUsed: boolean;
  worms: boolean;
  lifeboat: boolean;
  passed: boolean;
  shops: string[];
  caught: number;
  /** Colossal Squid / Gloom Orphan: solo puede pescar en esta columna. */
  col: number | null;
}

/** Una opción de una pregunta. */
export interface Opt {
  k: string;
  label: string;
  sub?: string;
  /** Cómo dibujarla. */
  kind?: 'die' | 'reg' | 'player' | 'shoal' | 'fish' | 'item' | 'text';
  die?: Die;
  reg?: number;
  fish?: string;
  item?: string;
  pid?: PlayerId;
  shoal?: number;
}

/** Algo que la app le pregunta a un jugador. Solo lo ve ese jugador; los demás ven `pub`. */
export interface Ask {
  id: number;
  pid: PlayerId;
  title: string;
  text?: string;
  opts: Opt[];
  min: number;
  max: number;
  /** El orden en que se eligen importa (revelar en orden, ordenar cartas). */
  ordered?: boolean;
  /** Lo que ven los demás mientras esperan. */
  pub: string;
  /** Pregunta del Refresco (no frena la cola): tirar los dados o elegir cuáles quedan frescos. */
  mus?: 'roll' | 'keep';
  /** Para la pantalla: cartas que se muestran arriba de las opciones. */
  show?: string[];
  /** Tirar la moneda: el jugador la tira con un toque. */
  coin?: { h: string; t: string };
}

/** Un trabajo pendiente de la cola (una operación de una carta o un paso del día). */
export interface Job {
  op: Op | Internal;
  p: PlayerId;
  /** Pez que originó el trabajo (uid) y su cardumen. */
  fish?: string;
  s?: number;
  /** El pez se reveló al lanzar (ballenas, eventos, "si no lo atrapás"). */
  cast?: boolean;
  /** Nombre de la carta que lo originó (para explicar los avisos). */
  src?: string;
  /** Datos del paso en curso. */
  d?: Record<string, any>;
  ans?: string[];
}

/** Pasos internos del día y de la pesca (empiezan con $ para no chocar con las operaciones de las cartas). */
export type Internal = { k: `$${string}`; [x: string]: unknown };

export interface Hook {
  p: PlayerId;
  s: number;
  uid: string;
  /** El pez se reveló en este lanzamiento (para Lamprey y Remora). */
  fresh: boolean;
  red: number;
  to0: boolean;
}

export interface Note { n: number; text: string; fish?: string }

export type Phase = 'muster' | 'ring' | 'declare' | 'act' | 'done';

export interface State {
  seats: PlayerId[];
  P: Record<PlayerId, Pl>;
  day: number;
  first: number;
  phase: Phase;
  cur: PlayerId | null;
  /** Turnos que le quedan al último que no pasó (null: todavía no). */
  extra: number | null;
  turnNo: number;
  /** El jugador ya hizo su acción del turno (pesca, venta…). */
  acted: boolean;
  /** Ya espió con el Whispering Skull este turno. */
  skull: boolean;
  /** Mar: 9 cardúmenes (profundidad 1–3 × columna 0–2); el pez de arriba es el índice 0. */
  sea: SeaCard[][];
  grave: Card[][];
  regDeck: Reg[];
  regDisc: Reg[];
  decks: Record<'rod' | 'reel' | 'supply' | 'dink', Card[]>;
  bag: Die[];
  omen: Die | null;
  ring: PlayerId | null;
  plug: boolean;
  hook: Hook | null;
  queue: Job[];
  asks: Ask[];
  /** Estado del Refresco de cada jugador. */
  mus: Record<PlayerId, 'pick' | 'keep'>;
  /** El pescador de cada uno (el dibujo de su tablero), repartido al azar al empezar. */
  capt: Record<PlayerId, string>;
  /** Peces que cada uno conoce boca abajo (por uid) y lo que vio. */
  known: Record<PlayerId, string[]>;
  notes: Record<PlayerId, Note[]>;
  /** Contadores para que las acciones viejas o repetidas no hagan nada. */
  ti: number;
  seq: number;
  log: LogLine[];
  /** Carta o motivo que está obrando ahora (para explicar los avisos). No hace falta guardarlo. */
  src?: string | null;
  ev: { n: number; type: string; who?: PlayerId };
  /** Último tiro de moneda, para mostrarlo. */
  coin: { n: number; heads: boolean; who: PlayerId } | null;
  /** Tienda en curso (cartas que el jugador está mirando, secretas). */
  shopping: { p: PlayerId; cards: Card[] } | null;
  final: Final | null;
  /** Una ballena se reveló al lanzar: el turno sigue y se puede volver a pescar. */
  again: boolean;
  /** Contador para los ids de los dados. */
  uidN: number;
  debug: boolean;
}

export interface FinalLine {
  pid: PlayerId;
  regretValue: number;
  regretCards: number;
  lost: string[];
  hand: number;
  mounted: number;
  cloche: number;
  bucks: number;
  total: number;
}
export interface Final { lines: FinalLine[]; worst: PlayerId[]; reason: 'week' | 'empty' }

// ---------- utilidades ----------
export const fishDef = (c: Card | string): FishDef => FISH_BY_ID[typeof c === 'string' ? c : c.id];
export const itemDef = (c: Card | string) => ITEM_BY_ID[typeof c === 'string' ? c : c.id];
/** Nombre de un jugador en el registro: la pantalla lo reemplaza por el nombre real. */
export const nm = (p: PlayerId) => `{{${p}}}`;
export const shoalIdx = (d: number, c: number) => (d - 1) * 3 + c;
export const shoalDepth = (s: number) => (Math.floor(s / 3) + 1) as Depth;
export const shoalCol = (s: number) => s % 3;
const ROMAN = ['I', 'II', 'III'];
export const shoalName = (s: number) => `${ROMAN[Math.floor(s / 3)]}·${(s % 3) + 1}`;

/** Una línea del registro público: qué pasó, por qué y qué carta se ve en el aviso. */
export interface LogLine { n: number; text: string; why?: string; fish?: string; item?: string; who?: PlayerId }
export function log(st: State, text: string, x: { why?: string; fish?: string; item?: string; who?: PlayerId } = {}) {
  const why = x.why ?? (st.src && !text.includes(st.src) ? `Por ${st.src}.` : undefined);
  const line: LogLine = { n: (st.log.at(-1)?.n ?? 0) + 1, text };
  if (why) line.why = why;
  if (x.fish) line.fish = x.fish;
  if (x.item) line.item = x.item;
  if (x.who) line.who = x.who;
  st.log.push(line);
  if (st.log.length > 60) st.log.splice(0, st.log.length - 60);
}
export function bump(st: State, type: string, who?: PlayerId) { st.ev = { n: st.ev.n + 1, type, who }; }
export function note(st: State, p: PlayerId, text: string, fish?: string) {
  const list = st.notes[p];
  list.push({ n: (list.at(-1)?.n ?? 0) + 1, text, fish });
  if (list.length > 20) list.splice(0, list.length - 20);
}
export function know(st: State, p: PlayerId, uid: string) { if (!st.known[p].includes(uid)) st.known[p].push(uid); }

/** Orden de turno desde el primer jugador. */
export function order(st: State): PlayerId[] {
  return st.seats.slice(st.first).concat(st.seats.slice(0, st.first));
}
/** El de la izquierda es el siguiente en sentido horario; el de la derecha, el anterior. */
export function neighbor(st: State, p: PlayerId, side: 'left' | 'right'): PlayerId {
  const i = st.seats.indexOf(p), n = st.seats.length;
  return st.seats[(i + (side === 'left' ? 1 : n - 1)) % n];
}

// ---------- dados ----------
export function newDie(st: { uidN: number }, kind: DieKind): Die { return { id: `d${++st.uidN}`, kind, v: FACES[kind][0] }; }
export function roll(d: Die): Die { d.v = FACES[d.kind][rint(4)]; return d; }
export const maxFace = (d: Die) => Math.max(...FACES[d.kind]);
/** Siguiente valor más alto de sus caras (null si ya está en el máximo). */
export function nextFace(d: Die): number | null {
  const up = FACES[d.kind].filter((v) => v > d.v);
  return up.length ? Math.min(...up) : null;
}
export const maxDice = (st: State, p: PlayerId) => madness(st.P[p].regrets.length).maxDice;
/** Un dado gastado: los de equipo vuelven a la bolsa; los de jugador (y el Omen) a la reserva de gastados. */
export function spend(st: State, p: PlayerId, ids: string[]) {
  const P = st.P[p];
  for (const id of ids) {
    const i = P.fresh.findIndex((d) => d.id === id);
    if (i < 0) continue;
    const [d] = P.fresh.splice(i, 1);
    if (d.kind === 'player' || d.kind === 'omen') P.spent.push(d);
    else st.bag.push(d);
  }
}
/** Pone un dado recién tirado en frescos si hay lugar; si no, en gastados. */
export function addRolled(st: State, p: PlayerId, d: Die) {
  const P = st.P[p];
  if (P.fresh.length < maxDice(st, p)) P.fresh.push(d); else P.spent.push(d);
}
export const freshSum = (P: Pl) => P.fresh.reduce((a, d) => a + d.v, 0);

// ---------- Regrets ----------
export const regretValue = (P: Pl) => P.regrets.reduce((a, r) => a + r.v, 0) + (P.lifeboat ? 0 : 10);
/** Saca un Regret del mazo (si se acabó, se mezcla el descarte). null si no queda ninguno. */
export function takeRegret(st: State): Reg | null {
  if (!st.regDeck.length && st.regDisc.length) {
    st.regDeck = rshuffle(st.regDisc);
    st.regDisc = [];
    log(st, 'Se mezcló el descarte de Regrets.');
  }
  return st.regDeck.pop() ?? null;
}
export function discardRegret(st: State, p: PlayerId, uid: string) {
  const P = st.P[p];
  const i = P.regrets.findIndex((r) => r.uid === uid);
  if (i < 0) return;
  st.regDisc.push(P.regrets.splice(i, 1)[0]);
}
/** Cuántos Regrets de más roba (Parasitic Larvae y Gloom Orphan a la vista). */
export const extraRegrets = (P: Pl) => P.shown.filter((c) => fishDef(c).display === 'larvae' || fishDef(c).display === 'gloom').length;

// ---------- objetos ----------
export function drawCard(st: State, deck: 'rod' | 'reel' | 'supply' | 'dink'): Card | null { return st.decks[deck].shift() ?? null; }
/** Objetos y Dinks usados vuelven abajo de su mazo. */
export function bottom(st: State, c: Card) {
  const def = itemDef(c);
  st.decks[def.kind === 'dink' ? 'dink' : def.kind].push(c);
}
export const deckOf = (k: ItemKind): 'rod' | 'reel' | 'supply' | 'dink' => k;
export function ownsItem(P: Pl, uid: string): Card | undefined { return P.items.find((c) => c.uid === uid) ?? P.dinks.find((c) => c.uid === uid); }
export function removeItem(st: State, p: PlayerId, uid: string): Card | null {
  const P = st.P[p];
  for (const list of [P.items, P.dinks]) {
    const i = list.findIndex((c) => c.uid === uid);
    if (i >= 0) {
      const [c] = list.splice(i, 1);
      if (P.rod === uid) P.rod = null;
      if (P.reel === uid) P.reel = null;
      return c;
    }
  }
  return null;
}
export const equipped = (P: Pl, kind: 'rod' | 'reel') => {
  const uid = kind === 'rod' ? P.rod : P.reel;
  return uid ? P.items.find((c) => c.uid === uid) ?? null : null;
};
export const hasSpecial = (P: Pl, sp: string) => [equipped(P, 'rod'), equipped(P, 'reel')].some((c) => c && itemDef(c).special === sp);

// ---------- mar ----------
export const seaEmpty = (st: State) => st.sea.every((s) => s.length === 0);
export function toGrave(st: State, c: Card) {
  const def = fishDef(c);
  st.grave[def.depth - 1].push({ uid: c.uid, id: c.id });
}
/** Saca el pez de arriba de un cardumen y lo descarta. */
export function discardTop(st: State, s: number): SeaCard | null {
  const c = st.sea[s].shift();
  if (!c) return null;
  if (c.id !== 'plug') toGrave(st, c);
  return c;
}
/** Busca un pez del Mar por uid. */
export function findSea(st: State, uid: string): { s: number; i: number } | null {
  for (let s = 0; s < 9; s++) {
    const i = st.sea[s].findIndex((c) => c.uid === uid);
    if (i >= 0) return { s, i };
  }
  return null;
}

// ---------- dificultad ----------
export interface Cost { diff: number; exact: number | null; mustPay: boolean }
/** Lo que cuesta atrapar el pez de arriba del cardumen s para el jugador p (con caña, Orca, Dinks…). */
export function costOf(st: State, p: PlayerId, sc: SeaCard): Cost {
  const def = fishDef(sc);
  const P = st.P[p];
  const hook = st.hook && st.hook.uid === sc.uid ? st.hook : null;
  let diff = sc.rd && sc.rd.turn === st.turnNo ? sc.rd.v : def.diff ?? 0;
  if (def.perHand) diff += P.hand.length;
  const rod = equipped(P, 'rod');
  const m = rod ? itemDef(rod).rod : undefined;
  if (m) {
    const applies = m.all || m.first ? (!m.first || P.caught === 0) : m.size ? def.size === m.size : m.foul !== undefined ? def.foul === m.foul : false;
    if (applies) diff -= m.n;
  }
  for (const c of P.shown) {
    const d = fishDef(c).display;
    if (d === 'orca' && def.foul === true) diff -= 1;
    if (d === 'eversquid' && def.foul === false) diff -= 1;
  }
  if (hook) { diff -= hook.red; if (hook.to0) diff = 0; }
  return { diff: Math.max(0, diff), exact: sc.exact ?? def.exact ?? null, mustPay: !!def.mustPay };
}
/** ¿Alcanzan estos dados para pagar? */
export function canPay(cost: Cost, dice: Die[]): boolean {
  if (cost.exact !== null && (cost.diff > 0 || cost.mustPay)) {
    if (dice.length !== cost.exact) return false;
  } else if (cost.diff === 0) return dice.length === 0;
  return dice.reduce((a, d) => a + d.v, 0) >= cost.diff;
}
/** ¿Se atrapa sin gastar dados? */
export const isFree = (cost: Cost) => cost.diff === 0 && !(cost.exact !== null && cost.mustPay);

// ---------- valor y puntaje ----------
export function fishValue(st: State, p: PlayerId, c: Card | string): number {
  const def = fishDef(c);
  if (def.value === null) return 0;
  const m = madness(st.P[p].regrets.length);
  return Math.max(0, def.value + (def.foul ? m.foul : m.fair));
}
export const sellable = (c: Card) => fishDef(c).value !== null;

export function finalScores(st: State, reason: Final['reason']): Final {
  const vals = st.seats.map((p) => regretValue(st.P[p]));
  const top = Math.max(...vals);
  const worst = st.seats.filter((p) => regretValue(st.P[p]) === top);
  const lines: FinalLine[] = st.seats.map((p) => {
    const P = st.P[p];
    const lost: string[] = [];
    const mountedScore = (i: number) => (P.mounted[i] ? fishValue(st, p, P.mounted[i]!) * MOUNTS[i] : 0);
    const slots = [0, 1, 2].filter((i) => P.mounted[i]);
    let dropped = -1;
    if (worst.includes(p) && slots.length) {
      const sorted = slots.slice().sort((a, b) => mountedScore(a) - mountedScore(b));
      dropped = st.seats.length === 2 ? sorted[0] : sorted[sorted.length - 1];
      lost.push(P.mounted[dropped]!.id);
    }
    const mounted = slots.filter((i) => i !== dropped).reduce((a, i) => a + mountedScore(i), 0);
    let cloche = 0;
    if (P.cloche) {
      if (worst.includes(p)) lost.push(P.cloche.id);
      else cloche = fishValue(st, p, P.cloche) * 2;
    }
    const hand = P.hand.concat(P.shown).reduce((a, c) => a + fishValue(st, p, c), 0);
    const bucks = Math.floor(P.bucks / 2);
    return { pid: p, regretValue: regretValue(P), regretCards: P.regrets.length, lost, hand, mounted, cloche, bucks, total: hand + mounted + cloche + bucks };
  });
  lines.sort((a, b) => b.total - a.total || a.regretValue - b.regretValue || a.regretCards - b.regretCards);
  return { lines, worst, reason };
}

export function results(st: State): Result[] {
  const f = st.final ?? finalScores(st, 'week');
  return f.lines.map((l) => ({ id: l.pid, score: l.total }));
}

// ---------- preparación ----------
export function create(ids: PlayerId[], opts: { debug: boolean } = { debug: false }): State {
  const ids0 = { uidN: 0 };
  let u = 0;
  const uid = (p: string) => `${p}${++u}`;
  const seats = rshuffle(ids);
  // Regrets: 10 por jugador sacados al azar del mazo completo.
  const allRegs: number[] = REGRET_COUNTS.flatMap((n, v) => Array(n).fill(v));
  const regDeck = rshuffle(allRegs).slice(0, 10 * ids.length).map((v) => ({ uid: uid('r'), v }));
  const sea: SeaCard[][] = [];
  for (const d of [1, 2, 3] as Depth[]) {
    const fish = rshuffle(FISH.filter((f) => f.depth === d)).map((f) => ({ uid: uid('f'), id: f.id, up: false }));
    for (let c = 0; c < 3; c++) sea.push(fish.slice(c * 13, c * 13 + 13));
  }
  const deck = (k: ItemKind) => rshuffle(ITEMS.filter((i) => i.kind === k)).map((i) => ({ uid: uid('i'), id: i.id }));
  const bag: Die[] = [];
  for (const k of ['teal', 'green', 'orange'] as const) for (let i = 0; i < TACKLE_COUNTS[k]; i++) bag.push(newDie(ids0, k));
  const P: Record<PlayerId, Pl> = {};
  for (const p of seats) {
    P[p] = {
      id: p, loc: 'sea', depth: 1, fresh: [], spent: [newDie(ids0, 'player'), newDie(ids0, 'player'), newDie(ids0, 'player')], bucks: 0,
      regrets: [], hand: [], shown: [], mounted: [null, null, null], cloche: null, items: [], dinks: [],
      rod: null, reel: null, reelUsed: false, worms: true, lifeboat: true, passed: false, shops: [], caught: 0, col: null,
    };
  }
  return {
    seats, P, day: 1, first: 0, phase: 'muster', cur: null, extra: null, turnNo: 0, acted: false, skull: false,
    sea, grave: [[], [], []], regDeck, regDisc: [],
    decks: { rod: deck('rod'), reel: deck('reel'), supply: deck('supply'), dink: deck('dink') },
    bag, omen: { id: 'omen', kind: 'omen', v: 1 }, ring: null, plug: false, hook: null,
    queue: [], asks: [], mus: {}, capt: {},
    known: Object.fromEntries(seats.map((p) => [p, []])), notes: Object.fromEntries(seats.map((p) => [p, []])),
    ti: 0, seq: 0, log: [], ev: { n: 0, type: 'start' }, coin: null, shopping: null, final: null, again: false, uidN: ids0.uidN, debug: opts.debug,
  };
}

export { BUCKS_MAX, MOUNTS };
