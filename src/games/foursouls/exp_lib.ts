// Four Souls: ayudas para escribir las cartas de las expansiones (exp_*.ts).
import type { PlayerId } from '../../core/types';
import { def } from './cards';
import { active, allMons, behave, findItem, HOOK, log, nm, rint, type HookSet, type Job, type Mon, type Src, type State } from './engine';
import { ask, cardOpt, H, job, now_, playerOpt, textOpt } from './flow';
import { FX, type Fx } from './effects';

/** Cartas cuyo efecto está escrito en el motor mismo (flow.ts, engine.ts, logic.ts), no en ganchos. */
export const CORE = new Set<string>([
  'm/curse-of-fatigue', 'm/curse-of-tiny-hands', 't/mama-haunt', 'm/curse-of-the-soulless', 'm/charmed-monstro',
  'm/moms-heart', 'm/it-lives', 'r/all-hallows-eve', 'r/haunted', 'r/equality', 'r/laser-eye', 'r/pity-for-the-poor',
  'r/static-shock', 'r/shadow-of-war', 'r/heavy-is-the-head', 'r/tax-for-the-mighty', 'r/blood-lust', 'r/blind-rage',
  'r/battle-royale', 'r/battle-royale-2', 'r/battle-royale-3', 'r/blessing-of-the-sack', 'm/the-siren', 'm/curse-of-the-suspicious',
  'm/curse-of-blood-lust', 'm/krampus', 'm/gish', 'm/ultra-greed', 'r/gus', 't/1-up', 'l/rib-of-greed', 'l/lucky-toe', 'l/poker-chip',
  't/magnet', 't/damocles', 'l/bag-lunch', 't/backstabber', 'r/the-isaac-of-isaac-re-isaac', 'c/ball-of-tumors', 'c/soulbound',
  'c/lollypop', 'm/deaths-head', 't/car-battery', 't/fire-mind', 't/abaddon', 't/guppys-eye', 's/strawberry', 'c/boyfriend', 'c/crewmate', 'm/cursed-lil-haunt', 'r/angelic-intervention', 'r/shadow-of-famine',
  's/soul-of-envy', 's/soul-of-lust', 's/soul-of-pride', 's/soul-of-sloth', 's/soul-of-wrath',
]);
/** Suma ganchos a una carta (se pueden registrar en partes). */
export function hook(id: string, h: HookSet) {
  const o = (HOOK[id] ??= {});
  if (h.on) o.on = { ...(o.on ?? {}), ...h.on };
  if (h.mod) o.mod = { ...(o.mod ?? {}), ...h.mod };
  if (h.immune) o.immune = h.immune;
  if (h.combat) o.combat = h.combat;
}
/** No recibe daño de combate con estas tiradas de ataque. */
export const immuneTo = (...vs: number[]): HookSet['immune'] => (_st, _s, _p, v) => vs.includes(v);
/** Es su turno (el dueño de la carta es el jugador activo). */
export const myTurn = (st: State, s: Src) => s.own != null && active(st) === s.own;
/** Un trinket o un loot que no hace nada al jugarse (lo hace estando en juego). */
export const noop: Fx = { res: () => {} };
export function trinket(...ids: string[]) { for (const id of ids) FX[id] = noop; }

/** Trabajos para cada jugador / cada monstruo. */
export const dmgEachPlayer = (st: State, by: PlayerId, n: number, src?: string, skip: PlayerId[] = []): Job[] =>
  st.seats.filter((q) => !skip.includes(q)).map((q) => job('dmg', by, { to: `p:${q}`, n, src }));
export const dmgEachMon = (st: State, by: PlayerId, n: number, src?: string, skip?: Mon): Job[] =>
  allMons(st).filter(({ m }) => m !== skip).map(({ m }) => job('dmg', by, { to: `m:${m.uid}`, n, src, by }));
/** El jugador elige a quién hacerle daño (monstruo o jugador). */
export const pickDmg = (p: PlayerId, n: number, src: string, who: 'any' | 'monster' | 'player' | 'otherPlayer' = 'any', extra: Record<string, any> = {}): Job =>
  job('pickDamage', p, { n, who, src, ...extra });
/** Un jugador al azar entre estos. */
export const randomOf = (xs: PlayerId[]) => xs[rint(xs.length)];

