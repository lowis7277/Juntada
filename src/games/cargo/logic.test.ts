import { describe, expect, it } from 'vitest';
import { DIFF_RANGE, REGRETS, SPECIES, SPECIES_BY_DEPTH } from './content';
import { act, create, difficulty, fishValue, freshDice, view, type Die, type State } from './logic';

const IDS = ['a', 'b', 'c'];

/** Juega el arranque del día: resuelve los dados de todos y tira el salvavidas. */
function settle(st: State) {
  for (let guard = 0; guard < 20 && (st.phase === 'muster' || st.phase === 'preserver'); guard++) {
    for (const id of st.order) {
      const m = st.p[id].muster;
      if (m?.stage === 'pick') act(st, id, { t: 'reroll', ids: [] });
      else if (m?.stage === 'keep') act(st, id, { t: 'keep', ids: m.rolled.slice(0, m.room) });
    }
    if (st.phase === 'preserver') act(st, st.thrower!, { t: 'throw', to: st.order.find((x) => x !== st.thrower)! });
  }
}
function setDice(st: State, id: string, vals: number[]) {
  st.p[id].dice = vals.map((v, i): Die => ({ id: 900 + i, k: 'p', v, fresh: true }));
}
/** Pone una criatura arriba de un cardumen. */
function putTop(st: State, shoal: number, sp: string, up = false) {
  const card = st.fish.length; st.fish.push(sp);
  st.sea[shoal].cards.push(card); st.sea[shoal].up = up;
  return card;
}

describe('contenido', () => {
  it('cada hondura tiene 39 criaturas y la dificultad cae en el rango de su tamaño', () => {
    for (const d of [1, 2, 3] as const) {
      const n = SPECIES_BY_DEPTH[d].reduce((s, id) => s + SPECIES[id].n, 0);
      expect(n).toBe(39);
      for (const id of SPECIES_BY_DEPTH[d]) {
        const s = SPECIES[id];
        if (s.diff === null) continue;
        const [lo, hi] = DIFF_RANGE[d][s.size];
        expect(s.diff, s.name).toBeGreaterThanOrEqual(lo);
        expect(s.diff, s.name).toBeLessThanOrEqual(hi);
      }
    }
  });
  it('hay culpas para 5 jugadores y pesan de 0 a 3', () => {
    expect(REGRETS.length).toBeGreaterThanOrEqual(50);
    REGRETS.forEach(([v]) => expect(v >= 0 && v <= 3).toBe(true));
  });
});

describe('armado', () => {
  it('arma 9 cardúmenes de 13 y todos arrancan en la orilla con 3 dados frescos', () => {
    const st = create(IDS);
    expect(st.sea).toHaveLength(9);
    st.sea.forEach((s) => expect(s.cards).toHaveLength(13));
    expect(st.regretDeck).toHaveLength(30);
    settle(st);
    expect(st.phase).toBe('action'); // el lunes se sale al mar sin declarar
    for (const id of IDS) {
      expect(st.p[id].at).toBe('sea');
      expect(st.p[id].depth).toBe(1);
      expect(freshDice(st.p[id])).toHaveLength(3);
    }
    expect(st.preserver).not.toBeNull();
  });
});

