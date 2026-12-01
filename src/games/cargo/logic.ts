// Reglas de Cargo de Conciencia. Corren en el celu del anfitrión; no dependen de React ni del navegador.
//
// Una semana de pesca (lunes a sábado). Cada día: arranque, ánimo (tirar dados), salvavidas, declaración
// (mar o muelle) y acciones por turnos hasta que todos pasan. Ver REGLAS.md para el detalle.
import type { PlayerId, Result } from '../../core/types';
import { shuffle } from '../../lib/util';
import {
  DINKS, MADNESS, MAX_BUCKS, PAYDAY, REELS, REGRETS, RODS, SHOP_COST, SHOP_DRAW, SPECIES, SPECIES_BY_DEPTH,
  SUPPLIES, TACKLE_BAG, TACKLE_FACES, WALL_MULT, madRow,
  type Depth, type Eff, type ReelFx, type Size, type Tackle,
} from './content';

export const LAST_DAY = 5;
export const SHOAL_SIZE = 13;
export const REGRETS_PER_PLAYER = 10;
export const LIFEBOAT_REGRET = 10;
export const PRESERVER = 2;

export type DieKind = 'p' | Tackle;
export interface Die { id: number; k: DieKind; v: number; fresh: boolean }
export type Shop = 'rod' | 'reel' | 'sup' | 'tackle';
export type Phase = 'muster' | 'preserver' | 'declare' | 'action' | 'end';

export interface Muster { stage: 'pick' | 'keep'; rolled: number[]; room: number }

export interface PState {
  id: PlayerId;
  bucks: number;
  dice: Die[];
  at: 'sea' | 'port';
  depth: Depth;
  wasPort: boolean;
  declared: boolean;
  worms: boolean;
  lifeboat: boolean;
  hand: number[];
  wall: (number | null)[];
  regrets: number[];
  dinks: number[];
  rods: number[];
  reels: number[];
  sups: number[];
  rod: number | null;
  reel: number | null;
  passed: boolean;
  rewards: number;
  shops: Shop[];
  shopDisc: number;
  sinkUsed: boolean;
  fished: boolean;
  shieldUsed: boolean;
  muster: Muster | null;
  portRegret: boolean;
  peek: { shoal: number; card: number } | null;
  pick: { shop: 'rod' | 'reel' | 'sup'; cards: number[]; keep: number } | null;
}

export interface Shoal { d: Depth; cards: number[]; up: boolean }
export interface Hook { shoal: number; card: number; mod: number }

export type EvType = 'day' | 'turn' | 'reveal' | 'catch' | 'miss' | 'regret' | 'port' | 'end';
export interface Ev { n: number; type: EvType; who?: PlayerId }

export interface FinalRow {
  id: PlayerId;
  score: number;
  hand: number;
  wall: number;
  bucks: number;
  regretVal: number;
  regretN: number;
  lost: string | null;
}

export interface State {
  players: PlayerId[];
  order: PlayerId[];
  p: Record<PlayerId, PState>;
  day: number;
  first: number;
  phase: Phase;
  decl: number;
  cur: PlayerId | null;
  lastTurns: number | null;
  thrower: PlayerId | null;
  preserver: PlayerId | null;
  hook: Hook | null;
  /** Lo destapado pasó de largo: el jugador de turno puede volver a pescar o terminar su turno. */
  free: boolean;
  fish: string[];
  sea: Shoal[];
  graves: Record<Depth, number>;
  bag: Record<Tackle, number>;
  regretDeck: number[];
  regretDisc: number[];
  dinkDeck: number[];
  rodDeck: number[];
  reelDeck: number[];
  supDeck: number[];
  nextDie: number;
  log: string[];
  ev: Ev;
  final: FinalRow[] | null;
  done: boolean;
}

export type Action = ActionBody & { ti?: number };
type ActionBody =
  | { t: 'reroll'; ids: number[] }
  | { t: 'keep'; ids: number[] }
  | { t: 'throw'; to: PlayerId }
  | { t: 'equip'; rod: number | null; reel: number | null }
  | { t: 'declare'; where: 'sea' | 'port' }
  | { t: 'portRegret'; yes: boolean }
  | { t: 'fish'; shoal: number }
  | { t: 'pay'; ids: number[] }
  | { t: 'giveup'; id?: number }
  | { t: 'sinker'; id?: number }
  | { t: 'worms'; shoal: number }
  | { t: 'wormsPut'; bottom: boolean }
  | { t: 'eat'; card: number; die?: number }
  | { t: 'use'; cat: 'dink' | 'sup'; card: number; die?: number }
  | { t: 'preserver' }
  | { t: 'abandon' }
  | { t: 'sell'; cards: number[] }
  | { t: 'mount'; put: [card: number, slot: number][] }
  | { t: 'shop'; shop: Shop; tier: number }
  | { t: 'pickKeep'; cards: number[] }
  | { t: 'pass' }
  | { t: 'stop' }
  | { t: 'reward'; pick: 'dink' | 'regret' };

// ---------- azar ----------
const roll = (k: DieKind): number => (k === 'p' ? 1 + Math.floor(Math.random() * 6) : TACKLE_FACES[k][Math.floor(Math.random() * 4)]);
export const dieMax = (k: DieKind): number => (k === 'p' ? 6 : Math.max(...TACKLE_FACES[k]));

