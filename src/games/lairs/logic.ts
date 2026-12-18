// LAIRS: reglas, acciones y vistas. Sin React ni navegador.
// Cada uno construye un laberinto secreto y explora el del otro. La app hace de "Builder":
// describe lo que descubrís y dibuja tu mapa sola.
import type { PlayerId, Result } from '../../core/types';
import { bestTreasures, canLeave, DIE, HAZ, monsterPoints, TREASURE_BY_ID, TREASURES, type Deeds } from './cards';
import {
  CELLS, cellName, checkLair, dirTo, DIR_NAME, emptyLair, FEAT_COUNT, isHazard, open, randomLair, WALLS_MAX, wallsOf,
  type Check, type Dir, type Feat, type Lair,
} from './lair';

export type Col = 'w' | 'y' | 'g';
export type Pool = Record<Col, number>;
export type Bin = 'fresh' | 'cons' | 'spent';
export interface Cubes { fresh: Pool; spent: Pool; fat: Pool; cons: Pool }
export interface Pick { b: Bin; c: Col }

export interface Built extends Lair { ready: boolean; gone: boolean[]; dmg: (number | null)[] }
export interface Explorer {
  pos: number | null;
  known: boolean[];
  /** Piezas ubicadas (sin conocer la casilla). */
  located: (Feat | null)[];
  cubes: Cubes;
  chests: number; monsters: number; traps: number;
  hand: string[];
  /** 0: no salió; 1: salió primero; 2: salió segundo. */
  exited: 0 | 1 | 2;
}
export type Mode = null | { k: 'hustle'; left: number } | { k: 'peer'; cell: number; must: boolean } | { k: 'fight' };
export type Ask =
  | { k: 'fatigue'; who: PlayerId; n: number; fresh: boolean; why: string }
  | { k: 'take'; who: PlayerId }
  | { k: 'locate'; who: PlayerId; for: PlayerId }
  | { k: 'first'; who: PlayerId };
export interface Roll { n: number; who: PlayerId; dice: number[]; sum: number; target: number; ok: boolean; what: 'blob' | 'pit' }
export interface LogLine { t: string; n: number }
export interface FinalLine { pid: PlayerId; total: number; treasures: number; up: string[]; down: string[]; each: Record<string, number>; monsters: number; exit: number; exited: 0 | 1 | 2 }

export interface State {
  debug: boolean;
  seats: PlayerId[];
  phase: 'build' | 'explore' | 'done';
  ti: number;
  /** Laberinto que construyó cada uno. */
  L: Record<PlayerId, Built>;
  /** Cómo va cada uno explorando el laberinto del otro. */
  X: Record<PlayerId, Explorer>;
  firstReady: PlayerId | null;
  cur: PlayerId | null;
  turnNo: number;
  mode: Mode;
  ask: Ask | null;
  /** El que tiene el último turno (porque el otro ya salió). */
  finalFor: PlayerId | null;
  deck: string[];
  display: string[];
  discard: string[];
  roll: Roll | null;
  log: LogLine[];
  ev: { n: number; k: string; who?: PlayerId; cell?: number };
  final: FinalLine[] | null;
}

const COLS: Col[] = ['w', 'y', 'g'];
const zero = (): Pool => ({ w: 0, y: 0, g: 0 });
export const total = (p: Pool) => p.w + p.y + p.g;
export const COL_NAME: Record<Col, [string, string]> = { w: ['blanco', 'blancos'], y: ['amarillo', 'amarillos'], g: ['verde', 'verdes'] };
export const poolText = (p: Pool) => COLS.filter((c) => p[c]).map((c) => `${p[c]} ${COL_NAME[c][p[c] === 1 ? 0 : 1]}`).join(' y ') || 'ningún cubo';

export const other = (st: State, p: PlayerId) => st.seats.find((x) => x !== p)!;
export const nm = (p: PlayerId) => `{{${p}}}`;
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function log(st: State, t: string) { st.log.unshift({ t, n: (st.log[0]?.n ?? 0) + 1 }); if (st.log.length > 80) st.log.length = 80; }
function bump(st: State, k: string, who?: PlayerId, cell?: number) { st.ev = { n: st.ev.n + 1, k, who, cell }; }

const newExplorer = (): Explorer => ({
  pos: null, known: Array(CELLS).fill(false), located: Array(CELLS).fill(null),
  cubes: { fresh: zero(), spent: { w: 4, y: 1, g: 1 }, fat: zero(), cons: zero() },
  chests: 0, monsters: 0, traps: 0, hand: [], exited: 0,
});
const newBuilt = (l: Lair = emptyLair()): Built => ({ ...l, walls: [...l.walls], feat: [...l.feat], ready: false, gone: Array(CELLS).fill(false), dmg: Array(CELLS).fill(null) });