describe('pescar', () => {
  it('destapar, pagar con dados y llevárselo a la mano', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!;
    setDice(st, me, [2, 3, 6]);
    putTop(st, 0, '1-mero'); // dificultad 4
    expect(act(st, me, { t: 'fish', shoal: 0 })).toBe(true);
    expect(st.hook).not.toBeNull();
    expect(act(st, me, { t: 'pay', ids: [900] })).toBe(false); // 2 no alcanza
    expect(act(st, me, { t: 'pay', ids: [900, 901] })).toBe(true);
    expect(st.p[me].hand).toHaveLength(1);
    expect(freshDice(st.p[me]).map((d) => d.v)).toEqual([6]);
    expect(st.cur).not.toBe(me);
  });

  it('si no lo pagás, gastás un dado y robás de la resaca; queda destapado', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!;
    setDice(st, me, [1, 1]);
    putTop(st, 1, '1-mero');
    act(st, me, { t: 'fish', shoal: 1 });
    expect(act(st, me, { t: 'giveup', id: 900 })).toBe(true);
    expect(st.p[me].dinks).toHaveLength(1);
    expect(freshDice(st.p[me])).toHaveLength(1);
    expect(st.sea[1].up).toBe(true);
  });

  it('no se puede pescar más hondo que el bote, salvo bajando con un dado', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!;
    setDice(st, me, [5, 5]);
    expect(act(st, me, { t: 'fish', shoal: 3 })).toBe(false);
    expect(act(st, me, { t: 'sinker', id: 900 })).toBe(true);
    expect(st.p[me].depth).toBe(2);
    expect(act(st, me, { t: 'fish', shoal: 3 })).toBe(true);
  });

  it('vaciar un cardumen carga una culpa', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!;
    setDice(st, me, [6]);
    st.sea[0].cards = []; putTop(st, 0, '1-pejerrey');
    act(st, me, { t: 'fish', shoal: 0 });
    act(st, me, { t: 'pay', ids: [900] });
    expect(st.p[me].regrets).toHaveLength(1);
  });

  it('lo que pasa de largo deja volver a pescar o terminar el turno sin pasar', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!;
    putTop(st, 2, '1-ballena-flaca');
    expect(act(st, me, { t: 'fish', shoal: 2 })).toBe(true);
    expect(st.hook).toBeNull();
    expect(st.cur).toBe(me);
    expect(act(st, me, { t: 'stop' })).toBe(true);
    expect(st.p[me].passed).toBe(false);
    expect(st.cur).not.toBe(me);
  });

  it('la caña baja la dificultad y el salvavidas también', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!; const p = st.p[me];
    const card = putTop(st, 0, '1-mero', true);
    expect(difficulty(st, p, 0, card)).toBe(4);
    p.rods = [2]; p.rod = 2; // caña de altura: −1 a lo grande
    expect(difficulty(st, p, 0, card)).toBe(3);
    st.preserver = me;
    act(st, me, { t: 'fish', shoal: 0 });
    expect(act(st, me, { t: 'preserver' })).toBe(true);
    expect(view(st, me).hook!.need).toBe(1);
  });
});

describe('comer y usar', () => {
  it('comer sube el dado elegido y lo descarta de la bodega, también con algo enganchado', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!; const p = st.p[me];
    setDice(st, me, [1, 1]);
    const card = st.fish.length; st.fish.push('1-pulpito-colorado'); p.hand.push(card); // comer: sube 2
    putTop(st, 0, '1-mero');
    act(st, me, { t: 'fish', shoal: 0 });
    expect(act(st, me, { t: 'eat', card, die: 901 })).toBe(true);
    expect(p.dice.find((d) => d.id === 901)!.v).toBe(3);
    expect(p.hand).toHaveLength(0);
    expect(act(st, me, { t: 'pay', ids: [900, 901] })).toBe(true); // 1 + 3 = 4
  });

  it('las acciones de otro día no hacen nada', () => {
    const st = create(IDS); settle(st);
    expect(act(st, st.cur!, { t: 'pass', ti: 3 })).toBe(false);
    expect(act(st, st.cur!, { t: 'pass', ti: 0 })).toBe(true);
  });
});

