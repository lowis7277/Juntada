// Four Souls: Requiem (rq): monstruos y habitaciones. Textos en docs/four-souls-expansiones.md.
import { def } from './cards';
import { ABIL, G, L, NADA, T, stealRandomLoot, table, type Out } from './effects';
import { active, allMons, findMon, left, log, maxHp, monDef, nm, order, right, rshuffle, soulsOf, type Card, type Job, type State } from './engine';
import { ask, cancelAllAndEnd, cardOpt, gain, H, job, lose, now_, playerOpt, roll, textOpt, winGame } from './flow';
import { addRoll2 } from './exp_gb';
import { dmgEachPlayer, hook, pickDmg, randomOf } from './exp_lib';
import type { PlayerId } from '../../core/types';

const self = (s: { m?: unknown }, m: unknown) => s.m === m;
const D = (p: PlayerId, n = 1, src?: string) => job('dmg', p, { to: `p:${p}`, n, src });
const others = (st: State) => st.seats.filter((q) => q !== active(st) && !st.P[q].dead);
/** El activo elige otro jugador y ese hace algo (los trabajos con '$'). */
const charmed = (title: string, then: Job[]) => (_st: State, _s: unknown, e: { a: PlayerId }) => [job('pickPlayerDo', e.a, { title, others: true, then })];
/** Un evento que no va al descarte normal: hace lo suyo y vuelve al mazo de monstruos (n desde arriba). */
function intoDeck(st: State, c: Card, n: number) {
  st.decks.monster.splice(Math.min(n - 1, st.decks.monster.length), 0, c);
  log(st, `${def(c.id).name} vuelve al mazo de monstruos, ${n} cartas desde arriba.`, c.id);
}

// ---------- The Harbingers y The Beast ----------
hook('m/the-harbingers', {
  on: {
    preMDie: (st, s, e) => {
      if (!self(s, e.m)) return [];
      const m = e.m;
      e.saved = true;
      m.counters++;
      m.dmg = 0;
      if (st.combat?.mon === m.uid) st.combat = null;
      log(st, `The Harbingers no muere: recibe un contador (${m.counters}).`, m.id);
      if (m.counters >= 4) { m.id = 'm/the-beast'; m.counters = 0; log(st, 'The Harbingers se da vuelta: aparece The Beast.', 'm/the-beast'); }
      return [job('treasure', active(st), { n: 1 })];
    },
  },
});
hook('m/the-beast', {
  on: {
    died: (st, s) => {
      for (const q of st.seats) { const P = st.P[q]; for (const x of P.souls.filter((y) => y.uid !== s.m!.uid)) st.disc.monster.push({ uid: x.uid, id: x.id }); P.souls = P.souls.filter((y) => y.uid === s.m!.uid); }
      log(st, 'The Beast: se destruyen todas las almas.', 'm/the-beast');
      return order(st).flatMap((q) => [job('treasure', q, { n: 2 }), job('loot', q, { n: 6 })]);
    },
  },
});

