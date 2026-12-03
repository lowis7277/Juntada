// Four Souls: Four Souls+ (fsp). Personajes, objetos iniciales, loot, monstruos y tesoros.
// Textos en docs/four-souls-expansiones.md.
import { def } from './cards';
import { ABIL, FX, L, P_, T, addRoll, by3, dmgPick, modes, nums, one, pick1, players, rolls, rollFx, setRoll, shield, steal, stealRandomLoot, table, type Out } from './effects';
import { active, allMons, draw, findMon, inCombat, left, log, monHp, monLeft, newMon, nm, order, rshuffle, type Card, type DeckK, type State } from './engine';
import { ask, cancelAllAndEnd, cardOpt, gain, gainSoul, H, job, now_, onPlace, roll, textOpt } from './flow';
import { addRoll2 } from './exp_gb';
import { dmgEachMon, dmgEachPlayer, healMon, hook, myTurn, pickDmg, right, trinket } from './exp_lib';
import type { PlayerId } from '../../core/types';

const self = (s: { m?: unknown }, m: unknown) => s.m === m;
const D1 = (_st: State, p: PlayerId) => [job('dmg', p, { to: `p:${p}`, n: 1 })];

// ---------- personajes y objetos iniciales ----------
ABIL['c/bag-o-trash'] = [
  { label: '3¢: un loot más', cents: 3, res: (st, j) => { st.P[j.p].plays++; log(st, `${nm(j.p)} puede jugar un loot más.`); } },
  { label: '4¢: loot 1', cents: 4, res: (st, j) => now_(st, job('loot', j.p, { n: 1 })) },
  { label: '6¢: 1 de daño', cents: 6, ...dmgPick(1) },
];
hook('c/dark-arts', {
  on: {
    roll: (_st, s, e) => (e.v === 6 ? [job('gain', s.own!, { n: 2 })] : []),
    pdie: (_st, s, e) => (e.p !== s.own ? [job('loot', s.own!, { n: 1 })] : []),
  },
});
ABIL['c/infestation'] = [{ label: 'Loot 2 y descartar 1', tap: true, res: (st, j) => now_(st, job('loot', j.p, { n: 2 }), job('discardLoot', j.p, { n: 1 })) }];
hook('c/gimpy', {
  on: {
    hurt: (_st, s, e) => (e.p !== s.own ? [] : [job('choose', s.own!, {
      title: 'Gimpy: elegí uno',
      opts: [
        { label: 'Ganar 2¢', jobs: [job('gain', s.own!, { n: 2 })] },
        { label: 'Loot 1 y descartar 1', jobs: [job('loot', s.own!, { n: 1 }), job('discardLoot', s.own!, { n: 1 })] },
        { label: '+2 de ataque este turno', jobs: [job('tAtkUp', s.own!, { n: 2 })] },
      ],
    })]),
  },
});

// ---------- loot ----------
trinket('l/aaa-battery', 'l/tape-worm', 'l/the-left-hand');
addRoll2('aaa', (st, p, v) => { if (v >= 4) now_(st, job('recharge', p, { src: 'l/aaa-battery' })); });
hook('l/aaa-battery', { on: { end: (_st, s, e) => (e.p === s.own ? [job('fxRoll2', s.own!, { why: 'AAA Battery', t: 'aaa', keep: true })] : []) } });
FX['l/ansuz'] = { res: (st, j) => now_(st, job('pickDeckDo', j.p, { title: 'Ansuz: ¿qué mazo ordenás?', then: 'reorder', x: { n: 4 } })) };
FX['l/black-rune'] = {
  res: rollFx('Black Rune', by3(
    (st, p) => dmgEachMon(st, p, 1, 'l/black-rune'),
    (_st, p) => [job('pickReroll', p)],
    (_st, p) => [job('discardHand', p), job('loot', p, { n: 3 })],
  )),
};
FX['l/card'] = { pick: ABIL['t/placebo'][0].pick, res: ABIL['t/placebo'][0].res };
FX['l/get-out-of-jail-card'] = { res: (st, j) => { st.turn.f.jail = j.p; log(st, 'Hasta el final del turno, los demás no pueden jugar loot ni activar objetos.'); } };
FX['l/gold-key'] = { res: (st) => { st.turn.f.goldKey = true; log(st, `${nm(active(st))} puede atacar al mazo de monstruos todas las veces que quiera este turno.`); } };
FX['l/perthro'] = { res: (st, j) => now_(st, job('pickReroll', j.p)) };
hook('l/tape-worm', { on: { atkroll: (_st, s, e) => (e.p === s.own && !e.hit ? [pickDmg(s.own!, 1, 'l/tape-worm', 'otherPlayer')] : []) } });
hook('l/the-left-hand', { on: { pdie: (_st, s, e) => (e.p !== s.own ? [job('recharge', s.own!, { src: 'l/the-left-hand', may: true })] : []) } });

