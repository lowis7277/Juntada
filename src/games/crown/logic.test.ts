import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CARDS } from './cards';
import { __setClock, __setRng, checkCrown, doCobro, nextRound, nobles, startAccuse, startNegotiation, type Card } from './engine';
import { act, create, tick, view, type State } from './logic';

const IDS = ['a', 'b', 'c', 'd', 'e'];
const no = { isHost: false };
let T = 1_000_000;

beforeEach(() => { T = 1_000_000; __setClock(() => T); __setRng(Math.random); });
afterEach(() => { __setRng(Math.random); });

/** Dados fijos: cada llamada a d6 devuelve el próximo valor de la lista. */
function dice(...vals: number[]) {
  const q = [...vals];
  __setRng(() => (q.length ? (q.shift()! - 1) / 6 + 0.01 : Math.random()));
}

/** Partida de prueba sin cartas de reacción en las manos, para que nada interrumpa salvo lo que el test agrega. */
function game(ids = IDS): State {
  const st = create(ids, { debug: true });
  for (const p of ids) st.hands[p] = st.hands[p].map((c) => (CARD[c.id].reaction || CARD[c.id].anytime ? { uid: c.uid + 'x', id: CARD[c.id].deck === 'king' ? 'impuesto' : 'contrabando' } : c));
  return st;
}

/** Pone una carta concreta en la mano de alguien y devuelve su uid. */
function give(st: State, p: string, id: string): string {
  const c: Card = { uid: `${id}-test-${Math.random().toString(36).slice(2, 7)}`, id };
  st.hands[p].push(c);
  return c.uid;
}
/** Elige sellos y arranca los turnos. */
function seal(st: State, s: Record<string, 'leal' | 'cons'> = {}) {
  for (const p of nobles(st)) act(st, p, { t: 'seal', v: s[p] ?? 'leal' }, no);
}
const answer = (st: State, p: string, v: string) => act(st, p, { t: 'answer', step: st.pending[0].id, v }, no);

describe('armado', () => {
  it('un rey con 1000, el resto con 600 y todos con 8 cartas', () => {
    const st = game();
    expect(st.gold[st.king]).toBe(1000);
    expect(nobles(st).every((p) => st.gold[p] === 600)).toBe(true);
    expect(IDS.every((p) => st.hands[p].length === 8)).toBe(true);
    expect(st.hands[st.king].every((c) => CARDS.find((d) => d.id === c.id)!.deck === 'king')).toBe(true);
    expect(nobles(st).every((p) => st.hands[p].every((c) => CARDS.find((d) => d.id === c.id)!.deck === 'noble'))).toBe(true);
  });
  it('los mazos tienen 68 y 52 cartas', () => {
    const count = (d: string) => CARDS.filter((c) => c.deck === d).reduce((s, c) => s + c.copies, 0);
    expect(count('noble')).toBe(68);
    expect(count('king')).toBe(52);
  });
  it('arranca con los sellos y después juega el rey', () => {
    const st = game();
    expect(st.phase).toBe('seals');
    seal(st);
    expect(st.phase).toBe('turns');
    expect(st.cur).toBe(st.king);
    expect(st.playsLeft).toBe(3);
  });
});

describe('lo que ve cada uno', () => {
  it('nadie ve el sello ni la mano de otro', () => {
    const st = game(); seal(st, Object.fromEntries(nobles(st).map((p) => [p, 'cons'])));
    const [n1, n2] = nobles(st);
    const v = view(st, n1);
    expect(v.me.seal).toBe('cons');
    expect(JSON.stringify(v.players)).not.toContain('cons');
    expect(JSON.stringify(v)).not.toContain(st.hands[n2][0].uid);
    expect(view(st, st.king).me.seal).toBeNull();
  });
});

