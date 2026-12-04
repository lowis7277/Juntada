// Four Souls: acciones, validación y vistas por jugador. Corre en el celu del anfitrión, sin React.
// Reglas y decisiones en docs/four-souls.md.
import type { PlayerId, Result } from '../../core/types';
import { def, EXPS, pool, type Exp } from './cards';
import { abilitiesOf, abilReady, charItem, couldRespond, FX, getFx, lootPlays, playLoot, shielded, useAbil, useRoom, roomAbilReady, ABIL } from './effects';
import * as E from './engine';
import {
  active, allMons, atkOf, attackable, behave, bump, findMon, hpLeft, log, maxHp, monAtk, monDef, monEv, monLeft, nm, now,
  rshuffle, soulsOf, uid,
  type Ask, type Card, type LogLine, type Phase, type State,
} from './engine';
import { declareEnd, fire, H, job, layer, pass, pushStack, roll, rollMod, run, shopCost, startGame, tickWindow } from './flow';
import { scene, type SceneK } from './scenes';
import './exp_gb';
import './exp_fsp';
import './exp_promo';
import './exp_wz';
import './exp_rq';
import './exp_rq2';

export type { State } from './engine';
export { __setNow, __setRng } from './engine';

export type Action =
  | { t: 'setup'; ti: number; mode: 'free' | 'three'; bonus: boolean; exps?: Exp[]; rooms?: boolean; noSouls?: string[] }
  | { t: 'ans'; id: number; pick: string[]; cancel?: boolean }
  | { t: 'loot'; ti: number; uid: string }
  | { t: 'use'; ti: number; uid: string; ab: number }
  | { t: 'attack'; ti: number; slot: Target }
  | { t: 'buy'; ti: number; slot: number | 'deck' }
  | { t: 'end'; ti: number }
  | { t: 'pass'; uid: string }
  | { t: 'give'; ti: number; to: PlayerId; n: number }
  /** Usar una habilidad de una habitación (solo el jugador activo). */
  | { t: 'room'; ti: number; uid: string; ab: number }
  /** Solo en el modo prueba: salta a una escena armada para probar (scenes.ts). */
  | { t: 'scene'; ti: number; k: SceneK };

export function create(ids: PlayerId[], opts: { debug: boolean } = { debug: false }): State {
  return E.create(ids, opts);
}
export const isDone = (st: State) => st.phase === 'done';

export function results(st: State): Result[] {
  const pts = (p: PlayerId) => (p === st.winner ? 100 : 0) + soulsOf(st.P[p]);
  const sorted = st.seats.slice().sort((a, b) => pts(b) - pts(a));
  return sorted.map((p) => ({ id: p, place: 1 + sorted.filter((q) => pts(q) > pts(p)).length, score: soulsOf(st.P[p]) }));
}

/** Puede hacer cosas de su turno: es el activo y no hay nada pendiente. */
export function canMain(st: State, p: PlayerId) {
  return st.phase === 'play' && active(st) === p && !st.stack.length && !st.frames.some((f) => f.length) && !st.asks.length
    && !st.win && !st.turn.ending && !st.P[p].dead;
}
/** Puede responder: hay una ventana abierta. */
export function canRespond(st: State, p: PlayerId) {
  return st.phase === 'play' && !!st.win && !st.asks.length && !st.frames.some((f) => f.length && !f[0].wait) && !shielded(st, p);
}
const canPlay = (st: State, p: PlayerId) => canMain(st, p) || canRespond(st, p);

