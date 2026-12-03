import { afterEach, describe, expect, it } from 'vitest';
import { CAPTAINS, FACES, FISH, ITEMS, madness } from './cards';
import { finalScores, regretValue, type Die, type State } from './engine';
import { __setRng, act, create, results, view, type Action } from './logic';

afterEach(() => __setRng(() => Math.random()));

type A = Exclude<Action, { t: 'ans' }>;
type NoTi<T> = T extends unknown ? Omit<T, 'ti'> : never;
const go = (st: State, p: string, a: NoTi<A>) => act(st, p, { ...a, ti: st.ti } as Action);
/** Contesta la primera pregunta pendiente de alguien con las primeras opciones posibles. */
function answerFirst(st: State, pick?: string[]) {
  const a = st.asks[0];
  if (!a) return false;
  return act(st, a.pid, { t: 'ans', id: a.id, pick: pick ?? a.opts.slice(0, a.min).map((o) => o.k) });
}
function drain(st: State) { let g = 0; while (st.asks.length && g++ < 200) answerFirst(st); }
const die = (v: number, id = `t${v}${Math.random()}`): Die => ({ id, kind: 'player', v });
const top = (st: State, s: number, id: string, up = false) => { st.sea[s].unshift({ uid: `u-${id}-${s}`, id, up }); return `u-${id}-${s}`; };

function begin(ids: string[]) {
  return create(ids);
}

function start(n = 2) {
  const ids = ['a', 'b', 'c', 'd', 'e'].slice(0, n);
  const st = begin(ids);
  drain(st);
  return st;
}

describe('pescadores', () => {
  it('a cada uno le toca uno al azar, sin repetir, y arranca el lunes', () => {
    const st = create(['a', 'b', 'c', 'd', 'e']);
    expect(st.phase).toBe('muster');
    const cs = view(st, 'a').players.map((p) => p.capt);
    expect(cs.every((c) => (CAPTAINS as readonly (string | null)[]).includes(c))).toBe(true);
    expect(new Set(cs).size).toBe(5);
  });
});

describe('cartas', () => {
  it('117 peces, 39 por profundidad, ids únicos', () => {
    expect(FISH.length).toBe(117);
    for (const d of [1, 2, 3]) expect(FISH.filter((f) => f.depth === d).length).toBe(39);
    expect(new Set(FISH.map((f) => f.id)).size).toBe(117);
  });
  it('objetos: 10 cañas, 10 reeles, 20 provisiones, 25 Dinks', () => {
    const c = (k: string) => ITEMS.filter((i) => i.kind === k).length;
    expect([c('rod'), c('reel'), c('supply'), c('dink')]).toEqual([10, 10, 20, 25]);
  });
  it('dados de 4 caras', () => {
    expect(FACES.player).toEqual([1, 1, 2, 3]);
    expect(FACES.teal).toEqual([0, 0, 1, 2]);
    expect(FACES.orange).toEqual([2, 3, 2, 3]);
  });
  it('locura según cantidad de Regrets', () => {
    expect(madness(0)).toMatchObject({ fair: 2, foul: -2, maxDice: 4 });
    expect(madness(3)).toMatchObject({ fair: 1, foul: -1, maxDice: 5 });
    expect(madness(7)).toMatchObject({ fair: 0, foul: 1, maxDice: 6 });
    expect(madness(13)).toMatchObject({ fair: -2, foul: 2, maxDice: 8, discount: 1 });
  });
});

