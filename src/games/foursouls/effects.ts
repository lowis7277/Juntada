// Four Souls: lo que hace cada carta. Los loot y las habilidades de los objetos se describen igual:
// `pick` dice qué se elige al jugarla (antes de que vaya a la pila, a la vista de todos) y `res` qué hace
// al resolverse. También están los efectos que se disparan solos (tiradas, eventos, triggers).
import type { PlayerId } from '../../core/types';
import { base, def } from './cards';
import {
  active, allMons, behave, bump, count, d6, deckOf, discard, draw, findItem, findMon, has, hasRoom, holders, inCombat, log, maxHp, roomsIn,
  monDef, newItem, newMon, nm, order, peek, rint, soulsOf, uid, DECK_NAME,
  type Card, type DeckK, type Item, type Job, type Opt, type SItem, type State,
} from './engine';
import {
  ask, cancelAllAndEnd, cancelItem, cardOpt, clamp, deckOpts, destroyItem, fire as fireFx, gain, gainItem, H, job, layer, lootN, lose,
  gainSoul, moveItem, monOpt, now_, onPlace, playerOpt, pushStack, refillShop, roll, textOpt, YESNO,
} from './flow';

// ---------- descripción de un efecto ----------
export interface Q { title: string; text?: string; opts: Opt[]; min?: number; max?: number; show?: string[] }
export interface Fx {
  /** La próxima pregunta antes de jugarla (null: ya está todo elegido). */
  pick?: (st: State, p: PlayerId, picks: string[], d: Record<string, any>) => Q | null;
  /** Qué hace al resolverse. Es un trabajo: puede preguntar y tirar dados. Sus elecciones están en j.d.picks. */
  res: (st: State, j: Job) => void;
  /** Se puede usar ahora (además de tener a quién elegir). */
  ok?: (st: State, p: PlayerId, d: Record<string, any>) => boolean;
}
/** Una habilidad de un objeto: cuesta activarlo (↷), plata, contadores o destruirlo. */
export interface Ab extends Fx {
  label: string;
  tap?: boolean;
  cents?: number;
  counters?: number;
  destroy?: boolean;
  /** Cuesta descartar cartas de loot (se eligen al usarla; quedan en d.paid). */
  discard?: number;
  /** Cuesta vida (pagá 1 vida). */
  life?: number;
}
export const FX: Record<string, Fx> = {};
export const ABIL: Record<string, Ab[]> = {};

// ---------- ayudas para elegir ----------
export const P_ = (k: string) => k.slice(2);
export const players = (st: State, f: (q: PlayerId) => boolean = () => true): Opt[] => st.seats.filter(f).map((q) => playerOpt(st, q));
export const pm = (st: State): Opt[] => [...players(st), ...allMons(st).map(({ m }) => monOpt(st, m))];
export const mons = (st: State, f: (m: ReturnType<typeof allMons>[number]['m']) => boolean = () => true): Opt[] => allMons(st).filter(({ m }) => f(m)).map(({ m }) => monOpt(st, m));
export const rolls = (st: State, f: (r: SItem) => boolean = () => true): Opt[] =>
  st.stack.filter((x) => x.k === 'roll' && f(x)).map((r) => textOpt(`s:${r.uid}`, `${r.v}`, `${nm(r.p)} · ${r.label}`));
export const items = (st: State, f: (it: Item, q: PlayerId) => boolean): Opt[] =>
  st.seats.flatMap((q) => st.P[q].items.filter((it) => f(it, q)).map((it) => ({ ...cardOpt(it, nm(q)), k: `i:${it.uid}` })));
export const decks = (): Opt[] => deckOpts();
export const nums = (a = 1, b = 6): Opt[] => Array.from({ length: b - a + 1 }, (_, i) => textOpt(String(a + i), String(a + i)));
export const modes = (...xs: string[]): Opt[] => xs.map((x, i) => textOpt(`o${i}`, x));
export const one = (title: string, opts: Opt[], text?: string): Q => ({ title, opts, text, min: 1, max: 1 });

/** Una sola elección. */
export const pick1 = (f: (st: State, p: PlayerId, d: Record<string, any>) => Q) => (st: State, p: PlayerId, picks: string[], d: Record<string, any>) => (picks.length ? null : f(st, p, d));

/** Lo que hacen las tiradas de "tirá. 1-2: …". */
export type Out = (st: State, p: PlayerId) => Job[];
export const G = (n: number): Out => (_st, p) => [job('gain', p, { n })];
export const L = (n: number): Out => (_st, p) => [job('loot', p, { n })];
export const D = (n: number): Out => (_st, p) => [job('dmg', p, { to: `p:${p}`, n })];
export const LOSE = (n: number): Out => (_st, p) => [job('lose', p, { n })];
export const T = (n: number): Out => (_st, p) => [job('treasure', p, { n })];
export const NADA: Out = () => [];
export const each = (o: (q: PlayerId) => Job): Out => (st) => order(st).map(o);
/** Tabla de 6 resultados. */
export const table = (...xs: Out[]) => xs;
export const by3 = (a: Out, b: Out, c: Out) => table(a, a, b, b, c, c);

/** Un efecto que solo tira y hace algo según el número. */
export function rollFx(why: string, t: Out[]): Fx['res'] {
  return (st, j) => {
    if (j.roll == null) { roll(st, j, why); return; }
    now_(st, ...t[j.roll - 1](st, j.p));
  };
}

// ---------- ayudas de efectos ----------
export function shield(st: State, to: string, n: number | 'all', host = false) {
  const [k, id] = to.split(':');
  if (k === 'p') { st.P[id].shields.push(host ? ({ n, host: true } as any) : { n }); log(st, `${nm(id)} va a prevenir ${n === 'all' ? 'el próximo daño' : `${n} de daño`}.`); }
  else { const f = findMon(st, id); if (f) f.m.shields.push({ n }); }
}
export function changeRoll(st: State, k: string, f: (r: SItem) => void) {
  const r = st.stack.find((x) => `s:${x.uid}` === k && x.k === 'roll');
  if (!r) return;
  f(r);
  r.v = clamp(r.base! + (r.d.mod ?? 0));
  log(st, `La tirada queda en ${r.v}.`);
  bump(st, 'reroll', r.p, { v: r.v });
}
export const reroll = (st: State, k: string) => changeRoll(st, k, (r) => {
  r.base = d6();
  if (r.base !== 1) return;
  for (const q of holders(st, 't/dads-lost-coin')) layer(st, [job('dadsCoin', q, { r: r.uid })]);
  if (has(st.P[r.p], 't/sacred-heart')) layer(st, [job('sacredHeart', r.p, { r: r.uid })]);
});
export const addRoll = (st: State, k: string, n: number) => changeRoll(st, k, (r) => { r.d.mod = (r.d.mod ?? 0) + n; });
export const setRoll = (st: State, k: string, n: number) => changeRoll(st, k, (r) => { r.base = n; r.d.mod = 0; });
export function rechargeItem(st: State, u: string) {
  const f = findItem(st, u);
  if (f && !f.it.charged) { f.it.charged = true; log(st, `Se recarga ${def(f.it.id).name}.`, f.it.id); }
}
export function steal(st: State, p: PlayerId, k: string) {
  if (k.startsWith('i:')) {
    const f = findItem(st, k.slice(2));
    if (!f || f.it.eternal) return;
    moveItem(st, f.it.uid, p);
    log(st, `${nm(p)} le roba ${def(f.it.id).name} a ${nm(f.p)}.`, f.it.id);
    bump(st, 'steal', p, { card: f.it.id });
  } else if (k.startsWith('shop:')) {
    const s = Number(k.slice(5));
    const c = st.shop[s];
    if (!c) return;
    st.shop[s] = null;
    gainItem(st, p, c);
    refillShop(st);
  }
}
export const otherNonEternal = (st: State, p: PlayerId) => items(st, (it, q) => q !== p && !it.eternal);
export const shopOpts = (st: State): Opt[] => st.shop.flatMap((c, i) => (c ? [{ ...cardOpt(c, 'Tienda'), k: `shop:${i}` }] : []));
export function stealRandomLoot(st: State, p: PlayerId, from: PlayerId) {
  const H_ = st.P[from].hand;
  if (!H_.length) return;
  const c = H_.splice(rint(H_.length), 1)[0];
  st.P[p].hand.push(c);
  log(st, `${nm(p)} le roba una carta de loot a ${nm(from)}.`);
  bump(st, 'steal', p);
}
/** Mirar y ordenar las de arriba de un mazo (o poner 1 arriba y el resto al fondo). */
H.reorder = (st, j) => {
  const k: DeckK = j.d.deck;
  const top = peek(st, k, j.d.n);
  if (!top.length) return;
  if (!j.ans) {
    ask(st, j, {
      title: j.d.oneTop ? `Elegí cuál queda arriba` : `Ordená las de arriba del mazo de ${DECK_NAME[k]}`,
      text: j.d.oneTop ? 'Las otras van al fondo del mazo.' : 'Tocalas en el orden en que van a salir: la primera queda arriba de todo.',
      opts: top.map((c) => cardOpt(c)), min: j.d.oneTop ? 1 : top.length, max: j.d.oneTop ? 1 : top.length, pub: `${nm(j.p)} mira el mazo de ${DECK_NAME[k]}`,
    });
    return;
  }
  const chosen = j.ans.map((u) => top.find((c) => c.uid === u)!).filter(Boolean);
  st.decks[k].splice(0, top.length);
  if (j.d.oneTop) { st.decks[k].unshift(chosen[0]); st.decks[k].push(...top.filter((c) => c !== chosen[0])); }
  else st.decks[k].unshift(...chosen);
  log(st, `${nm(j.p)} acomoda el mazo de ${DECK_NAME[k]}.`, j.d.id);
};
/** Mirar la de arriba de un mazo; se puede poner al fondo. */
H.peekTop = (st, j) => {
  const k: DeckK = j.d.deck;
  const [c] = peek(st, k, 1);
  if (!c) return;
  if (!j.ans) { ask(st, j, { title: `Arriba del mazo de ${DECK_NAME[k]}`, text: '¿La ponés al fondo?', show: [c.id], opts: [textOpt('no', 'Dejarla arriba'), textOpt('yes', 'Al fondo')], min: 1, max: 1, pub: `${nm(j.p)} mira el mazo de ${DECK_NAME[k]}` }); return; }
  if (j.ans[0] === 'yes') { st.decks[k].shift(); st.decks[k].push(c); log(st, `${nm(j.p)} pone la de arriba del mazo de ${DECK_NAME[k]} al fondo.`, j.d.id); }
  else log(st, `${nm(j.p)} mira la de arriba del mazo de ${DECK_NAME[k]}.`, j.d.id);
};
/** Reemplazar el monstruo de un espacio (Ehwaz, Spider Mod). */
H.replaceMon = (st, j) => {
  const s: number = j.d.slot;
  const pile = st.mons[s];
  const top = pile[pile.length - 1];
  if (top && !inCombat(st, top)) { pile.pop(); discard(st, top); log(st, `${monDef(top).name} va al descarte.`, top.id); }
  now_(st, job('putTop', j.p, { slot: s }));
};
/** Poner la de arriba del mazo de monstruos en un espacio (si no es un monstruo, se juega y se repite). */
H.putTop = (st, j) => {
  const c = draw(st, 'monster');
  if (!c) return;
  if (def(c.id).kind === 'monster') { const m = newMon(c); st.mons[j.d.slot].push(m); log(st, `${def(c.id).name} aparece en un espacio.`, c.id); bump(st, 'reveal', j.p, { card: c.id }); now_(st, ...onPlace(st, m)); return; }
  log(st, `Sale ${def(c.id).name}.`, c.id);
  now_(st, job('nonMonster', active(st), { card: c }), job('putTop', j.p, j.d));
};
H.recharge = (st, j) => {
  const opts = st.P[j.p].items.filter((it) => !it.charged && (def(behave(it)).act || def(it.id).act)).map((it) => ({ ...cardOpt(it), k: it.uid }));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: `${j.d.src ? def(j.d.src).name + ': ' : ''}recargá un objeto`, opts: [...opts, ...(j.d.may ? [textOpt('no', 'No')] : [])], min: 1, max: 1, pub: `${nm(j.p)} elige qué recargar` }); return; }
  if (j.ans[0] !== 'no') rechargeItem(st, j.ans[0]);
};
H.rechargeAll = (st, j) => { for (const it of st.P[j.p].items) it.charged = true; log(st, `${nm(j.p)} recarga todos sus objetos.`); };