// ---------- consultas ----------
export const mad = (p: PState) => madRow(p.regrets.length);
export const freshDice = (p: PState) => p.dice.filter((d) => d.fresh);
export const reelFx = (p: PState): ReelFx | null => (p.reel === null ? null : REELS[p.reel].fx);
const hasReel = (p: PState, k: ReelFx['k']) => reelFx(p)?.k === k;
export const regretVal = (p: PState) => p.regrets.reduce((s, r) => s + REGRETS[r][0], 0) + (p.lifeboat ? 0 : LIFEBOAT_REGRET);

/** Valor de una criatura para este jugador (con su desvarío). Nunca baja de 0. */
export function fishValue(p: PState, sp: string): number {
  const s = SPECIES[sp]; const m = mad(p);
  return Math.max(0, s.val + (s.kind === 'f' ? m.f : m.u));
}

/** Hasta qué hondura puede pescar (la del bote, o una más con la caña larga). */
export function reach(p: PState): number {
  const rod = p.rod === null ? null : RODS[p.rod].fx;
  return Math.min(3, p.depth + (rod?.k === 'reach' ? 1 : 0));
}

/** Dificultad de una criatura destapada para este jugador, con cañas, persistentes y lo que tenga enganchado. */
export function difficulty(st: State, p: PState, shoal: number, card: number, mod = 0): number {
  const s = SPECIES[st.fish[card]];
  if (s.diff === null) return 0;
  let d = s.diff + mod;
  st.sea.forEach((o, i) => {
    if (i === shoal || o.d !== s.d || !o.up || !o.cards.length) return;
    d += SPECIES[st.fish[o.cards[o.cards.length - 1]]].persist ?? 0;
  });
  const rod = p.rod === null ? null : RODS[p.rod].fx;
  if (rod) {
    if (rod.k === 'size' && rod.size === s.size) d--;
    if (rod.k === 'depth' && rod.d === s.d) d--;
    if (rod.k === 'kind' && rod.kind === s.kind) d--;
    if (rod.k === 'first' && !p.fished) d -= 2;
  }
  return Math.max(0, d);
}

/** Costo de una tienda para este jugador. */
export const shopCost = (p: PState, tier: number) => Math.max(0, SHOP_COST[tier] - p.shopDisc - mad(p).disc);

const allIn = (st: State) => st.order.map((id) => st.p[id]);
const seaEmpty = (st: State) => st.sea.every((s) => s.cards.length === 0);

function log(st: State, s: string) {
  st.log.push(s);
  if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
}
function bump(st: State, type: EvType, who?: PlayerId) {
  st.ev = { n: st.ev.n + 1, type, who };
}

// ---------- mazos ----------
function draw(deck: number[], n: number): number[] {
  return deck.splice(Math.max(0, deck.length - n), n);
}

function drawRegret(st: State, p: PState): void {
  let c = st.regretDeck.pop();
  if (c === undefined) c = st.regretDisc.pop();
  if (c === undefined) {
    // Sin culpas en ningún mazo: le sacás una al azar a otro jugador.
    const others = allIn(st).filter((o) => o.id !== p.id && o.regrets.length);
    if (!others.length) return;
    const o = others[Math.floor(Math.random() * others.length)];
    c = o.regrets.splice(Math.floor(Math.random() * o.regrets.length), 1)[0];
  }
  p.regrets.push(c);
}
function discardHeaviest(st: State, p: PState): void {
  if (!p.regrets.length) return;
  let bi = 0;
  p.regrets.forEach((r, i) => { if (REGRETS[r][0] > REGRETS[p.regrets[bi]][0]) bi = i; });
  st.regretDisc.push(p.regrets.splice(bi, 1)[0]);
}
function discardRandomRegret(st: State, p: PState): void {
  if (!p.regrets.length) return;
  st.regretDisc.push(p.regrets.splice(Math.floor(Math.random() * p.regrets.length), 1)[0]);
}
function drawDink(st: State, p: PState, n = 1): void {
  p.dinks.push(...draw(st.dinkDeck, n));
}

// ---------- dados ----------
function addDie(st: State, p: PState, k: DieKind): Die {
  const d: Die = { id: st.nextDie++, k, v: roll(k), fresh: false };
  d.fresh = freshDice(p).length < mad(p).max;
  p.dice.push(d);
  return d;
}
function takeTackle(st: State, p: PState, c: Tackle): boolean {
  if (st.bag[c] <= 0) return false;
  st.bag[c]--;
  addDie(st, p, c);
  return true;
}
function drawTackle(st: State, p: PState): void {
  const pool = (Object.keys(st.bag) as Tackle[]).flatMap((c) => Array(st.bag[c]).fill(c) as Tackle[]);
  if (!pool.length) return;
  takeTackle(st, p, pool[Math.floor(Math.random() * pool.length)]);
}
/** Gasta dados: los propios van a gastados, los de aparejo vuelven a la bolsa. */
function spend(st: State, p: PState, ids: number[]): void {
  for (const id of ids) {
    const i = p.dice.findIndex((d) => d.id === id);
    if (i < 0) continue;
    const d = p.dice[i];
    if (d.k === 'p') { d.fresh = false; } else { p.dice.splice(i, 1); st.bag[d.k]++; }
  }
}
function incDie(p: PState, n: number, target?: number): void {
  for (let i = 0; i < n; i++) {
    let d = p.dice.find((x) => x.id === target && x.v < dieMax(x.k));
    if (!d) {
      const c = freshDice(p).filter((x) => x.v < dieMax(x.k)).sort((a, b) => a.v - b.v);
      d = c[0] ?? p.dice.filter((x) => x.v < dieMax(x.k)).sort((a, b) => a.v - b.v)[0];
    }
    if (!d) return;
    d.v++;
  }
}
function refreshDie(p: PState, target?: number): void {
  let d = p.dice.find((x) => x.id === target);
  if (!d) d = p.dice.filter((x) => !x.fresh).sort((a, b) => a.v - b.v)[0] ?? freshDice(p).sort((a, b) => a.v - b.v)[0];
  if (!d) return;
  const wasFresh = d.fresh;
  d.v = roll(d.k);
  d.fresh = wasFresh || freshDice(p).length < mad(p).max;
}

