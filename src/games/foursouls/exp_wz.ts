// Four Souls: Warp Zone (wz). Personajes, objetos iniciales, loot, monstruos y tesoros.
// Textos en docs/four-souls-expansiones.md. Las simplificaciones están anotadas ahí.
import { def } from './cards';
import {
  ABIL, FX, P_, addRoll, dmgPick, items, modes, mons, one, pick1, players, pm, rechargeItem, rolls, rollFx, setRoll, shopOpts,
  stealRandomLoot, steal, type Fx, type Out,
} from './effects';
import {
  active, allMons, ANY, findItem, findMon, inCombat, left, log, monDef, newMon, nm, order, right, rshuffle, soulsOf,
  type Card, type Job, type State,
} from './engine';
import {
  ask, atEnd, cancelAllAndEnd, cancelItem, cardOpt, destroyItem, discardMon, gain, gainItem, H, job, layer, moveItem, now_, onPlace, playerOpt, roll, textOpt, winGame, YESNO,
} from './flow';
import { addRoll2, discardShop } from './exp_gb';
import { dmgEachPlayer, hook, immuneTo, myTurn, pickDmg, randomOf, voteOpts } from './exp_lib';
import type { PlayerId } from '../../core/types';

const self = (s: { m?: unknown }, m: unknown) => s.m === m;
const D1 = (p: PlayerId) => job('dmg', p, { to: `p:${p}`, n: 1 });

// ---------- piezas comunes ----------
/** Jugar una copia de un loot (no es una carta: al terminar no va a ningún lado). No usa jugada de loot. */
export const playCopy = (p: PlayerId, id: string) => job('prep', p, { kind: 'loot', id, picks: [], copy: true });
H.playCopy = (st, j) => { layer(st, [playCopy(j.p, j.d.id)]); };
/** Un loot que se puede copiar: no trinket ni emboscada, y con efecto. */
const copyable = (id: string) => !def(id).trinket && !def(id).ambush && !!(FX[id] ?? FX[def(id).same ?? '']);
/** Un monstruo muerto (en el descarte o como alma) se vuelve un objeto del jugador. */
H.becomeItem = (st, j) => {
  const u: string = j.d.uid;
  let c: Card | undefined;
  const i = st.disc.monster.findIndex((x) => x.uid === u);
  if (i >= 0) [c] = st.disc.monster.splice(i, 1);
  else for (const q of st.seats) { const s = st.P[q].souls.find((x) => x.uid === u); if (s) { st.P[q].souls = st.P[q].souls.filter((x) => x !== s); c = { uid: s.uid, id: s.id }; } }
  if (!c) return;
  log(st, `${def(c.id).name} se vuelve un objeto.`, c.id);
  gainItem(st, j.p, c, { uid: c.uid, id: c.id, charged: true, counters: 0, eternal: false });
};
/** Poner cartas del mazo de monstruos en espacios no atacados (se elige el espacio de cada una). */
H.placeCards = (st, j) => {
  const cs: Card[] = j.d.cards;
  const c = cs[0];
  if (!c) return;
  const slots = st.mons.map((_, i) => i).filter((i) => !st.mons[i].some((m) => inCombat(st, m)) && !st.mons[i].some((m) => def(m.id).indom));
  if (slots.length > 1 && !j.ans) { ask(st, j, { title: `¿Dónde ponés a ${def(c.id).name}?`, show: [c.id], opts: slots.map((i) => textOpt(String(i), `Espacio ${i + 1}`)), min: 1, max: 1, pub: `${nm(j.p)} elige un espacio` }); return; }
  const s = j.ans ? Number(j.ans[0]) : slots[0] ?? 0;
  delete j.ans;
  cs.shift();
  const m = newMon(c);
  if (j.d.counters) m.counters = j.d.counters;
  st.mons[s].push(m);
  log(st, `${def(c.id).name} aparece en un espacio.`, c.id);
  now_(st, ...onPlace(st, m), ...(cs.length ? [j] : []));
};
/** Sacar una carta del descarte de monstruos (o de las almas) para volver a ponerla en la mesa. */
function takeBack(st: State, u: string): Card | null {
  const i = st.disc.monster.findIndex((x) => x.uid === u);
  if (i >= 0) return st.disc.monster.splice(i, 1)[0];
  for (const q of st.seats) { const s = st.P[q].souls.find((x) => x.uid === u); if (s) { st.P[q].souls = st.P[q].souls.filter((x) => x !== s); return { uid: s.uid, id: s.id }; } }
  return null;
}
H.backToSlot = (st, j) => { const c = takeBack(st, j.d.uid); if (c) now_(st, job('placeCards', j.p, { cards: [c], counters: j.d.counters })); };
/** Robar un objeto de la tienda (recompensa de Javon y Shopkeeper). */
H.stealShop = (st, j) => {
  const opts = shopOpts(st);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: '¿Qué objeto de la tienda te llevás?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige un objeto` }); return; }
  steal(st, j.p, j.ans[0]);
};

// ---------- personajes ----------
ABIL['c/baba'] = [{
  label: 'Copiar un loot ajeno', tap: true,
  pick: pick1((st, p) => one('¿Qué mano mirás?', players(st, (q) => q !== p && st.P[q].hand.length > 0))),
  res: (st, j) => now_(st, job('baba', j.p, { from: P_(j.d.picks[0]) })),
}];
H.baba = (st, j) => {
  const hand = st.P[j.d.from].hand;
  if (!hand.length) return;
  const ok = hand.filter((c) => copyable(c.id));
  if (!j.ans) { ask(st, j, { title: `La mano de ${nm(j.d.from)}`, text: 'Elegí uno: jugás una copia ahora, sin usar jugada de loot.', show: hand.map((c) => c.id), opts: [...ok.map((c) => cardOpt(c)), textOpt('no', 'Ninguno')], min: 1, max: 1, pub: `${nm(j.p)} mira la mano de ${nm(j.d.from)}` }); return; }
  const c = ok.find((x) => x.uid === j.ans![0]);
  if (c) layer(st, [playCopy(j.p, c.id)]);
};
ABIL['c/blind-johnny'] = [{ label: 'Que te den un loot', tap: true, pick: pick1((st, p) => one('¿Quién te da un loot?', players(st, (q) => q !== p && st.P[q].hand.length > 0))), res: (st, j) => now_(st, job('giveLoot', P_(j.d.picks[0]), { to: j.p })) }];
ABIL['c/caprain-viridian'] = [{ label: 'Recargar un objeto eterno', tap: true, pick: pick1((st) => one('¿Qué objeto eterno recargás?', items(st, (it) => it.eternal && !it.charged))), res: (st, j) => rechargeItem(st, P_(j.d.picks[0])) }];
ABIL['c/quote'] = [{ label: 'Dar vuelta y recargar', tap: true, pick: pick1((st, p) => one('¿Qué objeto eterno tuyo?', items(st, (it, q) => q === p && it.eternal))), res: (st, j) => { const f = findItem(st, P_(j.d.picks[0])); if (f) { f.it.charged = false; f.it.charged = true; log(st, `${def(f.it.id).name} se da vuelta y se recarga.`, f.it.id); } } }];
ABIL['c/steven'] = [{ label: 'Loot de más por almas', tap: true, res: (st, j) => { const n = soulsOf(st.P[j.p]); st.P[j.p].plays += n; log(st, `${nm(j.p)} puede jugar ${n} loot más.`); } }];