// ---------- loot ----------
const coins: [string, number][] = [['l/a-penny', 1], ['l/2-cents', 2], ['l/3-cents', 3], ['l/4-cents', 4], ['l/a-nickel', 5], ['l/a-dime', 10]];
for (const [id, n] of coins) FX[id] = { res: (st, j) => gain(st, j.p, n) };
export const dmgPick = (n: number): Fx => ({
  pick: pick1((st) => one(`¿A quién le hacés ${n} de daño?`, pm(st))),
  res: (st, j) => now_(st, job('dmg', j.p, { to: j.d.picks[0], n, by: j.p, src: j.d.id })),
});
FX['l/bomb'] = dmgPick(1);
FX['l/gold-bomb'] = dmgPick(3);
FX['l/butter-bean'] = {
  pick: pick1((st) => one('¿Qué cancelás?', st.stack.filter((x) => x.k === 'loot' || x.k === 'abil').map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))))),
  res: (st, j) => cancelItem(st, j.d.picks[0].slice(2)),
};
export const rerollFx: Fx = { pick: pick1((st) => one('¿Qué tirada se vuelve a tirar?', rolls(st))), res: (st, j) => reroll(st, j.d.picks[0]) };
FX['l/dice-shard'] = rerollFx;
FX['l/lil-battery'] = {
  pick: pick1((st) => one('¿Qué objeto recargás?', items(st, (it) => !it.charged && !!def(behave(it)).act))),
  res: (st, j) => rechargeItem(st, P_(j.d.picks[0])),
};
FX['l/mega-battery'] = {
  pick: pick1((st) => one('¿De quién recargás los objetos?', players(st))),
  res: (st, j) => now_(st, job('rechargeAll', P_(j.d.picks[0]))),
};
FX['l/soul-heart'] = { pick: pick1((st) => one('¿Quién previene 1 de daño?', players(st))), res: (st, j) => shield(st, j.d.picks[0], 1) };
FX['l/ehwaz'] = {
  res: (st, j) => { for (let s = 0; s < st.mons.length; s++) if (st.mons[s].length && !st.mons[s].some((m) => inCombat(st, m))) now_(st, job('replaceMon', j.p, { slot: s })); },
};
FX['l/dagaz'] = {
  pick: (st, _p, picks) => {
    if (!picks.length) return one('Elegí uno', modes('Destruir una maldición', 'Prevenir 1 de daño a un jugador'));
    if (picks.length === 1) return picks[0] === 'o0'
      ? one('¿Qué maldición?', st.seats.flatMap((q) => st.P[q].curses.map((c) => ({ ...cardOpt(c, nm(q)), k: `c:${c.uid}` }))))
      : one('¿Quién?', players(st));
    return null;
  },
  res: (st, j) => {
    const [m, t] = j.d.picks;
    if (m === 'o1') { shield(st, t, 1); return; }
    for (const q of st.seats) {
      const c = st.P[q].curses.find((x) => `c:${x.uid}` === t);
      if (c) { st.P[q].curses = st.P[q].curses.filter((x) => x !== c); discard(st, c); log(st, `Se destruye ${def(c.id).name}.`, c.id); }
    }
  },
};
FX['l/blank-rune'] = {
  res: rollFx('Blank Rune', table(
    each((q) => job('gain', q, { n: 1 })), each((q) => job('loot', q, { n: 2 })), each((q) => job('dmg', q, { to: `p:${q}`, n: 3 })),
    each((q) => job('gain', q, { n: 4 })), each((q) => job('loot', q, { n: 5 })), each((q) => job('gain', q, { n: 6 })),
  )),
};
FX['l/pills'] = { res: rollFx('Pills!', by3((st, p) => { st.P[p].tAtk++; log(st, `${nm(p)} gana +1 de ataque.`); return []; }, (st, p) => { st.P[p].tHp++; log(st, `${nm(p)} gana +1 de vida.`); return []; }, D(1))) };
FX['l/pills-2'] = { res: rollFx('Pills!', by3(G(4), G(7), LOSE(4))) };
FX['l/pills-3'] = { res: rollFx('Pills!', by3(L(1), L(3), (_st, p) => [job('discardLoot', p, { n: 1 })])) };
FX['l/o-the-fool'] = { res: (st) => { log(st, 'The Fool: se cancela todo y termina el turno.'); cancelAllAndEnd(st); } };
FX['l/i-the-magician'] = {
  pick: (st, _p, picks) => (!picks.length ? one('¿Qué tirada cambiás?', rolls(st)) : picks.length === 1 ? one('¿A qué número?', nums()) : null),
  res: (st, j) => setRoll(st, j.d.picks[0], Number(j.d.picks[1])),
};
FX['l/ii-the-high-priestess'] = {
  pick: pick1((st) => one('¿A quién?', pm(st), 'Tirás un dado y le hacés ese daño.')),
  res: (st, j) => { if (j.roll == null) { roll(st, j, 'The High Priestess'); return; } now_(st, job('dmg', j.p, { to: j.d.picks[0], n: j.roll, by: j.p })); },
};
export const buff = (f: (st: State, q: PlayerId) => void, text: string): Fx => ({
  pick: pick1((st) => one('¿A quién?', players(st))),
  res: (st, j) => { const q = P_(j.d.picks[0]); f(st, q); log(st, `${nm(q)} ${text}.`); },
});
FX['l/iii-the-empress'] = buff((st, q) => { st.P[q].tAtk++; st.P[q].tRoll++; }, 'gana +1 de ataque y +1 a las tiradas');
FX['l/vi-the-lovers'] = buff((st, q) => { st.P[q].tHp += 2; }, 'gana +2 de vida');
FX['l/vii-the-chariot'] = buff((st, q) => { st.P[q].tAtk++; st.P[q].tHp++; }, 'gana +1 de ataque y +1 de vida');
FX['l/xi-strength'] = buff((st, q) => { st.P[q].tAtk++; if (q === active(st)) st.turn.atk++; }, 'gana +1 de ataque y un ataque más');
FX['l/iv-the-emperor'] = { res: (st, j) => now_(st, job('reorder', j.p, { deck: 'monster', n: 5, oneTop: true })) };
FX['l/ix-the-hermit'] = { res: (st, j) => now_(st, job('reorder', j.p, { deck: 'treasure', n: 5, oneTop: true })) };
FX['l/xviii-the-moon'] = { res: (st, j) => now_(st, job('reorder', j.p, { deck: 'loot', n: 5, oneTop: true })) };
FX['l/v-the-hierophant'] = { pick: pick1((st) => one('¿Quién previene hasta 2 de daño?', pm(st))), res: (st, j) => shield(st, j.d.picks[0], 2) };
FX['l/viii-justice'] = {
  pick: pick1((st, p) => one('¿Con quién te igualás?', players(st, (q) => q !== p), 'Looteás y ganás ¢ hasta tener lo mismo que él.')),
  res: (st, j) => {
    const q = st.P[P_(j.d.picks[0])], P = st.P[j.p];
    const l = q.hand.length - P.hand.length, c = q.cents - P.cents;
    if (l > 0) lootN(st, j.p, l);
    if (c > 0) gain(st, j.p, c);
  },
};
FX['l/x-wheel-of-fortune'] = { res: rollFx('Wheel of Fortune', table(G(1), D(2), L(3), LOSE(4), G(5), T(1))) };
FX['l/xii-the-hanged-man'] = { res: (st, j) => now_(st, job('peekTop', j.p, { deck: 'loot' }), job('peekTop', j.p, { deck: 'treasure' }), job('peekTop', j.p, { deck: 'monster' }), job('loot', j.p, { n: 2 })) };
FX['l/xiii-death'] = { pick: pick1((st) => one('¿Quién muere?', players(st, (q) => !st.P[q].dead))), res: (st, j) => now_(st, job('kill', j.p, { to: j.d.picks[0] })) };
FX['l/xiv-temperance'] = {
  pick: pick1(() => one('Elegí uno', modes('Recibir 1 de daño y ganar 4¢', 'Recibir 2 de daño y ganar 8¢'))),
  res: (st, j) => { const k = j.d.picks[0] === 'o0' ? 1 : 2; now_(st, job('dmg', j.p, { to: `p:${j.p}`, n: k }), job('gain', j.p, { n: 4 * k })); },
};
FX['l/xv-the-devil'] = {
  pick: (st, p, picks) => {
    if (!picks.length) return one('¿Qué objeto tuyo destruís?', items(st, (it, q) => q === p && !it.eternal));
    if (picks.length === 1) return one('¿Qué robás?', [...otherNonEternal(st, p), ...shopOpts(st)]);
    return null;
  },
  res: (st, j) => { if (destroyItem(st, P_(j.d.picks[0]))) steal(st, j.p, j.d.picks[1]); },
};
FX['l/xvi-the-tower'] = {
  res: rollFx('The Tower', by3(each((q) => job('dmg', q, { to: `p:${q}`, n: 1 })), (st, p) => allMons(st).map(({ m }) => job('dmg', p, { to: `m:${m.uid}`, n: 1 })), each((q) => job('dmg', q, { to: `p:${q}`, n: 2 })))),
};
FX['l/xvii-the-stars'] = { res: (st, j) => now_(st, job('treasure', j.p, { n: 1 })) };
FX['l/xix-the-sun'] = { res: (st, j) => { if (j.p === active(st)) { st.turn.again = true; log(st, `${nm(j.p)} va a jugar un turno extra.`); } } };
FX['l/xx-judgement'] = {
  pick: pick1((st) => { const mx = Math.max(...st.seats.map((q) => soulsOf(st.P[q]))); return one('¿Quién pierde un alma?', players(st, (q) => mx > 0 && soulsOf(st.P[q]) === mx)); }),
  res: (st, j) => now_(st, job('loseSoul', P_(j.d.picks[0]))),
};
FX['l/xxi-the-world'] = {
  res: (st, j) => {
    const cards = st.seats.filter((q) => q !== j.p).flatMap((q) => st.P[q].hand.map((c) => cardOpt(c, nm(q))));
    if (!j.ans && cards.length) { ask(st, j, { title: 'The World: las manos de todos', opts: [textOpt('ok', 'Listo')], show: cards.map((c) => c.card!), min: 1, max: 1, pub: `${nm(j.p)} mira las manos de todos` }); return; }
    now_(st, job('loot', j.p, { n: 2 }));
  },
};
// Trinkets: al resolverse quedan en juego (lo hace lootDone). Lost Soul se vuelve un alma.
for (const id of ['l/purple-heart', 'l/golden-horseshoe', 'l/cains-eye', 'l/swallowed-penny', 'l/counterfeit-penny', 'l/curved-horn', 'l/broken-ankh', 'l/bloody-penny', 'l/guppys-hairball', 'l/lost-soul']) FX[id] = { res: () => {} };