/** A qué se ataca: un espacio de monstruo, el mazo, una habitación ("r0"), un jugador ("p:<id>") o un Punching Bag ("b:<uid>"). */
export type Target = number | 'deck' | string;
/** A qué jugadores se puede atacar y con qué evasión (Murder!, The Siren, Battle Royale, Golden Idol…). */
export function playerTargets(st: State, p: PlayerId): { q: PlayerId; ev: number }[] {
  const out: { q: PlayerId; ev: number }[] = [];
  const rooms = E.roomsIn(st).map((r) => r.id);
  const mons = allMons(st).map((x) => x.m.id);
  const white = st.seats.some((q) => E.has(st.P[q], 't/white-proglottid'));
  for (const q of st.seats) {
    if (q === p || st.P[q].dead) continue;
    const Q = st.P[q];
    const evs: number[] = [];
    if (st.turn.f.murder) evs.push(4);
    if (mons.includes('m/the-siren') || mons.includes('m/mega-satan')) evs.push(4);
    if (rooms.includes('r/battle-royale')) evs.push(3);
    if (rooms.includes('r/battle-royale-3')) evs.push(4);
    if (rooms.includes('r/battle-royale-2')) evs.push(5);
    if (Q.curses.some((c) => c.id === 'm/curse-of-the-suspicious')) evs.push(3);
    if (E.has(Q, 't/golden-idol') || Q.items.some((it) => it.id === 'm/golden-idol')) evs.push(4);
    if (Q.f.cheep) evs.push(3);
    if (white && st.eggs[`p:${q}`]) evs.push(4);
    if (E.has(st.P[p], 't/backstabber') && soulsOf(Q) > soulsOf(st.P[p])) evs.push(3);
    if (st.turn.f.lustFor === q) evs.push(4);
    if (evs.length) out.push({ q, ev: Math.min(...evs) });
  }
  return out;
}
/** Los ataques que el activo todavía tiene que hacer (Krampus, Gish, Blind Rage, Cheep Cheep Cheep…). */
export function mustTargets(st: State, p: PlayerId): Target[] {
  const done: string[] = st.turn.f.atkd ?? [];
  const out: Target[] = [];
  st.mons.forEach((pile, i) => {
    const m = pile[pile.length - 1];
    if (!m || !attackable(m) || done.includes(`m:${m.uid}`)) return;
    if (['m/krampus', 'm/gish', 'm/the-harbingers'].includes(m.id) || (m.id === 'm/ultra-pride' && m.counters >= 6)) out.push(i);
  });
  const rooms = E.roomsIn(st).map((r) => r.id);
  if ((rooms.includes('r/blind-rage') || allMons(st).some((x) => x.m.id === 'm/exp-sito')) && !done.includes('deck')) out.push('deck');
  for (const q of st.seats) if (q !== p && st.P[q].f.cheep && !done.includes(`p:${q}`) && !st.P[q].dead) out.push(`p:${q}`);
  if (st.turn.f.lustFor && !done.includes(`p:${st.turn.f.lustFor}`) && !st.P[st.turn.f.lustFor].dead) out.push(`p:${st.turn.f.lustFor}`);
  if (!out.length && !done.length && (rooms.includes('r/blood-lust') || st.P[p].curses.some((c) => c.id === 'm/curse-of-blood-lust'))) return allTargets(st, p);
  return out;
}
function allTargets(st: State, p: PlayerId): Target[] {
  const out: Target[] = [];
  st.mons.forEach((pile, i) => { const m = pile[pile.length - 1]; if (m && attackable(m)) out.push(i); });
  out.push('deck');
  st.rooms.forEach((pile, i) => { const r = pile[pile.length - 1]; if (r && def(r.id).ev != null) out.push(`r${i}`); });
  for (const { q } of playerTargets(st, p)) out.push(`p:${q}`);
  for (const q of st.seats) if (q !== p) for (const it of st.P[q].items) if (it.mon) out.push(`b:${it.uid}`);
  return out;
}
/** A qué se puede atacar ahora. */
export function attackTargets(st: State, p: PlayerId): Target[] {
  if (!canMain(st, p)) return [];
  if (st.turn.atk <= 0) return st.turn.f.goldKey ? ['deck'] : [];
  if (st.turn.mustDeck > 0) return ['deck'];
  const manual = st.turn.manual ? findMon(st, st.turn.manual) : null;
  if (manual) return [manual.slot];
  // Tax for the Mighty: los que tienen más almas pagan 2¢ a cada otro para atacar.
  if (E.hasRoom(st, 'r/tax-for-the-mighty')) {
    const hi = Math.max(...st.seats.map((q) => soulsOf(st.P[q])));
    if (hi > 0 && soulsOf(st.P[p]) === hi && st.P[p].cents < 2 * (st.seats.length - 1)) return [];
  }
  const must = mustTargets(st, p);
  if (must.length) return must;
  const out = allTargets(st, p);
  if (st.turn.f.deckOnly) return out.filter((t) => t === 'deck');
  return out;
}
export function buyTargets(st: State, p: PlayerId): (number | 'deck')[] {
  if (!canMain(st, p) || st.turn.buy <= 0) return [];
  const out: (number | 'deck')[] = [];
  st.shop.forEach((c, i) => { if (c && st.P[p].cents >= shopCost(st, p, i)) out.push(i); });
  if (st.P[p].cents >= 10) out.push('deck');
  return out;
}
/** Puede terminar el turno (o tiene que atacar todavía). */
export function canEnd(st: State, p: PlayerId) {
  if (!canMain(st, p)) return false;
  const t = st.turn;
  if (t.atk > 0 && (t.must > 0 || t.mustDeck > 0)) return false;
  if (t.atk > 0 && t.manual && findMon(st, t.manual)) return false;
  if (t.atk > 0 && mustTargets(st, p).length) return false;
  return true;
}