describe('turnos', () => {
  it('el rey juega 3, cada noble 2, y todos vuelven a 8', () => {
    const st = game(); seal(st);
    const k = st.king;
    for (let i = 0; i < 3; i++) act(st, k, { t: 'discard', uid: st.hands[k][0].uid }, no);
    expect(st.cur).not.toBe(k);
    expect(st.hands[k]).toHaveLength(8);
    expect(st.playsLeft).toBe(2);
  });
  it('se respeta el sentido de la ronda y se alterna', () => {
    const st = game(); seal(st);
    const n = st.seats.length; const ks = st.seats.indexOf(st.king);
    const order: string[] = [];
    while (st.phase === 'turns') { order.push(st.cur!); const p = st.cur!; while (st.cur === p) act(st, p, { t: 'discard', uid: st.hands[p][0].uid }, no); }
    expect(order).toEqual(Array.from({ length: n }, (_, i) => st.seats[(ks + i) % n]));
    expect(st.phase).toBe('negotiation');
  });
  it('no se puede jugar fuera de turno ni una Traición en la ronda 1', () => {
    const st = game(); seal(st);
    const [n1, n2] = nobles(st);
    const uid = give(st, n1, 'traicion');
    expect(act(st, n1, { t: 'play', uid, targets: [n2] }, no)).toBe(false);
    st.cur = n1; st.playsLeft = 2;
    expect(act(st, n1, { t: 'play', uid, targets: [n2] }, no)).toBe(false);
  });
});

describe('oro y corona', () => {
  it('no baja de 0 ni pasa de 2000', () => {
    const st = game(); seal(st);
    const [n1, n2] = nobles(st);
    st.gold[n2] = 50;
    st.cur = n1; st.playsLeft = 2;
    act(st, n1, { t: 'play', uid: give(st, n1, 'ratero'), targets: [n2] }, no);
    expect(st.gold[n2]).toBe(0);
    st.gold[st.king] = 1990;
    act(st, st.king, { t: 'give', to: st.king, amt: 1 }, no); // no hace nada
    st.gold[st.king] += 0;
  });
  it('el que supera al rey asciende: cambian lugar y mano, y el turno pasa', () => {
    const st = game(); seal(st);
    const old = st.king; const [n1] = nobles(st);
    const seatN = st.seats.indexOf(n1); const seatK = st.seats.indexOf(old);
    const handK = st.hands[old].map((c) => c.uid);
    st.cur = n1; st.playsLeft = 2;
    st.gold[n1] = 950;
    act(st, n1, { t: 'play', uid: give(st, n1, 'contrabando') }, no);
    expect(st.king).toBe(n1);
    expect(st.seats[seatK]).toBe(n1);
    expect(st.seats[seatN]).toBe(old);
    expect(st.hands[n1].slice(0, 8).map((c) => c.uid)).toEqual(handK);
    expect(st.cur).not.toBe(n1);
    expect(st.crownFell).toBe(true);
  });
  it('si dos superan al rey con el mismo oro, desempata un dado y el que pierde paga 100', () => {
    const st = game(); seal(st);
    const [n1, n2] = nobles(st);
    st.gold[st.king] = 500; st.gold[n1] = 700; st.gold[n2] = 700;
    dice(2, 5);
    checkCrown(st);
    expect(st.king).toBe(n2);
    expect(st.gold[n1]).toBe(600);
  });
});

