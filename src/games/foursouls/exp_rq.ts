// Four Souls: Requiem (rq): personajes, objetos iniciales, loot y tesoros. Monstruos y habitaciones en exp_rq2.ts.
// Textos en docs/four-souls-expansiones.md. Las simplificaciones están anotadas ahí.
import { def, pool } from './cards';
import {
  ABIL, FX, P_, addRoll, dmgPick, items, modes, mons, one, pick1, players, pm, rechargeItem, rolls, rollFx, setRoll, shield, shopOpts,
  steal, table, G, L, T,
} from './effects';
import {
  active, allMons, ANY, behave, discard, draw, findItem, findMon, inCombat, left, log, monDef, newItem, nm, order, soulsOf,
  type Card, type State,
} from './engine';
import { ask, cancelItem, cardOpt, destroyItem, gain, gainSoul, H, job, moveItem, now_, playerOpt, roll, textOpt, YESNO } from './flow';
import { addRoll2, discardShop } from './exp_gb';
import { dmgEachMon, dmgEachPlayer, hook, immuneTo, myTurn, pickDmg, trinket } from './exp_lib';
import type { PlayerId } from '../../core/types';

const D1 = (p: PlayerId) => job('dmg', p, { to: `p:${p}`, n: 1 });
const lvl = (s: { it?: { counters: number } }) => s.it?.counters ?? 0;
const kills = (s: { own: PlayerId | null }, e: { by?: string; a: PlayerId }) => (e.by ?? e.a) === s.own;
const hi = (st: State) => Math.max(0, ...st.seats.map((q) => soulsOf(st.P[q])));

// ---------- personajes ----------
hook('c/the-baleful', { mod: { atk: (st, s, p) => { if (s.own !== p) return 0; const n = soulsOf(st.P[p]); return n >= 3 ? 2 : n >= 1 ? 1 : 0; } } });
ABIL['c/the-capricious'] = [{
  label: 'Elegir uno', tap: true,
  pick: (st, _p, picks) => (!picks.length ? one('Elegí uno', modes('Jugar un loot más este turno', 'Un objeto de tienda al descarte')) : picks.length === 1 && picks[0] === 'o1' ? one('¿Qué objeto?', shopOpts(st)) : null),
  res: (st, j) => { if (j.d.picks[0] === 'o0') { st.P[j.p].plays++; log(st, `${nm(j.p)} puede jugar un loot más.`); } else discardShop(st, Number(j.d.picks[1].slice(5))); },
}];