// ---------- monstruos: eventos ----------
addRoll2('angelRoom', (st, p, v) => now_(st, ...(v === 1 ? T(2)(st, p) : v <= 3 ? T(1)(st, p) : L(2)(st, p))));
hook('m/angel-room', { on: { event: (_st, _s, e) => [job('fxRoll2', e.a, { why: 'Angel Room', t: 'angelRoom', card: e.card })] } });
addRoll2('spikedChest', (st, p, v) => now_(st, ...D1(st, p), ...(v <= 2 ? [] : v <= 4 ? L(1)(st, p) : T(1)(st, p))));
hook('m/spiked-chest', { on: { event: (_st, _s, e) => [job('fxRoll2', e.a, { why: 'Spiked Chest', t: 'spikedChest', card: e.card })] } });
hook('m/head-trauma', { on: { event: (_st, _s, e) => [job('discardLoot', e.a, { n: 2 }), job('discardCard', e.a, { card: e.card })] } });
hook('m/holy-chest', { on: { event: (_st, _s, e) => [job('holyChest', e.a, { card: e.card })] } });
H.holyChest = (st, j) => {
  j.d.hold = true;
  if (j.roll == null) { roll(st, j, 'Holy Chest'); return; }
  const c: Card = j.d.card;
  if (j.roll <= 2) { shield(st, `p:${j.p}`, 2); H.extraAttack(st, j); }
  else if (j.roll <= 5) gain(st, j.p, 7);
  else { log(st, 'Holy Chest se vuelve un alma.', c.id); gainSoul(st, j.p, { uid: c.uid, id: c.id, v: 1 }); return; }
  now_(st, job('discardCard', j.p, { card: c }));
};
hook('m/boss-rush', { on: { event: (_st, _s, e) => [job('bossRush', e.a), job('discardCard', e.a, { card: e.card })] } });
H.bossRush = (st, j) => {
  if (!j.d.found) {
    const found: Card[] = [];
    const rest: Card[] = [];
    for (let n = st.decks.monster.length; n > 0 && found.length < 2; n--) {
      const c = draw(st, 'monster');
      if (!c) break;
      (def(c.id).kind === 'monster' && def(c.id).souls ? found : rest).push(c);
    }
    st.disc.monster.push(...rest);
    j.d.found = found;
    log(st, found.length ? `Boss Rush!: salen ${found.map((c) => def(c.id).name).join(' y ')}.` : 'Boss Rush!: no sale ningún jefe.');
    if (found.length) st.turn.atk++;
  }
  const found: Card[] = j.d.found;
  const c = found[0];
  if (!c) return;
  const slots = st.mons.map((_, i) => i).filter((i) => !st.mons[i].some((m) => inCombat(st, m)) && !st.mons[i].some((m) => def(m.id).indom));
  if (slots.length > 1 && !j.ans) { ask(st, j, { title: `¿Dónde ponés a ${def(c.id).name}?`, show: [c.id], opts: slots.map((i) => textOpt(String(i), `Espacio ${i + 1}`)), min: 1, max: 1, pub: `${nm(j.p)} elige un espacio` }); return; }
  const s = j.ans ? Number(j.ans[0]) : slots[0] ?? 0;
  delete j.ans;
  found.shift();
  const m = newMon(c);
  st.mons[s].push(m);
  now_(st, ...onPlace(st, m), ...(found.length ? [j] : []));
};

