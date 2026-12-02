// Motor de Heavy is the Crown: estado, oro, corona, turnos, pasos pendientes y sellos.
// Corre en el celu del anfitrión y no depende de React ni del navegador.
import { gameNow } from '../../core/clock';
import type { PlayerId, Result } from '../../core/types';
import { shuffle } from '../../lib/util';
import { CARD, CARDS, type Deck } from './cards';

// ---------- reloj y azar (los tests los reemplazan) ----------
let clock = () => gameNow();
let rng = () => Math.random();
export function __setClock(fn: () => number) { clock = fn; }
export function __setRng(fn: () => number) { rng = fn; }
export const now = () => clock();
export const d6 = () => 1 + Math.floor(rng() * 6);
export function rshuffle<T>(a: readonly T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

// ---------- constantes ----------
export const ROUNDS = 4;
export const HAND = 8;
export const GOLD_MAX = 2000;
export const NEG_GIVE_MAX = 400;
export const T_SEALS = 30_000;
export const T_NEG = 120_000;
export const T_REACT = 10_000;
export const T_VOTE = 15_000;
export const T_ACCUSE = 30_000;
export const T_COBRO = 60_000;

// ---------- tipos ----------
export type Seal = 'leal' | 'cons';
export type Phase = 'seals' | 'turns' | 'negotiation' | 'accuse' | 'cobro';
export interface Card { uid: string; id: string }
export interface Knight { card: Card; on: PlayerId; by: PlayerId }
export interface Status { kind: 'aislado' | 'desterrado' | 'ojo' | 'marea'; pid: PlayerId; until: PlayerId; with?: PlayerId }
export interface Feud { owner: PlayerId; a: PlayerId; b: PlayerId; card: Card }
export interface Debt { creditor: PlayerId; debtor: PlayerId; card: Card }
export interface Bet { owner: PlayerId; kind: 'reflexion' | 'explorador'; who: PlayerId; round: number; card: Card }
export interface Mark { kind: 'canLeal' | 'castigo'; pid: PlayerId; amount: number; round: number }
export interface Offer { id: number; from: PlayerId; to: PlayerId; uids: string[] }
export interface Peek { n: number; title: string; lines: string[]; cards?: string[] }

/** Contexto de una carta que se está resolviendo. */
export interface Ctx {
  card: string;
  uid: string;
  by: PlayerId;
  t: string[];
  mode?: string;
  stage: string;
  data: Record<string, unknown>;
}

export type StepKind = 'react' | 'choice' | 'vote' | 'support' | 'coronador' | 'pick' | 'discardDown' | 'chivo' | 'roll';

/** Una tirada de dado, para que todos los celus la animen. */
export interface Roll { n: number; pid: PlayerId; value: number; label: string }
/** Resumen público de algo que tocó a varios a la vez (por ejemplo, la Peste Negra), para mostrarlo claro en todos los celus. */
export interface Report { n: number; title: string; lines: { text: string; tone?: 'good' | 'bad' }[] }
/** La última carta jugada, para mostrarla en todas las pantallas (card null = caballero boca abajo). */
export interface LastPlay { n: number; by: PlayerId; card: string | null; t: PlayerId[] }

/** Algo que la app le pregunta a uno o varios jugadores, con plazo. */
export interface Step {
  id: number;
  kind: StepKind;
  who: PlayerId[];
  deadline: number;
  title: string;
  text: string;
  options: { k: string; label: string }[];
  answers: Record<PlayerId, string>;
  /** support: apoyos necesarios. pick y discardDown: cuántas cartas. */
  need: number;
  /** pick: de qué mano se elige. */
  owner?: PlayerId;
  /** Las respuestas se ven en público (votos y apoyos). */
  open: boolean;
  def: string;
  ctx: Ctx;
}

export interface CobroLine { pid: PlayerId; seal: Seal | null; delta: number; note: string }

export interface State {
  players: PlayerId[];
  seats: PlayerId[];
  king: PlayerId;
  gold: Record<PlayerId, number>;
  hands: Record<PlayerId, Card[]>;
  decks: Record<Deck, Card[]>;
  discard: Record<Deck, Card[]>;
  round: number;
  dir: 1 | -1;
  phase: Phase;
  deadline: number;
  startSeat: number;
  turnIdx: number;
  cur: PlayerId | null;
  playsLeft: number;
  seals: Record<PlayerId, Seal | null>;
  crownFell: boolean;
  flags: { llamado: boolean; edicto: boolean };
  knights: Knight[];
  statuses: Status[];
  feuds: Feud[];
  debts: Debt[];
  bets: Bet[];
  marks: Mark[];
  pending: Step[];
  seq: number;
  neg: { given: Record<PlayerId, number>; ready: Record<PlayerId, boolean>; offers: Offer[] } | null;
  accused: { pid: PlayerId; shown: Seal } | null;
  cobro: { lines: CobroLine[]; fell: boolean; accused: { pid: PlayerId; shown: Seal } | null; notes: string[] } | null;
  log: { n: number; text: string }[];
  priv: Record<PlayerId, Peek[]>;
  ev: { n: number; type: string; who?: PlayerId };
  rolls: Roll[];
  report: Report | null;
  lastPlay: LastPlay | null;
  done: boolean;
  debug: boolean;
}

// ---------- utilidades ----------
export const nobles = (st: State) => st.seats.filter((p) => p !== st.king);
export const isNoble = (st: State, p: PlayerId) => st.players.includes(p) && p !== st.king;
/** Nombre de un jugador en el registro: la pantalla de cada celu lo reemplaza por el nombre real. */
export const nm = (_st: State, p: PlayerId) => `{{${p}}}`;
export const cardName = (id: string) => CARD[id]?.name ?? id;
const seatOf = (st: State, p: PlayerId) => st.seats.indexOf(p);
const mod = (a: number, n: number) => ((a % n) + n) % n;

export function log(st: State, text: string) {
  st.log.push({ n: (st.log.at(-1)?.n ?? 0) + 1, text });
  if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
}
export function peek(st: State, pid: PlayerId, title: string, lines: string[], cards?: string[]) {
  const list = (st.priv[pid] ??= []);
  list.push({ n: (list.at(-1)?.n ?? 0) + 1, title, lines, cards });
  if (list.length > 6) list.splice(0, list.length - 6);
}
export function bump(st: State, type: string, who?: PlayerId) { st.ev = { n: st.ev.n + 1, type, who }; }

/** Tira un dado por un jugador: queda en el registro y todos los celus lo animan. */
export function report(st: State, title: string, lines: Report['lines']) {
  st.report = { n: (st.report?.n ?? 0) + 1, title, lines };
}

export function rollFor(st: State, pid: PlayerId, label: string): number {
  const value = d6();
  st.rolls.push({ n: (st.rolls.at(-1)?.n ?? 0) + 1, pid, value, label });
  if (st.rolls.length > 12) st.rolls.splice(0, st.rolls.length - 12);
  log(st, `🎲 ${nm(st, pid)} saca ${value} (${label}).`);
  return value;
}

// ---------- mazos ----------
let uidSeq = 0;
function buildDeck(deck: Deck): Card[] {
  const out: Card[] = [];
  for (const c of CARDS) if (c.deck === deck) for (let i = 0; i < c.copies; i++) out.push({ uid: `${c.id}-${++uidSeq}-${Math.floor(rng() * 1e6).toString(36)}`, id: c.id });
  return rshuffle(out);
}
export function deckOf(st: State, p: PlayerId): Deck { return p === st.king ? 'king' : 'noble'; }
export function discardCard(st: State, c: Card) { st.discard[CARD[c.id].deck].push(c); }
export function drawOne(st: State, deck: Deck): Card | null {
  if (!st.decks[deck].length) {
    if (!st.discard[deck].length) return null;
    st.decks[deck] = rshuffle(st.discard[deck]);
    st.discard[deck] = [];
  }
  return st.decks[deck].pop() ?? null;
}
export function draw(st: State, p: PlayerId, n: number) {
  for (let i = 0; i < n; i++) { const c = drawOne(st, deckOf(st, p)); if (!c) return; st.hands[p].push(c); }
}
export function refill(st: State, p: PlayerId) { if (st.hands[p].length < HAND) draw(st, p, HAND - st.hands[p].length); }
export function removeFromHand(st: State, p: PlayerId, uid: string): Card | null {
  const h = st.hands[p]; const i = h.findIndex((c) => c.uid === uid);
  return i < 0 ? null : h.splice(i, 1)[0];
}
export const holds = (st: State, p: PlayerId, id: string) => st.hands[p]?.find((c) => c.id === id) ?? null;

// ---------- oro ----------
/** Gana del banco (con tope: lo que sobra vuelve al banco). */
export function gain(st: State, p: PlayerId, amt: number) { st.gold[p] = Math.min(GOLD_MAX, st.gold[p] + Math.max(0, amt)); }
/** Pierde al banco, sin bajar de 0. Devuelve cuánto perdió de verdad. */
export function lose(st: State, p: PlayerId, amt: number): number { const x = Math.min(st.gold[p], Math.max(0, amt)); st.gold[p] -= x; return x; }
/** Pasa oro de uno a otro, sin bajar de 0 y con tope. */
export function move(st: State, from: PlayerId, to: PlayerId, amt: number): number { const x = lose(st, from, amt); gain(st, to, x); return x; }

const hasStatus = (st: State, kind: Status['kind'], p: PlayerId) => st.statuses.find((s) => s.kind === kind && s.pid === p);

/**
 * ¿Puede "by" tocar a "victim" (sacarle oro o mirarle algo)? Aplica Aislamiento, Marea Cambiante y el Ojo del Rey.
 * traicion: la Marea no cuenta para la Traición.
 */
export function canTouch(st: State, by: PlayerId, victim: PlayerId, what: 'gold' | 'peek', traicion = false): boolean {
  if (by === victim) return true;
  if (hasStatus(st, 'aislado', victim)) { log(st, `${nm(st, victim)} está aislado: no le pasa nada.`); return false; }
  if (what === 'gold' && !traicion) {
    const m = hasStatus(st, 'marea', by);
    if (m && m.with !== victim) { log(st, `Por la Marea Cambiante, ${nm(st, by)} solo le puede sacar oro a ${nm(st, m.with!)}.`); return false; }
  }
  if (hasStatus(st, 'ojo', victim) && isNoble(st, by)) {
    const x = lose(st, by, 100);
    log(st, `El Ojo del Rey cuida a ${nm(st, victim)}: ${nm(st, by)} paga ${x} al banco.`);
  }
  return true;
}
/** Una carta de "by" le saca oro a "victim" para "to" (por defecto, para by). */
export function take(st: State, by: PlayerId, victim: PlayerId, amt: number, to: PlayerId = by, traicion = false): number {
  if (!canTouch(st, by, victim, 'gold', traicion)) return 0;
  return move(st, victim, to, amt);
}
/** Una carta de "by" le hace perder oro a "victim" al banco. */
export function hit(st: State, by: PlayerId, victim: PlayerId, amt: number): number {
  if (by !== victim && hasStatus(st, 'aislado', victim)) { log(st, `${nm(st, victim)} está aislado: no le pasa nada.`); return 0; }
  return lose(st, victim, amt);
}

// ---------- pasos pendientes ----------
export function push(st: State, s: Omit<Step, 'id' | 'answers' | 'deadline' | 'open' | 'need' | 'def' | 'options'> & Partial<Pick<Step, 'deadline' | 'open' | 'need' | 'def' | 'options'>> & { ms?: number }) {
  const { ms, ...rest } = s;
  const step: Step = { options: [], need: 1, open: false, def: 'pass', ...rest, id: ++st.seq, answers: {}, deadline: s.deadline ?? now() + (ms ?? T_VOTE) };
  st.pending.push(step);
  bump(st, 'prompt');
  return step;
}

// ---------- corona ----------
export function checkCrown(st: State) {
  for (let guard = 0; guard < 6; guard++) {
    const kg = st.gold[st.king];
    const over = nobles(st).filter((p) => st.gold[p] > kg);
    if (!over.length) return;
    const top = Math.max(...over.map((p) => st.gold[p]));
    let cands = over.filter((p) => st.gold[p] === top);
    if (cands.length > 1) {
      // Empate: tiran todos; el más alto asciende y el resto pierde 100.
      let winner: PlayerId | null = null; let pool = cands;
      log(st, 'Empate por la corona: se desempata con el dado.');
      while (!winner) {
        const rolls = pool.map((p) => ({ p, r: rollFor(st, p, 'Desempate por la corona') }));
        const best = Math.max(...rolls.map((x) => x.r));
        const tops = rolls.filter((x) => x.r === best).map((x) => x.p);
        if (tops.length === 1) winner = tops[0]; else pool = tops;
      }
      for (const p of cands) if (p !== winner) { const x = lose(st, p, 100); log(st, `${nm(st, p)} pierde ${x} por perder el desempate.`); }
      cands = [winner];
    }
    ascend(st, cands[0]);
  }
}

export function ascend(st: State, a: PlayerId) {
  const old = st.king;
  const ia = seatOf(st, a); const ik = seatOf(st, old);
  st.seats[ia] = old; st.seats[ik] = a;
  // La Bomba Real no puede quedar en manos de un rey.
  const bomba = st.hands[a].findIndex((c) => c.id === 'bombaReal');
  if (bomba >= 0) discardCard(st, st.hands[a].splice(bomba, 1)[0]);
  [st.hands[a], st.hands[old]] = [st.hands[old], st.hands[a]];
  st.king = a;
  // Los caballeros duran lo que dura el mandato: los del rey anterior se descartan sin mostrarse.
  const fallen = st.knights.filter((k) => k.by === old);
  if (fallen.length) {
    for (const k of fallen) discardCard(st, k.card);
    st.knights = st.knights.filter((k) => k.by !== old);
  }
  st.seals[a] = null; st.seals[old] = null;
  st.debts = st.debts.filter((d) => { if (d.creditor === a) { discardCard(st, d.card); return false; } return true; });
  if (st.phase === 'turns' || st.phase === 'negotiation' || st.phase === 'accuse') st.crownFell = true;
  if (st.neg) st.neg.offers = st.neg.offers.filter((o) => o.from !== a && o.to !== a);
  if (st.phase === 'turns' && (st.cur === a || st.cur === old)) st.playsLeft = 0;
  log(st, `👑 ${nm(st, a)} tiene más oro que ${nm(st, old)} y es el nuevo rey. Cambian de lugar y de mano.`);
  if (fallen.length) log(st, `🛡️ Los caballeros de ${nm(st, old)} se retiran con su mandato (${fallen.length}).`);
  bump(st, 'crown', a);
}

// ---------- armado ----------
export function create(ids: PlayerId[], opts: { debug: boolean }): State {
  const seats = shuffle(ids);
  const king = seats[Math.floor(rng() * seats.length)];
  const st: State = {
    players: ids.slice(), seats, king,
    gold: Object.fromEntries(ids.map((p) => [p, p === king ? 1000 : 600])),
    hands: Object.fromEntries(ids.map((p) => [p, [] as Card[]])),
    decks: { king: buildDeck('king'), noble: buildDeck('noble') },
    discard: { king: [], noble: [] },
    round: 1, dir: 1, phase: 'seals', deadline: now() + T_SEALS,
    startSeat: 0, turnIdx: 0, cur: null, playsLeft: 0,
    seals: Object.fromEntries(ids.map((p) => [p, null])),
    crownFell: false, flags: { llamado: false, edicto: false },
    knights: [], statuses: [], feuds: [], debts: [], bets: [], marks: [],
    pending: [], seq: 0, neg: null, accused: null, cobro: null,
    log: [], priv: {}, ev: { n: 0, type: 'start' }, done: false, debug: !!opts.debug, rolls: [], report: null, lastPlay: null,
  };
  ids.forEach((p) => refill(st, p));
  log(st, `👑 ${nm(st, king)} arranca con 1000 de oro y es el rey. El resto arranca con 600.`);
  return st;
}

// ---------- fases ----------
export function startRound(st: State) {
  st.phase = 'seals'; st.deadline = now() + T_SEALS;
  st.crownFell = false; st.flags = { llamado: false, edicto: false };
  st.accused = null; st.cobro = null;
  for (const p of st.players) st.seals[p] = null;
  for (const f of st.feuds) { gain(st, f.owner, 200); log(st, `Mala Sangre: ${nm(st, f.owner)} gana 200 (${nm(st, f.a)} y ${nm(st, f.b)} siguen peleados).`); }
  for (const d of st.debts) { const x = move(st, d.debtor, d.creditor, 100); log(st, `Deuda: ${nm(st, d.debtor)} le paga ${x} a ${nm(st, d.creditor)}.`); }
  log(st, `— Ronda ${st.round} de ${ROUNDS}. Cada noble elige su sello en secreto. —`);
  bump(st, 'round');
  checkCrown(st);
}

export function sealsDone(st: State) {
  for (const p of nobles(st)) if (!st.seals[p]) st.seals[p] = 'leal';
  st.phase = 'turns';
  st.crownFell = false;
  st.startSeat = seatOf(st, st.king);
  st.turnIdx = 0;
  startTurn(st);
}

export function startTurn(st: State) {
  const n = st.seats.length;
  while (st.turnIdx < n) {
    const p = st.seats[mod(st.startSeat + st.turnIdx * st.dir, n)];
    st.statuses = st.statuses.filter((s) => s.kind === 'desterrado' || s.until !== p);
    const exile = st.statuses.findIndex((s) => s.kind === 'desterrado' && s.pid === p);
    if (exile >= 0) {
      st.statuses.splice(exile, 1);
      log(st, `${nm(st, p)} está desterrado y se saltea el turno.`);
      st.turnIdx++;
      continue;
    }
    st.cur = p;
    st.playsLeft = p === st.king ? 3 : 2;
    bump(st, 'turn', p);
    return;
  }
  st.cur = null;
  startNegotiation(st);
}

/** Termina el turno: todos vuelven a 8; si el que jugaba tiene de más, descarta. */
export function endTurn(st: State) {
  const p = st.cur;
  for (const q of st.players) if (q !== p) refill(st, q);
  if (p) {
    refill(st, p);
    const extra = st.hands[p].length - HAND;
    if (extra > 0) {
      push(st, { kind: 'discardDown', who: [p], owner: p, need: extra, title: 'Descartá', text: `Tenés ${extra} ${extra === 1 ? 'carta' : 'cartas'} de más. Elegí cuáles descartar.`, ctx: { card: '_endTurn', uid: '', by: p, t: [], stage: 'main', data: {} }, ms: 60_000 });
      return;
    }
  }
  st.turnIdx++;
  startTurn(st);
}

export function startNegotiation(st: State) {
  st.phase = 'negotiation'; st.deadline = now() + T_NEG;
  st.neg = { given: {}, ready: {}, offers: [] };
  log(st, '— Negociación: 2 minutos para pasarse oro, cambiar cartas y prometer cosas. —');
  bump(st, 'negotiation');
}

export function startAccuse(st: State) {
  st.phase = 'accuse'; st.deadline = now() + T_ACCUSE; st.neg = null;
  log(st, `— ${nm(st, st.king)} decide si acusa a alguien. —`);
  bump(st, 'accuse', st.king);
}

/** Resultado del cobro de sellos. */
export function doCobro(st: State) {
  const fell = st.crownFell;
  const lines: CobroLine[] = [];
  const notes: string[] = [];
  const acc = st.accused;
  for (const p of nobles(st)) {
    const seal = st.seals[p];
    if (!seal) { lines.push({ pid: p, seal: null, delta: 0, note: 'sin sello' }); continue; }
    const before = st.gold[p];
    let note = '';
    const wins = seal === 'leal' ? !fell : fell;
    if (wins) {
      if (acc && acc.pid === p && acc.shown === 'cons') { note = 'acusado: no cobra'; }
      else { const amt = seal === 'leal' ? (st.flags.edicto ? 250 : 150) : (st.flags.llamado ? 400 : 250); gain(st, p, amt); note = `+${amt}`; }
    } else { lose(st, p, 100); note = '−100'; }
    lines.push({ pid: p, seal, delta: st.gold[p] - before, note });
  }
  // Marcas del rey que se resuelven en el cobro.
  for (const m of st.marks.filter((x) => x.round === st.round)) {
    if (st.seals[m.pid] !== 'cons' || m.pid === st.king) continue;
    const x = move(st, m.pid, st.king, m.amount);
    notes.push(m.kind === 'canLeal' ? `${nm(st, m.pid)} era Conspirador: le devuelve ${x} al rey (Can Leal).` : `${nm(st, m.pid)} era Conspirador: pierde ${x} más para el rey (Castigo Ejemplar).`);
  }
  st.marks = st.marks.filter((x) => x.round !== st.round);
  checkCrown(st);
  // Apuestas que vencen en esta ronda.
  for (const b of st.bets.filter((x) => x.round === st.round)) {
    if (b.kind === 'explorador' && st.king === b.who) { gain(st, b.owner, 300); notes.push(`Explorador: ${nm(st, b.owner)} acertó que ${nm(st, b.who)} iba a ser rey. +300.`); }
    else { const x = lose(st, b.owner, 100); notes.push(`${cardName(b.kind)}: ${nm(st, b.owner)} no acertó. −${x}.`); }
    discardCard(st, b.card);
  }
  st.bets = st.bets.filter((x) => x.round !== st.round);
  checkCrown(st);
  st.cobro = { lines, fell, accused: acc, notes };
  st.phase = 'cobro'; st.deadline = now() + T_COBRO;
  log(st, fell ? '— Cobro: la corona cayó. Ganan los Conspiradores. —' : '— Cobro: la corona se sostuvo. Ganan los Leales. —');
  for (const t of notes) log(st, t);
  bump(st, 'cobro');
}

export function nextRound(st: State) {
  if (st.round >= ROUNDS) {
    st.done = true; st.phase = 'cobro';
    log(st, `🏁 Fin de la partida. ${nm(st, st.king)} se queda con la corona.`);
    bump(st, 'done');
    return;
  }
  st.round++; st.dir = st.dir === 1 ? -1 : 1;
  startRound(st);
}

export function results(st: State): Result[] {
  return st.players.map((id) => ({ id, score: st.gold[id] }))
    .sort((a, b) => b.score - a.score || (a.id === st.king ? -1 : b.id === st.king ? 1 : 0));
}