/** Termina de jugarse un loot: va al descarte, queda en juego (trinket) o al fondo (The Sun). */
H.lootDone = (st, j) => {
  const c: Card = j.d.card;
  // Una copia (Pop Pop!, Baba) no es una carta; una emboscada que se volvió monstruo ya está en la mesa.
  if (!c || findMon(st, c.uid) || st.turn.f.ambush?.includes(c.uid)) return;
  const d = def(c.id);
  if (c.id === 'l/lost-soul') { gainSoul(st, j.p, { ...c, v: 1 }); return; }
  if (d.trinket) { st.P[j.p].items.push(newItem(c)); log(st, `${d.name} queda en juego frente a ${nm(j.p)}.`, c.id); return; }
  if (c.id === 'l/xix-the-sun') { st.decks.loot.push(c); return; }
  discard(st, c);
};

// ---------- objetos iniciales ----------
export const rollPick = (title = '¿Qué tirada?', f?: (r: SItem) => boolean) => pick1((st) => one(title, rolls(st, f)));
ABIL['c/the-d6'] = [{ label: 'Volver a tirar', tap: true, ...rerollFx }];
ABIL['c/yum-heart'] = [{ label: 'Prevenir daño', tap: true, pick: pick1((st) => one('¿Quién previene el próximo daño?', pm(st))), res: (st, j) => shield(st, j.d.picks[0], 'all') }];
ABIL['c/slight-of-hand'] = [{ label: 'Ordenar un mazo', tap: true, pick: pick1(() => one('¿Qué mazo?', decks())), res: (st, j) => now_(st, job('reorder', j.p, { deck: j.d.picks[0], n: 5 })) }];
ABIL['c/book-of-belial'] = [{
  label: '±1 a una tirada', tap: true,
  pick: (st, _p, picks) => (!picks.length ? one('¿Qué tirada?', rolls(st)) : picks.length === 1 ? one('¿Sumás o restás?', [textOpt('+1', '+1'), textOpt('-1', '−1')]) : null),
  res: (st, j) => addRoll(st, j.d.picks[0], Number(j.d.picks[1])),
}];
ABIL['c/forever-alone'] = [{
  label: 'Elegir uno', tap: true,
  pick: (st, p, picks) => {
    if (!picks.length) return one('Elegí uno', modes('Robar 1¢ a otro jugador', 'Mirar la de arriba de un mazo', 'Descartar un loot y lootear 1'));
    if (picks.length === 1 && picks[0] === 'o0') return one('¿A quién?', players(st, (q) => q !== p));
    if (picks.length === 1 && picks[0] === 'o1') return one('¿Qué mazo?', decks());
    return null;
  },
  res: (st, j) => {
    const [m, t] = j.d.picks;
    if (m === 'o0') { const k = lose(st, P_(t), 1); st.P[j.p].cents += k; return; }
    if (m === 'o1') { now_(st, job('peekTop', j.p, { deck: t, look: true })); return; }
    now_(st, job('discardLoot', j.p, { n: 1 }), job('loot', j.p, { n: 1 }));
  },
}];
H.theCurse = (st, j) => {
  if (!j.ans) { ask(st, j, { title: 'The Curse: poné la de arriba de un mazo en su descarte', opts: decks(), min: 1, max: 1, pub: `${nm(j.p)} usa The Curse` }); return; }
  const k = j.ans[0] as DeckK;
  const c = draw(st, k);
  if (c) { st.disc[k].push(c); log(st, `La de arriba del mazo de ${DECK_NAME[k]} va al descarte: ${def(c.id).name}.`, c.id); }
};
ABIL['c/the-curse'] = [{
  label: 'Descarte → mazo', tap: true,
  pick: pick1((st) => one('¿Qué descarte?', decks().filter((o) => st.disc[o.k as DeckK].length))),
  res: (st, j) => { const k = j.d.picks[0] as DeckK; const c = st.disc[k].pop(); if (c) { st.decks[k].unshift(c); log(st, `${def(c.id).name} vuelve arriba del mazo de ${DECK_NAME[k]}.`, c.id); } },
}];
ABIL['c/blood-lust'] = [{
  label: '+1 de ataque', tap: true, pick: pick1((st) => one('¿Quién gana +1 de ataque?', pm(st))),
  res: (st, j) => { const [k, id] = j.d.picks[0].split(':'); if (k === 'p') st.P[id].tAtk++; else { const f = findMon(st, id); if (f) f.m.tAtk++; } log(st, 'Gana +1 de ataque hasta el final del turno.'); },
}];
ABIL['c/incubus'] = [{
  label: 'Elegir uno', tap: true,
  pick: (st, p, picks) => {
    if (!picks.length) return one('Elegí uno', modes('Mirar la mano de un jugador y cambiar una carta', 'Lootear 1 y poner una carta arriba del mazo'));
    if (picks.length === 1 && picks[0] === 'o0') return one('¿De quién?', players(st, (q) => q !== p));
    return null;
  },
  res: (st, j) => {
    if (j.d.picks[0] === 'o0') now_(st, job('swapHand', j.p, { q: P_(j.d.picks[1]) }));
    else now_(st, job('loot', j.p, { n: 1 }), job('topLoot', j.p));
  },
}];
H.swapHand = (st, j) => {
  const Q = st.P[j.d.q], P = st.P[j.p];
  if (!j.ans) {
    ask(st, j, { title: `La mano de ${nm(j.d.q)}`, text: 'Si querés, elegí una suya y una tuya para cambiar.', opts: [...Q.hand.map((c) => cardOpt(c, 'suya')), ...P.hand.map((c) => cardOpt(c, 'tuya'))], min: 0, max: 2, pub: `${nm(j.p)} mira la mano de ${nm(j.d.q)}` });
    return;
  }
  const a = Q.hand.find((c) => j.ans!.includes(c.uid)), b = P.hand.find((c) => j.ans!.includes(c.uid));
  if (a && b) { Q.hand = Q.hand.filter((c) => c !== a).concat(b); P.hand = P.hand.filter((c) => c !== b).concat(a); log(st, `${nm(j.p)} cambia una carta con ${nm(j.d.q)}.`); }
};
H.topLoot = (st, j) => {
  const P = st.P[j.p];
  if (!P.hand.length) return;
  if (!j.ans) { ask(st, j, { title: 'Poné una carta arriba del mazo de loot', opts: P.hand.map((c) => cardOpt(c)), min: 1, max: 1, pub: `${nm(j.p)} elige una carta` }); return; }
  const c = P.hand.find((x) => x.uid === j.ans![0]);
  if (c) { P.hand = P.hand.filter((x) => x !== c); st.decks.loot.unshift(c); log(st, `${nm(j.p)} pone una carta arriba del mazo de loot.`); }
};
ABIL['c/the-bone'] = [
  { label: 'Poner un contador', tap: true, res: (st, j) => { const f = findItem(st, j.d.item); if (f) f.it.counters++; } },
  { label: '+1 a una tirada', counters: 1, pick: rollPick(), res: (st, j) => addRoll(st, j.d.picks[0], 1) },
  { label: '1 de daño', counters: 2, pick: pick1((st) => one('¿A quién?', pm(st))), res: (st, j) => now_(st, job('dmg', j.p, { to: j.d.picks[0], n: 1, by: j.p })) },
  { label: 'Volverse un alma', counters: 5, res: (st, j) => becomeSoul(st, j.p, j.d.item) },
];
export function becomeSoul(st: State, p: PlayerId, u: string) {
  const f = findItem(st, u);
  if (!f) return;
  st.P[f.p].items = st.P[f.p].items.filter((x) => x !== f.it);
  log(st, `${def(f.it.id).name} se vuelve un alma.`, f.it.id);
  gainSoul(st, p, { uid: f.it.uid, id: f.it.id, v: 1 });
}

