import { beforeEach, describe, expect, it } from 'vitest';
import { MAXLEN, ROUNDS, __setClock, act, clean, create, pool, tick, total, view, type Action, type State } from './logic';
import { NAMES } from './names';

let now = 0;
beforeEach(() => { now = 1000; __setClock(() => now); });
const go = (st: State, a: Action) => act(st, 'a', a, { isHost: true });
const ti = (st: State, t: 'go' | 'got' | 'pass' | 'swap' | 'next') => go(st, { t, ti: st.ti });
function game(o: { teams?: number; size?: number; secs?: number } = {}, own: string[] = []) {
  const st = create(['a']); go(st, { t: 'set', size: 20, ...o }); go(st, { t: 'start', own }); return st;
}
const ring = (st: State) => { now = st.deadline; expect(tick(st, now)).toBe(true); };
const held = (st: State) => [...st.deck, ...st.aside, ...st.got.map((g) => g.name), ...(st.last ? [st.last.name] : [])].sort();

describe('personajes', () => {
  it('son más de 300, distintos, ninguno genérico, y entran en la pantalla', () => {
    expect(NAMES.length).toBeGreaterThan(300);
    expect(NAMES.filter((n) => /^Una? /.test(n))).toEqual([]);
    const low = NAMES.map((n) => n.toLowerCase());
    expect(low.filter((n, i) => low.indexOf(n) !== i)).toEqual([]);
    expect(NAMES.filter((n) => n.length > MAXLEN || clean(n) !== n)).toEqual([]);
  });
  it('los propios nuevos entran seguro; los que ya salieron, al fondo', () => {
    for (let i = 0; i < 10; i++) expect(game({}, ['El tío Carlos', ' La  vecina ', 'La vecina']).all).toEqual(expect.arrayContaining(['El tío Carlos', 'La vecina']));
    const used = [...NAMES.slice(0, 50), 'El tío Carlos'];
    expect(pool(['El tío Carlos'], used).slice(-51).sort()).toEqual([...used].sort());
  });
});

describe('turno', () => {
  it('acertar saca el personaje y al sonar el que quedó vuelve al mazo', () => {
    const st = game(); ti(st, 'go');
    const [a, b] = st.deck;
    ti(st, 'got'); expect(view(st).card).toBe(b);
    now += 29_000; expect(tick(st, now)).toBe(false);
    ring(st); expect([st.phase, st.got.map((g) => g.name), st.last?.name]).toEqual(['review', [a], b]);
    expect(JSON.stringify(view(st))).not.toContain(JSON.stringify(b));
    ti(st, 'next'); expect([st.score[0][0], st.turn, st.phase, st.deck.length]).toEqual([1, 1, 'play', 19]);
    expect(st.deck).toContain(b); expect(st.deck).not.toContain(a);
  });
  it('en la primera no se pasa, pero se puede cambiar uno que no conocen', () => {
    const st = game(); ti(st, 'go'); const a = st.deck[0];
    expect(ti(st, 'pass')).toBe(false);
    ti(st, 'swap'); expect(st.all).not.toContain(a); expect(st.all).toHaveLength(20); expect(held(st)).toEqual([...st.all].sort());
  });
  it('corregir: uno de más vuelve al mazo, y el último puede valer', () => {
    const st = game(); ti(st, 'go'); const a = st.deck[0]; ti(st, 'got'); ti(st, 'got'); ring(st);
    go(st, { t: 'fix', i: 0, ti: st.ti }); go(st, { t: 'fix', i: -1, ti: st.ti });
    const last = st.last!.name; expect(go(st, { t: 'fix', i: 9, ti: st.ti })).toBe(false);
    ti(st, 'next'); expect(st.score[0][0]).toBe(2); expect(st.deck).toContain(a); expect(st.deck).not.toContain(last);
  });
  it('un doble toque no cuenta dos veces', () => {
    const st = game(); ti(st, 'go'); const t = st.ti;
    expect(go(st, { t: 'got', ti: t })).toBe(true); expect(go(st, { t: 'got', ti: t })).toBe(false);
  });
});

describe('rondas', () => {
  const clear = (st: State) => { while (st.phase === 'play') ti(st, 'got'); };
  it('son los mismos en las tres, arranca el equipo siguiente y los puntos cierran', () => {
    const st = game({ teams: 3 }); const all = [...st.all].sort();
    for (let r = 0; r < ROUNDS; r++) {
      expect([st.phase, st.round, st.turn]).toEqual(['ready', r, r % 3]); expect([...st.deck].sort()).toEqual(all);
      ti(st, 'go'); clear(st); expect([st.last, view(st).ends]).toEqual([null, true]); ti(st, 'next');
    }
    expect(st.phase).toBe('done'); expect(st.score.map(total)).toEqual([20, 20, 20]);
  });
  it('pasar aparta hasta el final del turno; si no queda otro, se corta', () => {
    const st = game(); ti(st, 'go'); clear(st); ti(st, 'next'); ti(st, 'go');
    const a = st.deck[0]; ti(st, 'pass'); expect(st.deck).not.toContain(a); expect(view(st).left).toBe(20);
    clear(st); expect([st.phase, view(st).ends, view(st).left]).toEqual(['review', false, 1]);
    ti(st, 'next'); expect([st.phase, st.round, st.deck]).toEqual(['play', 1, [a]]);
  });
  it('sacarle uno al último turno no deja terminar la ronda', () => {
    const st = game(); ti(st, 'go'); clear(st); go(st, { t: 'fix', i: 0, ti: st.ti });
    expect(view(st).ends).toBe(false); ti(st, 'next'); expect([st.phase, st.round, st.deck.length]).toEqual(['play', 0, 1]);
  });
  it('nunca se pierde ni se duplica un personaje jugando al azar', () => {
    for (let k = 0; k < 20; k++) {
      const st = game({ teams: 2 + (k % 3), secs: 45 });
      for (let i = 0; i < 3000 && st.phase !== 'done'; i++) {
        if (st.phase === 'play' && Math.random() < 0.1) ring(st);
        else ti(st, st.phase === 'ready' ? 'go' : st.phase === 'review' ? 'next' : (['got', 'got', 'pass', 'swap'] as const)[Math.floor(Math.random() * 4)]);
        if (st.phase === 'review' || st.phase === 'play') { const h = held(st); expect(new Set(h).size).toBe(h.length); expect(h.every((n) => st.all.includes(n))).toBe(true); }
      }
      expect(st.phase).toBe('done'); expect(st.score.map(total).reduce((a, b) => a + b, 0)).toBe(60);
    }
  });
});
