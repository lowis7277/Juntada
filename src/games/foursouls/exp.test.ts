// Four Souls: las expansiones. Que cada carta haga algo, que los mazos se armen según lo elegido y que
// las partidas al azar con todas las expansiones nunca se traben ni pierdan cartas.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, create, tick, view, __setNow, __setRng, type Action, type State } from './logic';
import { ALL, EXPS, pool, type Exp } from './cards';
import { ABIL, FX } from './effects';
import { HOOK } from './engine';
import { CORE } from './exp_lib';

const ENV: Record<string, string | undefined> = (globalThis as { process?: { env: Record<string, string> } }).process?.env ?? {};
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let T = 1000;
beforeEach(() => { __setRng(seeded(42)); T = 1000; __setNow(() => T); });
afterEach(() => { __setRng(null); __setNow(null); });
function throwDice(st: State) {
  for (let k = 0; k < 50 && st.asks[0]?.die; k++) act(st, st.asks[0].pid, { t: 'ans', id: st.asks[0].id, pick: ['roll'] });
}
const A = (st: State, p: string, a: Record<string, unknown>) => { const ok = act(st, p, { ti: st.ti, ...a } as Action, { isHost: p === st.seats[0] }); throwDice(st); return ok; };
function ans(st: State, p: string, pick: string[] | ((o: string[]) => string[])) {
  const a = st.asks.find((x) => x.pid === p);
  if (!a) throw new Error(`${p} no tiene pregunta`);
  const ok = act(st, p, { t: 'ans', id: a.id, pick: typeof pick === 'function' ? pick(a.opts.map((o) => o.k)) : pick });
  throwDice(st);
  return ok;
}
const ALLX: Exp[] = EXPS.map((x) => x.k);
function game(n = 2, exps: Exp[] = ALLX, chars: string[] = [], rnd = seeded(5), rooms = true): State {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n);
  const st = create(ids, { debug: true });
  A(st, 'a', { t: 'setup', mode: 'free', bonus: true, exps, rooms });
  ids.forEach((p, i) => ans(st, p, (ks) => [chars[i] ?? ks[Math.floor(rnd() * ks.length)]]));
  return st;
}
/** Todos los uid de cartas que están en algún lado (sin personajes, objetos iniciales ni almas bonus). */
function uids(st: State): string[] {
  const out: string[] = [];
  const add = (cs: ({ uid: string; id: string } | null | undefined)[]) => { for (const c of cs) if (c && !c.id.startsWith('c/') && !c.id.startsWith('s/')) out.push(c.uid); };
  for (const k of ['loot', 'treasure', 'monster', 'room'] as const) { add(st.decks[k]); add(st.disc[k]); }
  add(st.shop); add(st.mons.flat()); add(st.rooms.flat()); add(st.out);
  for (const p of st.seats) {
    const P = st.P[p];
    add(P.hand); add(P.items); add(P.curses); add(P.souls);
    add(P.items.map((it) => it.under));
  }
  add(st.stack.filter((x) => x.k === 'loot').map((x) => x.d.card));
  add(st.frames.flat().filter((j) => (j.k === 'prep' && j.d.kind === 'loot') || j.k === 'lootDone').map((j) => j.d.card));
  return out;
}

/** Dónde está una carta (para entender un duplicado). */
function where(st: State, u: string): string[] {
  const out: string[] = [];
  const look = (k: string, cs: ({ uid: string; id: string } | null | undefined)[]) => { for (const c of cs) if (c?.uid === u) out.push(`${k}:${c.id}`); };
  for (const k of ['loot', 'treasure', 'monster', 'room'] as const) { look(`mazo ${k}`, st.decks[k]); look(`descarte ${k}`, st.disc[k]); }
  look('tienda', st.shop); look('mesa', st.mons.flat()); look('habitaciones', st.rooms.flat()); look('afuera', st.out);
  for (const p of st.seats) { const P = st.P[p]; look(`mano ${p}`, P.hand); look(`objetos ${p}`, P.items); look(`maldiciones ${p}`, P.curses); look(`almas ${p}`, P.souls); look(`debajo ${p}`, P.items.map((it) => it.under)); }
  return out;
}
describe('Four Souls: expansiones, cartas', () => {
  it('cada carta de las expansiones hace algo', () => {
    const missing = ALL.filter((c) => c.exp && !c.same && c.deck !== 'char' && c.text && !FX[c.id] && !ABIL[c.id] && !HOOK[c.id] && !CORE.has(c.id)).map((c) => c.id);
    expect(missing).toEqual([]);
  });
  it('los personajes con habilidad propia la tienen', () => {
    const missing = ALL.filter((c) => c.exp && c.deck === 'char' && c.text && !HOOK[c.id] && !ABIL[c.id] && !CORE.has(c.id)).map((c) => c.id);
    expect(missing).toEqual([]);
  });
  it('cada loot (y sus copias) se puede jugar', () => {
    for (const c of pool('loot', ALLX)) expect(FX[c.id] ?? FX[c.same ?? ''], c.id).toBeTruthy();
  });
  it('los mazos se arman con las expansiones elegidas', () => {
    const st = create(['a', 'b'], { debug: true });
    A(st, 'a', { t: 'setup', mode: 'free', bonus: true, exps: ['gb'] });
    const all = [...st.decks.loot, ...st.decks.treasure, ...st.decks.monster].map((c) => c.id);
    expect(all.some((id) => id === 't/9-volt')).toBe(true);
    expect(all.some((id) => id === 't/abel')).toBe(false);
    expect(st.decks.room).toHaveLength(0);
    expect(st.asks.find((a) => a.pid === 'a')!.opts.some((o) => o.k === 'c/apollyon')).toBe(true);
    expect(st.asks.find((a) => a.pid === 'a')!.opts.some((o) => o.k === 'c/bethany')).toBe(false);
  });
  it('con Requiem hay habitaciones y una sale al empezar', () => {
    const st = game(2, ['rq']);
    expect(st.rooms).toHaveLength(1);
    expect(st.rooms[0]).toHaveLength(1);
    expect(st.bonus.map((b) => b.id)).toContain('s/soul-of-envy');
  });
  it('se pueden sacar almas bonus', () => {
    const st = create(['a', 'b'], { debug: true });
    A(st, 'a', { t: 'setup', mode: 'free', bonus: true, exps: ['rq'], noSouls: ['s/soul-of-envy', 's/soul-of-greed'] });
    ['a', 'b'].forEach((p) => ans(st, p, (ks) => [ks[0]]));
    const ids = st.bonus.map((b) => b.id);
    expect(ids).not.toContain('s/soul-of-envy');
    expect(ids).not.toContain('s/soul-of-greed');
    expect(ids).toContain('s/soul-of-gluttony');
  });
  it('Requiem sin habitaciones: no hay mazo ni espacio de habitación', () => {
    const st = game(2, ['rq', 'wz'], [], seeded(5), false);
    expect(st.rooms.flat()).toHaveLength(0);
    expect(st.decks.room).toHaveLength(0);
    expect(st.decks.monster.length).toBeGreaterThan(0);
  });
});

