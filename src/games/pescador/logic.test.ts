import { describe, expect, it } from 'vitest';
import { act, create, results, view, type State } from './logic';

const IDS = ['a', 'b', 'c', 'd', 'e'];
const host = { isHost: true };
const notHost = { isHost: false };

function game(ids = IDS): State { return create(ids, { debug: true }); }
const blues = (st: State) => st.r.speak.filter((id) => id !== st.r.red);

describe('arranque', () => {
  it('cada uno es pescador 2 veces', () => {
    const st = game();
    expect(st.turns).toBe(IDS.length * 2);
  });
  it('hay un solo pez rojo y nunca es el pescador', () => {
    const st = game();
    expect(st.r.speak).not.toContain(st.r.pesc);
    expect(st.r.speak).toContain(st.r.red);
    expect(st.r.speak).toHaveLength(IDS.length - 1);
  });
});

describe('lo que ve cada uno', () => {
  it('el pescador no recibe la respuesta ni quién es el rojo', () => {
    const st = game(); const v = view(st, st.r.pesc);
    expect(v.answer).toBeUndefined();
    expect(v.red).toBeUndefined();
    expect(v.color).toBeUndefined();
  });
  it('cada pez sabe su color y la respuesta, pero no quién es el rojo', () => {
    const st = game();
    const colors = st.r.speak.map((id) => view(st, id));
    expect(colors.filter((v) => v.color === 'red')).toHaveLength(1);
    colors.forEach((v) => { expect(v.answer).toBeTruthy(); expect(v.red).toBeUndefined(); });
  });
  it('en la revelación todos ven la respuesta y el rojo', () => {
    const st = game();
    act(st, st.r.pesc, { t: 'stop', ti: 0 }, notHost);
    const v = view(st, st.r.pesc);
    expect(v.answer).toBeTruthy();
    expect(v.red).toBe(st.r.red);
  });
});

describe('puntos', () => {
  it('pescar al rojo: el pescador pierde el botín, el rojo y los azules en el agua suman 1', () => {
    const st = game(); const p = st.r.pesc; const [b1, b2, b3] = blues(st);
    act(st, p, { t: 'catch', x: b1, ti: 0 }, notHost);
    expect(st.r.pot).toBe(1);
    act(st, p, { t: 'catch', x: st.r.red, ti: 0 }, notHost);
    expect(st.r.phase).toBe('reveal');
    expect(st.r.result).toEqual({ type: 'red', d: { [st.r.red]: 1, [b2]: 1, [b3]: 1 } });
    expect(st.scores[p]).toBe(0);
    expect(st.scores[b1]).toBe(0);
  });
  it('plantarse: el pescador guarda el botín y cada azul en el agua suma 1', () => {
    const st = game(); const p = st.r.pesc; const [b1, b2, b3] = blues(st);
    act(st, p, { t: 'catch', x: b1, ti: 0 }, notHost);
    act(st, p, { t: 'catch', x: b2, ti: 0 }, notHost);
    act(st, p, { t: 'stop', ti: 0 }, notHost);
    expect(st.r.result).toEqual({ type: 'stop', d: { [p]: 2, [b3]: 1 } });
    expect(st.scores[st.r.red]).toBe(0);
  });
  it('pescar a todos los azules: el pescador se lleva el botín automáticamente', () => {
    const st = game(); const p = st.r.pesc;
    blues(st).forEach((b) => act(st, p, { t: 'catch', x: b, ti: 0 }, notHost));
    expect(st.r.result).toEqual({ type: 'all', d: { [p]: 3 } });
  });
  it('plantarse con 0: solo suman los azules', () => {
    const st = game(); const p = st.r.pesc;
    act(st, p, { t: 'stop', ti: 0 }, notHost);
    expect(Object.keys(st.r.result!.d).sort()).toEqual(blues(st).sort());
  });
});

describe('quién puede hacer qué', () => {
  it('solo el pescador pesca y se planta', () => {
    const st = game(); const otro = st.r.speak[0];
    expect(act(st, otro, { t: 'catch', x: st.r.speak[1], ti: 0 }, notHost)).toBe(false);
    expect(act(st, otro, { t: 'stop', ti: 0 }, notHost)).toBe(false);
  });
  it('no se puede pescar dos veces al mismo pez', () => {
    const st = game(); const b = blues(st)[0];
    act(st, st.r.pesc, { t: 'catch', x: b, ti: 0 }, notHost);
    expect(act(st, st.r.pesc, { t: 'catch', x: b, ti: 0 }, notHost)).toBe(false);
  });
  it('solo el anfitrión saltea una ronda, y nadie suma', () => {
    const st = game(); const p = st.r.pesc;
    expect(act(st, p, { t: 'skip', ti: 0 }, notHost)).toBe(false);
    expect(act(st, 'x', { t: 'skip', ti: 0 }, host)).toBe(true);
    expect(st.r.result).toEqual({ type: 'skip', d: {} });
  });
  it('un doble toque de "siguiente" no saltea rondas', () => {
    const st = game();
    act(st, st.r.pesc, { t: 'stop', ti: 0 }, notHost);
    const p = st.r.pesc;
    expect(act(st, p, { t: 'next', ti: 0 }, notHost)).toBe(true);
    expect(act(st, p, { t: 'next', ti: 0 }, host)).toBe(false);
    expect(st.ti).toBe(1);
  });
});

describe('partida completa', () => {
  it('termina después de 2 vueltas, con cada uno de pescador 2 veces', () => {
    const st = game(); const fished: Record<string, number> = {};
    while (!st.done) {
      fished[st.r.pesc] = (fished[st.r.pesc] ?? 0) + 1;
      act(st, st.r.pesc, { t: 'stop', ti: st.ti }, notHost);
      act(st, st.r.pesc, { t: 'next', ti: st.ti }, notHost);
    }
    expect(Object.values(fished)).toEqual(IDS.map(() => 2));
    const res = results(st);
    expect(res.map((r) => r.score)).toEqual([...res.map((r) => r.score)].sort((a, b) => b - a));
    expect(view(st, 'a').final).toEqual(res);
  });
});
