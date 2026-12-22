import { describe, expect, it } from 'vitest';
import { act, create, decide, deck, envidoOf, rank, view, type State } from './logic';

const no = { isHost: false };
const host = { isHost: true };

function game(n = 4, target: 15 | 30 = 30): State {
  const st = create(Array.from({ length: n }, (_, i) => 'p' + i));
  act(st, st.seats[0], { t: 'target', v: target }, host);
  return st;
}
/** Reparte cartas elegidas (en orden de la mesa). */
function rig(st: State, hands: string[][]) {
  const h = st.hand!;
  st.seats.forEach((p, i) => { h.dealt[p] = hands[i].slice(); h.cards[p] = hands[i].slice(); });
}
const playAll = (st: State, cards: string[]) => { for (const c of cards) { const p = st.hand!.turn; expect(act(st, p, { t: 'play', card: c }, no)).toBe(true); } };

describe('cartas', () => {
  it('la baraja tiene 40 cartas', () => { expect(deck()).toHaveLength(40); });
  it('jerarquía: ancho de espada > ancho de basto > 7 de espada > 7 de oro > 3 > 2 > anchos falsos > 12', () => {
    const order = ['1-espada', '1-basto', '7-espada', '7-oro', '3-copa', '2-oro', '1-copa', '12-basto', '11-oro', '10-espada', '7-copa', '6-oro', '5-basto', '4-espada'];
    for (let i = 1; i < order.length; i++) expect(rank(order[i - 1])).toBeGreaterThan(rank(order[i]));
    expect(rank('1-oro')).toBe(rank('1-copa'));
    expect(rank('7-basto')).toBe(rank('7-copa'));
  });
  it('envido: 20 + las dos del mismo palo; las figuras valen 0', () => {
    expect(envidoOf(['7-oro', '6-oro', '1-espada'])).toBe(33);
    expect(envidoOf(['12-copa', '11-copa', '4-basto'])).toBe(20);
    expect(envidoOf(['7-oro', '12-copa', '3-basto'])).toBe(7);
    expect(envidoOf(['5-espada', '4-espada', '3-espada'])).toBe(29);
  });
});

describe('quién gana la mano', () => {
  it('reglas de la parda', () => {
    expect(decide([0, 0], 1)).toBe(0);
    expect(decide([0, 1], 1)).toBeNull();
    expect(decide([0, 1, 'parda'], 1)).toBe(0); // parda en la tercera: gana el de la primera
    expect(decide(['parda', 1], 0)).toBe(1); // parda en la primera: define la segunda
    expect(decide([0, 'parda'], 1)).toBe(0); // primera ganada y parda en la segunda
    expect(decide(['parda', 'parda', 'parda'], 1)).toBe(1); // todo pardo: gana la mano
  });
});

describe('armado', () => {
  it('compañeros intercalados y 3 cartas para cada uno', () => {
    const st = game(6);
    st.seats.forEach((p, i) => expect(st.team[p]).toBe(i % 2));
    expect(Object.values(st.hand!.cards).every((c) => c.length === 3)).toBe(true);
  });
  it('nadie ve las cartas del otro', () => {
    const st = game(4);
    const [a, ...others] = st.seats;
    const v = view(st, a, no);
    expect(v.hand!.mine).toEqual(st.hand!.cards[a]);
    // Con comillas: si no, "1-copa" aparece adentro de "11-copa".
    for (const p of others) for (const c of st.hand!.cards[p]) expect(JSON.stringify(v)).not.toContain(`"${c}"`);
  });
});