// ---------- tesoros con habilidad ----------
ABIL['t/crystal-ball'] = [{ label: 'Elegir un número', tap: true, pick: pick1(() => one('¿Qué número?', nums(), 'Si la próxima tirada sale ese número, looteás 3.')), res: (st, j) => { st.turn.crystal = { p: j.p, n: Number(j.d.picks[0]) }; log(st, `${nm(j.p)} elige el ${j.d.picks[0]} con Crystal Ball.`); } }];
ABIL['t/smelter'] = [{ label: 'Descartar un loot: 3¢', ok: (st, p) => st.P[p].hand.length > 0, pick: pick1((st, p) => one('¿Qué loot descartás?', st.P[p].hand.map((c) => cardOpt(c)))), res: (st, j) => { const P = st.P[j.p]; const c = P.hand.find((x) => x.uid === j.d.picks[0]); if (c) { P.hand = P.hand.filter((x) => x !== c); discard(st, c); gain(st, j.p, 3); } } }];
ABIL['t/guppys-head'] = [{ label: 'Que te den un loot', tap: true, pick: pick1((st, p) => one('¿Quién te da una carta de loot?', players(st, (q) => q !== p && st.P[q].hand.length > 0))), res: (st, j) => now_(st, job('giveLoot', P_(j.d.picks[0]), { to: j.p })) }];
H.giveLoot = (st, j) => {
  const P = st.P[j.p];
  if (!P.hand.length) return;
  if (!j.ans) { ask(st, j, { title: `Dale una carta de loot a ${nm(j.d.to)}`, opts: P.hand.map((c) => cardOpt(c)), min: 1, max: 1, pub: `${nm(j.p)} elige qué carta dar` }); return; }
  const c = P.hand.find((x) => x.uid === j.ans![0]);
  if (c) { P.hand = P.hand.filter((x) => x !== c); st.P[j.d.to].hand.push(c); log(st, `${nm(j.p)} le da una carta de loot a ${nm(j.d.to)}.`); }
};
ABIL['t/moms-bra'] = [{ label: 'Daño a 1', tap: true, pick: pick1((st) => one('¿A quién se le reduce el próximo daño a 1?', pm(st))), res: (st, j) => { const [k, id] = j.d.picks[0].split(':'); if (k === 'p') st.P[id].bra = true; else { const f = findMon(st, id); if (f) f.m.bra = true; } } }];
ABIL['t/chaos-card'] = [{
  label: 'Destruir esto', tap: true, destroy: true,
  pick: (st, _p, picks) => {
    if (!picks.length) return one('Elegí uno', modes('Matar a un jugador o monstruo', 'Destruir un objeto o un alma'));
    if (picks.length === 1) return picks[0] === 'o0' ? one('¿A quién?', pm(st)) : one('¿Qué?', [...items(st, (it) => !it.eternal), ...st.seats.flatMap((q) => st.P[q].souls.map((s) => ({ ...cardOpt(s, nm(q)), k: `s:${s.uid}` })))]);
    return null;
  },
  res: (st, j) => {
    const t = j.d.picks[1];
    if (j.d.picks[0] === 'o0') { now_(st, job('kill', j.p, { to: t })); return; }
    if (t.startsWith('i:')) { destroyItem(st, t.slice(2)); return; }
    for (const q of st.seats) { const s = st.P[q].souls.find((x) => `s:${x.uid}` === t); if (s) { st.P[q].souls = st.P[q].souls.filter((x) => x !== s); discard(st, s); log(st, `${nm(q)} pierde un alma.`, s.id); } }
  },
}];
ABIL['t/battery-bum'] = [{ label: '4¢: recargar', cents: 4, pick: pick1((st) => one('¿Qué objeto recargás?', items(st, (it) => !it.charged && !!def(behave(it)).act))), res: (st, j) => rechargeItem(st, P_(j.d.picks[0])) }];
ABIL['t/the-d4'] = [{ label: 'Destruir esto', tap: true, destroy: true, pick: pick1((st) => one('¿De quién cambiás los objetos?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); for (const it of st.P[q].items.filter((x) => !x.eternal)) { destroyItem(st, it.uid); now_(st, job('treasure', q, { n: 1 })); } } }];
ABIL['t/spoon-bender'] = [{ label: '+1 a una tirada', tap: true, pick: rollPick(), res: (st, j) => addRoll(st, j.d.picks[0], 1) }];
ABIL['t/book-of-sin'] = [{ label: 'Tirar', tap: true, res: rollFx('Book of Sin', by3(G(1), L(1), (st, p) => { st.P[p].tHp++; log(st, `${nm(p)} gana +1 de vida.`); return []; })) }];
ABIL['t/mystery-sack'] = [{ label: 'Tirar', tap: true, res: rollFx('Mystery Sack', by3(L(1), G(4), NADA)) }];
ABIL['t/godhead'] = [{ label: 'Tirada a 1 o 6', tap: true, pick: (st, _p, picks) => (!picks.length ? one('¿Qué tirada?', rolls(st)) : picks.length === 1 ? one('¿A qué número?', [textOpt('1', '1'), textOpt('6', '6')]) : null), res: (st, j) => setRoll(st, j.d.picks[0], Number(j.d.picks[1])) }];
ABIL['t/sack-head'] = [{ label: 'Mirar un mazo', tap: true, pick: pick1(() => one('¿Qué mazo?', decks())), res: (st, j) => now_(st, job('peekTop', j.p, { deck: j.d.picks[0] })) }];
ABIL['t/jawbone'] = [{ label: 'Robar 3¢', tap: true, pick: pick1((st, p) => one('¿A quién le robás?', players(st, (q) => q !== p))), res: (st, j) => { const k = lose(st, P_(j.d.picks[0]), 3); st.P[j.p].cents += k; if (k) log(st, `${nm(j.p)} se queda con ${k}¢.`); } }];
ABIL['t/lucky-foot'] = [{ label: 'Hasta +2', tap: true, pick: (st, _p, picks) => (!picks.length ? one('¿Qué tirada?', rolls(st, (r) => !r.atk)) : picks.length === 1 ? one('¿Cuánto sumás?', nums(1, 2)) : null), res: (st, j) => addRoll(st, j.d.picks[0], Number(j.d.picks[1])) }];
ABIL['t/diplopia'] = [{ label: 'Copiar un pasivo', tap: true, pick: pick1((st) => one('¿Qué objeto copia?', items(st, (it) => !it.eternal && !def(behave(it)).act && behave(it) !== 't/diplopia'))), res: (st, j) => { const f = findItem(st, j.d.item), t = findItem(st, P_(j.d.picks[0])); if (f && t) { f.it.tmp = behave(t.it); log(st, `Diplopia copia ${def(behave(t.it)).name} hasta el final del turno.`); } } }];
ABIL['t/modeling-clay'] = [{ label: 'Copiar un objeto', tap: true, pick: pick1((st) => one('¿Qué objeto copia?', items(st, (it) => !it.eternal && behave(it) !== 't/modeling-clay'))), res: (st, j) => { const f = findItem(st, j.d.item), t = findItem(st, P_(j.d.picks[0])); if (f && t) { f.it.copy = behave(t.it); f.it.charged = true; log(st, `Modeling Clay se vuelve ${def(behave(t.it)).name}.`); } } }];
ABIL['t/two-of-clubs'] = [{ label: 'Lootear el doble', tap: true, pick: pick1((st) => one('¿Quién lootea el doble este turno?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); st.P[q].double = true; log(st, `${nm(q)} lootea el doble hasta el final del turno.`); } }];
ABIL['t/remote-detonator'] = [{ label: 'Votar un objeto', tap: true, res: (st, j) => { const box = uid(st, 'v'); now_(st, ...order(st).map((q) => job('vote', q, { box })), job('voteEnd', j.p, { box })); } }];
H.vote = (st, j) => {
  const opts = items(st, (it) => !it.eternal);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Remote Detonator: votá un objeto', text: 'Se destruye el más votado. Si hay empate, no pasa nada.', opts, min: 1, max: 1, pub: `${nm(j.p)} está votando` }); return; }
  (st.votes[j.d.box] ??= {})[j.p] = j.ans[0];
};
H.voteEnd = (st, j) => {
  const v = st.votes[j.d.box] ?? {};
  delete st.votes[j.d.box];
  const n: Record<string, number> = {};
  for (const k of Object.values(v)) n[k] = (n[k] ?? 0) + 1;
  const best = Math.max(0, ...Object.values(n));
  const top = Object.keys(n).filter((k) => n[k] === best);
  if (top.length === 1) destroyItem(st, top[0].slice(2)); else log(st, 'Hay empate: no se destruye nada.');
};
ABIL['t/decoy'] = [{ label: 'Cambiar por otro', tap: true, pick: pick1((st, p) => one('¿Por cuál lo cambiás?', otherNonEternal(st, p))), res: (st, j) => { const t = findItem(st, P_(j.d.picks[0])); if (!t || !findItem(st, j.d.item)) return; moveItem(st, j.d.item, t.p); moveItem(st, t.it.uid, j.p); log(st, `${nm(j.p)} cambia Decoy por ${def(t.it.id).name} de ${nm(t.p)}.`); } }];
ABIL['t/monster-manual'] = [{ label: 'Obligar a atacar', tap: true, pick: pick1((st) => one('¿Qué monstruo tiene que atacar?', mons(st))), res: (st, j) => { st.turn.manual = P_(j.d.picks[0]); log(st, `${nm(active(st))} tiene que atacar a ese monstruo este turno.`); } }];
ABIL['t/boomerang'] = [{ label: 'Robar un loot', tap: true, pick: pick1((st, p) => one('¿A quién?', players(st, (q) => q !== p && st.P[q].hand.length > 0))), res: (st, j) => stealRandomLoot(st, j.p, P_(j.d.picks[0])) }];
ABIL['t/mr-boom'] = [{ label: '1 de daño', tap: true, pick: pick1((st) => one('¿A qué monstruo?', mons(st))), res: (st, j) => now_(st, job('dmg', j.p, { to: j.d.picks[0], n: 1, by: j.p })) }];
ABIL['t/the-d100'] = [{ label: 'Tirar', tap: true, res: rollFx('The D100', table(L(1), L(2), G(3), G(4), (st, p) => { st.P[p].tHp++; return []; }, (st, p) => { st.P[p].tAtk++; return []; })) }];
ABIL['t/guppys-paw'] = [{ label: 'Pagar 1 de vida', tap: true, pick: pick1((st) => one('¿Quién previene hasta 2 de daño?', players(st))), res: (st, j) => { const P = st.P[j.p]; P.dmg++; log(st, `${nm(j.p)} paga 1 de vida.`); shield(st, j.d.picks[0], 2); if (P.dmg >= maxHp(st, j.p)) now_(st, job('pdie', j.p, { before: P.dmg - 1 })); } }];
ABIL['t/contract-from-below'] = [{
  label: 'Destruir 2: robar', ok: (st, p) => st.P[p].items.filter((it) => !it.eternal).length >= 3,
  pick: (st, p, picks) => {
    if (!picks.length) return { title: '¿Qué 2 objetos tuyos destruís?', opts: items(st, (it, q) => q === p && !it.eternal && behave(it) !== 't/contract-from-below'), min: 2, max: 2 };
    if (picks.length === 2) return one('¿Qué robás?', otherNonEternal(st, p));
    return null;
  },
  res: (st, j) => { destroyItem(st, P_(j.d.picks[0])); destroyItem(st, P_(j.d.picks[1])); steal(st, j.p, j.d.picks[2]); },
}];
ABIL['t/the-poop'] = [{ label: 'Prevenir 1', counters: 1, res: (st, j) => shield(st, `p:${j.p}`, 1) }];
ABIL['t/mini-mush'] = [{ label: 'Hasta −2', tap: true, pick: (st, _p, picks) => (!picks.length ? one('¿Qué tirada?', rolls(st)) : picks.length === 1 ? one('¿Cuánto restás?', nums(1, 2)) : null), res: (st, j) => addRoll(st, j.d.picks[0], -Number(j.d.picks[1])) }];
ABIL['t/portable-slot-machine'] = [{ label: '3¢: tirar', cents: 3, res: rollFx('Portable Slot Machine', by3(L(1), G(4), NADA)) }];
ABIL['t/host-hat'] = [{ label: 'Prevenir 1', tap: true, res: (st, j) => shield(st, `p:${j.p}`, 1, true) }];
ABIL['t/no'] = [{ label: 'Cancelar', tap: true, pick: pick1((st) => one('¿Qué habilidad cancelás?', st.stack.filter((x) => x.k === 'abil').map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))))), res: (st, j) => cancelItem(st, j.d.picks[0].slice(2)) }];
ABIL['t/moms-shovel'] = [{ label: 'Robar un alma', tap: true, destroy: true, pick: pick1((st, p) => one('¿Qué alma robás?', st.seats.filter((q) => q !== p).flatMap((q) => st.P[q].souls.map((s) => ({ ...cardOpt(s, nm(q)), k: `s:${s.uid}` }))))), res: (st, j) => { for (const q of st.seats) { const s = st.P[q].souls.find((x) => `s:${x.uid}` === j.d.picks[0]); if (s) { st.P[q].souls = st.P[q].souls.filter((x) => x !== s); st.P[j.p].souls.push(s); log(st, `${nm(j.p)} le roba un alma a ${nm(q)}.`, s.id); bump(st, 'soul', j.p, { card: s.id }); } } } }];
ABIL['t/the-shovel'] = [{ label: 'Monstruo del descarte', tap: true, pick: pick1((st) => one('¿Qué monstruo vuelve arriba del mazo?', st.disc.monster.filter((c) => def(c.id).kind === 'monster').map((c) => cardOpt(c)))), res: (st, j) => { const c = st.disc.monster.find((x) => x.uid === j.d.picks[0]); if (c) { st.disc.monster = st.disc.monster.filter((x) => x !== c); st.decks.monster.unshift(c); log(st, `${def(c.id).name} vuelve arriba del mazo de monstruos.`, c.id); } } }];
ABIL['t/glass-cannon'] = [{
  label: 'Destruir otro y tirar', tap: true,
  pick: pick1((st, p) => one('¿Qué otro objeto tuyo destruís?', items(st, (it, q) => q === p && !it.eternal && behave(it) !== 't/glass-cannon'))),
  res: (st, j) => {
    if (j.roll == null) { if (!destroyItem(st, P_(j.d.picks[0]))) return; roll(st, j, 'Glass Cannon'); return; }
    if (j.roll === 6) rechargeItem(st, j.d.item);
    else { destroyItem(st, j.d.item); now_(st, job('loot', j.p, { n: 2 })); }
  },
}];
ABIL['t/box'] = [{ label: 'Loot sin límite', tap: true, destroy: true, res: (st, j) => { st.P[j.p].plays = 99; if (j.p === active(st)) st.turn.free = true; log(st, `${nm(j.p)} puede jugar todo el loot que quiera este turno.`); } }];
ABIL['t/pay-to-play'] = [{ label: '10¢: robar', cents: 10, pick: pick1((st, p) => one('¿Qué robás?', otherNonEternal(st, p))), res: (st, j) => steal(st, j.p, j.d.picks[0]) }];
ABIL['t/blank-card'] = [{ label: 'Copiar el próximo loot', tap: true, res: (st, j) => { st.turn.blank = j.p; log(st, `${nm(j.p)} va a copiar su próximo loot.`); } }];
ABIL['t/sack-of-pennies'] = [{ label: 'Ganar 1¢', tap: true, res: (st, j) => gain(st, j.p, 1) }];
ABIL['t/tech-x'] = [
  { label: 'Poner un contador', tap: true, res: (st, j) => { const f = findItem(st, j.d.item); if (f) f.it.counters++; } },
  { label: 'Matar', counters: 3, pick: pick1((st) => one('¿A quién matás?', pm(st))), res: (st, j) => now_(st, job('kill', j.p, { to: j.d.picks[0] })) },
];
ABIL['t/bum-friend'] = [{ label: 'Lootear 1', tap: true, res: (st, j) => now_(st, job('loot', j.p, { n: 1 }), job('topLoot', j.p)) }];
ABIL['t/chaos'] = [{ label: 'Pasar las manos', tap: true, res: (st) => { const hs = st.seats.map((q) => st.P[q].hand); st.seats.forEach((q, i) => { st.P[q].hand = hs[(i - 1 + hs.length) % hs.length]; }); log(st, 'Cada jugador le da su mano al de su izquierda.'); bump(st, 'chaos'); } }];
ABIL['t/compost'] = [{ label: 'Lootear del descarte', tap: true, res: (st) => { st.turn.compost = true; log(st, 'El próximo looteo sale del descarte de loot.'); } }];
ABIL['t/donation-machine'] = [{
  label: 'Regalar un objeto: 8¢',
  pick: (st, p, picks) => (!picks.length ? one('¿Qué objeto regalás?', items(st, (it, q) => q === p && !it.eternal && behave(it) !== 't/donation-machine')) : picks.length === 1 ? one('¿A quién?', players(st, (q) => q !== p)) : null),
  res: (st, j) => { const f = findItem(st, P_(j.d.picks[0])); if (!f || f.p !== j.p) return; moveItem(st, f.it.uid, P_(j.d.picks[1])); log(st, `${nm(j.p)} le regala ${def(f.it.id).name} a ${nm(P_(j.d.picks[1]))}.`); gain(st, j.p, 8); },
}];
ABIL['t/potato-peeler'] = [{ label: 'Descartar las de arriba', tap: true, res: (st) => { for (const k of ['loot', 'treasure', 'monster'] as DeckK[]) { const c = draw(st, k); if (c) st.disc[k].push(c); } log(st, 'La de arriba de cada mazo va al descarte.'); } }];
ABIL['t/the-battery'] = [{ label: 'Recargar otro', tap: true, pick: pick1((st) => one('¿Qué objeto recargás?', items(st, (it) => !it.charged && !!def(behave(it)).act && behave(it) !== 't/the-battery'))), res: (st, j) => rechargeItem(st, P_(j.d.picks[0])) }];
ABIL['t/pandoras-box'] = [{
  label: 'Destruir y tirar', tap: true, destroy: true,
  res: (st, j) => {
    if (j.roll == null) { roll(st, j, "Pandora's Box"); return; }
    const outs = table(G(1), G(6), NADA, L(3), G(9), NADA);
    if (j.roll === 3) { now_(st, job('killMon', j.p)); return; }
    if (j.roll === 6) {
      const c: Card = j.d.gone;
      st.disc.treasure = st.disc.treasure.filter((x) => x.uid !== c.uid);
      gainSoul(st, j.p, { ...c, v: 1 });
      return;
    }
    now_(st, ...outs[j.roll - 1](st, j.p));
  },
}];
H.killMon = (st, j) => {
  const opts = mons(st);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: '¿Qué monstruo matás?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige un monstruo` }); return; }
  now_(st, job('kill', j.p, { to: j.ans[0] }));
};
ABIL['t/golden-razor-blade'] = [{ label: '5¢: 1 de daño', cents: 5, pick: pick1((st) => one('¿A quién?', pm(st))), res: (st, j) => now_(st, job('dmg', j.p, { to: j.d.picks[0], n: 1, by: j.p })) }];
ABIL['t/the-d20'] = [{ label: 'Cambiar un objeto', tap: true, pick: pick1((st) => one('¿Qué objeto cambiás?', items(st, (it) => !it.eternal))), res: (st, j) => { const f = findItem(st, P_(j.d.picks[0])); if (f && destroyItem(st, f.it.uid)) now_(st, job('treasure', f.p, { n: 1 })); } }];
ABIL['t/flush'] = [{
  label: 'Elegir uno', tap: true, pick: pick1(() => one('Elegí uno', modes('Monstruos al fondo del mazo', 'La tienda al fondo del mazo'))),
  res: (st, j) => {
    if (j.d.picks[0] === 'o0') {
      for (const s of st.mons) { const t = s[s.length - 1]; if (t && !inCombat(st, t)) { s.pop(); st.decks.monster.push({ uid: t.uid, id: t.id }); } }
      log(st, 'Los monstruos van al fondo del mazo.');
      now_(st, job('refill', j.p), job('refill', j.p), job('refill', j.p), job('refill', j.p));
    } else {
      for (let s = 0; s < st.shop.length; s++) { const c = st.shop[s]; if (c) { st.decks.treasure.push(c); st.shop[s] = null; } }
      refillShop(st);
      log(st, 'La tienda va al fondo del mazo y se repone.');
    }
  },
}];
ABIL['t/razor-blade'] = [{ label: '1 de daño', tap: true, pick: pick1((st) => one('¿A quién?', players(st))), res: (st, j) => now_(st, job('dmg', j.p, { to: j.d.picks[0], n: 1, by: j.p })) }];
ABIL['t/placebo'] = [{
  label: 'Copiar una habilidad', tap: true,
  pick: (st, p, picks, d) => {
    const cands = items(st, (it) => !it.eternal && behave(it) !== 't/placebo' && !!ABIL[behave(it)]?.some((a) => a.tap));
    if (!picks.length) return one('¿Qué habilidad copiás?', cands);
    const f = findItem(st, P_(picks[0]));
    const ab = f && ABIL[behave(f.it)]?.find((a) => a.tap);
    if (!ab?.pick) return null;
    return ab.pick(st, p, picks.slice(1), d);
  },
  res: (st, j) => {
    const f = j.d.picks?.[0] ? findItem(st, P_(j.d.picks[0])) : null;
    const ab = f && ABIL[behave(f.it)]?.find((a) => a.tap);
    if (!ab) return;
    j.d = { ...j.d, picks: j.d.picks.slice(1), placebo: true };
    ab.res(st, j);
  },
}];

// ---------- tiradas que se disparan solas ----------
/** Efectos que tiran un dado solos (Dark Bum, Curse of the Tower, eventos, monstruos). */
const ROLLS: Record<string, { why: string; t: Out[] }> = {
  't/dark-bum': { why: 'Dark Bum', t: by3(G(3), L(1), D(1)) },
  't/curse-of-the-tower': { why: 'Curse of the Tower', t: [...Array(3).fill((st: State, p: PlayerId) => st.seats.filter((q) => q !== p).map((q) => job('dmg', p, { to: `p:${q}`, n: 1 }))), ...Array(3).fill((_st: State, p: PlayerId) => [job('pickDamage', p, { n: 1, who: 'monster', src: 't/curse-of-the-tower' })])] },
  'm/wrath': { why: 'Wrath', t: [...Array(3).fill(each((q) => job('dmg', q, { to: `p:${q}`, n: 1 }))), ...Array(3).fill(each((q) => job('dmg', q, { to: `p:${q}`, n: 2 })))] },
  'm/secret-room': { why: 'Secret Room!', t: table(D(3), (_s, p) => [job('discardLoot', p, { n: 2 })], (_s, p) => [job('discardLoot', p, { n: 2 })], G(7), G(7), T(1)) },
  'm/gold-chest': { why: 'Gold Chest', t: by3(T(1), L(1), L(2)) },
  'm/gold-chest-2': { why: 'Gold Chest', t: by3(T(1), G(5), G(7)) },
  'm/dark-chest': { why: 'Dark Chest', t: by3(L(1), G(3), D(2)) },
  'm/dark-chest-2': { why: 'Dark Chest', t: by3(G(1), L(2), D(2)) },
  'm/cursed-chest': { why: 'Cursed Chest', t: table(D(1), D(1), D(1), D(2), D(2), (_s, p) => [job('guppy', p)]) },
  'm/chest': { why: 'Chest', t: by3(G(1), G(3), G(6)) },
  'm/chest-2': { why: 'Chest', t: by3(L(1), L(2), L(3)) },
};
H.fxRoll = (st, j) => {
  if (j.d.id === 'm/rag-man') {
    if (j.roll == null) { roll(st, j, 'Rag Man'); return; }
    if (j.roll === 1 || j.roll === 6) {
      const c: Card = j.d.card;
      if (st.disc.monster.some((x) => x.uid === c.uid)) { st.disc.monster = st.disc.monster.filter((x) => x.uid !== c.uid); st.decks.monster.unshift(c); log(st, 'Rag Man vuelve arriba del mazo de monstruos.', c.id); }
      else for (const q of st.seats) { const s = st.P[q].souls.find((x) => x.uid === c.uid); if (s) { st.P[q].souls = st.P[q].souls.filter((x) => x !== s); st.decks.monster.unshift(c); log(st, 'Rag Man vuelve arriba del mazo de monstruos.', c.id); } }
    }
    return;
  }
  const r = ROLLS[j.d.id];
  if (!r) return;
  if (j.roll == null) { roll(st, j, r.why); return; }
  now_(st, ...r.t[j.roll - 1](st, j.p));
};
/** Buscar un objeto Guppy en el mazo de tesoros, ganarlo y mezclar. */
H.guppy = (st, j) => {
  const i = st.decks.treasure.findIndex((c) => def(c.id).guppy);
  if (i < 0) { log(st, 'No queda ningún objeto Guppy en el mazo.'); return; }
  const [c] = st.decks.treasure.splice(i, 1);
  gainItem(st, j.p, c);
  st.decks.treasure = rshuffleLocal(st.decks.treasure);
};
const rshuffleLocal = <T,>(xs: T[]) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const k = rint(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };

// ---------- eventos del mazo de monstruos ----------
H.event = (st, j) => {
  const a = active(st);
  const id: string = base(j.d.id);
  switch (id) {
    case 'm/troll-bombs': now_(st, job('dmg', a, { to: `p:${a}`, n: 2, src: id })); return;
    case 'm/mega-troll-bomb': now_(st, ...order(st).map((q) => job('dmg', a, { to: `p:${q}`, n: 2, src: id }))); return;
    case 'm/we-need-to-go-deeper': now_(st, job('deeper', a)); st.turn.atk++; return;
    case 'm/xl-floor': st.mons.push([]); st.turn.atk++; log(st, 'Se agrega un espacio de monstruo.'); now_(st, job('refill', a)); return;
    case 'm/shop-upgrade': st.shop.push(null, null); refillShop(st); st.turn.atk++; log(st, 'Se agregan 2 espacios a la tienda.'); return;
    case 'm/i-can-see-forever': now_(st, job('reorder', a, { deck: 'loot', n: 6 }), job('loot', a, { n: 1 })); return;
    case 'm/greed-2': now_(st, job('greedEvent', a)); return;
    case 'm/devil-deal': now_(st, job('devilDeal', a)); return;
    case 'm/ambush': st.turn.mustDeck += 2; st.turn.atk += 2; log(st, `${nm(a)} tiene que atacar al mazo de monstruos 2 veces.`); return;
    default: if (ROLLS[id]) now_(st, job('fxRoll', a, { id }));
  }
};
H.deeper = (st, j) => {
  const opts = st.disc.monster.filter((c) => def(c.id).kind === 'monster').map((c) => cardOpt(c));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'We Need To Go Deeper!', text: 'Elegí monstruos del descarte para ponerlos arriba del mazo (o ninguno).', opts, min: 0, max: opts.length, pub: `${nm(j.p)} elige monstruos del descarte` }); return; }
  for (const u of j.ans) { const c = st.disc.monster.find((x) => x.uid === u); if (c) { st.disc.monster = st.disc.monster.filter((x) => x !== c); st.decks.monster.unshift(c); } }
};
H.greedEvent = (st, j) => {
  const mx = Math.max(...st.seats.map((q) => st.P[q].cents));
  const tied = st.seats.filter((q) => st.P[q].cents === mx);
  if (mx <= 0) return;
  if (tied.length > 1 && !j.ans) { ask(st, j, { title: 'Greed!: ¿quién pierde toda su plata?', opts: tied.map((q) => playerOpt(st, q)), min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const q = j.ans ? j.ans[0].slice(2) : tied[0];
  lose(st, q, st.P[q].cents);
};
H.devilDeal = (st, j) => {
  if (!j.ans) { ask(st, j, { title: 'Devil Deal', opts: modes('Ponerlo en el descarte', 'Lootear 2 y recibir 1 de daño', 'Recibir 2 de daño y ganar un objeto Guppy'), min: 1, max: 1, pub: `${nm(j.p)} elige qué hacer` }); return; }
  if (j.ans[0] === 'o1') now_(st, job('loot', j.p, { n: 2 }), job('dmg', j.p, { to: `p:${j.p}`, n: 1 }));
  if (j.ans[0] === 'o2') now_(st, job('dmg', j.p, { to: `p:${j.p}`, n: 2 }), job('guppy', j.p));
};

// ---------- muertes de monstruos con efecto ----------
H.lambSoul = (st, j) => {
  const P = st.P[j.p];
  if (!P.souls.length) return;
  if (!j.ans) { ask(st, j, { title: 'The Lamb: ¿le das un alma a otro jugador?', text: 'Podés elegir otro jugador: te da un alma que controle.', opts: [...players(st, (q) => q !== j.p && st.P[q].souls.length > 0), textOpt('no', 'No')], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] !== 'no') now_(st, job('giveSoul', P_(j.ans[0]), { to: j.p }));
};
H.giveSoul = (st, j) => {
  const P = st.P[j.p];
  if (!P.souls.length) return;
  if (P.souls.length > 1 && !j.ans) { ask(st, j, { title: `Dale un alma a ${nm(j.d.to)}`, opts: P.souls.map((s) => cardOpt(s)), min: 1, max: 1, pub: `${nm(j.p)} elige un alma` }); return; }
  const s = P.souls.find((x) => x.uid === (j.ans?.[0] ?? P.souls[0].uid))!;
  P.souls = P.souls.filter((x) => x !== s);
  st.P[j.d.to].souls.push(s);
  log(st, `${nm(j.p)} le da un alma a ${nm(j.d.to)}.`, s.id);
};
H.discardHand = (st, j) => { const P = st.P[j.p]; for (const c of P.hand) discard(st, c); if (P.hand.length) log(st, `${nm(j.p)} descarta su mano.`); P.hand = []; };
H.lookHand = (st, j) => {
  if (!j.ans) { ask(st, j, { title: "¿De quién mirás la mano?", opts: [...players(st, (q) => q !== j.p), textOpt('no', 'De nadie')], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  if (j.ans[0] === 'no' || j.d.shown) return;
  const q = P_(j.ans[0]);
  now_(st, job('showHand', j.p, { q }));
};
H.showHand = (st, j) => {
  const hand = st.P[j.d.q].hand;
  if (!j.ans) { ask(st, j, { title: `La mano de ${nm(j.d.q)}`, show: hand.map((c) => c.id), opts: [textOpt('ok', 'Listo')], min: 1, max: 1, pub: `${nm(j.p)} mira la mano de ${nm(j.d.q)}` }); return; }
};
H.addSlot = (st, j) => { st.mons.push([]); log(st, 'Se agrega un espacio de monstruo.'); now_(st, job('refill', j.p)); };
H.shopSlot = (st) => { st.shop.push(null); refillShop(st); log(st, 'Se agrega un espacio a la tienda.'); };
H.peep = (st) => {
  const i = st.decks.monster.findIndex((c) => c.id === 'm/the-bloat');
  if (i < 0) return;
  const [c] = st.decks.monster.splice(i, 1);
  const s = st.mons.findIndex((pile) => !pile.some((m) => inCombat(st, m)));
  st.mons[s >= 0 ? s : 0].push(newMon(c));
  st.decks.monster = rshuffleLocal(st.decks.monster);
  log(st, 'The Bloat aparece en un espacio.', c.id);
};
H.mustAttack = (st, j) => { if (j.p !== active(st)) return; st.turn.must++; st.turn.atk++; log(st, `${nm(j.p)} tiene que atacar una vez más.`); };
H.extraAttack = (st, j) => { if (j.p !== active(st)) return; st.turn.atk++; log(st, `${nm(j.p)} puede atacar una vez más.`); };
H.famine = (st, j) => { st.P[j.p].skip = true; log(st, `${nm(j.p)} va a saltear su próximo turno.`); };
H.delirium = (st, j) => {
  const c: Card = j.d.card;
  st.disc.monster = st.disc.monster.filter((x) => x.uid !== c.uid);
  st.decks.monster.splice(6, 0, c);
  log(st, 'Delirium vuelve al mazo de monstruos, 6 cartas abajo.', c.id);
};
H.stealItem = (st, j) => {
  const opts = otherNonEternal(st, j.p);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: "Mom's Dead Hand: ¿robás un objeto?", opts: [...opts, textOpt('no', 'No')], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  if (j.ans[0] !== 'no') steal(st, j.p, j.ans[0]);
};
H.ringOfFlies = (st, j) => {
  const opts = players(st, (q) => q !== j.p && st.P[q].hand.length > 0);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Ring of Flies: ¿a quién le robás un loot al azar?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  stealRandomLoot(st, j.p, P_(j.ans[0]));
};
H.satan = (st, j) => {
  const opts = players(st, (q) => !st.P[q].dead);
  if (!j.ans) { ask(st, j, { title: 'Satan!: elegí un jugador vivo', text: 'Ese jugador muere.', opts, min: 1, max: 1, pub: `${nm(j.p)} elige quién muere` }); return; }
  now_(st, job('kill', j.p, { to: j.ans[0] }));
};
H.monstrosTooth = (st) => {
  const q = st.seats[rint(st.seats.length)];
  log(st, `Monstro's Tooth elige a ${nm(q)}.`);
  now_(st, job('destroyOwn', q));
};
H.destroyOwn = (st, j) => {
  const its = st.P[j.p].items.filter((it) => !it.eternal);
  if (!its.length) return;
  if (!j.ans) { ask(st, j, { title: 'Destruí un objeto tuyo', opts: its.map((c) => cardOpt(c)), min: 1, max: 1, pub: `${nm(j.p)} elige qué objeto destruir` }); return; }
  destroyItem(st, j.ans[0]);
};
H.restock = (st, j) => {
  const opts = shopOpts(st);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Restock: ¿qué sacás de la tienda?', text: 'Van al descarte y se reponen.', opts, min: 0, max: opts.length, pub: `${nm(j.p)} mira la tienda` }); return; }
  for (const k of j.ans) { const s = Number(k.slice(5)); const c = st.shop[s]; if (c) { st.disc.treasure.push(c); st.shop[s] = null; } }
  refillShop(st);
};
H.goatHead = (st, j) => {
  const P = st.P[j.p];
  if (!P.hand.length) return;
  if (!j.ans) { ask(st, j, { title: 'Goat Head: ¿descartás loot?', text: 'Después looteás la misma cantidad.', opts: P.hand.map((c) => cardOpt(c)), min: 0, max: P.hand.length, pub: `${nm(j.p)} elige` }); return; }
  const n = j.ans.length;
  for (const u of j.ans) { const c = P.hand.find((x) => x.uid === u); if (c) { P.hand = P.hand.filter((x) => x !== c); discard(st, c); } }
  if (n) now_(st, job('loot', j.p, { n }));
};

// ---------- lo que pasa cada vez que alguien saca un número ----------
export function rollTriggers(st: State, p: PlayerId, v: number, atk: boolean): Job[] {
  const out: Job[] = [];
  const a = active(st);
  if (st.turn.crystal) {
    const c = st.turn.crystal;
    st.turn.crystal = null;
    if (c.n === v) { log(st, `¡Salió el ${v}! Crystal Ball.`); out.push(job('loot', c.p, { n: 3 })); }
  }
  for (const q of order(st)) {
    const Q = st.P[q];
    for (const it of Q.items) {
      const b = behave(it);
      if (v === 6 && b === 't/cheese-grater') out.push(job('grater', q));
      if (v === 4 && b === 't/moms-box') out.push(job('momsBox', q));
      if (v === 4 && b === 't/tarot-cloth' && q !== p && st.P[p].hand.length) out.push(job('giveLoot', p, { to: q }));
      if (v === 5 && b === 't/eye-of-greed') out.push(job('gain', q, { n: 3 }));
      if (v === 2 && b === 't/finger' && q !== p) out.push(job('finger', q, { from: p }));
      if (v === 3 && b === 't/dead-bird' && q !== p && st.P[p].hand.length) out.push(job('deadBird', q, { from: p }));
      if (v === 1 && b === 't/sack-of-pennies' && !it.charged) { it.charged = true; log(st, 'Se recarga Sack of Pennies.', b); }
      if (v === 5 && b === 't/spider-mod') out.push(job('spiderMod', q));
      if (v === 1 && b === 't/the-relic') out.push(job('loot', q, { n: 1 }));
      if (v === 6 && b === 't/moms-razor') out.push(job('maybeDmg', q, { to: `p:${p}`, src: b }));
      if (v === 3 && b === 't/the-d10') out.push(job('d10', q));
      if (v === 2 && b === 't/charged-baby') out.push(job('recharge', q, { src: b, may: true }));
    }
  }
  // Monstruos sagrados y malditos: funcionan aunque nadie los ataque.
  for (const { m } of allMons(st)) {
    switch (m.id) {
      case 'm/holy-squirt': if (v === 5) out.push(job('loot', p, { n: 1 })); break;
      case 'm/holy-dinga': if (v === 6 && m.dmg > 0) { m.dmg--; log(st, 'Holy Dinga se cura 1.', m.id); } break;
      case 'm/holy-dip': if (v === 1) out.push(job('gain', p, { n: 1 })); break;
      case 'm/holy-keeper-head': if (v === 4) out.push(job('gain', p, { n: 2 })); break;
      case 'm/holy-moms-eye': if (v === 2) out.push(job('recharge', p, { src: m.id, may: true })); break;
      case 'm/cursed-keeper-head': if (v === 1) out.push(job('lose', p, { n: 2 })); break;
      case 'm/cursed-moms-hand': if (v === 6 && p === a) out.push(job('momsHand', a)); break;
      case 'm/cursed-fatty': if (v === 5) out.push(job('discardLoot', p, { n: 1 })); break;
      case 'm/cursed-gaper': if (v === 4) { st.tAtkAll++; log(st, 'Los monstruos ganan +1 de ataque.', m.id); } break;
      case 'm/cursed-horf': if (v === 2) out.push(job('dmg', p, { to: `p:${p}`, n: 2, src: m.id })); break;
    }
  }
  // Las expansiones: lo que pasa con cada número (y si salió el mismo dos veces seguidas).
  const P = st.P[p];
  const same = P.t.last === v;
  P.t.last = v;
  if (v === 1 && p === a) P.t.ones = (P.t.ones ?? 0) + 1;
  out.push(...fireFx(st, 'roll', { p, v, atk, same }));
  return out;
}
H.momsHand = (st) => { log(st, "Cursed Mom's Hand: se cancela todo y termina el turno."); cancelAllAndEnd(st); };
H.grater = (st, j) => {
  if (!j.ans) { ask(st, j, { title: 'Cheese Grater: revelá la de arriba de un mazo', opts: decks(), min: 1, max: 1, pub: `${nm(j.p)} elige un mazo` }); return; }
  if (!j.d.deck) { j.d.deck = j.ans[0]; delete j.ans; }
  const k: DeckK = j.d.deck;
  const [c] = peek(st, k, 1);
  if (!c) return;
  if (!j.ans) { ask(st, j, { title: `Arriba del mazo de ${DECK_NAME[k]}`, show: [c.id], opts: [textOpt('no', 'Dejarla arriba'), textOpt('yes', 'Al descarte')], min: 1, max: 1, pub: `${nm(j.p)} revela ${def(c.id).name}` }); return; }
  log(st, `${nm(j.p)} revela ${def(c.id).name}.`, c.id);
  if (j.ans[0] === 'yes') { st.decks[k].shift(); st.disc[k].push(c); }
};
H.momsBox = (st, j) => {
  if (!j.ans) { ask(st, j, { title: "Mom's Box: ¿looteás 1 y descartás 1?", opts: YESNO, min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'yes') now_(st, job('loot', j.p, { n: 1 }), job('discardLoot', j.p, { n: 1 }));
};
H.finger = (st, j) => {
  const mine = items(st, (it, q) => q === j.p && !it.eternal), theirs = items(st, (it, q) => q === j.d.from && !it.eternal);
  if (!mine.length || !theirs.length) return;
  if (!j.ans) { ask(st, j, { title: `Finger!: ¿cambiás un objeto con ${nm(j.d.from)}?`, text: 'Elegí uno tuyo y uno suyo, o ninguno.', opts: [...mine.map((o) => ({ ...o, sub: 'tuyo' })), ...theirs.map((o) => ({ ...o, sub: 'suyo' }))], min: 0, max: 2, pub: `${nm(j.p)} decide` }); return; }
  const a = j.ans.find((k) => mine.some((o) => o.k === k)), b = j.ans.find((k) => theirs.some((o) => o.k === k));
  if (a && b) { moveItem(st, a.slice(2), j.d.from); moveItem(st, b.slice(2), j.p); log(st, `${nm(j.p)} cambia un objeto con ${nm(j.d.from)}.`); }
};
H.deadBird = (st, j) => {
  const hand = st.P[j.d.from].hand;
  if (!hand.length) return;
  if (!j.ans) { ask(st, j, { title: `Dead Bird: la mano de ${nm(j.d.from)}`, text: 'Podés robarle una carta.', opts: [...hand.map((c) => cardOpt(c)), textOpt('no', 'No')], min: 1, max: 1, pub: `${nm(j.p)} mira la mano de ${nm(j.d.from)}` }); return; }
  const c = hand.find((x) => x.uid === j.ans![0]);
  if (c) { st.P[j.d.from].hand = hand.filter((x) => x !== c); st.P[j.p].hand.push(c); log(st, `${nm(j.p)} le roba una carta de loot a ${nm(j.d.from)}.`); }
};
H.spiderMod = (st, j) => {
  const opts = mons(st, (m) => !inCombat(st, m));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Spider Mod: ¿descartás un monstruo?', text: 'Se reemplaza con la de arriba del mazo.', opts: [...opts, textOpt('no', 'No')], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'no') return;
  const f = findMon(st, P_(j.ans[0]));
  if (f) now_(st, job('replaceMon', j.p, { slot: f.slot }));
};
H.d10 = (st, j) => {
  const slots = st.mons.map((_, i) => i).filter((i) => !st.mons[i].some((m) => inCombat(st, m)));
  if (!slots.length) return;
  if (!j.ans) { ask(st, j, { title: 'The D10: ¿ponés la de arriba del mazo de monstruos en un espacio?', opts: [...slots.map((i) => textOpt(String(i), `Espacio ${i + 1}`)), textOpt('no', 'No')], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] !== 'no') now_(st, job('putTop', j.p, { slot: Number(j.ans[0]) }));
};
H.maybeDmg = (st, j) => {
  if (!j.ans) { ask(st, j, { title: `${def(j.d.src).name}: ¿le hacés 1 de daño a ${nm(P_(j.d.to))}?`, opts: YESNO, min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'yes') now_(st, job('dmg', j.p, { to: j.d.to, n: 1, src: j.d.src, by: j.p }));
};
H.sacredHeart = (st, j) => {
  const r = st.stack.find((x) => x.uid === j.d.r);
  if (!r || r.base !== 1) return;
  if (!j.ans) { ask(st, j, { title: 'Sacred Heart: sacaste un 1', text: '¿Lo cambiás a 6?', opts: YESNO, min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] !== 'yes') return;
  log(st, `${nm(j.p)} cambia el 1 por 6 con Sacred Heart.`, 't/sacred-heart');
  changeRoll(st, `s:${r.uid}`, (x) => { x.base = 6; });
};
H.dadsCoin = (st, j) => {
  const r = st.stack.find((x) => x.uid === j.d.r);
  if (!r || r.base !== 1) return;
  if (!j.ans) { ask(st, j, { title: `Dad's Lost Coin: ${nm(r.p)} sacó un 1`, text: '¿Lo obligás a volver a tirar?', opts: YESNO, min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'yes') reroll(st, `s:${r.uid}`);
};

// ---------- jugar cartas y usar objetos ----------
export function getFx(kind: 'loot' | 'abil', id: string, ab = 0): Fx | null {
  return kind === 'loot' ? FX[id] ?? FX[base(id)] ?? null : ABIL[id]?.[ab] ?? null;
}
/** De qué carta salen las habilidades de un objeto ahora (Re-Isaac y Cow on a Trash Farm las cambian). */
export function abilKey(st: State, it: Item): string {
  if (it.uid === 'char') return it.id;
  if (st.rooms.some((r) => r[r.length - 1]?.id === 'r/the-isaac-of-isaac-re-isaac')) return 'isaac:reroll';
  const own = st.seats.find((q) => st.P[q].items.includes(it));
  if (own && st.P[own].f.cow) return '';
  return behave(it);
}
export function abilitiesOf(it: Item, st?: State): Ab[] { return ABIL[st ? abilKey(st, it) : behave(it)] ?? []; }

/** Se puede pagar y usar esta habilidad ahora (sin mirar la ventana). */
export function abilReady(st: State, p: PlayerId, it: Item, i: number): boolean {
  const ab = abilitiesOf(it, st)[i];
  if (!ab) return false;
  const P = st.P[p];
  if (ab.tap && !it.charged) return false;
  if (hasRoom(st, 'r/shadow-of-famine') && (P.t.uses ?? 0) >= 1) return false;
  if (ab.cents && P.cents < ab.cents) return false;
  if (ab.counters && it.counters < ab.counters) return false;
  if (ab.destroy && it.eternal) return false;
  if (ab.discard && P.hand.length < ab.discard) return false;
  if (ab.life && P.dead) return false;
  if (ab.ok && !ab.ok(st, p, { item: it.uid })) return false;
  if (ab.pick) { const q = ab.pick(st, p, [], { item: it.uid }); if (q && q.opts.length < (q.min ?? 1)) return false; }
  return true;
}

/** Trinity Shield: en el turno de su dueño, los demás no juegan loot ni activan objetos. */
export function shielded(st: State, p: PlayerId) {
  const a = active(st);
  if (st.turn.f.jail && st.turn.f.jail !== p) return true;
  return a !== p && has(st.P[a], 't/trinity-shield');
}

/** Puede jugar un loot ahora (si tiene alguno). */
export function lootPlays(st: State, p: PlayerId) {
  const P = st.P[p];
  // Shadow of Famine: un solo loot por turno.
  if (hasRoom(st, 'r/shadow-of-famine') && (P.t.played ?? 0) >= 1) return false;
  return P.plays > 0 || charLoot(st, p) || (p === active(st) && st.turn.free);
}
/** El personaje está cargado y su ↷ es el loot adicional (los de Warp Zone tienen otro ↷). */
export const charLoot = (st: State, p: PlayerId) => st.P[p].charOn && !ABIL[st.P[p].char];
/** El personaje como si fuera un objeto (para usar su ↷ propio): uid "char". */
export function charItem(st: State, p: PlayerId): Item {
  const P = st.P[p];
  return { uid: 'char', id: P.char, charged: P.charOn && !P.f.cow, counters: 0, eternal: true };
}

/**
 * Para la ventana: ¿podría responder? Solo con información pública (cuántas cartas tiene, si su
 * personaje está cargado, sus objetos): así la ventana no delata lo que hay en la mano de nadie.
 */
export function couldRespond(st: State, p: PlayerId, top: SItem): boolean {
  if (st.phase !== 'play' || shielded(st, p)) return false;
  // Lo propio (salvo las tiradas) no hace falta responderlo: lo podía hacer antes.
  if (top.p === p && top.k !== 'roll') return false;
  const P = st.P[p];
  if (P.hand.length && lootPlays(st, p)) return true;
  return P.items.some((it) => abilitiesOf(it, st).some((_, i) => abilReady(st, p, it, i)));
}

/** Prepara un loot o una habilidad: lo que se elige antes, y después a la pila. */
H.prep = (st, j) => {
  const d = j.d;
  const fx = getFx(d.kind, d.id, d.ab ?? 0);
  if (!fx) return;
  if (j.ans) {
    if (j.ans[0] === '__cancel') { undoPrep(st, j); return; }
    if (d.costAsk) { d.costAns = j.ans; delete d.costAsk; }
    else d.picks.push(...j.ans);
    delete j.ans;
  }
  // Costo: descartar loot (se elige antes que el resto).
  const cost = (fx as Ab).discard;
  if (cost && !d.paid) {
    const P = st.P[j.p];
    if (j.d.costAns) {
      d.paid = j.d.costAns.map((u: string) => P.hand.find((c) => c.uid === u)).filter(Boolean);
      P.hand = P.hand.filter((c) => !d.paid.includes(c));
      for (const c of d.paid) discard(st, c);
      log(st, `${nm(j.p)} descarta ${d.paid.map((c: Card) => def(c.id).name).join(', ')}.`);
    } else {
      ask(st, j, { title: `Descartá ${cost === 1 ? 'un loot' : `${cost} loot`} para usarlo`, opts: P.hand.map((c) => cardOpt(c)), min: cost, max: cost, cancel: true, pub: `${nm(j.p)} está eligiendo` });
      j.d.costAsk = true;
      return;
    }
  }
  const q = fx.pick?.(st, j.p, d.picks, d);
  if (q) {
    if (q.opts.length < (q.min ?? 1)) { undoPrep(st, j); return; }
    ask(st, j, { title: q.title, text: q.text, opts: q.opts, min: q.min ?? 1, max: q.max ?? 1, show: q.show, cancel: true, pub: `${nm(j.p)} está eligiendo` });
    return;
  }
  const name = def(d.id).name;
  const tg = d.picks.map((k: string) => targetName(st, k)).filter(Boolean).join(', ');
  pushStack(st, { uid: uid(st, d.kind === 'loot' ? 'l' : 'a'), k: d.kind, p: j.p, id: d.id, label: tg ? `${name} → ${tg}` : name, d: { picks: d.picks, card: d.card, item: d.item, ab: d.ab, gone: d.gone, paid: d.paid, room: d.room, copy: d.copy } });
  if (d.kind === 'loot') st.P[j.p].t.played = (st.P[j.p].t.played ?? 0) + 1;
  log(st, `${nm(j.p)} ${d.kind === 'loot' ? 'juega' : 'usa'} ${name}${tg ? ` (${tg})` : ''}.`, d.id);
  bump(st, d.kind === 'loot' ? 'play' : 'use', j.p, { card: d.id });
  // Al activar un objeto.
  if (d.kind === 'abil' && !d.room) {
    st.P[j.p].t.uses = (st.P[j.p].t.uses ?? 0) + 1;
    if (hasRoom(st, 'r/static-shock')) now_(st, job('dmg', j.p, { to: `p:${j.p}`, n: 1, src: 'r/static-shock' }));
    now_(st, ...fireFx(st, 'use', { p: j.p, item: d.item, id: d.id }));
    if (has(st.P[j.p], 't/shiny-rock')) now_(st, job('gain', j.p, { n: count(st.P[j.p], 't/shiny-rock') }));
    const c = st.combat;
    if (c && c.p === j.p) { const f = findMon(st, c.mon); if (f?.m.id === 'm/gurdy-jr') now_(st, job('dmg', j.p, { to: `p:${j.p}`, n: 1, src: 'm/gurdy-jr' })); }
    for (const { m } of allMons(st)) if (m.id === 'm/cursed-psy-horf') now_(st, job('dmg', j.p, { to: `p:${j.p}`, n: 1, src: m.id }));
  }
};
function targetName(st: State, k: string): string {
  const [t, id] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
  if (t === 'p') return nm(id);
  if (t === 'm') { const f = findMon(st, id); return f ? monDef(f.m).name : ''; }
  if (t === 'i') { const f = findItem(st, id); return f ? def(f.it.id).name : ''; }
  if (t === 's') { const r = st.stack.find((x) => x.uid === id); return r ? (r.k === 'roll' ? `la tirada de ${nm(r.p)}` : r.label) : ''; }
  return '';
}
/** Se echó atrás: todo vuelve a como estaba. */
function undoPrep(st: State, j: Job) {
  const d = j.d, P = st.P[j.p];
  if (d.kind === 'loot') {
    if (!d.card) return;
    P.hand.push(d.card);
    if (d.usedChar) P.charOn = true; else P.plays++;
    return;
  }
  const ab = getFx('abil', d.id, d.ab) as Ab;
  if (d.item === 'char') { P.charOn = true; return; }
  if (d.room) { if (ab.cents) P.cents += ab.cents; if (ab.life) P.dmg = Math.max(0, P.dmg - ab.life); if (d.paid) for (const c of d.paid) { st.disc.loot = st.disc.loot.filter((x) => x.uid !== c.uid); P.hand.push(c); } return; }
  const f = findItem(st, d.item);
  if (d.gone) { P.items.push(d.gone); st.disc.treasure = st.disc.treasure.filter((x) => x.uid !== d.gone.uid); }
  const it = f?.it ?? (d.gone as Item | undefined);
  if (it && ab.tap) it.charged = true;
  if (ab.cents) P.cents += ab.cents;
  if (it && ab.counters) it.counters += ab.counters;
  if (ab.life) st.P[j.p].dmg = Math.max(0, st.P[j.p].dmg - ab.life);
  if (d.paid) for (const c of d.paid) { st.disc.loot = st.disc.loot.filter((x) => x.uid !== c.uid); P.hand.push(c); }
}

/** Jugar un loot: sale de la mano y se elige lo que haga falta. */
export function playLoot(st: State, p: PlayerId, u: string): boolean {
  const P = st.P[p];
  const c = P.hand.find((x) => x.uid === u);
  if (!c || !getFx('loot', c.id) || !lootPlays(st, p) || shielded(st, p)) return false;
  let usedChar = false;
  if (p === active(st) && st.turn.free) { /* sin límite */ }
  else if (P.plays > 0) P.plays--;
  else { P.charOn = false; usedChar = true; log(st, `${nm(p)} activa su personaje para jugar un loot más.`, P.char); }
  P.hand = P.hand.filter((x) => x !== c);
  layer(st, [job('prep', p, { kind: 'loot', id: c.id, card: c, picks: [], usedChar })]);
  return true;
}
/** Pagar vida (Blood Donation, Devil Beggar): es daño que no se puede prevenir. */
export function payLife(st: State, p: PlayerId, n: number) {
  const P = st.P[p];
  P.dmg += n;
  log(st, `${nm(p)} paga ${n} de vida.`);
  if (P.dmg >= maxHp(st, p)) layer(st, [job('pdie', p, { before: P.dmg - n })]);
}
/** Se puede usar esta habilidad de una habitación ahora (solo el jugador activo). */
export function roomAbilReady(st: State, p: PlayerId, roomId: string, i: number): boolean {
  const ab = ABIL[roomId]?.[i];
  if (!ab || p !== active(st)) return false;
  const P = st.P[p];
  if (ab.cents && P.cents < ab.cents) return false;
  if (ab.discard && P.hand.length < ab.discard) return false;
  if (ab.life && P.dead) return false;
  if (ab.ok && !ab.ok(st, p, {})) return false;
  if (ab.pick) { const q = ab.pick(st, p, [], {}); if (q && q.opts.length < (q.min ?? 1)) return false; }
  return true;
}
export function useRoom(st: State, p: PlayerId, u: string, i: number): boolean {
  const r = roomsIn(st).find((x) => x.uid === u);
  if (!r || !roomAbilReady(st, p, r.id, i)) return false;
  const ab = ABIL[r.id][i];
  if (ab.cents) st.P[p].cents -= ab.cents;
  if (ab.life) payLife(st, p, ab.life);
  layer(st, [job('prep', p, { kind: 'abil', id: r.id, item: r.uid, ab: i, picks: [], room: true })]);
  return true;
}
/** Usar una habilidad de un objeto: se paga y se elige lo que haga falta. */
export function useAbil(st: State, p: PlayerId, u: string, i: number): boolean {
  const P = st.P[p];
  if (u === 'char') {
    const c = charItem(st, p);
    if (shielded(st, p) || !abilReady(st, p, c, i)) return false;
    P.charOn = false;
    log(st, `${nm(p)} activa su personaje.`, P.char);
    layer(st, [job('prep', p, { kind: 'abil', id: P.char, item: 'char', ab: i, picks: [] })]);
    return true;
  }
  const it = P.items.find((x) => x.uid === u);
  if (!it || shielded(st, p) || !abilReady(st, p, it, i)) return false;
  const ab = abilitiesOf(it, st)[i];
  const id = abilKey(st, it);
  if (ab.tap) it.charged = false;
  if (ab.cents) P.cents -= ab.cents;
  if (ab.counters) it.counters -= ab.counters;
  if (ab.life) payLife(st, p, ab.life);
  let gone: Card | undefined;
  if (ab.destroy) { P.items = P.items.filter((x) => x !== it); st.disc.treasure.push({ uid: it.uid, id: it.id }); gone = it; }
  layer(st, [job('prep', p, { kind: 'abil', id, item: it.uid, ab: i, picks: [], gone })]);
  return true;
}

/** Se resuelve un loot o una habilidad. */
H.fx = (st, j) => {
  const fx = getFx(j.d.kind, j.d.id, j.d.ab ?? 0);
  if (!fx) return;
  fx.res(st, j);
};
export function resolveFx(st: State, it: SItem): Job[] {
  const jobs: Job[] = [job('fx', it.p, { ...it.d, kind: it.k, id: it.id })];
  if (it.k === 'loot') {
    if (st.turn.blank === it.p && !def(it.id!).trinket) { st.turn.blank = null; jobs.push(job('fx', it.p, { ...it.d, kind: 'loot', id: it.id })); }
    jobs.push(job('lootDone', it.p, { card: it.d.card }));
  }
  return jobs;
}
export { gainItem, holders, deckOf };
