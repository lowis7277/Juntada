// Four Souls: cómo avanza la partida. La pila con sus ventanas para responder, el turno, el combate,
// el daño, las muertes y los rellenos. Todo va por trabajos (Job) en capas (frames): cuando algo tiene
// que tirar un dado, el trabajo espera a que la tirada se resuelva en la pila; cuando alguien tiene
// que elegir, la partida se frena con una pregunta (Ask).
import type { PlayerId } from '../../core/types';
import { BONUS_SOULS, def } from './cards';
import {
  active, allMons, atkOf, attackable, behave, bump, count, d6, discard, draw, findItem, findMon, freshTurn, has,
  holders, inCombat, isGuppy, left, log, maxHp, monAtk, monDef, monEv, monLeft, newItem, newMon, nm, now, order,
  right, rint, soulsOf, uid, WINDOW_MS,
  type Ask, type Card, type DeckK, type Item, type Job, type Mon, type Opt, type SItem, type State,
} from './engine';
import { couldRespond, resolveFx, rollTriggers } from './effects';

// ---------- trabajos ----------
export type Handler = (st: State, j: Job) => void;
export const H: Record<string, Handler> = {};
export const job = (k: string, p: PlayerId, d: Record<string, any> = {}): Job => ({ k, p, d });
/** Mete trabajos al frente de la capa actual (se hacen antes que el resto, en este orden). */
export function now_(st: State, ...jobs: Job[]) {
  if (!st.frames.length) st.frames.push([]);
  st.frames[st.frames.length - 1].unshift(...jobs);
}
/** Una capa nueva arriba de todo: se hace antes que lo que está esperando. */
export function layer(st: State, jobs: Job[]) { if (jobs.length) st.frames.push(jobs); }

type AskIn = Omit<Ask, 'id' | 'pid'>;
/** Frena el trabajo con una pregunta para `p` (por defecto, el dueño del trabajo). */
export function ask(st: State, j: Job, a: AskIn, p: PlayerId = j.p) {
  const id = ++st.seq;
  st.asks.push({ ...a, id, pid: p });
  j.d = { ...j.d, ask: id };
  now_(st, j);
}
/** `p` tiene que tirar un dado: primero lo toca en su celu (una pregunta con el dado), después la
 *  tirada va a la pila y el trabajo sigue cuando se resuelve (en `j.roll`). */
export function roll(st: State, j: Job, why: string, p: PlayerId = j.p, atk = false) {
  const u = uid(st, 'r');
  j.wait = u;
  now_(st, job('throw', p, { u, why, atk }), j);
}
H.throw = (st, j) => {
  const { u, why, atk } = j.d as { u: string; why: string; atk: boolean };
  if (!j.ans) {
    ask(st, j, { title: why, text: 'Tocá el dado para tirarlo.', opts: [textOpt('roll', 'Tirar el dado')], min: 1, max: 1, pub: `${nm(j.p)} tiene que tirar el dado`, die: { atk } });
    return;
  }
  const p = j.p;
  const P = st.P[p];
  const base = d6();
  const mod = rollMod(st, p, atk);
  const it: SItem = { uid: u, k: 'roll', p, label: why, d: { mod }, base, v: clamp(base + mod), atk };
  pushStack(st, it);
  log(st, `${nm(p)} tira: ${it.v}${it.v !== base ? ` (sacó ${base})` : ''}.`);
  bump(st, 'roll', p, { v: it.v });
  // Dad's Lost Coin: con un 1, su dueño puede hacerlo volver a tirar.
  if (base === 1) for (const q of holders(st, 't/dads-lost-coin')) layer(st, [job('dadsCoin', q, { r: it.uid })]);
  // Sacred Heart: con un 1, su dueño puede cambiarlo a 6 (se pregunta antes que Dad's Lost Coin).
  if (base === 1 && has(P, 't/sacred-heart')) layer(st, [job('sacredHeart', p, { r: it.uid })]);
};
/** Lo que se le suma a una tirada de `p` (las de ataque suman más cosas). */
export function rollMod(st: State, p: PlayerId, atk: boolean) {
  const P = st.P[p];
  let mod = P.tRoll;
  if (atk) {
    mod += count(P, 't/synthoil') + count(P, 't/meat');
    if (has(P, 't/empty-vessel') && P.cents === 0) mod++;
    if (!st.turn.rolledAtk && has(P, 't/bum-bo') && P.bumbo >= 1) mod += 2;
  }
  return mod;
}
export const clamp = (v: number) => Math.max(1, Math.min(6, v));

// ---------- la pila ----------
export function pushStack(st: State, it: SItem) {
  st.stack.push(it);
  bump(st, 'stack', it.p, { card: it.id });
}
/** Saca algo de la pila sin resolverlo (cancelar). */
export function cancelItem(st: State, u: string) {
  const i = st.stack.findIndex((x) => x.uid === u);
  if (i < 0) return;
  const [it] = st.stack.splice(i, 1);
  if (it.k === 'loot' && it.d.card) discard(st, it.d.card);
  if (it.k === 'buy' && it.d.refund) st.P[it.p].cents += it.d.refund;
  log(st, `Se cancela ${it.label}.`);
  if (st.win?.uid === u) st.win = null;
}
/** The Fool, Mom's Hand, Broken Ankh: se cancela todo lo que no se resolvió y termina el turno. */
export function cancelAllAndEnd(st: State) {
  for (const it of st.stack.slice().reverse()) cancelItem(st, it.uid);
  st.stack = []; st.win = null; st.cleared = null; st.combat = null; st.asks = [];
  dropFrames(st);
  st.frames.push([job('endTurn', active(st))]);
}
/** Se descarta todo lo que quedaba por hacer, pero ninguna carta se pierde en el camino. */
export function dropFrames(st: State) {
  const jobs = st.frames.flat();
  st.frames = [];
  for (const j of jobs) {
    if (j.k === 'lootDone' || j.k === 'discardCard' || j.k === 'takeSoul') H[j.k](st, j);
    else if (j.k === 'nonMonster' || (j.k === 'attack' && j.d.card)) discard(st, j.d.card);
    else if (j.k === 'prep' && j.d.kind === 'loot') discard(st, j.d.card);
  }
}