// ---------- efectos ----------
interface EffCtx { shoal?: number; die?: number; card?: number }

/** ¿Se puede usar esta lista de efectos ahora (comer, resaca, provisiones)? */
export function canUse(st: State, p: PState, effs: Eff[]): boolean {
  if (st.phase !== 'action' || st.cur !== p.id || p.muster || p.pick || p.peek) return false;
  return effs.every((e) => {
    if (e.k === 'diff') return !!st.hook;
    if (e.k === 'shop') return p.at === 'port';
    if (e.k === 'down') return p.at === 'sea' && !st.hook && p.depth < 3;
    return true;
  });
}

function applyEffs(st: State, p: PState, effs: Eff[], ctx: EffCtx = {}): 'escape' | 'again' | null {
  let out: 'escape' | 'again' | null = null;
  for (const e of effs) {
    switch (e.k) {
      case 'regret': for (let i = 0; i < e.n; i++) drawRegret(st, p); break;
      case 'unregret': for (let i = 0; i < e.n; i++) discardHeaviest(st, p); break;
      case 'dink': drawDink(st, p, e.n); break;
      case 'bucks': p.bucks = Math.min(MAX_BUCKS, p.bucks + e.n); break;
      case 'inc': incDie(p, e.n, ctx.die); break;
      case 'refresh': for (let i = 0; i < e.n; i++) refreshDie(p, i === 0 ? ctx.die : undefined); break;
      case 'others': allIn(st).filter((o) => o.id !== p.id && o.at === 'sea').forEach((o) => drawRegret(st, o)); break;
      case 'depth': {
        const d = ctx.shoal !== undefined ? st.sea[ctx.shoal].d : p.depth;
        allIn(st).filter((o) => o.at === 'sea' && o.depth === d).forEach((o) => drawRegret(st, o));
        break;
      }
      case 'allRefresh': allIn(st).filter((o) => o.at === 'sea').forEach((o) => refreshDie(o)); break;
      case 'worms': p.worms = true; break;
      case 'tackle': takeTackle(st, p, e.c); break;
      case 'diff': if (st.hook) st.hook.mod -= e.n; break;
      case 'shop': p.shopDisc += e.n; break;
      case 'down': if (p.depth < 3) p.depth = (p.depth + 1) as Depth; break;
      case 'escape': out = 'escape'; break;
      case 'again': out = 'again'; break;
    }
  }
  return out;
}

// ---------- ánimo (tirar dados) ----------
function startMuster(p: PState): void {
  if (freshDice(p).length) { p.muster = { stage: 'pick', rolled: [], room: 0 }; return; }
  rollMuster(p, []);
}
function rollMuster(p: PState, reroll: number[]): void {
  const rolled = p.dice.filter((d) => !d.fresh || reroll.includes(d.id));
  rolled.forEach((d) => { d.fresh = false; d.v = roll(d.k); });
  const room = Math.max(0, mad(p).max - freshDice(p).length);
  if (rolled.length <= room) { rolled.forEach((d) => { d.fresh = true; }); p.muster = null; return; }
  if (room === 0) { p.muster = null; return; }
  p.muster = { stage: 'keep', rolled: rolled.map((d) => d.id), room };
}

function musterDone(st: State): void {
  if (st.phase !== 'muster' || allIn(st).some((p) => p.muster)) return;
  // El que tiene más en dados frescos (y, si empatan, el primero en el orden) tira el salvavidas.
  const n = st.order.length;
  let best: PState | null = null; let bestSum = -1;
  for (let i = 0; i < n; i++) {
    const p = st.p[st.order[(st.first + i) % n]];
    const s = freshDice(p).reduce((a, d) => a + d.v, 0);
    if (s > bestSum) { best = p; bestSum = s; }
  }
  st.preserver = null;
  st.thrower = best!.id;
  st.phase = 'preserver';
}

// ---------- días ----------
function startDeclare(st: State): void {
  st.phase = 'declare';
  st.decl = 0;
  allIn(st).forEach((p) => { p.declared = false; });
  if (st.day === 0) { allIn(st).forEach((p) => { p.declared = true; }); startAction(st); return; }
  nextDeclarer(st);
}
function declarer(st: State): PState | null {
  if (st.decl >= st.order.length) return null;
  return st.p[st.order[(st.first + st.decl) % st.order.length]];
}
function nextDeclarer(st: State): void {
  for (;;) {
    const p = declarer(st);
    if (!p) { startAction(st); return; }
    if (!p.wasPort) return; // le toca decidir
    // Ayer estuvo en el muelle: vuelve sí o sí a la orilla.
    p.at = 'sea'; p.depth = 1; p.declared = true;
    st.decl++;
  }
}