// ---------- objetos iniciales ----------
hook('c/book-of-virtues', {
  on: {
    mhurt: (_st, s, e) => (e.combat && e.by === s.own ? [job('virtues', s.own!)] : []),
    mdie: (_st, s, e) => (kills(s, e) ? [job('pickPlayerDo', s.own!, { title: 'Book of Virtues: ¿quién hace loot 1 con vos?', others: true, then: [job('loot', s.own!, { n: 1 }), job('loot', '$', { n: 1 })] })] : []),
  },
});
H.virtues = (st, j) => { if (j.roll == null) { roll(st, j, 'Book of Virtues'); return; } if (j.roll >= 5) now_(st, pickDmg(j.p, 1, 'c/book-of-virtues')); };
ABIL['c/classic-roller'] = [{
  label: 'Volver a tirar con 2 dados', tap: true,
  pick: (st, p, picks) => (!picks.length ? one('¿Qué tirada?', rolls(st)) : picks.length === 1 ? one('¿Quién elige cuál vale?', players(st, (q) => q !== p)) : null),
  res: (st, j) => {
    const r = st.stack.find((x) => `s:${x.uid}` === j.d.picks[0]);
    if (!r) return;
    st.P[r.p].t.dice = { n: 2, by: P_(j.d.picks[1]), src: 'c/classic-roller' };
    now_(st, job('reThrow', r.p, { r: r.uid }));
  },
}];
/** Volver a tirar una tirada de la pila con el dado de verdad (pasa por Mutant Spider, Classic Roller…). */
H.reThrow = (st, j) => {
  const r = st.stack.find((x) => x.uid === j.d.r);
  if (!r) return;
  if (j.roll == null) { roll(st, j, `${r.label} (otra vez)`, r.p); return; }
  setRoll(st, `s:${r.uid}`, j.roll);
};
hook('c/classic-roller', { on: { end: (_st, s, e) => { if (e.p === s.own && s.it) s.it.charged = true; } } });
ABIL['c/sibling-rivalry'] = [{ label: 'Elegir quién ayuda', tap: true, pick: pick1((st) => one('¿Quién tira con el activo en su próximo ataque?', players(st, (q) => q !== active(st) && !st.P[q].dead))), res: (st, j) => { st.turn.f.sibling = P_(j.d.picks[0]); log(st, `${nm(P_(j.d.picks[0]))} va a tirar también en el próximo ataque.`, 'c/sibling-rivalry'); } }];
ABIL['c/hemoptysis'] = [
  { label: 'Poner un contador', tap: true, res: (st, j) => { const f = findItem(st, j.d.item); if (f) f.it.counters++; } },
  { label: 'Ataque de un monstruo a 1', counters: 1, pick: pick1((st) => one('¿Qué monstruo?', mons(st))), res: (st, j) => { const f = findMon(st, P_(j.d.picks[0])); if (f) { f.m.tAtk -= Math.max(0, (monDef(f.m).atk ?? 0) + f.m.tAtk - 1); log(st, `${monDef(f.m).name} queda con 1 de ataque.`, f.m.id); } } },
  { label: '1 de daño a hasta 2', counters: 2, pick: pick1((st) => ({ ...one('¿A quiénes? (hasta 2)', pm(st)), min: 1, max: 2 })), res: (st, j) => now_(st, ...j.d.picks.map((k: string) => job('dmg', j.p, { to: k, n: 1, by: j.p, src: 'c/hemoptysis' }))) },
];
ABIL['c/spindown-dice'] = [{
  label: 'Destruir un objeto', tap: true, pick: pick1((st) => one('¿Qué objeto destruís?', items(st, (it) => !it.eternal))),
  res: (st, j) => { const f = findItem(st, P_(j.d.picks[0])); if (f && destroyItem(st, f.it.uid)) now_(st, job('mayDo', f.p, { title: '¿Robás un objeto de la tienda?', jobs: [job('stealShop', f.p)] })); },
}];
hook('c/spindown-dice', { on: { end: (_st, s, e) => (e.p === s.own && s.it ? [job('spindown', s.own!, { item: s.it.uid })] : []) } });
H.spindown = (st, j) => { if (j.roll == null) { roll(st, j, 'Spindown Dice'); return; } if (j.roll >= 4) rechargeItem(st, j.d.item); };
hook('c/glitch', {
  on: {
    start: (_st, s, e) => (e.p === s.own && s.it ? [job('glitch', s.own!, { item: s.it.uid })] : []),
    end: (_st, s, e) => (e.p === s.own && s.it ? [job('glitch', s.own!, { item: s.it.uid, end: true })] : []),
  },
});
H.glitch = (st, j) => {
  const f = findItem(st, j.d.item);
  if (!f) return;
  if (f.it.f?.as) delete f.it.f.as;
  const opts = shopOpts(st);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: `Glitch: ¿qué objeto de la tienda copia${j.d.end ? ' hasta tu próximo turno' : ' este turno'}?`, opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const c = st.shop[Number(j.ans[0].slice(5))];
  if (c) { (f.it.f ??= {}).as = c.id; f.it.charged = true; log(st, `Glitch copia ${def(c.id).name}.`, c.id); }
};
hook('c/sumptorium', { on: { hurt: (_st, s, e) => { if (e.p === s.own && s.it) s.it.counters++; } } });
ABIL['c/sumptorium'] = [{ label: '−1 de evasión a un monstruo', counters: 2, pick: pick1((st) => one('¿Qué monstruo?', mons(st))), res: (st, j) => { const f = findMon(st, P_(j.d.picks[0])); if (f) { f.m.tEv--; log(st, `${monDef(f.m).name} tiene −1 de evasión hasta el final del turno.`, f.m.id); } } }];
hook('c/hypercoagulation', {
  mod: { hp: (_st, s, p) => (s.own === p ? lvl(s) : 0) },
  on: {
    start: (_st, s, e) => { if (e.p === s.own && s.it) s.it.counters++; },
    end: (_st, s, e) => { if (e.p !== s.own || !s.it || s.it.counters < 3) return []; s.it.counters = 0; return [job('loot', s.own!, { n: 3 })]; },
  },
});
ABIL['c/ceremonial-blade'] = [{ label: 'Un loot más', tap: true, res: (st, j) => { st.P[j.p].plays++; log(st, `${nm(j.p)} puede jugar un loot más.`); } }];
hook('c/ceremonial-blade', {
  on: {
    end: (_st, s, e) => (e.p === s.own ? [job('loot', s.own!, { n: 1 }), job('discardLoot', s.own!, { n: 1 })] : []),
    mdie: (_st, s, e) => (kills(s, e) ? [job('loot', s.own!, { n: 1 })] : []),
  },
});
// Anima Sola (simplificado, falta el otro lado): cada dos veces que se activa vuelve a este lado y da loot 1.
ABIL['c/anima-sola'] = [{ label: 'Dar vuelta', tap: true, res: (st, j) => { const f = findItem(st, j.d.item); if (!f) return; f.it.counters = f.it.counters ? 0 : 1; if (!f.it.counters) now_(st, job('loot', j.p, { n: 1 })); else log(st, 'Anima Sola se da vuelta.', 'c/anima-sola'); } }];
ABIL['c/abyss'] = [{
  label: 'Destruir un objeto tuyo', tap: true, pick: pick1((st, p) => one('¿Qué objeto tuyo destruís?', items(st, (it, q) => q === p && !it.eternal))),
  res: (st, j) => { if (destroyItem(st, P_(j.d.picks[0]))) { const f = findItem(st, j.d.item); if (f) f.it.counters++; } },
}];
hook('c/abyss', { mod: { atk: (_st, s, p) => (s.own === p ? Math.floor(lvl(s) / 2) : 0) } });
// Flip (simplificado, falta el dorso de The Enigma): al morir, recarga el personaje, descarta la mano y loot 3.
hook('c/flip', { on: { pdied: (st, s, e) => { if (e.p !== s.own) return []; st.P[e.p].charOn = true; return [job('discardHand', e.p), job('loot', e.p, { n: 3 })]; } } });
hook('c/dead-weight', { immune: immuneTo(1), on: { end: (_st, s, e) => { if (e.p === s.own && s.it) s.it.charged = true; } } });
ABIL['c/dead-weight'] = [{ label: 'Cancelar una habilidad', tap: true, pick: pick1((st) => one('¿Qué cancelás?', st.stack.filter((x) => x.k === 'abil' || x.k === 'roll').map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))))), res: (st, j) => cancelItem(st, j.d.picks[0].slice(2)) }];
ABIL['c/gello'] = [{
  label: 'Curar y devolver el daño', tap: true,
  ok: (st) => !!st.combat && !st.combat.mon.startsWith('p:'),
  pick: pick1((st) => one('¿A qué otro monstruo le hacés el daño?', mons(st, (m) => m.uid !== st.combat?.mon))),
  res: (st, j) => {
    const f = st.combat ? findMon(st, st.combat.mon) : null;
    if (!f) return;
    const n = f.m.dmg;
    f.m.dmg = 0;
    log(st, `${monDef(f.m).name} se cura al máximo.`, f.m.id);
    if (n) now_(st, job('dmg', j.p, { to: j.d.picks[0], n, by: j.p, src: 'c/gello' }));
    if (j.p !== active(st)) { st.combat = null; st.turn.atk++; log(st, 'Se cancela el ataque; el activo puede atacar una vez más.', 'c/gello'); }
  },
}];
ABIL['c/bag-of-crafting'] = [
  { label: 'Poner un contador', discard: 1, res: (st, j) => { const f = findItem(st, j.d.item); if (f) f.it.counters++; } },
  { label: '+1 tesoro', counters: 4, res: (st, j) => now_(st, job('treasure', j.p, { n: 1 })) },
];
ABIL['c/keepers-bargain'] = [{ label: 'Plata para todos', tap: true, res: (st, j) => now_(st, job('bargain', j.p, { i: 0, n: 0 })) }];
H.bargain = (st, j) => {
  const others = order(st).filter((q) => q !== j.p);
  const q = others[j.d.i];
  if (!q) { gain(st, j.p, 1 + j.d.n); return; }
  if (!j.ans) { ask(st, j, { title: `Keeper's Bargain: ¿ganás 1¢?`, text: `Si aceptás, ${nm(j.p)} también gana 1¢ más.`, opts: YESNO, min: 1, max: 1, pub: `${nm(q)} decide` }, q); return; }
  if (j.ans[0] === 'yes') { gain(st, q, 1); j.d.n++; }
  delete j.ans; j.d.i++;
  now_(st, j);
};
hook('c/keepers-bargain', { mod: { cost: (_st, s, p) => (s.own === p ? -3 : 0) } });
hook('c/berserk', { mod: { atks: (_st, s, p) => (s.own === p ? 1 : 0) }, on: { mdie: (st, s, e) => { if (kills(s, e)) st.P[s.own!].tHp++; } } });
ABIL['c/ibs'] = [
  {
    label: 'Cancelar tu ataque o 3¢', discard: 1, pick: pick1((st, p) => one('Elegí uno', [...(st.combat?.p === p ? [textOpt('o0', 'Cancelar tu ataque')] : []), textOpt('o1', 'Ganar 3¢')])),
    res: (st, j) => { if (j.d.picks[0] === 'o0') { st.combat = null; log(st, `${nm(j.p)} cancela su ataque.`); } else gain(st, j.p, 3); },
  },
  { label: 'Cancelar un efecto', discard: 2, pick: pick1((st) => one('¿Qué cancelás?', st.stack.filter((x) => x.k === 'loot' || x.k === 'abil').map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))))), res: (st, j) => cancelItem(st, j.d.picks[0].slice(2)) },
];
ABIL['c/lemegeton'] = [{ label: '+1 tesoro', tap: true, res: (st, j) => { now_(st, job('treasure', j.p, { n: 1 })); st.P[j.p].f.lemegeton = true; } }];
hook('c/lemegeton', { on: { end: (st, s, e) => { if (e.p !== s.own || !st.P[e.p].f.lemegeton) return []; delete st.P[e.p].f.lemegeton; return [job('destroyOwn', e.p)]; } } });