/** Por qué no se puede hacer algo de tu turno (null si se puede). Solo usa lo que ese jugador ve. */
function whyNotMain(st: State, p: PlayerId): string | null {
  if (st.phase !== 'play') return 'Todavía no empezó la partida.';
  if (st.P[p].dead) return 'Estás muerto: volvés a la vida al final del turno.';
  if (active(st) !== p) return `Es el turno de ${nm(active(st))}.`;
  if (st.win || st.stack.length) return 'Primero se tiene que resolver lo que está en la pila.';
  if (st.asks.length) return 'Hay que esperar a que alguien elija.';
  if (st.turn.ending || st.frames.some((f) => f.length)) return 'Se está terminando de resolver algo.';
  return null;
}
export function whyNot(st: State, p: PlayerId): { attack: string | null; buy: string | null; end: string | null; loot: string | null } {
  const main = whyNotMain(st, p);
  const t = st.turn;
  const P = st.P[p];
  const cheapest = Math.min(10, ...st.shop.map((c, i) => (c ? shopCost(st, p, i) : 99)));
  const attack = main ?? (t.atk <= 0 ? 'Ya atacaste este turno.' : attackTargets(st, p).length ? null : 'No hay nada a qué atacar.');
  const buy = main ?? (t.buy <= 0 ? 'Ya compraste este turno.' : P.cents < cheapest ? `Te faltan ${cheapest - P.cents}¢: lo más barato cuesta ${cheapest}¢.` : null);
  let end = main;
  if (!end && !canEnd(st, p)) end = t.manual && findMon(st, t.manual) ? 'Primero tenés que terminar de pelear con el monstruo que te tocó.' : 'Primero tenés que atacar: una carta te obliga.';
  let loot: string | null = null;
  if (!canPlay(st, p)) loot = active(st) === p ? (main ?? 'Ahora no podés jugar loot.') : 'Fuera de tu turno solo podés jugar loot cuando se abre "¿Respondés?".';
  else if (!lootPlays(st, p)) loot = 'Ya jugaste tu loot de este turno y tu personaje está usado.';
  else if (shielded(st, p)) loot = 'Trinity Shield: en el turno de su dueño no se puede jugar loot.';
  return { attack, buy, end, loot };
}

export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean } = { isHost: false }): boolean {
  if (!a || typeof a !== 'object' || st.phase === 'done' || !st.seats.includes(p)) return false;
  let ok: boolean;
  if (a.t === 'ans') ok = answer(st, p, a.id, a.pick, !!a.cancel);
  else if (a.t === 'pass') ok = typeof a.uid === 'string' && pass(st, p, a.uid);
  else {
    if (a.ti !== st.ti) return false;
    ok = doAction(st, p, a, ctx);
  }
  if (ok) { st.ti++; run(st); }
  return ok;
}

