// Four Souls: Gold Box (gb). Personajes, objetos iniciales, tesoros, loot y monstruos.
// Textos en docs/four-souls-expansiones.md.
import { def } from './cards';
import { ABIL, FX, G, L, P_, modes, mons, one, pick1, players, rollFx, shopOpts, table, type Ab } from './effects';
import { active, d6, draw, findItem, inCombat, log, monLeft, nm, rshuffle, type DeckK, type State } from './engine';
import { ask, atEnd, cancelAllAndEnd, cancelItem, cardOpt, clamp, discardMon, gain, H, job, now_, roll, textOpt, YESNO } from './flow';
import { dmgEachMon, hook, immuneTo, myTurn, trinket } from './exp_lib';
import type { PlayerId } from '../../core/types';

// ---------- personajes y objetos iniciales ----------
hook('c/the-lost', { on: { end: (_st, s, e) => (e.p === s.own ? [job('chargeChar', s.own!)] : []) } });
ABIL['c/void'] = [{
  label: 'Elegir uno', tap: true,
  pick: (st, _p, picks) => {
    if (!picks.length) return one('Elegí uno', modes('Descartar tu mano y lootear lo mismo', 'Poner un monstruo o un objeto de tienda en el descarte'));
    if (picks.length === 1 && picks[0] === 'o1') return one('¿Qué ponés en el descarte?', [...mons(st, (m) => !inCombat(st, m) && !def(m.id).indom), ...shopOpts(st)]);
    return null;
  },
  res: (st, j) => {
    const [m, t] = j.d.picks;
    if (m === 'o0') { const n = st.P[j.p].hand.length; now_(st, job('discardHand', j.p), job('loot', j.p, { n })); return; }
    if (t.startsWith('m:')) discardMon(st, P_(t));
    else discardShop(st, Number(t.slice(5)));
  },
}];
/** Poner un objeto de la tienda en el descarte y reponer. */
export function discardShop(st: State, slot: number) {
  const c = st.shop[slot];
  if (!c) return;
  st.disc.treasure.push(c);
  st.shop[slot] = null;
  log(st, `${def(c.id).name} va al descarte de tesoros.`, c.id);
  st.shop[slot] = draw(st, 'treasure');
}
/** Los ataques que se pueden cancelar: en la pila o el que se está peleando. */
export const attackOpts = (st: State) => [
  ...st.stack.filter((x) => x.k === 'attack').map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))),
  ...(st.combat ? [textOpt('combat', 'El ataque en curso', nm(st.combat.p))] : []),
];
export function cancelAttack(st: State, k: string) {
  if (k === 'combat') { if (st.combat) { log(st, 'Se cancela el ataque.'); st.combat = null; } return; }
  cancelItem(st, k.slice(2));
}
ABIL['c/lord-of-the-pit'] = [{
  label: 'Cancelar un ataque', tap: true, pick: pick1((st) => one('¿Qué ataque cancelás?', attackOpts(st))),
  res: (st, j) => { cancelAttack(st, j.d.picks[0]); st.turn.atk++; log(st, `${nm(active(st))} puede atacar una vez más.`); },
}];
ABIL['c/wooden-nickel'] = [{
  label: 'Tirar: ¢ para alguien', tap: true, pick: pick1((st) => one('¿Quién gana la plata?', players(st))),
  res: (st, j) => { if (j.roll == null) { roll(st, j, 'Wooden Nickel'); return; } gain(st, P_(j.d.picks[0]), j.roll); },
}];
const mantle: Ab = {
  label: 'Prevenir una muerte', tap: true, pick: pick1((st) => one('¿A quién protegés?', players(st))),
  res: (st, j) => { const q = P_(j.d.picks[0]); st.P[q].t.mantle = true; log(st, `${nm(q)} no va a morir la próxima vez este turno.`); },
};
ABIL['c/holy-mantle'] = [mantle];
hook('c/holy-mantle', { on: { end: (_st, s, e) => { if (e.p === s.own && s.it) s.it.charged = true; } } });