function arrive(st: State, p: PState): void {
  p.at = 'port';
  startMuster(p);
  p.worms = true;
  p.portRegret = p.regrets.length > 0;
  if (hasReel(p, 'port')) p.bucks = Math.min(MAX_BUCKS, p.bucks + 1);
  bump(st, 'port', p.id);
}

function startAction(st: State): void {
  st.phase = 'action';
  st.lastTurns = null;
  st.cur = st.order[st.first % st.order.length];
  bump(st, 'turn', st.cur);
}

function startDay(st: State, day: number): void {
  st.day = day;
  st.hook = null; st.free = false;
  if (day > 0) {
    st.first = (st.first + 1) % st.order.length;
    // Lo que quedó destapado en el mar se va al fondo.
    st.sea.forEach((s) => {
      if (s.up && s.cards.length) { s.cards.pop(); st.graves[s.d]++; }
      s.up = false;
    });
    allIn(st).forEach((p) => {
      if (day === 2 || day === 4) p.worms = true;
      if (day === 3) p.bucks = Math.min(MAX_BUCKS, p.bucks + PAYDAY);
      if (day === 5) {
        const c = (['lead', 'copper', 'silver'] as Tackle[]).find((k) => st.bag[k] >= 1);
        if (c) { st.bag[c]--; p.dice.push({ id: st.nextDie++, k: c, v: roll(c), fresh: false }); }
      }
      // Recoger: los que están en el mar suben una hondura.
      if (p.at === 'sea' && p.depth > 1) p.depth = (p.depth - 1) as Depth;
    });
  }
  allIn(st).forEach((p) => {
    p.passed = false; p.shops = []; p.shopDisc = 0; p.sinkUsed = false; p.fished = false; p.shieldUsed = false;
    p.peek = null; p.pick = null; p.portRegret = false;
  });
  st.cur = null; st.lastTurns = null; st.thrower = null;
  log(st, `— ${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][day]} —`);
  bump(st, 'day');
  st.phase = 'muster';
  allIn(st).forEach((p) => startMuster(p));
  musterDone(st);
}

function endDay(st: State): void {
  st.hook = null;
  allIn(st).forEach((p) => { p.wasPort = p.at === 'port'; p.peek = null; });
  if (st.day >= LAST_DAY) { endGame(st); return; }
  startDay(st, st.day + 1);
}

/** Termina una acción del jugador de turno y pasa al siguiente. */
function endTurn(st: State): void {
  if (st.done) return;
  st.hook = null; st.free = false;
  if (seaEmpty(st)) { endGame(st); return; }
  if (st.lastTurns !== null) {
    st.lastTurns--;
    if (st.lastTurns <= 0) endDay(st);
    return;
  }
  advance(st);
}

function advance(st: State): void {
  const active = st.order.filter((id) => !st.p[id].passed);
  if (!active.length) { endDay(st); return; }
  if (active.length === 1) {
    // Todos pasaron menos uno: tiene dos turnos más.
    st.lastTurns = 2; st.cur = active[0];
    bump(st, 'turn', st.cur);
    return;
  }
  const n = st.order.length; const ci = st.order.indexOf(st.cur!);
  for (let i = 1; i <= n; i++) {
    const q = st.p[st.order[(ci + i) % n]];
    if (q.passed) { q.rewards++; continue; }
    st.cur = q.id;
    break;
  }
  bump(st, 'turn', st.cur!);
}

// ---------- fin ----------
export function scoreOf(p: PState, fish: string[], wall = p.wall) {
  const hand = p.hand.reduce((s, c) => s + fishValue(p, fish[c]), 0);
  const wallPts = wall.reduce<number>((s, c, i) => s + (c === null ? 0 : fishValue(p, fish[c]) * WALL_MULT[i]), 0);
  return { hand, wall: wallPts, bucks: p.bucks, total: hand + wallPts + p.bucks };
}

function endGame(st: State): void {
  st.phase = 'end'; st.done = true; st.cur = null; st.hook = null;
  const ps = allIn(st);
  const top = Math.max(...ps.map(regretVal));
  const lost: Record<PlayerId, string | null> = {};
  // El que carga más culpa descuelga un trofeo: el de menos valor con 2 o 3 jugadores, el de más con 4 o 5.
  for (const p of ps) {
    lost[p.id] = null;
    if (top <= 0 || regretVal(p) !== top) continue;
    const slots = p.wall.map((c, i) => ({ c, i, v: c === null ? 0 : fishValue(p, st.fish[c]) * WALL_MULT[i] })).filter((x) => x.c !== null);
    if (!slots.length) continue;
    slots.sort((a, b) => a.v - b.v);
    const out = st.order.length <= 3 ? slots[0] : slots[slots.length - 1];
    lost[p.id] = st.fish[out.c!];
    p.wall[out.i] = null;
  }
  st.final = ps.map((p) => {
    const s = scoreOf(p, st.fish);
    return { id: p.id, score: s.total, hand: s.hand, wall: s.wall, bucks: s.bucks, regretVal: regretVal(p), regretN: p.regrets.length, lost: lost[p.id] };
  }).sort((a, b) => b.score - a.score || a.regretVal - b.regretVal || a.regretN - b.regretN);
  log(st, 'Terminó la semana.');
  bump(st, 'end');
}

