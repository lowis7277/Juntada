import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, create, tick, view, __setNow, __setRng, type Action, type State } from './logic';
import { LOOT, MONSTERS, TREASURES } from './cards';
import { newItem, newMon, type Card } from './engine';

// ---------- ayudas ----------
/** Para correr más partidas al azar: FS_SEEDS, FS_STEPS y FS_STATS. */
const ENV: Record<string, string | undefined> = (globalThis as { process?: { env: Record<string, string> } }).process?.env ?? {};
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Los próximos dados salen estos números (después, al azar). */
function dice(...vs: number[]) {
  const base = seeded(7);
  const q = vs.map((v) => (v - 1) / 6 + 0.01);
  __setRng(() => (q.length ? q.shift()! : base()));
}
let T = 1000;
beforeEach(() => { __setRng(seeded(42)); T = 1000; __setNow(() => T); });
afterEach(() => { __setRng(null); __setNow(null); });

/** Tira los dados que estén esperando que alguien los toque. */
function throwDice(st: State) {
  for (let k = 0; k < 50 && st.asks[0]?.die; k++) act(st, st.asks[0].pid, { t: 'ans', id: st.asks[0].id, pick: ['roll'] });
}
const A = (st: State, p: string, a: Record<string, unknown>) => { const ok = act(st, p, { ti: st.ti, ...a } as Action, { isHost: p === st.seats[0] }); throwDice(st); return ok; };
/** Contesta la pregunta pendiente de `p`. */
function ans(st: State, p: string, pick: string[] | ((o: string[]) => string[])) {
  const a = st.asks.find((x) => x.pid === p);
  if (!a) throw new Error(`${p} no tiene pregunta`);
  const keys = a.opts.map((o) => o.k);
  const ok = act(st, p, { t: 'ans', id: a.id, pick: typeof pick === 'function' ? pick(keys) : pick });
  throwDice(st);
  return ok;
}
/** Arranca una partida de n jugadores, cada uno con el personaje dado (o el primero que le ofrecen). */
function game(n = 2, chars: string[] = []): State {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n);
  const st = create(ids, { debug: true });
  A(st, 'a', { t: 'setup', mode: 'free', bonus: false });
  ids.forEach((p, i) => ans(st, p, (ks) => [chars[i] ?? ks.find((k) => k !== 'c/eden')!]));
  return st;
}
/** Saca una carta de un mazo (para armar una situación sin duplicar). */
function take(st: State, id: string): Card {
  for (const k of ['loot', 'treasure', 'monster'] as const) {
    for (const pile of [st.decks[k], st.disc[k]]) {
      const i = pile.findIndex((c) => c.id === id);
      if (i >= 0) return pile.splice(i, 1)[0];
    }
  }
  for (const s of st.shop) if (s?.id === id) { st.shop[st.shop.indexOf(s)] = null; return s; }
  for (const p of st.seats) { const h = st.P[p].hand; const i = h.findIndex((c) => c.id === id); if (i >= 0) return h.splice(i, 1)[0]; }
  throw new Error(`No encuentro ${id}`);
}
const cur = (st: State) => st.seats[st.cur];
/** Pasan todos en la ventana abierta. */
function passAll(st: State) {
  throwDice(st);
  for (let k = 0; k < 20 && st.win; k++) for (const p of st.seats) if (st.win && !st.win.passed.includes(p)) { act(st, p, { t: 'pass', uid: st.win.uid }); throwDice(st); }
}
/** Hace algo y después todos pasan en cada ventana que se abra. */
function go(st: State, p: string, a: Record<string, unknown>) { const ok = A(st, p, a); passAll(st); return ok; }
/** Deja la mesa tranquila: los monstruos que se pidan en los espacios, sin ventanas abiertas. */
function setMons(st: State, ...ids: string[]) {
  for (const pile of st.mons) for (const m of pile.splice(0)) st.disc.monster.push({ uid: m.uid, id: m.id });
  st.mons = ids.map((id) => [newMon(take(st, id))]);
}
function giveLoot(st: State, p: string, id: string) { const c = take(st, id); st.P[p].hand.push(c); return c; }
function giveItem(st: State, p: string, id: string) { const c = take(st, id); const it = newItem(c); st.P[p].items.push(it); return it; }