function answer(st: State, p: PlayerId, id: number, pick: unknown, cancel: boolean): boolean {
  const a = st.asks.find((x) => x.id === id);
  if (!a || a.pid !== p || !Array.isArray(pick) || !pick.every((k) => typeof k === 'string')) return false;
  if (cancel) {
    if (!a.cancel) return false;
    pick = ['__cancel'];
  } else {
    const keys = new Set(a.opts.map((o) => o.k));
    if (new Set(pick).size !== pick.length || !pick.every((k) => keys.has(k))) return false;
    if (pick.length < a.min || pick.length > a.max) return false;
  }
  st.asks = st.asks.filter((x) => x.id !== id);
  if (st.phase === 'pick') { pickChar(st, p, (pick as string[])[0]); return true; }
  for (const f of st.frames) {
    const j = f.find((x) => x.d?.ask === id);
    if (j) { j.ans = pick as string[]; delete j.d.ask; break; }
  }
  return true;
}

function doAction(st: State, p: PlayerId, a: Exclude<Action, { t: 'ans' } | { t: 'pass' }>, ctx: { isHost: boolean }): boolean {
  switch (a.t) {
    case 'setup': {
      if (st.phase !== 'setup' || !ctx.isHost) return false;
      const exps = Array.isArray(a.exps) ? EXPS.map((x) => x.k).filter((k) => a.exps!.includes(k)) : [];
      const noSouls = Array.isArray(a.noSouls) ? a.noSouls.filter((x) => typeof x === 'string') : [];
      st.opts = { mode: a.mode === 'free' ? 'free' : 'three', bonus: !!a.bonus && pool('soul', exps).some((c) => !noSouls.includes(c.id)), exps, rooms: a.rooms !== false, noSouls };
      E.buildDecks(st);
      startPick(st);
      return true;
    }
    case 'scene': return st.debug && scene(st, p, a.k);
    case 'loot': return canPlay(st, p) && playLoot(st, p, a.uid);
    case 'use': return canPlay(st, p) && typeof a.ab === 'number' && useAbil(st, p, a.uid, a.ab);
    case 'attack': {
      if (!attackTargets(st, p).includes(a.slot)) return false;
      if (st.turn.atk > 0) st.turn.atk--;
      if (st.turn.must > 0) st.turn.must--;
      if (a.slot === 'deck' && st.turn.mustDeck > 0) st.turn.mustDeck--;
      let label = 'Ataque al mazo de monstruos';
      const d: Record<string, any> = { slot: a.slot };
      const out = [];
      let key = 'deck';
      let m: E.Mon | null = null;
      if (typeof a.slot === 'number') m = st.mons[a.slot][st.mons[a.slot].length - 1];
      else if (a.slot.startsWith('r')) m = st.rooms[Number(a.slot.slice(1))]?.at(-1) ?? null;
      else if (a.slot.startsWith('b:')) m = E.findItem(st, a.slot.slice(2))?.it.mon ?? null;
      if (m) {
        d.mon = m.uid; d.slot = 'mon'; key = `m:${m.uid}`;
        if (st.turn.manual === m.uid) st.turn.manual = null;
        label = `Ataque a ${monDef(m).name}`;
        if (m.id === 'm/pride') out.push(job('choosePlayer', p, { then: 'discardLoot', n: 2, why: 'descarta 2 cartas de loot', src: m.id }));
      } else if (a.slot !== 'deck') {
        const q = String(a.slot).slice(2);
        d.mon = String(a.slot); d.slot = 'player'; key = d.mon;
        d.ev = playerTargets(st, p).find((x) => x.q === q)?.ev ?? 4;
        label = `Ataque a ${nm(q)}`;
      }
      (st.turn.f.atkd ??= []).push(key);
      // Tax for the Mighty: el que tiene más almas paga 2¢ a cada otro.
      if (E.hasRoom(st, 'r/tax-for-the-mighty')) {
        const hi = Math.max(...st.seats.map((q) => soulsOf(st.P[q])));
        if (hi > 0 && soulsOf(st.P[p]) === hi) for (const q of st.seats) if (q !== p) { const k = Math.min(2, st.P[p].cents); st.P[p].cents -= k; st.P[q].cents += k; }
      }
      // Blood Lust: la primera vez que declara un ataque, tiene que atacar una vez más.
      if (E.hasRoom(st, 'r/blood-lust') && st.turn.f.atkd.length === 1) { st.turn.atk++; st.turn.must++; }
      if (st.turn.f.sibling) { d.helpers = [st.turn.f.sibling]; delete st.turn.f.sibling; }
      pushStack(st, { uid: uid(st, 'k'), k: 'attack', p, label, d, id: m?.id });
      log(st, `${nm(p)} declara un ${label.charAt(0).toLowerCase()}${label.slice(1)}.`);
      bump(st, 'attack', p);
      // Bob's Brain: cada vez que declarás un ataque, tirás.
      for (const it of st.P[p].items) if (behave(it) === 't/bobs-brain') out.push(job('bobsBrain', p));
      out.push(...fire(st, 'declare', { p, m, deck: a.slot === 'deck', d }));
      layer(st, out);
      return true;
    }
    case 'buy': {
      if (!buyTargets(st, p).includes(a.slot)) return false;
      const cost = shopCost(st, p, a.slot);
      st.P[p].cents -= cost;
      if (a.slot !== 'deck' && cost === 0) { if (st.turn.f.freeBuy === p) delete st.turn.f.freeBuy; else if (!(st.turn.f.credit && !st.turn.f.bought)) st.turn.f.pity = true; }
      st.turn.buy--;
      const c = a.slot === 'deck' ? null : st.shop[a.slot];
      pushStack(st, { uid: uid(st, 'b'), k: 'buy', p, label: c ? `Compra de ${def(c.id).name}` : 'Compra del mazo de tesoros', id: c?.id, d: { slot: a.slot, uid: c?.uid, refund: cost } });
      log(st, `${nm(p)} compra ${c ? def(c.id).name : 'la de arriba del mazo de tesoros'} por ${cost}¢.`, c?.id);
      bump(st, 'buy', p, { card: c?.id });
      layer(st, fire(st, 'declareBuy', { p, slot: a.slot }));
      return true;
    }
    case 'end': {
      if (!canEnd(st, p)) return false;
      declareEnd(st, p);
      return true;
    }
    case 'room': {
      if (!canMain(st, p) || typeof a.ab !== 'number') return false;
      return useRoom(st, p, a.uid, a.ab);
    }
    case 'give': {
      const P = st.P[p];
      if (st.phase !== 'play' || !st.seats.includes(a.to) || a.to === p || !Number.isInteger(a.n) || a.n < 1 || a.n > P.cents) return false;
      P.cents -= a.n;
      st.P[a.to].cents += a.n;
      log(st, `${nm(p)} le da ${a.n}¢ a ${nm(a.to)}.`);
      bump(st, 'give', p, { v: a.n });
      return true;
    }
  }
  return false;
}

