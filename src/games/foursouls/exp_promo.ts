// Four Souls: las promos. Textos en docs/four-souls-expansiones.md.
import { def } from './cards';
import { ABIL, P_, items, mons, one, pick1, players, setRoll } from './effects';
import {
  active, allMons, ANY, behave, discard, draw, findItem, findMon, inCombat, log, monDef, newMon, nm, order, rshuffle,
  type Card, type Job, type State,
} from './engine';
import { ask, atEnd, cancelAllAndEnd, cardOpt, gainItem, H, job, now_, onPlace, playerOpt, roll, textOpt, YESNO } from './flow';
import { hook, immuneTo, pickDmg, randomOf, trinket } from './exp_lib';
import type { PlayerId } from '../../core/types';

const self = (s: { m?: unknown }, m: unknown) => s.m === m;

// ---------- contadores huevo ----------
const eggsOf = (st: State, k: string) => st.eggs[k] ?? 0;
function addEgg(st: State, k: string, n = 1) {
  st.eggs[k] = Math.max(0, eggsOf(st, k) + n);
  if (!st.eggs[k]) delete st.eggs[k];
  const who = k.startsWith('p:') ? nm(k.slice(2)) : monDef(findMon(st, k.slice(2))?.m ?? { id: 'm/clotty' } as never).name;
  log(st, n > 0 ? `${who} recibe un contador huevo.` : `${who} pierde un contador huevo.`);
}
H.clearEggs = (st, j) => { delete st.eggs[j.d.k]; };
/** Los jugadores que no tienen contadores huevo. */
const noEggs = (st: State) => order(st).filter((q) => !eggsOf(st, `p:${q}`));
/** Lo que pasa cuando muere algo con huevos: `f` arma los trabajos con la clave del muerto y sus huevos. */
function onEggDeath(id: string, f: (st: State, own: PlayerId, k: string, n: number, by?: PlayerId) => Job[]) {
  hook(id, {
    on: {
      pdie: (st, s, e) => { const k = `p:${e.p}`; const n = eggsOf(st, k); return n ? f(st, s.own!, k, n, e.by) : []; },
      mdie: (st, s, e) => { const k = `m:${e.m.uid}`; const n = eggsOf(st, k); return n ? f(st, s.own!, k, n, e.by ?? e.a) : []; },
    },
  });
}
/** Poner (o sacar) un contador huevo: se elige a quién. */
H.eggPick = (st, j) => {
  const opts = [
    ...st.seats.filter((q) => !(j.d.others && q === j.p) && !(j.d.none && eggsOf(st, `p:${q}`))).map((q) => playerOpt(st, q, eggsOf(st, `p:${q}`) ? `${eggsOf(st, `p:${q}`)} huevo(s)` : undefined)),
    ...(j.d.noMons ? [] : allMons(st).filter(({ m }) => !(j.d.none && eggsOf(st, `m:${m.uid}`))).map(({ m }) => ({ k: `m:${m.uid}`, label: monDef(m).name, card: m.id }))),
  ];
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: j.d.title ?? '¿A quién le ponés un contador huevo?', opts: [...opts, ...(j.d.may ? [textOpt('no', 'A nadie')] : [])], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  if (j.ans[0] === 'no') return;
  if (j.d.mode !== 'either' || !eggsOf(st, j.ans[0])) { addEgg(st, j.ans[0]); return; }
  if (!j.d.k) { j.d.k = j.ans[0]; delete j.ans; ask(st, j, { title: '¿Ponés o sacás un huevo?', opts: [textOpt('add', 'Poner uno'), textOpt('del', 'Sacar uno')], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  addEgg(st, j.d.k, j.ans[0] === 'add' ? 1 : -1);
};
ABIL['c/pink-proglottid'] = [{ label: 'Poner o sacar un huevo', tap: true, res: (st, j) => now_(st, job('eggPick', j.p, { mode: 'either' })) }];
onEggDeath('c/pink-proglottid', (st, _own, _k, n) => noEggs(st).map((q) => job('loot', q, { n })));
hook('t/black-proglottid', {
  on: {
    start: (_st, s, e) => (e.p === s.own ? [job('eggPick', s.own!, { none: true, may: true, title: 'Black Proglottid: ¿le ponés un huevo a alguien?' })] : []),
    end: (_st, s, e) => (e.p === s.own ? [job('eggPick', s.own!, { none: true, may: true, title: 'Black Proglottid: ¿le ponés un huevo a alguien?' })] : []),
  },
});
onEggDeath('t/black-proglottid', (st, _own, k, n) => [...noEggs(st).map((q) => job('gain', q, { n: 2 * n })), job('clearEggs', active(st), { k })]);
ABIL['t/red-proglottid'] = [{ label: '5¢: un huevo', cents: 5, res: (st, j) => now_(st, job('eggPick', j.p)) }];
onEggDeath('t/red-proglottid', (st, _own, k) => [job('clearEggs', active(st), { k })]);
ABIL['t/white-proglottid'] = [{ label: 'Un huevo a otro jugador', tap: true, res: (st, j) => now_(st, job('eggPick', j.p, { others: true, noMons: true })) }];
hook('t/white-proglottid', {
  on: { pdie: (st, _s, e) => { const k = `p:${e.p}`; if (!eggsOf(st, k)) return []; return [job('clearEggs', active(st), { k }), ...(st.seats.includes(e.by) && e.by !== e.p ? [job('loot', e.by, { n: 1 })] : [])]; } },
});
// Tapeworm (el monstruo): muere y le pone un huevo al activo; si muere alguien con huevos y Tapeworm está en el descarte, vuelve.
hook('m/tapeworm', { on: { died: (st, _s, e) => { addEgg(st, `p:${e.a}`); return []; } } });
(ANY.pdie ??= []).push((st, e) => {
  const k = `p:${e.p}`;
  if (!eggsOf(st, k)) return [];
  const c = st.disc.monster.find((x) => x.id === 'm/tapeworm');
  return c ? [job('clearEggs', active(st), { k }), job('tapewormBack', active(st))] : [];
});
H.tapewormBack = (st, j) => {
  const i = st.disc.monster.findIndex((x) => x.id === 'm/tapeworm');
  if (i < 0) return;
  const slots = st.mons.map((_, s) => s).filter((s) => !st.mons[s].some((m) => inCombat(st, m)) && !st.mons[s].some((m) => def(m.id).indom));
  if (!slots.length) return;
  if (slots.length > 1 && !j.ans) { ask(st, j, { title: 'Tapeworm vuelve: ¿en qué espacio?', show: ['m/tapeworm'], opts: slots.map((s) => textOpt(String(s), `Espacio ${s + 1}`)), min: 1, max: 1, pub: `${nm(j.p)} elige un espacio` }); return; }
  const [c] = st.disc.monster.splice(i, 1);
  const m = newMon(c);
  st.mons[j.ans ? Number(j.ans[0]) : slots[0]].push(m);
  log(st, 'Tapeworm vuelve del descarte.', c.id);
  now_(st, ...onPlace(st, m));
};

// ---------- sueltas ----------
hook('m/gish', { on: { died: (_st, _s, e) => [job('choosePlayer', e.a, { then: 'famine', why: 'saltea su próximo turno', src: 'm/gish' })] } });
ABIL['t/lil-gish'] = [{
  label: 'Trabar un objeto', tap: true,
  pick: pick1((st) => one('¿Qué objeto desactivado no se recarga?', items(st, (it) => !it.charged && !!def(behave(it)).act))),
  res: (st, j) => { const f = findItem(st, P_(j.d.picks[0])); if (f) { (f.it.f ??= {}).locked = true; log(st, `${def(f.it.id).name} no se va a recargar en el próximo turno de ${nm(f.p)}.`, f.it.id); } },
}];
trinket('l/short-fuse', 'l/rainbow-tapeworm');
hook('l/short-fuse', { on: { destroyed: (_st, s) => [pickDmg(s.own!, 2, 'l/short-fuse')] } });
hook('l/rainbow-tapeworm', { on: { start: (_st, s, e) => (e.p === s.own && s.it ? [job('rainbowTape', s.own!, { item: s.it.uid })] : []) } });
H.rainbowTape = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Rainbow Tapeworm'); return; }
  if (j.roll < 4) return;
  const f = findItem(st, j.d.item);
  const opts = items(st, (it) => !it.eternal && it.uid !== j.d.item);
  if (!f || !opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Rainbow Tapeworm: ¿qué objeto copia hasta el final del turno?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const o = findItem(st, P_(j.ans[0]));
  if (o) { f.it.tmp = behave(o.it); log(st, `Rainbow Tapeworm copia ${def(o.it.id).name} hasta el final del turno.`, o.it.id); }
};

// ---------- monstruos ----------
hook('m/henry', { on: { atkroll: (_st, s, e) => (self(s, e.m) && !e.hit ? [job('henry', e.p, { mon: e.m.uid })] : []) } });
H.henry = (st, j) => {
  const f = findMon(st, j.d.mon);
  if (!f || f.slot < 0) return;
  if (st.combat?.mon === f.m.uid) st.combat = null;
  st.mons[f.slot] = st.mons[f.slot].filter((x) => x !== f.m);
  st.decks.monster.push({ uid: f.m.uid, id: f.m.id });
  log(st, 'Henry esquiva: se cancela el ataque y va al fondo del mazo de monstruos.', f.m.id);
  now_(st, job('refill', active(st)));
};
hook('m/the-bloat-promo', { on: { mhurt: (st, s, e) => (self(s, e.m) ? [job('pickPlayerDo', active(st), { title: 'The Bloat: ¿a quién le hacés 1 de daño?', alive: true, then: [job('dmg', active(st), { to: 'p:$', n: 1, src: 'm/the-bloat-promo' })] })] : []) } });
const bloatA = (st: State) => { const qs = st.seats.filter((q) => q !== active(st) && !st.P[q].dead); return qs.length ? [job('dmg', active(st), { to: `p:${randomOf(qs)}`, n: 2, src: 'm/the-bloat-promo-2' })] : []; };
hook('m/the-bloat-promo-2', { on: { enter: (st) => bloatA(st), died: (st) => bloatA(st) } });
hook('m/dick-knot', {
  mod: { ev: (_st, s, m) => (self(s, m) ? m.counters : 0), matk: (_st, s, m) => (self(s, m) ? m.counters : 0) },
  on: {
    declare: (st, s) => { s.m!.counters++; log(st, `Dick Knot! tiene ${s.m!.counters} contadores.`, 'm/dick-knot'); },
    start: (_st, s, e) => (s.m!.counters >= 6 ? [job('kill', e.p, { to: `m:${s.m!.uid}` }), job('kill', e.p, { to: `p:${e.p}` })] : []),
  },
});
hook('m/christian-broadcasts', {
  on: {
    died: (_st, _s, e) => [
      job('pickKill', e.a, { mons: true }),
      job('pickKill', e.a, { players: true }),
      job('expand', e.a, { n: 2 }),
    ],
  },
});
H.pickKill = (st, j) => {
  const opts = j.d.mons ? mons(st, (m) => !def(m.id).indom) : players(st, (q) => !st.P[q].dead);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: j.d.mons ? '"Christian Broadcasts": ¿qué monstruo muere?' : '"Christian Broadcasts": ¿qué jugador muere?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  now_(st, job('kill', j.p, { to: j.ans[0] }));
};
hook('m/corrupted-data', { on: { event: (_st, _s, e) => [job('corrupted', e.a), job('discardCard', e.a, { card: e.card })] } });
H.corrupted = (st) => {
  const qs = st.seats;
  const hands = qs.map((q) => st.P[q].hand);
  const chars = qs.map((q) => st.P[q].char);
  const ets = qs.map((q) => st.P[q].items.filter((it) => it.eternal));
  qs.forEach((q, i) => {
    const P = st.P[q];
    P.hand = hands[(i - 1 + qs.length) % qs.length];
    const from = (i + 1) % qs.length;
    P.char = chars[from];
    P.items = [...P.items.filter((it) => !it.eternal), ...ets[from]];
    P.charOn = true;
    for (const it of P.items) if (it.eternal) it.charged = true;
  });
  log(st, 'Corrupted Data: las manos pasan a la izquierda; los personajes y objetos eternos, a la derecha.', 'm/corrupted-data');
};
hook('m/dogma-2', {
  on: {
    atkroll: (st, s, e) => (self(s, e.m) && e.v === 1 ? order(st).map((q) => job('kill', e.p, { to: `p:${q}` })) : []),
    died: (st, s, e) => allMons(st).filter(({ m }) => m !== s.m && !def(m.id).indom).map(({ m }) => job('kill', e.a, { to: `m:${m.uid}` })),
  },
});
hook('m/tv-static', { on: { event: (_st, _s, e) => [job('tvStatic', e.a), job('discardCard', e.a, { card: e.card })] } });
H.tvStatic = (st, j) => {
  for (let s = 0; s < st.mons.length; s++) {
    const keep = st.mons[s].filter((m) => inCombat(st, m) || def(m.id).indom);
    for (const m of st.mons[s]) if (!keep.includes(m)) discard(st, m);
    st.mons[s] = keep;
  }
  log(st, 'TV Static: todos los monstruos van al descarte.', 'm/tv-static');
  now_(st, job('expand', j.p, { n: 1 }), job('extraAttack', j.p));
};
hook('m/ultra-pride', {
  mod: { matk: (_st, s, m) => (self(s, m) ? m.counters : 0) },
  on: {
    pdie: (st, s) => { s.m!.counters++; log(st, `Ultra Pride tiene ${s.m!.counters} contadores.`, 'm/ultra-pride'); },
    reward: (_st, _s, e) => (_s.m!.counters ? [job('loot', e.w, { n: _s.m!.counters })] : []),
  },
});

// ---------- tesoros ----------
hook('t/dads-ring', { on: { declare: (_st, s, e) => (e.p === s.own && e.m ? [job('dadsRing', s.own!, { mon: e.m.uid })] : []) } });
H.dadsRing = (st, j) => {
  if (j.roll == null) { roll(st, j, "Dad's Ring"); return; }
  const f = findMon(st, j.d.mon);
  if (j.roll >= 5 && f) { f.m.tEv--; log(st, `${monDef(f.m).name} tiene −1 de evasión hasta el final del turno.`, f.m.id); }
};
hook('t/moms-ring', { mod: { atk: (_st, s, p) => (s.own === p ? 1 : 0) }, on: { gained: (_st, s) => [job('loot', s.own!, { n: 1 })] } });
hook('t/dead-eye', { on: { mhurt: (st, s, e) => { if (e.by === s.own) { st.P[s.own!].tAtk++; log(st, `${nm(s.own!)} gana +1 de ataque hasta el final del turno.`, 't/dead-eye'); } } } });
ABIL['t/epic-fetus'] = [{
  label: '1 de daño a tres', tap: true,
  pick: (st, p, picks) => {
    if (!picks.length) return one('¿A qué monstruo?', mons(st));
    if (picks.length === 1) return one('¿A qué jugador (además de vos)?', players(st, (q) => q !== p));
    return null;
  },
  res: (st, j) => now_(st, ...[...j.d.picks, `p:${j.p}`].map((k: string) => job('dmg', j.p, { to: k, n: 1, by: j.p, src: 't/epic-fetus' }))),
}];
hook('t/marked', { on: { thrown: (st, s, e) => (e.p === s.own && e.atk && !st.P[e.p].t.marked ? [job('marked', s.own!, { r: e.r })] : []) } });
H.marked = (st, j) => {
  st.P[j.p].t.marked = true;
  const r = st.stack.find((x) => x.uid === j.d.r);
  if (!r || r.v === 5) return;
  if (!j.ans) { ask(st, j, { title: `Marked: sacaste ${r.v}`, text: '¿La cambiás a 5?', opts: YESNO, min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'yes') setRoll(st, `s:${r.uid}`, 5);
};
const meat = (st: State, s: { own: PlayerId | null; it?: { uid: string } }) => {
  if (!s.own) return false;
  const P = st.P[s.own];
  const isMeat = (id: string) => id.startsWith('t/cube-of-meat') || id === 't/ultra-flesh-kid';
  return P.items.some((it) => it.uid !== s.it?.uid && isMeat(behave(it))) || P.souls.some((x) => isMeat(x.id));
};
hook('t/cube-of-meat', { immune: immuneTo(1), mod: { atk: (st, s, p) => (s.own === p && meat(st, s) ? 1 : 0) } });
hook('t/cube-of-meat-2', { immune: immuneTo(2), mod: { hp: (st, s, p) => (s.own === p && meat(st, s) ? 1 : 0) } });
hook('t/cube-of-meat-3', { immune: (st, s, _p, v) => v === 3 || (v === 4 && meat(st, s)) });
hook('t/edens-soul', { on: { gained: (_st, s) => { if (s.it) s.it.charged = false; } } });
ABIL['t/edens-soul'] = [{ label: 'Mirar 7 tesoros y ganar 2', tap: true, destroy: true, res: (st, j) => now_(st, job('edensSoul', j.p)) }];
H.edensSoul = (st, j) => {
  if (!j.d.top) j.d.top = st.decks.treasure.splice(0, 7);
  const top: Card[] = j.d.top;
  if (!top.length) return;
  const n = Math.min(2, top.length);
  if (!j.ans) { ask(st, j, { title: "Eden's Soul: elegí 2", show: top.map((c) => c.id), opts: top.map((c) => cardOpt(c)), min: n, max: n, pub: `${nm(j.p)} mira el mazo de tesoros` }); return; }
  const pick = top.filter((c) => j.ans!.includes(c.uid));
  st.decks.treasure.push(...rshuffle(top.filter((c) => !pick.includes(c))));
  for (const c of pick) gainItem(st, j.p, c);
};
ABIL['t/glitter-bombs'] = [{
  label: 'Revelar el loot de arriba', tap: true,
  res: (st, j) => {
    const c = draw(st, 'loot');
    if (!c) return;
    st.P[j.p].hand.push(c);
    log(st, `${nm(j.p)} juega con ${def(c.id).name} a la vista: la puede jugar hasta el final del turno.`, c.id);
    atEnd(st, job('glitterBack', j.p, { uid: c.uid }));
  },
}];
H.glitterBack = (st, j) => {
  const P = st.P[j.p];
  const c = P.hand.find((x) => x.uid === j.d.uid);
  if (!c) return;
  P.hand = P.hand.filter((x) => x !== c);
  st.decks.loot.unshift(c);
  log(st, `${def(c.id).name} vuelve arriba del mazo de loot.`, c.id);
};
const plusAtk = { atks: (_st: State, s: { own: PlayerId | null }, p: PlayerId) => (s.own === p ? 1 : 0) };
hook('t/moms-heels', {
  mod: plusAtk,
  on: { preHurt: (st, s, e) => { if (e.p === s.own && e.combat && !st.P[e.p].t.heels && e.n > 0) { st.P[e.p].t.heels = true; e.n = 0; log(st, "Mom's Heels previene el daño de combate.", 't/moms-heels'); } } },
});
hook('t/moms-lipstick', { mod: { ...plusAtk, roll: (st, s, e) => (s.own === e.p && !st.P[e.p].t.rolls ? 1 : 0) } });
hook('t/moms-underwear', { mod: { ...plusAtk, atkRoll: (st, s, e) => (s.own === e.p && st.combat?.p === e.p && !st.combat!.n && (st.turn.f.atkd?.length ?? 0) > 1 ? 2 : 0) } });
ABIL['t/my-little-unicorn'] = [{ label: 'Prevenir todo el daño', tap: true, res: (st, j) => { st.P[j.p].t.unicorn = true; log(st, `${nm(j.p)} no recibe daño hasta el final del turno.`, 't/my-little-unicorn'); } }];
hook('t/my-little-unicorn', { on: { roll: (st, s, e) => { if (e.p === s.own && st.P[e.p].t.unicorn && e.v <= 3 && e.p === active(st)) { log(st, 'My Little Unicorn: sacó 1-3, termina el turno.', 't/my-little-unicorn'); cancelAllAndEnd(st); } } } });
hook('t/seraphim', { mod: { atkRoll: (st, s, e) => (s.own === e.p && [0, 2, 4].includes(st.P[e.p].t.atkRolls ?? 0) ? 1 : 0) } });
hook('t/the-stairway', { on: { declareBuy: (_st, s, e) => (e.p === s.own ? [job('mayDo', s.own!, { title: 'The Stairway: ¿mirás y ordenás las 7 de arriba del mazo de tesoros?', jobs: [job('reorder', s.own!, { deck: 'treasure', n: 7 })] })] : []) } });
const bill = (to: (e: any) => string) => (_st: State, s: { own: PlayerId | null }, e: any) => (e.by === s.own && s.own ? [job('threeDollar', s.own, { to: to(e) })] : []);
hook('t/three-dollar-bill', { on: { hurt: bill((e) => `p:${e.p}`), mhurt: bill((e) => `m:${e.m.uid}`) } });
H.threeDollar = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Three Dollar Bill'); return; }
  if (j.roll === 4 || j.roll === 5) { const P = st.P[j.p]; if (P.dmg > 0) { P.dmg--; log(st, `${nm(j.p)} se cura 1.`, 't/three-dollar-bill'); } }
  if (j.roll === 6) now_(st, job('dmg', j.p, { to: j.d.to, n: 1, src: 't/three-dollar-bill' }));
};