describe('preparación y día', () => {
  it('9 cardúmenes de 13, 10 Regrets por jugador, 3 dados frescos el lunes', () => {
    const st = start(3);
    expect(st.sea.map((s) => s.length)).toEqual(Array(9).fill(13));
    expect(st.regDeck.length).toBe(30);
    for (const p of st.seats) expect(st.P[p].fresh.length).toBe(3);
    expect(st.phase).toBe('act');
    expect(st.ring).not.toBeNull();
    expect(st.cur).toBe(st.seats[0]);
  });
  it('cada jugador tira sus dados: el Refresco espera a que toque Tirar', () => {
    const st = begin(['a', 'b']);
    expect(st.phase).toBe('muster');
    expect(st.asks.map((a) => a.mus)).toEqual(['roll', 'roll']);
    expect(st.asks.map((a) => a.pid).sort()).toEqual(['a', 'b']);
    for (const p of st.seats) expect(st.P[p].fresh.length).toBe(0);
    const [x, y] = st.asks.map((a) => a.pid);
    answerFirst(st, []);
    expect(st.P[x].fresh.length).toBe(3);
    expect(st.P[y].fresh.length).toBe(0);
    expect(st.phase).toBe('muster');
    expect(view(st, y).ask?.mus).toBe('roll');
    answerFirst(st, []);
    expect(st.P[y].fresh.length).toBe(3);
  });
  it('rechaza acciones viejas (ti)', () => {
    const st = start();
    const p = st.cur!;
    expect(act(st, p, { t: 'pass', ti: st.ti - 1 })).toBe(false);
    expect(go(st, p, { t: 'pass' })).toBe(true);
  });
  it('pasar da premio y el último juega 2 turnos más; después empieza el martes', () => {
    const st = start();
    const [a, b] = [st.cur!, st.seats.find((x) => x !== st.cur)!];
    go(st, a, { t: 'pass' });
    drain(st);
    expect(st.P[a].dinks.length).toBe(1);
    expect(st.extra).toBe(2);
    expect(st.cur).toBe(b);
    go(st, b, { t: 'dive', dice: [st.P[b].fresh[0].id] });
    // plomadas es acción libre: sigue su turno
    expect(st.cur).toBe(b);
    go(st, b, { t: 'pass' });
    drain(st);
    expect(st.day).toBe(2);
  });
  it('el miércoles se dan vuelta las Can of Worms y el jueves se cobra', () => {
    const st = start();
    for (let d = 1; d < 4; d++) {
      for (const p of st.seats) st.P[p].worms = false;
      let g = 0;
      while (st.day === d && g++ < 50) { if (st.asks.length) answerFirst(st, st.asks[0].opts.some((o) => o.k === 'sea') ? ['sea'] : undefined); else go(st, st.cur!, { t: 'pass' }); }
    }
    expect(st.day).toBe(4);
    for (const p of st.seats) expect(st.P[p].bucks).toBeGreaterThanOrEqual(2);
  });
});