H.bobsBrain = (st, j) => {
  if (j.roll == null) { roll(st, j, "Bob's Brain"); return; }
  const v = j.roll;
  if (v <= 2) layer(st, [job('pickDamage', j.p, { n: 1, who: 'monster', src: 't/bobs-brain' })]);
  else if (v <= 4) layer(st, [job('pickDamage', j.p, { n: 1, who: 'player', src: 't/bobs-brain' })]);
  else layer(st, [job('dmg', j.p, { to: `p:${j.p}`, n: 1, src: 't/bobs-brain' })]);
};

// ---------- elegir personaje ----------
function startPick(st: State) {
  st.phase = 'pick';
  const all = pool('char', st.opts.exps).map((c) => c.id);
  if (st.opts.mode === 'three') {
    const per = Math.max(1, Math.min(3, Math.floor(all.length / st.seats.length)));
    const deck = rshuffle(all);
    st.seats.forEach((p, i) => { st.offers[p] = deck.slice(i * per, i * per + per); });
  } else {
    for (const p of st.seats) st.offers[p] = all.slice();
  }
  for (const p of st.seats) pushPickAsk(st, p);
  log(st, st.opts.mode === 'three' ? 'Cada uno elige su personaje entre los que le tocaron.' : 'Cada uno elige su personaje.');
  bump(st, 'pick');
}
function taken(st: State) { return new Set(st.seats.map((q) => st.P[q].char).filter(Boolean)); }
function pushPickAsk(st: State, p: PlayerId) {
  const t = taken(st);
  const opts = st.offers[p].filter((c) => !t.has(c)).map((c) => ({ k: c, label: def(c).name, card: c, card2: def(c).start ?? undefined, sub: def(c).start ? def(def(c).start!).name : 'Elige su objeto al empezar' }));
  st.asks = st.asks.filter((a) => a.pid !== p);
  st.asks.push({ id: ++st.seq, pid: p, title: 'Elegí tu personaje', text: 'Tocá uno para ver su objeto inicial. Mantené apretada una carta para leerla.', opts, min: 1, max: 1, confirm: 'Elegir', pub: `${nm(p)} está eligiendo personaje` });
}
function pickChar(st: State, p: PlayerId, c: string) {
  if (taken(st).has(c)) { pushPickAsk(st, p); return; }
  st.P[p].char = c;
  log(st, `${nm(p)} juega con ${def(c).name}.`, c);
  // A los demás se les saca el que ya eligió.
  for (const q of st.seats) if (!st.P[q].char && st.asks.some((a) => a.pid === q)) pushPickAsk(st, q);
  if (st.seats.every((q) => st.P[q].char)) { st.asks = []; startGame(st); }
}