// ---------- armado ----------
export function create(ids: PlayerId[]): State {
  const fish: string[] = [];
  const sea: Shoal[] = [];
  for (const d of [1, 2, 3] as Depth[]) {
    const cards: number[] = [];
    for (const sp of SPECIES_BY_DEPTH[d]) for (let i = 0; i < SPECIES[sp].n; i++) { cards.push(fish.length); fish.push(sp); }
    const sh = shuffle(cards);
    for (let k = 0; k < 3; k++) sea.push({ d, cards: sh.slice(k * SHOAL_SIZE, (k + 1) * SHOAL_SIZE), up: false });
  }
  const order = shuffle(ids);
  const st: State = {
    players: ids.slice(), order, p: {}, day: 0, first: 0, phase: 'muster', decl: 0, cur: null, lastTurns: null,
    thrower: null, preserver: null, hook: null, free: false, fish, sea, graves: { 1: 0, 2: 0, 3: 0 }, bag: { ...TACKLE_BAG },
    regretDeck: shuffle(REGRETS.map((_, i) => i)).slice(0, REGRETS_PER_PLAYER * ids.length),
    regretDisc: [],
    dinkDeck: shuffle(DINKS.flatMap((c, i) => Array(c.n).fill(i) as number[])),
    rodDeck: shuffle(RODS.map((_, i) => i)),
    reelDeck: shuffle(REELS.map((_, i) => i)),
    supDeck: shuffle(SUPPLIES.flatMap((c, i) => Array(c.n).fill(i) as number[])),
    nextDie: 1, log: [], ev: { n: 0, type: 'day' }, final: null, done: false,
  };
  for (const id of ids) {
    const p: PState = {
      id, bucks: 0, dice: [], at: 'sea', depth: 1, wasPort: false, declared: false, worms: true, lifeboat: true,
      hand: [], wall: [null, null, null], regrets: [], dinks: [], rods: [], reels: [], sups: [], rod: null, reel: null,
      passed: false, rewards: 0, shops: [], shopDisc: 0, sinkUsed: false, fished: false, shieldUsed: false,
      muster: null, portRegret: false, peek: null, pick: null,
    };
    for (let i = 0; i < 3; i++) p.dice.push({ id: st.nextDie++, k: 'p', v: 1, fresh: false });
    st.p[id] = p;
  }
  startDay(st, 0);
  return st;
}

// ---------- acciones ----------
const myTurn = (st: State, p: PState) => st.phase === 'action' && st.cur === p.id && !p.passed && !p.muster && !p.pick && !p.peek;

function catchFish(st: State, p: PState, h: Hook, paid: number, need: number): void {
  const sh = st.sea[h.shoal]; const sp = SPECIES[st.fish[h.card]];
  sh.cards.pop(); sh.up = false;
  p.hand.push(h.card);
  p.fished = true;
  log(st, `${'{' + p.id + '}'} pescó ${sp.name}.`);
  if (sp.catch) applyEffs(st, p, sp.catch, { shoal: h.shoal });
  const r = reelFx(p);
  if (r?.k === 'big' && sp.size === 'l') p.bucks = Math.min(MAX_BUCKS, p.bucks + 1);
  if (r?.k === 'small' && sp.size === 's') drawDink(st, p);
  if (r?.k === 'exact' && paid === need && need > 0) incDie(p, 1);
  if (!sh.cards.length) { drawRegret(st, p); log(st, `${'{' + p.id + '}'} vació un cardumen: carga una culpa.`); }
  bump(st, 'catch', p.id);
}

