// Hilt: batallas de cartas con fuerza y destino, para 3 a 6 jugadores.
// Corre en el celu del anfitrión y no depende de React. Reglas en docs/hilt.md.
import type { PlayerId, Result } from '../../core/types';
import { pick, shuffle } from '../../lib/util';

// ---------- cartas ----------
export type Color = 'rojo' | 'azul' | 'oro';
export const COLORS: Color[] = ['rojo', 'azul', 'oro'];
// Los ids quedan como estaban; se nombran por cómo se ven las fichas originales (rosa con flor, blanca con rueda, naranja con sol).
export const COLOR_NAME: Record<Color, string> = { rojo: 'rosas', azul: 'blancas', oro: 'naranjas' };
/** Para hablar de una ficha: "la ficha rosa". */
export const COLOR_ONE: Record<Color, string> = { rojo: 'rosa', azul: 'blanca', oro: 'naranja' };
export const CHIPS_PER_COLOR = 10;
export const HAND_SIZE = 10;
export const WIN_SAME = 3;

export type Kind = '1' | '2' | '3' | '4' | '5' | '6' | '10' | 'bait' | 'fury' | 'legend' | 'winter' | 'crows' | 'doves';
/** Una carta es "tipo.número", por ejemplo "bait.3". El Favor es la carta especial "favor". */
export type CardId = string;
export const FAVOR = 'favor';
export const kindOf = (id: CardId): Kind | 'favor' => id.split('.')[0] as Kind | 'favor';

const FORCE_KINDS = ['1', '2', '3', '4', '5', '6', '10'];
export const isForce = (id: CardId) => FORCE_KINDS.includes(kindOf(id));
/** Valor impreso: sirve para sumar y para el desempate de "carta más alta". */
export function printed(id: CardId): number {
  const k = kindOf(id);
  if (k === 'legend') return 10;
  if (k === FAVOR) return 1;
  return isForce(id) ? Number(k) : 0;
}