// ---------- reloj ----------
export function tick(st: State, t: number): boolean {
  return tickWindow(st, t);
}

// ---------- vistas ----------
export interface ItemView { uid: string; id: string; as: string; charged: boolean; counters: number; eternal: boolean; abs: { label: string; ok: boolean }[] }
export interface MonView { uid: string; id: string; slot: number; hp: number; max: number; ev: number | null; atk: number; under: number; fight: boolean; attackable: boolean; counters: number; eggs: number; hunt: boolean }
export interface RoomView { uid: string; id: string; slot: number; hp: number | null; max: number | null; ev: number | null; atk: number | null; fight: boolean; abs: { label: string; ok: boolean }[] }
export interface PlayerView {
  id: PlayerId;
  char: string;
  charOn: boolean;
  items: ItemView[];
  curses: string[];
  souls: { uid: string; id: string; v: number }[];
  soulN: number;
  hand: number;
  cents: number;
  hp: number;
  maxHp: number;
  atk: number;
  dead: boolean;
  plays: number;
  skip: boolean;
  bumbo: number;
  /** La habilidad propia del personaje (personajes de las expansiones): se usa como un objeto, con uid 'char'. */
  charAbs: { label: string; ok: boolean }[];
  /** Huevos (contadores de las promos) sobre el jugador. */
  eggs: number;
  /** Su mano, solo si vos tenés Guppy's Eye y no es tuya. */
  shown: string[] | null;
}
export interface StackView { uid: string; k: E.SItem['k']; p: PlayerId; id: string | null; label: string; v: number | null; base: number | null; src: string | null }
export interface View {
  me: PlayerId;
  ti: number;
  now: number;
  phase: Phase;
  opts: State['opts'];
  seats: PlayerId[];
  cur: PlayerId | null;
  turnNo: number;
  players: PlayerView[];
  mine: { hand: Card[] } | null;
  shop: (Card | null)[];
  shopCost: number;
  mons: MonView[];
  rooms: RoomView[];
  decks: { loot: number; treasure: number; monster: number; room: number };
  discTop: { loot: string | null; treasure: string | null; monster: string | null };
  discN: { loot: number; treasure: number; monster: number };
  bonus: string[];
  stack: StackView[];
  win: { uid: string; until: number; passed: PlayerId[] } | null;
  combat: { p: PlayerId; mon: string; n: number; last?: { v: number; hit: boolean }; hist: { v: number; hit: boolean; p: PlayerId }[]; mod: number } | null;
  turn: { atk: number; buy: number; must: number; mustDeck: number; manual: string | null; rolledAtk: boolean };
  ask: Ask | null;
  waiting: { pid: PlayerId; pub: string; dice?: { p: PlayerId; vals: number[]; src?: string } }[];
  can: {
    main: boolean;
    respond: boolean;
    loot: string[];
    use: { uid: string; ab: number }[];
    attack: Target[];
    buy: (number | 'deck')[];
    end: boolean;
    passed: boolean;
  };
  /** Por qué no se puede (para explicarlo al tocar un botón apagado). */
  why: { attack: string | null; buy: string | null; end: string | null; loot: string | null };
  log: LogLine[];
  ev: State['ev'];
  winner: PlayerId | null;
}