// ---------- tesoros ----------
hook('t/9-volt', { on: { end: (_st, s, e) => (e.p === s.own ? [job('recharge', s.own!, { src: 't/9-volt', may: true }), job('recharge', s.own!, { src: 't/9-volt', may: true })] : []) } });
ABIL['t/crooked-penny'] = [{
  label: 'Tirar: doble o nada', tap: true, pick: pick1((st) => one('¿De quién es la plata?', players(st))),
  res: (st, j) => {
    if (j.roll == null) { roll(st, j, 'Crooked Penny'); return; }
    const q = P_(j.d.picks[0]);
    if (j.roll <= 3) gain(st, q, st.P[q].cents); else { log(st, `${nm(q)} pierde toda su plata.`); st.P[q].cents = 0; }
  },
}];
ABIL['t/dads-key'] = [{ label: 'Monstruo nuevo', discard: 1, res: (st, j) => now_(st, job('putTopPick', j.p)) }];
ABIL['t/fruitcake'] = [{ label: 'Tirar', tap: true, res: rollFx('Fruitcake', table(L(1), G(1), G(1), (_s, p) => [job('pickDeckLook', p)], (_s, p) => [job('pickDeckLook', p)], (_s, p) => [job('pickDeckLook', p)])) }];
H.pickDeckLook = (st, j) => {
  if (!j.ans) { ask(st, j, { title: '¿Qué mazo mirás?', opts: [textOpt('loot', 'Loot'), textOpt('treasure', 'Tesoros'), textOpt('monster', 'Monstruos')], min: 1, max: 1, pub: `${nm(j.p)} elige un mazo` }); return; }
  now_(st, job('lookTop', j.p, { deck: j.ans[0] as DeckK, n: j.d.n ?? 1 }));
};
hook('t/fruitcake', { on: { roll: (_st, s, e) => { if (e.same && s.it && !s.it.charged) { s.it.charged = true; } } } });
hook('t/guppys-tail', {
  mod: { lootStep: (_st, s, p) => (s.own === p ? 1 : 0) },
  on: { end: (_st, s, e) => (e.p === s.own ? [job('discardLoot', s.own!, { n: 1 })] : []) },
});
/** Lo de la pila que apunta a algo tuyo (vos, un objeto tuyo o una tirada tuya). */
export function aimedAt(st: State, p: PlayerId) {
  const mine = new Set([`p:${p}`, ...st.P[p].items.map((it) => `i:${it.uid}`), ...st.stack.filter((x) => x.k === 'roll' && x.p === p).map((x) => `s:${x.uid}`)]);
  return st.stack.filter((x) => (x.k === 'loot' || x.k === 'abil') && x.p !== p && (x.d.picks ?? []).some((k: string) => mine.has(k)));
}
ABIL['t/i-cant-believe-its-not-butter-bean'] = [{
  label: 'Cancelar', tap: true, pick: pick1((st, p) => one('¿Qué cancelás?', aimedAt(st, p).map((x) => textOpt(`s:${x.uid}`, x.label, nm(x.p))))),
  res: (st, j) => cancelItem(st, j.d.picks[0].slice(2)),
}];
hook('t/infamy', { immune: immuneTo(1) });
ABIL['t/lemon-mishap'] = [{ label: 'Activar', tap: true, res: (st) => { st.turn.f.lemon = true; log(st, 'Lemon Mishap: con 1 o 2 de ataque, 1 de daño a cada monstruo.'); } }];
hook('t/lemon-mishap', { on: { atkroll: (st, s, e) => (st.turn.f.lemon && e.v <= 2 ? dmgEachMon(st, s.own!, 1, 't/lemon-mishap') : []) } });
ABIL['t/library-card'] = [{ label: 'Un loot más', tap: true, res: (st, j) => { st.P[j.p].plays++; log(st, `${nm(j.p)} puede jugar un loot más.`); } }];
hook('t/moms-knife', {
  mod: { atk: (_st, s, p) => (s.own === p ? 1 : 0) },
  on: { mhurt: (st, s, e) => (e.combat && e.by === s.own && e.roll === 6 ? dmgEachMon(st, s.own!, 1, 't/moms-knife', e.m) : []) },
});
hook('t/more-options', {
  mod: { buys: (_st, s, p) => (s.own === p ? 1 : 0) },
  on: { start: (_st, s, e) => (e.p === s.own ? [job('mayDo', s.own!, { title: 'More Options: ¿mirás las 2 de arriba del mazo de tesoros?', jobs: [job('lookTop', s.own!, { deck: 'treasure', n: 2 })] })] : []) },
});
ABIL['t/ouija-board'] = [{ label: 'Revelar 4', tap: true, res: (st, j) => now_(st, job('ouija', j.p)) }];
H.ouija = (st, j) => {
  const top = st.decks.monster.slice(0, 4);
  if (!top.length) return;
  const evs = top.filter((c) => def(c.id).kind === 'event');
  if (!j.ans) { ask(st, j, { title: 'Ouija Board', text: 'Podés jugar uno de los eventos. El resto va al fondo del mazo.', show: top.map((c) => c.id), opts: [...evs.map((c) => cardOpt(c)), textOpt('no', 'Ninguno')], min: 1, max: 1, pub: `${nm(j.p)} mira el mazo de monstruos` }); return; }
  st.decks.monster.splice(0, top.length);
  const pick = top.find((c) => c.uid === j.ans![0]);
  st.decks.monster.push(...rshuffle(top.filter((c) => c !== pick)));
  if (pick) now_(st, job('nonMonster', active(st), { card: pick }));
};
hook('t/placenta', { mod: { hp: (_st, s, p) => (s.own === p ? 1 : 0) }, immune: immuneTo(4) });
ABIL['t/plan-c'] = [{
  label: 'Matar un monstruo', tap: true, destroy: true, pick: pick1((st) => one('¿Qué monstruo matás?', mons(st))),
  res: (st, j) => { now_(st, job('kill', j.p, { to: j.d.picks[0] })); atEnd(st, ...st.seats.map((q) => job('kill', j.p, { to: `p:${q}` }))); log(st, 'Plan C: al final del turno mueren todos.'); },
}];
hook('t/skeleton-key', { mod: { atks: (_st, s, p) => (s.own === p ? 98 : 0) } });
hook('t/soy-milk', {
  mod: { ev: (st, s) => (myTurn(st, s) ? 1 : 0) },
  on: { mhurt: (st, s, e) => (e.combat && e.by === s.own ? dmgEachMon(st, s.own!, 1, 't/soy-milk', e.m) : []) },
});
ABIL['t/succubus'] = [{ label: '3¢: 2 loot más', cents: 3, res: (st, j) => { st.P[j.p].plays += 2; log(st, `${nm(j.p)} puede jugar 2 loot más.`); } }];
ABIL['t/the-bible'] = [{
  label: 'Elegir uno', tap: true,
  pick: (st, p, picks) => {
    if (!picks.length) return one('Elegí uno', modes('Destruir una maldición', 'Cancelar tu ataque', 'Matar a Mom, Mom\'s Heart o It Lives'));
    if (picks.length === 1 && picks[0] === 'o0') return one('¿Qué maldición?', st.seats.flatMap((q) => st.P[q].curses.map((c) => ({ ...cardOpt(c, nm(q)), k: `c:${c.uid}` }))));
    if (picks.length === 1 && picks[0] === 'o1') return one('¿Qué ataque?', attackOpts(st).filter((o) => o.k === 'combat' ? st.combat?.p === p : st.stack.find((x) => `s:${x.uid}` === o.k)?.p === p));
    if (picks.length === 1 && picks[0] === 'o2') return one('¿A cuál matás?', mons(st, (m) => ['m/mom', 'm/moms-heart', 'm/it-lives'].includes(m.id)));
    return null;
  },
  res: (st, j) => {
    const [m, t] = j.d.picks;
    if (m === 'o0') { for (const q of st.seats) { const c = st.P[q].curses.find((x) => `c:${x.uid}` === t); if (c) { st.P[q].curses = st.P[q].curses.filter((x) => x !== c); st.disc.monster.push(c); log(st, `Se destruye ${def(c.id).name}.`, c.id); } } return; }
    if (m === 'o1') { cancelAttack(st, t); return; }
    now_(st, job('kill', j.p, { to: t }));
  },
}];
ABIL['t/the-butter-bean'] = [{ label: 'Tirar', tap: true, res: (st, j) => { if (j.roll == null) { roll(st, j, 'The Butter Bean'); return; } if (j.roll === 6) { const f = findItem(st, j.d.item); if (f) f.it.charged = true; } } }];
hook('t/the-missing-page', { on: { thrown: (_st, s, e) => (e.base === 5 && e.p !== s.own ? [job('missingPage', s.own!, { r: e.r })] : []) } });
H.missingPage = (st, j) => {
  const r = st.stack.find((x) => x.uid === j.d.r);
  if (!r) return;
  if (!j.ans) { ask(st, j, { title: `The Missing Page: ${nm(r.p)} sacó un 5`, text: '¿Lo obligás a volver a tirar?', opts: YESNO, min: 1, max: 1, pub: `${nm(j.p)} decide` }); return; }
  if (j.ans[0] === 'yes') { r.base = d6(); r.v = clamp(r.base + (r.d.mod ?? 0)); log(st, `${nm(r.p)} vuelve a tirar: ${r.v}.`); }
};