function openWindow(st: State, top: SItem) {
  const who = st.seats.filter((p) => couldRespond(st, p, top));
  if (!who.length) { st.cleared = top.uid; return; }
  st.win = { uid: top.uid, until: now() + WINDOW_MS, passed: st.seats.filter((p) => !who.includes(p)) };
}
export function pass(st: State, p: PlayerId, u: string): boolean {
  const w = st.win;
  if (!w || w.uid !== u || w.passed.includes(p)) return false;
  w.passed.push(p);
  if (w.passed.length >= st.seats.length) { st.cleared = w.uid; st.win = null; }
  return true;
}
/** El reloj: cierra la ventana a los 15 segundos (si nadie está eligiendo algo). */
export function tickWindow(st: State, t: number): boolean {
  const w = st.win;
  if (!w || st.phase !== 'play') return false;
  if (st.asks.length || busy(st)) { if (w.until - t < 4000) w.until = t + 4000; return false; }
  if (t < w.until) return false;
  st.cleared = w.uid; st.win = null;
  run(st);
  return true;
}
/** Hay algo resolviéndose (no esperando una tirada). */
function busy(st: State) {
  return st.frames.some((f) => f.length && !f[0].wait);
}

function resolveTop(st: State) {
  const it = st.stack.pop()!;
  st.win = null; st.cleared = null;
  switch (it.k) {
    case 'roll': {
      st.rolled[it.uid] = it.v!;
      bump(st, 'rolled', it.p, { v: it.v });
      layer(st, rollTriggers(st, it.p, it.v!, !!it.atk));
      return;
    }
    case 'loot': case 'abil':
      layer(st, resolveFx(st, it));
      return;
    case 'attack': layer(st, [job('attack', it.p, it.d)]); return;
    case 'buy': layer(st, [job('buy', it.p, it.d)]); return;
    case 'end': layer(st, [job('endTurn', it.p)]); return;
  }
}

// ---------- el motor ----------
export function run(st: State) {
  for (let guard = 0; guard < 20000; guard++) {
    if (st.phase !== 'play' && st.phase !== 'pick') return;
    if (stateChecks(st)) continue;
    if (st.phase !== 'play' && st.phase !== 'pick') return;
    if (st.asks.length) return;
    while (st.frames.length && !st.frames[st.frames.length - 1].length) st.frames.pop();
    const F = st.frames[st.frames.length - 1];
    if (F) {
      const j = F[0];
      if (j.wait) {
        if (j.wait in st.rolled) { j.roll = st.rolled[j.wait]; delete st.rolled[j.wait]; delete j.wait; }
        else if (!st.stack.some((x) => x.uid === j.wait)) { F.shift(); continue; } // la tirada se canceló: se esfuma
      }
      if (!j.wait) {
        F.shift();
        const h = H[j.k];
        if (!h) throw new Error(`Trabajo desconocido: ${j.k}`);
        h(st, j);
        continue;
      }
    }
    const top = st.stack[st.stack.length - 1];
    if (top) {
      if (st.cleared === top.uid) { resolveTop(st); continue; }
      if (st.win?.uid === top.uid) return;
      openWindow(st, top);
      if (st.win) return;
      continue;
    }
    return;
  }
  throw new Error(`Four Souls: el motor no termina (${st.frames.map((f) => f.map((j) => j.k).join(',')).join(' | ')}; ${st.log.slice(-6).map((l) => l.t).join(' / ')})`);
}

/** Las cosas que se fijan todo el tiempo: almas bonus y si alguien ganó. */
function stateChecks(st: State): boolean {
  if (st.phase !== 'play') return false;
  for (const p of order(st)) {
    if (soulsOf(st.P[p]) >= 4) {
      st.phase = 'done'; st.winner = p; st.win = null; st.asks = [];
      log(st, `${nm(p)} junta 4 almas y gana la partida.`);
      bump(st, 'win', p);
      return true;
    }
  }
  if (st.bonus.length) {
    for (const b of st.bonus.slice()) {
      const ok = (p: PlayerId) => {
        const P = st.P[p];
        if (b.id === 's/soul-of-greed') return P.cents >= 25;
        if (b.id === 's/soul-of-gluttony') return P.hand.length >= 10;
        return P.items.filter(isGuppy).length >= 2;
      };
      const p = order(st).find(ok);
      if (p) {
        st.bonus = st.bonus.filter((x) => x !== b);
        st.P[p].souls.push({ ...b, v: 1 });
        log(st, `${nm(p)} gana ${def(b.id).name}.`, b.id);
        bump(st, 'soul', p, { card: b.id });
        return true;
      }
    }
  }
  return false;
}

// ---------- empezar ----------
export function startGame(st: State) {
  st.phase = 'play';
  for (let s = 0; s < 2; s++) { st.shop[s] = draw(st, 'treasure'); }
  // Los espacios de monstruo arrancan con monstruos: lo que no lo es va al fondo.
  for (let s = 0; s < 2; s++) {
    for (let k = 0; k < 200; k++) {
      const c = draw(st, 'monster')!;
      if (def(c.id).kind === 'monster') { st.mons[s].push(newMon(c)); break; }
      st.decks.monster.push(c);
    }
  }
  if (st.opts.bonus) st.bonus = BONUS_SOULS.map((c, i) => ({ uid: `b${i}`, id: c.id }));
  for (const p of st.seats) {
    const P = st.P[p];
    for (let i = 0; i < 3; i++) { const c = draw(st, 'loot'); if (c) P.hand.push(c); }
    P.cents = 3;
    const s = def(P.char).start;
    if (s) P.items.push({ ...newItem({ uid: uid(st, 'i'), id: s }, true), charged: true });
  }
  const cain = st.seats.find((p) => st.P[p].char === 'c/cain');
  st.cur = cain ? st.seats.indexOf(cain) : rint(st.seats.length);
  log(st, 'Empieza la partida.');
  // Eden elige su objeto inicial entre los 3 de arriba del mazo de tesoros.
  const eden = st.seats.find((p) => st.P[p].char === 'c/eden');
  st.frames = [[...(eden ? [job('eden', eden)] : []), job('turnStart', active(st))]];
}

H.eden = (st, j) => {
  if (!j.ans) {
    const top = st.decks.treasure.slice(0, 3);
    ask(st, j, { title: 'Eden: tu objeto inicial', text: 'Elegí uno: queda tuyo y es Eterno. Los otros van al fondo del mazo.', opts: top.map((c) => cardOpt(c)), min: 1, max: 1, pub: `${nm(j.p)} elige su objeto inicial` });
    return;
  }
  const top = st.decks.treasure.splice(0, 3);
  const c = top.find((x) => x.uid === j.ans![0])!;
  st.decks.treasure.push(...top.filter((x) => x !== c));
  const it = newItem(c, true);
  it.charged = !!def(c.id).act;
  st.P[j.p].items.push(it);
  log(st, `${nm(j.p)} elige ${def(c.id).name} como objeto inicial.`, c.id);
};

