import { describe, expect, it } from 'vitest';
import { CARDS, act, create, view, type Action, type Out, type State } from './logic';
import { WORDS } from './words';

const go = (st: State, a: Action) => act(st, 'a', a, { isHost: true });
const game = () => { const st = create(['a']); go(st, { t: 'start' }); return st; };
function round(st: State, r: Out, n = 0) {
  expect(go(st, { t: 'pick', n, ti: st.ti })).toBe(true);
  expect(go(st, { t: 'compared', ti: st.ti })).toBe(true);
  expect(go(st, { t: 'mark', r, ti: st.ti })).toBe(true);
}
const next = (st: State) => go(st, { t: 'next', ti: st.ti });

describe('palabras', () => {
  it('son más de 550, distintas y de una sola palabra', () => {
    const low = WORDS.map((w) => w.toLowerCase());
    expect(low.filter((w, i) => low.indexOf(w) !== i)).toEqual([]);
    expect(WORDS.length).toBeGreaterThanOrEqual(550);
    for (const w of WORDS) expect(w).toMatch(/^[A-ZÁÉÍÓÚÑ][a-záéíóúüñ]+$/);
  });
  it('13 cartas de 5 sin repetir, y sin las que ya salieron', () => {
    const used = WORDS.slice(0, 400);
    const all = create(['a'], used).deck.flat();
    expect(all).toHaveLength(65);
    expect(new Set(all).size).toBe(65);
    expect(all.some((w) => used.includes(w))).toBe(false);
    expect(create(['a'], WORDS).deck).toHaveLength(CARDS);
  });
});

describe('ronda', () => {
  it('no se ve ninguna palabra hasta elegir, y después solo la elegida', () => {
    const st = game();
    const card = st.deck[0];
    expect(JSON.stringify(view(st))).not.toContain(`"${card[2]}"`);
    go(st, { t: 'pick', n: 2, ti: st.ti });
    expect(view(st).word).toBe(card[2]);
    const js = JSON.stringify(view(st));
    for (const w of st.deck.flat()) if (w !== card[2]) expect(js).not.toContain(`"${w}"`);
  });
  it('otro número: el de antes ya no se puede elegir, y siempre queda uno', () => {
    const st = game();
    for (let n = 0; n < 4; n++) { go(st, { t: 'pick', n, ti: st.ti }); expect(go(st, { t: 'other', ti: st.ti })).toBe(true); expect(go(st, { t: 'pick', n, ti: st.ti })).toBe(false); }
    go(st, { t: 'pick', n: 4, ti: st.ti });
    expect(go(st, { t: 'other', ti: st.ti })).toBe(false);
  });
  it('acertar suma, pasar pierde una carta y equivocarse pierde dos', () => {
    const st = game();
    round(st, 'ok'); expect([st.won, st.deck.length]).toEqual([1, 12]); next(st);
    round(st, 'pass'); expect([st.won, st.deck.length]).toEqual([1, 11]); next(st);
    round(st, 'bad'); expect([st.won, st.deck.length]).toEqual([1, 9]);
    expect(view(st).lostCard).toBe(true);
  });
  it('equivocarse en la última saca un punto, nunca por debajo de cero', () => {
    for (const won of [3, 0]) {
      const st = game(); st.deck = st.deck.slice(0, 1); st.won = won;
      round(st, 'bad');
      expect([st.won, st.deck.length, view(st).lostPoint]).toEqual([Math.max(0, won - 1), 0, won > 0]);
      next(st); expect(st.phase).toBe('done');
    }
  });
  it('corregir vuelve a como estaba', () => {
    const st = game(); const w = st.deck[0][0];
    round(st, 'bad'); expect(view(st).word).toBe(w);
    expect(go(st, { t: 'fix', ti: st.ti })).toBe(true);
    expect([st.phase, st.won, st.deck.length, view(st).word]).toEqual(['guess', 0, 13, w]);
    go(st, { t: 'mark', r: 'ok', ti: st.ti }); expect([st.won, st.deck.length]).toEqual([1, 12]);
  });
  it('un doble toque no cuenta dos veces', () => {
    const st = game(); const ti = st.ti;
    go(st, { t: 'pick', n: 0, ti }); expect(go(st, { t: 'pick', n: 1, ti })).toBe(false);
  });
  it('partida perfecta: 13', () => {
    const st = game();
    for (let i = 0; i < CARDS; i++) { round(st, 'ok', i % 5); next(st); }
    expect([st.phase, st.won]).toEqual(['done', 13]);
  });
});