export function act(st: State, pid: PlayerId, a: Action): boolean {
  const p = st.p[pid];
  if (st.done || !p || !a) return false;
  // a.ti es el día: una acción vieja de otro día no hace nada.
  if (a.ti !== undefined && a.ti !== st.day) return false;
  switch (a.t) {
    // --- ánimo ---
    case 'reroll': {
      if (p.muster?.stage !== 'pick') return false;
      const ids = (a.ids ?? []).filter((id) => p.dice.some((d) => d.id === id && d.fresh));
      rollMuster(p, ids);
      musterDone(st);
      return true;
    }
    case 'keep': {
      const m = p.muster;
      if (m?.stage !== 'keep') return false;
      const ids = [...new Set(a.ids ?? [])].filter((id) => m.rolled.includes(id));
      if (ids.length !== Math.min(m.room, m.rolled.length)) return false;
      p.dice.forEach((d) => { if (ids.includes(d.id)) d.fresh = true; });
      p.muster = null;
      musterDone(st);
      return true;
    }
    case 'throw': {
      if (st.phase !== 'preserver' || st.thrower !== pid || a.to === pid || !st.p[a.to]) return false;
      st.preserver = a.to; st.thrower = null;
      log(st, `${'{' + pid + '}'} le tiró el salvavidas a ${'{' + a.to + '}'}.`);
      startDeclare(st);
      return true;
    }
    case 'equip': {
      if (st.phase === 'action' || st.phase === 'end') return false;
      if (a.rod !== null && !p.rods.includes(a.rod)) return false;
      if (a.reel !== null && !p.reels.includes(a.reel)) return false;
      p.rod = a.rod; p.reel = a.reel;
      return true;
    }
    case 'declare': {
      if (st.phase !== 'declare' || declarer(st)?.id !== pid) return false;
      p.declared = true;
      if (a.where === 'port') { arrive(st, p); log(st, `${'{' + pid + '}'} va al muelle.`); } else { p.at = 'sea'; log(st, `${'{' + pid + '}'} sale al mar.`); }
      st.decl++;
      nextDeclarer(st);
      return true;
    }
    case 'portRegret': {
      if (!p.portRegret) return false;
      if (a.yes) discardHeaviest(st, p);
      p.portRegret = false;
      return true;
    }
    case 'reward': {
      if (p.rewards <= 0) return false;
      p.rewards--;
      if (a.pick === 'regret') discardRandomRegret(st, p); else drawDink(st, p);
      return true;
    }
    case 'pickKeep': {
      const pk = p.pick;
      if (!pk) return false;
      const keep = [...new Set(a.cards ?? [])].filter((c) => pk.cards.includes(c));
      if (keep.length !== Math.min(pk.keep, pk.cards.length)) return false;
      const deck = pk.shop === 'rod' ? st.rodDeck : pk.shop === 'reel' ? st.reelDeck : st.supDeck;
      const own = pk.shop === 'rod' ? p.rods : pk.shop === 'reel' ? p.reels : p.sups;
      own.push(...keep);
      const back = pk.cards.slice();
      keep.forEach((c) => back.splice(back.indexOf(c), 1));
      deck.push(...back);
      const sh = shuffle(deck); deck.length = 0; deck.push(...sh);
      p.pick = null;
      endTurn(st);
      return true;
    }
  }

  // --- del turno ---
  if (a.t === 'wormsPut') {
    if (!p.peek || st.cur !== pid) return false;
    const sh = st.sea[p.peek.shoal];
    if (a.bottom && sh.cards[sh.cards.length - 1] === p.peek.card) sh.cards.unshift(sh.cards.pop()!);
    p.peek = null;
    return true;
  }

  // Comer, usar resaca o provisiones y tirar el salvavidas valen también con algo enganchado.
  if (a.t === 'eat' || a.t === 'use' || a.t === 'preserver') {
    if (st.phase !== 'action' || st.cur !== pid || p.passed || p.muster || p.pick || p.peek) return false;
    if (a.t === 'preserver') {
      if (st.preserver !== pid) return false;
      if (p.at === 'sea' && st.hook) st.hook.mod -= PRESERVER;
      else if (p.at === 'port') p.shopDisc += PRESERVER;
      else return false;
      st.preserver = null;
      return true;
    }
    if (a.t === 'eat') {
      const i = p.hand.indexOf(a.card);
      const sp = i < 0 ? null : SPECIES[st.fish[a.card]];
      if (!sp?.eat || !canUse(st, p, sp.eat)) return false;
      p.hand.splice(i, 1); st.graves[sp.d]++;
      applyEffs(st, p, sp.eat, { die: a.die });
      log(st, `${'{' + pid + '}'} se comió algo.`);
      return true;
    }
    const list = a.cat === 'dink' ? p.dinks : p.sups;
    const i = list.indexOf(a.card);
    if (i < 0) return false;
    const def = (a.cat === 'dink' ? DINKS : SUPPLIES)[a.card];
    if (!canUse(st, p, def.effs)) return false;
    list.splice(i, 1);
    if (a.cat === 'dink') st.dinkDeck.unshift(a.card); else st.supDeck.unshift(a.card);
    applyEffs(st, p, def.effs, { die: a.die });
    return true;
  }

  if (a.t === 'pay' || a.t === 'giveup') {
    const h = st.hook;
    if (!h || st.cur !== pid || st.phase !== 'action' || p.muster) return false;
    const need = difficulty(st, p, h.shoal, h.card, h.mod);
    if (a.t === 'pay') {
      const ids = [...new Set(a.ids ?? [])];
      const dice = ids.map((id) => p.dice.find((d) => d.id === id && d.fresh));
      if (dice.some((d) => !d)) return false;
      const sum = dice.reduce((s, d) => s + d!.v, 0);
      if (sum < need) return false;
      spend(st, p, ids);
      catchFish(st, p, h, sum, need);
      endTurn(st);
      return true;
    }
    // Se escapa: gastás un dado cualquiera y robás de la resaca.
    const f = freshDice(p);
    const d = f.find((x) => x.id === a.id) ?? f.sort((x, y) => x.v - y.v)[0];
    if (d) spend(st, p, [d.id]);
    p.fished = true;
    drawDink(st, p, hasReel(p, 'dink2') ? 2 : 1);
    log(st, `A ${'{' + pid + '}'} se le escapó ${SPECIES[st.fish[h.card]].name}.`);
    bump(st, 'miss', pid);
    endTurn(st);
    return true;
  }

  if (!myTurn(st, p) || st.hook) return false;

  switch (a.t) {
    case 'sinker': {
      if (p.at !== 'sea' || p.depth >= 3) return false;
      if (hasReel(p, 'sinker') && !p.sinkUsed) { p.sinkUsed = true; }
      else {
        const d = p.dice.find((x) => x.id === a.id && x.fresh);
        if (!d) return false;
        spend(st, p, [d.id]);
      }
      p.depth = (p.depth + 1) as Depth;
      return true;
    }
    case 'worms': {
      const sh = st.sea[a.shoal];
      if (p.at !== 'sea' || !p.worms || !sh || !sh.cards.length || sh.up) return false;
      p.worms = false;
      p.peek = { shoal: a.shoal, card: sh.cards[sh.cards.length - 1] };
      return true;
    }
    case 'fish': {
      const sh = st.sea[a.shoal];
      if (p.at !== 'sea' || !sh || !sh.cards.length || sh.d > reach(p) || !freshDice(p).length) return false;
      const card = sh.cards[sh.cards.length - 1];
      const sp = SPECIES[st.fish[card]];
      if (!sh.up) {
        sh.up = true;
        log(st, `${'{' + pid + '}'} destapó ${sp.name}.`);
        bump(st, 'reveal', pid);
        const out = sp.reveal ? applyEffs(st, p, hasReel(p, 'quiet') ? sp.reveal.filter((e) => e.k === 'escape' || e.k === 'again') : sp.reveal, { shoal: a.shoal }) : null;
        if (out) {
          sh.cards.pop(); sh.up = false; st.graves[sp.d]++;
          if (out === 'escape') { endTurn(st); return true; }
          if (seaEmpty(st)) { endGame(st); return true; }
          st.free = true; // pasa de largo: podés volver a pescar
          return true;
        }
      }
      st.hook = { shoal: a.shoal, card, mod: 0 }; st.free = false;
      return true;
    }
    case 'stop': {
      if (!st.free) return false;
      endTurn(st);
      return true;
    }
    case 'abandon': {
      if (p.at !== 'sea' || !p.lifeboat) return false;
      p.lifeboat = false;
      arrive(st, p);
      log(st, `${'{' + pid + '}'} se tiró al gomón y volvió al muelle.`);
      endTurn(st);
      return true;
    }
    case 'sell': {
      if (p.at !== 'port') return false;
      const cards = [...new Set(a.cards ?? [])];
      if (!cards.length || cards.some((c) => !p.hand.includes(c))) return false;
      let total = 0; let foul = 0;
      for (const c of cards) {
        const sp = SPECIES[st.fish[c]];
        const r = reelFx(p);
        total += fishValue(p, st.fish[c]) + (r?.k === 'sell' && r.kind === sp.kind ? 1 : 0);
        if (sp.kind === 'u') foul++;
        p.hand.splice(p.hand.indexOf(c), 1); st.graves[sp.d]++;
      }
      p.bucks = Math.min(MAX_BUCKS, p.bucks + total);
      if (foul && hasReel(p, 'shield') && !p.shieldUsed) { foul--; p.shieldUsed = true; }
      for (let i = 0; i < foul; i++) drawRegret(st, p);
      log(st, `${'{' + pid + '}'} vendió ${cards.length === 1 ? 'una pieza' : cards.length + ' piezas'} por $${total}.`);
      endTurn(st);
      return true;
    }
    case 'mount': {
      if (p.at !== 'port') return false;
      const put = a.put ?? [];
      if (!put.length || put.length > 3) return false;
      const slots = new Set(put.map((x) => x[1])); const cards = new Set(put.map((x) => x[0]));
      if (slots.size !== put.length || cards.size !== put.length) return false;
      if (put.some(([c, s]) => !p.hand.includes(c) || p.wall[s] !== null || s < 0 || s > 2)) return false;
      for (const [c, s] of put) { p.wall[s] = c; p.hand.splice(p.hand.indexOf(c), 1); }
      log(st, `${'{' + pid + '}'} colgó ${put.map(([c]) => SPECIES[st.fish[c]].name).join(', ')} en la pared.`);
      endTurn(st);
      return true;
    }
    case 'shop': {
      if (p.at !== 'port' || p.shops.includes(a.shop) || !(a.tier >= 0 && a.tier <= 2) || !SHOP_DRAW[a.shop]) return false;
      const cost = shopCost(p, a.tier);
      if (p.bucks < cost) return false;
      p.bucks -= cost; p.shopDisc = 0; p.shops.push(a.shop);
      const [n, keep] = SHOP_DRAW[a.shop][a.tier];
      if (a.shop === 'tackle') {
        for (let i = 0; i < n; i++) drawTackle(st, p);
        endTurn(st);
        return true;
      }
      const deck = a.shop === 'rod' ? st.rodDeck : a.shop === 'reel' ? st.reelDeck : st.supDeck;
      const cards = draw(deck, n);
      if (cards.length <= keep) {
        (a.shop === 'rod' ? p.rods : a.shop === 'reel' ? p.reels : p.sups).push(...cards);
        endTurn(st);
      } else {
        p.pick = { shop: a.shop, cards, keep };
      }
      return true;
    }
    case 'pass': {
      p.passed = true;
      if (st.lastTurns === null) p.rewards++;
      log(st, `${'{' + pid + '}'} pasó.`);
      if (st.lastTurns !== null) { endDay(st); return true; }
      advance(st);
      return true;
    }
  }
  return false;
}