// ---------- opciones para preguntar ----------
export const cardOpt = (c: Card, sub?: string): Opt => ({ k: c.uid, label: def(c.id).name, sub, card: c.id });
export const playerOpt = (_st: State, p: PlayerId, sub?: string): Opt => ({ k: `p:${p}`, label: nm(p), pid: p, sub });
export const monOpt = (_st: State, m: Mon): Opt => ({ k: `m:${m.uid}`, label: monDef(m).name, card: m.id, sub: `${monLeft(m)} de vida` });
export const textOpt = (k: string, label: string, sub?: string): Opt => ({ k, label, sub });
export const YESNO = [textOpt('yes', 'Sí'), textOpt('no', 'No')];
export const DECKS: DeckK[] = ['loot', 'treasure', 'monster'];
export const deckOpts = (): Opt[] => [textOpt('loot', 'Loot'), textOpt('treasure', 'Tesoros'), textOpt('monster', 'Monstruos')];

// ---------- el turno ----------
H.turnStart = (st, j) => {
  const p = active(st);
  const P = st.P[p];
  st.turnNo++;
  st.turn = freshTurn();
  st.turn.atk = 1 + count(P, 't/champion-belt');
  st.turn.buy = 1 + count(P, 't/theres-options');
  for (const q of st.seats) st.P[q].plays = 0;
  P.plays = 1 + count(P, 't/polydactyly') + count(P, 't/belly-button');
  if (P.skip) {
    P.skip = false;
    log(st, `${nm(p)} saltea su turno.`);
    now_(st, job('nextTurn', p));
    return;
  }
  // Se recargan el personaje y los objetos.
  P.charOn = true;
  for (const it of P.items) if (def(behave(it)).act || def(it.id).act) it.charged = true;
  log(st, `Turno de ${nm(p)}.`);
  bump(st, 'turn', p);
  now_(st, ...startTriggers(st, p), job('loot', p, { n: 1 + count(P, 't/moms-purse') + count(P, 't/moms-coin-purse'), step: true }));
  void j;
};

/** Los efectos de "al empezar tu turno". */
function startTriggers(st: State, p: PlayerId): Job[] {
  const P = st.P[p];
  const out: Job[] = [];
  for (const c of P.curses) if (c.id === 'm/curse-of-pain') out.push(job('dmg', p, { to: `p:${p}`, n: 1, src: c.id }));
  for (const it of P.items) {
    const b = behave(it);
    if (b === 'c/the-curse') out.push(job('theCurse', p));
    if (b === 't/dark-bum') out.push(job('fxRoll', p, { id: b }));
    if (b === 't/monstros-tooth') out.push(job('monstrosTooth', p));
    if (b === 'l/purple-heart') out.push(job('peekTop', p, { deck: 'monster', id: b }));
    if (b === 'l/golden-horseshoe') out.push(job('peekTop', p, { deck: 'treasure', id: b }));
    if (b === 'l/cains-eye') out.push(job('peekTop', p, { deck: 'loot', id: b }));
    if (b === 't/restock') out.push(job('restock', p));
  }
  return out;
}

/** Terminar el turno (la acción): va a la pila para que los demás puedan responder antes. */
export function declareEnd(st: State, p: PlayerId) {
  st.turn.ending = true;
  pushStack(st, { uid: uid(st, 'e'), k: 'end', p, label: 'Fin del turno', d: {} });
}

H.endTurn = (st, j) => {
  const p = active(st);
  const P = st.P[p];
  const step = j.d.step ?? 0;
  if (step === 0) {
    st.combat = null;
    j.d.step = 1;
    const out: Job[] = [];
    if (!P.dead) {
      for (const it of P.items) {
        const b = behave(it);
        if (b === 't/the-compass') out.push(job('reorder', p, { deck: 'loot', n: 4, id: b }));
        if (b === 't/the-blue-map') out.push(job('reorder', p, { deck: 'treasure', n: 4, id: b }));
        if (b === 't/the-map') out.push(job('reorder', p, { deck: 'monster', n: 4, id: b }));
        if (b === 't/goat-head') out.push(job('goatHead', p));
        if (['c/the-d6', 'c/yum-heart', 'c/book-of-belial', 'c/blood-lust'].includes(b)) it.charged = true;
      }
      if (has(P, 't/edens-blessing') && P.cents === 0) out.push(job('gain', p, { n: 6 * count(P, 't/edens-blessing') }));
      if (has(P, 't/the-polaroid') && P.hand.length === 0) out.push(job('loot', p, { n: 2 * count(P, 't/the-polaroid') }));
      if (has(P, 't/starter-deck') && P.hand.length >= 8) out.push(job('loot', p, { n: 2 }));
    }
    for (const c of P.curses) {
      if (c.id === 'm/curse-of-greed') out.push(job('lose', p, { n: 4 }));
      if (c.id === 'm/curse-of-amnesia') out.push(job('discardLoot', p, { n: 2 }));
    }
    now_(st, ...out, j);
    return;
  }
  if (step === 1) {
    j.d.step = 2;
    if (P.hand.length > 10) { now_(st, job('discardLoot', p, { n: P.hand.length - 10, limit: true }), j); return; }
  }
  // Limpieza: todos se curan, se terminan los efectos del turno.
  for (const q of st.seats) {
    const Q = st.P[q];
    if (Q.dead) log(st, `${nm(q)} vuelve a la vida.`);
    Q.dmg = 0; Q.dead = false; Q.tAtk = 0; Q.tHp = 0; Q.tRoll = 0; Q.shields = []; Q.bra = false; Q.hurt = 0; Q.double = false;
    for (const it of Q.items) it.tmp = null;
  }
  for (const s of st.mons) for (const m of s) { m.dmg = 0; m.tAtk = 0; m.tEv = 0; m.shields = []; m.bra = false; m.hits = 0; }
  st.tEvAll = 0; st.tAtkAll = 0;
  now_(st, job('nextTurn', p));
};

H.nextTurn = (st) => {
  if (st.turn.again) { st.turn.again = false; log(st, `${nm(active(st))} juega un turno extra.`); }
  else st.cur = (st.cur + 1) % st.seats.length;
  for (const it of st.stack.slice().reverse()) cancelItem(st, it.uid);
  st.stack = []; st.win = null; st.cleared = null; st.combat = null;
  now_(st, job('turnStart', active(st)));
};