// ---------- objetos iniciales ----------
// Possession (simplificado): al inicio de tu turno podés elegir otro jugador; se recargan sus objetos y al final de tu turno hace loot 2.
hook('c/possession', { on: { start: (_st, s, e) => (e.p === s.own ? [job('possess', s.own!)] : []) } });
H.possess = (st, j) => {
  const opts = st.seats.filter((q) => q !== j.p).map((q) => playerOpt(st, q));
  if (!j.ans) { ask(st, j, { title: 'Possession: ¿a quién poseés?', text: 'Se recargan sus objetos y al final de tu turno hace loot 2.', opts: [...opts, textOpt('no', 'A nadie')], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  if (j.ans[0] === 'no') return;
  const q = P_(j.ans[0]);
  for (const it of st.P[q].items) it.charged = true;
  log(st, `${nm(j.p)} posee a ${nm(q)}: se recargan sus objetos.`, 'c/possession');
  atEnd(st, job('loot', q, { n: 2 }));
};
hook('c/is-you', { on: { start: (_st, s, e) => (e.p === s.own && s.it ? [job('isYou', s.own!, { item: s.it.uid })] : []) } });
H.isYou = (st, j) => {
  const f = findItem(st, j.d.item);
  if (!f) return;
  if (f.it.f?.as) delete f.it.f.as;
  const opts = items(st, (it, q) => q !== j.p && it.eternal);
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Is You: ¿qué objeto eterno copiás hasta tu próximo turno?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const o = findItem(st, P_(j.ans[0]));
  if (o) { (f.it.f ??= {}).as = o.it.id; log(st, `Is You copia ${def(o.it.id).name}.`, o.it.id); }
};
ABIL['c/johnnys-knives'] = [{ label: '1 de daño', tap: true, ...dmgPick(1) }];
hook('c/johnnys-knives', { on: { pdie: (st, s, e) => { if (e.p !== s.own && s.it && !s.it.charged) { s.it.charged = true; log(st, "Se recarga Johnny's Knives.", 'c/johnnys-knives'); } } } });
ABIL['c/bow-and-arrow'] = [{ label: 'Contador de caza', tap: true, pick: pick1((st) => one('¿A qué monstruo?', mons(st, (m) => !m.hunt))), res: (st, j) => { const f = findMon(st, P_(j.d.picks[0])); if (f) { f.m.hunt = true; log(st, `${monDef(f.m).name} tiene un contador de caza.`, f.m.id); } } }];
hook('c/bow-and-arrow', { on: { mdie: (_st, s, e) => (e.m.hunt ? [job('gain', s.own!, { n: 3 })] : []) } });
hook('c/girlfriend', {
  mod: { hp: (_st, s, p) => (s.own === p && s.it ? Math.floor(s.it.counters / 2) : 0) },
  on: {
    roll: (st, s, e) => { if (e.p === s.own && e.same && active(st) === e.p && s.it) { s.it.counters++; log(st, `Girlfriend sube a ${s.it.counters}.`, 'c/girlfriend'); } },
    pdie: (_st, s, e) => { if (e.p === s.own && s.it) s.it.counters -= Math.floor(s.it.counters / 2); },
  },
});
ABIL['c/girlfriend'] = [{ label: 'Restar 1 a una tirada', tap: true, pick: pick1((st) => one('¿A qué tirada le restás 1?', rolls(st))), res: (st, j) => addRoll(st, j.d.picks[0], -1) }];
hook('c/strange-marble', {
  on: {
    mdie: (_st, s) => [job('recharge', s.own!, { src: 'c/strange-marble', may: true })],
    pdie: (_st, s) => [job('recharge', s.own!, { src: 'c/strange-marble', may: true })],
    start: (_st, s, e) => (e.p === s.own ? [job('mayDo', s.own!, { title: 'Strange Marble: ¿revelás la de arriba del mazo de loot?', jobs: [job('marble', s.own!)] })] : []),
  },
});
H.marble = (st) => {
  const c = st.decks.loot[0];
  if (!c) return;
  log(st, `Strange Marble revela ${def(c.id).name}.`, c.id);
  if (!copyable(c.id)) return;
  now_(st, ...order(st).map((q) => job('mayDo', q, { title: `¿Jugás una copia de ${def(c.id).name}?`, text: 'No usa tu jugada de loot.', jobs: [job('playCopy', q, { id: c.id })] })));
};
ABIL['c/gravity'] = [{ label: 'Dar vuelta una tirada', tap: true, pick: pick1((st) => one('¿Qué tirada das vuelta?', rolls(st), 'Pasa a ser 7 menos lo que salió.')), res: (st, j) => { const r = st.stack.find((x) => `s:${x.uid}` === j.d.picks[0]); if (r) setRoll(st, j.d.picks[0], 7 - r.v!); } }];
const rechargeAtEnd = (id: string) => hook(id, { on: { end: (_st, s, e) => { if (e.p === s.own && s.it) s.it.charged = true; } } });
rechargeAtEnd('c/gravity');
ABIL['c/emergency-meeting'] = [{ label: 'Votación', tap: true, res: (st, j) => now_(st, job('voteFor', j.p, { box: `em${st.ti}`, title: 'Emergency Meeting!: ¿quién recibe 1 de daño?', opts: voteOpts(st, true), then: 'dmg1', src: 'c/emergency-meeting' })) }];
rechargeAtEnd('c/emergency-meeting');
// The Real Left Hand (simplificado): sumá o restá 1 a una tirada.
ABIL['c/the-real-left-hand'] = [{
  label: '±1 a una tirada', tap: true,
  pick: (st, _p, picks) => (!picks.length ? one('¿Qué tirada?', rolls(st)) : picks.length === 1 ? one('¿Sumás o restás?', [textOpt('1', '+1'), textOpt('-1', '−1')]) : null),
  res: (st, j) => addRoll(st, j.d.picks[0], Number(j.d.picks[1])),
}];
hook('c/spelunking-pack', { on: { mdie: (_st, s, e) => { if ((e.by ?? e.a) === s.own && s.it) s.it.counters += 2; } } });
ABIL['c/spelunking-pack'] = [{
  label: 'Usar un contador', counters: 1,
  pick: (st, p, picks) => {
    if (!picks.length) return one('Elegí uno', modes('+1 a una tirada tuya', 'Ganar 3¢', 'Un objeto de la tienda al descarte'));
    if (picks.length === 1 && picks[0] === 'o0') return one('¿Qué tirada?', rolls(st, (r) => r.p === p));
    if (picks.length === 1 && picks[0] === 'o2') return one('¿Qué objeto?', shopOpts(st));
    return null;
  },
  res: (st, j) => {
    const [m, t] = j.d.picks;
    if (m === 'o0') addRoll(st, t, 1);
    else if (m === 'o1') gain(st, j.p, 3);
    else discardShop(st, Number(t.slice(5)));
  },
}];
hook('c/football', { on: { end: (st, s, e) => (e.p === s.own ? order(st).filter((q) => q !== s.own).map((q) => job('loot', q, { n: 2 })) : []) } });
ABIL['c/football'] = [{
  label: 'Pasarla y tirar', tap: true, pick: pick1((st, p) => one('¿A quién se la pasás?', players(st, (q) => q !== p))),
  res: (st, j) => {
    if (j.roll == null) { const f = findItem(st, j.d.item); if (f) moveItem(st, f.it.uid, P_(j.d.picks[0])); roll(st, j, 'Football'); return; }
    if (j.roll <= 4) now_(st, ...order(st).map((q) => job('loot', q, { n: 1 })));
    else now_(st, job('discardLoot', j.p, { n: 2 }), ...order(st).filter((q) => ['c/johnny', 'c/blind-johnny'].includes(st.P[q].char)).map((q) => job('loot', q, { n: 2 })));
  },
}];
hook('c/hunky-boys', { mod: { hp: (st, s, p) => (s.own === p && active(st) !== p ? 1 : 0) } });
ABIL['c/polar-star'] = [{
  label: 'Contador o ataque', tap: true, pick: pick1(() => one('Elegí uno', modes('Poner un contador', 'Sacar todos: +1 a tu próxima tirada de ataque por cada uno'))),
  res: (st, j) => {
    const f = findItem(st, j.d.item);
    if (!f) return;
    if (j.d.picks[0] === 'o0') { f.it.counters++; log(st, `Polar Star tiene ${f.it.counters} contadores.`, 'c/polar-star'); return; }
    const n = f.it.counters;
    f.it.counters = 0;
    st.P[j.p].t.nAtk = (st.P[j.p].t.nAtk ?? 0) + n;
    log(st, `${nm(j.p)} suma +${n} a su próxima tirada de ataque.`, 'c/polar-star');
  },
}];
// Rusty Spoons (simplificado): el loot al azar va a tu mano y podés jugar uno más.
hook('c/rusty-spoons', { on: { start: (st, s, e) => (e.p === s.own ? order(st).map((q) => job('loot', q, { n: 1 })) : []) } });
ABIL['c/rusty-spoons'] = [{ label: 'Sacarle un loot', tap: true, pick: pick1((st) => one('¿A quién?', players(st, (q) => st.P[q].hand.length > 0))), res: (st, j) => { const q = P_(j.d.picks[0]); if (q !== j.p) stealRandomLoot(st, j.p, q); st.P[j.p].plays++; } }];
rechargeAtEnd('c/rusty-spoons');
const plusCounter = (_st: State, s: { it?: { counters: number } }) => { if (s.it) s.it.counters++; };
hook('c/lil-steven', { on: { mdie: plusCounter, pdie: plusCounter } });
ABIL['c/lil-steven'] = [{ label: 'Turno extra', counters: 10, res: (st) => { st.turn.again = true; log(st, `${nm(active(st))} va a jugar un turno extra.`, 'c/lil-steven'); } }];
hook('c/focus', {
  mod: { atkRoll: (st, s, e) => (s.own === e.p && (s.it?.counters ?? 0) >= 1 && !st.P[e.p].t.atkRolls ? 1 : 0) },
  on: {
    soul: (st, s, e) => { if (e.p === s.own && s.it) { s.it.counters++; log(st, `Focus sube a nivel ${s.it.counters}.`, 'c/focus'); } },
    start: (st, s, e) => { if (e.p === s.own && (s.it?.counters ?? 0) >= 2) st.P[e.p].f.focus = true; },
    preHurt: (st, s, e) => { if (e.p === s.own && (s.it?.counters ?? 0) >= 3 && !st.P[e.p].t.focus && e.n > 0) { st.P[e.p].t.focus = true; e.n = 0; } },
  },
});
hook('c/ring-of-the-snake', { on: { declare: (st, s, e) => { if (e.p !== s.own) return []; st.P[e.p].charOn = true; return [job('loot', e.p, { n: 1 })]; } } });
ABIL['c/pop-pop'] = [{
  label: 'Copiar un loot', tap: true,
  pick: pick1((st) => one('¿Qué loot copiás?', st.stack.filter((x) => x.k === 'loot' && x.id && copyable(x.id)).map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))))),
  res: (st, j) => { const x = st.stack.find((y) => `s:${y.uid}` === j.d.picks[0]) ?? null; const id = x?.id ?? j.d.copyId; if (id) layer(st, [playCopy(j.p, id)]); },
}];