// ---------- armado ----------
describe('Four Souls: empezar', () => {
  it('el anfitrión elige las opciones y cada uno su personaje', () => {
    const st = create(['a', 'b', 'c'], { debug: true });
    expect(A(st, 'b', { t: 'setup', mode: 'three', bonus: true })).toBe(false);
    expect(A(st, 'a', { t: 'setup', mode: 'three', bonus: true })).toBe(true);
    expect(st.phase).toBe('pick');
    for (const p of st.seats) expect(st.asks.find((a) => a.pid === p)!.opts).toHaveLength(3);
    // Las ofertas no se repiten.
    const all = st.seats.flatMap((p) => st.offers[p]);
    expect(new Set(all).size).toBe(all.length);
    for (const p of st.seats) ans(st, p, (ks) => [ks.find((k) => k !== 'c/eden') ?? ks[0]]);
    if (st.asks.length) ans(st, st.asks[0].pid, (ks) => [ks[0]]); // Eden
    expect(st.phase).toBe('play');
    expect(st.shop.filter(Boolean)).toHaveLength(2);
    expect(st.mons.every((pile) => pile.length === 1)).toBe(true);
    for (const p of st.seats) {
      const P = st.P[p];
      expect(P.char).toBeTruthy();
      expect(P.items.length).toBe(1);
      expect(P.items[0].eternal).toBe(true);
      expect(P.cents).toBe(3);
      expect(P.hand.length).toBe(p === cur(st) ? 4 : 3);
    }
    expect(st.bonus).toHaveLength(3);
  });

  it('con 6 jugadores y 3 al azar, a cada uno le tocan distintos', () => {
    const st = create(['a', 'b', 'c', 'd', 'e', 'f'], { debug: true });
    A(st, 'a', { t: 'setup', mode: 'three', bonus: false });
    const all = st.seats.flatMap((p) => st.offers[p]);
    expect(new Set(all).size).toBe(all.length);
    expect(st.offers.a.length).toBeGreaterThanOrEqual(1);
  });

  it('elegir a dedo: el que ya eligió otro desaparece', () => {
    const st = create(['a', 'b'], { debug: true });
    A(st, 'a', { t: 'setup', mode: 'free', bonus: false });
    ans(st, 'a', ['c/isaac']);
    expect(st.asks.find((a) => a.pid === 'b')!.opts.some((o) => o.k === 'c/isaac')).toBe(false);
  });

  it('Cain va primero', () => {
    const st = game(3, ['c/isaac', 'c/cain', 'c/maggy']);
    expect(cur(st)).toBe('b');
  });

  it('Eden elige su objeto entre los 3 de arriba y es Eterno', () => {
    const st = game(2, ['c/eden', 'c/isaac']);
    const a = st.asks.find((x) => x.pid === 'a')!;
    expect(a.opts).toHaveLength(3);
    const k = a.opts[1].k;
    ans(st, 'a', [k]);
    expect(st.P.a.items[0].uid).toBe(k);
    expect(st.P.a.items[0].eternal).toBe(true);
  });
});

// ---------- lo secreto ----------
describe('Four Souls: nadie ve lo que no debe', () => {
  it('la mano de los demás solo se ve como cantidad', () => {
    const st = game(3);
    for (const me of st.seats) {
      const v = view(st, me);
      const json = JSON.stringify({ ...v, mine: null, log: [] });
      for (const q of st.seats) if (q !== me) for (const c of st.P[q].hand) expect(json).not.toContain(`"${c.uid}"`);
      expect(v.mine!.hand.map((c) => c.uid)).toEqual(st.P[me].hand.map((c) => c.uid));
    }
    const out = view(st, 'zz');
    expect(out.mine).toBeNull();
    expect(JSON.stringify(out)).not.toContain(`"${st.P.a.hand[0].uid}"`);
  });
  it('tampoco se ve el orden de los mazos', () => {
    const st = game(2);
    const json = JSON.stringify(view(st, 'a'));
    expect(json).not.toContain(st.decks.loot[0].uid);
    expect(json).not.toContain(st.decks.monster[0].uid);
  });
});