// ---------- plata y loot ----------
H.gain = (st, j) => gain(st, j.p, j.d.n);
export function gain(st: State, p: PlayerId, n: number) {
  if (n <= 0) return;
  const P = st.P[p];
  n += count(P, 'l/counterfeit-penny');
  if (has(P, 't/bum-bo')) { P.bumbo += n; log(st, `${nm(p)} sube a Bum-bo! al nivel ${P.bumbo}.`); return; }
  P.cents += n;
  log(st, `${nm(p)} gana ${n}¢.`);
  bump(st, 'cents', p, { v: n });
}
H.lose = (st, j) => lose(st, j.p, j.d.n);
export function lose(st: State, p: PlayerId, n: number) {
  const P = st.P[p];
  const k = Math.min(P.cents, n);
  if (k <= 0) return 0;
  P.cents -= k;
  log(st, `${nm(p)} pierde ${k}¢.`);
  bump(st, 'cents', p, { v: -k });
  return k;
}
/** Lootear: robar del mazo de loot. */
H.loot = (st, j) => lootN(st, j.p, j.d.n);
export function lootN(st: State, p: PlayerId, n: number) {
  const P = st.P[p];
  if (P.double) n *= 2;
  let got = 0;
  for (let i = 0; i < n; i++) {
    let c: Card | null = null;
    if (st.turn.compost && st.disc.loot.length) { c = st.disc.loot.pop()!; st.turn.compost = false; }
    else c = draw(st, 'loot');
    if (!c) break;
    P.hand.push(c); got++;
  }
  if (got) { log(st, `${nm(p)} lootea ${got}.`); bump(st, 'loot', p, { v: got }); }
}
/** Descartar n cartas de loot (elige el jugador). */
H.discardLoot = (st, j) => {
  const P = st.P[j.p];
  const n = Math.min(j.d.n, P.hand.length);
  if (n <= 0) return;
  if (!j.ans) {
    ask(st, j, { title: j.d.limit ? 'Tenés más de 10 cartas' : `Descartá ${n === 1 ? 'una carta' : `${n} cartas`} de loot`, opts: P.hand.map((c) => cardOpt(c)), min: n, max: n, pub: `${nm(j.p)} está descartando` });
    return;
  }
  for (const u of j.ans) {
    const c = P.hand.find((x) => x.uid === u);
    if (c) { P.hand = P.hand.filter((x) => x !== c); discard(st, c); }
  }
  log(st, `${nm(j.p)} descarta ${n === 1 ? 'una carta' : `${n} cartas`} de loot.`);
  bump(st, 'discard', j.p);
};

/** Ganar objetos del mazo de tesoros. */
H.treasure = (st, j) => {
  for (let i = 0; i < (j.d.n ?? 1); i++) {
    const c = draw(st, 'treasure');
    if (!c) return;
    gainItem(st, j.p, c);
  }
};
export function gainItem(st: State, p: PlayerId, c: Card, it?: Item) {
  const P = st.P[p];
  const x = it ?? newItem(c);
  P.items.push(x);
  log(st, `${nm(p)} gana ${def(c.id).name}.`, c.id);
  bump(st, 'item', p, { card: c.id });
}
/** Destruir un objeto: va al descarte (The Chest se vuelve un alma). */
export function destroyItem(st: State, u: string): boolean {
  const f = findItem(st, u);
  if (!f) return false;
  const { it, p } = f;
  if (it.eternal) return false;
  const P = st.P[p];
  P.items = P.items.filter((x) => x !== it);
  if (it.id === 't/the-chest') {
    P.souls.push({ uid: it.uid, id: it.id, v: 1 });
    log(st, `The Chest de ${nm(p)} se vuelve un alma.`, it.id);
    return true;
  }
  discard(st, it);
  log(st, `Se destruye ${def(it.id).name} de ${nm(p)}.`, it.id);
  bump(st, 'destroy', p, { card: it.id });
  return true;
}
/** Pasar un objeto a otro jugador (con su estado). */
export function moveItem(st: State, u: string, to: PlayerId) {
  const f = findItem(st, u);
  if (!f || f.it.eternal) return;
  st.P[f.p].items = st.P[f.p].items.filter((x) => x !== f.it);
  st.P[to].items.push(f.it);
}

// ---------- tienda ----------
export function shopCost(st: State, p: PlayerId, slot: number | 'deck') {
  return slot === 'deck' ? 10 : Math.max(0, 10 - 5 * count(st.P[p], 't/steamy-sale'));
}
H.buy = (st, j) => {
  const p = j.p;
  if (j.d.slot === 'deck') {
    const c = draw(st, 'treasure');
    if (c) gainItem(st, p, c);
    return;
  }
  const c = st.shop[j.d.slot];
  if (!c || c.uid !== j.d.uid) { st.P[p].cents += j.d.refund ?? 0; log(st, 'El objeto ya no está: se devuelve la plata.'); return; }
  st.shop[j.d.slot] = null;
  gainItem(st, p, c);
  refillShop(st);
};
export function refillShop(st: State) {
  for (let s = 0; s < st.shop.length; s++) if (!st.shop[s]) st.shop[s] = draw(st, 'treasure');
}

// ---------- ataque ----------
H.attack = (st, j) => {
  const p = j.p;
  if (j.d.slot === 'deck') {
    if (!j.d.card) {
      const c = draw(st, 'monster');
      if (!c) return;
      j.d.card = c;
      log(st, `Sale ${def(c.id).name}.`, c.id);
      bump(st, 'reveal', p, { card: c.id });
    }
    const c: Card = j.d.card;
    const d = def(c.id);
    if (d.kind !== 'monster') {
      // Un evento o una maldición: se juega y el ataque termina.
      now_(st, job('nonMonster', p, { card: c }));
      return;
    }
    const slots = st.mons.map((_, i) => i).filter((i) => !st.mons[i].some((m) => inCombat(st, m)));
    if (slots.length > 1 && !j.ans) {
      ask(st, j, { title: `¿Dónde ponés a ${d.name}?`, text: 'Tapa al monstruo que esté en ese espacio.', show: [c.id], opts: slots.map((i) => { const t = st.mons[i][st.mons[i].length - 1]; return textOpt(String(i), `Espacio ${i + 1}`, t ? `Tapa a ${monDef(t).name}` : 'Vacío'); }), min: 1, max: 1, pub: `${nm(p)} elige un espacio` });
      return;
    }
    const s = j.ans ? Number(j.ans[0]) : slots[0] ?? 0;
    const m = newMon(c);
    st.mons[s].push(m);
    j.d = { mon: m.uid };
  }
  const f = findMon(st, j.d.mon);
  if (!f) { log(st, 'El monstruo ya no está.'); return; }
  if (!attackable(f.m)) { log(st, `A ${monDef(f.m).name} no se lo puede atacar: el ataque termina.`, f.m.id); return; }
  st.combat = { p, mon: f.m.uid, n: 0 };
  log(st, `${nm(p)} ataca a ${monDef(f.m).name}.`, f.m.id);
  bump(st, 'fight', p, { card: f.m.id });
  now_(st, job('atkRoll', p));
};

