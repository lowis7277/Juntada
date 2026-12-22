import { describe, expect, it } from 'vitest';
import { act, create, ranking, view, type Action, type State } from './logic';

const go = (st: State, a: Action) => act(st, 'h', a, { isHost: true });
const game = (names = ['Ana', 'Bruno', 'Caro']) => { const st = create(['h']); go(st, { t: 'names', names }); go(st, { t: 'start' }); return st; };
const pts = (st: State) => st.rows.map((r) => r.pts);
const end = (st: State, first: number | null, second: number | null) => { go(st, { t: 'finish', ti: st.ti }); return go(st, { t: 'prize', first, second, ti: st.ti }); };

describe('armado', () => {
  it('de 2 a 6, sin nombres vacíos ni repetidos', () => {
    const st = create(['h']);
    expect(go(st, { t: 'add', name: ' Ana ' })).toBe(true);
    expect(go(st, { t: 'add', name: 'ana' })).toBe(false);
    expect(go(st, { t: 'add', name: '  ' })).toBe(false);
    expect(go(st, { t: 'start' })).toBe(false);
    for (const n of 'BCDEF') go(st, { t: 'add', name: n });
    expect(go(st, { t: 'add', name: 'G' })).toBe(false);
    expect(st.rows).toHaveLength(6);
    expect(go(st, { t: 'start' })).toBe(true);
  });
});
describe('puntos', () => {
  it('suma y resta de a uno, nunca bajo cero', () => {
    const st = game();
    expect(go(st, { t: 'pts', i: 0, d: -1 })).toBe(false);
    go(st, { t: 'pts', i: 0, d: 1 }); go(st, { t: 'pts', i: 0, d: 1 }); go(st, { t: 'pts', i: 0, d: -1 });
    expect(pts(st)).toEqual([1, 0, 0]);
  });
  it('cada carrera suma lo suyo: 3 y 1, 4 y 2, 4 y 2, 5 y 3', () => {
    const st = game();
    end(st, 0, 1); expect(pts(st)).toEqual([3, 1, 0]);
    end(st, 0, 1); expect(pts(st)).toEqual([7, 3, 0]);
    end(st, 0, 1); expect(pts(st)).toEqual([11, 5, 0]);
    expect(st.phase).toBe('race');
    end(st, 0, 1); expect(pts(st)).toEqual([16, 8, 0]);
    expect(st.phase).toBe('done');
  });
  it('el mismo puede salir 1.º y 2.º, o nadie', () => {
    const st = game();
    end(st, 2, 2); expect(pts(st)).toEqual([0, 0, 4]);
    end(st, 1, null); expect(pts(st)).toEqual([0, 4, 4]);
  });
  it('deshacer vuelve de a un paso, también el final de una carrera', () => {
    const st = game();
    go(st, { t: 'pts', i: 1, d: 1 }); end(st, 0, 1);
    expect(view(st).undo).toBe('el final de la carrera 1');
    go(st, { t: 'undo', ti: st.ti }); expect([pts(st), st.race, st.phase]).toEqual([[0, 1, 0], 0, 'race']);
    go(st, { t: 'undo', ti: st.ti }); expect(pts(st)).toEqual([0, 0, 0]);
    expect(go(st, { t: 'undo', ti: st.ti })).toBe(false);
    for (let i = 0; i < 4; i++) end(st, 0, 1);
    go(st, { t: 'undo', ti: st.ti }); expect([pts(st), st.race, st.phase]).toEqual([[11, 5, 0], 3, 'race']);
  });
  it('un doble toque no cierra dos carreras', () => {
    const st = game(); go(st, { t: 'finish', ti: st.ti }); const ti = st.ti;
    expect(go(st, { t: 'prize', first: 0, second: 1, ti })).toBe(true);
    expect(go(st, { t: 'prize', first: 0, second: 1, ti })).toBe(false);
  });
  it('los empatados comparten puesto', () => {
    expect(ranking([{ name: 'A', pts: 2 }, { name: 'B', pts: 5 }, { name: 'C', pts: 5 }]).map((r) => [r.name, r.pos])).toEqual([['B', 1], ['C', 1], ['A', 3]]);
  });
});