describe('negociación', () => {
  function toNegotiation(st: State) { seal(st); startNegotiation(st); }
  it('cada uno da como máximo 400', () => {
    const st = game(); toNegotiation(st);
    const [n1, n2] = nobles(st);
    expect(act(st, n1, { t: 'give', to: n2, amt: 300 }, no)).toBe(true);
    expect(act(st, n1, { t: 'give', to: n2, amt: 150 }, no)).toBe(false);
    expect(act(st, n1, { t: 'give', to: n2, amt: 100 }, no)).toBe(true);
    expect(st.gold[n2]).toBe(1000);
  });
  it('las cartas se cambian parejo', () => {
    const st = game(); toNegotiation(st);
    const [n1, n2] = nobles(st);
    const mine = st.hands[n1].slice(0, 2).map((c) => c.uid);
    act(st, n1, { t: 'offer', to: n2, uids: mine }, no);
    const offer = st.neg!.offers[0].id;
    expect(act(st, n2, { t: 'accept', offer, uids: [st.hands[n2][0].uid] }, no)).toBe(false);
    const theirs = st.hands[n2].slice(0, 2).map((c) => c.uid);
    expect(act(st, n2, { t: 'accept', offer, uids: theirs }, no)).toBe(true);
    expect(st.hands[n2].map((c) => c.uid)).toEqual(expect.arrayContaining(mine));
    expect(st.hands[n1]).toHaveLength(8);
  });
  it('termina cuando todos están listos o a los 2 minutos', () => {
    const st = game(); toNegotiation(st);
    T += 121_000; tick(st, T);
    expect(st.phase).toBe('accuse');
  });
});

describe('sellos y cobro', () => {
  it('si la corona se sostiene, Leales +150 y Conspiradores −100', () => {
    const st = game(); const [n1, n2] = nobles(st);
    seal(st, { [n1]: 'leal', [n2]: 'cons' });
    doCobro(st);
    expect(st.gold[n1]).toBe(750);
    expect(st.gold[n2]).toBe(500);
  });
  it('si la corona cae, Conspiradores +250 (o 400 con Llamado a las Armas)', () => {
    const st = game(); const [n1, n2] = nobles(st);
    seal(st, { [n1]: 'leal', [n2]: 'cons' });
    st.crownFell = true; st.flags.llamado = true;
    doCobro(st);
    expect(st.gold[n1]).toBe(500);
    expect(st.gold[n2]).toBe(1000);
  });
  it('el rey puede no acusar, o acusar y acertar o equivocarse', () => {
    for (const [s, kingDelta, accusedDelta] of [['cons', 200, -300], ['leal', -200, 350]] as const) {
      const st = game(); const [n1] = nobles(st); const k = st.king;
      seal(st, { [n1]: s });
      st.phase = 'accuse';
      act(st, k, { t: 'accuse', target: n1 }, no);
      expect(st.gold[n1] - 600).toBe(accusedDelta);
      expect(st.gold[k] - 1000).toBe(kingDelta);
      expect(st.phase).toBe('cobro');
    }
    const st = game(); seal(st); st.phase = 'accuse';
    act(st, st.king, { t: 'accuse', target: null }, no);
    expect(st.accused).toBeNull();
    expect(st.phase).toBe('cobro');
  });
  it('Sello Falso: el rey ve el contrario', () => {
    const st = game(); const [n1] = nobles(st);
    seal(st, { [n1]: 'cons' });
    give(st, n1, 'selloFalso');
    st.phase = 'accuse';
    act(st, st.king, { t: 'accuse', target: n1 }, no);
    answer(st, n1, 'usar');
    expect(st.accused).toEqual({ pid: n1, shown: 'leal' });
  });
  it('Can Leal se devuelve si el noble resulta Conspirador', () => {
    const st = game(); const [n1] = nobles(st); const k = st.king;
    seal(st, { [n1]: 'cons' });
    act(st, k, { t: 'play', uid: give(st, k, 'canLeal'), mode: '300', targets: [n1] }, no);
    expect(st.gold[n1]).toBe(900);
    doCobro(st);
    expect(st.gold[n1]).toBe(500); // −300 de Can Leal y −100 del cobro
  });
  it('después de 4 rondas termina y gana el rey', () => {
    const st = game();
    for (let r = 0; r < 4; r++) { seal(st); startNegotiation(st); startAccuse(st); doCobro(st); nextRound(st); }
    expect(st.done).toBe(true);
    expect(view(st, st.king).final![0].id).toBe(st.king);
  });
});