describe('turnos y días', () => {
  it('al pasar se cobra premio; el último tiene dos turnos más y después cambia el día', () => {
    const st = create(IDS); settle(st);
    const [x, y, z] = [st.cur!, st.order[(st.order.indexOf(st.cur!) + 1) % 3], st.order[(st.order.indexOf(st.cur!) + 2) % 3]];
    act(st, x, { t: 'pass' });
    expect(st.p[x].rewards).toBe(1);
    act(st, y, { t: 'pass' });
    expect(st.cur).toBe(z);
    expect(st.lastTurns).toBe(2);
    act(st, z, { t: 'pass' });
    expect(st.day).toBe(1);
    expect(act(st, x, { t: 'reward', pick: 'dink' })).toBe(true);
    expect(st.p[x].dinks).toHaveLength(1);
  });

  it('el que estuvo en el muelle vuelve sí o sí a la orilla al día siguiente', () => {
    const st = create(IDS); settle(st);
    for (let i = 0; i < 3 && st.cur; i++) act(st, st.cur, { t: 'pass' });
    settle(st);
    expect(st.phase).toBe('declare');
    const d = st.order[st.first];
    act(st, d, { t: 'declare', where: 'port' });
    expect(st.p[d].at).toBe('port');
    for (let i = 0; i < 4 && st.phase === 'declare'; i++) act(st, view(st, d).declarer!, { t: 'declare', where: 'sea' });
    if (st.p[d].muster) act(st, d, st.p[d].muster!.stage === 'pick' ? { t: 'reroll', ids: [] } : { t: 'keep', ids: st.p[d].muster!.rolled.slice(0, st.p[d].muster!.room) });
    while (st.day === 1 && st.cur) act(st, st.cur, { t: 'pass' });
    settle(st);
    while (st.phase === 'declare') act(st, view(st, d).declarer!, { t: 'declare', where: 'sea' });
    expect(st.p[d].at).toBe('sea');
    expect(st.p[d].depth).toBe(1);
  });

  it('después del sábado termina la semana y hay resultado', () => {
    const st = create(IDS);
    for (let i = 0; i < 40 && !st.done; i++) {
      settle(st);
      while (st.phase === 'declare') act(st, view(st, 'a').declarer!, { t: 'declare', where: 'sea' });
      while (st.phase === 'action' && st.cur) act(st, st.cur, { t: 'pass' });
    }
    expect(st.done).toBe(true);
    expect(st.final).toHaveLength(3);
  });
});

describe('muelle', () => {
  function atPort() {
    const st = create(IDS); settle(st);
    const me = st.cur!; const p = st.p[me];
    p.at = 'port';
    return { st, me, p };
  }

  it('vender un engendro da plata y una culpa', () => {
    const { st, me, p } = atPort();
    const card = st.fish.length; st.fish.push('2-cuero-grande'); p.hand.push(card);
    const val = fishValue(p, '2-cuero-grande');
    act(st, me, { t: 'sell', cards: [card] });
    expect(p.bucks).toBe(val);
    expect(p.regrets).toHaveLength(1);
  });

  it('colgar en la pared y comprar en una tienda', () => {
    const { st, me, p } = atPort();
    const card = st.fish.length; st.fish.push('1-mero'); p.hand.push(card);
    expect(act(st, me, { t: 'mount', put: [[card, 2]] })).toBe(true);
    expect(p.wall[2]).toBe(card);
    st.cur = me; // vuelve a ser su turno
    p.bucks = 5;
    expect(act(st, me, { t: 'shop', shop: 'rod', tier: 1 })).toBe(true);
    expect(p.bucks).toBe(2);
    expect(p.pick!.cards).toHaveLength(3);
    expect(act(st, me, { t: 'pickKeep', cards: [p.pick!.cards[0]] })).toBe(true);
    expect(p.rods).toHaveLength(1);
  });
});

describe('secretos', () => {
  it('nadie ve la mano, las culpas ni lo que espió otro', () => {
    const st = create(IDS); settle(st);
    const me = st.cur!; const other = st.order.find((x) => x !== me)!;
    st.p[me].regrets.push(0, 1);
    st.p[me].hand.push(5);
    act(st, me, { t: 'worms', shoal: 0 });
    const mine = view(st, me); const theirs = view(st, other);
    expect(mine.me!.peek).not.toBeNull();
    expect(theirs.me!.peek).toBeNull();
    const json = JSON.stringify(theirs);
    const pub = theirs.players.find((x) => x.id === me)!;
    expect(pub.regretN).toBe(2);
    expect(pub.handN).toBe(1);
    expect(theirs.me!.regrets).toEqual([]);
    expect(json).not.toContain(st.fish[st.sea[0].cards[st.sea[0].cards.length - 1]]);
    // Los cardúmenes tapados solo muestran el tamaño.
    expect(theirs.sea[0].top).toEqual({ size: SPECIES[st.fish[st.sea[0].cards.at(-1)!]].size });
  });
});