// ---------- loot y la pila ----------
describe('Four Souls: loot y la pila', () => {
  it('se juega 1 loot por turno; el personaje deja jugar otro', () => {
    const st = game(2);
    const p = cur(st);
    const c1 = giveLoot(st, p, 'l/a-nickel'), c2 = giveLoot(st, p, 'l/a-dime'), c3 = giveLoot(st, p, 'l/3-cents');
    const before = st.P[p].cents;
    expect(A(st, p, { t: 'loot', uid: c1.uid })).toBe(true);
    expect(st.P[p].cents).toBe(before + 5);
    expect(st.disc.loot.some((c) => c.uid === c1.uid)).toBe(true);
    expect(A(st, p, { t: 'loot', uid: c2.uid })).toBe(true); // activa el personaje
    expect(st.P[p].charOn).toBe(false);
    expect(st.P[p].cents).toBe(before + 15);
    expect(A(st, p, { t: 'loot', uid: c3.uid })).toBe(false);
  });

  it('Bomb: se elige el blanco antes y se puede echar atrás', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    const c = giveLoot(st, p, 'l/bomb');
    A(st, p, { t: 'loot', uid: c.uid });
    const a = st.asks.find((x) => x.pid === p)!;
    expect(a.cancel).toBe(true);
    expect(act(st, p, { t: 'ans', id: a.id, pick: [], cancel: true })).toBe(true);
    expect(st.P[p].hand.some((x) => x.uid === c.uid)).toBe(true);
    expect(st.P[p].plays).toBe(1);
    A(st, p, { t: 'loot', uid: c.uid });
    ans(st, p, [`p:${q}`]);
    expect(st.P[q].dmg).toBe(1);
  });

  it('la ventana: aparece si alguien podría responder, y se cierra cuando todos pasan', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    st.P[q].charOn = true; // q puede jugar un loot activando su personaje
    const c = giveLoot(st, p, 'l/a-nickel');
    A(st, p, { t: 'loot', uid: c.uid });
    expect(st.win).not.toBeNull();
    expect(st.win!.passed).toEqual([p]); // el que la jugó pasa solo
    const v = view(st, q);
    expect(v.win!.uid).toBe(st.stack[0].uid);
    const cents = st.P[p].cents;
    act(st, q, { t: 'pass', uid: st.win!.uid });
    expect(st.win).toBeNull();
    expect(st.P[p].cents).toBe(cents + 5);
  });

  it('la ventana se cierra sola a los 15 segundos', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    st.P[q].charOn = true;
    const c = giveLoot(st, p, 'l/a-nickel');
    A(st, p, { t: 'loot', uid: c.uid });
    T += 14000;
    expect(tick(st, T)).toBe(false);
    T += 1500;
    expect(tick(st, T)).toBe(true);
    expect(st.stack).toHaveLength(0);
  });

  it('Butter Bean cancela un loot que se está jugando', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    st.P[q].charOn = true;
    const c = giveLoot(st, p, 'l/a-dime');
    const bb = giveLoot(st, q, 'l/butter-bean');
    const cents = st.P[p].cents;
    A(st, p, { t: 'loot', uid: c.uid });
    expect(A(st, q, { t: 'loot', uid: bb.uid })).toBe(true);
    ans(st, q, (ks) => [ks[0]]);
    passAll(st);
    expect(st.P[p].cents).toBe(cents);
    expect(st.stack).toHaveLength(0);
  });

  it('Dice Shard vuelve a tirar una tirada en la pila', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    st.P[q].charOn = true;
    setMons(st, 'm/fly', 'm/pooter');
    const ds = giveLoot(st, q, 'l/dice-shard');
    dice(1, 6);
    A(st, p, { t: 'attack', slot: 0 });
    act(st, q, { t: 'pass', uid: st.win!.uid }); // el ataque se resuelve y hay que tirar
    expect(st.asks[0]?.die).toBeTruthy();
    expect(st.asks[0]?.pid).toBe(p);
    throwDice(st);
    const r = st.stack.find((x) => x.k === 'roll')!;
    expect(r.v).toBe(1);
    A(st, q, { t: 'loot', uid: ds.uid });
    ans(st, q, [`s:${r.uid}`]);
    passAll(st);
    // El 6 le pega a Fly (1 de vida): muere.
    expect(st.mons[0][0]?.id).not.toBe('m/fly');
    expect(st.P[p].cents).toBeGreaterThanOrEqual(4);
  });
  it('avisa una vez cuando alguien queda a un alma de ganar', () => {
    const st = game(2);
    const p = cur(st);
    for (const id of ['m/war', 'm/gurdy', 'm/monstro']) st.P[p].souls.push({ ...take(st, id), v: 1 });
    go(st, p, { t: 'end' });
    expect(st.log.filter((l) => l.t.includes('a un alma de ganar'))).toHaveLength(1);
  });
  it('con varios dados, todos ven qué salió y quién elige', () => {
    const st = game(3);
    const p = cur(st), q = st.seats.find((x) => x !== p)!, o = st.seats.find((x) => x !== p && x !== q)!;
    setMons(st, 'm/fly', 'm/pooter');
    st.P[p].t.dice = { n: 2, by: q, src: 'c/classic-roller' };
    dice(2, 5);
    act(st, p, { ti: st.ti, t: 'attack', slot: 0 } as Action);
    for (const x of st.seats) if (st.win && !st.win.passed.includes(x)) act(st, x, { t: 'pass', uid: st.win.uid });
    expect(view(st, p).ask?.die?.multi).toMatchObject({ n: 2, by: q, src: 'c/classic-roller' });
    expect(view(st, o).waiting[0].pub).toContain('2 dados');
    act(st, p, { t: 'ans', id: st.asks[0].id, pick: ['roll'] });
    expect(view(st, q).ask?.dice).toEqual({ p, vals: [2, 5], src: 'c/classic-roller' });
    expect(view(st, o).waiting[0].dice?.vals).toEqual([2, 5]);
    ans(st, q, ['1']);
    // Vale el que eligió (antes se perdía y salía otro número).
    expect(st.stack.find((x) => x.k === 'roll')?.base).toBe(5);
  });
  for (const yes of [true, false]) it(`Sacred Heart pregunta si cambiar el 1 por 6 (${yes ? 'sí' : 'no'})`, () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    giveItem(st, p, 't/sacred-heart');
    setMons(st, 'm/fly', 'm/pooter');
    dice(1, 1, 1);
    A(st, p, { t: 'attack', slot: 0 });
    if (st.win) act(st, q, { t: 'pass', uid: st.win.uid });
    const r = st.stack.find((x) => x.k === 'roll')!;
    expect(r.v).toBe(1);
    expect(st.asks[0]?.pid).toBe(p);
    expect(st.asks[0]?.title).toContain('Sacred Heart');
    ans(st, p, [yes ? 'yes' : 'no']);
    expect(r.v).toBe(yes ? 6 : 1);
  });
});