export function results(st: State): Result[] {
  if (st.final) return st.final.map((r) => ({ id: r.id, score: r.score }));
  return st.order.map((id) => ({ id, score: scoreOf(st.p[id], st.fish).total })).sort((a, b) => b.score - a.score);
}

// ---------- vistas ----------
export interface PubPlayer {
  id: PlayerId;
  bucks: number;
  at: 'sea' | 'port';
  depth: Depth;
  dice: Die[];
  handN: number;
  wall: (string | null)[];
  regretN: number;
  dinkN: number;
  supN: number;
  rods: number[];
  reels: number[];
  rod: number | null;
  reel: number | null;
  worms: boolean;
  lifeboat: boolean;
  passed: boolean;
  declared: boolean;
  preserver: boolean;
  busy: boolean;
}
export interface SeaView { d: Depth; n: number; top: { size: Size } | { sp: string; diff: number } | null }

export interface Mine {
  hand: { card: number; sp: string; val: number }[];
  regrets: number[];
  regretVal: number;
  dinks: number[];
  sups: number[];
  rewards: number;
  muster: Muster | null;
  portRegret: boolean;
  peek: { shoal: number; sp: string } | null;
  pick: PState['pick'];
  shops: Shop[];
  shopDisc: number;
  reach: number;
  sinkFree: boolean;
  /** Dificultad para vos de cada cardumen destapado (con tus cañas). */
  diffs: (number | null)[];
}