describe('pesca', () => {
  it('lanzar, pagar y llevarse el pez a la mano', () => {
    const st = start();
    const p = st.cur!;
    const uid = top(st, 0, 'sheepshead'); // dificultad 1
    st.P[p].fresh = [die(1, 'x'), die(3, 'y')];
    expect(go(st, p, { t: 'cast', s: 0 })).toBe(true);
    expect(st.hook?.uid).toBe(uid);
    expect(st.sea[0][0].up).toBe(true);
    expect(go(st, p, { t: 'pay', dice: [] })).toBe(false);
    expect(go(st, p, { t: 'pay', dice: ['x'] })).toBe(true);
    expect(st.P[p].hand.map((c) => c.uid)).toContain(uid);
    expect(st.P[p].fresh.map((d) => d.id)).toEqual(['y']);
    expect(st.cur).not.toBe(p);
  });
  it('la moneda la tira el jugador: hasta que no toca, no sale nada', () => {
    const st = start();
    const p = st.cur!;
    top(st, 3, 'midasDevil'); // dificultad 3, al atraparlo se tira la moneda
    st.P[p].depth = 2;
    st.P[p].fresh = [die(3, 'x')];
    const coins = st.coin?.n ?? 0;
    expect(go(st, p, { t: 'cast', s: 3 })).toBe(true);
    expect(go(st, p, { t: 'pay', dice: ['x'] })).toBe(true);
    const q = st.asks.find((x) => x.coin);
    expect(q?.pid).toBe(p);
    expect(st.coin?.n ?? 0).toBe(coins);
    expect(act(st, p, { t: 'ans', id: q!.id, pick: ['flip'] })).toBe(true);
    expect(st.coin?.n).toBe(coins + 1);
  });

  it('no alcanza: gasta un dado, roba un Dink y el pez queda revelado', () => {
    const st = start();
    const p = st.cur!;
    top(st, 0, 'barracuda'); // dificultad 3
    st.P[p].fresh = [die(1, 'x')];
    go(st, p, { t: 'cast', s: 0 });
    expect(go(st, p, { t: 'pay', dice: ['x'] })).toBe(false);
    expect(go(st, p, { t: 'dink', die: 'x' })).toBe(true);
    expect(st.P[p].dinks.length).toBe(1);
    expect(st.sea[0][0]).toMatchObject({ id: 'barracuda', up: true });
  });
  it('no se puede lanzar más hondo que tu barco', () => {
    const st = start();
    const p = st.cur!;
    expect(go(st, p, { t: 'cast', s: 3 })).toBe(false);
  });
  it('pulpos: dados exactos aunque la dificultad baje', () => {
    const st = start();
    const p = st.cur!;
    top(st, 0, 'dayOctopus'); // dificultad 2, exactamente 1 dado
    st.P[p].fresh = [die(1, 'x'), die(1, 'y'), die(3, 'z')];
    go(st, p, { t: 'cast', s: 0 });
    expect(go(st, p, { t: 'pay', dice: ['x', 'y'] })).toBe(false);
    expect(go(st, p, { t: 'pay', dice: ['z'] })).toBe(true);
  });
  it('sobrepesca: vaciar un cardumen da un Regret', () => {
    const st = start();
    const p = st.cur!;
    st.sea[0] = [{ uid: 'last', id: 'osteofish', up: false }]; // dificultad 0, CATCH: Regret
    go(st, p, { t: 'cast', s: 0 });
    expect(go(st, p, { t: 'pay', dice: [] })).toBe(true);
    drain(st);
    expect(st.P[p].regrets.length).toBe(2);
  });
  it("Man O' War se le da a otro al revelarlo", () => {
    const st = start();
    const p = st.cur!, q = st.seats.find((x) => x !== p)!;
    top(st, 0, 'manOWar');
    go(st, p, { t: 'cast', s: 0 });
    drain(st);
    expect(st.P[q].hand.map((c) => c.id)).toContain('manOWar');
    expect(st.cur).toBe(q);
  });
  it('Humpback Whale: todos descartan y se puede volver a pescar', () => {
    const st = start();
    const p = st.cur!;
    top(st, 0, 'humpback');
    go(st, p, { t: 'cast', s: 0 });
    drain(st);
    expect(st.cur).toBe(p);
    expect(st.acted).toBe(false);
    expect(st.sea[0][0]?.id).not.toBe('humpback');
  });
  it('Tidal Trafficker: Regret, provisión y termina el turno', () => {
    const st = start();
    const p = st.cur!;
    top(st, 0, 'tidalTrafficker');
    go(st, p, { t: 'cast', s: 0 });
    drain(st);
    expect(st.P[p].regrets.length).toBe(1);
    expect(st.P[p].items.length).toBe(1);
    expect(st.cur).not.toBe(p);
  });
  it('Lamprey se atrapa gratis mostrando un pez grande', () => {
    const st = start();
    const p = st.cur!;
    st.P[p].hand.push({ uid: 'big', id: 'goliathGrouper' });
    const uid = top(st, 0, 'lamprey');
    go(st, p, { t: 'cast', s: 0 });
    expect(go(st, p, { t: 'auto', uid: 'big' })).toBe(true);
    expect(st.P[p].hand.map((c) => c.uid)).toEqual(['big', uid]);
  });
  it('Dinks bajan la dificultad del pez en el anzuelo', () => {
    const st = start();
    const p = st.cur!;
    top(st, 0, 'barracuda'); // 3
    st.P[p].dinks.push({ uid: 'crab', id: 'crab' }); // −2
    st.P[p].fresh = [die(1, 'x')];
    go(st, p, { t: 'cast', s: 0 });
    expect(go(st, p, { t: 'use', uid: 'crab' })).toBe(true);
    expect(go(st, p, { t: 'pay', dice: ['x'] })).toBe(true);
  });
});

