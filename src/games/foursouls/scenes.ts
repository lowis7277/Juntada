// Escenas de prueba de Four Souls: solo andan en el modo prueba (st.debug). Arman una situación
// para probar una parte del juego sin jugar la partida entera. Las cartas se sacan de los mazos
// (o de donde estén), así no se duplica nada.
import type { PlayerId } from '../../core/types';
import { def } from './cards';
import { discard, freshTurn, newItem, newMon, type Card, type State } from './engine';

export type SceneK = 'fight' | 'respond' | 'items' | 'win' | 'exp';
export const SCENE_NAME: Record<SceneK, string> = {
  fight: 'Tu turno: loot, ataque y compra',
  respond: 'Turno de otro: responder con loot y objetos',
  items: 'Muchos objetos para usar',
  win: 'Te falta un alma: matá al jefe',
  exp: 'Expansiones: habitaciones, personaje con habilidad, huevos y varios dados (con Requiem)',
};

/** Saca una carta de donde esté (mazos, descartes, tienda, manos, objetos). */
function take(st: State, id: string): Card | null {
  for (const k of ['loot', 'treasure', 'monster', 'room'] as const) {
    for (const pile of [st.decks[k], st.disc[k]]) {
      const i = pile.findIndex((c) => c.id === id);
      if (i >= 0) return pile.splice(i, 1)[0];
    }
  }
  const s = st.shop.findIndex((c) => c?.id === id);
  if (s >= 0) { const c = st.shop[s]!; st.shop[s] = st.decks.treasure.shift() ?? null; return c; }
  for (const p of st.seats) {
    const P = st.P[p];
    const h = P.hand.findIndex((c) => c.id === id);
    if (h >= 0) return P.hand.splice(h, 1)[0];
    const it = P.items.findIndex((c) => c.id === id && !c.eternal);
    if (it >= 0) { const [x] = P.items.splice(it, 1); return { uid: x.uid, id: x.id }; }
  }
  for (const pile of st.mons) { const i = pile.findIndex((m) => m.id === id); if (i >= 0) { const [m] = pile.splice(i, 1); return { uid: m.uid, id: m.id }; } }
  return null;
}

export function scene(st: State, me: PlayerId, k: SceneK): boolean {
  if (!st.debug || st.phase !== 'play' || !st.seats.includes(me)) return false;
  if (k === 'exp' && !st.opts.exps.includes('rq')) return false;
  const others = st.seats.filter((p) => p !== me);
  const loot = (p: PlayerId, ...ids: string[]) => { for (const id of ids) { const c = take(st, id); if (c) st.P[p].hand.push(c); } };
  const item = (p: PlayerId, ...ids: string[]) => { for (const id of ids) { const c = take(st, id); if (c) st.P[p].items.push(newItem(c)); } };
  const mons = (...ids: string[]) => {
    for (const pile of st.mons) for (const m of pile.splice(0)) st.disc.monster.push({ uid: m.uid, id: m.id });
    st.mons = ids.map((id) => { const c = take(st, id); return c ? [newMon(c)] : []; });
  };
  // Todo limpio: sin pila, sin preguntas, todos vivos y con la vida llena.
  for (const it of st.stack) if (it.k === 'loot' && it.d.card) discard(st, it.d.card);
  st.stack = []; st.win = null; st.cleared = null; st.combat = null; st.asks = []; st.frames = [];
  for (const p of st.seats) { const P = st.P[p]; P.dmg = 0; P.dead = false; P.tAtk = 0; P.tHp = 0; P.tRoll = 0; P.shields = []; P.skip = false; }
  st.turnNo++;
  st.turn = freshTurn();

  const active = k === 'respond' ? others[0] : me;
  st.cur = st.seats.indexOf(active);
  for (const p of st.seats) { st.P[p].plays = p === active ? 1 : 0; st.P[p].charOn = true; for (const it of st.P[p].items) it.charged = true; }

  if (k === 'fight') {
    st.P[me].cents = 12;
    loot(me, 'l/bomb', 'l/pills-2', 'l/dice-shard', 'l/a-nickel', 'l/ii-the-high-priestess', 'l/xiv-temperance');
    item(me, 't/spoon-bender', 't/the-d100');
    mons('m/fly', 'm/monstro');
    for (const q of others) loot(q, 'l/butter-bean', 'l/soul-heart', 'l/dice-shard');
  }
  if (k === 'respond') {
    // Le toca a otro: cambiá de jugador en la barra de arriba, atacá con él y respondé con vos.
    loot(me, 'l/dice-shard', 'l/i-the-magician', 'l/butter-bean', 'l/bomb');
    item(me, 't/mini-mush', 't/godhead');
    mons('m/red-host', 'm/gurdy');
    loot(active, 'l/a-penny', 'l/2-cents');
  }
  if (k === 'items') {
    st.P[me].cents = 20;
    item(me, 't/jawbone', 't/book-of-sin', 't/mystery-sack', 't/sack-head', 't/the-battery', 't/razor-blade', 't/crystal-ball', 't/flush', 't/smelter', 't/golden-razor-blade');
    loot(me, 'l/a-penny', 'l/lil-battery');
    mons('m/pooter', 'm/squirt');
  }
  if (k === 'win') {
    const bosses = ['m/war', 'm/gurdy', 'm/monstro'].map((id) => take(st, id)).filter((c): c is Card => !!c);
    for (const c of bosses) st.P[me].souls.push({ ...c, v: def(c.id).souls ?? 1 });
    while (st.P[me].souls.reduce((a, s) => a + s.v, 0) > 3) { const s = st.P[me].souls.pop()!; discard(st, s); }
    mons('m/the-haunt', 'm/fly');
    const m = st.mons[0][0];
    if (m) m.dmg = (def(m.id).hp ?? 1) - 1;
    loot(me, 'l/bomb');
  }
  if (k === 'exp') {
    const twin = st.seats.find((q) => q !== me && st.P[q].char === 'c/the-capricious');
    if (twin) st.P[twin].char = st.P[me].char; // que no haya dos iguales
    st.P[me].char = 'c/the-capricious';
    st.P[me].cents = 15;
    item(me, 't/guppys-eye', 't/mutant-spider'); // Mutant Spider (Four Souls+): la próxima tirada con 4 dados
    loot(me, 'l/bomb', 'l/a-penny');
    for (const q of others) loot(q, 'l/butter-bean', 'l/dice-shard');
    mons('m/fly', 'm/pooter');
    if (st.mons[0][0]) st.eggs[`m:${st.mons[0][0].uid}`] = 2;
    st.eggs[`p:${others[0]}`] = 1;
    for (const pile of st.rooms) for (const r of pile.splice(0)) st.disc.room.push({ uid: r.uid, id: r.id });
    st.rooms = ['r/beggar', 'r/gus'].map((id) => { const c = take(st, id); return c ? [newMon(c)] : []; }).filter((x) => x.length);
  }
  st.log.push({ n: ++st.logN, t: `Escena de prueba: ${SCENE_NAME[k]}.` });
  return true;
}