// ---------- loot ----------
FX['l/a-lucky-penny'] = { res: (st, j) => { gain(st, j.p, 1); st.turn.f.lucky = true; log(st, 'Las recompensas se duplican hasta el final del turno.', 'l/a-lucky-penny'); } };
FX['l/a-sack'] = { res: (st, j) => now_(st, job('loot', j.p, { n: 3 })) };
FX['l/ace-of-diamonds'] = { res: (st, j) => gain(st, j.p, st.mons.length + st.P[j.p].hand.length) };
FX['l/algiz'] = { pick: pick1((st) => one('¿De quién?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); for (const it of st.P[q].items) if (!it.eternal) { it.eternal = true; (it.f ??= {}).algiz = true; } log(st, `Los objetos de ${nm(q)} son eternos hasta el final del turno.`, 'l/algiz'); } };
FX['l/bag-lunch'] = { res: () => {} };
hook('l/bag-lunch', { mod: { hp: (_st, s, p) => (s.own === p && lvl(s) ? 1 : 0) } });
FX['l/berkano'] = { pick: pick1((st) => one('¿Qué objeto destruís?', items(st, (it) => !it.eternal))), res: (st, j) => { const f = findItem(st, P_(j.d.picks[0])); if (f && destroyItem(st, f.it.uid)) now_(st, job('stealShop', f.p)); } };
FX['l/black-heart'] = { pick: pick1((st) => one('¿Quién?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); shield(st, `p:${q}`, 1); (st.turn.f.blackHeart ??= []).push({ q, by: j.p }); } };
trinket('l/broken-remote', 'l/callus', 'l/golden-trinket', 'l/tick', 'l/wishbone');
// Trinkets cuyo efecto está en el motor (Poker Chip, Rib of Greed, Lucky Toe).
for (const id of ['l/poker-chip', 'l/rib-of-greed', 'l/lucky-toe']) FX[id] ??= { res: () => {} };
hook('l/broken-remote', { on: { use: (st, s, e) => (e.p === s.own && e.item !== 'char' && (allMons(st).length || st.rooms.some((r) => r.length)) ? [job('brokenRemote', s.own!)] : []) } });
H.brokenRemote = (st, j) => {
  const opts = [...mons(st, (m) => !inCombat(st, m) && !def(m.id).indom && (findMon(st, m.uid)?.slot ?? -1) >= 0), ...st.rooms.flatMap((r) => (r.length && !def(r[r.length - 1].id).indom ? [{ k: `r:${r[r.length - 1].uid}`, label: def(r[r.length - 1].id).name, card: r[r.length - 1].id }] : []))];
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Broken Remote: ¿ponés algo en el descarte?', opts: [...opts, textOpt('no', 'Nada')], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  const k = j.ans[0];
  if (k.startsWith('m:')) now_(st, job('discardMonU', j.p, { uid: k.slice(2) }));
  else if (k.startsWith('r:')) now_(st, job('discardRoomU', j.p, { uid: k.slice(2) }));
};
H.discardMonU = (st, j) => { const f = findMon(st, j.d.uid); if (f && f.slot >= 0 && !inCombat(st, f.m)) { st.mons[f.slot] = st.mons[f.slot].filter((x) => x !== f.m); discard(st, f.m); log(st, `${monDef(f.m).name} va al descarte.`, f.m.id); now_(st, job('refill', active(st))); } };
hook('l/callus', { on: { preHurt: (_st, s, e) => { if (e.p === s.own && !e.combat) e.n = 0; } } });
FX['l/dads-note'] = { res: (st, j) => now_(st, job('dadsNote', j.p)) };
H.dadsNote = (st, j) => {
  const opts = st.disc.monster.filter((c) => def(c.id).kind === 'monster').map((c) => cardOpt(c));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: "Dad's Note: elegí hasta 3 monstruos del descarte", opts, min: 1, max: Math.min(3, opts.length), pub: `${nm(j.p)} elige` }); return; }
  const cs = j.ans.map((u) => st.disc.monster.find((c) => c.uid === u)!).filter(Boolean);
  st.disc.monster = st.disc.monster.filter((c) => !cs.includes(c));
  now_(st, job('placeCards', j.p, { cards: cs }));
};
FX['l/emergency-contact'] = {
  pick: pick1((st) => one('¿Qué ataque cancelás?', [...st.stack.filter((x) => x.k === 'attack' && x.d.mon && !String(x.d.mon).startsWith('p:')).map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))), ...(st.combat && !st.combat.mon.startsWith('p:') ? [textOpt('combat', 'El ataque en curso', nm(st.combat.p))] : [])])),
  res: (st, j) => {
    const k = j.d.picks[0];
    let mon: string | undefined;
    if (k === 'combat') { mon = st.combat?.mon; st.combat = null; }
    else { const x = st.stack.find((y) => `s:${y.uid}` === k); mon = x?.d.mon; if (x) cancelItem(st, x.uid); }
    const f = mon ? findMon(st, mon) : null;
    if (f && f.slot >= 0) { st.mons[f.slot] = st.mons[f.slot].filter((x) => x !== f.m); st.decks.monster.push({ uid: f.m.uid, id: f.m.id }); log(st, `${monDef(f.m).name} va al fondo del mazo de monstruos.`, f.m.id); now_(st, job('refill', active(st))); }
  },
};
FX['l/golden-trinket'] = { res: (st, j) => now_(st, job('goldMark', j.p)) };
H.goldMark = (st, j) => {
  const opts = st.P[j.p].items.filter((it) => !it.eternal && !it.gold).map((it) => ({ ...cardOpt(it), k: it.uid }));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Golden Trinket: ¿a qué objeto tuyo le ponés un contador dorado?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const f = findItem(st, j.ans[0]);
  if (f) { f.it.gold = true; log(st, `${def(f.it.id).name} tiene un contador dorado.`, f.it.id); }
};
FX['l/hagalaz'] = {
  pick: pick1((st) => one('¿Qué mazo ordenás?', [textOpt('monster', 'Monstruos'), ...(st.decks.room.length ? [textOpt('room', 'Habitaciones')] : [])])),
  res: (st, j) => now_(st, job('reorder', j.p, { deck: j.d.picks[0], n: 5 }), job('brokenRemote', j.p)),
};
FX['l/key'] = {
  pick: pick1(() => one('Elegí uno', modes('El activo puede atacar una vez más', 'La de arriba del mazo de monstruos a un espacio'))),
  res: (st, j) => now_(st, j.d.picks[0] === 'o0' ? job('extraAttack', active(st)) : job('putTopPick', j.p)),
};
FX['l/magic-marker'] = {
  pick: (st, _p, picks) => (!picks.length ? one('¿Qué tirada?', rolls(st)) : picks.length === 1 ? one('¿Sumás o restás?', [textOpt('1', '+1'), textOpt('-1', '−1')]) : null),
  res: (st, j) => addRoll(st, j.d.picks[0], Number(j.d.picks[1])),
};
FX['l/mega-bomb'] = dmgPick(2);
FX['l/pills-rq-2'] = { res: (st, j) => now_(st, job('pills3', j.p, { n: 3 })) };
H.pills3 = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Pills!'); return; }
  const v = j.roll;
  delete j.roll;
  if (v <= 2) { st.P[j.p].tAtk++; log(st, `${nm(j.p)} gana +1 de ataque hasta el final del turno.`); }
  else if (v <= 4) { st.P[j.p].tHp++; log(st, `${nm(j.p)} gana +1 de vida hasta el final del turno.`); }
  else now_(st, D1(j.p));
  if (--j.d.n > 0) roll(st, j, 'Pills!');
};
FX['l/sticky-nickel'] = { res: (st, j) => { if (j.roll == null) { roll(st, j, 'Sticky Nickel'); return; } if (j.roll >= 4) gain(st, j.p, 5); else st.turn.f.sticky = { to: left(st, j.p), uid: j.d.card?.uid }; } };
// Sticky Nickel con 1-3: en vez de ir al descarte, va a la mano del de la izquierda.
const _lootDone = H.lootDone;
H.lootDone = (st, j) => {
  const s = st.turn.f.sticky;
  if (s && j.d.card?.uid === s.uid) { delete st.turn.f.sticky; st.P[s.to].hand.push(j.d.card); log(st, `Sticky Nickel pasa a la mano de ${nm(s.to)}.`, 'l/sticky-nickel'); return; }
  _lootDone(st, j);
};
hook('l/tick', { on: { mdie: (st, s, e) => { if (!kills(s, e) || active(st) !== s.own || st.P[s.own!].t.tick) return []; st.P[s.own!].t.tick = true; const P = st.P[s.own!]; if (P.dmg > 0) P.dmg--; return [job('extraAttack', s.own!)]; } } });
FX['l/two-of-spades'] = { pick: pick1((st, p) => one('¿Con quién?', players(st, (q) => q !== p))), res: (st, j) => now_(st, job('loot', j.p, { n: st.P[P_(j.d.picks[0])].hand.length })) };
hook('l/wishbone', { on: { destroyed: (_st, s) => [job('treasure', s.own!, { n: 1 })] } });