export function view(st: State, me: PlayerId, _ctx?: { isHost: boolean }): View {
  const isPlayer = st.seats.includes(me);
  const play = st.phase === 'play';
  const myAsks = st.asks.filter((a) => a.pid === me);
  const can = isPlayer && play ? {
    main: canMain(st, me),
    respond: canRespond(st, me),
    loot: canPlay(st, me) && lootPlays(st, me) ? st.P[me].hand.filter((c) => playableLoot(st, me, c)).map((c) => c.uid) : [],
    use: canPlay(st, me) && !shielded(st, me) ? [charItem(st, me), ...st.P[me].items].flatMap((it) => abilitiesOf(it, st).map((_, i) => ({ uid: it.uid, ab: i })).filter((x) => abilReady(st, me, it, x.ab))) : [],
    attack: attackTargets(st, me),
    buy: buyTargets(st, me),
    end: canEnd(st, me),
    passed: !!st.win?.passed.includes(me),
  } : { main: false, respond: false, loot: [], use: [], attack: [], buy: [], end: false, passed: false };
  return {
    me, ti: st.ti, now: now(), phase: st.phase, opts: st.opts, seats: st.seats,
    cur: play ? active(st) : null, turnNo: st.turnNo,
    players: st.seats.map((p) => {
      const P = st.P[p];
      const ci = charItem(st, p);
      const eye = isPlayer && me !== p && st.P[me].items.some((it) => behave(it) === 't/guppys-eye');
      return {
        id: p, char: P.char, charOn: P.charOn,
        charAbs: ABIL[P.char] ? abilitiesOf(ci, st).map((ab, i) => ({ label: ab.label, ok: isPlayer && me === p && play && can.use.some((u) => u.uid === 'char' && u.ab === i) })) : [],
        eggs: st.eggs[`p:${p}`] ?? 0,
        shown: eye ? P.hand.map((c) => c.id) : null,
        items: P.items.map((it) => ({
          uid: it.uid, id: it.id, as: behave(it), charged: it.charged, counters: it.counters, eternal: it.eternal,
          abs: abilitiesOf(it, st).map((ab, i) => ({ label: ab.label, ok: isPlayer && me === p && play && can.use.some((u) => u.uid === it.uid && u.ab === i) })),
        })),
        curses: P.curses.map((c) => c.id), souls: P.souls.map((s) => ({ uid: s.uid, id: s.id, v: s.v })), soulN: soulsOf(P),
        hand: P.hand.length, cents: P.cents, hp: hpLeft(st, p), maxHp: maxHp(st, p), atk: atkOf(st, p), dead: P.dead, plays: P.plays, skip: P.skip, bumbo: P.bumbo,
      };
    }),
    mine: isPlayer ? { hand: st.P[me].hand.slice() } : null,
    shop: st.shop.slice(),
    shopCost: isPlayer ? shopCost(st, me, 0) : 10,
    mons: st.mons.map((pile) => pile[pile.length - 1]).map((m, i) => m ? {
      uid: m.uid, id: m.id, slot: i, hp: monLeft(m, st), max: monDef(m).hp ?? 1, ev: monDef(m).ev == null ? null : monEv(st, m), atk: monAtk(st, m),
      under: st.mons[i].length - 1, fight: st.combat?.mon === m.uid, attackable: attackable(m), counters: m.counters, eggs: st.eggs[`m:${m.uid}`] ?? 0, hunt: !!m.hunt,
    } : null).filter((x): x is MonView => !!x),
    rooms: st.rooms.flatMap((pile, i) => {
      const r = pile[pile.length - 1];
      if (!r) return [];
      const d = def(r.id);
      return [{
        uid: r.uid, id: r.id, slot: i, hp: d.hp != null ? monLeft(r, st) : null, max: d.hp ?? null, ev: d.ev != null ? monEv(st, r) : null, atk: d.atk != null ? monAtk(st, r) : null,
        fight: st.combat?.mon === r.uid,
        abs: (ABIL[r.id] ?? []).map((ab, k) => ({ label: ab.label, ok: isPlayer && play && canMain(st, me) && roomAbilReady(st, me, r.id, k) })),
      }];
    }),
    decks: { loot: st.decks.loot.length, treasure: st.decks.treasure.length, monster: st.decks.monster.length, room: st.decks.room.length },
    discTop: { loot: st.disc.loot.at(-1)?.id ?? null, treasure: st.disc.treasure.at(-1)?.id ?? null, monster: st.disc.monster.at(-1)?.id ?? null },
    discN: { loot: st.disc.loot.length, treasure: st.disc.treasure.length, monster: st.disc.monster.length },
    bonus: st.bonus.map((b) => b.id),
    stack: st.stack.map((s) => ({ uid: s.uid, k: s.k, p: s.p, id: s.id ?? null, label: s.label, v: s.v ?? null, base: s.base ?? null, src: s.k === 'roll' && typeof s.d.src === 'string' ? s.d.src : null })),
    win: st.win ? { ...st.win, passed: st.win.passed.slice() } : null,
    combat: st.combat ? { ...st.combat, last: st.combat.last ? { ...st.combat.last } : undefined, hist: (st.combat.hist ?? []).map((h) => ({ ...h })), mod: rollMod(st, st.combat.p, true) } : null,
    turn: { atk: st.turn.atk, buy: st.turn.buy, must: st.turn.must, mustDeck: st.turn.mustDeck, manual: st.turn.manual, rolledAtk: st.turn.rolledAtk },
    ask: myAsks[0] ? JSON.parse(JSON.stringify(myAsks[0])) : null,
    waiting: st.asks.filter((a) => a.pid !== me).map((a) => ({ pid: a.pid, pub: a.pub, ...(a.dice ? { dice: { ...a.dice, vals: [...a.dice.vals] } } : {}) })),
    can,
    why: isPlayer ? whyNot(st, me) : { attack: null, buy: null, end: null, loot: null },
    log: st.log.slice(-40),
    ev: st.ev,
    winner: st.winner,
  };
}

/** Un loot que se puede jugar ahora (tiene a quién apuntar). */
function playableLoot(st: State, p: PlayerId, c: Card) {
  const fx = getFx('loot', c.id);
  if (!fx) return false;
  if (fx.ok && !fx.ok(st, p, {})) return false;
  if (fx.pick) { const q = fx.pick(st, p, [], {}); if (q && q.opts.length < (q.min ?? 1)) return false; }
  return true;
}

/** Para la barra del modo prueba. */
export function debugLabels(st: State): Record<PlayerId, string> {
  return Object.fromEntries(st.seats.map((p) => [p, `${soulsOf(st.P[p])} almas · ${st.P[p].cents}¢`]));
}

export { FX, couldRespond, allMons };