// ---------- ataque ----------
describe('Four Souls: ataque', () => {
  it('pegarle y matar a un monstruo da su recompensa', () => {
    const st = game(2);
    const p = cur(st);
    setMons(st, 'm/fly', 'm/pooter');
    const cents = st.P[p].cents;
    dice(5);
    expect(go(st, p, { t: 'attack', slot: 0 })).toBe(true);
    expect(st.combat).toBeNull();
    expect(st.P[p].cents).toBe(cents + 1);
    expect(st.mons[0]).toHaveLength(1); // se rellenó
    expect(st.mons[0][0].id).not.toBe('m/fly');
    expect(go(st, p, { t: 'attack', slot: 1 })).toBe(false); // un ataque por turno
  });

  it('si fallás, el monstruo te pega; se repite hasta que muere uno', () => {
    const st = game(2);
    const p = cur(st);
    setMons(st, 'm/red-host', 'm/pooter'); // 2 de vida, evasión 3, ataque 2
    dice(1, 4, 4);
    go(st, p, { t: 'attack', slot: 0 });
    // Falla: recibe 2 y muere (2 de vida).
    expect(st.P[p].dead).toBe(true);
  });

  it('un jefe se queda como alma', () => {
    const st = game(2);
    const p = cur(st);
    setMons(st, 'm/monstro', 'm/pooter'); // 4 de vida
    st.P[p].tAtk = 3;
    dice(6);
    go(st, p, { t: 'attack', slot: 0 });
    expect(st.P[p].souls.map((s) => s.id)).toContain('m/monstro');
  });

  it('atacar al mazo: si sale un evento, se juega y el ataque termina', () => {
    const st = game(2);
    const p = cur(st);
    const ev = take(st, 'm/chest');
    st.decks.monster.unshift(ev);
    const cents = st.P[p].cents;
    dice(5);
    go(st, p, { t: 'attack', slot: 'deck' });
    expect(st.P[p].cents).toBe(cents + 6);
    expect(st.disc.monster.some((c) => c.uid === ev.uid)).toBe(true);
    expect(st.turn.atk).toBe(0);
  });

  it('atacar al mazo: el monstruo tapa a otro y, al morir, vuelve el de abajo', () => {
    const st = game(2);
    const p = cur(st);
    setMons(st, 'm/pooter', 'm/squirt');
    st.decks.monster.unshift(take(st, 'm/fly'));
    dice(6);
    go(st, p, { t: 'attack', slot: 'deck' });
    ans(st, p, ['0']);
    passAll(st);
    expect(st.mons[0].map((m) => m.id)).toEqual(['m/pooter']);
  });

  it('no se puede terminar el turno con un ataque obligatorio', () => {
    const st = game(2);
    const p = cur(st);
    st.turn.must = 1;
    expect(A(st, p, { t: 'end' })).toBe(false);
  });
});