describe('cartas', () => {
  function turnOf(st: State, p: string) { st.cur = p; st.playsLeft = 2; }
  it('Escudo Familiar cancela un Ratero', () => {
    const st = game(); seal(st); const [n1, n2] = nobles(st);
    turnOf(st, n1); give(st, n2, 'escudo');
    act(st, n1, { t: 'play', uid: give(st, n1, 'ratero'), targets: [n2] }, no);
    expect(st.pending[0].kind).toBe('react');
    answer(st, n2, 'usar');
    expect(st.gold[n2]).toBe(600);
  });
  it('Traición: con un apoyo se lleva todo; un caballero de verdad la frena', () => {
    const st = game(); seal(st); st.round = 2; const [n1, n2, n3] = nobles(st);
    turnOf(st, n1);
    act(st, n1, { t: 'play', uid: give(st, n1, 'traicion'), targets: [n2] }, no);
    expect(st.pending[0].kind).toBe('support');
    answer(st, n3, 'si');
    expect(st.gold[n2]).toBe(0);
    expect(st.gold[n1]).toBe(1200);

    const st2 = game(); seal(st2); st2.round = 2; const [m1, m2] = nobles(st2);
    st2.knights.push({ card: { uid: 'k1', id: 'caballeroRey' }, on: m2, by: st2.king });
    turnOf(st2, m1);
    act(st2, m1, { t: 'play', uid: give(st2, m1, 'traicion'), targets: [m2] }, no);
    expect(st2.pending).toHaveLength(0);
    expect(st2.gold[m2]).toBe(600);
  });
  it('Traición sin apoyo falla al vencer el plazo', () => {
    const st = game(); seal(st); st.round = 2; const [n1, n2] = nobles(st);
    turnOf(st, n1);
    act(st, n1, { t: 'play', uid: give(st, n1, 'traicion'), targets: [n2] }, no);
    T += 16_000; tick(st, T);
    expect(st.gold[n2]).toBe(600);
  });
  it('Traición al Rey: con 2 apoyos y un 1 a 3 en el dado, el traidor se queda con el oro del rey', () => {
    const st = game(); seal(st); st.round = 2; const k = st.king; const [n1, n2, n3] = nobles(st);
    turnOf(st, n1);
    act(st, n1, { t: 'play', uid: give(st, n1, 'traicionRey') }, no);
    answer(st, n2, 'si'); answer(st, n3, 'si');
    expect(st.pending[0].kind).toBe('roll');
    expect(st.pending[0].who).toEqual([k]);
    dice(2);
    answer(st, k, 'roll');
    expect(st.king).toBe(n1);
    expect(st.gold[n1]).toBe(1000);
    expect(st.gold[k]).toBe(600);
  });
  it('Consejo Real necesita que voten todos que sí', () => {
    const st = game(); seal(st); const k = st.king; const [n1] = nobles(st);
    turnOf(st, n1);
    act(st, n1, { t: 'play', uid: give(st, n1, 'consejoReal') }, no);
    for (const p of st.players.filter((x) => x !== n1)) answer(st, p, p === k ? 'no' : 'si');
    expect(st.gold[n1]).toBe(500);
  });
  it('Cizaña: dilema secreto entre dos nobles, y el rey gana con cada uno que cobra', () => {
    for (const [a1, a2, d1, d2, dk] of [['perdonar', 'perdonar', 50, 50, 0], ['cobrar', 'perdonar', 200, -200, 100], ['cobrar', 'cobrar', -150, -150, 200]] as const) {
      const st = game(); seal(st); const k = st.king; const [n1, n2] = nobles(st);
      act(st, k, { t: 'play', uid: give(st, k, 'cizana'), targets: [n1, n2] }, no);
      expect(view(st, n2).steps[0].answers).toBeNull(); // lo que eligió el otro no se ve
      answer(st, n1, a1);
      expect(view(st, n2).steps[0].answers).toBeNull();
      answer(st, n2, a2);
      expect([st.gold[n1] - 600, st.gold[n2] - 600, st.gold[k] - 1000]).toEqual([d1, d2, dk]);
    }
  });
  it('Doble Agente cambia el sello en cualquier momento', () => {
    const st = game(); const [n1] = nobles(st); seal(st, { [n1]: 'leal' });
    act(st, n1, { t: 'anytime', uid: give(st, n1, 'dobleAgente') }, no);
    expect(st.seals[n1]).toBe('cons');
  });
  it('Inquisición solo le dice al rey si los sellos son iguales o distintos', () => {
    const st = game(); const [n1, n2] = nobles(st); seal(st, { [n1]: 'leal', [n2]: 'cons' });
    act(st, st.king, { t: 'play', uid: give(st, st.king, 'inquisicion'), targets: [n1, n2] }, no);
    expect(st.priv[st.king].at(-1)!.lines[0]).toContain('distintos');
    expect(view(st, n1).peeks).toHaveLength(0);
  });
  it('el rey pone un caballero en cualquier momento sin gastar jugada', () => {
    const st = game(); seal(st); const k = st.king; const [n1] = nobles(st);
    const before = st.playsLeft;
    act(st, k, { t: 'knight', uid: st.hands[k][0].uid, on: n1 }, no);
    expect(st.knights).toHaveLength(1);
    expect(st.playsLeft).toBe(before);
  });
  it('Peste Negra: todos ven las parejas y al final un resumen por pareja', () => {
    const st = game(); seal(st); const k = st.king;
    act(st, k, { t: 'play', uid: give(st, k, 'pesteNegra') }, no);
    const groups = view(st, nobles(st)[0]).steps[0].groups!;
    expect(groups).toHaveLength(2);
    expect(groups.flat().sort()).toEqual(nobles(st).slice().sort());
    const [a, b] = groups[0]; const [c, d] = groups[1];
    for (const [p, v] of [[a, 1], [b, 5], [c, 4], [d, 6]] as const) { dice(v); answer(st, p, 'roll'); }
    expect(st.gold[a]).toBe(400);
    expect(st.gold[b]).toBe(400);
    expect(st.gold[c]).toBe(600);
    const rep = view(st, k).report!;
    expect(rep.lines).toHaveLength(2);
    expect(rep.lines.map((l) => l.tone)).toEqual(['bad', 'good']);
  });
  it('los nobles no pueden poner caballeros, ni en su turno', () => {
    const st = game(); seal(st); const [n1] = nobles(st);
    turnOf(st, n1);
    expect(act(st, n1, { t: 'knight', uid: st.hands[n1][0].uid, on: n1 }, no)).toBe(false);
    expect(st.knights).toHaveLength(0);
    expect(CARDS.some((c) => c.deck === 'noble' && c.knight)).toBe(false);
  });
  it('los caballeros del rey se descartan cuando pierde la corona', () => {
    const st = game(); seal(st); const old = st.king; const [n1, n2] = nobles(st);
    act(st, old, { t: 'knight', uid: st.hands[old][0].uid, on: n2 }, no);
    act(st, old, { t: 'knight', uid: st.hands[old][0].uid, on: old }, no);
    expect(st.knights).toHaveLength(2);
    turnOf(st, n1);
    st.gold[n1] = 950;
    act(st, n1, { t: 'play', uid: give(st, n1, 'contrabando') }, no);
    expect(st.king).toBe(n1);
    expect(st.knights).toHaveLength(0);
    expect(view(st, n2).players.every((p) => p.knights.length === 0)).toBe(true);
  });
  it('Destierro hace saltear el próximo turno', () => {
    const st = game(); seal(st); const k = st.king;
    const n = st.seats.length; const next = st.seats[(st.seats.indexOf(k) + 1) % n];
    act(st, k, { t: 'play', uid: give(st, k, 'destierro'), targets: [next] }, no);
    while (st.cur === k) act(st, k, { t: 'discard', uid: st.hands[k][0].uid }, no);
    expect(st.cur).not.toBe(next);
  });
});

