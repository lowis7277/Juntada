import { describe, expect, it } from 'vitest';
import {
  act, chipTotal, create, deck, hasWon, isForce, kindOf, leader, preview, results, strength, view,
  type Action, type CardId, type Color, type State, type Table,
} from './logic';

const no = { isHost: false };
const host = { isHost: true };

type Raw = { t: Action['t'] } & Record<string, unknown>;
/** Hace una acción con el ti actual (como lo haría la pantalla). */
const go = (st: State, p: string, a: Raw, ctx = no) => act(st, p, { ...a, ti: st.ti } as Action, ctx);

/** Partida de n con el Favor en el primero y manos a medida: manos[i] es la del asiento i. */
function game(n: number, hands: CardId[][] = []): State {
  const st = create(Array.from({ length: n }, (_, i) => 'p' + i));
  st.favor = st.seats[0];
  hands.forEach((h, i) => { st.hands[st.seats[i]] = h.slice(); });
  return st;
}
const seat = (st: State, i: number) => st.seats[i];
const start = (st: State, color: Color = 'rojo') => expect(go(st, st.favor, { t: 'pick', color })).toBe(true);

describe('cartas y fuerza', () => {
  it('el mazo tiene 96 cartas (97 con el Favor) y las cantidades del reglamento', () => {
    const d = deck();
    expect(d).toHaveLength(96);
    expect(new Set(d).size).toBe(96);
    const n = (k: string) => d.filter((c) => kindOf(c) === k).length;
    expect(n('1')).toBe(15);
    for (const k of ['2', '3', '4', '5', '6', '10']) expect(n(k)).toBe(8);
    expect(n('bait')).toBe(15);
    expect(n('fury')).toBe(6);
    for (const k of ['legend', 'winter', 'crows', 'doves']) expect(n(k)).toBe(3);
  });
  it('la fuerza suma las cartas de fuerza, Legend vale 10 y el Favor 1', () => {
    expect(strength(['5.0', '3.0'], false)).toBe(8);
    expect(strength(['legend.0', 'favor'], false)).toBe(11);
  });
  it('Fury duplica solo la fuerza; Winter deja cada carta en 1; Legend y Favor no se tocan', () => {
    expect(strength(['5.0', '3.0', 'fury.0'], false)).toBe(16);
    expect(strength(['5.0', '10.0', 'legend.0', 'favor'], true)).toBe(2 + 10 + 1);
    expect(strength(['5.0', '10.0', 'fury.0', 'legend.0', 'favor'], true)).toBe(4 + 10 + 1);
    expect(strength(['fury.0', 'legend.0', 'favor'], false)).toBe(11);
  });
  it('quién ganó el juego: 3 del mismo color o una de cada uno', () => {
    expect(hasWon({ rojo: 3, azul: 0, oro: 0 })).toBe(true);
    expect(hasWon({ rojo: 1, azul: 1, oro: 1 })).toBe(true);
    expect(hasWon({ rojo: 2, azul: 2, oro: 0 })).toBe(false);
  });
});

describe('preparación', () => {
  it('cada uno recibe 10 cartas, sin repetir, de 3 a 6 jugadores', () => {
    for (let n = 3; n <= 6; n++) {
      const st = create(Array.from({ length: n }, (_, i) => 'p' + i));
      const all = st.seats.flatMap((p) => st.hands[p]);
      expect(all).toHaveLength(10 * n);
      expect(new Set(all).size).toBe(10 * n);
      expect(st.seats).toHaveLength(n);
      expect(st.seats).toContain(st.favor);
      expect(st.phase).toBe('pick');
    }
  });
  it('solo elige la ficha quien tiene el Favor, y solo un color con fichas', () => {
    const st = game(3);
    expect(go(st, seat(st, 1), { t: 'pick', color: 'rojo' })).toBe(false);
    st.supply.azul = 0;
    expect(go(st, seat(st, 0), { t: 'pick', color: 'azul' })).toBe(false);
    expect(view(st, seat(st, 0), no).can.pick).toEqual(['rojo', 'oro']);
    expect(go(st, seat(st, 0), { t: 'pick', color: 'rojo' })).toBe(true);
    expect(st.phase).toBe('battle');
  });
  it('arranca el de la izquierda del Favor y el Favor ya está en su fila', () => {
    const st = game(4);
    start(st);
    expect(st.battle!.turn).toBe(seat(st, 1));
    expect(st.battle!.rows[seat(st, 0)]).toEqual(['favor']);
    expect(view(st, seat(st, 0), no).battle!.totals[seat(st, 0)]).toBe(1);
  });
});