H.atkRoll = (st, j) => {
  const c = st.combat;
  if (!c || c.p !== j.p) return;
  const f = findMon(st, c.mon);
  const P = st.P[j.p];
  if (!f || P.dead) { st.combat = null; return; }
  // Una pelea que no puede terminar (no se le puede pegar y no pega): se corta.
  if (c.n >= 40 || (monAtk(st, f.m) <= 0 && monEv(st, f.m) > 6)) { log(st, `La pelea con ${monDef(f.m).name} no puede terminar: se corta.`, f.m.id); st.combat = null; return; }
  if (j.roll == null) { roll(st, j, `Tirada de ataque contra ${monDef(f.m).name}`, j.p, true); return; }
  const v = j.roll;
  const m = f.m;
  const md = monDef(m);
  c.n++;
  const hit = v >= monEv(st, m);
  c.last = { v, hit };
  const out: Job[] = [];
  // Lo que pasa según el número que salió (el monstruo que se ataca).
  if (m.id === 'm/ring-of-flies' && v === 3) out.push(job('ringOfFlies', j.p));
  if (m.id === 'm/satan' && v === 6) out.push(job('satan', j.p));
  if (m.id === 'm/swarm-of-flies' && v === 5) out.push(job('dmg', j.p, { to: `p:${j.p}`, n: 1, src: m.id }));
  if (m.id === 'm/daddy-long-legs' && v === 1) { st.tEvAll++; log(st, 'Los monstruos ganan +1 de evasión hasta el final del turno.', m.id); }
  if (m.id === 'm/chub' && v === 1) { m.dmg = Math.max(0, m.dmg - 2); log(st, 'Chub se cura 2.', m.id); }
  if (m.id === 'm/moms-hand' && v === 6) { log(st, 'Mom\'s Hand: se cancela todo y termina el turno.', m.id); cancelAllAndEnd(st); return; }
  if (hit) {
    const immune = ((m.id === 'm/pin' || m.id === 'm/hopper') && v === 6) || (m.id === 'm/carrion-queen' && (v === 4 || v === 5));
    const n = atkOf(st, j.p);
    if (immune) out.push(job('note', j.p, { t: `${md.name} no recibe daño con ese número.` }));
    else out.push(job('dmg', j.p, { to: `m:${m.uid}`, n, combat: true, by: j.p, roll: v }));
    if (v === 6 && has(P, 't/ipecac')) for (const q of st.seats) if (q !== j.p) out.push(job('dmg', j.p, { to: `p:${q}`, n: count(P, 't/ipecac'), src: 't/ipecac' }));
  } else {
    let n = monAtk(st, m);
    if (m.id === 'm/horf' && v === 2) n++;
    if ((m.id === 'm/leaper' || m.id === 'm/mom') && v === 1) n *= 2;
    out.push(job('dmg', j.p, { to: `p:${j.p}`, n, combat: true, mon: m.uid }));
  }
  st.turn.rolledAtk = true;
  log(st, hit ? `Le pega a ${md.name}.` : `${md.name} esquiva y contraataca.`, m.id);
  bump(st, hit ? 'hit' : 'miss', j.p, { v });
  now_(st, ...out, job('atkNext', j.p));
};
H.atkNext = (st, j) => {
  const c = st.combat;
  if (!c || c.p !== j.p) return;
  const f = findMon(st, c.mon);
  if (!f || st.P[j.p].dead) { st.combat = null; return; }
  now_(st, job('atkRoll', j.p));
};
H.note = (st, j) => log(st, j.d.t);

// ---------- daño ----------
/** Hacer daño. `to` es "p:<jugador>" o "m:<monstruo>". */
H.dmg = (st, j) => {
  const [kind, id] = String(j.d.to).split(':') as ['p' | 'm', string];
  if (kind === 'p') hurtPlayer(st, j, id);
  else hurtMon(st, j, id);
};