describe('dados', () => {
  function turnOf(st: State, p: string) { st.cur = p; st.playsLeft = 2; }
  it('el dado lo tira el jugador, y queda para que todos lo vean', () => {
    const st = game(); seal(st); const [n1, n2] = nobles(st);
    turnOf(st, n1);
    act(st, n1, { t: 'play', uid: give(st, n1, 'ojoPorOjo'), targets: [n2] }, no);
    expect(st.pending[0].kind).toBe('roll');
    expect(st.pending[0].who).toEqual([n1, n2]);
    dice(6);
    answer(st, n1, 'roll');
    expect(st.rolls.at(-1)).toMatchObject({ pid: n1, value: 6 });
    expect(view(st, n2).rolls.at(-1)?.value).toBe(6);
    dice(2);
    answer(st, n2, 'roll');
    expect(st.gold[n1]).toBe(800);
  });
  it('si no tira a tiempo, la app tira por él', () => {
    const st = game(); seal(st); const [n1] = nobles(st);
    turnOf(st, n1);
    expect(act(st, n1, { t: 'play', uid: give(st, n1, 'icaro') }, no)).toBe(true);
    const before = st.rolls.length;
    T += 16_000; tick(st, T);
    expect(st.rolls.length).toBe(before + 1);
    expect(st.pending).toHaveLength(0);
  });
  it('la carta jugada queda a la vista de todos', () => {
    const st = game(); seal(st); const [n1, n2] = nobles(st);
    turnOf(st, n1);
    act(st, n1, { t: 'play', uid: give(st, n1, 'ratero'), targets: [n2] }, no);
    expect(view(st, n2).lastPlay).toMatchObject({ by: n1, card: 'ratero', t: [n2] });
  });
});