export interface View {
  ti: number;
  day: number;
  phase: Phase;
  order: PlayerId[];
  first: PlayerId;
  cur: PlayerId | null;
  lastTurns: number | null;
  free: boolean;
  declarer: PlayerId | null;
  thrower: PlayerId | null;
  sea: SeaView[];
  hook: { shoal: number; sp: string; need: number } | null;
  bag: Record<Tackle, number>;
  decks: { regret: number; dink: number; rod: number; reel: number; sup: number };
  graves: Record<Depth, number>;
  players: PubPlayer[];
  log: string[];
  ev: Ev;
  me: Mine | null;
  final?: (FinalRow & { regrets: number[]; wallSp: (string | null)[]; handSp: string[] })[];
}

/** Cada jugador recibe solo lo suyo: las culpas, la mano y lo que espió con la lata de los demás nunca viajan. */
export function view(st: State, pid: PlayerId): View {
  const me = st.p[pid];
  const sea: SeaView[] = st.sea.map((s, i) => {
    if (!s.cards.length) return { d: s.d, n: 0, top: null };
    const card = s.cards[s.cards.length - 1]; const sp = SPECIES[st.fish[card]];
    return { d: s.d, n: s.cards.length, top: s.up ? { sp: sp.id, diff: me ? difficulty(st, me, i, card) : sp.diff ?? 0 } : { size: sp.size } };
  });
  const v: View = {
    ti: st.day, day: st.day, phase: st.phase, order: st.order, first: st.order[st.first % st.order.length],
    cur: st.cur, lastTurns: st.lastTurns, free: st.free, declarer: st.phase === 'declare' ? declarer(st)?.id ?? null : null,
    thrower: st.thrower, sea,
    hook: st.hook ? { shoal: st.hook.shoal, sp: st.fish[st.hook.card], need: difficulty(st, st.p[st.cur!], st.hook.shoal, st.hook.card, st.hook.mod) } : null,
    bag: st.bag,
    decks: { regret: st.regretDeck.length, dink: st.dinkDeck.length, rod: st.rodDeck.length, reel: st.reelDeck.length, sup: st.supDeck.length },
    graves: st.graves,
    players: st.order.map((id) => {
      const p = st.p[id];
      return {
        id, bucks: p.bucks, at: p.at, depth: p.depth, dice: p.dice, handN: p.hand.length,
        wall: p.wall.map((c) => (c === null ? null : st.fish[c])), regretN: p.regrets.length, dinkN: p.dinks.length,
        supN: p.sups.length, rods: p.rods, reels: p.reels, rod: p.rod, reel: p.reel, worms: p.worms, lifeboat: p.lifeboat,
        passed: p.passed, declared: p.declared, preserver: st.preserver === id, busy: !!(p.muster || p.pick || p.peek),
      };
    }),
    log: st.log.slice(-12), ev: st.ev, me: null,
  };
  if (me) {
    v.me = {
      hand: me.hand.map((c) => ({ card: c, sp: st.fish[c], val: fishValue(me, st.fish[c]) })),
      regrets: me.regrets.slice(), regretVal: regretVal(me), dinks: me.dinks.slice(), sups: me.sups.slice(),
      rewards: me.rewards, muster: me.muster, portRegret: me.portRegret,
      peek: me.peek ? { shoal: me.peek.shoal, sp: st.fish[me.peek.card] } : null,
      pick: me.pick, shops: me.shops, shopDisc: me.shopDisc + mad(me).disc, reach: reach(me),
      sinkFree: hasReel(me, 'sinker') && !me.sinkUsed,
      diffs: st.sea.map((s, i) => (s.up && s.cards.length ? difficulty(st, me, i, s.cards[s.cards.length - 1]) : null)),
    };
  }
  if (st.final) {
    v.final = st.final.map((r) => ({
      ...r, regrets: st.p[r.id].regrets.slice(), wallSp: st.p[r.id].wall.map((c) => (c === null ? null : st.fish[c])),
      handSp: st.p[r.id].hand.map((c) => st.fish[c]),
    }));
  }
  return v;
}

export { MADNESS };