describe('turnos', () => {
  it('no juega quien no tiene el turno ni con una carta que no tiene', () => {
    const st = game(3, [['6.0'], ['5.0'], ['3.0']]);
    start(st);
    expect(go(st, seat(st, 2), { t: 'play', card: '3.0' })).toBe(false);
    expect(go(st, seat(st, 1), { t: 'play', card: '3.0' })).toBe(false);
    expect(go(st, seat(st, 1), { t: 'play', card: '5.0' })).toBe(true);
    expect(st.battle!.turn).toBe(seat(st, 2));
  });
  it('quien pasó se saltea, y el último que queda sigue jugando todo lo que quiera', () => {
    const st = game(3, [['6.0'], ['5.0', '4.0', '3.0'], ['2.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'pass' });
    go(st, seat(st, 0), { t: 'pass' });
    expect(st.battle!.turn).toBe(seat(st, 1));
    expect(go(st, seat(st, 1), { t: 'play', card: '4.0' })).toBe(true);
    expect(st.battle!.turn).toBe(seat(st, 1));
    expect(go(st, seat(st, 1), { t: 'play', card: '3.0' })).toBe(true);
  });
  it('quien se queda sin cartas pasa solo', () => {
    const st = game(3, [['6.0'], ['5.0'], ['3.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    expect(st.battle!.passed[seat(st, 1)]).toBe(false);
    go(st, seat(st, 2), { t: 'play', card: '3.0' });
    go(st, seat(st, 0), { t: 'pass' });
    expect(st.phase).toBe('after');
  });
  it('una acción vieja o un doble toque no avanzan dos veces', () => {
    const st = game(3, [['6.0'], ['5.0', '4.0'], ['3.0']]);
    start(st);
    const ti = st.ti;
    expect(act(st, seat(st, 1), { t: 'play', card: '5.0', ti }, no)).toBe(true);
    expect(act(st, seat(st, 1), { t: 'play', card: '4.0', ti }, no)).toBe(false);
    expect(st.hands[seat(st, 1)]).toEqual(['4.0']);
  });
});

describe('quién gana la batalla', () => {
  it('gana la fuerza más alta, se lleva la ficha y el Favor', () => {
    const st = game(3, [['6.0'], ['5.0'], ['3.0']]);
    start(st, 'azul');
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'play', card: '3.0' });
    go(st, seat(st, 0), { t: 'pass' });
    expect(st.battle!.result).toMatchObject({ winner: seat(st, 1), why: 'pasaron' });
    expect(st.chips[seat(st, 1)].azul).toBe(1);
    expect(st.supply.azul).toBe(9);
    expect(st.favor).toBe(seat(st, 1));
    expect(st.phase).toBe('after');
  });
  it('empate: gana quien jugó menos cartas', () => {
    const st = game(3, [['6.0'], ['2.0'], ['1.0', '1.1']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '2.0' });
    go(st, seat(st, 2), { t: 'play', card: '1.0' });
    go(st, seat(st, 0), { t: 'pass' });
    go(st, seat(st, 2), { t: 'play', card: '1.1' });
    expect(st.battle!.result!.totals[seat(st, 2)]).toBe(2);
    expect(st.battle!.result!.winner).toBe(seat(st, 1));
  });
  it('sigue el empate: gana la carta más alta', () => {
    // Con Winter todo vale 1: los dos empatan en fuerza (2) y en cantidad de cartas (2); decide el 10.
    const st = game(3, [['winter.0'], ['10.0', '1.0'], ['2.0', '3.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '10.0' });
    go(st, seat(st, 2), { t: 'play', card: '2.0' });
    go(st, seat(st, 0), { t: 'play', card: 'winter.0' });
    go(st, seat(st, 1), { t: 'play', card: '1.0' });
    go(st, seat(st, 2), { t: 'play', card: '3.0' });
    expect(st.battle!.result!.totals).toEqual({ [seat(st, 0)]: 1, [seat(st, 1)]: 2, [seat(st, 2)]: 2 });
    expect(st.battle!.result!.winner).toBe(seat(st, 1));
  });
  it('sigue el empate: gana el primero en sentido horario desde el Favor', () => {
    const st = game(3, [['2.0'], ['5.0'], ['2.1']]);
    st.favor = seat(st, 1); // el orden desde el Favor es s1, s2, s0: de los empatados (s0 y s2) gana s2
    start(st);
    go(st, seat(st, 2), { t: 'play', card: '2.1' });
    go(st, seat(st, 0), { t: 'play', card: '2.0' });
    go(st, seat(st, 1), { t: 'pass' });
    expect(st.battle!.result!.totals[seat(st, 0)]).toBe(2);
    expect(st.battle!.result!.totals[seat(st, 2)]).toBe(2);
    expect(st.battle!.result!.winner).toBe(seat(st, 2));
  });
  it('el Favor no cuenta como carta jugada en el desempate', () => {
    // s0 (con el Favor) juega 2 cartas y s1 juega 3, y los dos suman 5. Si el Favor contara, serían 3 y 3 y ganaría el 3 de s1.
    const st = game(3, [['2.0', '2.1'], ['1.0', '1.1', '3.0'], ['6.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '1.0' });
    go(st, seat(st, 2), { t: 'pass' });
    go(st, seat(st, 0), { t: 'play', card: '2.0' });
    go(st, seat(st, 1), { t: 'play', card: '1.1' });
    go(st, seat(st, 0), { t: 'play', card: '2.1' });
    go(st, seat(st, 1), { t: 'play', card: '3.0' });
    expect(st.battle!.result!.totals[seat(st, 0)]).toBe(5);
    expect(st.battle!.result!.totals[seat(st, 1)]).toBe(5);
    expect(st.battle!.result!.winner).toBe(seat(st, 0));
  });
  it('todas las cartas que bajás cuentan como jugadas, Winter incluida', () => {
    // s1 baja Winter y dos cartas de fuerza (3 cartas); s2 baja dos (2 cartas). Los dos suman 2.
    // Si Winter no contara serían 2 y 2 y ganaría el 5 de s1.
    const st = game(3, [['6.0'], ['winter.0', '5.0', '5.1'], ['2.0', '2.1']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: 'winter.0' });
    go(st, seat(st, 2), { t: 'play', card: '2.0' });
    go(st, seat(st, 0), { t: 'pass' });
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'play', card: '2.1' });
    go(st, seat(st, 1), { t: 'play', card: '5.1' });
    expect(st.battle!.result!.totals[seat(st, 1)]).toBe(2);
    expect(st.battle!.result!.totals[seat(st, 2)]).toBe(2);
    expect(st.battle!.result!.winner).toBe(seat(st, 2));
  });
  it('Crows y Doves quedan en la fila de quien los bajó', () => {
    const st = game(3, [['6.0'], ['5.0'], ['crows.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'play', card: 'crows.0' });
    expect(st.battle!.rows[seat(st, 2)]).toEqual(['crows.0']);
    expect(st.battle!.result!.totals[seat(st, 2)]).toBe(0);
  });
  it('el Favor tampoco cuenta como "carta más alta"', () => {
    const st = game(3, [['4.0'], ['5.0'], ['6.0']]);
    start(st);
    for (const i of [1, 2, 0]) go(st, seat(st, i), { t: 'pass' });
    expect(st.battle!.result!.winner).toBe(seat(st, 0)); // ni cartas ni nadie más: el Favor (1) gana
  });
  it('si todos pasan sin jugar, gana el que tiene el Favor (vale 1)', () => {
    const st = game(3, [['5.0'], ['2.0'], ['4.0']]);
    start(st);
    for (const i of [1, 2, 0]) go(st, seat(st, i), { t: 'pass' });
    expect(st.battle!.result!.winner).toBe(seat(st, 0));
  });
});

describe('cartas de destino', () => {
  it('Fury duplica, y solo una por jugador y batalla', () => {
    const st = game(3, [['6.0'], ['3.0', 'fury.0', 'fury.1', '2.0'], ['4.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '3.0' });
    go(st, seat(st, 2), { t: 'pass' });
    go(st, seat(st, 0), { t: 'pass' });
    expect(go(st, seat(st, 1), { t: 'play', card: 'fury.0' })).toBe(true);
    expect(go(st, seat(st, 1), { t: 'play', card: 'fury.1' })).toBe(false);
    expect(view(st, seat(st, 1), no).can.play).not.toContain('fury.1');
    go(st, seat(st, 1), { t: 'play', card: '2.0' });
    expect(view(st, seat(st, 0), no).battle!.totals[seat(st, 1)]).toBe(10);
  });
  it('Winter va al centro, solo una por batalla, y baja la fuerza de todos', () => {
    const st = game(3, [['6.0'], ['winter.0', '10.0'], ['winter.1', '10.1']]);
    start(st);
    expect(go(st, seat(st, 1), { t: 'play', card: 'winter.0' })).toBe(true);
    expect(st.battle!.winter!.by).toBe(seat(st, 1));
    expect(st.battle!.rows[seat(st, 1)]).toEqual([]);
    expect(go(st, seat(st, 2), { t: 'play', card: 'winter.1' })).toBe(false);
    go(st, seat(st, 2), { t: 'play', card: '10.1' });
    expect(view(st, seat(st, 0), no).battle!.totals[seat(st, 2)]).toBe(1);
  });
  it('Legend vale 10 y no la afecta Winter ni Fury', () => {
    const st = game(3, [['winter.0'], ['legend.0', 'fury.0'], ['10.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: 'legend.0' });
    go(st, seat(st, 2), { t: 'play', card: '10.0' });
    go(st, seat(st, 0), { t: 'play', card: 'winter.0' });
    go(st, seat(st, 1), { t: 'play', card: 'fury.0' });
    const t = view(st, seat(st, 0), no).battle!.totals;
    expect(t[seat(st, 1)]).toBe(10);
    expect(t[seat(st, 2)]).toBe(1);
  });
  it('Bait devuelve una carta de fuerza a la mano y solo se juega con una en la fila', () => {
    const st = game(3, [['6.0'], ['bait.0', '5.0', '4.0'], ['3.0']]);
    start(st);
    expect(go(st, seat(st, 1), { t: 'play', card: 'bait.0', take: '5.0' })).toBe(false);
    expect(view(st, seat(st, 1), no).can.play).not.toContain('bait.0');
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'pass' });
    go(st, seat(st, 0), { t: 'pass' });
    expect(go(st, seat(st, 1), { t: 'play', card: 'bait.0' })).toBe(false); // falta elegir cuál
    expect(go(st, seat(st, 1), { t: 'play', card: 'bait.0', take: '4.0' })).toBe(false); // no está en la fila
    expect(go(st, seat(st, 1), { t: 'play', card: 'bait.0', take: '5.0' })).toBe(true);
    expect(st.battle!.rows[seat(st, 1)]).toEqual(['bait.0']); // el Bait queda en la mesa, en el lugar del 5
    expect(st.hands[seat(st, 1)].sort()).toEqual(['4.0', '5.0']);
    expect(view(st, seat(st, 0), no).battle!.totals[seat(st, 1)]).toBe(0);
  });
  it('el Bait en la mesa cuenta como carta jugada en el desempate', () => {
    // s1 juega 3, lo recupera con Bait y vuelve a jugar un 3; s2 juega un 3 de una vez. Los dos suman 3, pero s1 jugó 2 cartas y s2 una.
    const st = game(3, [['6.0'], ['3.0', 'bait.0'], ['3.1']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '3.0' });
    go(st, seat(st, 2), { t: 'play', card: '3.1' });
    go(st, seat(st, 0), { t: 'pass' });
    go(st, seat(st, 1), { t: 'play', card: 'bait.0', take: '3.0' });
    go(st, seat(st, 1), { t: 'play', card: '3.0' });
    expect(st.battle!.rows[seat(st, 1)]).toEqual(['bait.0', '3.0']);
    expect(st.battle!.result!.totals[seat(st, 1)]).toBe(3);
    expect(st.battle!.result!.winner).toBe(seat(st, 2));
  });
  it('Bait no puede devolver una Legend ni el Favor', () => {
    const st = game(3, [['6.0'], ['bait.0', 'legend.0'], ['3.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: 'legend.0' });
    go(st, seat(st, 2), { t: 'pass' });
    go(st, seat(st, 0), { t: 'pass' });
    expect(view(st, seat(st, 1), no).can.take).toEqual([]);
    expect(go(st, seat(st, 1), { t: 'play', card: 'bait.0', take: 'legend.0' })).toBe(false);
  });
  it('Crows termina la batalla al instante y gana quien va arriba', () => {
    const st = game(3, [['6.0'], ['5.0'], ['crows.0', '3.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    expect(go(st, seat(st, 2), { t: 'play', card: 'crows.0' })).toBe(true);
    expect(st.phase).toBe('after');
    expect(st.battle!.result).toMatchObject({ winner: seat(st, 1), why: 'crows' });
    expect(st.chips[seat(st, 1)].rojo).toBe(1);
  });
  it('Doves termina sin ganador: el Favor y la ficha quedan igual', () => {
    const st = game(3, [['6.0', '5.0'], ['5.0', '2.0'], ['doves.0', '3.0']]);
    start(st, 'oro');
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'play', card: 'doves.0' });
    expect(st.battle!.result).toMatchObject({ winner: null, why: 'doves' });
    expect(st.favor).toBe(seat(st, 0));
    expect(st.supply.oro).toBe(10);
    expect(chipTotal(st.chips[seat(st, 1)])).toBe(0);
    // La próxima batalla sigue con la misma ficha, sin elegir.
    expect(go(st, seat(st, 0), { t: 'next' })).toBe(true);
    expect(st.phase).toBe('battle');
    expect(st.chip).toBe('oro');
    expect(st.battleNo).toBe(2);
    expect(st.battle!.rows[seat(st, 0)]).toEqual(['favor']);
  });
});

describe('pasar y descartar la mano', () => {
  it('solo si no tenés cartas de fuerza', () => {
    const st = game(3, [['6.0'], ['bait.0', 'fury.0'], ['3.0', '4.0']]);
    start(st);
    expect(view(st, seat(st, 1), no).can.discardPass).toBe(true);
    expect(go(st, seat(st, 1), { t: 'pass', discard: true })).toBe(true);
    expect(st.hands[seat(st, 1)]).toEqual([]);
    expect(view(st, seat(st, 2), no).can.discardPass).toBe(false);
    expect(go(st, seat(st, 2), { t: 'pass', discard: true })).toBe(false);
  });
});

describe('después de la batalla', () => {
  /** s1 gana con un 5 y los demás se quedan o no con cartas según las manos. */
  it('si queda más de un jugador con cartas, el del Favor elige la próxima ficha', () => {
    const st = game(3, [['6.0', '2.0'], ['5.0', '1.0'], ['3.0', '1.1']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'pass' });
    go(st, seat(st, 0), { t: 'pass' });
    go(st, seat(st, 1), { t: 'pass' });
    expect(st.favor).toBe(seat(st, 1));
    expect(go(st, seat(st, 2), { t: 'next' })).toBe(false);
    expect(go(st, seat(st, 1), { t: 'next' })).toBe(true);
    expect(st.phase).toBe('pick');
    expect(st.round).toBe(1);
    expect(st.hands[seat(st, 2)]).toEqual(['3.0', '1.1']);
  });
  it('el anfitrión también puede seguir', () => {
    const st = game(3, [['6.0', '2.0'], ['5.0', '1.0'], ['3.0', '1.1']]);
    start(st);
    for (const i of [1, 2, 0]) go(st, seat(st, i), { t: 'pass' });
    expect(go(st, seat(st, 2), { t: 'next' }, host)).toBe(true);
  });
  it('si queda uno solo con cartas, termina la ronda y se reparte 10 + 1 por ficha', () => {
    const st = game(3, [['5.0'], ['2.0'], ['1.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '2.0' });
    go(st, seat(st, 2), { t: 'play', card: '1.0' });
    go(st, seat(st, 0), { t: 'pass' }); // s0 conserva su 5: es el único con cartas
    expect(st.battle!.result!.winner).toBe(seat(st, 1));
    go(st, seat(st, 1), { t: 'next' });
    expect(st.round).toBe(2);
    expect(st.hands[seat(st, 0)]).toHaveLength(10);
    expect(st.hands[seat(st, 1)]).toHaveLength(11);
    expect(st.hands[seat(st, 2)]).toHaveLength(10);
    const all = st.seats.flatMap((p) => st.hands[p]);
    expect(new Set(all).size).toBe(31);
    expect(st.favor).toBe(seat(st, 1));
    expect(st.phase).toBe('pick');
  });
  it('si descartás la mano al pasar y queda un solo jugador con cartas, termina la ronda', () => {
    const st = game(3, [['bait.0'], ['5.0'], ['3.0', '4.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    go(st, seat(st, 2), { t: 'play', card: '3.0' });
    go(st, seat(st, 0), { t: 'pass', discard: true });
    go(st, seat(st, 2), { t: 'pass' });
    expect(st.phase).toBe('after');
    go(st, seat(st, 1), { t: 'next' });
    expect(st.round).toBe(2);
  });
});

describe('fin del juego', () => {
  /** El asiento 1 gana una batalla de esa ficha. */
  function wins(st: State, color: Color) {
    st.favor = seat(st, 0);
    st.hands[seat(st, 0)] = []; st.hands[seat(st, 1)] = ['5.0']; st.hands[seat(st, 2)] = [];
    start(st, color);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
  }
  it('3 fichas del mismo color', () => {
    const st = game(3);
    st.chips[seat(st, 1)].rojo = 2;
    wins(st, 'rojo');
    expect(st.done).toBe(true);
    expect(st.winner).toBe(seat(st, 1));
    expect(go(st, seat(st, 1), { t: 'next' })).toBe(false);
  });
  it('una ficha de cada color', () => {
    const st = game(3);
    st.chips[seat(st, 1)].rojo = 1; st.chips[seat(st, 1)].azul = 1;
    wins(st, 'oro');
    expect(st.done).toBe(true);
  });
  it('dos y dos no alcanza', () => {
    const st = game(3);
    st.chips[seat(st, 1)].rojo = 2; st.chips[seat(st, 1)].azul = 1;
    wins(st, 'azul');
    expect(st.done).toBe(false);
    expect(chipTotal(st.chips[seat(st, 1)])).toBe(4);
  });
  it('el ganador queda primero aunque otro tenga las mismas fichas', () => {
    const st = game(3);
    st.chips[seat(st, 2)].rojo = 2; st.chips[seat(st, 2)].azul = 1;
    st.chips[seat(st, 1)].rojo = 2;
    wins(st, 'rojo');
    const r = results(st);
    expect(r[0]).toEqual({ id: seat(st, 1), score: 4 });
    expect(r[1]).toEqual({ id: seat(st, 2), score: 3 });
  });
});

describe('qué ve cada celu', () => {
  it('nunca llegan las cartas en mano de otros', () => {
    const st = game(5);
    start(st);
    for (let k = 0; k < 6 && st.phase === 'battle'; k++) {
      const p = st.battle!.turn;
      const c = view(st, p, no).can.play.find(isForce);
      if (c) go(st, p, { t: 'play', card: c }); else go(st, p, { t: 'pass' });
    }
    for (const me of st.seats) {
      const json = JSON.stringify(view(st, me, no));
      for (const q of st.seats) {
        if (q === me) continue;
        for (const c of st.hands[q]) expect(json).not.toContain(`"${c}"`);
      }
      expect(view(st, me, no).mine).toEqual(st.hands[me]);
    }
  });
  it('lo público (filas, fichas, cantidad de cartas) lo ven todos', () => {
    const st = game(3, [['6.0'], ['5.0', '4.0'], ['3.0']]);
    start(st);
    go(st, seat(st, 1), { t: 'play', card: '5.0' });
    const v = view(st, seat(st, 2), no);
    expect(v.battle!.rows[seat(st, 1)]).toEqual(['5.0']);
    expect(v.counts[seat(st, 1)]).toBe(1);
    expect(v.can.play).toEqual(['3.0']);
  });
});

describe('quién va ganando y vista previa', () => {
  const t = (rows: Record<string, CardId[]>, winter: Table['winter'] = null): Table => ({ seats: ['a', 'b', 'c'], favor: 'a', rows, winter });
  it('leader usa el mismo desempate que el final de la batalla', () => {
    expect(leader(t({ a: ['favor'], b: [], c: [] }))).toBe('a');
    // b y c empatan en 6: gana quien jugó menos cartas.
    expect(leader(t({ a: ['favor'], b: ['6.0'], c: ['3.0', '3.1'] }))).toBe('b');
    // Mismo total y misma cantidad: carta más alta.
    expect(leader(t({ a: ['favor'], b: ['4.0', '2.0'], c: ['5.0', '1.0'] }))).toBe('c');
  });
  it('preview suma la carta y dice quién quedaría ganando', () => {
    const p = preview(t({ a: ['favor', '5.0'], b: ['4.0'], c: [] }), 'b', '3.0');
    expect(p.totals).toEqual({ a: 6, b: 7, c: 0 });
    expect(p.leader).toBe('b');
    expect(p.ends).toBe(false);
  });
  it('preview con Winter baja a todos y con Fury duplica solo al que la juega', () => {
    const base = t({ a: ['favor', '10.0'], b: ['6.0', '5.0'], c: ['legend.0'] });
    expect(preview(base, 'c', 'winter.0').totals).toEqual({ a: 2, b: 2, c: 10 });
    expect(preview(base, 'b', 'fury.0').totals).toEqual({ a: 11, b: 22, c: 10 });
  });
  it('preview con Bait cambia la carta elegida por el Bait; Crows y Doves terminan la batalla', () => {
    const base = t({ a: ['favor'], b: ['6.0', '2.0'], c: ['5.0'] });
    expect(preview(base, 'b', 'bait.0', '6.0').totals.b).toBe(2);
    expect(preview(base, 'b', 'crows.0')).toMatchObject({ ends: true, leader: 'b' });
    expect(preview(base, 'b', 'doves.0')).toMatchObject({ ends: true, leader: null });
  });
  it('preview no toca la mesa original', () => {
    const base = t({ a: ['favor'], b: ['6.0'], c: [] });
    preview(base, 'b', '3.0');
    preview(base, 'c', 'winter.0');
    expect(base.rows.b).toEqual(['6.0']);
    expect(base.winter).toBeNull();
  });
});

describe('última carta jugada', () => {
  it('se guarda al jugar y todos la ven', () => {
    const st = game(3, [['5.0'], ['winter.0', '3.0'], ['2.0']]);
    start(st);
    expect(st.last).toBeNull();
    const p = st.battle!.turn;
    const card = st.hands[p][0];
    expect(go(st, p, { t: 'play', card })).toBe(true);
    expect(st.last).toEqual({ n: 1, by: p, card });
    for (const q of st.seats) expect(view(st, q, no).last).toEqual(st.last);
  });
});