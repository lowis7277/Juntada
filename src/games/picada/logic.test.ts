import { describe, expect, it } from 'vitest';
import { act, create, randomTake, view, type DishId, type State, type Tool } from './logic';

const no = { isHost: false };
const IDS = ['a', 'b', 'c', 'd'];

/** Partida con la fuente que queremos en la ronda actual. */
function game(dish: DishId, tools?: Record<string, Tool[]>): State {
  const st = create(IDS);
  st.order[0] = dish;
  st.portions = dish === 'ultima' ? 1 : ({ empanadas: 5, asado: 7, flan: 3, locro: 5, pizza: 4, fernet: 4, torta: 4, fiambres: 8 } as Record<string, number>)[dish];
  if (tools) for (const p of IDS) st.tools[p] = tools[p] ?? [];
  return st;
}
const pickAll = (st: State, takes: number[], tools: (Tool | null)[] = []) =>
  IDS.forEach((p, i) => expect(act(st, p, { t: 'pick', took: takes[i], tool: tools[i] ?? null, round: st.round }, no)).toBe(true));
const deltas = (st: State) => st.reveal!.lines.map((l) => l.delta);

describe('reparto', () => {
  it('si alcanza, cada uno suma lo suyo', () => {
    const st = game('empanadas'); // 5 porciones
    pickAll(st, [1, 1, 1, 1]);
    expect(st.reveal!.outcome).toBe('ok');
    expect(deltas(st)).toEqual([1, 1, 1, 1]);
  });
  it('fuente limpia: +1 a los que agarraron', () => {
    const st = game('empanadas');
    pickAll(st, [2, 1, 2, 0]);
    expect(st.reveal!.outcome).toBe('limpia');
    expect(deltas(st)).toEqual([3, 2, 3, 0]);
  });
  it('pelea: los más glotones no comen y pierden 1', () => {
    const st = game('pizza'); // 4 porciones
    pickAll(st, [3, 1, 1, 0]);
    expect(st.reveal!.outcome).toBe('pelea');
    expect(deltas(st)).toEqual([-1, 1, 1, 0]);
  });
  it('pelea con todos iguales: nadie come', () => {
    const st = game('flan'); // 3 porciones
    pickAll(st, [1, 1, 1, 1]);
    expect(deltas(st)).toEqual([-1, -1, -1, -1]);
  });
  it('el flan vale 2 por porción', () => {
    const st = game('flan');
    pickAll(st, [1, 0, 1, 0]);
    expect(deltas(st)).toEqual([2, 0, 2, 0]);
  });
  it('locro: el que agarra 3 se enchila aunque alcance', () => {
    const st = game('locro'); // 5 porciones
    pickAll(st, [3, 1, 0, 0]);
    expect(deltas(st)).toEqual([2, 1, 0, 0]);
  });
  it('torta: buenos modales al que agarró exactamente 1', () => {
    const st = game('torta'); // 4 porciones
    pickAll(st, [2, 1, 0, 0]);
    expect(deltas(st)).toEqual([2, 2, 0, 0]);
  });
  it('la última porción: uno solo suma 5; si son más, pierden 2', () => {
    const st = game('ultima');
    pickAll(st, [1, 0, 0, 0]);
    expect(deltas(st)).toEqual([5, 0, 0, 0]);
    const st2 = game('ultima');
    pickAll(st2, [1, 1, 0, 0]);
    expect(deltas(st2)).toEqual([-2, -2, 0, 0]);
    expect(act(st2, 'a', { t: 'pick', took: 2, tool: null, round: st2.round }, no)).toBe(false);
  });
});

describe('cubiertos', () => {
  it('servilleta: en la pelea come igual', () => {
    const st = game('pizza', { a: ['servilleta'] });
    pickAll(st, [3, 1, 1, 0], ['servilleta']);
    expect(deltas(st)[0]).toBe(3);
  });
  it('plato doble: duplica lo que come (y lo que pierde)', () => {
    const st = game('empanadas', { a: ['doble'] });
    pickAll(st, [2, 1, 0, 0], ['doble']);
    expect(deltas(st)[0]).toBe(4);
    const st2 = game('pizza', { a: ['doble'] });
    pickAll(st2, [3, 1, 1, 0], ['doble']);
    expect(deltas(st2)[0]).toBe(-2);
  });
  it('táper: si sobró, una porción más', () => {
    const st = game('asado', { a: ['taper'] }); // 7 porciones
    pickAll(st, [1, 1, 1, 1], ['taper']);
    expect(deltas(st)[0]).toBe(2);
  });
  it('cada cubierto se usa una sola vez', () => {
    const st = game('asado', { a: ['taper'] });
    pickAll(st, [1, 1, 1, 1], ['taper']);
    expect(st.tools.a).toEqual([]);
  });
  it('mirón: ve lo que eligió otro, solo él', () => {
    const st = game('asado', { a: ['miron'] });
    act(st, 'b', { t: 'pick', took: 3, tool: null, round: st.round }, no);
    expect(act(st, 'a', { t: 'peek', who: 'b', round: st.round }, no)).toBe(true);
    expect(view(st, 'a').peeks.at(-1)).toMatchObject({ who: 'b', took: 3 });
    expect(view(st, 'c').peeks).toEqual([]);
  });
});

describe('secretos', () => {
  it('nadie ve lo que eligió el otro antes de revelar', () => {
    const st = game('asado');
    act(st, 'a', { t: 'pick', took: 3, tool: null, round: st.round }, no);
    const v = view(st, 'b');
    expect(v.chosen.a).toBe(true);
    expect(v.mine).toBeNull();
    expect(JSON.stringify(v)).not.toContain('"took":3');
  });
  it('el fernet no muestra cuántas porciones hay hasta revelar', () => {
    const st = game('fernet');
    expect(view(st, 'a').dish.portionsShown).toBeNull();
    pickAll(st, [1, 1, 1, 1]);
    expect(view(st, 'a').dish.portionsShown).toBe(4);
  });
});

describe('partida completa', () => {
  it('8 rondas, la última es la última porción', () => {
    const st = create(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(st.order[7]).toBe('ultima');
    while (st.phase !== 'done') {
      if (st.phase === 'pick') for (const p of st.players) act(st, p, { t: 'pick', took: randomTake(st), tool: null, round: st.round }, no);
      else act(st, 'a', { t: 'next', round: st.round }, no);
    }
    expect(st.round).toBe(8);
  });
});