// ---------- muerte ----------
describe('Four Souls: muerte de un jugador', () => {
  it('paga la penalización y termina su turno', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    giveItem(st, p, 't/dinner');
    const hand = st.P[p].hand.length, cents = st.P[p].cents;
    st.P[p].dmg = 2;
    setMons(st, 'm/leech', 'm/pooter'); // ataque 2
    dice(1);
    go(st, p, { t: 'attack', slot: 0 });
    expect(st.P[p].dead).toBe(true);
    ans(st, p, (ks) => [ks[0]]); // descarta un loot
    ans(st, p, (ks) => [ks[0]]); // destruye Dinner
    expect(st.P[p].hand.length).toBe(hand - 1);
    expect(st.P[p].cents).toBe(cents - 1);
    expect(st.P[p].items.some((it) => it.id === 't/dinner')).toBe(false);
    // Le toca al otro, y el muerto volvió con la vida llena.
    expect(cur(st)).toBe(q);
    expect(st.P[p].dead).toBe(false);
    expect(st.P[p].dmg).toBe(0);
  });

  it('XIII. Death mata a un jugador', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    const c = giveLoot(st, p, 'l/xiii-death');
    go(st, p, { t: 'loot', uid: c.uid });
    ans(st, p, [`p:${q}`]);
    expect(st.P[q].dead).toBe(true);
  });

  it('Guppy\'s Collar previene la muerte con 1-3', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    giveItem(st, q, 't/guppys-collar');
    const c = giveLoot(st, p, 'l/xiii-death');
    dice(2);
    go(st, p, { t: 'loot', uid: c.uid });
    ans(st, p, [`p:${q}`]);
    expect(st.P[q].dead).toBe(false);
  });
});

// ---------- compras, plata y almas ----------
describe('Four Souls: compras, plata y almas', () => {
  it('comprar de la tienda cuesta 10¢ y se repone', () => {
    const st = game(2);
    const p = cur(st);
    st.P[p].cents = 12;
    const c = st.shop[0]!;
    expect(A(st, p, { t: 'buy', slot: 0 })).toBe(true);
    expect(st.P[p].cents).toBe(2);
    expect(st.P[p].items.some((it) => it.uid === c.uid)).toBe(true);
    expect(st.shop[0]).not.toBeNull();
    expect(A(st, p, { t: 'buy', slot: 1 })).toBe(false);
  });

  it('dar plata', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    expect(A(st, q, { t: 'give', to: p, n: 2 })).toBe(true);
    expect(st.P[q].cents).toBe(1);
    expect(A(st, q, { t: 'give', to: p, n: 5 })).toBe(false);
  });

  it('con 4 almas se gana', () => {
    const st = game(2);
    const p = cur(st);
    setMons(st, 'm/monstro', 'm/pooter');
    st.P[p].souls.push({ uid: 'x1', id: 'm/gurdy', v: 1 }, { uid: 'x2', id: 'm/war', v: 2 });
    st.P[p].tAtk = 3;
    dice(6);
    go(st, p, { t: 'attack', slot: 0 });
    expect(st.phase).toBe('done');
    expect(st.winner).toBe(p);
  });

  it('almas bonus: Soul of Greed con 25¢', () => {
    const st = create(['a', 'b'], { debug: true });
    A(st, 'a', { t: 'setup', mode: 'free', bonus: true });
    ans(st, 'a', ['c/isaac']); ans(st, 'b', ['c/maggy']);
    const p = cur(st);
    st.P[p].cents = 20;
    const c = giveLoot(st, p, 'l/a-nickel');
    go(st, p, { t: 'loot', uid: c.uid });
    expect(st.P[p].souls.map((s) => s.id)).toContain('s/soul-of-greed');
    expect(st.bonus.map((b) => b.id)).not.toContain('s/soul-of-greed');
  });
});