// ---------- loot ----------
FX['l/bible-thump'] = { res: (st, j) => now_(st, job('loot', j.p, { n: 2 + 2 * (st.turn.f.deaths ?? 0) })) };
FX['l/blanks'] = { pick: pick1((st) => one('¿Quién previene el próximo daño?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); st.P[q].t.blanks = true; st.P[q].t.blanksBy = j.p; log(st, `${nm(q)} va a prevenir el próximo daño y devolverlo.`, 'l/blanks'); } };
FX['l/cheep-cheep-cheep'] = { pick: pick1((st) => one('¿Quién es la Gallina?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); st.P[q].f.cheep = true; log(st, `${nm(q)} es la Gallina: los demás tienen que atacarle en su turno.`, 'l/cheep-cheep-cheep'); } };
FX['l/chunk-of-amber'] = { res: (st, j) => { if (j.roll == null) { roll(st, j, 'Chunk of Amber'); return; } gain(st, j.p, 2 * j.roll); } };
FX['l/cow-on-a-trash-farm'] = { pick: pick1((st) => one('¿Quién es la Vaca?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); st.P[q].f.cow = true; log(st, `${nm(q)} es la Vaca: su personaje y sus objetos pierden las habilidades hasta su próximo turno.`, 'l/cow-on-a-trash-farm'); } };
FX['l/demon-form'] = { res: (st, j) => now_(st, job('tAtkUp', j.p, { n: 2 })) };
FX['l/fiend-fire'] = {
  res: (st, j) => {
    const n = st.P[j.p].hand.length;
    log(st, `${nm(j.p)} descarta su mano: ${n} de daño para repartir.`, 'l/fiend-fire');
    now_(st, job('discardHand', j.p), ...Array.from({ length: n }, () => pickDmg(j.p, 1, 'l/fiend-fire')));
  },
};
/** Emboscada: la carta se vuelve un monstruo en un espacio no atacado y el activo tiene que atacarla. */
export const ambushFx: Fx = {
  res: (st, j) => {
    const c: Card | undefined = j.d.card;
    if (!c) return;
    (st.turn.f.ambush ??= []).push(c.uid);
    now_(st, job('placeCards', j.p, { cards: [c] }), job('mustAttack', active(st)));
  },
};
FX['l/greed-butt'] = ambushFx;
hook('l/greed-butt', { on: { enter: (_st, _s, e) => [job('expand', e.a, { n: 1 })] } });
FX['l/jester'] = { res: (st, j) => now_(st, job('pickReroll', j.p, { own: true, many: true, title: 'Jester: ¿qué objetos tuyos re-roleás?' })) };
FX['l/loot-card'] = { res: (st, j) => now_(st, job('loot', j.p, { n: 1 })) };
hook('l/loot-card', { on: { end: (_st, s, e) => (e.p === s.own && s.it ? [job('mayDo', s.own!, { title: 'Loot Card: ¿la devolvés a tu mano?', jobs: [job('lootCardBack', s.own!, { item: s.it.uid })] })] : []) } });
H.lootCardBack = (st, j) => { const P = st.P[j.p]; const it = P.items.find((x) => x.uid === j.d.item); if (!it) return; P.items = P.items.filter((x) => x !== it); P.hand.push({ uid: it.uid, id: it.id }); log(st, `${nm(j.p)} devuelve Loot Card a su mano.`, it.id); };
FX['l/murder'] = { res: (st, j) => { st.turn.f.murder = true; st.turn.f.murderBy = j.p; st.turn.f.murderCard = j.d.card?.uid; log(st, 'Hasta el final del turno, los jugadores se pueden atacar (evasión 4+).', 'l/murder'); atEnd(st, job('murderBack', j.p)); } };
H.murderBack = (st, j) => {
  if (!st.turn.f.deadOthers) return;
  const i = st.disc.loot.findIndex((c) => c.uid === st.turn.f.murderCard);
  if (i < 0) return;
  const [c] = st.disc.loot.splice(i, 1);
  st.P[j.p].hand.push(c);
  log(st, 'Murder! vuelve a la mano de quien la jugó.', c.id);
};
(ANY.pdie ??= []).push((st, e) => { if (e.p !== active(st)) st.turn.f.deadOthers = true; });
FX['l/witch'] = {
  pick: (st, _p, picks) => {
    if (!picks.length) return one('Witch: elegí uno', modes('1 de daño', '±1 a una tirada', 'Cancelar una habilidad o un loot'));
    if (picks.length === 1) {
      if (picks[0] === 'o0') return one('¿A quién?', pm(st));
      if (picks[0] === 'o1') return one('¿Qué tirada?', rolls(st));
      return one('¿Qué cancelás?', st.stack.filter((x) => x.k === 'loot' || x.k === 'abil').map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))));
    }
    if (picks.length === 2 && picks[0] === 'o1') return one('¿Sumás o restás?', [textOpt('1', '+1'), textOpt('-1', '−1')]);
    return null;
  },
  res: (st, j) => {
    const [m, t, n] = j.d.picks;
    if (m === 'o0') now_(st, job('dmg', j.p, { to: t, n: 1, by: j.p, src: 'l/witch' }));
    else if (m === 'o1') addRoll(st, t, Number(n));
    else cancelItem(st, t.slice(2));
  },
};

// ---------- monstruos ----------
hook('m/a-dead-horse', { on: { preMHurt: (_st, s, e) => { if (!self(s, e.m) || e.n <= 0) return []; e.n = 0; return [job('deadHorse', active(_st), { mon: e.m.uid })]; } } });
H.deadHorse = (st, j) => {
  if (j.roll == null) { roll(st, j, 'A Dead Horse'); return; }
  if (j.roll <= 2) { if (st.combat?.mon === j.d.mon) { st.combat = null; log(st, 'Se cancela el ataque contra A Dead Horse.', 'm/a-dead-horse'); } }
  else gain(st, j.p, 3);
};
hook('m/ballos', {
  mod: { matk: (_st, s, m) => (self(s, m) && m.counters ? 2 : 0) },
  on: { died: (_st, s, e) => (s.m!.counters ? [] : [job('backToSlot', e.a, { uid: s.m!.uid, counters: 1 })]) },
});
hook('m/balrog', { on: { died: (_st, s, e) => [job('becomeItem', e.a, { uid: s.m!.uid })] } });
ABIL['m/balrog'] = [{ label: 'Matar a alguien', tap: true, destroy: true, pick: pick1((st) => one('¿A quién matás?', [...players(st, (q) => !st.P[q].dead), ...mons(st, (m) => !def(m.id).indom)])), res: (st, j) => now_(st, job('kill', j.p, { to: j.d.picks[0] })) }];
const plusHp = { hp: (_st: State, s: { own: PlayerId | null; it?: unknown }, p: PlayerId) => (s.own === p && s.it ? 1 : 0) };
hook('m/brea-in-distress', { mod: plusHp, on: { event: (_st, _s, e) => [job('itemEvent', e.a, { card: e.card, why: 'Brea in Distress', lo: 'famine' })] } });
hook('m/nightmare-tick', {
  on: {
    event: (_st, _s, e) => [job('itemEvent', e.a, { card: e.card, why: 'Nightmare Tick', lo: 'die' })],
    thrown: (_st, s, e) => (s.it && e.p === s.own && e.base === 1 ? [job('tick12', s.own!, { r: e.r })] : []),
  },
});
/** Un evento que tira: 1-4 algo malo; 5-6 se vuelve un objeto del activo. */
H.itemEvent = (st, j) => {
  j.d.hold = true;
  if (j.roll == null) { roll(st, j, j.d.why); return; }
  const c: Card = j.d.card;
  if (j.roll >= 5) { log(st, `${def(c.id).name} se vuelve un objeto.`, c.id); gainItem(st, j.p, c, { uid: c.uid, id: c.id, charged: true, counters: 0, eternal: false }); return; }
  now_(st, j.d.lo === 'die' ? job('kill', j.p, { to: `p:${j.p}` }) : job('famine', j.p), job('discardCard', j.p, { card: c }));
};
H.tick12 = (st, j) => {
  const r = st.stack.find((x) => x.uid === j.d.r);
  if (!r) return;
  if (!j.ans) { ask(st, j, { title: 'Nightmare Tick: sacaste un 1', text: '¿Lo cambiás?', opts: [textOpt('1', 'Dejarlo en 1'), textOpt('2', 'A 2'), textOpt('3', 'A 3')], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] !== '1') setRoll(st, `s:${r.uid}`, Number(j.ans[0]));
};
hook('m/death-trapper', { on: { mhurt: (st) => { st.tEvAll++; log(st, 'Death Trapper: los monstruos tienen +1 de evasión hasta el final del turno.', 'm/death-trapper'); } } });
hook('m/dont-starve', { on: { event: (_st, _s, e) => [job('starve', e.a, { round: 0 }), job('discardCard', e.a, { card: e.card })] } });
H.starve = (st, j) => {
  const alive = order(st).filter((q) => !st.P[q].dead);
  if (alive.length <= 1 || j.d.round >= 10) return;
  now_(st, ...alive.map((q) => job('starveOne', q)), job('starve', j.p, { round: j.d.round + 1 }));
};
H.starveOne = (st, j) => {
  const P = st.P[j.p];
  if (P.dead) return;
  if (!P.hand.length) { now_(st, D1(j.p)); return; }
  if (!j.ans) { ask(st, j, { title: "Don't Starve!: ¿descartás una carta?", text: 'Si no, recibís 1 de daño.', opts: [...P.hand.map((c) => cardOpt(c)), textOpt('no', 'No: recibo 1 de daño')], min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  const c = P.hand.find((x) => x.uid === j.ans![0]);
  if (!c) { now_(st, D1(j.p)); return; }
  P.hand = P.hand.filter((x) => x !== c);
  st.disc.loot.push(c);
  log(st, `${nm(j.p)} descarta ${def(c.id).name}.`, c.id);
};
hook('m/exp-sito', { on: { mdie: (st, s, e) => { if (e.m === s.m) return []; s.m!.counters++; return s.m!.counters >= 6 ? [job('kill', active(st), { to: `m:${s.m!.uid}` })] : []; } } });
hook('m/fuck-bloat', { on: { event: (_st, _s, e) => [job('fBloat', e.a), job('discardCard', e.a, { card: e.card })] } });
H.fBloat = (st, j) => {
  const a = j.p;
  const out: Job[] = [...new Set([left(st, a), right(st, a)])].filter((q) => q !== a).map((q) => job('dmg', a, { to: `p:${q}`, n: 2, src: 'm/fuck-bloat' }));
  const bloats = st.decks.monster.filter((c) => def(c.id).name.startsWith('The Bloat'));
  st.decks.monster = st.decks.monster.filter((c) => !bloats.includes(c));
  now_(st, ...out, ...(bloats.length ? [job('placeCards', a, { cards: bloats })] : []), job('shuffleMonsters', a));
};
H.shuffleMonsters = (st) => { st.decks.monster = rshuffle(st.decks.monster); };
hook('m/golden-idol', {
  on: {
    end: (_st, s, e) => (s.it && e.p === s.own ? [job('gain', s.own!, { n: 10 })] : []),
    pdie: (st, s, e) => { if (s.it && e.p === s.own && st.seats.includes(e.by) && e.by !== e.p) { moveItem(st, s.it.uid, e.by); log(st, `${nm(e.by)} se queda con Golden Idol.`, 'm/golden-idol'); } },
  },
});
hook('m/grandparent', {
  mod: { matk: (_st, s, m) => (self(s, m) ? m.counters : 0) },
  on: {
    declare: (st, s, e) => {
      if (e.m !== s.m) return [];
      s.m!.counters++;
      log(st, `Grandparent tiene ${s.m!.counters} contadores.`, 'm/grandparent');
      return s.m!.counters >= 3 ? [job('kill', e.p, { to: `m:${s.m!.uid}` }), ...dmgEachPlayer(st, e.p, 3, 'm/grandparent')] : [];
    },
  },
});
hook('m/grubfather', { mod: { ev: (st, s) => (s.it && myTurn(st, s) && st.P[s.own!].items.some((it) => !it.eternal && it !== s.it) ? 1 : 0) } });
ABIL['m/grubfather'] = [{
  label: 'Dárselo a otro', ok: (st, p) => st.P[p].items.some((it) => !it.eternal && it.id !== 'm/grubfather'),
  pick: (st, p, picks) => {
    if (!picks.length) return one('¿Qué objeto tuyo destruís?', items(st, (it, q) => q === p && !it.eternal && it.id !== 'm/grubfather'));
    if (picks.length === 1) return one('¿A quién le das Grubfather?', players(st, (q) => q !== p));
    return null;
  },
  res: (st, j) => { destroyItem(st, P_(j.d.picks[0])); const f = findItem(st, j.d.item); if (f) moveItem(st, f.it.uid, P_(j.d.picks[1])); },
}];
hook('m/hubert-cumberdale', {
  on: {
    mcombat: (_st, s, e) => { if (self(s, e.m)) { e.m.f ??= {}; e.m.f.t ??= {}; e.m.f.t.hit = true; } },
    died: (_st, s, e) => [
      job('choosePlayer', e.a, { then: 'kill', others: true, alive: true, why: 'muere', src: 'm/hubert-cumberdale' }),
      ...(s.m!.f?.t?.hit ? [job('hubertBack', e.a, { uid: s.m!.uid })] : []),
    ],
  },
});
H.hubertBack = (st, j) => atEnd(st, job('backToSlot', j.p, { uid: j.d.uid }));
hook('m/javon', {
  on: {
    start: (_st, _s, e) => [job('javon', e.p)],
    reward: (_st, _s, e) => [job('stealShop', e.w)],
  },
});
H.javon = (st, j) => {
  const opts = shopOpts(st);
  if (opts.length && !j.ans) { ask(st, j, { title: 'Javon!: ¿qué objeto de la tienda re-roleás?', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  if (j.ans) discardShop(st, Number(j.ans[0].slice(5)));
  const qs = st.seats.filter((q) => !st.P[q].dead);
  if (qs.length) now_(st, job('dmg', j.p, { to: `p:${randomOf(qs)}`, n: 1, src: 'm/javon' }));
};
hook('m/keke-is-you', {
  on: {
    start: (_st, s, e) => [job('keke', e.p, { mon: s.m!.uid })],
    preMDie: (st, s, e) => {
      if (!self(s, e.m)) return [];
      const q: PlayerId | undefined = e.m.f?.keke;
      if (!q || st.P[q].dead) return [];
      e.saved = true;
      delete e.m.f.keke;
      if (st.combat?.mon === e.m.uid) st.combat = null;
      e.m.dmg = 0;
      log(st, `Keke Is You no muere: muere ${nm(q)} en su lugar.`, 'm/keke-is-you');
      return [job('kill', active(st), { to: `p:${q}` }), job('loot', active(st), { n: 3 })];
    },
  },
});
H.keke = (st, j) => {
  const f = findMon(st, j.d.mon);
  const opts = st.seats.filter((q) => q !== j.p && !st.P[q].dead).map((q) => playerOpt(st, q));
  if (!f || !opts.length) return;
  if (!j.ans) { ask(st, j, { title: 'Keke Is You: elegí otro jugador', text: 'Si Keke fuera a morir este turno, muere ese jugador en su lugar.', opts, min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  (f.m.f ??= {}).keke = P_(j.ans[0]);
};
hook('m/leatherneck', { on: { mhurt: (st, s, e) => { if (!self(s, e.m)) return []; const qs = st.seats.filter((q) => !st.P[q].dead); return qs.length ? [job('dmg', active(st), { to: `p:${randomOf(qs)}`, n: 1, src: 'm/leatherneck' })] : []; } } });
hook('m/lil-hunter', {
  on: {
    enter: (_st, _s, e) => [job('expand', e.a, { n: 1 }), job('mustAttack', e.a)],
    end: (_st, s, e) => [job('lilHunter', e.p, { mon: s.m!.uid })],
  },
});
H.lilHunter = (st, j) => {
  const f = findMon(st, j.d.mon);
  if (!f || f.slot < 0) return;
  st.mons[f.slot] = st.mons[f.slot].filter((x) => x !== f.m);
  st.decks.monster.splice(Math.min(3, st.decks.monster.length), 0, { uid: f.m.uid, id: f.m.id });
  log(st, 'Lil Hunter vuelve al mazo de monstruos, 4 cartas desde arriba.', f.m.id);
  now_(st, job('refill', j.p));
};
hook('m/melqu-ades', {
  mod: { ev: (_st, s, m) => (self(s, m) && m.counters >= 5 ? -2 : 0) },
  on: { mhurt: (_st, s, e) => { if (self(s, e.m)) e.m.counters++; } },
});
hook('m/peeper', {
  mod: plusHp,
  on: {
    died: (_st, s, e) => [job('becomeItem', e.a, { uid: s.m!.uid })],
    atkroll: (st, s, e) => { if (self(s, e.m) && !e.hit && st.combat?.mon === e.m.uid) { st.combat = null; log(st, 'Peeper: se cancela el ataque.', 'm/peeper'); } },
  },
});
hook('m/qwop', { on: { event: (_st, _s, e) => [job('qwop', e.a, { sums: {}, i: 0, k: 0 }), job('discardCard', e.a, { card: e.card })] } });
H.qwop = (st, j) => {
  const qs = order(st);
  if (j.roll != null) { const q = qs[j.d.i]; j.d.sums[q] = (j.d.sums[q] ?? 0) + j.roll; delete j.roll; j.d.k++; if (j.d.k >= 3) { j.d.k = 0; j.d.i++; } }
  if (j.d.i < qs.length) { roll(st, j, `QWOP! (${j.d.k + 1} de 3)`, qs[j.d.i]); return; }
  const sums: Record<string, number> = j.d.sums;
  const vs = Object.values(sums);
  const hi = Math.max(...vs), lo = Math.min(...vs);
  log(st, `QWOP!: ${qs.map((q) => `${nm(q)} ${sums[q]}`).join(', ')}.`, 'm/qwop');
  now_(st, ...qs.filter((q) => sums[q] === hi).map((q) => job('treasure', q, { n: 1 })), ...(hi !== lo ? qs.filter((q) => sums[q] === lo).map((q) => job('kill', j.p, { to: `p:${q}` })) : []), ...qs.map((q) => job('gain', q, { n: 1 })));
};
// Shopkeeper! (simplificado): una vez por turno, al empezar, el activo puede tirar.
hook('m/shopkeeper', {
  on: {
    start: (_st, s, e) => [job('mayDo', e.p, { title: 'Shopkeeper!: ¿tirás?', text: '1-4: tenés que atacarlo una vez más. 5-6: el próximo objeto de tienda que compres este turno es gratis.', jobs: [job('shopkeeper', e.p, { mon: s.m!.uid })] })],
    reward: (_st, _s, e) => [job('stealShop', e.w)],
  },
});
H.shopkeeper = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Shopkeeper!'); return; }
  if (j.roll >= 5) { st.turn.f.freeBuy = j.p; log(st, `El próximo objeto de tienda que compre ${nm(j.p)} es gratis.`, 'm/shopkeeper'); }
  else now_(st, job('mustAttack', j.p));
};
hook('m/the-butcher', {
  mod: { matk: (_st, s, m) => (self(s, m) ? m.counters : 0) },
  on: {
    atkroll: (_st, s, e) => (self(s, e.m) && e.v === 1 ? [job('butcher', e.p)] : []),
    pdie: (_st, s, e) => { if (e.by === `m:${s.m!.uid}`) s.m!.counters++; },
  },
});
H.butcher = (st, j) => { if (j.roll == null) { roll(st, j, 'The Butcher'); return; } now_(st, job('dmg', j.p, { to: `p:${j.p}`, n: j.roll, src: 'm/the-butcher' })); };
hook('m/the-collector', {
  mod: { mhp: (_st, s, m) => (self(s, m) ? m.counters : 0) },
  on: { pdie: (_st, s) => { s.m!.counters++; }, reward: (_st, s, e) => (s.m!.counters ? [job('treasure', e.w, { n: s.m!.counters })] : []) },
});
hook('m/the-gorm', {
  combat: (_st, s, e) => (self(s, e.m) && e.v === 1 ? { hit: true, mult: 2 } : undefined),
  on: { end: (_st, _s, e) => [job('discardLoot', e.p, { n: 1 })] },
});
hook('m/the-impostor', {
  on: {
    pdie: (st) => {
      if (st.turn.f.impostor) return [];
      st.turn.f.impostor = true;
      return [job('voteFor', active(st), { box: `imp${st.ti}`, title: 'The Impostor!: ¿quién muere?', opts: voteOpts(st), then: 'kill' })];
    },
  },
});
hook('m/the-purple-shirted-eye-stabber', { on: { end: (st, _s, e) => (st.P[e.p].t.played ? [job('dmg', e.p, { to: `p:${e.p}`, n: 1, src: 'm/the-purple-shirted-eye-stabber' })] : []) } });
hook('m/the-radiance', {
  mod: { ev: (_st, s, m) => (self(s, m) ? -m.counters : 0), lootStep: () => 1 },
  on: { pdie: (_st, s) => { s.m!.counters++; } },
});
hook('m/time-eater', {
  on: {
    end: (st, s) => {
      s.m!.counters++;
      log(st, `Time Eater tiene ${s.m!.counters} contadores.`, 'm/time-eater');
      if (s.m!.counters >= 12) { const hi = Math.max(...st.seats.map((q) => soulsOf(st.P[q]))); const w = order(st).find((q) => soulsOf(st.P[q]) === hi)!; winGame(st, w, 'por Time Eater'); }
    },
    reward: (st, _s, e) => { st.turn.f.extraFor = e.w; log(st, `${nm(e.w)} va a jugar un turno extra.`, 'm/time-eater'); },
  },
});
hook('m/trial-by-trolley', {
  on: { event: (st, _s, e) => [job('voteFor', e.a, { box: `tt${st.ti}`, title: 'Trial by Trolley!: votá 2 jugadores', opts: voteOpts(st), then: 'kill', times: Object.fromEntries(st.seats.map((q) => [q, Math.min(2, voteOpts(st).length)])) }), job('discardCard', e.a, { card: e.card })] },
});
addRoll2('zombieJesus', (st, p, v) => { if (v === 3 || v === 4) now_(st, job('kill', p, { to: `p:${right(st, p)}` })); else if (v >= 5) now_(st, job('kill', p, { to: `p:${left(st, p)}` })); });
hook('m/zombie-jesus', {
  on: {
    start: (_st, _s, e) => [job('fxRoll2', e.p, { why: 'Zombie Jesus', t: 'zombieJesus', keep: true })],
    reward: (_st, _s, e) => [job('kill', e.w, { to: `p:${e.w}` })],
  },
});

// ---------- tesoros ----------
hook('t/aubrey', { on: { buy: (_st, s, e) => (e.p === s.own && !e.deck ? [job('loot', s.own!, { n: 3 })] : []) } });
hook('t/birthday-cake', { on: { start: (_st, s, e) => (e.p === s.own ? [job('cake', s.own!)] : []) } });
H.cake = (st, j) => {
  const opts = order(st).map((q) => playerOpt(st, q));
  if (!j.ans) { ask(st, j, { title: 'Birthday Cake: ¿quiénes hacen loot 1?', opts, min: 0, max: opts.length, pub: `${nm(j.p)} elige` }); return; }
  now_(st, ...j.ans.map((k) => job('loot', P_(k), { n: 1 })));
};
ABIL['t/boxing-glove'] = [{
  label: 'Monstruo al fondo', tap: true, pick: pick1((st) => one('¿Qué monstruo va al fondo del mazo?', mons(st, (m) => !inCombat(st, m) && !def(m.id).indom && findMon(st, m.uid)!.slot >= 0))),
  res: (st, j) => {
    const f = findMon(st, P_(j.d.picks[0]));
    if (!f || f.slot < 0 || inCombat(st, f.m)) return;
    st.mons[f.slot] = st.mons[f.slot].filter((x) => x !== f.m);
    st.decks.monster.push({ uid: f.m.uid, id: f.m.id });
    log(st, `${monDef(f.m).name} va al fondo del mazo de monstruos.`, f.m.id);
    now_(st, job('refill', active(st)));
  },
}];
hook('t/boxing-glove', { on: { mdie: (_st, s) => { if (s.it) s.it.charged = true; } } });
hook('t/diogenes-pot', { immune: immuneTo(2, 3), on: { atkroll: (_st, s, e) => (e.p === s.own && e.v === 1 ? [job('kill', e.p, { to: `p:${e.p}` })] : []) } });
ABIL['t/doorway'] = [{
  label: 'Vaciar algo', tap: true, pick: pick1(() => one('Doorway: elegí uno', modes('Cada monstruo no atacado al descarte', 'Cada objeto de tienda al descarte', 'Cada habitación al descarte'))),
  res: (st, j) => {
    const k = j.d.picks[0];
    if (k === 'o0') { for (const { m } of allMons(st)) if (findMon(st, m.uid)!.slot >= 0) discardMon(st, m.uid); return; }
    if (k === 'o1') { for (let i = 0; i < st.shop.length; i++) discardShop(st, i); return; }
    for (const { m } of st.rooms.flatMap((r) => (r.length ? [{ m: r[r.length - 1] }] : []))) if (!def(m.id).indom) now_(st, job('discardRoomU', j.p, { uid: m.uid }));
  },
}];
H.discardRoomU = (st, j) => {
  const i = st.rooms.findIndex((r) => r.at(-1)?.uid === j.d.uid);
  if (i < 0) return;
  const m = st.rooms[i].pop()!;
  st.disc.room.push({ uid: m.uid, id: m.id });
  log(st, `${def(m.id).name} va al descarte.`, m.id);
  now_(st, job('refillRoom', j.p));
};
hook('t/george', { on: { declare: (_st, s, e) => (e.p === s.own ? [job('mayDo', s.own!, { title: 'George: ¿mirás y ordenás las 5 de arriba del mazo de monstruos?', jobs: [job('reorder', s.own!, { deck: 'monster', n: 5 })] })] : []) } });
ABIL['t/gun-that-can-kill-the-past'] = [{
  label: 'Cancelar todo y turno extra', tap: true, destroy: true,
  res: (st, j) => {
    for (const x of st.stack.slice().reverse()) cancelItem(st, x.uid);
    st.combat = null;
    st.turn.f.extraFor = j.p;
    log(st, `Se cancela todo. ${nm(j.p)} va a jugar un turno extra después de este.`, 't/gun-that-can-kill-the-past');
  },
}];
hook('t/hitops', {
  immune: immuneTo(4, 5),
  on: { start: (_st, s, e) => (e.p !== s.own ? [job('mayDo', s.own!, { title: `Hitops: ¿le ofrecés chocar los cinco a ${nm(e.p)}?`, jobs: [job('hitops', e.p, { from: s.own })] })] : []) },
});
H.hitops = (st, j) => {
  if (!j.ans) { ask(st, j, { title: `${nm(j.d.from)} te ofrece chocar los cinco`, text: 'Si aceptás, este turno no recibís daño de combate con 4 o 5.', opts: YESNO, min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'yes') { st.P[j.p].t.hitops = true; log(st, `${nm(j.p)} choca los cinco con ${nm(j.d.from)}.`, 't/hitops'); }
};
hook('t/newgrounds-tank', { mod: { hp: (_st, s, p) => (s.own === p ? 1 : 0), atk: (_st, s, p) => (s.own === p ? 1 : 0), ev: (st, s) => (myTurn(st, s) ? 1 : 0) } });
const lvl = (s: { it?: { counters: number } }) => s.it?.counters ?? 0;
ABIL['t/ser-junkan'] = [{ label: 'Subir de nivel', discard: 1, res: (st, j) => { const f = findItem(st, j.d.item); if (f) { f.it.counters++; log(st, `Ser Junkan sube a nivel ${f.it.counters}.`, 't/ser-junkan'); } } }];
hook('t/ser-junkan', {
  mod: { hp: (_st, s, p) => (s.own === p && lvl(s) >= 4 ? 1 : 0), ev: (st, s) => (myTurn(st, s) && lvl(s) >= 8 ? -1 : 0) },
  immune: (_st, s, _p, v) => lvl(s) >= 10 && (v === 1 || v === 2),
});
ABIL['t/spewer'] = [{ label: 'Tirar', discard: 1, res: (st, j) => now_(st, job('spewer', j.p, { n: (j.d.paid ?? []).some((c: Card) => (def(c.id).same ?? c.id) === 'l/pills') ? 3 : 1 })) }];
H.spewer = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Spewer'); return; }
  const v = j.roll;
  delete j.roll;
  if (v <= 2) { st.P[j.p].tHp++; log(st, `${nm(j.p)} gana +1 de vida hasta el final del turno.`, 't/spewer'); }
  else if (v <= 4) { st.P[j.p].tAtk++; log(st, `${nm(j.p)} gana +1 de ataque hasta el final del turno.`, 't/spewer'); }
  else now_(st, D1(j.p));
  if (--j.d.n > 0) roll(st, j, 'Spewer');
};
ABIL['t/the-crowdfunder'] = [{ label: '2¢: tirar', cents: 2, res: rollFx('The Crowdfunder', [() => [], () => [], (_st, p) => [pickDmg(p, 1, 't/the-crowdfunder', 'otherPlayer')], (_st, p) => [pickDmg(p, 1, 't/the-crowdfunder', 'otherPlayer')], (_st, p) => [pickDmg(p, 1, 't/the-crowdfunder', 'monster')], (_st, p) => [pickDmg(p, 1, 't/the-crowdfunder', 'monster')]] as Out[]) }];
hook('t/tony', { mod: { atk: (st, s, p) => (s.own !== p ? 0 : st.P[p].items.some((it) => !it.eternal && it !== s.it) ? 1 : 2) } });
ABIL['t/water-bottle'] = [{ label: 'Tirar', tap: true, res: (st, j) => now_(st, job('waterBottle', j.p, { n: 0 })) }];
H.waterBottle = (st, j) => {
  if (j.roll == null) { roll(st, j, 'Water Bottle'); return; }
  const v = j.roll;
  delete j.roll;
  const again = j.d.n++ < 20;
  if (v <= 3) { if (again) roll(st, j, 'Water Bottle'); return; }
  if (v === 4) { now_(st, pickDmg(j.p, 1, 't/water-bottle')); if (again) roll(st, j, 'Water Bottle'); return; }
  if (v === 5) { now_(st, pickDmg(j.p, 1, 't/water-bottle')); return; }
  if (active(st) === j.p) { log(st, 'Water Bottle: termina el turno.', 't/water-bottle'); cancelAllAndEnd(st); }
};