export function create(ids: PlayerId[], opts: { debug: boolean }): State {
  const seats = ids.slice(0, 2);
  const deck = shuffle(TREASURES.map((t) => t.id));
  return {
    debug: opts.debug, seats, phase: 'build', ti: 1,
    L: Object.fromEntries(seats.map((p) => [p, newBuilt()])),
    X: Object.fromEntries(seats.map((p) => [p, newExplorer()])),
    firstReady: null, cur: null, turnNo: 0, mode: null, ask: null, finalFor: null,
    deck, display: deck.splice(0, 3), discard: [], roll: null,
    log: [{ t: 'Cada uno arma su laberinto en secreto.', n: 1 }], ev: { n: 0, k: 'start' }, final: null,
  };
}

// ---------- utilidades del explorador ----------
/** El laberinto que explora p (el que armó el otro). */
export const lairFor = (st: State, p: PlayerId) => st.L[other(st, p)];
/** La pieza que sigue en una casilla (las que se sacaron ya no están). */
const featAt = (L: Built, i: number) => (L.gone[i] ? null : L.feat[i]);
const hazardHere = (st: State, p: PlayerId): 'blob' | 'pit' | null => { const X = st.X[p]; const L = lairFor(st, p); return X.pos !== null && isHazard(featAt(L, X.pos)) ? (featAt(L, X.pos) as 'blob' | 'pit') : null; };

function learn(st: State, p: PlayerId, i: number) { const X = st.X[p]; X.known[i] = true; X.located[i] = null; }

/** Cómo se puede pagar un costo con los cubos Frescos (sin repetir combinaciones). */
export type Cost = { any: number } | { col: Col };
export const COSTS: Record<'creep' | 'hustle' | 'peer' | 'back' | 'orb', Cost[]> = {
  creep: [{ any: 1 }], hustle: [{ any: 2 }, { col: 'y' }], peer: [{ any: 2 }, { col: 'g' }], back: [{ col: 'y' }], orb: [{ col: 'g' }],
};
export function payOptions(fresh: Pool, costs: Cost[]): Pool[] {
  const out: Pool[] = [];
  const add = (p: Pool) => { if (!out.some((q) => q.w === p.w && q.y === p.y && q.g === p.g)) out.push(p); };
  for (const c of costs) {
    if ('col' in c) { if (fresh[c.col] >= 1) add({ ...zero(), [c.col]: 1 }); continue; }
    const n = c.any;
    for (let w = 0; w <= Math.min(n, fresh.w); w++) for (let y = 0; y <= Math.min(n - w, fresh.y); y++) {
      const g = n - w - y;
      if (g >= 0 && g <= fresh.g) add({ w, y, g });
    }
  }
  return out;
}
const samePool = (a: Pool, b: Pool) => a.w === b.w && a.y === b.y && a.g === b.g;
function pay(st: State, p: PlayerId, costs: Cost[], pool: unknown): boolean {
  const X = st.X[p];
  if (!pool || typeof pool !== 'object') return false;
  const q = { w: Number((pool as Pool).w) || 0, y: Number((pool as Pool).y) || 0, g: Number((pool as Pool).g) || 0 };
  if (!payOptions(X.cubes.fresh, costs).some((o) => samePool(o, q))) return false;
  for (const c of COLS) { X.cubes.fresh[c] -= q[c]; X.cubes.spent[c] += q[c]; }
  return true;
}