// ---------- partidas al azar con expansiones ----------
function randomGames(exps: Exp[], seeds: number, rooms = true) {
  for (let seed = 1; seed <= seeds; seed++) {
    __setRng(seeded(seed * 7 + exps.length));
    const st = game(2 + (seed % 5), exps, [], seeded(seed * 13), rooms);
    const start = new Set(uids(st));
    let seen = new Map<string, string[]>();
    let logAt = 0;
    const rnd = seeded(seed * 31);
    for (let step = 0; step < Number(ENV.FS_STEPS ?? 500) && st.phase === 'play'; step++) {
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
      const p = st.seats[st.cur];
      const v = view(st, p);
      const r = rnd();
      const rooms = v.rooms.flatMap((x) => x.abs.map((ab, i) => ({ uid: x.uid, ab: i, ok: ab.ok }))).filter((x) => x.ok);
      if (r < 0.25 && v.can.loot.length) A(st, p, { t: 'loot', uid: v.can.loot[Math.floor(rnd() * v.can.loot.length)] });
      else if (r < 0.4 && v.can.use.length) { const u = v.can.use[Math.floor(rnd() * v.can.use.length)]; A(st, p, { t: 'use', uid: u.uid, ab: u.ab }); }
      else if (r < 0.45 && rooms.length) { const u = rooms[Math.floor(rnd() * rooms.length)]; A(st, p, { t: 'room', uid: u.uid, ab: u.ab }); }
      else if (r < 0.7 && v.can.attack.length) A(st, p, { t: 'attack', slot: v.can.attack[Math.floor(rnd() * v.can.attack.length)] });
      else if (r < 0.8 && v.can.buy.length) A(st, p, { t: 'buy', slot: v.can.buy[0] });
      else if (v.can.end) A(st, p, { t: 'end' });
      else if (v.can.attack.length) A(st, p, { t: 'attack', slot: v.can.attack[0] });
      else { T += 16000; tick(st, T); }
      if (!st.asks.length && !st.win && !st.stack.length) {
        const now = uids(st);
        const set = new Set(now);
        const lost = [...start].filter((u) => !set.has(u));
        const dup = now.filter((u, i) => now.indexOf(u) !== i);
        if (lost.length || dup.length) console.log(exps.join('+'), seed, step, { lost, was: lost.map((u) => seen.get(u)), dup, where: dup.map((u) => where(st, u)) }, st.log.filter((l) => l.n > logAt).map((l) => l.t).join(' | '));
        seen = new Map([...start].map((u) => [u, where(st, u)]));
        logAt = st.logN;
        expect(lost, `se perdió una carta (${exps.join('+')}, seed ${seed}, paso ${step})`).toEqual([]);
        expect(dup, `carta duplicada (${exps.join('+')}, seed ${seed}, paso ${step})`).toEqual([]);
      }
    }
  }
}
describe('Four Souls: expansiones, partidas al azar', () => {
  for (const x of ALLX) it(`solo ${x}: nunca se rompe y las cartas se conservan`, { timeout: 600000 }, () => randomGames([x], Number(ENV.FS_SEEDS ?? 4)));
  it('todas juntas sin habitaciones: nunca se rompe', { timeout: 600000 }, () => randomGames(ALLX, Number(ENV.FS_SEEDS ?? 4), false));
  it('todas juntas: nunca se rompe y las cartas se conservan', { timeout: 600000 }, () => randomGames(ALLX, Number(ENV.FS_SEEDS ?? 8)));
});
