// Escenas de prueba de Deep Regrets: solo andan en el modo prueba (st.debug). Dejan la partida a mitad
// de semana con lo necesario para probar una parte del juego sin jugar días enteros.
// Las cartas se sacan de donde están (el Mar, los mazos), así no se duplica nada.
import type { PlayerId } from '../../core/types';
import { FISH_BY_ID, ITEM_BY_ID, type Depth, type FishDef, type ItemDef } from './cards';
import * as E from './engine';
import type { Card, Die, State } from './engine';

export type SceneK = 'port' | 'sea' | 'end';
export const SCENE_NAME: Record<SceneK, string> = {
  port: 'En el Puerto: vender, montar, comprar',
  sea: 'En el Mar: pescar, comer, usar objetos, Calavera y Ataúd',
  end: 'Sábado, último turno: ver el final y los puntos',
};

export function scene(st: State, me: PlayerId, k: SceneK): boolean {
  if (!st.debug || st.phase === 'done' || !st.seats.includes(me)) return false;
  const fromSea = (ok: (f: FishDef) => boolean): Card | null => {
    for (const sh of st.sea) {
      const i = sh.findIndex((c) => ok(FISH_BY_ID[c.id]));
      if (i >= 0) { const [c] = sh.splice(i, 1); return { uid: c.uid, id: c.id }; }
    }
    return null;
  };
  const fish = (...oks: ((f: FishDef) => boolean)[]) => oks.map((ok) => fromSea(ok)).filter((c): c is Card => !!c);
  const item = (kind: 'rod' | 'reel' | 'supply' | 'dink', ok: (i: ItemDef) => boolean = () => true): Card | null => {
    const d = st.decks[kind];
    const i = d.findIndex((c) => ok(ITEM_BY_ID[c.id]));
    return i >= 0 ? d.splice(i, 1)[0] : null;
  };
  const regs = (n: number) => st.regDeck.splice(0, n);
  const some = <T,>(xs: (T | null)[]) => xs.filter((x): x is T => !!x);
  const fair = (min: number) => (f: FishDef) => f.size !== null && f.foul === false && (f.value ?? 0) >= min;
  const foul = (min: number) => (f: FishDef) => f.size !== null && f.foul === true && (f.value ?? 0) >= min && !f.display;
  const eats = (f: FishDef) => f.size !== null && !!f.eat?.length && !f.display;

  // El día y el turno: miércoles, fase de acciones, le toca a quien pidió la escena.
  st.day = k === 'end' ? 6 : 3; st.phase = 'act'; st.queue = []; st.asks = []; st.mus = {}; st.hook = null; st.acted = false; st.extra = null;
  st.shopping = null; st.again = false; st.skull = false; st.cur = me; st.first = st.seats.indexOf(me); st.turnNo++;

  st.seats.forEach((p, i) => {
    const P = st.P[p];
    // Los dados de equipo vuelven a la bolsa; los de jugador quedan frescos.
    const all = P.fresh.concat(P.spent);
    st.bag.push(...all.filter((d) => d.kind !== 'player' && d.kind !== 'omen'));
    const mine = all.filter((d) => d.kind === 'player' || d.kind === 'omen');
    mine.forEach((d, j) => { d.v = [3, 3, 2, 1][j] ?? 1; });
    P.fresh = mine; P.spent = []; P.passed = false; P.shops = []; P.reelUsed = false;
    if (p === me) return;
    // Los demás quedan en el Mar con algo en la mano, para que la mesa no esté vacía.
    P.loc = 'sea'; P.depth = ((i % 3) + 1) as Depth; P.bucks = 2 + i;
    P.hand.push(...fish(fair(1)));
    P.regrets.push(...regs(1 + (i % 3)));
    if (k === 'end') {
      // Para el final: todos con trofeos, más remordimientos y ya pasaron.
      P.loc = 'port'; P.passed = true;
      P.mounted.forEach((m, j) => { if (!m && j <= i % 2) P.mounted[j] = fish(fair(2))[0] ?? null; });
      P.regrets.push(...regs(2));
    }
  });

  const P = st.P[me];
  const tackle = (kind: Die['kind']) => {
    const i = st.bag.findIndex((d) => d.kind === kind);
    if (i < 0) return;
    const [d] = st.bag.splice(i, 1);
    d.v = E.maxFace(d);
    P.fresh.push(d);
  };
  const rod = item('rod', (x) => !!x.rod);
  const reel = item('reel', (x) => !x.special);
  P.items.push(...some([rod, reel]));
  P.rod = rod?.uid ?? null; P.reel = reel?.uid ?? null;
  P.worms = true; P.lifeboat = true; P.col = null;
  st.ring = me;
  if (k === 'port' || k === 'end') {
    P.loc = 'port'; P.depth = 1; P.bucks = 6;
    P.regrets.push(...regs(4));
    P.hand.push(...fish(fair(3), fair(2), foul(2), (f) => f.size === 'S' && f.foul === false && (f.value ?? 0) >= 1, eats));
    if (!P.mounted[0]) P.mounted[0] = fish(fair(2))[0] ?? null;
    P.items.push(...some([item('supply', (x) => x.special === 'cloche'), item('supply', (x) => !!x.use?.length && !x.onHook && !x.onShop)]));
    P.dinks.push(...some([item('dink', (x) => !!x.onShop), item('dink', (x) => !!x.use?.length && !x.onHook && !x.onShop)]));
    E.log(st, k === 'end' ? `Escena de prueba: sábado, los demás ya pasaron; queda un último turno, para ${E.nm(me)}.` : `Escena de prueba: Puerto, con plata, peces y objetos para ${E.nm(me)}.`);
  } else {
    P.loc = 'sea'; P.depth = 2; P.bucks = 3;
    tackle('green'); tackle('orange');
    P.regrets.push(...regs(2));
    P.hand.push(...fish(eats, eats, fair(2)));
    P.shown.push(...fish((f) => f.display === 'skull', (f) => f.display === 'coffin'));
    P.items.push(...some([item('supply', (x) => !!x.onHook), item('supply', (x) => !!x.use?.length && x.where !== 'port' && !x.onHook && !x.onShop)]));
    P.dinks.push(...some([item('dink', (x) => !!x.onHook), item('dink', (x) => !!x.onHook)]));
    E.log(st, `Escena de prueba: Mar II, con dados, peces para comer, objetos, la Calavera y el Ataúd para ${E.nm(me)}.`);
  }
  E.bump(st, 'scene', me);
  return true;
}