/** Las formas de cansar cubos para una penalidad (cada una es una lista de cubos). */
export function fatigueOptions(cubes: Cubes, n: number, fresh: boolean): Pick[][] {
  const slots: Pick[] = [];
  for (const b of ['fresh', 'cons', 'spent'] as Bin[]) for (const c of COLS) for (let k = 0; k < cubes[b][c]; k++) slots.push({ b, c });
  const freshSlots = slots.filter((s) => s.b !== 'spent');
  const need = Math.min(n, slots.length);
  const needFresh = fresh ? Math.min(n, freshSlots.length) : 0;
  const out: Pick[][] = [];
  const keyOf = (ps: Pick[]) => ps.map((x) => x.b + x.c).sort().join(',');
  const seen = new Set<string>();
  const rec = (i: number, cur: Pick[]) => {
    if (cur.length === need) {
      if (cur.filter((x) => x.b !== 'spent').length < needFresh) return;
      const k = keyOf(cur); if (!seen.has(k)) { seen.add(k); out.push(cur.slice()); }
      return;
    }
    for (let j = i; j < slots.length; j++) { cur.push(slots[j]); rec(j + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}

function strike(st: State, p: PlayerId, what: 'blob' | 'pit') {
  const n = 2, fresh = what === 'pit';
  const why = `${HAZ[what].name}: ${HAZ[what].strike.toLowerCase()}`;
  const opts = fatigueOptions(st.X[p].cubes, n, fresh);
  if (opts.length <= 1) { applyFatigue(st, p, opts[0] ?? []); return; }
  st.ask = { k: 'fatigue', who: p, n, fresh, why };
}
function applyFatigue(st: State, p: PlayerId, picks: Pick[]) {
  const C = st.X[p].cubes;
  for (const x of picks) { C[x.b][x.c]--; C.fat[x.c]++; }
  if (picks.length) { log(st, `${nm(p)} cansa ${picks.length === 1 ? 'un cubo' : `${picks.length} cubos`}.`); bump(st, 'fatigue', p); }
}

/** Entrar a una casilla. Devuelve si la casilla no estaba vacía (frena el Correr y el Retroceder). */
function enter(st: State, p: PlayerId, i: number): boolean {
  const X = st.X[p]; const L = lairFor(st, p);
  const was = X.known[i];
  if (!was) learn(st, p, i);
  X.pos = i;
  const f = featAt(L, i);
  bump(st, 'move', p, i);
  if (isHazard(f)) {
    if (!was) { log(st, `${nm(p)} cae en ${f === 'blob' ? 'un Blob hambriento' : 'un Foso engrasado'} en ${cellName(i)} y recibe el golpe.`); bump(st, 'strike', p, i); strike(st, p, f as 'blob' | 'pit'); }
    else { log(st, `${nm(p)} entra al ${f === 'blob' ? 'Blob' : 'Foso'} conocido de ${cellName(i)}: hay que ${f === 'blob' ? 'pelear' : 'desarmarlo'} ya.`); st.mode = { k: 'fight' }; }
  } else if (f === 'chest') log(st, `${nm(p)} encuentra un Cofre en ${cellName(i)}.`);
  else if (f === 'exit') log(st, `${nm(p)} encuentra la Salida en ${cellName(i)}.`);
  return f !== null;
}

function startTurn(st: State, p: PlayerId) {
  st.cur = p; st.turnNo++; st.mode = null; st.roll = null;
  const C = st.X[p].cubes;
  for (const c of COLS) { C.fresh[c] += C.spent[c]; C.spent[c] = C.fat[c]; C.fat[c] = 0; }
  const X = st.X[p];
  if (X.pos === null) {
    const L = lairFor(st, p);
    const s = L.feat.indexOf('start');
    learn(st, p, s); X.pos = s;
    log(st, `${nm(p)} arranca en ${cellName(s)}.`);
  }
  log(st, `Le toca a ${nm(p)}.`);
  bump(st, 'turn', p);
}
function endTurn(st: State) {
  const p = st.cur!;
  st.mode = null;
  if (st.finalFor === p) { finish(st); return; }
  const o = other(st, p);
  if (st.X[o].exited) { finish(st); return; }
  startTurn(st, o);
}
function autoEnd(st: State) {
  if (st.phase !== 'explore' || st.ask || st.mode) return;
  const C = st.X[st.cur!].cubes;
  if (!total(C.fresh) && !total(C.cons)) { log(st, `${nm(st.cur!)} se queda sin cubos.`); endTurn(st); }
}

function deeds(st: State, p: PlayerId): Deeds {
  const X = st.X[p];
  return { chests: X.chests, monsters: X.monsters, traps: X.traps, exitedFirst: X.exited === 1, allKnown: X.known.every(Boolean) };
}
export function scoreOf(st: State, p: PlayerId): FinalLine {
  const X = st.X[p];
  const b = bestTreasures(X.hand, deeds(st, p));
  const monsters = monsterPoints(X.monsters);
  const exit = X.exited === 1 ? 4 : X.exited === 2 ? 2 : 0;
  return { pid: p, total: b.total + monsters + exit, treasures: b.total, up: b.up, down: b.down, each: b.each, monsters, exit, exited: X.exited };
}
function finish(st: State) {
  st.phase = 'done'; st.cur = null; st.mode = null; st.ask = null;
  st.final = st.seats.map((p) => scoreOf(st, p)).sort((a, b) => b.total - a.total || (a.exited === 1 ? -1 : b.exited === 1 ? 1 : 0));
  log(st, 'Termina la partida.');
  bump(st, 'done');
}

function drawTreasure(st: State): string | null {
  if (!st.deck.length && st.discard.length) { st.deck = shuffle(st.discard); st.discard = []; }
  return st.deck.shift() ?? null;
}

// ---------- acciones ----------
export type Action =
  | { t: 'wall'; e: number; on: boolean }
  | { t: 'put'; cell: number; f: Feat | null }
  | { t: 'random' } | { t: 'clear' } | { t: 'ready'; on: boolean }
  | { t: 'first'; who: PlayerId; ti: number }
  | { t: 'creep'; cell: number; pay: Pool; ti: number }
  | { t: 'hustle'; pay: Pool; ti: number }
  | { t: 'step'; cell: number; ti: number }
  | { t: 'stop'; ti: number }
  | { t: 'back'; path: number[]; pay: Pool; ti: number }
  | { t: 'peer'; cell: number; pay: Pool; ti: number }
  | { t: 'peerIn'; ti: number } | { t: 'peerStay'; ti: number }
  | { t: 'fight'; pay: Pool; ti: number }
  | { t: 'open'; ti: number }
  | { t: 'exit'; ti: number }
  | { t: 'orb'; id: string; cell?: number; ti: number }
  | { t: 'thaw'; c: Col; ti: number }
  | { t: 'conserve'; pool: Pool; ti: number }
  | { t: 'end'; ti: number }
  | { t: 'fatigue'; pick: Pick[]; ti: number }
  | { t: 'take'; id: string; ti: number }
  | { t: 'locate'; cell: number; ti: number }
  | { t: 'scene'; k: string };

/** Lo que puede hacer el explorador de turno ahora (lo usa la pantalla). */
export function canDo(st: State, p: PlayerId) {
  const none = { any: false, free: false, move: false, fight: false, open: false, exit: false, orb: false, end: false };
  if (st.phase !== 'explore' || st.cur !== p || st.ask) return none;
  const X = st.X[p]; const L = lairFor(st, p);
  const haz = hazardHere(st, p);
  if (st.mode?.k === 'fight') return { ...none, any: true, fight: true };
  if (st.mode) return { ...none, any: true };
  const f = X.pos !== null ? featAt(L, X.pos) : null;
  return {
    any: true, free: true, move: true, fight: !!haz, end: true,
    open: f === 'chest', exit: f === 'exit' && canLeave(X.chests, X.monsters),
    orb: !haz && X.hand.some((id) => TREASURE_BY_ID[id].power),
  };
}

/** Vecinas a las que podés moverte (las paredes de tu casilla siempre las conocés). */
export const neighbors = (st: State, p: PlayerId) => { const X = st.X[p]; return X.pos === null ? [] : open(lairFor(st, p), X.pos); };
/** Las casillas a las que llega un Retroceder: por Conocidas Vacías hasta una Conocida. */
export function backtrackTargets(st: State, p: PlayerId): Map<number, number[]> {
  const X = st.X[p]; const L = lairFor(st, p);
  const out = new Map<number, number[]>();
  if (X.pos === null) return out;
  const seen = new Set([X.pos]);
  const q: number[][] = [[X.pos]];
  while (q.length) {
    const path = q.shift()!;
    const at = path[path.length - 1];
    if (path.length > 1 && featAt(L, at) !== null) continue; // lo no vacío frena
    for (const j of open(L, at)) {
      if (seen.has(j) || !X.known[j]) continue;
      seen.add(j);
      const np = [...path, j];
      out.set(j, np.slice(1));
      q.push(np);
    }
  }
  return out;
}

export function act(st: State, p: PlayerId, a: Action, _ctx?: { isHost: boolean }): boolean {
  if (!st.seats.includes(p) || !a || typeof a !== 'object') return false;
  if (a.t === 'scene') return scene(st, p, a.k);
  if (st.phase === 'build') return build(st, p, a);
  if (st.phase !== 'explore') return false;
  if ('ti' in a && a.ti !== st.ti) return false;
  const ok = explore(st, p, a);
  if (ok) { st.ti++; autoEnd(st); }
  return ok;
}

function build(st: State, p: PlayerId, a: Action): boolean {
  const L = st.L[p];
  if (a.t === 'first') {
    if (st.ask?.k !== 'first' || st.ask.who !== p || !st.seats.includes(a.who)) return false;
    st.ask = null; st.phase = 'explore';
    log(st, `${nm(p)} elige que ${a.who === p ? 'arranque explorando' : `explore primero ${nm(a.who)}`}.`);
    startTurn(st, a.who); st.ti++;
    return true;
  }
  if (a.t === 'ready') {
    if (a.on && !checkLair(L).ok) return false;
    if (st.ask) return false;
    L.ready = !!a.on;
    if (L.ready && !st.firstReady) st.firstReady = p;
    if (!L.ready && st.firstReady === p) st.firstReady = st.seats.find((x) => x !== p && st.L[x].ready) ?? null;
    if (st.seats.every((x) => st.L[x].ready)) {
      st.ask = { k: 'first', who: st.firstReady ?? st.seats[0] };
      log(st, 'Los dos laberintos están listos.');
      bump(st, 'built');
    }
    return true;
  }
  if (L.ready) return false;
  if (a.t === 'wall') {
    const e = Math.floor(a.e);
    if (!(e >= 0 && e < 60)) return false;
    const has = L.walls.includes(e);
    if (a.on && !has) { if (L.walls.length >= WALLS_MAX) return false; L.walls.push(e); return true; }
    if (!a.on && has) { L.walls = L.walls.filter((x) => x !== e); return true; }
    return false;
  }
  if (a.t === 'put') {
    const i = Math.floor(a.cell);
    if (!(i >= 0 && i < CELLS)) return false;
    if (a.f === null) { if (!L.feat[i]) return false; L.feat[i] = null; return true; }
    if (!(a.f in FEAT_COUNT)) return false;
    if (L.feat.filter((x, j) => x === a.f && j !== i).length >= FEAT_COUNT[a.f]) return false;
    L.feat[i] = a.f;
    return true;
  }
  if (a.t === 'random') { const r = randomLair(); L.walls = r.walls; L.feat = r.feat; return true; }
  if (a.t === 'clear') { L.walls = []; L.feat = Array(CELLS).fill(null); return true; }
  return false;
}

function explore(st: State, p: PlayerId, a: Action): boolean {
  // Pedidos: los contesta quien corresponde.
  if (st.ask) {
    const k = st.ask;
    if (k.who !== p) return false;
    if (a.t === 'fatigue' && k.k === 'fatigue') {
      const opts = fatigueOptions(st.X[p].cubes, k.n, k.fresh);
      const key = (ps: Pick[]) => ps.map((x) => x.b + x.c).sort().join(',');
      if (!Array.isArray(a.pick) || !opts.some((o) => key(o) === key(a.pick))) return false;
      st.ask = null; applyFatigue(st, p, a.pick);
      return true;
    }
    if (a.t === 'take' && k.k === 'take') {
      const i = st.display.indexOf(a.id);
      if (i < 0) return false;
      st.display.splice(i, 1); st.X[p].hand.push(a.id);
      const n = drawTreasure(st); if (n) st.display.push(n);
      st.ask = null;
      log(st, `${nm(p)} se lleva ${TREASURE_BY_ID[a.id].name} de los tesoros a la vista.`);
      bump(st, 'take', p);
      return true;
    }
    if (a.t === 'locate' && k.k === 'locate') {
      const X = st.X[k.for]; const L = st.L[p];
      const i = Math.floor(a.cell);
      if (!locateCandidates(st, k.for).includes(i)) return false;
      X.located[i] = L.feat[i];
      st.ask = null;
      log(st, `${nm(p)} ubica una pieza en el mapa: hay ${featName(L.feat[i]!)} en ${cellName(i)}.`);
      bump(st, 'locate', k.for, i);
      return true;
    }
    return false;
  }
  if (st.cur !== p) return false;
  const X = st.X[p]; const L = lairFor(st, p);
  const mode = st.mode;
  const haz = hazardHere(st, p);

  if (mode?.k === 'fight' && a.t !== 'fight') return false;
  if (mode?.k === 'hustle') {
    if (a.t === 'stop') { st.mode = null; return true; }
    if (a.t !== 'step') return false;
    if (!neighbors(st, p).includes(a.cell)) return false;
    mode.left--;
    log(st, `${nm(p)} corre hacia el ${DIR_NAME[dirTo(X.pos!, a.cell)!]}, a ${cellName(a.cell)}.`);
    st.mode = null;
    const stop = enter(st, p, a.cell);
    if (!stop && mode.left > 0 && !st.mode) st.mode = mode;
    return true;
  }
  if (mode?.k === 'peer') {
    if (a.t === 'peerIn') { st.mode = null; log(st, `${nm(p)} entra a ${cellName(mode.cell)}.`); enter(st, p, mode.cell); return true; }
    if (a.t === 'peerStay' && !mode.must) { st.mode = null; return true; }
    return false;
  }

  switch (a.t) {
    case 'creep': {
      if (!neighbors(st, p).includes(a.cell) || !pay(st, p, COSTS.creep, a.pay)) return false;
      log(st, `${nm(p)} avanza hacia el ${DIR_NAME[dirTo(X.pos!, a.cell)!]}, a ${cellName(a.cell)}.`);
      enter(st, p, a.cell);
      return true;
    }
    case 'hustle': {
      if (!pay(st, p, COSTS.hustle, a.pay)) return false;
      st.mode = { k: 'hustle', left: 3 };
      log(st, `${nm(p)} corre: hasta 3 pasos.`);
      return true;
    }
    case 'back': {
      const t = backtrackTargets(st, p);
      const dest = Array.isArray(a.path) ? a.path[a.path.length - 1] : -1;
      const path = t.get(dest);
      if (!path || path.join() !== a.path.join() || !pay(st, p, COSTS.back, a.pay)) return false;
      log(st, `${nm(p)} retrocede hasta ${cellName(dest)}.`);
      X.pos = path[path.length - 2] ?? X.pos;
      enter(st, p, dest);
      return true;
    }
    case 'peer': {
      if (!neighbors(st, p).includes(a.cell) || X.known[a.cell] || !pay(st, p, COSTS.peer, a.pay)) return false;
      learn(st, p, a.cell);
      const f = featAt(L, a.cell);
      log(st, `${nm(p)} espía hacia el ${DIR_NAME[dirTo(X.pos!, a.cell)!]}: en ${cellName(a.cell)} hay ${f ? featName(f) : 'nada'}.`);
      bump(st, 'peer', p, a.cell);
      st.mode = { k: 'peer', cell: a.cell, must: !!haz };
      return true;
    }
    case 'fight': {
      if (!haz || !pay(st, p, [{ any: total(a.pay ?? zero()) }], a.pay)) return false;
      const i = X.pos!;
      const dice = Array.from({ length: total(a.pay) }, () => DIE[Math.floor(Math.random() * DIE.length)]);
      const sum = dice.reduce((s, d) => s + d, 0);
      const target = haz === 'blob' ? L.dmg[i] ?? HAZ.blob.target : HAZ.pit.target;
      const ok = dice.length > 0 && sum >= target;
      st.mode = null;
      st.roll = { n: (st.roll?.n ?? 0) + 1, who: p, dice, sum, target, ok, what: haz };
      bump(st, 'roll', p, i);
      if (haz === 'blob') {
        if (ok) { X.monsters++; L.gone[i] = true; log(st, `${nm(p)} derrota al Blob (${sum} contra ${target}).`); }
        else { L.dmg[i] = target - sum; log(st, `${nm(p)} pelea con el Blob y no alcanza (${sum} contra ${target}): ahora al Blob le faltan ${target - sum}.`); strike(st, p, 'blob'); }
      } else {
        L.gone[i] = true;
        if (ok) { X.traps++; log(st, `${nm(p)} desarma el Foso (${sum} contra ${target}).`); }
        else { log(st, `${nm(p)} falla al desarmar el Foso (${sum} contra ${target}): se cae, y el Foso se va del juego.`); strike(st, p, 'pit'); }
      }
      return true;
    }
    case 'open': {
      if (haz || X.pos === null || featAt(L, X.pos) !== 'chest') return false;
      L.gone[X.pos] = true; X.chests++;
      const d = drawTreasure(st);
      if (d) X.hand.push(d);
      log(st, `${nm(p)} abre el Cofre de ${cellName(X.pos)}: roba un tesoro y elige otro de los que están a la vista.`);
      bump(st, 'chest', p, X.pos);
      if (st.display.length) st.ask = { k: 'take', who: p };
      return true;
    }
    case 'exit': {
      if (haz || X.pos === null || featAt(L, X.pos) !== 'exit' || !canLeave(X.chests, X.monsters)) return false;
      const o = other(st, p);
      X.exited = st.X[o].exited ? 2 : 1;
      log(st, X.exited === 1 ? `${nm(p)} sale del laberinto primero. Queda un último turno, para ${nm(o)}.` : `${nm(p)} sale del laberinto.`);
      if (X.exited === 1) st.finalFor = o;
      bump(st, 'exit', p);
      endTurn(st);
      return true;
    }
    case 'orb': {
      const T = TREASURE_BY_ID[a.id];
      if (haz || !T?.power || !X.hand.includes(a.id)) return false;
      if (T.power === 'learn') {
        const i = Math.floor(a.cell ?? -1);
        if (!(i >= 0 && i < CELLS) || X.known[i] || !pay(st, p, COSTS.orb, { w: 0, y: 0, g: 1 })) return false;
        learn(st, p, i);
        const f = featAt(L, i);
        log(st, `${nm(p)} usa el Orbe etéreo: en ${cellName(i)} hay ${f ? featName(f) : 'nada'}.`);
        bump(st, 'peer', p, i);
        return true;
      }
      if (!locateCandidates(st, p).length || !pay(st, p, COSTS.orb, { w: 0, y: 0, g: 1 })) return false;
      log(st, `${nm(p)} usa el Orbe de obsidiana: ${nm(other(st, p))} elige qué pieza ubicar.`);
      const cand = locateCandidates(st, p);
      if (cand.length === 1) { X.located[cand[0]] = L.feat[cand[0]]; log(st, `Se ubica ${featName(L.feat[cand[0]]!)} en ${cellName(cand[0])}.`); }
      else st.ask = { k: 'locate', who: other(st, p), for: p };
      return true;
    }
    case 'thaw': {
      if (!COLS.includes(a.c) || X.cubes.cons[a.c] < 1) return false;
      X.cubes.cons[a.c]--; X.cubes.fresh[a.c]++;
      log(st, `${nm(p)} usa un cubo guardado.`);
      return true;
    }
    case 'conserve': {
      const q = a.pool ?? zero();
      const n = total(q);
      if (n < 1 || n > 3 - total(X.cubes.cons) || COLS.some((c) => !(q[c] >= 0) || q[c] > X.cubes.fresh[c])) return false;
      for (const c of COLS) { X.cubes.fresh[c] -= q[c]; X.cubes.cons[c] += q[c]; }
      log(st, `${nm(p)} guarda ${n === 1 ? 'un cubo' : `${n} cubos`} para el próximo turno.`);
      endTurn(st);
      return true;
    }
    case 'end': { log(st, `${nm(p)} termina su turno.`); endTurn(st); return true; }
  }
  return false;
}

export const featName = (f: Feat) => ({ start: 'el Inicio', exit: 'la Salida', chest: 'un Cofre', blob: 'un Blob hambriento', pit: 'un Foso engrasado' })[f];
/** Piezas que el Orbe de obsidiana puede ubicar: las que el explorador no conoce. */
export function locateCandidates(st: State, p: PlayerId): number[] {
  const X = st.X[p]; const L = lairFor(st, p);
  return L.feat.map((f, i) => (f && !L.gone[i] && !X.known[i] && !X.located[i] ? i : -1)).filter((i) => i >= 0);
}

// ---------- escenas de prueba ----------
export const SCENES: Record<string, string> = {
  explore: 'Laberintos armados: empezar a explorar',
  fight: 'Al lado de un Blob conocido, con cubos para pelear',
  exit: 'Cerca de la Salida, con 2 Cofres y 2 Monstruos',
  last: 'El otro ya salió: tu último turno',
};
function scene(st: State, me: PlayerId, k: string): boolean {
  if (!st.debug || !(k in SCENES) || !st.seats.includes(me)) return false;
  for (const p of st.seats) { const r = randomLair(); st.L[p] = { ...newBuilt(r), ready: true }; st.X[p] = newExplorer(); }
  st.deck = shuffle(TREASURES.map((t) => t.id)); st.display = st.deck.splice(0, 3); st.discard = [];
  st.phase = 'explore'; st.ask = null; st.mode = null; st.finalFor = null; st.final = null; st.firstReady = me; st.roll = null;
  const o = other(st, me);
  startTurn(st, me);
  const X = st.X[me]; const L = lairFor(st, me);
  // Conoce un camino hasta una casilla: todo lo que hay en el medio queda vacío y conocido.
  const pathTo = (goal: number) => {
    const prev = new Map<number, number>([[X.pos!, -1]]);
    const q = [X.pos!];
    while (q.length) { const i = q.shift()!; for (const j of open(L, i)) if (!prev.has(j)) { prev.set(j, i); q.push(j); } }
    const path: number[] = [];
    for (let i = goal; i !== -1; i = prev.get(i)!) path.unshift(i);
    return path;
  };
  const walkNextTo = (goal: number) => {
    const path = pathTo(goal);
    for (const i of path.slice(0, -1)) { learn(st, me, i); if (i !== L.feat.indexOf('start') && L.feat[i]) L.gone[i] = true; }
    X.pos = path[path.length - 2] ?? X.pos;
  };
  if (k === 'fight') {
    const b = L.feat.indexOf('blob');
    walkNextTo(b); learn(st, me, b);
    X.cubes.fresh = { w: 4, y: 1, g: 1 }; X.cubes.spent = zero();
  }
  if (k === 'exit' || k === 'last') {
    X.chests = 2; X.monsters = 2;
    X.hand = st.deck.splice(0, 4);
    const e = L.feat.indexOf('exit');
    walkNextTo(e); learn(st, me, e);
    if (k === 'last') {
      const Y = st.X[o]; Y.exited = 1; Y.chests = 3; Y.hand = st.deck.splice(0, 5);
      st.finalFor = me;
    }
  }
  log(st, `Escena de prueba: ${SCENES[k].toLowerCase()}.`);
  st.ti++;
  bump(st, 'scene', me);
  return true;
}

// ---------- vistas ----------
export interface MapCell { k: boolean; f: Feat | null; gone: boolean; dmg: number | null; loc: boolean; w: Record<Dir, boolean> | null }
export interface PlayerView { id: PlayerId; cubes: Cubes; chests: number; monsters: number; traps: number; hand: number; exited: 0 | 1 | 2; ready: boolean; pos: number | null }
export interface View {
  ti: number; phase: State['phase']; me: PlayerId; seats: PlayerId[]; cur: PlayerId | null; turnNo: number; finalFor: PlayerId | null;
  players: PlayerView[];
  /** Mi laberinto mientras lo armo (solo el mío). */
  draft: (Lair & { check: Check; ready: boolean }) | null;
  /** Mapas públicos: lo que cada explorador sabe del laberinto del otro. */
  maps: Record<PlayerId, MapCell[]>;
  /** Mi laberinto entero (lo armé yo), mientras el otro lo explora. */
  mine: (Lair & { gone: boolean[]; dmg: (number | null)[] }) | null;
  hand: string[];
  display: string[]; deck: number;
  mode: Mode;
  ask: (Ask & { opts?: Pick[][]; cells?: number[] }) | null;
  askPub: string | null;
  can: ReturnType<typeof canDo>;
  nbrs: number[];
  back: [number, number[]][];
  roll: Roll | null;
  log: LogLine[];
  ev: State['ev'];
  final: FinalLine[] | null;
  /** Mis puntos si terminara ahora. */
  score: FinalLine | null;
  /** Al terminar se muestra todo: los laberintos y los tesoros de cada uno. */
  reveal: Record<PlayerId, { lair: Lair & { gone: boolean[] }; hand: string[] }> | null;
}

export function mapOf(st: State, p: PlayerId): MapCell[] {
  const X = st.X[p]; const L = lairFor(st, p);
  return X.known.map((k, i) => (k
    ? { k, f: L.feat[i], gone: L.gone[i], dmg: L.feat[i] === 'blob' && !L.gone[i] ? L.dmg[i] ?? HAZ.blob.target : null, loc: false, w: wallsOf(L, i) }
    : { k, f: X.located[i], gone: false, dmg: null, loc: !!X.located[i], w: null }));
}

export function view(st: State, me: PlayerId): View {
  const seated = st.seats.includes(me);
  const ask = st.ask && st.ask.who === me ? {
    ...st.ask,
    opts: st.ask.k === 'fatigue' ? fatigueOptions(st.X[me].cubes, st.ask.n, st.ask.fresh) : undefined,
    cells: st.ask.k === 'locate' ? locateCandidates(st, st.ask.for) : undefined,
  } : null;
  const askPub = st.ask && st.ask.who !== me
    ? `${nm(st.ask.who)} ${st.ask.k === 'fatigue' ? 'elige qué cubos cansar' : st.ask.k === 'take' ? 'elige un tesoro de los que están a la vista' : st.ask.k === 'locate' ? 'elige qué pieza ubicar con el Orbe' : 'elige quién explora primero'}`
    : null;
  const L = seated ? st.L[me] : null;
  return {
    ti: st.ti, phase: st.phase, me, seats: st.seats, cur: st.cur, turnNo: st.turnNo, finalFor: st.finalFor,
    players: st.seats.map((p) => ({ id: p, cubes: st.X[p].cubes, chests: st.X[p].chests, monsters: st.X[p].monsters, traps: st.X[p].traps, hand: st.X[p].hand.length, exited: st.X[p].exited, ready: st.L[p].ready, pos: st.phase === 'build' ? null : st.X[p].pos })),
    draft: L && st.phase === 'build' ? { walls: L.walls, feat: L.feat, ready: L.ready, check: checkLair(L) } : null,
    maps: st.phase === 'build' ? {} : Object.fromEntries(st.seats.map((p) => [p, mapOf(st, p)])),
    mine: L && st.phase !== 'build' ? { walls: L.walls, feat: L.feat, gone: L.gone, dmg: L.dmg } : null,
    hand: seated ? st.X[me].hand : [],
    display: st.display, deck: st.deck.length,
    mode: st.cur === me ? st.mode : null,
    ask, askPub,
    can: canDo(st, me),
    nbrs: st.cur === me && st.phase === 'explore' ? neighbors(st, me) : [],
    back: st.cur === me && st.phase === 'explore' ? [...backtrackTargets(st, me).entries()] : [],
    roll: st.roll,
    log: st.log.slice(0, 40),
    ev: st.ev,
    final: st.final,
    score: seated && st.phase === 'explore' ? scoreOf(st, me) : null,
    reveal: st.phase === 'done' ? Object.fromEntries(st.seats.map((p) => [p, { lair: { walls: st.L[p].walls, feat: st.L[p].feat, gone: st.L[p].gone }, hand: st.X[p].hand }])) : null,
  };
}

export const isDone = (st: State) => st.phase === 'done';
export const results = (st: State): Result[] => (st.final ?? st.seats.map((p) => scoreOf(st, p))).map((l) => ({ id: l.pid, score: l.total }));
export const debugLabels = (st: State) => Object.fromEntries(st.seats.map((p) => [p, st.phase === 'build' ? (st.L[p].ready ? 'listo' : 'armando') : `${st.X[p].chests}C ${st.X[p].monsters}M`]));