/** Elegir uno entre varios caminos (cada uno, trabajos). Pregunta solo si hay más de uno. */
H.choose = (st, j) => {
  const opts: { label: string; jobs: Job[] }[] = j.d.opts;
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: j.d.title ?? 'Elegí uno', opts: opts.map((o, i) => textOpt(String(i), o.label)), min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  now_(st, ...opts[Number(j.ans[0])].jobs);
};
/** Votar: cada jugador vivo elige a la vez (en orden, cada uno en su celu); los más votados reciben lo que diga `then`. */
H.voteFor = (st, j) => {
  const box = j.d.box as string;
  st.votes[box] ??= {};
  const voters = st.seats.filter((q) => !st.P[q].dead);
  const next = voters.find((q) => !(q in st.votes[box]));
  if (next) {
    const opts = (j.d.opts as { k: string; label: string; pid?: PlayerId }[]);
    const n = Math.min((j.d.times?.[next] ?? 1) + (st.P[next].char === 'c/crewmate' && opts.length > 1 ? 1 : 0), opts.length);
    if (!j.ans) { ask(st, j, { title: j.d.title, text: j.d.text, opts, min: n, max: n, pub: `${nm(next)} está votando` }, next); return; }
    st.votes[box][next] = j.ans.join(',');
    delete j.ans;
    now_(st, j);
    return;
  }
  const tally: Record<string, number> = {};
  for (const v of Object.values(st.votes[box])) for (const k of v.split(',')) tally[k] = (tally[k] ?? 0) + 1;
  delete st.votes[box];
  const best = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter((k) => tally[k] === best);
  log(st, `Gana la votación: ${top.map((k) => (k.startsWith('p:') ? nm(k.slice(2)) : k.startsWith('m:') ? def(allMons(st).find((x) => x.m.uid === k.slice(2))?.m.id ?? 'm/clotty').name : k)).join(', ')}.`);
  const then: string = j.d.then;
  const out: Job[] = [];
  for (const k of top) {
    if (then === 'dmg1') out.push(job('dmg', j.p, { to: k, n: 1, src: j.d.src }));
    else if (then === 'kill') out.push(job('kill', j.p, { to: k }));
    else out.push(job(then, j.p, { ...(j.d.x ?? {}), win: k, top }));
  }
  now_(st, ...out);
};
/** Las opciones de voto: los jugadores vivos (y los monstruos, si van). */
export function voteOpts(st: State, monsters = false) {
  return [
    ...st.seats.filter((q) => !st.P[q].dead).map((q) => playerOpt(st, q)),
    ...(monsters ? allMons(st).map(({ m }) => ({ k: `m:${m.uid}`, label: def(m.id).name, card: m.id })) : []),
  ];
}

/** Elegir un mazo y hacer algo con él (`then`: un trabajo que recibe `deck`). Con `may`, se puede no elegir. */
H.pickDeckDo = (st, j) => {
  if (!j.ans) { ask(st, j, { title: j.d.title ?? '¿Qué mazo?', opts: [textOpt('loot', 'Loot'), textOpt('treasure', 'Tesoros'), textOpt('monster', 'Monstruos'), ...(j.d.may ? [textOpt('no', 'Ninguno')] : [])], min: 1, max: 1, pub: `${nm(j.p)} elige un mazo` }); return; }
  if (j.ans[0] !== 'no') now_(st, job(j.d.then, j.p, { ...(j.d.x ?? {}), deck: j.ans[0] }));
};
/** +N de ataque hasta el final del turno. */
H.tAtkUp = (st, j) => { st.P[j.p].tAtk += j.d.n; log(st, `${nm(j.p)} gana +${j.d.n} de ataque hasta el final del turno.`); };
/** Recargar un objeto puntual. */
H.chargeItem = (st, j) => { const f = findItem(st, j.d.item); if (f && !f.it.charged) { f.it.charged = true; log(st, `Se recarga ${def(f.it.id).name}.`, f.it.id); } };
/** Desactivar un objeto cualquiera (se puede no hacerlo). */
H.deactivate = (st, j) => {
  const opts = st.seats.flatMap((q) => st.P[q].items.filter((it) => it.charged && def(behave(it)).act).map((it) => ({ ...cardOpt(it, nm(q)), k: it.uid })));
  if (!opts.length) return;
  if (!j.ans) { ask(st, j, { title: `${j.d.src ? def(j.d.src).name + ': ' : ''}¿desactivás un objeto?`, opts: [...opts, textOpt('no', 'Ninguno')], min: 1, max: 1, pub: `${nm(j.p)} elige` }); return; }
  const f = j.ans[0] !== 'no' ? findItem(st, j.ans[0]) : null;
  if (f) { f.it.charged = false; log(st, `Se desactiva ${def(f.it.id).name}.`, f.it.id); }
};
/** Curar a un monstruo. */
export function healMon(st: State, m: Mon, n: number) { if (m.dmg > 0) { m.dmg = Math.max(0, m.dmg - n); log(st, `${def(m.id).name} se cura ${n}.`, m.id); } }
