// Deep Regrets: acciones, validación y vistas por jugador. Corre en el celu del anfitrión, sin React.
// Reglas y decisiones en docs/deep-regrets.md.
import type { PlayerId, Result } from '../../core/types';
import { CAPTAINS, CAPTAIN_NAME, FISH_BY_ID, SHOP_PRICES, madness, type Size } from './cards';
import {
  arrivalJobs, answerMuster, canFree, canMain, castable, costOfHook, dayJobs, doAuto, doCast, doDink, doPay, drawRegrets,
  peekShoals, push, run, sys, takeFish, addBucks,
} from './effects';
import * as E from './engine';
import {
  addRolled, bottom, bump, fishDef, fishValue, itemDef, log, nm, rint, roll, sellable, spend, toGrave,
  type Ask, type Card, type Cost, type Die, type Final, type Note, type Phase, type State,
} from './engine';

export type { State } from './engine';
export { __setRng } from './engine';

export type ShopKind = 'rod' | 'reel' | 'supply' | 'dice';
export type Action =
  | { t: 'ans'; id: number; pick: string[] }
  | { t: 'cast'; ti: number; s: number }
  | { t: 'pay'; ti: number; dice: string[] }
  | { t: 'dink'; ti: number; die: string | null }
  | { t: 'auto'; ti: number; uid: string }
  | { t: 'dive'; ti: number; dice: string[] }
  | { t: 'worms'; ti: number; s: number }
  | { t: 'eat'; ti: number; uid: string }
  | { t: 'use'; ti: number; uid: string }
  | { t: 'ring'; ti: number }
  | { t: 'lifeboat'; ti: number }
  | { t: 'skull'; ti: number; s: number }
  | { t: 'cloche'; ti: number; uid: string }
  | { t: 'coffin'; ti: number; to: PlayerId; regs: string[] }
  | { t: 'sell'; ti: number; fish: string[] }
  | { t: 'mount'; ti: number; put: { uid: string; slot: number }[] }
  | { t: 'shop'; ti: number; shop: ShopKind; price: number; disc: string[]; ring: boolean }
  | { t: 'pass'; ti: number }
  | { t: 'capt'; ti: number; c: string };

export function create(ids: PlayerId[], opts: { debug: boolean } = { debug: false }): State {
  const st = E.create(ids, opts);
  // Antes del primer día, cada uno elige su pescador.
  st.phase = 'pick';
  return st;
}

/** Elegir pescador (sin repetir). Cuando eligieron todos, empieza el lunes. */
function pickCaptain(st: State, p: PlayerId, c: string): boolean {
  if (st.phase !== 'pick' || !(CAPTAINS as readonly string[]).includes(c)) return false;
  if (Object.entries(st.capt).some(([q, x]) => q !== p && x === c)) return false;
  if (st.capt[p] === c) return false;
  st.capt[p] = c;
  E.log(st, `${CAPTAIN_NAME(c)} sale a pescar.`, { who: p });
  if (st.seats.every((q) => st.capt[q])) {
    st.phase = 'muster';
    push(st, dayJobs(st, true));
  }
  return true;
}

export const isDone = (st: State) => st.phase === 'done';
export const results = (st: State): Result[] => E.results(st);

export function act(st: State, p: PlayerId, a: Action, _ctx?: { isHost: boolean }): boolean {
  if (!a || typeof a !== 'object' || st.phase === 'done' || !st.seats.includes(p)) return false;
  let ok: boolean;
  if (a.t === 'ans') ok = answer(st, p, a.id, a.pick);
  else {
    if (a.ti !== st.ti) return false;
    ok = doAction(st, p, a);
  }
  if (ok) { st.ti++; run(st); }
  return ok;
}

function answer(st: State, p: PlayerId, id: number, pick: unknown): boolean {
  const a = st.asks.find((x) => x.id === id);
  if (!a || a.pid !== p || !Array.isArray(pick) || !pick.every((k) => typeof k === 'string')) return false;
  const keys = new Set(a.opts.map((o) => o.k));
  if (new Set(pick).size !== pick.length || !pick.every((k) => keys.has(k))) return false;
  if (pick.length < a.min || pick.length > a.max) return false;
  if (a.mus) { answerMuster(st, a, pick); return true; }
  const job = st.queue.find((j) => j.d?.ask === id);
  st.asks = st.asks.filter((x) => x.id !== id);
  if (job) { job.ans = pick; delete job.d!.ask; }
  return true;
}