function hurtPlayer(st: State, j: Job, p: PlayerId) {
  const P = st.P[p];
  if (!P || P.dead) return;
  const step = j.d.step ?? 0;
  let n: number = j.d.n;
  if (step === 0) {
    if (n <= 0) return;
    n += count(P, 't/daddy-haunt');
    if (has(P, 't/dry-baby')) n = Math.min(n, 1);
    if (P.bra) { n = Math.min(n, 1); P.bra = false; }
    j.d.n = n;
    j.d.step = 1;
    j.d.hair = count(P, 'l/guppys-hairball');
  }
  // Guppy's Hairball: un 6 previene 1.
  if (j.d.step === 1) {
    if (j.roll != null) { if (j.roll === 6) { j.d.n--; log(st, `Guppy's Hairball previene 1.`); } delete j.roll; j.d.hair--; }
    if (j.d.hair > 0 && j.d.n > 0) { roll(st, j, "Guppy's Hairball", p); return; }
    j.d.step = 2;
  }
  n = j.d.n;
  const cat = P.items.find((it) => behave(it) === 't/the-dead-cat-guppy' && it.counters > 0);
  if (cat && n > 0) { cat.counters = Math.max(0, cat.counters - n); log(st, `The Dead Cat previene ${n} de daño (le quedan ${cat.counters}).`); n = 0; }
  let host = 0;
  if (P.shields.length && n > 0) {
    for (const s of P.shields) { n = s.n === 'all' ? 0 : Math.max(0, n - s.n); if ((s as any).host) host++; }
    P.shields = [];
    if (n === 0) log(st, `Se previene el daño a ${nm(p)}.`);
  }
  const out: Job[] = [];
  for (let i = 0; i < host; i++) out.push(job('pickDamage', p, { n: 1, who: 'otherPlayer', src: 't/host-hat' }));
  if (n <= 0) { now_(st, ...out); bump(st, 'prevent', p); return; }
  const before = P.dmg;
  P.dmg += n;
  P.hurt++;
  log(st, `${nm(p)} recibe ${n} de daño.`, j.d.src);
  bump(st, 'hurt', p, { v: n });
  // Lo que se dispara cuando recibís daño.
  for (const it of P.items) {
    const b = behave(it);
    if (b === 'l/swallowed-penny') out.push(job('gain', p, { n: 1 }));
    if (b === 't/fanny-pack') out.push(job('loot', p, { n: 1 }));
    if (b === 'c/forever-alone') it.charged = true;
    if (b === 't/the-poop') it.counters++;
    if (b === 't/cambion-conception') { it.counters += n; if (it.counters >= 6) { it.counters -= 6; out.push(job('treasure', p, { n: 1 })); } }
    if (b === 't/curse-of-the-tower') out.push(job('fxRoll', p, { id: b }));
    if (b === 't/belly-button' && !P.charOn) { P.charOn = true; log(st, `${nm(p)} recarga su personaje (Belly Button).`); }
  }
  if (P.hurt === 1 && has(P, 't/the-habit')) out.push(job('recharge', p, { src: 't/the-habit', may: true }));
  // Monstruos que hacen daño de combate.
  if (j.d.combat && j.d.mon) {
    const f = findMon(st, j.d.mon);
    if (f) {
      const mid = f.m.id;
      if (mid === 'm/scolex') out.push(job('discardLoot', p, { n: 1 }));
      if (mid === 'm/keeper-head') out.push(job('lose', p, { n: 2 }));
      if (mid === 'm/the-bloat') for (const q of st.seats) if (q !== active(st)) out.push(job('dmg', q, { to: `p:${q}`, n: 1, src: mid }));
      if (mid === 'm/greed') for (const q of st.seats) out.push(job('lose', q, { n: 4 }));
      if (mid === 'm/mega-fatty') { f.m.dmg = Math.max(0, f.m.dmg - 1); }
      if (mid === 'm/rage-creep' && p === active(st)) out.push(job('dmg', p, { to: `p:${left(st, p)}`, n, src: mid }));
    }
  }
  if (P.dmg >= maxHp(st, p)) out.unshift(job('pdie', p, { before }));
  now_(st, ...out);
}

function hurtMon(st: State, j: Job, u: string) {
  const f = findMon(st, u);
  if (!f) return;
  const m = f.m;
  let n: number = j.d.n;
  if (n <= 0) return;
  // The Duke of Flies: el jugador activo tira; con 1 se previene.
  if (m.id === 'm/the-duke-of-flies' && !j.d.duke) {
    if (j.roll == null) { roll(st, j, 'The Duke of Flies', active(st)); return; }
    j.d.duke = true;
    if (j.roll === 1) { log(st, 'The Duke of Flies previene el daño.', m.id); return; }
  }
  if (m.bra) { n = Math.min(n, 1); m.bra = false; }
  if (m.shields.length) {
    for (const s of m.shields) n = s.n === 'all' ? 0 : Math.max(0, n - s.n);
    m.shields = [];
    if (n === 0) { log(st, `Se previene el daño a ${monDef(m).name}.`); return; }
  }
  m.dmg += n;
  m.hits++;
  log(st, `${monDef(m).name} recibe ${n} de daño.`, m.id);
  bump(st, 'mhurt', j.d.by, { card: m.id, v: n });
  const out: Job[] = [];
  const a = active(st);
  if (m.id === 'm/war' || m.id === 'm/dark-one') m.tAtk++;
  if (m.id === 'm/the-haunt' && m.hits % 2 === 0) m.tEv++;
  if (m.id === 'm/evil-twin') out.push(job('dmg', a, { to: `p:${left(st, a)}`, n, src: m.id }));
  if (m.id === 'm/dople') out.push(job('dmg', a, { to: `p:${right(st, a)}`, n, src: m.id }));
  if (j.d.combat) {
    if (m.id === 'm/lust') out.push(job('dmg', a, { to: `p:${j.d.by}`, n: 1, src: m.id }));
    if (m.id === 'm/gluttony' && j.d.roll === 6) out.push(job('dmg', a, { to: `p:${left(st, a)}`, n: 1, src: m.id }));
    if (j.d.by && has(st.P[j.d.by], 't/brimstone')) {
      for (let i = 0; i < count(st.P[j.d.by], 't/brimstone'); i++) out.push(job('pickDamage', j.d.by, { n: 1, who: 'otherPlayer', src: 't/brimstone' }));
    }
  }
  if (monLeft(m) <= 0) out.unshift(job('mdie', a, { mon: m.uid, roll: j.d.combat ? j.d.roll : null }));
  now_(st, ...out);
}

/** Elegir a quién hacerle daño (Brimstone, Host Hat, Mulliboom…). */
H.pickDamage = (st, j) => {
  const who: string = j.d.who;
  const opts: Opt[] = [];
  if (who !== 'monster') for (const q of st.seats) if (!(who === 'otherPlayer' && q === j.p) && !st.P[q].dead) opts.push(playerOpt(st, q));
  if (who === 'any' || who === 'monster') for (const { m } of allMons(st)) opts.push(monOpt(st, m));
  if (!opts.length) return;
  if (!j.ans) {
    ask(st, j, { title: `${j.d.src ? def(j.d.src).name + ': ' : ''}hacé ${j.d.n} de daño`, opts, min: 1, max: 1, pub: `${nm(j.p)} elige a quién hacerle daño` });
    return;
  }
  now_(st, job('dmg', j.p, { to: j.ans[0], n: j.d.n, src: j.d.src, by: j.p }));
};

/** Matar directamente (Death, Chaos Card, Satan…). */
H.kill = (st, j) => {
  const [kind, id] = String(j.d.to).split(':');
  if (kind === 'p') { const P = st.P[id]; if (P && !P.dead) now_(st, job('pdie', id, { before: P.dmg })); }
  else { const f = findMon(st, id); if (f) now_(st, job('mdie', active(st), { mon: id })); }
};