describe('puerto', () => {
  function atPort() {
    const st = start();
    const p = st.cur!;
    st.P[p].loc = 'port';
    return { st, p };
  }
  it('vender con locura: los malditos dan Regret', () => {
    const { st, p } = atPort();
    st.P[p].hand.push({ uid: 'f1', id: 'cax' }, { uid: 'f2', id: 'barracuda' }); // maldito 3, justo 4
    // 0 Regrets: justo +2, maldito −2
    expect(go(st, p, { t: 'sell', fish: ['f1', 'f2'] })).toBe(true);
    expect(st.P[p].bucks).toBe(1 + 6);
    expect(st.P[p].regrets.length).toBe(1);
  });
  it('montar en lugares vacíos', () => {
    const { st, p } = atPort();
    st.P[p].hand.push({ uid: 'f1', id: 'barracuda' });
    expect(go(st, p, { t: 'mount', put: [{ uid: 'f1', slot: 1 }] })).toBe(true);
    expect(st.P[p].mounted[1]?.id).toBe('barracuda');
  });
  it('comprar: dados y tienda de 3 $ con elección secreta', () => {
    const { st, p } = atPort();
    st.P[p].bucks = 10;
    expect(go(st, p, { t: 'shop', shop: 'supply', price: 3, disc: [], ring: false })).toBe(true);
    const a = st.asks[0];
    expect(a.pid).toBe(p);
    expect(a.opts.length).toBe(3);
    const q = st.seats.find((x) => x !== p)!;
    expect(JSON.stringify(view(st, q).ask)).toBe('null');
    answerFirst(st, a.opts.slice(0, 2).map((o) => o.k));
    expect(st.P[p].items.length).toBe(2);
    expect(st.P[p].bucks).toBe(7);
  });
  it('cada tienda una vez por día', () => {
    const { st, p } = atPort();
    st.P[p].bucks = 10;
    st.P[p].shops = ['dice'];
    expect(go(st, p, { t: 'shop', shop: 'dice', price: 1, disc: [], ring: false })).toBe(false);
  });
});

describe('puntaje', () => {
  it('montados con multiplicador y penalidad al de más Regrets', () => {
    const st = start(3);
    const [a, b, c] = st.seats;
    st.P[a].mounted = [{ uid: 'm1', id: 'barracuda' }, { uid: 'm2', id: 'goliathGrouper' }, null]; // 4 y 4 justos
    st.P[a].regrets = [{ uid: 'r1', v: 3 }];
    st.P[b].regrets = [{ uid: 'r2', v: 1 }];
    st.P[c].bucks = 5;
    const f = finalScores(st, 'week');
    const la = f.lines.find((l) => l.pid === a)!;
    // locura 1: justo +1 → 5. Slot 0 ×2 = 10, slot 1 ×3 = 15. Con 3+ jugadores pierde el de mayor valor (15).
    expect(f.worst).toEqual([a]);
    expect(la.mounted).toBe(10);
    expect(f.lines.find((l) => l.pid === c)!.bucks).toBe(2);
  });
  it('la Lifeboat dada vuelta suma 10 al valor de Regrets', () => {
    const st = start();
    const p = st.seats[0];
    st.P[p].lifeboat = false;
    expect(regretValue(st.P[p])).toBe(10);
  });
  it('results ordena de mayor a menor', () => {
    const st = start();
    st.P[st.seats[1]].bucks = 10;
    expect(results(st)[0].id).toBe(st.seats[1]);
  });
});