function doAction(st: State, p: PlayerId, a: Exclude<Action, { t: 'ans' }>): boolean {
  const P = st.P[p];
  if (a.t === 'capt') return typeof a.c === 'string' && pickCaptain(st, p, a.c);
  if (st.phase === 'pick') return false;
  switch (a.t) {
    case 'cast': return doCast(st, p, a.s);
    case 'pay': return Array.isArray(a.dice) && doPay(st, p, a.dice);
    case 'dink': return doDink(st, p, a.die ?? null);
    case 'auto': return doAuto(st, p, a.uid);
    case 'dive': {
      if (!canMain(st, p) || P.loc !== 'sea' || !Array.isArray(a.dice) || !a.dice.length) return false;
      if (new Set(a.dice).size !== a.dice.length || !a.dice.every((id) => P.fresh.some((d) => d.id === id))) return false;
      if (P.depth + a.dice.length > 3) return false;
      spend(st, p, a.dice);
      P.depth = (P.depth + a.dice.length) as 2 | 3;
      log(st, `${nm(p)} tira plomadas y baja a la profundidad ${P.depth}.`);
      bump(st, 'dive', p);
      return true;
    }
    case 'worms': {
      const top = st.sea[a.s]?.[0];
      if (!canMain(st, p) || P.loc !== 'sea' || !P.worms || !top || top.up) return false;
      P.worms = false;
      E.know(st, p, top.uid);
      E.note(st, p, `${E.shoalName(a.s)}: ${fishDef(top).name}`, top.id);
      push(st, [sys('wormsPlace', p, { s: a.s })]);
      return true;
    }
    case 'eat': {
      if (!canFree(st, p)) return false;
      const c = P.hand.find((x) => x.uid === a.uid);
      if (!c || !fishDef(c).eat?.length) return false;
      P.hand = P.hand.filter((x) => x !== c);
      toGrave(st, c);
      log(st, `${nm(p)} se come ${fishDef(c).name}.`);
      bump(st, 'eat', p);
      push(st, fishDef(c).eat!.map((op) => ({ op, p, src: fishDef(c).name })));
      return true;
    }
    case 'use': {
      if (!canFree(st, p)) return false;
      const c = E.ownsItem(P, a.uid);
      if (!c) return false;
      const def = itemDef(c);
      if (!def.use?.length) return false;
      if (def.onShop && !def.onHook) return false;
      if (def.onHook && !(st.hook && st.hook.p === p)) return false;
      if (def.where && def.where !== P.loc) return false;
      if (def.kind === 'rod') return false;
      if (def.kind === 'reel') {
        if (P.reel !== c.uid || P.reelUsed) return false;
        P.reelUsed = true;
      } else {
        E.removeItem(st, p, c.uid);
        bottom(st, c);
      }
      log(st, `${nm(p)} usa ${def.name}.`, { item: c.id, who: p });
      bump(st, 'use', p);
      push(st, def.use.map((op) => ({ op, p, src: def.name })));
      return true;
    }
    case 'ring': {
      if (!canFree(st, p) || st.ring !== p || !st.hook || st.hook.p !== p) return false;
      st.hook.red += 2;
      st.ring = null;
      log(st, `${nm(p)} usa el salvavidas: −2 a la dificultad.`);
      bump(st, 'use', p);
      return true;
    }
    case 'lifeboat': {
      if (!canMain(st, p) || P.loc !== 'sea' || !P.lifeboat) return false;
      P.lifeboat = false;
      P.loc = 'port';
      st.acted = true;
      log(st, `${nm(p)} abandona el barco y llega al Puerto en el bote.`);
      bump(st, 'lifeboat', p);
      push(st, [...arrivalJobs(p), sys('afterTurn', p)]);
      return true;
    }
    case 'skull': {
      const top = st.sea[a.s]?.[0];
      if (!canFree(st, p) || st.skull || !P.shown.some((c) => fishDef(c).display === 'skull') || !top || top.up) return false;
      st.skull = true;
      peekShoals(st, p, [a.s]);
      return true;
    }
    case 'cloche': {
      if (!canFree(st, p) || P.cloche || !P.items.some((c) => itemDef(c).special === 'cloche')) return false;
      const c = P.hand.find((x) => x.uid === a.uid);
      if (!c || fishDef(c).size !== 'S') return false;
      P.hand = P.hand.filter((x) => x !== c);
      P.cloche = c;
      log(st, `${nm(p)} pone ${fishDef(c).name} bajo la campana de cristal.`);
      bump(st, 'mount', p);
      return true;
    }
    case 'coffin': {
      if (!canFree(st, p) || !P.shown.some((c) => fishDef(c).display === 'coffin')) return false;
      if (a.to === p || !st.seats.includes(a.to) || !Array.isArray(a.regs) || a.regs.length < 1 || a.regs.length > 2) return false;
      if (new Set(a.regs).size !== a.regs.length || !a.regs.every((u) => P.regrets.some((r) => r.uid === u))) return false;
      log(st, `${nm(p)} le ofrece ${a.regs.length === 1 ? 'un remordimiento' : '2 remordimientos'} a ${nm(a.to)}.`);
      push(st, [sys('coffin', a.to, { from: p, regs: a.regs })]);
      return true;
    }
    case 'sell': {
      if (!canMain(st, p) || P.loc !== 'port' || !Array.isArray(a.fish) || !a.fish.length) return false;
      if (new Set(a.fish).size !== a.fish.length) return false;
      const cards = a.fish.map((u) => P.hand.concat(P.shown).find((c) => c.uid === u));
      if (cards.some((c) => !c || !sellable(c))) return false;
      const total = (cards as Card[]).reduce((s, c) => s + fishValue(st, p, c), 0);
      const foul = (cards as Card[]).filter((c) => fishDef(c).foul).length;
      for (const c of cards as Card[]) { takeFish(st, c.uid); toGrave(st, c); }
      addBucks(st, p, total);
      st.acted = true;
      log(st, `${nm(p)} vende ${(cards as Card[]).map((c) => fishDef(c).name).join(', ')} por ${total} $.`);
      bump(st, 'sell', p);
      push(st, [sys('afterTurn', p)]);
      if (foul) { st.src = foul === 1 ? 'vender un pez maldito' : 'vender peces malditos'; drawRegrets(st, p, foul); st.src = null; }
      return true;
    }
    case 'mount': {
      if (!canMain(st, p) || P.loc !== 'port' || !Array.isArray(a.put) || a.put.length < 1 || a.put.length > 3) return false;
      const slots = a.put.map((x) => x.slot), uids = a.put.map((x) => x.uid);
      if (new Set(slots).size !== slots.length || new Set(uids).size !== uids.length) return false;
      if (!slots.every((s) => [0, 1, 2].includes(s) && !P.mounted[s])) return false;
      const cards = uids.map((u) => P.hand.concat(P.shown).find((c) => c.uid === u));
      if (cards.some((c) => !c || !sellable(c))) return false;
      a.put.forEach((x, i) => { takeFish(st, x.uid); P.mounted[x.slot] = cards[i]!; });
      st.acted = true;
      log(st, `${nm(p)} monta ${(cards as Card[]).map((c) => fishDef(c).name).join(', ')}.`);
      bump(st, 'mount', p);
      push(st, [sys('afterTurn', p)]);
      return true;
    }
    case 'shop': return doShop(st, p, a);
    case 'pass': {
      if (!canMain(st, p)) return false;
      P.passed = true;
      log(st, `${nm(p)} pasa.`);
      bump(st, 'pass', p);
      push(st, [sys('reward', p), sys('afterTurn', p)]);
      return true;
    }
  }
  return false;
}