// ---------- muerte de un jugador ----------
H.pdie = (st, j) => {
  const p = j.p;
  const P = st.P[p];
  const step = j.d.step ?? 0;
  if (step === 0 && P.dead) return;
  // Broken Ankh (6) y Guppy's Collar (1-3) pueden prevenir la muerte.
  if (step === 0) {
    j.d.step = 1;
    j.d.saves = [...P.items.filter((it) => behave(it) === 'l/broken-ankh'), ...P.items.filter((it) => behave(it) === 't/guppys-collar')].map((it) => behave(it));
  }
  if (j.d.step === 1) {
    if (j.roll != null) {
      const s = j.d.saves.shift();
      const saved = s === 'l/broken-ankh' ? j.roll === 6 : j.roll <= 3;
      delete j.roll;
      if (saved) {
        P.dmg = Math.min(j.d.before ?? 0, maxHp(st, p) - 1);
        log(st, `${def(s).name} salva a ${nm(p)} de la muerte.`, s);
        bump(st, 'saved', p, { card: s });
        if (p === active(st)) cancelAllAndEnd(st);
        return;
      }
    }
    if (j.d.saves.length) { roll(st, j, def(j.d.saves[0]).name, p); return; }
    j.d.step = 2;
  }
  if (j.d.step === 2) {
    P.dead = true;
    if (st.combat?.p === p) st.combat = null;
    log(st, `${nm(p)} muere.`);
    bump(st, 'die', p);
    // Antes de pagar las penalizaciones.
    const out: Job[] = [];
    if (has(P, 't/suicide-king')) out.push(job('loot', p, { n: 3 * count(P, 't/suicide-king') }));
    if (has(P, 't/greeds-gullet')) out.push(job('gain', p, { n: 8 * count(P, 't/greeds-gullet') }));
    for (const q of holders(st, 'l/bloody-penny')) out.push(job('loot', q, { n: count(st.P[q], 'l/bloody-penny') }));
    for (const it of P.items) if (['t/daddy-haunt', 't/baby-haunt'].includes(behave(it))) out.push(job('giveHaunt', p, { item: it.uid }));
    j.d.step = 3;
    now_(st, ...out, j);
    return;
  }
  if (j.d.step === 3) {
    j.d.step = 4;
    now_(st, job('penalty', p), j);
    return;
  }
  // Después de pagar las penalizaciones.
  const out: Job[] = [];
  if (has(P, 'c/lazarus-rags')) out.push(job('treasure', p, { n: count(P, 'c/lazarus-rags') }));
  if (p === active(st)) {
    st.win = null; st.cleared = null; st.combat = null;
    // El turno termina: lo que quedaba por hacer se descarta.
    for (const it of st.stack.slice().reverse()) cancelItem(st, it.uid);
    st.stack = [];
    dropFrames(st);
    st.frames.push([...out, job('endTurn', p)]);
    return;
  }
  now_(st, ...out);
};

/** La penalización de muerte: maldiciones, 1 loot, 1¢, 1 objeto no eterno; todo se desactiva. */
H.penalty = (st, j) => {
  const p = j.p;
  const P = st.P[p];
  const shadow = st.seats.find((q) => q !== p && has(st.P[q], 't/shadow'));
  const step = j.d.step ?? 0;
  if (step === 0) {
    for (const c of P.curses) {
      if (c.id === 'm/curse-of-loss') now_(st, job('loseSoul', p, { n: 1 }));
      discard(st, c);
    }
    if (P.curses.length) log(st, `Se descartan las maldiciones de ${nm(p)}.`);
    P.curses = [];
    j.d.step = 1;
    now_(st, j);
    return;
  }
  if (step === 1) {
    // Un loot (lo elige el que muere; si hay Shadow, se lo lleva su dueño).
    if (P.hand.length && !j.ans) { ask(st, j, { title: 'Penalización: descartá un loot', opts: P.hand.map((c) => cardOpt(c)), min: 1, max: 1, pub: `${nm(p)} paga la penalización` }); return; }
    if (j.ans) {
      const c = P.hand.find((x) => x.uid === j.ans![0]);
      if (c) { P.hand = P.hand.filter((x) => x !== c); if (shadow) st.P[shadow].hand.push(c); else discard(st, c); }
      delete j.ans;
    }
    const k = Math.min(1, P.cents);
    P.cents -= k;
    if (shadow && k) st.P[shadow].cents += k;
    j.d.step = 2;
  }
  if (j.d.step === 2) {
    const items = P.items.filter((it) => !it.eternal);
    if (items.length && !j.ans) {
      const chooser = shadow ?? p;
      ask(st, j, { title: shadow ? `Shadow: elegí qué objeto de ${nm(p)} se destruye` : 'Penalización: destruí un objeto', opts: items.map((it) => cardOpt(it)), min: 1, max: 1, pub: `${nm(chooser)} elige qué objeto se destruye` }, chooser);
      return;
    }
    if (j.ans) destroyItem(st, j.ans[0]);
    P.charOn = false;
    for (const it of P.items) it.charged = false;
    log(st, `${nm(p)} paga la penalización de muerte.`);
  }
};

H.giveHaunt = (st, j) => {
  const others = st.seats.filter((q) => q !== j.p);
  if (!others.length || !findItem(st, j.d.item)) return;
  if (!j.ans) { ask(st, j, { title: `¿A quién le das ${def(findItem(st, j.d.item)!.it.id).name}?`, opts: others.map((q) => playerOpt(st, q)), min: 1, max: 1, pub: `${nm(j.p)} elige a quién darle su objeto` }); return; }
  const to = j.ans[0].slice(2);
  moveItem(st, j.d.item, to);
  log(st, `${nm(j.p)} le da su objeto a ${nm(to)}.`);
};

H.loseSoul = (st, j) => {
  const P = st.P[j.p];
  if (!P.souls.length) return;
  if (P.souls.length > 1 && !j.ans) { ask(st, j, { title: 'Destruí un alma', opts: P.souls.map((s) => cardOpt(s)), min: 1, max: 1, pub: `${nm(j.p)} elige qué alma pierde` }); return; }
  const s = P.souls.find((x) => x.uid === (j.ans?.[0] ?? P.souls[0].uid))!;
  P.souls = P.souls.filter((x) => x !== s);
  discard(st, s);
  log(st, `${nm(j.p)} pierde un alma (${def(s.id).name}).`, s.id);
  bump(st, 'loseSoul', j.p);
};