// ---------- monstruos ----------
addRoll2('babyPlum', (st, p, v) => now_(st, D(v <= 2 ? p : v <= 4 ? left(st, p) : right(st, p), 1, 'm/baby-plum')));
hook('m/baby-plum', { on: { mhurt: (st, s, e) => (self(s, e.m) ? [job('fxRoll2', active(st), { why: 'Baby Plum', t: 'babyPlum', keep: true })] : []) } });
hook('m/betrayal', { on: { event: (_st, _s, e) => [job('betrayal', e.a, { card: e.card })] } });
H.betrayal = (st, j) => {
  j.d.hold = true;
  const opts = st.seats.filter((q) => q !== j.p).map((q) => playerOpt(st, q));
  if (!j.d.q) {
    if (!opts.length) { now_(st, job('discardCard', j.p, { card: j.d.card })); return; }
    if (!j.ans) { ask(st, j, { title: 'Betrayal!: ¿a quién traicionás?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
    j.d.q = j.ans[0].slice(2); delete j.ans;
  }
  if (j.roll == null) { roll(st, j, 'Betrayal!'); return; }
  const q: PlayerId = j.d.q, v = j.roll;
  const out: Job[] = [job('discardCard', j.p, { card: j.d.card })];
  if (v <= 2) { const n = lose(st, q, 5); st.P[j.p].cents += n; }
  else if (v <= 4) out.unshift(job('stealLootRandom', j.p, { from: q }));
  else if (v === 5) out.unshift(job('stealItemOf', j.p, { from: q }));
  else out.unshift(job('stealSoulOf', j.p, { from: q }));
  now_(st, ...out);
};
H.stealLootRandom = (st, j) => stealRandomLoot(st, j.p, j.d.from);
H.stealItemOf = (st, j) => {
  const opts = st.P[j.d.from].items.filter((it) => !it.eternal).map((it) => ({ ...cardOpt(it), k: it.uid }));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: `¿Qué objeto le robás a ${nm(j.d.from)}?`, opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  now_(st, job('stealItem', j.p, { item: j.ans[0] }));
};
H.stealSoulOf = (st, j) => {
  const Q = st.P[j.d.from];
  if (!Q.souls.length) return;
  if (!j.ans) { ask(st, j, { title: `¿Qué alma le robás a ${nm(j.d.from)}?`, opts: Q.souls.map((x) => cardOpt(x)), min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const s = Q.souls.find((x) => x.uid === j.ans![0]);
  if (s) { Q.souls = Q.souls.filter((x) => x !== s); st.P[j.p].souls.push(s); log(st, `${nm(j.p)} le roba un alma a ${nm(j.d.from)}.`, s.id); }
};
hook('m/brownie', { on: { mhurt: (_st, s, e) => { if (self(s, e.m)) e.m.tEv--; } } });
hook('m/charmed-bony', {
  on: {
    died: charmed('Charmed Bony: ¿quién gana 5¢?', [job('gain', '$', { n: 5 })]),
    atkroll: (_st, s, e) => (self(s, e.m) && e.v === 6 ? [pickDmg(e.p, 1, 'm/charmed-bony', 'player')] : []),
  },
});
hook('m/charmed-clotty', { on: { died: charmed('Charmed Clotty: ¿quién hace loot 1?', [job('loot', '$', { n: 1 })]) } });
hook('m/charmed-dip', { on: { died: charmed('Charmed Dip: ¿quién recarga un objeto?', [job('recharge', '$', { may: true })]) } });
hook('m/charmed-fat-bat', { on: { died: charmed('Charmed Fat Bat: ¿quién gana +1 tesoro?', [job('treasure', '$', { n: 1 })]) } });
hook('m/charmed-fatty', {
  on: {
    died: charmed('Charmed Fatty: ¿quién hace loot 2?', [job('loot', '$', { n: 2 })]),
    mcombat: (_st, s, e) => (self(s, e.m) ? [job('discardLoot', e.p, { n: 1 })] : []),
  },
});
hook('m/charmed-globin', {
  on: {
    died: charmed('Charmed Globin: ¿quién hace loot 3?', [job('loot', '$', { n: 3 })]),
    atkroll: (_st, s, e) => { if (self(s, e.m) && !e.hit && e.m.dmg > 0) e.m.dmg--; },
  },
});
hook('m/charmed-greedling', { on: { died: charmed('Charmed Greedling: ¿quién gana 10¢?', [job('gain', '$', { n: 10 })]) } });
hook('m/charmed-keeper', {
  on: {
    died: charmed('Charmed Keeper: ¿quién tira y gana esa plata?', [job('rollGain', '$')]),
    mcombat: (_st, s, e) => (self(s, e.m) ? [job('lose', e.p, { n: 2 })] : []),
  },
});
H.rollGain = (st, j) => { if (j.roll == null) { roll(st, j, 'Charmed Keeper'); return; } gain(st, j.p, j.roll); };
hook('m/clog', { on: { died: (st) => { const hs = st.seats.map((q) => st.P[q].hand); st.seats.forEach((q, i) => { st.P[q].hand = hs[(i - 1 + hs.length) % hs.length]; }); log(st, 'Clog: cada uno le pasa su mano al de la izquierda.', 'm/clog'); } } });
hook('m/corny', { on: { died: (st, _s, e) => { const qs = others(st); return qs.length ? [job('dmg', e.a, { to: `p:${randomOf(qs)}`, n: 2, src: 'm/corny' })] : []; } } });
hook('m/curse-of-empathy', { on: { mdie: (_st, s) => (s.own ? [job('discardLoot', s.own, { n: 1 }), job('lose', s.own, { n: 1 })] : []) } });
hook('m/curse-of-the-hollow', { on: { end: (st, s, e) => { if (e.p !== s.own) return []; const n = soulsOf(st.P[e.p]); return n ? [job('discardLoot', e.p, { n }), job('lose', e.p, { n })] : []; } } });
hook('m/curse-of-the-hunted', { mod: { matk: (st, s) => (s.own && active(st) === s.own ? 1 : 0) } });
hook('m/cursed-dople', { on: { mhurt: (st, s, e) => (self(s, e.m) ? dmgEachPlayer(st, active(st), 1, 'm/cursed-dople', [active(st)]) : []) } });
hook('m/cursed-mulliboom', { on: { mdie: (st, s, e) => { if (e.m === s.m) return []; const qs = st.seats.filter((q) => !st.P[q].dead); return qs.length ? [job('dmg', active(st), { to: `p:${randomOf(qs)}`, n: 3, src: 'm/cursed-mulliboom' })] : []; } } });
hook('m/cursed-mulligan', { on: { mdie: (st, s, e) => (e.m === s.m ? [] : [job('expand', active(st), { n: 1 })]) } });
hook('m/dogma', {
  on: {
    declare: (st, s, e) => (e.m === s.m ? allMons(st).filter(({ m }) => m !== s.m && findMon(st, m.uid)!.slot >= 0).map(({ m }) => job('discardMonU', e.p, { uid: m.uid })) : []),
    died: (st, _s, e) => { const i = st.out.findIndex((c) => c.id === 'm/the-harbingers'); if (i < 0) return []; const [c] = st.out.splice(i, 1); log(st, 'Aparece The Harbingers.', c.id); return [job('placeCards', e.a, { cards: [c] })]; },
  },
});
hook('m/double-treasure', { on: { event: (_st, _s, e) => [job('pickPlayerDo', e.a, { title: 'Double Treasure!: ¿con quién?', others: true, then: [job('treasure', e.a, { n: 1 }), job('treasure', '$', { n: 1 })] }), job('discardCard', e.a, { card: e.card })] } });
hook('m/dressing-table', { on: { event: (_st, _s, e) => [job('pickReroll', e.a, { own: true, many: true, title: 'Dressing Table: ¿qué objetos tuyos re-roleás?' }), job('discardCard', e.a, { card: e.card })] } });
hook('m/golden-troll-bomb', { on: { event: (st, _s, e) => { intoDeck(st, e.card, 4); return [job('pickPlayerDo', e.a, { title: 'Golden Troll Bomb!: ¿quién recibe 2 de daño?', then: [job('dmg', e.a, { to: 'p:$', n: 2, src: 'm/golden-troll-bomb' })] })]; } } });
hook('m/gutted-fatty', { on: { died: (_st, _s, e) => [job('expand', e.a, { n: 1 }), job('mustAttack', e.a)] } });
hook('m/holy-brain', { on: { roll: (st, _s, e) => { if (e.v === 3) { st.tEvAll--; log(st, 'Holy Brain: los monstruos tienen −1 de evasión hasta el final del turno.', 'm/holy-brain'); } } } });
hook('m/holy-greedling', { on: { mdie: (st, s, e) => (e.m === s.m ? [] : [job('gain', active(st), { n: 3 })]) } });
hook('m/holy-portal', { on: { mdie: (st, s, e) => (e.m === s.m ? [] : [job('extraAttack', active(st))]) } });
hook('m/holy-psy-horf', { on: { end: (_st, _s, e) => [job('loot', e.p, { n: 1 })] } });
hook('m/hornfel', {
  on: {
    preHurt: (st, s, e) => {
      if (!e.combat || e.mon !== s.m!.uid || e.p !== active(st) || e.n <= 0) return [];
      e.n = 0;
      const qs = st.seats.filter((q) => !st.P[q].dead);
      return [job('dmg', e.p, { to: `p:${randomOf(qs)}`, n: 1, src: 'm/hornfel' })];
    },
  },
});
hook('m/lust-for-blood', { on: { event: (_st, _s, e) => [job('lustFor', e.a), job('discardCard', e.a, { card: e.card })] } });
H.lustFor = (st, j) => {
  const opts = st.seats.filter((q) => q !== j.p && !st.P[q].dead).map((q) => playerOpt(st, q));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Lust for Blood!: ¿a quién tenés que atacar?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  st.turn.f.lustFor = j.ans[0].slice(2);
  st.turn.atk++; st.turn.must++;
  log(st, `${nm(j.p)} tiene que atacar a ${nm(st.turn.f.lustFor)}.`, 'm/lust-for-blood');
};
hook('m/mega-satan', { on: { end: (st, _s, e) => { const alive = st.seats.filter((q) => !st.P[q].dead); if (alive.length === 1 && alive[0] === e.p && st.seats.length > 1) winGame(st, e.p, 'por Mega Satan'); } } });
hook('m/mother', { on: { mhurt: (_st, s, e) => { if (self(s, e.m)) e.m.tEv++; }, died: (_st, _s, e) => [job('expand', e.a, { n: 2 })] } });
hook('m/mothers-shadow', {
  on: {
    event: (st, _s, e) => {
      const n = Math.max(...st.seats.map((q) => st.P[q].items.length));
      intoDeck(st, e.card, 6);
      return order(st).filter((q) => st.P[q].items.length === n).map((q) => job('kill', e.a, { to: `p:${q}` }));
    },
  },
});
hook('m/mushroom', { on: { mcombat: (st, s, e) => (self(s, e.m) ? dmgEachPlayer(st, e.p, 1, 'm/mushroom', [e.p]) : []) } });
hook('m/null', {
  combat: (_st, s, e) => {
    if (!self(s, e.m)) return;
    const m = e.m;
    m.f ??= {}; m.f.t ??= {};
    m.f.t.null = (m.f.t.null ?? 0) + 1;
    return m.f.t.null % 2 === 0 ? { immune: true } : undefined;
  },
});
hook('m/overflow', { on: { event: (st, _s, e) => [...order(st).map((q) => job('fxRoll2', q, { why: 'Overflow!', t: 'overflow', keep: true })), job('discardCard', e.a, { card: e.card })] } });
addRoll2('overflow', (st, p, v) => { if (v <= 2) now_(st, job('famine', p)); });
hook('m/peeping-fatty', { on: { died: (_st, _s, e) => [job('reorder', e.a, { deck: 'loot', n: 5 })] } });
hook('m/pitfall', { on: { event: (st, _s, e) => { st.disc.monster.push(e.card); log(st, 'Pitfall!: termina el turno.', 'm/pitfall'); cancelAllAndEnd(st); return []; } } });
hook('m/rag-mega', {
  on: {
    declare: (st, s, e) => (e.m === s.m ? others(st).map((q) => job('discardLoot', q, { n: 1 })) : []),
    died: (_st, _s, e) => [job('ragMega', e.a)],
  },
});
H.ragMega = (st, j) => {
  const opts = st.seats.filter((q) => q !== j.p && !st.P[q].dead).map((q) => playerOpt(st, q));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Rag Mega: ¿a quiénes matás? (hasta 3)', opts, min: 0, max: Math.min(3, opts.length), pub: `${nm(j.p)} elige` }); return; }
  now_(st, ...j.ans.map((k) => job('kill', j.p, { to: k })));
};
hook('m/red-ghost', { on: { mhurt: (st, s, e) => (self(s, e.m) ? [job('pickPlayerDo', active(st), { title: 'Red Ghost: ¿quién recibe 1 de daño?', others: true, alive: true, then: [job('dmg', active(st), { to: 'p:$', n: 1, src: 'm/red-ghost' })] })] : []) } });
hook('m/sister-vis', {
  on: {
    declare: (st, s, e) => (e.m === s.m && others(st).length ? [job('visPick', e.p, { att: st.stack.find((x) => x.k === 'attack' && x.d === e.d)?.uid, mon: s.m!.uid })] : []),
    died: (_st, s) => (s.m!.f?.vis ? [job('treasure', s.m!.f.vis, { n: 1 })] : []),
  },
});
H.visPick = (st, j) => {
  const opts = st.seats.filter((q) => q !== j.p && !st.P[q].dead).map((q) => playerOpt(st, q));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Sisters Vis: ¿quién tira también?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const q = j.ans[0].slice(2);
  const it = st.stack.find((x) => x.uid === j.d.att);
  if (it) it.d.helpers = [...(it.d.helpers ?? []), q];
  const f = findMon(st, j.d.mon);
  if (f) (f.m.f ??= {}).vis = q;
};
hook('m/the-rainmaker', {
  on: {
    roll: (_st, _s, e) => (e.v === 1 ? [job('loot', e.p, { n: 1 })] : []),
    died: (_st, _s, e) => [job('rainmaker', e.a)],
  },
});
// The Rainmaker (simplificado): la maldición que se busca se le da a un jugador (como cualquier maldición).
H.rainmaker = (st, j) => {
  const i = st.decks.monster.findIndex((c) => def(c.id).kind === 'curse');
  if (i < 0) return;
  const [c] = st.decks.monster.splice(i, 1);
  st.decks.monster = rshuffle(st.decks.monster);
  now_(st, job('giveCurse', j.p, { card: c }));
};
hook('m/the-scourge', {
  on: {
    preMHurt: (st, s, e) => {
      if (!self(s, e.m) || e.n <= 0) return [];
      const m = e.m;
      m.f ??= {}; m.f.t ??= {};
      if (m.f.t.pass) { delete m.f.t.pass; return []; }
      const n = e.n;
      e.n = 0;
      return [job('voteFor', active(st), { box: `sc${st.ti}${m.uid}`, title: 'The Scourge: ¿Látigo o Tufo?', text: 'Látigo: se previene el daño y los demás reciben 1. Tufo (o empate): el activo hace loot 1 y el daño entra.', opts: [textOpt('whip', 'Látigo'), textOpt('stink', 'Tufo')], then: 'scourge', x: { mon: m.uid, n, by: e.by } })];
    },
  },
});
H.scourge = (st, j) => {
  // voteFor lo llama una vez por cada opción ganadora: se resuelve con la primera (empate = Tufo).
  const top: string[] = j.d.top ?? [j.d.win];
  if (j.d.win !== top[0]) return;
  const a = active(st);
  if (top.length === 1 && top[0] === 'whip') { log(st, 'Gana Látigo: se previene el daño.', 'm/the-scourge'); now_(st, ...dmgEachPlayer(st, a, 1, 'm/the-scourge', [a])); return; }
  log(st, 'Gana Tufo: el daño entra.', 'm/the-scourge');
  const f = findMon(st, j.d.mon);
  if (f) { (f.m.f ??= {}).t ??= {}; f.m.f.t.pass = true; }
  now_(st, job('loot', a, { n: 1 }), ...(f ? [job('dmg', a, { to: `m:${j.d.mon}`, n: j.d.n, by: j.d.by })] : []));
};
hook('m/tnt-barrel', { on: { event: (_st, _s, e) => [job('tnt', e.a, { card: e.card })] } });
H.tnt = (st, j) => {
  j.d.hold = true;
  if (!j.d.t) {
    const opts = [...st.seats.map((q) => playerOpt(st, q)), ...allMons(st).map(({ m }) => ({ k: `m:${m.uid}`, label: monDef(m).name, card: m.id }))];
    if (!j.ans) { ask(st, j, { title: 'TNT Barrel: ¿a quién?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
    j.d.t = j.ans[0]; delete j.ans;
  }
  if (j.roll == null) { roll(st, j, 'TNT Barrel'); return; }
  const out: Job[] = j.roll <= 4 ? [D(j.p, 2, 'm/tnt-barrel'), job('dmg', j.p, { to: j.d.t, n: 2, src: 'm/tnt-barrel' })] : [job('dmg', j.p, { to: j.d.t, n: 4, src: 'm/tnt-barrel' })];
  now_(st, ...out, job('discardCard', j.p, { card: j.d.card }));
};
hook('m/turdlings', {
  combat: (_st, s, e) => (self(s, e.m) && e.v !== 2 ? { immune: true } : undefined),
  on: { atkroll: (st, s, e) => (self(s, e.m) && st.P[e.p].t.atkRolls === 2 ? [job('endCombat', e.p, { why: 'Turdlings: se cancela el ataque.' })] : []) },
});
H.endCombat = (st, j) => { if (!st.combat) return; st.combat = null; if (j.d.why) log(st, j.d.why); };
hook('m/whipper', { on: { declare: (st, _s, e) => [job('whipper', active(st), { who: e.p })] } });
H.whipper = (st, j) => { if (j.roll == null) { roll(st, j, 'Whipper'); return; } if (j.roll <= 2) now_(st, D(j.d.who, 1, 'm/whipper')); };

// ---------- habitaciones ----------
const disc = (j: Job) => job('discardRoomU', j.p, { uid: j.d.item });
/** Tabla de 6 resultados; `discOn` dice con qué número la habitación va al descarte. */
const roomTable = (why: string, t: Out[], discOn?: number) => (st: State, j: Job) => {
  if (j.roll == null) { roll(st, j, why); return; }
  now_(st, ...t[j.roll - 1](st, j.p), ...(discOn === j.roll ? [disc(j)] : []));
};
ABIL['r/beggar'] = [{ label: '3¢: tirar', cents: 3, res: roomTable('Beggar', table(NADA, NADA, G(2), G(2), L(2), T(1)), 6) }];
ABIL['r/blood-donation'] = [{ label: 'Pagar 1 vida: 3¢', life: 1, res: (st, j) => gain(st, j.p, 3) }];
ABIL['r/bomb-bum'] = [{ label: 'Descartar un loot: tirar', discard: 1, res: (st, j) => now_(st, job('repRoll', j.p, { why: 'Bomb Bum', t: 'bombBum', n: (j.d.paid ?? []).some((c: Card) => def(c.id).name.includes('Bomb')) ? 3 : 1 })) }];
ABIL['r/devil-beggar'] = [{ label: 'Pagar 1 vida: tirar', life: 1, res: roomTable('Devil Beggar', table(L(2), L(2), L(1), L(1), L(1), (_s, p) => [D(p)])) }];
ABIL['r/eternal-chest'] = [{ label: 'Descartar un loot: tirar', discard: 1, res: roomTable('Eternal Chest', table(NADA, NADA, G(4), G(7), G(7), (_s, p) => [job('treasure', p, { n: 1 }), job('loot', p, { n: 1 })])) }];
ABIL['r/fortune-teller'] = [{ label: '3¢: tirar', cents: 3, res: roomTable('Fortune Teller', table(NADA, NADA, L(1), L(2), L(3), L(6)), 6) }];
ABIL['r/key-master'] = [{ label: 'Descartar un loot: tirar', discard: 1, res: (st, j) => now_(st, job('repRoll', j.p, { why: 'Key Master', t: 'keyMaster', n: (j.d.paid ?? []).some((c: Card) => def(c.id).name.includes('Key')) ? 3 : 1 })) }];
ABIL['r/restock-machine'] = [{
  label: '2¢: vaciar', cents: 2,
  pick: (_st, _p, picks) => (!picks.length ? { title: 'Elegí uno', opts: [textOpt('o0', 'Cada objeto de la tienda al descarte'), textOpt('o1', 'Cada monstruo no atacado al descarte')], min: 1, max: 1 } : null),
  res: (st, j) => {
    if (j.d.picks[0] === 'o0') { for (let i = 0; i < st.shop.length; i++) now_(st, job('shopSlotDiscard', j.p, { i })); return; }
    now_(st, ...allMons(st).filter(({ m }) => findMon(st, m.uid)!.slot >= 0).map(({ m }) => job('discardMonU', j.p, { uid: m.uid })));
  },
}];
H.shopSlotDiscard = (st, j) => { const c = st.shop[j.d.i]; if (!c) return; st.disc.treasure.push(c); st.shop[j.d.i] = null; st.shop[j.d.i] = st.decks.treasure.shift() ?? null; log(st, `${def(c.id).name} va al descarte de tesoros.`, c.id); };
ABIL['r/shell-game'] = [{ label: '3¢: tirar', cents: 3, res: roomTable('Shell Game', table(NADA, NADA, G(1), L(1), G(5), T(1)), 6) }];
ABIL['r/slot-machine'] = [{ label: '3¢: tirar', cents: 3, res: roomTable('Slot Machine', table(NADA, G(1), G(2), G(5), G(7), G(15)), 6) }];
/** Tiradas repetidas (Bomb Bum, Key Master): `n` veces. */
const REP: Record<string, (st: State, p: PlayerId, v: number) => Job[]> = {
  bombBum: (_st, p, v) => (v <= 4 ? [pickDmg(p, 1, 'r/bomb-bum')] : [D(p)]),
  keyMaster: (_st, p, v) => (v >= 5 ? [job('treasure', p, { n: 1 })] : []),
};
H.repRoll = (st, j) => {
  if (j.roll == null) { roll(st, j, j.d.why); return; }
  const v = j.roll;
  delete j.roll;
  now_(st, ...REP[j.d.t](st, j.p, v));
  if (--j.d.n > 0) roll(st, j, j.d.why);
};

const act = (st: State) => active(st);
hook('r/black-champions', { mod: { matk: () => 1 } });
hook('r/red-champions', { mod: { mhp: () => 1 } });
hook('r/white-champions', { mod: { ev: () => 1 } });
hook('r/maggys-blessing', { mod: { hp: () => 1 } });
hook('r/samsons-blessing', { mod: { atk: () => 1 } });
const meek = (st: State, p: PlayerId) => soulsOf(st.P[p]) === Math.min(...st.seats.map((q) => soulsOf(st.P[q])));
hook('r/might-for-the-meek', { mod: { atk: (st, _s, p) => (meek(st, p) ? 1 : 0), atks: (st, _s, p) => (meek(st, p) ? 1 : 0) } });
hook('r/blessing-of-gluttony', { mod: { lootStep: () => 1 } });
hook('r/blessing-of-greed', { on: { start: (_st, _s, e) => [job('gain', e.p, { n: 3 })] } });
hook('r/blessing-of-steam', { mod: { cost: (st, _s, p) => (p === act(st) ? -5 : 0) } });
hook('r/blessing-of-the-inner-eye', { on: { declare: (_st, _s, e) => [job('mayDo', e.p, { title: 'Blessing of the Inner Eye: ¿ordenás las 3 de arriba del mazo de monstruos?', jobs: [job('reorder', e.p, { deck: 'monster', n: 3 })] })] } });
hook('r/blood-money', { on: { pdie: (st, _s, e) => order(st).filter((q) => q !== e.p).map((q) => job('gain', q, { n: 4 })) } });
hook('r/bum-bo-is-loose', { on: { end: (_st, _s, e) => [job('lose', e.p, { n: 2 })] } });
hook('r/butter-fingers', { on: { end: (_st, _s, e) => [job('discardLoot', e.p, { n: 1 })] } });
addRoll2('challenge', (st, p, v) => { if (v >= 4) now_(st, job('mustAttack', p)); });
hook('r/challenge-room', { on: { mdie: (st) => [job('fxRoll2', active(st), { why: 'Challenge Room', t: 'challenge', keep: true })] } });
hook('r/conjoined-twin', { on: { mdie: (st, _s, e) => { const k: PlayerId = st.seats.includes(e.by) ? e.by : e.a; return [job('choosePlayer', k, { then: 'kill', others: true, alive: true, why: 'muere', src: 'r/conjoined-twin' })]; } } });
const diceEnd = { end: (_st: State, s: { m?: { uid: string } }, e: { p: PlayerId }) => [job('discardRoomU', e.p, { uid: s.m!.uid })] };
const rerollAll = (st: State, qs: PlayerId[]) => qs.flatMap((q) => st.P[q].items.filter((it) => !it.eternal).map((it) => job('rerollItem', q, { item: it.uid })));
const newHands = (st: State) => order(st).flatMap((q) => [job('discardHand', q), job('loot', q, { n: 3 })]);
const allMonsOut = (st: State) => allMons(st).filter(({ m }) => findMon(st, m.uid)!.slot >= 0).map(({ m }) => job('discardMonU', act(st), { uid: m.uid }));
hook('r/dice-room-2', { on: { ...diceEnd, enter: (st) => rerollAll(st, [act(st)]) } });
hook('r/dice-room-3', { on: { ...diceEnd, enter: (st) => [...rerollAll(st, order(st)), ...newHands(st), ...allMonsOut(st)] } });
hook('r/dice-room-4', { on: { ...diceEnd, enter: (st) => allMonsOut(st) } });
hook('r/dice-room-5', { on: { ...diceEnd, enter: (st) => newHands(st) } });
hook('r/dice-room-6', { on: { ...diceEnd, enter: (st) => rerollAll(st, order(st)) } });
hook('r/dice-room', { on: { ...diceEnd, enter: (st) => st.shop.map((_, i) => job('shopSlotDiscard', act(st), { i })) } });
hook('r/edens-blessing', { on: { start: (_st, _s, e) => [job('pickReroll', e.p, { own: true, may: true, title: "Eden's Blessing: ¿re-roleás un objeto tuyo?" })] } });
hook('r/floor-spikes', { on: { roll: (_st, _s, e) => (e.v === 1 ? [D(e.p, 1, 'r/floor-spikes')] : []) } });
hook('r/greed-looms', { on: { buy: (st, _s, e) => { if (!e.deck) st.turn.f.boughtShop = true; }, end: (st, _s, e) => (st.turn.f.boughtShop ? [] : [job('discardHand', e.p)]) } });
hook('r/i-am-error', { on: { start: (_st, _s, e) => [job('fxRoll2', e.p, { why: 'I Am Error', t: 'iAmErrorRoom', keep: true })] } });
addRoll2('iAmErrorRoom', (st, p, v) => {
  const a: Job[] = [job('replaceMonPick', p)], b: Job[] = [job('pickReroll', p, { own: true })], c: Job[] = [job('discardHand', p), job('loot', p, { n: 3 })];
  now_(st, ...(v <= 2 ? a : v <= 4 ? b : v === 5 ? c : [...a, ...b, ...c]));
});
H.replaceMonPick = (st, j) => {
  const opts = allMons(st).filter(({ m }) => findMon(st, m.uid)!.slot >= 0 && !def(m.id).indom && st.combat?.mon !== m.uid).map(({ m }) => ({ k: m.uid, label: monDef(m).name, card: m.id }));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: '¿Qué monstruo reemplazás?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const f = findMon(st, j.ans[0]);
  if (f && f.slot >= 0) now_(st, job('replaceMon', j.p, { slot: f.slot }));
};
hook('r/isaacs-blessing', { on: { thrown: (_st, _s, e) => (e.base === 1 || e.base === 6 ? [job('mayDo', e.p, { title: `Isaac's Blessing: sacaste ${e.base}. ¿Volvés a tirar?`, jobs: [job('reThrow', e.p, { r: e.r })] })] : []) } });
hook('r/planetarium', { on: { start: (_st, _s, e) => [job('mayDo', e.p, { title: 'Planetarium: ¿ganás +1 tesoro?', jobs: [job('treasure', e.p, { n: 1 })] })] } });
hook('r/red-vise', { on: { end: (st, _s, e) => (st.P[e.p].hand.length <= 1 ? [D(e.p, 1, 'r/red-vise')] : []) } });
hook('r/spider-webs', { on: { end: (st, _s, e) => { st.P[e.p].charOn = false; } } });
hook('r/splash-damage', { on: { mhurt: (st, _s, e) => (st.seats.includes(e.by) && st.seats.length > 1 ? [D(left(st, e.by), 1, 'r/splash-damage')] : []) } });
hook('r/spoils-of-war', { on: { pdie: (st, _s, e) => order(st).filter((q) => q !== e.p).map((q) => job('loot', q, { n: 1 })) } });
hook('r/the-mirror', {
  on: {
    start: (st, _s, e) => (st.P[e.p].dmg < maxHp(st, e.p) - 1 ? [job('mayDo', e.p, { title: 'The Mirror: ¿pagás vida hasta quedar en 1?', text: 'Si lo hacés, cada monstruo que muera este turno te da +1 tesoro.', jobs: [job('mirror', e.p)] })] : []),
    mdie: (st) => (st.turn.f.mirror ? [job('treasure', act(st), { n: 1 })] : []),
  },
});
H.mirror = (st, j) => { const P = st.P[j.p]; P.dmg = maxHp(st, j.p) - 1; st.turn.f.mirror = true; log(st, `${nm(j.p)} queda con 1 de vida (The Mirror).`, 'r/the-mirror'); };
// Social Goals! (simplificado): se cuentan 4 metas (loot jugados, monstruos muertos, compras y seises); la de dar 6¢ no se cuenta.
hook('r/social-goals', {
  on: {
    roll: (_st, s, e) => { if (e.v === 6) bumpGoal(s.m!, 'six'); },
    mdie: (_st, s) => { bumpGoal(s.m!, 'kill'); },
    buy: (_st, s) => { bumpGoal(s.m!, 'buy'); },
    end: (st, s, e) => {
      const m = s.m!;
      bumpGoal(m, 'loot', st.P[e.p].t.played ?? 0);
      const g = m.f!.goals;
      const done = (g.loot >= 5 ? 1 : 0) + (g.kill >= 3 ? 1 : 0) + (g.buy >= 3 ? 1 : 0) + (g.six >= 3 ? 1 : 0);
      if (done < 4 || g.paid) return [];
      g.paid = true;
      log(st, 'Social Goals!: ¡metas cumplidas! Cada jugador gana +2 tesoros.', 'r/social-goals');
      return order(st).map((q) => job('treasure', q, { n: 2 }));
    },
  },
});
function bumpGoal(m: { f?: Record<string, any> }, k: string, n = 1) { m.f ??= {}; m.f.goals ??= { loot: 0, kill: 0, buy: 0, six: 0 }; m.f.goals[k] += n; }