// ---------- el turno ----------
describe('Four Souls: el turno', () => {
  it('al terminar se curan todos y le toca al siguiente, que lootea 1', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    st.P[q].dmg = 1;
    const hand = st.P[q].hand.length;
    expect(A(st, p, { t: 'end' })).toBe(true);
    expect(cur(st)).toBe(q);
    expect(st.P[q].dmg).toBe(0);
    expect(st.P[q].hand.length).toBe(hand + 1);
    expect(st.P[q].charOn).toBe(true);
  });

  it('con más de 10 cartas, descartás hasta 10', () => {
    const st = game(2);
    const p = cur(st);
    for (let i = 0; i < 8; i++) st.P[p].hand.push(st.decks.loot.shift()!);
    A(st, p, { t: 'end' });
    const a = st.asks.find((x) => x.pid === p)!;
    expect(a.min).toBe(st.P[p].hand.length - 10);
    ans(st, p, (ks) => ks.slice(0, a.min));
    expect(st.P[p].hand.length).toBe(10);
  });
});

// ---------- todas las cartas existen y tienen efecto ----------
describe('Four Souls: cartas', () => {
  it('cada loot tiene lo que hace', async () => {
    const { FX } = await import('./effects');
    for (const c of LOOT) expect(FX[c.id], c.id).toBeTruthy();
  });
  it('cada tesoro activo tiene su habilidad', async () => {
    const { ABIL } = await import('./effects');
    for (const c of TREASURES.filter((t) => t.act)) expect(ABIL[c.id], c.id).toBeTruthy();
  });
  it('los mazos tienen todas las cartas', () => {
    const st = create(['a', 'b'], { debug: true });
    expect(st.decks.loot).toHaveLength(104);
    expect(st.decks.treasure).toHaveLength(105);
    expect(st.decks.monster).toHaveLength(MONSTERS.length);
  });
});