/** Descuento de un cachivache en una tienda (0 si no sirve ahí). */
export function shopDiscount(c: Card): number {
  const def = itemDef(c);
  if (!def.onShop) return 0;
  const op = def.use?.find((o) => o.k === 'shopDisc' || o.k === 'reduceOrShop');
  return op && 'n' in op ? op.n : 0;
}
export const SHOP_KEEP: Record<ShopKind, number[]> = { rod: [1, 1, 2], reel: [1, 1, 2], supply: [1, 2, 3], dice: [1, 2, 3] };
export const SHOP_LOOK = [1, 3, 5];

export function shopCost(st: State, p: PlayerId, price: number, disc: string[], ring: boolean): number {
  const P = st.P[p];
  const d = madness(P.regrets.length).discount
    + disc.reduce((s, u) => { const c = P.dinks.find((x) => x.uid === u) ?? P.items.find((x) => x.uid === u); return s + (c ? shopDiscount(c) : 0); }, 0)
    + (ring && st.ring === p ? 2 : 0);
  return Math.max(0, price - d);
}

function doShop(st: State, p: PlayerId, a: Extract<Action, { t: 'shop' }>): boolean {
  const P = st.P[p];
  if (!canMain(st, p) || P.loc !== 'port' || P.shops.includes(a.shop)) return false;
  const idx = SHOP_PRICES.indexOf(a.price);
  if (idx < 0 || !['rod', 'reel', 'supply', 'dice'].includes(a.shop)) return false;
  const disc = Array.isArray(a.disc) ? a.disc : [];
  if (new Set(disc).size !== disc.length) return false;
  if (!disc.every((u) => { const c = P.dinks.find((x) => x.uid === u) ?? P.items.find((x) => x.uid === u); return c && shopDiscount(c) > 0; })) return false;
  if (a.ring && st.ring !== p) return false;
  if (a.shop === 'dice' ? !st.bag.length : !st.decks[a.shop].length) return false;
  const cost = shopCost(st, p, a.price, disc, !!a.ring);
  if (P.bucks < cost) return false;
  P.bucks -= cost;
  for (const u of disc) { const c = E.removeItem(st, p, u); if (c) bottom(st, c); }
  if (a.ring) st.ring = null;
  P.shops.push(a.shop);
  st.acted = true;
  const n = SHOP_KEEP[a.shop][idx];
  const NAME: Record<ShopKind, string> = { rod: 'cañas', reel: 'reeles', supply: 'provisiones', dice: 'dados' };
  log(st, `${nm(p)} paga ${cost} $ en la tienda de ${NAME[a.shop]}.`);
  bump(st, 'shop', p);
  push(st, [sys('afterTurn', p)]);
  if (a.shop === 'dice') {
    const got: Die[] = [];
    for (let i = 0; i < n && st.bag.length; i++) got.push(roll(st.bag.splice(rint(st.bag.length), 1)[0]));
    for (const d of got) addRolled(st, p, d);
    log(st, `${nm(p)} se lleva ${got.length === 1 ? 'un dado' : `${got.length} dados`}: ${got.map((d) => d.v).join(', ')}.`);
  } else {
    const look = SHOP_LOOK[idx];
    const cards = st.decks[a.shop].splice(0, look);
    if (look === 1) {
      P.items.push(...cards);
      log(st, `${nm(p)} se lleva ${cards.map((c) => itemDef(c).name).join(', ')}.`);
    } else push(st, [sys('keep', p, { deck: a.shop, cards, keep: n })]);
  }
  return true;
}