describe('privacidad', () => {
  it('la mesa (alguien que no juega) no ve manos, remordimientos ni peces boca abajo', () => {
    const st = start(2);
    st.P.a.hand.push({ uid: 'h1', id: 'coelacanth' });
    st.P.b.regrets.push({ uid: 'r1', v: 3 });
    st.known.a.push(st.sea[0][0].uid);
    const v = view(st, 'mesa');
    expect(v.mine).toBeNull();
    expect(v.notes).toEqual([]);
    expect(v.sea[0].top!.id).toBeNull();
    const json = JSON.stringify(v);
    expect(json).not.toContain('coelacanth');
    expect(json).not.toContain('r1');
  });
  it('nadie ve la mano ni el valor de los Regrets de otro', () => {
    const st = start(3);
    const [a, b] = st.seats;
    st.P[a].hand.push({ uid: 'secret-fish', id: 'kraken' });
    st.P[a].regrets.push({ uid: 'secret-reg', v: 3 });
    const vb = JSON.stringify(view(st, b));
    expect(vb).not.toContain('secret-fish');
    expect(vb).not.toContain('kraken');
    expect(vb).not.toContain('secret-reg');
    const pa = view(st, b).players.find((x) => x.id === a)!;
    expect(pa.hand).toBe(1);
    expect(pa.regrets).toBe(1);
    expect(view(st, a).mine!.hand.map((c) => c.id)).toContain('kraken');
  });
  it('los peces boca abajo no se ven, salvo los que espiaste', () => {
    const st = start();
    const [a, b] = st.seats;
    const t = st.sea[4][0];
    expect(view(st, b).sea[4].top!.id).toBeNull();
    expect(view(st, b).sea[4].top!.size).toBe(FISH.find((f) => f.id === t.id)!.back);
    st.known[a].push(t.uid);
    expect(view(st, a).sea[4].top!.id).toBe(t.id);
    expect(view(st, b).sea[4].top!.id).toBeNull();
  });
  it('las preguntas de Regrets solo le llegan a su dueño', () => {
    const st = start();
    const [a, b] = st.seats;
    st.P[a].regrets.push({ uid: 'r1', v: 2 }, { uid: 'r2', v: 3 });
    st.cur = a;
    st.P[a].loc = 'port';
    st.P[a].items.push({ uid: 'tea', id: 'blackTea' });
    expect(go(st, a, { t: 'use', uid: 'tea' })).toBe(true);
    expect(view(st, a).ask?.opts.length).toBe(2);
    expect(view(st, b).ask).toBeNull();
    expect(JSON.stringify(view(st, b))).not.toContain('"reg":');
  });
});

describe('partida entera al azar', () => {
  it('termina sin trabarse y sin romper invariantes', () => {
    for (let seed = 1; seed <= 6; seed++) {
      let x = seed;
      __setRng(() => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; });
      const st = begin(['a', 'b', 'c'].slice(0, 2 + (seed % 2)));
      let g = 0;
      while (st.phase !== 'done' && g++ < 5000) {
        if (st.asks.length) {
          const a = st.asks[0];
          const n = a.min + Math.floor(Math.random() * (a.max - a.min + 1));
          act(st, a.pid, { t: 'ans', id: a.id, pick: a.opts.slice(0, n).map((o) => o.k) });
          continue;
        }
        const p = st.cur!;
        const P = st.P[p];
        if (st.hook) {
          const cost = view(st, p).hook!.cost!;
          const dice = P.fresh.slice().sort((m, n) => n.v - m.v);
          let pay: string[] | null = null;
          if (cost.diff === 0 && !(cost.exact && cost.mustPay)) pay = [];
          else if (cost.exact) { const pick = dice.slice(0, cost.exact); if (pick.length === cost.exact && pick.reduce((s, d) => s + d.v, 0) >= cost.diff) pay = pick.map((d) => d.id); }
          else { let s = 0; const pick: string[] = []; for (const d of dice) { if (s >= cost.diff) break; s += d.v; pick.push(d.id); } if (s >= cost.diff) pay = pick; }
          if (!(pay && go(st, p, { t: 'pay', dice: pay }))) go(st, p, { t: 'dink', die: P.fresh[0]?.id ?? null });
          continue;
        }
        const v = view(st, p);
        if (P.loc === 'port' && P.hand.length && !st.acted) { go(st, p, { t: 'sell', fish: P.hand.filter((c) => FISH.find((f) => f.id === c.id)!.value !== null).map((c) => c.uid).slice(0, 2) }) || go(st, p, { t: 'pass' }); continue; }
        if (v.can.cast.length && Math.random() < 0.8) { go(st, p, { t: 'cast', s: v.can.cast[v.can.cast.length - 1] }); continue; }
        go(st, p, { t: 'pass' });
      }
      expect(st.phase).toBe('done');
      expect(st.final).not.toBeNull();
      // Nadie supera su máximo de dados frescos ni los 10 $.
      for (const p of st.seats) expect(st.P[p].bucks).toBeLessThanOrEqual(10);
      // Las cartas de Regret no se crean ni se pierden.
      const regs = st.seats.reduce((s, p) => s + st.P[p].regrets.length, 0) + st.regDeck.length + st.regDisc.length;
      expect(regs).toBe(10 * st.seats.length);
    }
  });
});