const COUNTS: [Kind, number][] = [
  ['1', 15], ['2', 8], ['3', 8], ['4', 8], ['5', 8], ['6', 8], ['10', 8],
  ['bait', 15], ['fury', 6], ['legend', 3], ['winter', 3], ['crows', 3], ['doves', 3],
];
/** 96 cartas (más el Favor, que va aparte: 97 en total). */
export const deck = (): CardId[] => COUNTS.flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${k}.${i}`));

/** Fuerza de una fila. Con Winter, cada carta de fuerza vale 1; Fury duplica solo la fuerza; Legend y Favor no se tocan. */
export function strength(row: readonly CardId[], winter: boolean): number {
  let force = 0, fury = false, extra = 0;
  for (const id of row) {
    const k = kindOf(id);
    if (isForce(id)) force += winter ? 1 : Number(k);
    else if (k === 'fury') fury = true;
    else if (k === 'legend') extra += 10;
    else if (k === FAVOR) extra += 1;
  }
  return force * (fury ? 2 : 1) + extra;
}

export type Chips = Record<Color, number>;
const noChips = (): Chips => ({ rojo: 0, azul: 0, oro: 0 });
export const chipTotal = (c: Chips) => c.rojo + c.azul + c.oro;
/** 3 fichas del mismo color o una de cada color. */
export const hasWon = (c: Chips) => COLORS.some((k) => c[k] >= WIN_SAME) || COLORS.every((k) => c[k] >= 1);

// ---------- estado ----------
export interface Battle {
  /** Cartas jugadas por cada uno, en orden. El que tiene el Favor lo trae como primera carta (vale 1, pero no cuenta como carta jugada). */
  rows: Record<PlayerId, CardId[]>;
  /** Winter en el centro de la mesa (no está en ninguna fila, pero cuenta como carta jugada por quien la bajó). */
  winter: { by: PlayerId; id: CardId } | null;
  passed: Record<PlayerId, boolean>;
  turn: PlayerId;
  result: null | { winner: PlayerId | null; why: 'pasaron' | 'crows' | 'doves'; totals: Record<PlayerId, number> };
}

export type Phase = 'pick' | 'battle' | 'after' | 'done';

export interface State {
  players: PlayerId[];
  /** Orden de la mesa, en sentido horario. */
  seats: PlayerId[];
  hands: Record<PlayerId, CardId[]>;
  chips: Record<PlayerId, Chips>;
  supply: Chips;
  favor: PlayerId;
  phase: Phase;
  chip: Color | null;
  battle: Battle | null;
  round: number;
  battleNo: number;
  /** Sube con cada cambio: una acción vieja o un doble toque no avanzan dos veces. */
  ti: number;
  log: { n: number; text: string }[];
  /** Para sonido y vibración: contador y tipo de lo último que pasó (todo público). */
  ev: { n: number; kind: 'play' | 'win' | 'doves' | 'crows' | 'round' | 'done'; by: PlayerId | null };
  /** La última carta que alguien bajó (es pública): para anunciarla y animarla. */
  last: { n: number; by: PlayerId; card: CardId } | null;
  done: boolean;
  winner: PlayerId | null;
}

export type Action =
  | { t: 'pick'; ti: number; color: Color }
  | { t: 'play'; ti: number; card: CardId; take?: CardId }
  | { t: 'pass'; ti: number; discard?: boolean }
  | { t: 'next'; ti: number };

// ---------- ayudas ----------
const nm = (p: PlayerId) => `{{${p}}}`;
function log(st: State, text: string) {
  st.log.push({ n: (st.log.at(-1)?.n ?? 0) + 1, text });
  if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
}
function event(st: State, kind: State['ev']['kind'], by: PlayerId | null) { st.ev = { n: st.ev.n + 1, kind, by }; }
const next = (st: State, p: PlayerId, k = 1) => st.seats[(st.seats.indexOf(p) + k) % st.seats.length];

function deal(st: State) {
  const d = shuffle(deck());
  let i = 0;
  for (const p of st.seats) {
    const n = HAND_SIZE + chipTotal(st.chips[p]);
    st.hands[p] = d.slice(i, i + n);
    i += n;
  }
}

export function totalsOf(st: State): Record<PlayerId, number> {
  const b = st.battle;
  if (b) return tableTotals({ seats: st.seats, favor: st.favor, rows: b.rows, winter: b.winter });
  return Object.fromEntries(st.seats.map((p) => [p, 0]));
}

// ---------- armado ----------
export function create(ids: PlayerId[]): State {
  const seats = shuffle(ids);
  const st: State = {
    players: ids.slice(), seats, hands: {}, chips: {}, supply: { rojo: CHIPS_PER_COLOR, azul: CHIPS_PER_COLOR, oro: CHIPS_PER_COLOR },
    favor: pick(seats), phase: 'pick', chip: null, battle: null, round: 1, battleNo: 0, ti: 0,
    log: [], ev: { n: 0, kind: 'round', by: null }, last: null, done: false, winner: null,
  };
  for (const p of seats) st.chips[p] = noChips();
  deal(st);
  log(st, `Se reparten las cartas. ${nm(st.favor)} arranca con el Favor.`);
  return st;
}

// ---------- batalla ----------
function startBattle(st: State) {
  const rows: Record<PlayerId, CardId[]> = {};
  const passed: Record<PlayerId, boolean> = {};
  for (const p of st.seats) { rows[p] = []; passed[p] = false; }
  rows[st.favor] = [FAVOR];
  st.battle = { rows, winter: null, passed, turn: next(st, st.favor), result: null };
  st.phase = 'battle';
  st.battleNo++;
  log(st, `Batalla ${st.battleNo}: ficha ${COLOR_ONE[st.chip!]}. Empieza ${nm(st.battle.turn)}.`);
  advance(st);
}

/** Salta a los que ya pasaron, hace pasar a los que no tienen cartas y cierra la batalla si pasaron todos. */
function advance(st: State) {
  const b = st.battle!;
  for (let guard = 0; guard < 200; guard++) {
    if (st.seats.every((p) => b.passed[p])) { endBattle(st, 'pasaron'); return; }
    if (!b.passed[b.turn]) {
      if (st.hands[b.turn].length > 0) return;
      b.passed[b.turn] = true;
      log(st, `${nm(b.turn)} pasa (sin cartas).`);
    }
    b.turn = next(st, b.turn);
  }
}

/** Lo público de una batalla que hace falta para saber quién va ganando (sirve en el anfitrión y en cada celu). */
export interface Table {
  seats: readonly PlayerId[];
  favor: PlayerId;
  rows: Record<PlayerId, CardId[]>;
  winter: { by: PlayerId; id: CardId } | null;
}

export function tableTotals(t: Table): Record<PlayerId, number> {
  return Object.fromEntries(t.seats.map((p) => [p, strength(t.rows[p] ?? [], !!t.winter)]));
}

/** Quién gana si la batalla terminara ahora. Fuerza más alta; empate: menos cartas, carta más alta y por último el orden desde el Favor. */
export function leader(t: Table): PlayerId {
  const totals = tableTotals(t);
  const top = Math.max(...t.seats.map((p) => totals[p]));
  let tied = t.seats.filter((p) => totals[p] === top);
  // Cuentan todas las cartas que bajaste de tu mano (también Winter, Fury, Legend, Bait y Crows).
  // El Favor no: no salió de tu mano.
  const played = (p: PlayerId) => (t.rows[p] ?? []).filter((c) => c !== FAVOR);
  const count = (p: PlayerId) => played(p).length + (t.winter?.by === p ? 1 : 0);
  if (tied.length > 1) {
    const fewest = Math.min(...tied.map(count));
    tied = tied.filter((p) => count(p) === fewest);
  }
  if (tied.length > 1) {
    const best = (p: PlayerId) => Math.max(0, ...played(p).map(printed));
    const high = Math.max(...tied.map(best));
    tied = tied.filter((p) => best(p) === high);
  }
  if (tied.length > 1) {
    const f = t.seats.indexOf(t.favor);
    for (let i = 0; i < t.seats.length; i++) { const p = t.seats[(f + i) % t.seats.length]; if (tied.includes(p)) return p; }
  }
  return tied[0];
}

export const decide = (st: State): PlayerId => leader({ seats: st.seats, favor: st.favor, rows: st.battle!.rows, winter: st.battle!.winter });

/** Qué pasaría si `p` jugara `card` ahora: fuerza de cada uno, quién quedaría ganando y si la batalla termina. */
export function preview(t: Table, p: PlayerId, card: CardId, take?: CardId): { totals: Record<PlayerId, number>; leader: PlayerId | null; ends: boolean } {
  const rows: Record<PlayerId, CardId[]> = Object.fromEntries(t.seats.map((q) => [q, (t.rows[q] ?? []).slice()]));
  let winter = t.winter;
  const k = kindOf(card);
  if (k === 'bait') { const i = take ? rows[p].indexOf(take) : -1; if (i >= 0) rows[p][i] = card; }
  else if (k === 'winter') winter = { by: p, id: card };
  else rows[p].push(card);
  const after: Table = { seats: t.seats, favor: t.favor, rows, winter };
  return { totals: tableTotals(after), leader: k === 'doves' ? null : leader(after), ends: k === 'crows' || k === 'doves' };
}

function endBattle(st: State, why: 'pasaron' | 'crows' | 'doves') {
  const b = st.battle!;
  const totals = totalsOf(st);
  const winner = why === 'doves' ? null : decide(st);
  b.result = { winner, why, totals };
  st.phase = 'after';
  if (!winner) {
    event(st, 'doves', null);
    log(st, 'Doves: nadie gana. La ficha y el Favor quedan como estaban.');
    return;
  }
  const color = st.chip!;
  st.chips[winner][color]++;
  st.supply[color]--;
  st.favor = winner;
  event(st, why === 'crows' ? 'crows' : 'win', winner);
  log(st, `${nm(winner)} gana la batalla (${totals[winner]}) y se lleva la ficha ${COLOR_ONE[color]}.`);
  if (hasWon(st.chips[winner])) {
    st.winner = winner; st.done = true; st.phase = 'done';
    event(st, 'done', winner);
    log(st, `¡${nm(winner)} gana el juego!`);
  }
}

// ---------- reglas de jugada ----------
export function playable(st: State, p: PlayerId, card: CardId): boolean {
  const b = st.battle;
  if (st.phase !== 'battle' || !b || b.turn !== p || !st.hands[p].includes(card)) return false;
  const k = kindOf(card);
  if (k === 'fury') return !b.rows[p].some((c) => kindOf(c) === 'fury');
  if (k === 'winter') return !b.winter;
  if (k === 'bait') return b.rows[p].some(isForce);
  return true;
}

// ---------- acciones ----------
export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!a || a.ti !== st.ti || st.done || !st.seats.includes(p)) return false;
  const ok = apply(st, p, a, ctx);
  if (ok) st.ti++;
  return ok;
}

function apply(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (a.t === 'pick') {
    if (st.phase !== 'pick' || p !== st.favor || !COLORS.includes(a.color) || st.supply[a.color] <= 0) return false;
    st.chip = a.color;
    startBattle(st);
    return true;
  }
  if (a.t === 'next') {
    if (st.phase !== 'after' || (p !== st.favor && !ctx.isHost)) return false;
    const why = st.battle!.result!.why;
    if (st.seats.filter((q) => st.hands[q].length > 0).length <= 1) {
      for (const q of st.seats) st.hands[q] = [];
      st.round++;
      deal(st);
      event(st, 'round', null);
      log(st, `Fin de la ronda: se baraja y se reparte de nuevo (ronda ${st.round}).`);
    }
    if (why === 'doves') startBattle(st);
    else { st.phase = 'pick'; st.chip = null; st.battle = null; }
    return true;
  }
  const b = st.battle;
  if (st.phase !== 'battle' || !b || b.turn !== p) return false;
  if (a.t === 'pass') {
    if (a.discard) {
      if (st.hands[p].some(isForce)) return false;
      const n = st.hands[p].length;
      st.hands[p] = [];
      log(st, `${nm(p)} pasa y descarta su mano (${n} ${n === 1 ? 'carta' : 'cartas'}).`);
    } else log(st, `${nm(p)} pasa.`);
    b.passed[p] = true;
    b.turn = next(st, p);
    advance(st);
    return true;
  }
  if (a.t === 'play') {
    if (!playable(st, p, a.card)) return false;
    const k = kindOf(a.card);
    if (k === 'bait' && !(a.take && b.rows[p].includes(a.take) && isForce(a.take))) return false;
    st.hands[p].splice(st.hands[p].indexOf(a.card), 1);
    st.last = { n: (st.last?.n ?? 0) + 1, by: p, card: a.card };
    if (k === 'bait') {
      // El Bait queda en la mesa, en el lugar de la carta que vuelve a la mano (vale 0, pero cuenta como carta jugada).
      b.rows[p][b.rows[p].indexOf(a.take!)] = a.card;
      st.hands[p].push(a.take!);
      log(st, `${nm(p)} juega Bait y recupera un ${kindOf(a.take!)}.`);
    } else if (k === 'winter') {
      b.winter = { by: p, id: a.card };
      log(st, `${nm(p)} juega Winter: todas las cartas de fuerza valen 1.`);
    } else if (k === 'crows') {
      log(st, `${nm(p)} juega Crows: la batalla termina ya.`);
      b.rows[p].push(a.card); // queda en la fila: cuenta como carta jugada
      endBattle(st, 'crows');
      return true;
    } else if (k === 'doves') {
      log(st, `${nm(p)} juega Doves: la batalla termina ya.`);
      b.rows[p].push(a.card);
      endBattle(st, 'doves');
      return true;
    } else {
      b.rows[p].push(a.card);
      log(st, `${nm(p)} juega ${k === 'fury' ? 'Fury' : k === 'legend' ? 'Legend' : k}.`);
    }
    event(st, 'play', p);
    b.turn = next(st, p);
    advance(st);
    return true;
  }
  return false;
}

/** Orden final: el ganador arriba; después, por fichas. */
export function results(st: State): Result[] {
  return st.players
    .map((id) => ({ id, score: chipTotal(st.chips[id]) + (st.winner === id ? 1 : 0) }))
    .sort((a, b) => b.score - a.score);
}

// ---------- vistas ----------
export interface View {
  ti: number;
  seats: PlayerId[];
  /** Tus cartas: lo único privado. */
  mine: CardId[];
  counts: Record<PlayerId, number>;
  chips: Record<PlayerId, Chips>;
  supply: Chips;
  favor: PlayerId;
  phase: Phase;
  chip: Color | null;
  battle: null | {
    rows: Record<PlayerId, CardId[]>;
    winter: Battle['winter'];
    passed: Record<PlayerId, boolean>;
    turn: PlayerId;
    totals: Record<PlayerId, number>;
    result: Battle['result'];
  };
  round: number;
  battleNo: number;
  done: boolean;
  winner: PlayerId | null;
  log: State['log'];
  ev: State['ev'];
  last: State['last'];
  can: { pick: Color[]; play: CardId[]; take: CardId[]; pass: boolean; discardPass: boolean; next: boolean };
}

export function view(st: State, p: PlayerId, ctx: { isHost: boolean }): View {
  const b = st.battle;
  const myTurn = st.phase === 'battle' && !!b && b.turn === p;
  return {
    ti: st.ti,
    seats: st.seats,
    mine: st.hands[p] ?? [],
    counts: Object.fromEntries(st.seats.map((q) => [q, st.hands[q].length])),
    chips: st.chips, supply: st.supply, favor: st.favor, phase: st.phase, chip: st.chip,
    battle: b ? { rows: b.rows, winter: b.winter, passed: b.passed, turn: b.turn, totals: totalsOf(st), result: b.result } : null,
    round: st.round, battleNo: st.battleNo, done: st.done, winner: st.winner,
    log: st.log.slice(-12), ev: st.ev, last: st.last ?? null,
    can: {
      pick: st.phase === 'pick' && p === st.favor ? COLORS.filter((c) => st.supply[c] > 0) : [],
      play: myTurn ? (st.hands[p] ?? []).filter((c) => playable(st, p, c)) : [],
      take: myTurn && b ? b.rows[p].filter(isForce) : [],
      pass: myTurn,
      discardPass: myTurn && !(st.hands[p] ?? []).some(isForce),
      next: st.phase === 'after' && (p === st.favor || ctx.isHost),
    },
  };
}