// ---------- partidas al azar: el motor nunca se traba ----------
describe('Four Souls: partidas al azar', () => {
  it('jugando cualquier cosa, nunca se rompe y las cartas se conservan', { timeout: 600000 }, () => {
    const fins: string[] = [];
    for (let seed = 1; seed <= Number(ENV.FS_SEEDS ?? 12); seed++) {
      __setRng(seeded(seed));
      const n = 2 + (seed % 5);
      const st = game(n);
      const total = () => {
        let k = st.decks.loot.length + st.decks.treasure.length + st.decks.monster.length + st.disc.loot.length + st.disc.treasure.length + st.disc.monster.length;
        k += st.shop.filter(Boolean).length + st.mons.flat().length;
        for (const p of st.seats) { const P = st.P[p]; k += P.hand.length + P.items.filter((it) => !it.id.startsWith('c/')).length + P.curses.length + P.souls.filter((s) => !s.id.startsWith('s/')).length; }
        k += st.stack.filter((x) => x.k === 'loot').length;
        k += st.frames.flat().filter((j) => j.k === 'prep' && j.d.kind === 'loot').length;
        k += st.frames.flat().filter((j) => ['lootDone'].includes(j.k)).length;
        return k;
      };
      const start = total();
      const ids = () => { const out: string[] = []; const add = (cs: { uid: string }[]) => out.push(...cs.map((c) => c.uid));
        for (const k of ['loot', 'treasure', 'monster'] as const) { add(st.decks[k]); add(st.disc[k]); }
        add(st.shop.filter(Boolean) as Card[]); add(st.mons.flat());
        for (const p of st.seats) { const P = st.P[p]; add(P.hand); add(P.items.filter((it) => !it.id.startsWith('c/'))); add(P.curses); add(P.souls.filter((x) => !x.id.startsWith('s/'))); }
        return new Set(out); };
      let prev = ids();
      const rnd = seeded(seed * 31);
      for (let step = 0; step < Number(ENV.FS_STEPS ?? 600) && st.phase === 'play'; step++) {
        if (st.asks.length) {
          const a = st.asks[0];
          const keys = a.opts.map((o) => o.k);
          const k = Math.max(a.min, Math.min(a.max, a.min + Math.floor(rnd() * 2)));
          const pick = keys.slice().sort(() => rnd() - 0.5).slice(0, k);
          if (a.cancel && rnd() < 0.1) act(st, a.pid, { t: 'ans', id: a.id, pick: [], cancel: true });
          else expect(act(st, a.pid, { t: 'ans', id: a.id, pick }), `respuesta ${a.title}`).toBe(true);
          continue;
        }
        if (st.win) {
          const p = st.seats.find((q) => !st.win!.passed.includes(q))!;
          const v = view(st, p);
          if (rnd() < 0.3 && v.can.loot.length) { A(st, p, { t: 'loot', uid: v.can.loot[0] }); continue; }
          if (rnd() < 0.2 && v.can.use.length) { const u = v.can.use[Math.floor(rnd() * v.can.use.length)]; A(st, p, { t: 'use', uid: u.uid, ab: u.ab }); continue; }
          act(st, p, { t: 'pass', uid: st.win.uid });
          continue;
        }
        const p = cur(st);
        const v = view(st, p);
        const r = rnd();
        if (r < 0.25 && v.can.loot.length) A(st, p, { t: 'loot', uid: v.can.loot[Math.floor(rnd() * v.can.loot.length)] });
        else if (r < 0.4 && v.can.use.length) { const u = v.can.use[Math.floor(rnd() * v.can.use.length)]; A(st, p, { t: 'use', uid: u.uid, ab: u.ab }); }
        else if (r < 0.7 && v.can.attack.length) A(st, p, { t: 'attack', slot: v.can.attack[Math.floor(rnd() * v.can.attack.length)] });
        else if (r < 0.8 && v.can.buy.length) A(st, p, { t: 'buy', slot: v.can.buy[0] });
        else if (v.can.end) A(st, p, { t: 'end' });
        else if (v.can.attack.length) A(st, p, { t: 'attack', slot: v.can.attack[0] });
        else { T += 16000; tick(st, T); }
        if (!st.asks.length && !st.win && !st.stack.length) { const now = ids(); if (total() !== start) { const lost = [...prev].filter((u) => !now.has(u)); console.log(lost, st.log.slice(-25).map((l) => l.t).join(' | ')); } prev = now; }
        if (!st.asks.length && !st.win && !st.stack.length) expect(total(), `seed ${seed} paso ${step}`).toBe(start);
      }
      if (ENV.FS_STATS) fins.push(`${seed}: ${st.phase} en ${st.turnNo} turnos, almas ${st.seats.map((p) => st.P[p].souls.length).join(',')}`);
    }
    if (fins.length) expect(fins.join(' / ')).toBe('');
  });
});