// ---------- vistas ----------
export interface SeaView {
  n: number;
  /** El pez de arriba: tamaño público; nombre si está revelado o si lo espiaste. */
  top: { uid: string; up: boolean; size: Size; id: string | null; exact: number | null } | null;
  /** Otros peces del cardumen que conocés (posición desde arriba). */
  known: { i: number; id: string }[];
}
export interface PlayerView {
  id: PlayerId;
  loc: 'sea' | 'port';
  depth: number;
  fresh: Die[];
  spent: Die[];
  bucks: number;
  regrets: number;
  madness: number;
  maxDice: number;
  hand: number;
  shown: Card[];
  mounted: (Card | null)[];
  cloche: Card | null;
  items: Card[];
  dinks: Card[];
  rod: string | null;
  reel: string | null;
  reelUsed: boolean;
  worms: boolean;
  lifeboat: boolean;
  passed: boolean;
  shops: string[];
  col: number | null;
  capt: string | null;
}
export interface HookView { p: PlayerId; s: number; uid: string; id: string; fresh: boolean; red: number; to0: boolean; cost: Cost | null }
export interface View {
  me: PlayerId;
  ti: number;
  seats: PlayerId[];
  first: PlayerId;
  day: number;
  phase: Phase;
  cur: PlayerId | null;
  extra: number | null;
  acted: boolean;
  turnNo: number;
  players: PlayerView[];
  mine: { hand: Card[]; regrets: { uid: string; v: number }[]; regretValue: number } | null;
  sea: SeaView[];
  grave: string[][];
  decks: { rod: number; reel: number; supply: number; dink: number; regret: number; regretDisc: number };
  bag: { teal: number; green: number; orange: number };
  omenFree: boolean;
  plug: boolean;
  ring: PlayerId | null;
  hook: HookView | null;
  ask: Ask | null;
  waiting: { pid: PlayerId; pub: string }[];
  can: { free: boolean; main: boolean; cast: number[] };
  notes: Note[];
  log: E.LogLine[];
  ev: { n: number; type: string; who?: PlayerId };
  coin: State['coin'];
  final: (Final & { reveal: Record<PlayerId, { hand: string[]; regrets: number[] }> }) | null;
}