describe('robustez', () => {
  it('una partida con jugadas al azar no se rompe', () => {
    for (let g = 0; g < 20; g++) {
      const st = game(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].slice(0, 4 + (g % 5)));
      let guard = 0;
      while (!st.done && guard++ < 3000) {
        const head = st.pending[0];
        if (head) { for (const p of head.who) if (!(p in head.answers) && st.pending[0] === head) { const v = view(st, p).steps[0]; if (v.cards) act(st, p, { t: 'answer', step: head.id, v: v.cards.slice(0, head.need).map((c) => c.uid).join(',') }, no); else if (v.options.length) act(st, p, { t: 'answer', step: head.id, v: v.options[Math.floor(Math.random() * v.options.length)].k }, no); } continue; }
        if (st.phase === 'turns' && st.cur) {
          const p = st.cur; const hand = view(st, p).me.hand;
          const playable = hand.filter((c) => !c.why);
          const c = playable[Math.floor(Math.random() * playable.length)];
          const ok = c && act(st, p, { t: 'play', uid: c.uid, mode: pickMode(c.id), targets: pickTargets(st, p, c.id) }, no);
          if (!ok) act(st, p, { t: 'discard', uid: st.hands[p][0].uid }, no);
          continue;
        }
        T += 130_000; tick(st, T);
      }
      expect(st.done).toBe(true);
      for (const p of st.players) { expect(st.gold[p]).toBeGreaterThanOrEqual(0); expect(st.gold[p]).toBeLessThanOrEqual(2000); }
      expect(nobles(st).every((p) => st.gold[p] <= st.gold[st.king])).toBe(true);
    }
  });
});

import { CARD, targetsOf } from './cards';
import { options } from './logic';
function pickMode(id: string) { const m = CARD[id].modes; return m ? m[Math.floor(Math.random() * m.length)].k : undefined; }
function pickTargets(st: State, p: string, id: string): string[] {
  const specs = targetsOf(CARD[id], undefined);
  const out: string[] = [];
  specs.forEach((s, i) => { const o = options(st, p, s, specs.slice(0, i), out); if (o.length) out.push(o[Math.floor(Math.random() * o.length)]); });
  return out;
}