// ---------- monstruos ----------
const grow = (n: number, extra: boolean) => (_st: State, _s: unknown, e: { a: PlayerId }) => [job('expand', e.a, { n }), ...(extra ? [job('extraAttack', e.a)] : [])];
hook('m/blastocyst', { on: { died: grow(2, true) } });
hook('m/holy-mulligan', { on: { died: grow(2, true) } });
hook('m/swarmer', { on: { died: grow(2, false) } });
hook('m/bony', { on: { atkroll: (st, s, e) => { if (self(s, e.m) && e.v === 1) { st.P[e.p].tAtk += 2; log(st, `${nm(e.p)} gana +2 de ataque hasta el final del turno.`, 'm/bony'); } } } });
hook('m/brain', { on: { atkroll: (_st, s, e) => (self(s, e.m) && e.v === 6 ? [job('dmg', e.p, { to: `p:${e.p}`, n: 1, src: 'm/brain' })] : []) } });
hook('m/flaming-hopper', { combat: (_st, s, e) => (self(s, e.m) && e.v === 6 ? { immune: true } : undefined) });
hook('m/curse-of-impulse', {
  on: {
    end: (st, s, e) => {
      if (e.p !== s.own) return;
      const P = st.P[s.own!];
      for (const it of P.items) it.charged = false;
      P.charOn = false;
      log(st, `Curse of Impulse: se desactivan los objetos y el personaje de ${nm(s.own!)}.`, 'm/curse-of-impulse');
    },
  },
});
hook('m/cursed-globin', { on: { roll: (st, _s, e) => { if (e.v === 3) for (const { m } of allMons(st)) healMon(st, m, 2); } } });
hook('m/cursed-tumor', { on: { roll: (_st, _s, e) => (e.v === 4 ? [job('dmg', e.p, { to: `p:${e.p}`, n: 1, src: 'm/cursed-tumor' })] : []) } });
addRoll2('dingle', (st, p, v) => now_(st, ...(v <= 2 || v >= 5 ? D1(st, p) : dmgEachPlayer(st, p, 1, 'm/dingle'))));
hook('m/dingle', { on: { mhurt: (st, s, e) => (self(s, e.m) && e.by === active(st) ? [job('fxRoll2', e.by, { why: 'Dingle', t: 'dingle', keep: true })] : []) } });
hook('m/globin', { on: { mhurt: (st, s, e) => (self(s, e.m) && monLeft(e.m, st) === 1 ? [job('globin', active(st), { mon: e.m.uid })] : []) } });
H.globin = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Globin'); return; }
  if (j.roll <= 4) now_(st, ...D1(st, j.p));
  else { const f = findMon(st, j.d.mon); if (f) healMon(st, f.m, 2); }
};
hook('m/headless-horseman', {
  on: {
    preMDie: (st, s, e) => {
      if (!self(s, e.m)) return;
      const m = e.m;
      m.f ??= {}; m.f.t ??= {};
      if (m.f.t.hh) return;
      m.f.t.hh = true;
      e.saved = true;
      m.dmg = Math.max(0, monHp(m, st) - 2);
      m.tEv++; m.tAtk--;
      log(st, 'Headless Horseman no muere: se cura 2, +1 de evasión y −1 de ataque.', m.id);
    },
  },
});
hook('m/holy-bony', { on: { roll: (_st, _s, e) => (e.v === 6 ? [job('pickDeckDo', e.p, { title: 'Holy Bony: ¿ordenás las 3 de arriba de un mazo?', then: 'reorder', x: { n: 3 }, may: true })] : []) } });
hook('m/isaac', { on: { mhurt: (st, s, e) => (self(s, e.m) ? [job('pickPlayerDo', active(st), { title: 'Isaac!: ¿a quién le hacés 1 de daño?', alive: true, then: [job('dmg', active(st), { to: 'p:$', n: 1, src: 'm/isaac' })] })] : []) } });
addRoll2('monstro2', (st, p, v) => { const q = v <= 3 ? right(st, p) : left(st, p); now_(st, job('dmg', p, { to: `p:${q}`, n: 1, src: 'm/monstro-ii' })); });
hook('m/monstro-ii', { on: { mcombat: (st, s, e) => (self(s, e.m) ? [job('fxRoll2', active(st), { why: 'Monstro II', t: 'monstro2', keep: true })] : []) } });
hook('m/roundy', { on: { mcombat: (st, s, e) => (self(s, e.m) ? dmgEachMon(st, active(st), 1, 'm/roundy', e.m) : []) } });
hook('m/sucker', { on: { died: (st, _s, e) => dmgEachPlayer(st, e.a, 1, 'm/sucker') } });
hook('m/the-fallen', { on: { died: (_st, _s, e) => [job('reorder', e.a, { deck: 'monster', n: 5 })] } });
hook('m/tumor', { on: { mhurt: (st, s, e) => (self(s, e.m) ? dmgEachPlayer(st, active(st), 1, 'm/tumor', [active(st)]) : []) } });