// ---------- loot ----------
FX['l/a-sack-2'] = { res: (st, j) => now_(st, job('loot', j.p, { n: 3 })) };
trinket('l/cancer', 'l/pink-eye');
hook('l/cancer', { mod: { roll: (st, s, e) => (s.own === e.p && !(st.P[e.p].t.rolls) ? 1 : 0) } });
FX['l/charged-penny'] = { res: (st, j) => { gain(st, j.p, 1); now_(st, job('recharge', j.p, { src: 'l/charged-penny', may: true })); } };
FX['l/credit-card'] = { res: (st) => { st.turn.f.credit = true; log(st, 'El primer objeto de tienda que se compre este turno es gratis.'); } };
FX['l/holy-card'] = { pick: mantle.pick, res: mantle.res };
FX['l/jera'] = { res: (st, j) => now_(st, job('loot', j.p, { n: st.P[j.p].hand.length })) };
FX['l/joker'] = { pick: pick1((st, p) => one('¿De quién mirás la mano?', players(st, (q) => q !== p && st.P[q].hand.length > 0))), res: (st, j) => now_(st, job('deadBird', j.p, { from: P_(j.d.picks[0]) })) };
hook('l/pink-eye', {
  on: { hurt: (_st, s, e) => (e.p === s.own && e.combat && e.roll === 1 ? [job('dmg', s.own!, { to: e.mon ? `m:${e.mon}` : `p:${e.by}`, n: 1, src: 'l/pink-eye', by: s.own })] : []) },
});
FX['l/two-of-diamonds'] = { pick: pick1((st) => one('¿Quién duplica su plata?', players(st))), res: (st, j) => { const q = P_(j.d.picks[0]); gain(st, q, st.P[q].cents); } };