describe('una mano', () => {
  it('gana el equipo que se lleva dos bazas y suma 1', () => {
    const st = game(2);
    const [a, b] = [st.hand!.mano, st.seats.find((p) => p !== st.hand!.mano)!];
    rig(st, st.seats.map((p) => (p === a ? ['1-espada', '1-basto', '4-oro'] : ['4-copa', '5-copa', '6-copa'])));
    playAll(st, ['1-espada', '4-copa']);
    playAll(st, ['1-basto', '5-copa']);
    expect(st.hand!.over?.winner).toBe(st.team[a]);
    expect(st.score[st.team[a]]).toBe(1);
    expect(st.score[st.team[b]]).toBe(0);
  });
  it('truco no querido: el que cantó suma 1', () => {
    const st = game(2);
    const a = st.hand!.mano; const b = st.seats.find((p) => p !== a)!;
    expect(act(st, a, { t: 'truco' }, no)).toBe(true);
    expect(act(st, a, { t: 'answer', v: 'quiero' }, no)).toBe(false); // no se contesta a uno mismo
    act(st, b, { t: 'answer', v: 'noquiero' }, no);
    expect(st.score[st.team[a]]).toBe(1);
  });
  it('retruco querido vale 3, y el que cantó último no puede volver a subir', () => {
    const st = game(2);
    const a = st.hand!.mano; const b = st.seats.find((p) => p !== a)!;
    rig(st, st.seats.map((p) => (p === a ? ['1-espada', '1-basto', '4-oro'] : ['4-copa', '5-copa', '6-copa'])));
    act(st, a, { t: 'truco' }, no);
    act(st, b, { t: 'truco' }, no); // quiero retruco
    expect(act(st, b, { t: 'truco' }, no)).toBe(false);
    act(st, a, { t: 'answer', v: 'quiero' }, no);
    expect(st.hand!.truco).toBe(3);
    playAll(st, ['1-espada', '4-copa', '1-basto', '5-copa']);
    expect(st.score[st.team[a]]).toBe(3);
  });
  it('envido querido: gana el de más tantos y suma 2', () => {
    const st = game(2);
    const a = st.hand!.mano; const b = st.seats.find((p) => p !== a)!;
    rig(st, st.seats.map((p) => (p === a ? ['7-oro', '6-oro', '4-copa'] : ['5-espada', '4-espada', '12-basto'])));
    act(st, a, { t: 'envido', k: 'E' }, no);
    act(st, b, { t: 'answer', v: 'quiero' }, no);
    expect(st.score[st.team[a]]).toBe(2);
    expect(view(st, b, no).hand!.envido.result?.values?.[a]).toBe(33);
  });
  it('envido empatado: gana la mano', () => {
    const st = game(2);
    const a = st.hand!.mano; const b = st.seats.find((p) => p !== a)!;
    rig(st, st.seats.map((p) => (p === a ? ['7-oro', '6-oro', '4-copa'] : ['7-espada', '6-espada', '4-basto'])));
    act(st, b === st.hand!.turn ? b : a, { t: 'envido', k: 'E' }, no);
    act(st, b === st.hand!.turn ? a : b, { t: 'answer', v: 'quiero' }, no);
    expect(st.score[st.team[a]]).toBe(2);
  });
  it('envido no querido después de envido-envido: suma 2', () => {
    const st = game(2);
    const a = st.hand!.mano; const b = st.seats.find((p) => p !== a)!;
    act(st, a, { t: 'envido', k: 'E' }, no);
    act(st, b, { t: 'envido', k: 'E' }, no);
    act(st, a, { t: 'answer', v: 'noquiero' }, no);
    expect(st.score[st.team[b]]).toBe(2);
  });
  it('el envido está primero: se contesta un truco con envido y después se sigue con el truco', () => {
    const st = game(2);
    const a = st.hand!.mano; const b = st.seats.find((p) => p !== a)!;
    act(st, a, { t: 'truco' }, no);
    expect(act(st, b, { t: 'envido', k: 'R' }, no)).toBe(true);
    act(st, a, { t: 'answer', v: 'noquiero' }, no);
    expect(st.score[st.team[b]]).toBe(1);
    expect(st.hand!.trucoPending?.level).toBe(2);
    act(st, b, { t: 'answer', v: 'quiero' }, no);
    expect(st.hand!.truco).toBe(2);
  });
  it('irse al mazo le da los puntos en juego al otro equipo', () => {
    const st = game(4);
    const a = st.hand!.mano;
    act(st, a, { t: 'mazo' }, no);
    expect(st.score[st.team[a] === 0 ? 1 : 0]).toBe(1);
  });
  it('la partida termina al llegar al objetivo', () => {
    const st = game(2, 15);
    const a = st.hand!.mano;
    st.score[st.team[a]] = 14;
    act(st, st.seats.find((p) => p !== a)!, { t: 'mazo' }, no);
    expect(st.done).toBe(true);
    expect(st.winner).toBe(st.team[a]);
  });
});

describe('robustez', () => {
  it('partidas al azar de 2, 4 y 6 terminan sin romperse', () => {
    for (const n of [2, 4, 6, 2, 4, 6]) {
      const st = game(n, 15);
      let guard = 0;
      while (!st.done && guard++ < 5000) {
        const h = st.hand!;
        if (h.over) { act(st, st.seats[0], { t: 'next' }, no); continue; }
        const anyone = st.seats.find((p) => view(st, p, no).can.answer);
        if (anyone) { const c = view(st, anyone, no).can; act(st, anyone, Math.random() < 0.5 ? { t: 'answer', v: Math.random() < 0.6 ? 'quiero' : 'noquiero' } : c.truco ? { t: 'truco' } : { t: 'answer', v: 'quiero' }, no); continue; }
        const p = h.turn; const c = view(st, p, no).can;
        const r = Math.random();
        if (r < 0.1 && c.truco) act(st, p, { t: 'truco' }, no);
        else if (r < 0.2 && c.envido.length) act(st, p, { t: 'envido', k: c.envido[Math.floor(Math.random() * 3)] }, no);
        else if (r < 0.22) act(st, p, { t: 'mazo' }, no);
        else act(st, p, { t: 'play', card: h.cards[p][0] }, no);
      }
      expect(st.done).toBe(true);
      expect(Math.max(...st.score)).toBe(15);
    }
  });
});