// ---------- tesoros ----------
addRoll2('abel', (st, p, v) => { if (v >= 4) now_(st, pickDmg(p, 1, 't/abel')); });
hook('t/abel', { on: { mhurt: (_st, s, e) => (e.combat && e.by === s.own ? [job('fxRoll2', s.own!, { why: 'Abel', t: 'abel', keep: true })] : []) } });
hook('t/alabaster-box', {
  on: {
    start: (_st, s, e) => {
      if (e.p !== s.own || !s.it) return [];
      const n = ++s.it.counters;
      return n === 2 ? [job('gain', e.p, { n: 10 })] : n === 4 ? [job('loot', e.p, { n: 4 })] : n === 6 ? [job('treasure', e.p, { n: 2 })] : [];
    },
  },
});
// Auction Gavel (simplificado): una sola vuelta de ofertas, en orden de turnos.
ABIL['t/auction-gavel'] = [{ label: 'Subastar un objeto', tap: true, pick: pick1((st) => one('¿Qué objeto de la tienda subastás?', shopOpts(st))), res: (st, j) => now_(st, job('auction', j.p, { slot: j.d.picks[0], i: 0, best: 0, who: null })) }];
H.auction = (st, j) => {
  const others = order(st).filter((q) => q !== j.p);
  const q = others[j.d.i];
  if (!q) {
    if (!j.d.who) { log(st, 'Nadie ofertó.', 't/auction-gavel'); return; }
    st.P[j.d.who].cents -= j.d.best; st.P[j.p].cents += j.d.best;
    log(st, `${nm(j.d.who)} gana la subasta por ${j.d.best}¢.`, 't/auction-gavel');
    steal(st, j.d.who, j.d.slot);
    return;
  }
  const max = st.P[q].cents;
  if (max <= j.d.best) { j.d.i++; now_(st, j); return; }
  if (!j.ans) {
    const vs = Array.from({ length: Math.min(8, max - j.d.best) }, (_, k) => j.d.best + 1 + k);
    if (max > j.d.best + 8) vs.push(max);
    ask(st, j, { title: `Subasta: la mejor oferta es ${j.d.best}¢`, text: '¿Cuánto ofrecés?', opts: [textOpt('0', 'Paso'), ...vs.map((v) => textOpt(String(v), `${v}¢`))], min: 1, max: 1, pub: `${nm(q)} oferta` }, q);
    return;
  }
  const v = Number(j.ans[0]);
  if (v > j.d.best) { j.d.best = v; j.d.who = q; }
  delete j.ans; j.d.i++;
  now_(st, j);
};
hook('t/backstabber', { on: { pdie: (_st, s, e) => (e.by === s.own && e.p !== s.own ? [job('loot', s.own!, { n: 1 })] : []) } });
hook('t/ball-of-bandages', { immune: immuneTo(3) });
hook('t/battery-pack', { on: { end: (_st, s, e) => { if (e.p === s.own && s.it) s.it.counters++; } } });
ABIL['t/battery-pack'] = [{ label: 'Recargar todo de alguien', counters: 2, pick: pick1((st) => one('¿De quién recargás todos los objetos?', players(st))), res: (st, j) => now_(st, job('rechargeAll', P_(j.d.picks[0]))) }];
ABIL['t/birthright'] = [{
  label: 'Copiar un objeto eterno tuyo', tap: true, pick: pick1((st, p) => one('¿Qué objeto eterno copia?', items(st, (it, q) => q === p && it.eternal))),
  res: (st, j) => { const o = findItem(st, P_(j.d.picks[0])); const f = findItem(st, j.d.item); if (o && f) { f.it.copy = behave(o.it); f.it.charged = true; log(st, `Birthright se vuelve una copia de ${def(o.it.id).name}.`, o.it.id); } },
}];
hook('t/blood-puppy', {
  mod: { atk: (_st, s, p) => (s.own === p && lvl(s) >= 4 ? 1 : 0) },
  on: {
    pdie: (_st, s) => { if (s.it) s.it.counters++; },
    start: (_st, s, e) => (e.p !== s.own ? [] : [...(lvl(s) >= 8 ? [pickDmg(e.p, 1, 't/blood-puppy')] : []), ...(lvl(s) >= 10 ? [job('bloodPuppy', e.p)] : [])]),
  },
});
H.bloodPuppy = (st, j) => { if (j.roll == null) { roll(st, j, 'Blood Puppy'); return; } if (j.roll <= 3) now_(st, job('kill', j.p, { to: `p:${j.p}` })); };
const searchLoot = (name: string) => (st: State, p: PlayerId) => {
  const top = st.decks.loot.splice(0, 10);
  const hit = top.filter((c) => def(c.id).name.startsWith(name));
  st.P[p].hand.push(...hit);
  st.decks.loot.push(...top.filter((c) => !hit.includes(c)));
  log(st, `${nm(p)} se lleva ${hit.length} "${name}" del mazo de loot.`);
};
const fromDiscard = (name: string) => (st: State, p: PlayerId) => {
  const i = st.disc.loot.findIndex((c) => def(c.id).name.startsWith(name));
  if (i < 0) return;
  const [c] = st.disc.loot.splice(i, 1);
  st.P[p].hand.push(c);
  log(st, `${nm(p)} toma ${def(c.id).name} del descarte de loot.`, c.id);
};
hook('t/bobby-bomb', { on: { gained: (st, s) => { searchLoot('Bomb')(st, s.own!); }, start: (st, s, e) => { if (e.p === s.own) fromDiscard('Bomb')(st, e.p); } } });
hook('t/moms-bottle-of-pills', { on: { gained: (st, s) => { searchLoot('Pills')(st, s.own!); }, start: (st, s, e) => { if (e.p === s.own) fromDiscard('Pills')(st, e.p); } } });
ABIL['t/book-of-the-dead'] = [{ label: 'Un monstruo del descarte', tap: true, ok: (st) => st.disc.monster.some((c) => def(c.id).kind === 'monster'), res: (st, j) => now_(st, job('bookDead', j.p)) }];
H.bookDead = (st, j) => {
  const opts = st.disc.monster.filter((c) => def(c.id).kind === 'monster').map((c) => cardOpt(c));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Book of the Dead: ¿qué monstruo vuelve?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const i = st.disc.monster.findIndex((c) => c.uid === j.ans![0]);
  if (i >= 0) now_(st, job('placeCards', j.p, { cards: st.disc.monster.splice(i, 1) }));
};
ABIL['t/car-battery'] = [
  { label: 'Recargar hasta 3 objetos', tap: true, res: (st, j) => now_(st, job('carBattery', j.p)) },
  { label: '7¢: recargar esto', cents: 7, res: (st, j) => rechargeItem(st, j.d.item) },
];
H.carBattery = (st, j) => {
  const opts = items(st, (it) => !it.charged && it.id !== 't/car-battery' && !!def(behave(it)).act);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Car Battery: ¿qué objetos recargás? (hasta 3)', opts, min: 1, max: Math.min(3, opts.length), pub: `${nm(j.p)} elige` }); return; }
  for (const k of j.ans) rechargeItem(st, P_(k));
};
hook('t/chocolate-milk', {
  mod: { atk: (_st, s, p) => (s.own === p && lvl(s) === 2 ? 1 : 0) },
  on: { start: (_st, s, e) => { if (e.p !== s.own || !s.it) return []; s.it.counters++; if (s.it.counters < 3) return []; s.it.counters = 0; return [pickDmg(e.p, 1, 't/chocolate-milk')]; } },
});
hook('t/consolation-prize', { on: { start: (st, s, e) => { if (e.p !== s.own) return []; const n = hi(st) - soulsOf(st.P[e.p]); return n > 0 ? [job('loot', e.p, { n })] : []; } } });
hook('t/cursed-soul', {
  on: {
    start: (st, s, e) => {
      if (e.p !== s.own || !s.it) return [];
      s.it.counters++;
      if (s.it.counters >= 6) { const it = s.it; st.P[e.p].items = st.P[e.p].items.filter((x) => x !== it); log(st, 'Cursed Soul se vuelve un alma.', it.id); gainSoul(st, e.p, { uid: it.uid, id: it.id, v: 1 }); }
      return [D1(e.p)];
    },
    end: (_st, s, e) => (e.p === s.own && s.it ? [job('passItem', e.p, { item: s.it.uid })] : []),
  },
});
/** Darle este objeto a otro jugador (elige el dueño). */
H.passItem = (st, j) => {
  const f = findItem(st, j.d.item);
  if (!f || st.seats.length < 2) return;
  if (!j.ans) { ask(st, j, { title: `¿A quién le das ${def(f.it.id).name}?`, opts: st.seats.filter((q) => q !== j.p).map((q) => playerOpt(st, q)), min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  moveItem(st, f.it.uid, P_(j.ans[0]));
};
ABIL['t/eternal-d6'] = [
  { label: 'Poner un contador', tap: true, res: (st, j) => { const f = findItem(st, j.d.item); if (f) f.it.counters++; } },
  { label: '2 y 3 pasan a ser 1', counters: 2, res: (st) => { st.turn.f.ed6 = true; log(st, 'Hasta el final del turno, cada 2 o 3 que salga es un 1.', 't/eternal-d6'); } },
];
hook('t/eternal-d6', { on: { thrown: (st, _s, e) => { if (st.turn.f.ed6 && (e.base === 2 || e.base === 3)) setRoll(st, `s:${e.r}`, 1); } } });
ABIL['t/experimental-treatment'] = [{ label: 'Tirar', destroy: true, res: rollFx('Experimental Treatment', table((_s, p) => [job('kill', p, { to: `p:${p}` })], L(3), G(9), T(1), T(2), (_s, p) => [job('soulCard', p, { id: 't/experimental-treatment' })])) }];
H.soulCard = (st, j) => {
  const i = st.disc.treasure.findIndex((c) => c.id === j.d.id);
  if (i < 0) return;
  const [c] = st.disc.treasure.splice(i, 1);
  log(st, `${def(c.id).name} se vuelve un alma.`, c.id);
  gainSoul(st, j.p, { uid: c.uid, id: c.id, v: 1 });
};
hook('t/fetal-haunt', { on: { end: (st, s, e) => (e.p === s.own && st.P[e.p].hand.length ? [job('pickPlayerDo', e.p, { title: 'Fetal Haunt: ¿a quién le das un loot?', others: true, then: [job('giveLootTo', e.p, { to: '$' })] })] : []) } });
H.giveLootTo = (st, j) => now_(st, job('giveLoot', j.p, { to: j.d.to }));
ABIL['t/friendly-ball'] = [
  { label: 'Guardar un monstruo', tap: true, ok: (st, _p, d) => !findItem(st, d.item)?.it.under, pick: pick1((st) => one('¿Qué monstruo guardás?', mons(st, (m) => !inCombat(st, m) && !def(m.id).indom && (findMon(st, m.uid)?.slot ?? -1) >= 0))), res: (st, j) => { const f = findItem(st, j.d.item); const g = findMon(st, P_(j.d.picks[0])); if (!f || !g || g.slot < 0 || f.it.under) return; st.mons[g.slot] = st.mons[g.slot].filter((x) => x !== g.m); f.it.under = { uid: g.m.uid, id: g.m.id }; log(st, `${monDef(g.m).name} queda guardado en Friendly Ball.`, g.m.id); now_(st, job('refill', active(st))); } },
  { label: 'Soltar el monstruo', tap: true, ok: (st, _p, d) => !!findItem(st, d.item)?.it.under, res: (st, j) => { const f = findItem(st, j.d.item); const c = f?.it.under; if (!f || !c) return; f.it.under = null; now_(st, job('placeCards', j.p, { cards: [c] }), job('mustAttack', active(st))); } },
];
ABIL['t/friendly-sack'] = [{ label: 'Mirar 3 loot', tap: true, res: (st, j) => now_(st, job('friendlySack', j.p)) }];
H.friendlySack = (st, j) => {
  if (!j.d.top) j.d.top = st.decks.loot.splice(0, 3);
  const top: Card[] = j.d.top;
  if (!top.length) return;
  if (!j.d.mine) {
    if (!j.ans) { ask(st, j, { title: 'Friendly Sack: ¿cuál te quedás?', show: top.map((c) => c.id), opts: top.map((c) => cardOpt(c)), min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
    j.d.mine = j.ans[0]; delete j.ans;
  }
  const mine = top.find((c) => c.uid === j.d.mine)!;
  const rest = top.filter((c) => c !== mine);
  const others = st.seats.filter((q) => q !== j.p);
  if (rest.length && others.length && !j.ans) { ask(st, j, { title: 'Friendly Sack: ¿a quién le das el resto?', opts: others.map((q) => playerOpt(st, q)), min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  st.P[j.p].hand.push(mine);
  if (rest.length) { if (j.ans) st.P[P_(j.ans[0])].hand.push(...rest); else st.disc.loot.push(...rest); }
  log(st, `${nm(j.p)} se queda una carta y reparte el resto.`, 't/friendly-sack');
};
hook('t/gnawed-leaf', { on: { preHurt: (st, s, e) => { if (e.p === s.own && active(st) !== s.own) e.n = 0; } } });
hook('t/hallowed-ground', { on: { roll: (_st, s, e) => { if (e.v === 2 && s.it) s.it.counters++; } } });
ABIL['t/hallowed-ground'] = [{ label: 'El de arriba del descarte de loot', counters: 3, ok: (st) => st.disc.loot.length > 0, res: (st, j) => { const c = st.disc.loot.pop(); if (c) { st.P[j.p].hand.push(c); log(st, `${nm(j.p)} toma ${def(c.id).name} del descarte.`, c.id); } } }];
hook('t/halo-of-flies', { immune: immuneTo(1, 6) });
ABIL['t/hand-me-downs'] = [{ label: 'Loot para todos', tap: true, res: (st, j) => now_(st, ...order(st).filter((q) => q !== j.p).map((q) => job('mayDo', q, { title: `Hand-Me-Downs: ¿hacés loot 1?`, text: `Si aceptás, después le das un loot a ${nm(j.p)}.`, jobs: [job('loot', q, { n: 1 }), job('giveLoot', q, { to: j.p })] }))) }];
hook('t/handicapped-placard', { mod: { ev: (st, s) => (myTurn(st, s) ? -(hi(st) - soulsOf(st.P[s.own!])) : 0) } });
hook('t/jar-of-flies', { on: { mdie: (_st, s) => { if (s.it) s.it.counters++; } } });
ABIL['t/jar-of-flies'] = [{
  label: 'Sacar contadores', tap: true, ok: (st, _p, d) => (findItem(st, d.item)?.it.counters ?? 0) > 0,
  pick: (st, _p, picks, d) => { const n = findItem(st, d.item)?.it.counters ?? 0; if (!picks.length) return one('¿Cuántos sacás?', Array.from({ length: n }, (_, i) => textOpt(String(i + 1), String(i + 1)))); if (picks.length === 1 && Number(picks[0]) >= 3) return one('¿A qué monstruo?', mons(st)); return null; },
  res: (st, j) => { const f = findItem(st, j.d.item); const n = Number(j.d.picks[0]); if (!f) return; f.it.counters = Math.max(0, f.it.counters - n); now_(st, n >= 3 ? job('dmg', j.p, { to: j.d.picks[1], n: 1, by: j.p, src: 't/jar-of-flies' }) : job('loot', j.p, { n: 1 })); },
}];
hook('t/judas-shadow', {
  on: {
    pdie: (_st, s, e) => { if (e.p === s.own && s.it) s.it.counters += 2; },
    destroyed: (_st, s) => (s.it?.counters ? [job('gain', s.own!, { n: s.it.counters }), job('loot', s.own!, { n: s.it.counters })] : []),
  },
});
hook('t/keepers-box', {
  on: {
    gained: (st) => { st.shop.push(null, null); log(st, 'Se agregan 2 espacios a la tienda.', 't/keepers-box'); return [job('restockShop', active(st))]; },
    buy: (_st, s, e) => (e.p !== s.own && !e.deck ? [job('gain', s.own!, { n: 2 }), job('loot', s.own!, { n: 1 })] : []),
  },
});
H.restockShop = (st) => { for (let i = 0; i < st.shop.length; i++) if (!st.shop[i]) st.shop[i] = draw(st, 'treasure'); };
hook('t/keepers-penny', { on: { gained: (_st, s) => [job('gain', s.own!, { n: 9 })] } });
ABIL['t/keepers-penny'] = [{ label: 'Contador, plata y pasarlo', tap: true, res: (st, j) => { const f = findItem(st, j.d.item); if (!f) return; f.it.counters++; gain(st, j.p, f.it.counters); f.it.charged = true; now_(st, job('passItem', j.p, { item: f.it.uid })); } }];
hook('t/keepers-sack', { on: { gained: (_st, s) => [job('gain', s.own!, { n: 14 })], end: (st, s) => (s.own ? [st.P[s.own].hand.length ? job('discardLoot', s.own, { n: 1 }) : job('dmg', s.own, { to: `p:${s.own}`, n: 2, src: 't/keepers-sack' })] : []) } });
ABIL['t/keepers-sack'] = [{ label: '4¢: pasarlo', cents: 4, res: (st, j) => now_(st, job('passItem', j.p, { item: j.d.item })) }];
hook('t/lil-chest', { on: { mdie: (_st, s, e) => (kills(s, e) ? [job('fxRoll2', s.own!, { why: 'Lil Chest', t: 'lilChest', keep: true })] : []) } });
addRoll2('lilChest', (st, p, v) => { if (v <= 2) gain(st, p, 2); else if (v <= 4) now_(st, job('loot', p, { n: 2 }), job('topLootBack', p)); else now_(st, job('rechargeAll', p)); });
H.topLootBack = (st, j) => {
  const P = st.P[j.p];
  if (!P.hand.length) return;
  if (!j.ans) { ask(st, j, { title: '¿Qué loot ponés arriba del mazo?', opts: P.hand.map((c) => cardOpt(c)), min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const c = P.hand.find((x) => x.uid === j.ans![0]);
  if (c) { P.hand = P.hand.filter((x) => x !== c); st.decks.loot.unshift(c); }
};
hook('t/lodestone', { on: { roll: (_st, s, e) => (e.v === 3 ? [job('lodestone', s.own!)] : []) } });
H.lodestone = (st, j) => {
  const opts = mons(st);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Lodestone: ¿qué monstruo tiene −1 de evasión?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const f = findMon(st, P_(j.ans[0]));
  if (f) f.m.tEv--;
};
hook('t/lunch', { mod: { hp: (_st, s, p) => (s.own === p ? 1 : 0) } });
ABIL['t/magic-skin'] = [{ label: '+1 tesoro y pasarlo', tap: true, res: (st, j) => { const f = findItem(st, j.d.item); if (!f) return; f.it.counters++; f.it.charged = true; now_(st, job('treasure', j.p, { n: 1 }), job('passItem', j.p, { item: f.it.uid })); } }];
hook('t/magic-skin', { on: { start: (_st, s, e) => (e.p === s.own && s.it ? [job('magicSkin', e.p, { item: s.it.uid })] : []) } });
H.magicSkin = (st, j) => {
  const f = findItem(st, j.d.item);
  if (!f) return;
  if (j.roll == null) { roll(st, j, 'Magic Skin'); return; }
  if (j.roll < f.it.counters) { log(st, 'Magic Skin: se destruyen todos los objetos.', 't/magic-skin'); for (const it of st.P[j.p].items.slice()) destroyItem(st, it.uid); }
};
ABIL['t/mama-mega'] = [{ label: '3 de daño a todos', tap: true, destroy: true, res: (st, j) => now_(st, ...dmgEachMon(st, j.p, 3, 't/mama-mega'), ...dmgEachPlayer(st, j.p, 3, 't/mama-mega')) }];
ABIL['t/marbles'] = [{
  label: 'Un contador más o menos', tap: true,
  pick: (st, _p, picks) => (!picks.length ? one('¿A qué carta?', [...items(st, (it) => !it.eternal && it.counters > 0), ...mons(st, (m) => m.counters > 0)]) : picks.length === 1 ? one('¿Ponés o sacás?', [textOpt('1', 'Poner uno'), textOpt('-1', 'Sacar uno')]) : null),
  res: (st, j) => { const [k, n] = [j.d.picks[0], Number(j.d.picks[1])]; const it = k.startsWith('i:') ? findItem(st, k.slice(2))?.it : null; const m = k.startsWith('m:') ? findMon(st, k.slice(2))?.m : null; const x = it ?? m; if (x) x.counters = Math.max(0, x.counters + n); },
}];
ABIL['t/member-card'] = [{ label: 'Mirar 3 tesoros', tap: true, res: (st, j) => now_(st, job('reorder', j.p, { deck: 'treasure', n: 3 }), job('shopDiscardPick', j.p)) }];
H.shopDiscardPick = (st, j) => {
  const opts = shopOpts(st);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: '¿Qué objeto de la tienda va al descarte?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  discardShop(st, Number(j.ans[0].slice(5)));
};
hook('t/member-card', { mod: { cost: (_st, s, p) => (s.own === p ? -4 : 0) } });
ABIL['t/pageant-boy'] = [{ label: 'Tirar: 4× en ¢', destroy: true, res: (st, j) => { if (j.roll == null) { roll(st, j, 'Pageant Boy'); return; } gain(st, j.p, 4 * j.roll); } }];
hook('t/playdough-cookie', { on: { start: (_st, s, e) => (e.p === s.own ? [job('cookie', e.p)] : []) } });
H.cookie = (st, j) => {
  const opts = items(st, (it) => !it.eternal);
  if (!j.d.k) {
    if (!j.ans) { ask(st, j, { title: 'Playdough Cookie: ¿a qué objeto le cambiás un contador?', text: 'Si no elegís, ganás 1¢.', opts: [...opts, textOpt('no', 'Ninguno: gano 1¢')], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
    if (j.ans[0] === 'no') { gain(st, j.p, 1); return; }
    j.d.k = j.ans[0]; delete j.ans;
  }
  const f = findItem(st, P_(j.d.k));
  if (!f) return;
  if (!j.ans) { ask(st, j, { title: `${def(f.it.id).name}: ¿ponés o sacás?`, opts: [textOpt('1', 'Poner uno'), ...(f.it.counters ? [textOpt('-1', 'Sacar uno')] : [])], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  f.it.counters = Math.max(0, f.it.counters + Number(j.ans[0]));
};
hook('t/punching-bag', { mod: { hp: (_st, s, p) => (s.own === p ? 2 : 0) }, on: { gained: (_st, s) => { if (s.it && !s.it.mon) s.it.mon = { uid: `${s.it.uid}b`, id: 't/punching-bag', dmg: 0, tAtk: 0, tEv: 0, shields: [], bra: false, hits: 0, counters: 0 }; } } });
hook('t/r-key', { on: { gained: (_st, s) => { if (s.it) s.it.charged = false; } } });
ABIL['t/r-key'] = [{ label: 'Destruir todas las almas', tap: true, destroy: true, res: (st) => { for (const q of st.seats) { const P = st.P[q]; for (const s of P.souls) discard(st, s); P.souls = []; } log(st, 'R Key: se destruyen todas las almas.', 't/r-key'); now_(st, ...order(st).flatMap((q) => [job('discardHand', q), job('loot', q, { n: 3 })])); } }];
ABIL['t/red-key'] = [{
  label: 'Mirar 3 y poner una', tap: true, ok: (st) => !st.combat,
  pick: pick1((st) => one('¿Qué mazo?', [textOpt('monster', 'Monstruos'), ...(st.decks.room.length ? [textOpt('room', 'Habitaciones')] : [])])),
  res: (st, j) => now_(st, job('redKey', j.p, { deck: j.d.picks[0] })),
}];
H.redKey = (st, j) => {
  const k = j.d.deck as 'monster' | 'room';
  const top = st.decks[k].slice(0, 3);
  if (!top.length) return;
  const ok = top.filter((c) => k === 'room' || def(c.id).kind === 'monster');
  if (!j.ans) { ask(st, j, { title: 'Red Key: ¿ponés una en juego?', show: top.map((c) => c.id), opts: [...ok.map((c) => cardOpt(c)), textOpt('no', 'Ninguna')], min: 1, max: 1, pub: `${nm(j.p)} mira el mazo` }); return; }
  const c = ok.find((x) => x.uid === j.ans![0]);
  if (!c) return;
  st.decks[k] = st.decks[k].filter((x) => x !== c);
  if (k === 'monster') { now_(st, job('placeCards', j.p, { cards: [c] })); return; }
  const r = st.rooms.findIndex((x) => x.length) >= 0 ? st.rooms.findIndex((x) => x.length) : 0;
  const old = st.rooms[r]?.pop();
  if (old) st.disc.room.push({ uid: old.uid, id: old.id });
  st.decks.room.unshift(c);
  now_(st, job('refillRoom', j.p));
};
hook('t/rock-bottom', {
  on: {
    gained: (st, s) => { if (s.it) s.it.counters = st.P[s.own!].hand.length; },
    end: (st, s, e) => (e.p === s.own && st.P[e.p].hand.length < lvl(s) ? [job('loot', e.p, { n: 2 })] : []),
  },
});
hook('t/sacrificial-dagger', { on: { roll: (_st, s, e) => { if (e.v === 1 && s.it) s.it.counters++; } } });
ABIL['t/sacrificial-dagger'] = [{ label: '1 de daño', counters: 3, ...dmgPick(1) }];
hook('t/spelunker-hat', { on: { start: (_st, s, e) => (e.p === s.own ? [job('pickDeckDo', e.p, { title: 'Spelunker Hat: ¿ordenás las 3 de arriba de un mazo?', then: 'reorder', x: { n: 3 }, may: true })] : []) } });
ABIL['t/the-clicker'] = [{
  label: 'Cambiar de personaje', tap: true, destroy: true,
  pick: pick1((st) => one('¿Qué personaje?', pool('char', st.opts.exps).filter((c) => !st.seats.some((q) => st.P[q].char === c.id)).map((c) => ({ k: c.id, label: c.name, card: c.id })))),
  res: (st, j) => {
    const P = st.P[j.p];
    const id = j.d.picks[0];
    const old = def(P.char).start;
    if (old) P.items = P.items.filter((it) => it.id !== old);
    P.char = id;
    const s = def(id).start;
    if (s) P.items.push({ ...newItem({ uid: `${j.d.item}c`, id: s }, true), charged: true });
    log(st, `${nm(j.p)} ahora es ${def(id).name}.`, id);
  },
}];
ABIL['t/the-jar'] = [{ label: '4¢: prevenir 1', cents: 4, pick: pick1((st) => one('¿Quién?', pm(st))), res: (st, j) => shield(st, j.d.picks[0], 1) }];
hook('t/trick-penny', {
  mod: { cost: (_st, s, p) => (s.own === p ? -1 : 0) },
  on: { buy: (_st, s, e) => (e.p === s.own ? [job('gain', s.own!, { n: 1 })] : []), end: (_st, s, e) => (e.p === s.own ? [job('gain', s.own!, { n: 1 })] : []) },
});
const plus1 = (_st: State, s: { it?: { counters: number } }) => { if (s.it) s.it.counters++; };
hook('t/ultra-flesh-kid', {
  on: {
    mdie: plus1, pdie: plus1,
    end: (st, s, e) => { if (e.p !== s.own || !s.it || s.it.counters < 12) return; const it = s.it; st.P[e.p].items = st.P[e.p].items.filter((x) => x !== it); log(st, 'Ultra Flesh Kid! se vuelve un alma.', it.id); gainSoul(st, e.p, { uid: it.uid, id: it.id, v: 1 }); },
  },
});
ABIL['t/undefined'] = [{
  label: 'Copiar un objeto de la tienda', tap: true, pick: pick1((st) => one('¿Qué objeto copia?', shopOpts(st))),
  res: (st, j) => { const f = findItem(st, j.d.item); const c = st.shop[Number(j.d.picks[0].slice(5))]; if (f && c) { (f.it.f ??= {}).as = c.id; f.it.charged = true; log(st, `Undefined se vuelve una copia de ${def(c.id).name}.`, c.id); } },
}];
hook('t/undefined', { on: { start: (_st, s, e) => { if (e.p !== s.own || !s.it) return []; if (s.it.f?.as) delete s.it.f.as; return [job('mayDo', e.p, { title: 'Undefined: ¿descartás un objeto de la tienda?', jobs: [job('shopDiscardPick', e.p)] })]; } } });
ABIL['t/x-ray-vision'] = [{ label: 'Mirar una mano y un mazo', tap: true, pick: pick1((st, p) => one('¿Qué mano mirás?', players(st, (q) => q !== p))), res: (st, j) => now_(st, job('lookHand', j.p, { from: P_(j.d.picks[0]) }), job('pickDeckDo', j.p, { title: 'X-Ray Vision: ¿qué mazo mirás?', then: 'smartFly' })) }];
hook('t/x-ray-vision', { on: { end: (_st, s, e) => { if (e.p === s.own && s.it) s.it.charged = true; } } });

// Lo que pasa con Black Heart cuando muere el elegido.
(ANY.pdie ??= []).push((st, e) => {
  const bh: { q: PlayerId; by: PlayerId }[] = st.turn.f.blackHeart ?? [];
  return bh.filter((x) => x.q === e.p).flatMap((x) => dmgEachPlayer(st, x.by, 2, 'l/black-heart', [x.q, x.by]));
});
// Algiz: los objetos vuelven a no ser eternos al final del turno.
(ANY.end ??= []).push((st) => { for (const q of st.seats) for (const it of st.P[q].items) if (it.f?.algiz) { it.eternal = false; delete it.f.algiz; } });

