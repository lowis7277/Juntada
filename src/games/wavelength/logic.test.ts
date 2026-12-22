import { describe, expect, it } from 'vitest';
import { CARDS, type Card } from './cards';
import { ROUNDS, act, bandOf, buildDeck, clean, create, keyOf, view, type Action, type Side, type State } from './logic';

const go = (st: State, a: Action) => act(st, 'a', a, { isHost: true });
function game(teams = false) { const st = create(['a']); if (teams) go(st, { t: 'mode', teams }); go(st, { t: 'start' }); return st; }
/** Una ronda con la aguja a `off` del centro. */
function round(st: State, off: number, side: Side = 'left') {
  st.target = 50;
  expect(go(st, { t: 'set', dial: 50 + off, ti: st.ti })).toBe(true);
  if (st.teams) expect(go(st, { t: 'side', side, ti: st.ti })).toBe(true);
}
const next = (st: State) => go(st, { t: 'next', ti: st.ti });

describe('tarjetas', () => {
  it('son más de 150, distintas, con dos extremos que entran en la pantalla', () => {
    expect(CARDS.length).toBeGreaterThanOrEqual(150);
    expect(new Set(CARDS.map((c) => keyOf(c).toLowerCase())).size).toBe(CARDS.length);
    for (const c of CARDS) { expect(c).toHaveLength(2); for (const e of c) { expect(e.trim()).toBe(e); expect(e.length).toBeGreaterThan(2); expect(e.length).toBeLessThanOrEqual(34); } }
  });
  it('las que ya salieron van al fondo', () => {
    const used = CARDS.slice(0, 100).map(keyOf);
    expect(create(['a'], used).deck.slice(0, 20).some((c) => used.includes(keyOf(c)))).toBe(false);
    expect(create(['a'], CARDS.map(keyOf)).deck).toHaveLength(CARDS.length);
  });
});

describe('tarjetas propias', () => {
  const own: Card[] = [['Mal mate', 'Mate perfecto'], ['Poco tío', 'Muy tío']];
  it('las nuevas salen en la primera partida, mezcladas; las ya jugadas van al fondo', () => {
    for (let i = 0; i < 20; i++) {
      const deck = buildDeck(own, []);
      expect(deck).toHaveLength(CARDS.length + 2);
      for (const c of own) expect(deck.slice(0, ROUNDS)).toContain(c);
      expect(buildDeck(own, own.map(keyOf)).slice(-2).map(keyOf).sort()).toEqual(own.map(keyOf).sort());
    }
  });
  it('entran al empezar, y una mal formada se ignora', () => {
    const st = create(['a']);
    go(st, { t: 'start', own: [...own, ['', 'x'], ['solo'] as unknown as Card] });
    expect(st.own).toEqual(own); expect(st.deck).toHaveLength(CARDS.length + 1);
    expect(clean('  a |  b ')).toBe('a b');
  });
});

describe('ronda', () => {
  it('4, 3, 2 o nada según la distancia, para los dos lados; en el borde, lo mejor', () => {
    expect([0, 3.5, 4, 10, 10.5, 16.5, 17].map((d) => bandOf(50 + d, 50))).toEqual([4, 4, 3, 3, 2, 2, 0]);
    expect([3.5, 10, 16.5, 17].map((d) => bandOf(50 - d, 50))).toEqual([4, 3, 2, 0]);
  });
  it('el blanco no se ve cuando elige lado el otro equipo', () => {
    const st = game(true);
    expect(view(st).target).toBe(st.target);
    go(st, { t: 'set', dial: 20, ti: st.ti }); expect(view(st).target).toBeNull();
    go(st, { t: 'side', side: 'left', ti: st.ti }); expect(view(st).target).toBe(st.target);
  });
  it('cambiar la tarjeta no mueve el blanco; volver a la aguja tampoco', () => {
    const st = game(true); const t = st.target, c = st.card;
    go(st, { t: 'swap', ti: st.ti }); expect([st.target, st.card === c]).toEqual([t, false]);
    go(st, { t: 'set', dial: 30, ti: st.ti }); go(st, { t: 'back', ti: st.ti });
    expect([st.phase, st.target, st.dial, view(st).moved]).toEqual(['guess', t, 30, true]);
    expect(go(st, { t: 'swap', ti: st.ti })).toBe(false);
  });
  it('un doble toque no cuenta dos veces, y una aguja imposible no vale', () => {
    const st = game(); const ti = st.ti;
    for (const dial of [-1, 101, NaN]) expect(go(st, { t: 'set', dial, ti })).toBe(false);
    go(st, { t: 'set', dial: 5, ti }); expect(go(st, { t: 'set', dial: 5, ti })).toBe(false);
  });
});

describe('todos juntos', () => {
  it('7 tarjetas y termina', () => {
    const st = game();
    for (let i = 0; i < ROUNDS; i++) { expect(st.phase).toBe('guess'); round(st, 6); next(st); }
    expect([st.phase, st.score[0], st.round]).toEqual(['done', 21, 7]);
  });
  it('el centro vale 3 y suma una tarjeta, también en la última', () => {
    const st = game(); st.left = 1;
    round(st, 0); expect([st.score[0], st.left, view(st).last]).toEqual([3, 2, false]);
    next(st); round(st, 40); expect(view(st).last).toBe(true); next(st); expect(st.phase).toBe('done');
  });
});

describe('dos equipos', () => {
  it('arrancan 0 a 1, y el otro suma 1 si acierta el lado', () => {
    const st = game(true); expect(st.score).toEqual([0, 1]);
    round(st, 6, 'left'); expect(st.score).toEqual([3, 2]); next(st); expect(st.turn).toBe(1);
    round(st, 6, 'right'); expect(st.score).toEqual([3, 5]);
  });
  it('si le dan al centro, el otro no suma', () => {
    const st = game(true); round(st, 2, 'left'); expect(st.score).toEqual([4, 1]);
  });
  it('sacar 4 y seguir atrás da otro turno', () => {
    const st = game(true); st.score = [0, 7];
    round(st, 0); expect(st.again).toBe(true); next(st); expect(st.turn).toBe(0);
    round(st, 0); expect([st.score, st.again]).toEqual([[8, 7], false]); next(st); expect(st.turn).toBe(1);
  });
  it('gana el que llega a 10', () => {
    const st = game(true); st.score = [8, 3];
    round(st, 6, 'right'); expect(view(st).last).toBe(true); next(st); expect([st.phase, st.score]).toEqual(['done', [11, 3]]);
  });
  it('empate en 10: un turno para cada uno, hasta que alguien gane', () => {
    const st = game(true); st.score = [8, 9];
    round(st, 12, 'left'); expect([st.score, view(st).last]).toEqual([[10, 10], false]);
    next(st); expect([st.turn, view(st).sudden]).toEqual([1, true]);
    round(st, 6, 'right'); expect(view(st).last).toBe(false); next(st); expect(st.turn).toBe(0);
    round(st, 6, 'right'); expect([st.score, view(st).last]).toEqual([[13, 13], false]);
    next(st); round(st, 6, 'right'); next(st); round(st, 40, 'right'); next(st);
    expect([st.phase, st.score]).toEqual(['done', [13, 16]]);
  });
});