// ---------- tesoros ----------
ABIL['t/20-20'] = [{
  label: 'Sumar a una tirada de ataque', tap: true,
  pick: (st, _p, picks) => {
    if (!picks.length) return one('¿A qué tirada de ataque?', rolls(st, (r) => !!r.atk));
    if (picks.length === 1) return one('¿Cuánto le sumás?', nums(1, 2));
    return null;
  },
  res: (st, j) => addRoll(st, j.d.picks[0], Number(j.d.picks[1])),
}];
ABIL['t/athame'] = [{ label: 'Que descarte 2 loot', discard: 1, pick: pick1((st, p) => one('¿Quién descarta 2 loot?', players(st, (q) => q !== p && st.P[q].hand.length > 0))), res: (st, j) => now_(st, job('discardLoot', P_(j.d.picks[0]), { n: 2 })) }];
ABIL['t/black-candle'] = [{ label: 'Revelar 6 monstruos', tap: true, res: (st, j) => now_(st, job('blackCandle', j.p)) }];
H.blackCandle = (st, j) => {
  if (!j.d.top) {
    const top = st.decks.monster.splice(0, 6);
    j.d.top = top;
    log(st, `Black Candle revela: ${top.map((c) => def(c.id).name).join(', ') || 'nada'}.`, 't/black-candle');
  }
  const top: Card[] = j.d.top;
  const curse = top.find((c) => def(c.id).kind === 'curse');
  if (curse) { j.d.top = top.filter((c) => c !== curse); now_(st, job('giveCurse', j.p, { card: curse }), j); return; }
  st.decks.monster.push(...rshuffle(top));
};
hook('t/cursed-eye', {
  combat: (_st, s, e) => (e.p === s.own && e.v === 6 ? { dmg: 3 } : undefined),
  on: { atkroll: (st, s, e) => { if (e.p === s.own && e.v === 1) { log(st, 'Cursed Eye: sacó un 1, termina el turno.', 't/cursed-eye'); cancelAllAndEnd(st); } } },
});
ABIL['t/distant-admiration'] = [{
  label: 'Que te den un loot', tap: true,
  pick: pick1((st, p) => one('¿Quién te da un loot?', players(st, (q) => q !== p && st.P[q].hand.length > 0), 'Te da uno al azar y podés jugar un loot más.')),
  res: (st, j) => { stealRandomLoot(st, j.p, P_(j.d.picks[0])); st.P[j.p].plays++; },
}];
ABIL['t/divorce-papers'] = [{
  label: 'La mitad de todo', tap: true, destroy: true,
  pick: pick1((st, p) => one('¿Con quién te divorciás?', players(st, (q) => q !== p))),
  res: (st, j) => {
    const q = P_(j.d.picks[0]);
    const Q = st.P[q];
    const n = Math.floor(Q.cents / 2);
    Q.cents -= n; st.P[j.p].cents += n;
    for (let i = Math.floor(Q.hand.length / 2); i > 0; i--) stealRandomLoot(st, j.p, q);
    log(st, `${nm(q)} le da la mitad de su plata y de su loot a ${nm(j.p)}.`, 't/divorce-papers');
    now_(st, job('giveItemTo', q, { to: j.p }));
  },
}];
/** Un jugador elige uno de sus objetos (no eternos) y se lo da a otro. */
H.giveItemTo = (st, j) => {
  const opts = st.P[j.p].items.filter((it) => !it.eternal).map((it) => ({ ...cardOpt(it), k: `i:${it.uid}` }));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: `¿Qué objeto le das a ${nm(j.d.to)}?`, opts, min: 1, max: 1, pub: `${nm(j.p)} elige un objeto` }); return; }
  steal(st, j.d.to, j.ans[0]);
};
hook('t/euthanasia', {
  on: {
    atkroll: (st, s, e) => {
      if (e.p !== s.own) return [];
      const t = st.P[e.p].t;
      const same = t.euth === e.v;
      t.euth = e.v;
      return same && e.m ? [job('kill', e.p, { to: `m:${e.m.uid}` })] : [];
    },
  },
});
ABIL['t/forget-me-now'] = [{ label: 'Cada uno pierde un alma', tap: true, destroy: true, res: (st) => now_(st, ...order(st).map((q) => job('loseSoul', q))) }];
hook('t/game-breaking-bug', { on: { roll: (st, s, e) => (e.v === 1 && st.P[e.p].items.some((it) => !it.eternal) ? [job('pickReroll', s.own!, { of: e.p, may: true, title: `Game Breaking Bug: ¿re-roleás un objeto de ${nm(e.p)}?` })] : []) } });
ABIL['t/head-of-krampus'] = [{ label: 'Tirar', tap: true, res: rollFx('Head of Krampus', table(...Array(3).fill((st: State, p: PlayerId) => dmgEachPlayer(st, p, 1, 't/head-of-krampus')) as Out[], ...Array(3).fill((st: State, p: PlayerId) => dmgEachMon(st, p, 1, 't/head-of-krampus')) as Out[])) }];
hook('t/head-of-the-keeper', {
  on: {
    mhurt: (_st, s, e) => (e.by === s.own ? [job('gain', s.own!, { n: 1 })] : []),
    hurt: (_st, s, e) => (e.by === s.own && e.p !== s.own ? [job('gain', s.own!, { n: 1 })] : []),
    mdie: (_st, s, e) => ((e.by ?? e.a) === s.own ? [job('gain', s.own!, { n: 2 })] : []),
    pdie: (_st, s, e) => (e.by === s.own && e.p !== s.own ? [job('gain', s.own!, { n: 2 })] : []),
  },
});
hook('t/hourglass', { on: { roll: (_st, s, e) => (e.v === 2 ? [job('deactivate', s.own!, { src: 't/hourglass' })] : []) } });
hook('t/lard', { mod: { hp: (_st, s, p) => (s.own === p ? 2 : 0) }, on: { hurt: (_st, s, e) => (e.p === s.own ? [job('discardLoot', s.own!, { n: 1 })] : []) } });
ABIL['t/libra'] = [{ label: 'Cambiar una tirada a 3', tap: true, pick: pick1((st) => one('¿Qué tirada pasa a 3?', rolls(st))), res: (st, j) => setRoll(st, j.d.picks[0], 3) }];
hook('t/moms-eye-shadow', {
  on: {
    declare: (st, s, e) => {
      if (e.p === s.own || !e.m) return [];
      const it = st.stack.find((x) => x.k === 'attack' && x.d === e.d);
      return it ? [job('eyeShadow', s.own!, { att: it.uid })] : [];
    },
  },
});
H.eyeShadow = (st, j) => {
  const it = st.stack.find((x) => x.uid === j.d.att);
  if (!it) return;
  const tops = st.mons.map((pile) => pile.at(-1)).filter((m): m is NonNullable<typeof m> => !!m && !inCombat(st, m) && m.uid !== it.d.mon && m.id !== 'm/deaths-head');
  if (!tops.length) return;
  if (!j.ans) { ask(st, j, { title: `Mom's Eye Shadow: ${nm(it.p)} ataca. ¿Elegís otro monstruo?`, opts: [textOpt('no', 'Dejarlo así'), ...tops.map((m) => ({ ...cardOpt(m), k: m.uid }))], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  const m = tops.find((x) => x.uid === j.ans![0]);
  if (!m) return;
  it.d.mon = m.uid; it.label = `Ataque a ${def(m.id).name}`; it.id = m.id;
  log(st, `${nm(j.p)} cambia el ataque de ${nm(it.p)}: ahora va contra ${def(m.id).name}.`, m.id);
};
ABIL['t/mutant-spider'] = [{ label: 'La próxima tirada: 4 dados', tap: true, res: (st, j) => { st.turn.f.spider = j.p; log(st, `La próxima tirada se hace con 4 dados y ${nm(j.p)} elige cuál vale.`, 't/mutant-spider'); } }];
hook('t/p-h-d', { on: { thrown: (_st, s, e) => (e.p === s.own && !e.atk ? [job('phd', s.own!, { r: e.r })] : []) } });
H.phd = (st, j) => {
  const r = st.stack.find((x) => x.uid === j.d.r);
  if (!r) return;
  if (!j.ans) { ask(st, j, { title: `P.H.D.: sacaste ${r.v}`, text: '¿Le sumás o le restás 1?', opts: [textOpt('0', 'Dejarla'), ...(r.v! < 6 ? [textOpt('1', '+1')] : []), ...(r.v! > 1 ? [textOpt('-1', '−1')] : [])], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  const n = Number(j.ans[0]);
  if (n) addRoll(st, `s:${r.uid}`, n);
};
hook('t/polyphemus', { mod: { atk: (_st, s, p) => (s.own === p ? 2 : 0), ev: (st, s) => (myTurn(st, s) ? 1 : 0) } });
ABIL['t/rainbow-baby'] = [{
  label: 'Elegir uno', tap: true, pick: pick1(() => one('Rainbow Baby: elegí uno', modes('Cada jugador loot 1', 'Cada jugador gana 2¢', 'Cada jugador recibe 1 de daño'))),
  res: (st, j) => {
    const k = j.d.picks[0];
    now_(st, ...order(st).map((q) => (k === 'o0' ? job('loot', q, { n: 1 }) : k === 'o1' ? job('gain', q, { n: 2 }) : job('dmg', j.p, { to: `p:${q}`, n: 1, src: 't/rainbow-baby' }))));
  },
}];
ABIL['t/red-candle'] = [{ label: 'Elegir un número', tap: true, pick: pick1(() => one('¿Qué número?', nums(), 'Hasta el final del turno, cada vez que salga, hacés 1 de daño.')), res: (st, j) => { st.turn.f.candle = { p: j.p, n: Number(j.d.picks[0]) }; log(st, `${nm(j.p)} elige el ${j.d.picks[0]} con Red Candle.`, 't/red-candle'); } }];
hook('t/red-candle', { on: { roll: (st, s, e) => (st.turn.f.candle?.p === s.own && st.turn.f.candle.n === e.v ? [pickDmg(s.own!, 1, 't/red-candle')] : []) } });
addRoll2('rubber', (st, p, v) => { if (v <= 3) now_(st, pickDmg(p, 1, 't/rubber-cement')); });
hook('t/rubber-cement', { on: { atkroll: (_st, s, e) => (e.p === s.own && !e.hit ? [job('fxRoll2', s.own!, { why: 'Rubber Cement', t: 'rubber', keep: true })] : []) } });
ABIL['t/smart-fly'] = [{ label: 'Mirar un mazo', tap: true, res: (st, j) => now_(st, job('pickDeckDo', j.p, { title: 'Smart Fly: ¿qué mazo mirás?', then: 'smartFly' })) }];
H.smartFly = (st, j) => {
  const k: DeckK = j.d.deck;
  const c = st.decks[k][0];
  if (!c) return;
  if (!j.ans) { ask(st, j, { title: 'Smart Fly', text: '¿La ponés en el descarte o la dejás arriba?', show: [c.id], opts: [textOpt('keep', 'Dejarla arriba'), textOpt('disc', 'Al descarte')], min: 1, max: 1, pub: `${nm(j.p)} mira un mazo` }); return; }
  if (j.ans[0] === 'disc') { st.decks[k].shift(); st.disc[k].push(c); log(st, `${def(c.id).name} va al descarte.`, c.id); }
};
hook('t/smart-fly', { on: { hurt: (_st, s, e) => (e.p === s.own && s.it && !s.it.charged ? [job('mayDo', s.own!, { title: 'Smart Fly: ¿lo recargás?', jobs: [job('chargeItem', s.own!, { item: s.it.uid })] })] : []) } });
hook('t/telepathy-for-dummies', { on: { start: (_st, s, e) => (e.p === s.own ? [job('telepathy', s.own!)] : []) } });
H.telepathy = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Telepathy for Dummies'); return; }
  const v = j.roll;
  if (!j.ans) { ask(st, j, { title: `Telepathy for Dummies: salió ${v}`, text: '¿Tu próxima tirada de este turno va a ser ese número?', opts: [textOpt('yes', 'Sí'), textOpt('no', 'No')], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'yes') { st.P[j.p].t.next = v; log(st, `La próxima tirada de ${nm(j.p)} va a ser un ${v}.`, 't/telepathy-for-dummies'); }
};
hook('t/the-wiz', {
  mod: { ev: (st, s) => (myTurn(st, s) ? 1 : 0) },
  on: { mhurt: (_st, s, e) => (e.combat && e.by === s.own ? [pickDmg(s.own!, 1, 't/the-wiz', 'any', { not: `m:${e.m.uid}` })] : []) },
});
hook('t/daddy-long-legs', { on: { start: (_st, s, e) => (e.p === s.own ? [pickDmg(s.own!, 1, 't/daddy-long-legs')] : []) } });

// Sin efecto propio: Nerve Ending, Widow.