export function view(st: State, me: PlayerId, _ctx?: { isHost: boolean }): View {
  const isPlayer = st.seats.includes(me);
  const known = new Set(isPlayer ? st.known[me] : []);
  const done = st.phase === 'done';
  const myAsks = st.asks.filter((a) => a.pid === me);
  const h = st.hook;
  return {
    me, ti: st.ti, seats: st.seats, first: st.seats[st.first], day: st.day, phase: st.phase, cur: st.cur, extra: st.extra,
    acted: st.acted, turnNo: st.turnNo,
    players: st.seats.map((p) => {
      const P = st.P[p];
      const m = madness(P.regrets.length);
      return {
        id: p, loc: P.loc, depth: P.depth, fresh: P.fresh.map((d) => ({ ...d })), spent: P.spent.map((d) => ({ ...d })), bucks: P.bucks,
        regrets: P.regrets.length, madness: m.level, maxDice: m.maxDice, hand: P.hand.length, shown: P.shown.slice(), mounted: P.mounted.slice(),
        cloche: P.cloche, items: P.items.slice(), dinks: P.dinks.slice(), rod: P.rod, reel: P.reel, reelUsed: P.reelUsed, worms: P.worms,
        lifeboat: P.lifeboat, passed: P.passed, shops: P.shops.slice(), col: P.col, capt: st.capt[p] ?? null,
      };
    }),
    mine: isPlayer ? {
      hand: st.P[me].hand.slice(),
      regrets: st.P[me].regrets.map((r) => ({ uid: r.uid, v: r.v })),
      regretValue: E.regretValue(st.P[me]),
    } : null,
    sea: st.sea.map((sh) => {
      const t = sh[0];
      const def = t ? fishDef(t) : null;
      return {
        n: sh.length,
        top: t && def ? { uid: t.uid, up: t.up, size: def.back, id: t.up || known.has(t.uid) ? t.id : null, exact: t.up ? t.exact ?? null : null } : null,
        known: sh.map((c, i) => ({ c, i })).filter(({ c, i }) => i > 0 && known.has(c.uid)).map(({ c, i }) => ({ i, id: c.id })),
      };
    }),
    grave: st.grave.map((g) => g.map((c) => c.id)),
    decks: { rod: st.decks.rod.length, reel: st.decks.reel.length, supply: st.decks.supply.length, dink: st.decks.dink.length, regret: st.regDeck.length, regretDisc: st.regDisc.length },
    bag: { teal: st.bag.filter((d) => d.kind === 'teal').length, green: st.bag.filter((d) => d.kind === 'green').length, orange: st.bag.filter((d) => d.kind === 'orange').length },
    omenFree: !!st.omen, plug: st.plug, ring: st.ring,
    hook: h ? { p: h.p, s: h.s, uid: h.uid, id: st.sea[h.s][0]?.uid === h.uid ? st.sea[h.s][0].id : '', fresh: h.fresh, red: h.red, to0: h.to0, cost: costOfHook(st, h.p) } : null,
    ask: myAsks[0] ? JSON.parse(JSON.stringify(myAsks[0])) : null,
    waiting: st.asks.filter((a) => a.pid !== me).map((a) => ({ pid: a.pid, pub: a.pub })),
    can: isPlayer ? { free: canFree(st, me), main: canMain(st, me), cast: canMain(st, me) ? castable(st, me) : [] } : { free: false, main: false, cast: [] },
    notes: isPlayer ? st.notes[me].slice() : [],
    log: st.log.slice(-30),
    ev: st.ev,
    coin: st.coin,
    final: done && st.final ? {
      ...st.final,
      reveal: Object.fromEntries(st.seats.map((p) => [p, { hand: st.P[p].hand.map((c) => c.id), regrets: st.P[p].regrets.map((r) => r.v) }])),
    } : null,
  };
}

/** Para la barra del modo prueba. */
export function debugLabels(st: State): Record<PlayerId, string> {
  return Object.fromEntries(st.seats.map((p) => [p, `${st.P[p].regrets.length}R ${E.regretValue(st.P[p])}v`]));
}

export { FISH_BY_ID };