// ---------- monstruos ----------
const self = (s: { m?: unknown }, m: unknown) => s.m === m;
hook('m/begotten', { mod: { matk: (st, s, m) => (self(s, m) && monLeft(m, st) === 1 ? 1 : 0) } });
hook('m/boil', { on: { mcombat: (_st, s, e) => { if (self(s, e.m) && e.m.dmg > 0) e.m.dmg--; } } });
hook('m/deaths-head', { mod: { matk: () => 1 } });
hook('m/fistula', { on: { mhurt: (_st, s, e) => { if (self(s, e.m)) e.m.tEv++; } } });
hook('m/gaper', { on: { died: (_st, _s, e) => (e.roll === 6 ? [job('mustDeckOne', e.a)] : []) } });
H.mustDeckOne = (st, j) => { if (j.p !== active(st)) return; st.turn.mustDeck++; st.turn.atk++; log(st, `${nm(j.p)} tiene que atacar al mazo de monstruos una vez más.`); };
hook('m/gurglings', { mod: { ev: (st, s, m) => (self(s, m) && monLeft(m, st) <= 2 ? -1 : 0) } });
hook('m/i-am-error', { on: { event: (_st, _s, e) => [job('fxRoll2', e.a, { why: 'I Am Error!', t: 'iAmError', card: e.card })] } });
/** Un evento que tira y después va al descarte. Las tablas van en ROLL2. */
const ROLL2: Record<string, (st: State, p: PlayerId, v: number) => void> = {
  iAmError: (_st, p, v) => { now_(_st, ...(v <= 2 ? [job('mustDeckOne', p)] : v <= 4 ? [job('loot', p, { n: 3 })] : [job('treasure', p, { n: 1 })])); },
  trapDoor: (st, p, v) => { if (v <= 3) { now_(st, job('reorder', p, { deck: 'monster', n: 3 })); st.turn.atk++; } else now_(st, job('dmg', p, { to: `p:${p}`, n: 1, src: 'm/trap-door' })); },
};
export function addRoll2(k: string, f: (st: State, p: PlayerId, v: number) => void) { ROLL2[k] = f; }
H.fxRoll2 = (st, j) => {
  if (j.roll == null) { roll(st, j, j.d.why); return; }
  ROLL2[j.d.t](st, j.p, j.roll);
  if (j.d.card && !j.d.keep) now_(st, job('discardCard', j.p, { card: j.d.card }));
};
// Si la tirada se cancela, la carta del evento igual va al descarte (ver dropFrames).
const _fx2 = H.fxRoll2;
H.fxRoll2 = (st, j) => { j.d.hold = !j.d.keep; _fx2(st, j); };
hook('m/imp', { on: { atkroll: (_st, s, e) => { if (self(s, e.m) && e.v === 3) e.m.tEv++; } } });
hook('m/knight', { combat: (_st, s, e) => (self(s, e.m) && e.v === 1 ? { hit: true } : undefined) });
hook('m/parabite', { on: { mhurt: (st, s, e) => { if (self(s, e.m) && e.combat && e.by) st.P[e.by].t.nAtk = (st.P[e.by].t.nAtk ?? 0) - 1; } } });
hook('m/polycephalus', { on: { mhurt: (st, s, e) => { if (self(s, e.m)) { const a = active(st); st.P[a].t.nAtk = (st.P[a].t.nAtk ?? 0) - 2; } } } });
hook('m/ragling', { on: { died: (_st, s, e) => [job('fxRoll', e.a, { id: 'm/rag-man', card: { uid: s.m!.uid, id: s.m!.id } })] } });
hook('m/round-worm', { on: { mcombat: (st, s, e) => { if (self(s, e.m)) st.P[e.p].t.nAtk = (st.P[e.p].t.nAtk ?? 0) + 1; } } });
hook('m/steven', {
  on: {
    atkroll: (st, s, e) => {
      if (!self(s, e.m)) return [];
      if (e.v === 2) return [job('dmg', e.p, { to: `p:${e.p}`, n: 2, src: 'm/steven' })];
      if (e.v === 6) { log(st, 'Steven: se cancela todo y termina el turno.', 'm/steven'); cancelAllAndEnd(st); }
      return [];
    },
  },
});
hook('m/trap-door', { on: { event: (_st, _s, e) => [job('fxRoll2', e.a, { why: 'Trap Door!', t: 'trapDoor', card: e.card })] } });

// Sin efecto propio: Charger, Hush, The Cage (solo vida, evasión y recompensa).