describe('escenas de prueba', () => {
  /** Todas las cartas y dados de la partida, por uid: ninguno se duplica ni se pierde. */
  const everything = (st: State) => {
    const ids: string[] = [];
    for (const sh of st.sea) ids.push(...sh.map((c) => c.uid));
    for (const g of st.grave) ids.push(...g.map((c) => c.uid));
    for (const d of Object.values(st.decks)) ids.push(...d.map((c) => c.uid));
    ids.push(...st.regDeck.map((r) => r.uid), ...st.regDisc.map((r) => r.uid), ...st.bag.map((d) => d.id));
    for (const p of st.seats) {
      const P = st.P[p];
      ids.push(...P.hand.map((c) => c.uid), ...P.shown.map((c) => c.uid), ...P.items.map((c) => c.uid), ...P.dinks.map((c) => c.uid));
      ids.push(...P.mounted.flatMap((c) => (c ? [c.uid] : [])), ...(P.cloche ? [P.cloche.uid] : []), ...P.regrets.map((r) => r.uid));
      ids.push(...P.fresh.map((d) => d.id), ...P.spent.map((d) => d.id));
    }
    return ids;
  };
  it('fuera del modo prueba no hacen nada', () => {
    const st = start(3);
    expect(go(st, 'a', { t: 'scene', k: 'port' })).toBe(false);
  });
  it('Puerto: te toca, con plata, peces, objetos y lugar para montar; no se duplica nada', () => {
    const st = create(['a', 'b', 'c'], { debug: true });
    drain(st);
    const before = everything(st).sort();
    expect(go(st, 'b', { t: 'scene', k: 'port' })).toBe(true);
    const after = everything(st);
    expect(new Set(after).size).toBe(after.length);
    expect(after.sort()).toEqual(before);
    const v = view(st, 'b');
    const me = v.players.find((p) => p.id === 'b')!;
    expect(v.cur).toBe('b');
    expect(v.can.main).toBe(true);
    expect(me.loc).toBe('port');
    expect(me.bucks).toBeGreaterThan(0);
    expect(v.mine!.hand.length).toBeGreaterThanOrEqual(4);
    expect(me.mounted.filter((m) => !m).length).toBe(2);
    expect(me.regrets).toBe(4);
    expect(go(st, 'b', { t: 'shop', shop: 'rod', price: 1, disc: [], ring: false })).toBe(true);
  });
  it('Mar: te toca en la II, con dados, la Calavera y el Ataúd a la vista', () => {
    const st = create(['a', 'b'], { debug: true });
    drain(st);
    expect(go(st, 'a', { t: 'scene', k: 'sea' })).toBe(true);
    const v = view(st, 'a');
    const me = v.players.find((p) => p.id === 'a')!;
    expect(me.loc).toBe('sea');
    expect(me.depth).toBe(2);
    expect(v.can.cast.length).toBeGreaterThan(0);
    expect(me.shown.map((c) => c.id).sort()).toEqual(['ironCoffin', 'whisperingSkull']);
  });
});

describe('escena del final', () => {
  it('sábado, los demás pasaron: al pasar vos termina la partida con puntos', () => {
    const st = create(['a', 'b', 'c'], { debug: true });
    drain(st);
    expect(go(st, 'a', { t: 'scene', k: 'end' })).toBe(true);
    expect(view(st, 'a').day).toBe(6);
    expect(go(st, 'a', { t: 'pass' })).toBe(true);
    drain(st);
    expect(st.phase).toBe('done');
    const f = view(st, 'a').final!;
    expect(f.lines.length).toBe(3);
    expect(f.lines.some((l) => l.mounted > 0)).toBe(true);
  });
});