// ---------- escenas de prueba ----------
describe('Four Souls: escenas de prueba', () => {
  const uids = (st: State) => {
    const out: string[] = [];
    const add = (cs: { uid: string }[]) => out.push(...cs.map((c) => c.uid));
    for (const k of ['loot', 'treasure', 'monster'] as const) { add(st.decks[k]); add(st.disc[k]); }
    add(st.shop.filter(Boolean) as Card[]); add(st.mons.flat());
    for (const p of st.seats) { const P = st.P[p]; add(P.hand); add(P.items.filter((it) => !it.id.startsWith('c/'))); add(P.curses); add(P.souls.filter((x) => !x.id.startsWith('s/'))); }
    return out.sort();
  };
  for (const k of ['fight', 'respond', 'items', 'win'] as const) {
    it(`${k}: arma la mesa sin duplicar ni perder cartas, y se puede seguir jugando`, () => {
      const st = game(3);
      const before = uids(st);
      expect(A(st, 'a', { t: 'scene', k })).toBe(true);
      expect(uids(st)).toEqual(before);
      expect(new Set(uids(st)).size).toBe(before.length);
      expect(st.stack).toHaveLength(0);
      expect(st.asks).toHaveLength(0);
      const v = view(st, k === 'respond' ? 'b' : 'a');
      expect(v.can.main).toBe(true);
      expect(v.can.attack.length).toBeGreaterThan(0);
    });
  }
  it("exp: habitaciones, personaje con habilidad y Guppy's Eye (solo lo ve su dueño)", () => {
    const ids = ['a', 'b', 'c'];
    const st = create(ids, { debug: true });
    A(st, 'a', { t: 'setup', mode: 'free', bonus: false, exps: ['fsp', 'rq', 'promo'] });
    ids.forEach((p) => ans(st, p, (ks) => [ks.find((k) => k !== 'c/eden' && k !== 'c/the-capricious')!]));
    const all = (x: State) => { const u = uids(x); for (const k of ['room'] as const) u.push(...x.decks[k].map((c) => c.uid), ...x.disc[k].map((c) => c.uid)); u.push(...x.rooms.flat().map((r) => r.uid)); return u.sort(); };
    const before = all(st);
    expect(A(st, 'a', { t: 'scene', k: 'exp' })).toBe(true);
    expect(all(st)).toEqual(before);
    const va = view(st, 'a');
    expect(va.rooms.map((r) => r.id)).toEqual(['r/beggar', 'r/gus']);
    expect(va.rooms[0].abs[0].ok).toBe(true);
    const me = va.players.find((p) => p.id === 'a')!;
    expect(me.charAbs.length).toBeGreaterThan(0);
    expect(me.charAbs[0].ok).toBe(true);
    expect(va.players.find((p) => p.id === 'b')!.shown).toEqual(st.P.b.hand.map((c) => c.id));
    expect(va.players.find((p) => p.id === 'b')!.eggs).toBe(1);
    expect(va.mons[0].eggs).toBe(2);
    // Los demás no ven ninguna mano.
    for (const q of ['b', 'c', 'zz']) for (const p of view(st, q).players) expect(p.shown).toBeNull();
    expect(A(st, 'a', { t: 'use', uid: 'char', ab: 0 })).toBe(true);
  });
  it('fuera del modo prueba no hace nada', () => {
    const st = create(['a', 'b'], { debug: false });
    A(st, 'a', { t: 'setup', mode: 'free', bonus: false });
    ['a', 'b'].forEach((p) => ans(st, p, (ks) => [ks.find((x) => x !== 'c/eden')!]));
    expect(A(st, 'a', { t: 'scene', k: 'fight' })).toBe(false);
  });
  it('win: matar al jefe da la cuarta alma y gana', () => {
    const st = game(2);
    A(st, 'a', { t: 'scene', k: 'win' });
    expect(st.P.a.souls.reduce((s, x) => s + x.v, 0)).toBe(3);
    dice(6, 6, 6);
    go(st, 'a', { t: 'attack', slot: 0 });
    while (st.asks.length) ans(st, st.asks[0].pid, (ks) => [ks[0]]), passAll(st);
    expect(st.phase).toBe('done');
    expect(st.winner).toBe('a');
  });
});

// ---------- por qué no puedo ----------
describe('Four Souls: por qué no se puede', () => {
  it('explica por qué un botón está apagado', () => {
    const st = game(2);
    const p = cur(st), q = st.seats.find((x) => x !== p)!;
    st.P[p].cents = 3;
    let v = view(st, p);
    expect(v.why.buy).toContain('Te faltan 7¢');
    expect(v.why.attack).toBeNull();
    v = view(st, q);
    expect(v.why.attack).toContain('Es el turno de');
    expect(v.why.loot).toContain('¿Respondés?');
    st.turn.atk = 0;
    expect(view(st, p).why.attack).toBe('Ya atacaste este turno.');
  });
});

// ---------- tabla de las tiradas (para mostrar qué pasa con cada número) ----------
describe('Four Souls: tabla de tiradas', () => {
  it('lee las tablas de las cartas', async () => {
    const { rollTable } = await import('./Screen');
    expect(rollTable('Tirá. 1-2: 1 de daño a cada monstruo. 3-4: re-roleá un objeto. 5-6: descartá tu mano y loot 3.')).toEqual([
      { lo: 1, hi: 2, t: '1 de daño a cada monstruo' }, { lo: 3, hi: 4, t: 're-roleá un objeto' }, { lo: 5, hi: 6, t: 'descartá tu mano y loot 3' },
    ]);
    expect(rollTable('Tirá. 1: loot 1. 2-3: ganá 1¢. 4-6: mirá la de arriba de un mazo. Cada vez que un jugador saca el mismo resultado dos veces seguidas en un turno, recargá esto.').at(-1)).toEqual({ lo: 4, hi: 6, t: 'mirá la de arriba de un mazo' });
    expect(rollTable('Ganá 3¢.')).toEqual([]);
  });
});