// ---------- muerte de un monstruo ----------
H.mdie = (st, j) => {
  const f = findMon(st, j.d.mon);
  if (!f) return;
  const { m, slot } = f;
  const a = active(st);
  st.mons[slot] = st.mons[slot].filter((x) => x !== m);
  if (st.combat?.mon === m.uid) st.combat = null;
  const d = monDef(m);
  log(st, `Muere ${d.name}.`, m.id);
  bump(st, 'mdie', a, { card: m.id });
  const out: Job[] = [];
  for (const q of holders(st, 't/the-midas-touch')) out.push(job('gain', q, { n: 3 * count(st.P[q], 't/the-midas-touch') }));
  // La recompensa.
  const times = m.id === 'm/dinga' && j.d.roll === 6 ? 2 : 1;
  const r = d.reward ?? {};
  for (let i = 0; i < times; i++) {
    if (r.loot) out.push(job('loot', a, { n: r.loot }));
    if (r.cents) out.push(job('gain', a, { n: r.cents }));
    if (r.treasure) out.push(job('treasure', a, { n: r.treasure }));
    if (r.rollCents || r.rollLoot) out.push(job('rollReward', a, { loot: !!r.rollLoot }));
  }
  // Si es un jefe, el activo se lo queda como alma.
  if (d.souls) out.push(job('takeSoul', a, { card: { uid: m.uid, id: m.id }, v: d.souls }));
  else out.push(job('discardCard', a, { card: { uid: m.uid, id: m.id } }));
  out.push(...monDeathTriggers(st, m, a));
  // Stoney muere cuando muere otro monstruo.
  for (const o of allMons(st)) if (o.m.id === 'm/stoney') out.push(job('mdie', a, { mon: o.m.uid }));
  out.push(job('refill', a));
  now_(st, ...out);
};
H.takeSoul = (st, j) => {
  st.P[j.p].souls.push({ ...j.d.card, v: j.d.v });
  log(st, `${nm(j.p)} gana un alma.`, j.d.card.id);
  bump(st, 'soul', j.p, { card: j.d.card.id });
};
H.discardCard = (st, j) => discard(st, j.d.card);
H.rollReward = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Recompensa'); return; }
  now_(st, job(j.d.loot ? 'loot' : 'gain', j.p, { n: j.roll }));
};

function monDeathTriggers(st: State, m: Mon, a: PlayerId): Job[] {
  const J = (k: string, d: Record<string, any> = {}) => job(k, a, { src: m.id, ...d });
  switch (m.id) {
    case 'm/wizzob': return [J('choosePlayer', { then: 'loseSoul', why: 'destruye un alma' })];
    case 'm/the-lamb': return [J('lambSoul')];
    case 'm/wrath': return [J('fxRoll', { id: m.id })];
    case 'm/sloth': return [J('discardHand')];
    case 'm/rag-man': return [J('fxRoll', { id: m.id, card: { uid: m.uid, id: m.id } })];
    case 'm/moms-eye': return [J('lookHand', { may: true })];
    case 'm/mulliboom': return [J('pickDamage', { n: 3, who: 'player' })];
    case 'm/mulligan': case 'm/mom': return [J('addSlot')];
    case 'm/peep': return [J('peep')];
    case 'm/portal': case 'm/envy': case 'm/conquest': return [J('mustAttack')];
    case 'm/psy-horf': return [J('rechargeAll')];
    case 'm/pestilence': return [J('pickDamage', { n: 1, who: 'any' }), J('pickDamage', { n: 1, who: 'any' })];
    case 'm/moms-dead-hand': return [J('stealItem', { may: true })];
    case 'm/greedling': return [J('choosePlayer', { then: 'lose', n: 7, why: 'pierde 7¢' })];
    case 'm/death': return [J('choosePlayer', { then: 'kill', why: 'muere', alive: true })];
    case 'm/famine': return [J('famine')];
    case 'm/delirium': return [J('delirium', { card: { uid: m.uid, id: m.id } })];
    case 'm/hanger': return [J('shopSlot', { n: 1 })];
    case 'm/big-spider': return [J('extraAttack', { deck: true })];
    case 'm/black-bony': return [J('dmg', { to: `p:${a}`, n: 1 })];
    case 'm/boom-fly': return st.seats.map((q) => J('dmg', { to: `p:${q}`, n: 1 }));
    case 'm/dank-globin': return [J('choosePlayer', { then: 'discardLoot', n: 2, why: 'descarta 2 cartas de loot' })];
    default: return [];
  }
}

/** Rellenar los espacios de monstruo vacíos. Si sale algo que no es un monstruo, se juega y se repite. */
H.refill = (st, j) => {
  const s = st.mons.findIndex((x) => !x.length);
  if (s < 0) return;
  const c = draw(st, 'monster');
  if (!c) return;
  const d = def(c.id);
  if (d.kind === 'monster') {
    st.mons[s].push(newMon(c));
    log(st, `${d.name} aparece en un espacio.`, c.id);
    bump(st, 'reveal', j.p, { card: c.id });
    now_(st, job('refill', j.p));
    return;
  }
  log(st, `Sale ${d.name}.`, c.id);
  bump(st, 'reveal', j.p, { card: c.id });
  now_(st, job('nonMonster', active(st), { card: c }), job('refill', j.p));
};
/** Un evento o una maldición del mazo de monstruos. */
H.nonMonster = (st, j) => {
  const c: Card = j.d.card;
  const d = def(c.id);
  if (d.kind === 'curse') { now_(st, job('giveCurse', active(st), { card: c })); return; }
  now_(st, job('event', active(st), { id: c.id }), job('discardCard', j.p, { card: c }));
};
H.giveCurse = (st, j) => {
  const c: Card = j.d.card;
  if (!j.ans) { ask(st, j, { title: `¿A quién le das ${def(c.id).name}?`, show: [c.id], opts: st.seats.map((q) => playerOpt(st, q)), min: 1, max: 1, pub: `${nm(j.p)} elige a quién maldecir` }); return; }
  const q = j.ans[0].slice(2);
  st.P[q].curses.push(c);
  log(st, `${nm(q)} recibe ${def(c.id).name}.`, c.id);
  bump(st, 'curse', q, { card: c.id });
};

// ---------- elegir un jugador y aplicarle algo ----------
H.choosePlayer = (st, j) => {
  const opts = st.seats.filter((q) => !(j.d.alive && st.P[q].dead) && !(j.d.others && q === j.p)).map((q) => playerOpt(st, q));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: `${j.d.src ? def(j.d.src).name + ': ' : ''}elegí un jugador`, text: `Ese jugador ${j.d.why}.`, opts, min: 1, max: 1, pub: `${nm(j.p)} elige un jugador` }); return; }
  const q = j.ans[0].slice(2);
  const t = j.d.then;
  if (t === 'kill') now_(st, job('kill', j.p, { to: `p:${q}` }));
  else now_(st, job(t, q, { n: j.d.n }));
};

