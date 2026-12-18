import { describe, expect, it } from 'vitest';
import { bestTreasures, treasureScore, TREASURE_BY_ID } from './cards';
import { checkLair, edgeOf, emptyLair, open, randomLair, type Lair } from './lair';
import { act, create, fatigueOptions, mapOf, payOptions, view, type State } from './logic';

const A = 'a', B = 'b';
/** Un laberinto a mano: piezas en una fila y sin paredes (salvo las pedidas). */
function lair(feat: Record<number, Lair['feat'][number]>, walls: number[] = []): Lair {
  const l = emptyLair();
  for (const k in feat) l.feat[+k] = feat[k];
  l.walls = walls;
  return l;
}
/** Partida lista para explorar: a explora el laberinto de b. */
function ready(la: Lair, lb: Lair, first = A): State {
  const st = create([A, B], { debug: false });
  st.L[A] = { ...st.L[A], ...la, walls: [...la.walls], feat: [...la.feat] };
  st.L[B] = { ...st.L[B], ...lb, walls: [...lb.walls], feat: [...lb.feat] };
  st.L[A].ready = true; st.L[B].ready = true;
  st.ask = { k: 'first', who: A };
  expect(act(st, A, { t: 'first', who: first, ti: st.ti })).toBe(true);
  return st;
}
const W = (n: number) => ({ w: n, y: 0, g: 0 });
const fullLair = () => randomLair();

describe('laberinto legal', () => {
  it('pide todas las piezas y de 17 a 20 paredes', () => {
    const l = emptyLair();
    expect(checkLair(l).ok).toBe(false);
    expect(checkLair(l).missing).toEqual({ start: 1, exit: 1, chest: 3, blob: 3, pit: 3 });
    for (let i = 0; i < 100; i++) expect(checkLair(randomLair()).ok).toBe(true);
  });
  it('marca las casillas que quedan encerradas', () => {
    // A1 encerrada: paredes al este y al sur.
    const l = lair({ 7: 'start' }, [edgeOf(0, 'e')!, edgeOf(0, 's')!]);
    expect(checkLair(l).unreachable).toEqual([0]);
  });
  it('regla del peligro: no se puede llegar a un objetivo solo pasando por dos trampas', () => {
    // Pasillo A1..A6 cerrado abajo: Inicio, Foso, Foso, Cofre.
    const walls = [0, 1, 2, 3, 4, 5];
    const l = lair({ 0: 'start', 1: 'pit', 2: 'pit', 3: 'chest' }, walls);
    expect(checkLair(l).peril).toEqual([3]);
    const l2 = lair({ 0: 'start', 1: 'pit', 2: 'blob', 3: 'chest' }, walls);
    expect(checkLair(l2).peril).toEqual([]);
  });
});

describe('construir', () => {
  it('cada uno arma el suyo; el primero listo elige quién explora', () => {
    const st = create([A, B], { debug: false });
    expect(act(st, A, { t: 'ready', on: true })).toBe(false); // vacío: no es legal
    act(st, A, { t: 'random' }); act(st, B, { t: 'random' });
    expect(act(st, B, { t: 'ready', on: true })).toBe(true);
    expect(act(st, A, { t: 'ready', on: true })).toBe(true);
    expect(st.ask).toEqual({ k: 'first', who: B });
    expect(act(st, B, { t: 'first', who: A, ti: st.ti })).toBe(true);
    expect(st.phase).toBe('explore');
    expect(st.cur).toBe(A);
    // Arranca en el Inicio del laberinto de B, con los 6 cubos frescos.
    expect(st.X[A].pos).toBe(st.L[B].feat.indexOf('start'));
    expect(st.X[A].cubes.fresh).toEqual({ w: 4, y: 1, g: 1 });
  });
  it('no deja más de 20 paredes ni piezas de más', () => {
    const st = create([A, B], { debug: false });
    for (let e = 0; e < 20; e++) expect(act(st, A, { t: 'wall', e, on: true })).toBe(true);
    expect(act(st, A, { t: 'wall', e: 30, on: true })).toBe(false);
    expect(act(st, A, { t: 'put', cell: 0, f: 'start' })).toBe(true);
    expect(act(st, A, { t: 'put', cell: 1, f: 'start' })).toBe(false);
  });
});

describe('explorar', () => {
  // Laberinto de B: Inicio en A1 (0), Foso en A2 (1), Cofre en B1 (6), Blob en B2 (7), Salida en C1 (12).
  const lb = () => lair({ 0: 'start', 1: 'pit', 6: 'chest', 7: 'blob', 12: 'exit' });
  it('avanzar a una casilla desconocida la conoce, con sus paredes', () => {
    const st = ready(fullLair(), lb());
    expect(act(st, A, { t: 'creep', cell: 6, pay: W(1), ti: st.ti })).toBe(true);
    const m = mapOf(st, A);
    expect(m[6]).toMatchObject({ k: true, f: 'chest' });
    expect(st.X[A].cubes.spent.w).toBe(1);
  });
  it('caer en un peligro desconocido golpea; si es conocido, hay que pelear', () => {
    const st = ready(fullLair(), lb());
    act(st, A, { t: 'creep', cell: 1, pay: W(1), ti: st.ti });
    // El Foso cansa 2 Frescos: con blancos y de colores hay que elegir.
    expect(st.ask?.k).toBe('fatigue');
    const opts = fatigueOptions(st.X[A].cubes, 2, true);
    expect(act(st, A, { t: 'fatigue', pick: opts[0], ti: st.ti })).toBe(true);
    expect(total3(st.X[A].cubes.fat)).toBe(2);
    // Peleando ahí no se puede abrir nada: solo pelear, salir o terminar.
    expect(act(st, A, { t: 'open', ti: st.ti })).toBe(false);
  });
  it('espiar antes evita el golpe, y entrar después obliga a desarmar', () => {
    const st = ready(fullLair(), lb());
    expect(act(st, A, { t: 'peer', cell: 1, pay: { w: 0, y: 0, g: 1 }, ti: st.ti })).toBe(true);
    expect(st.mode).toEqual({ k: 'peer', cell: 1, must: false });
    expect(act(st, A, { t: 'peerIn', ti: st.ti })).toBe(true);
    expect(st.ask).toBeNull();
    expect(st.mode).toEqual({ k: 'fight' });
    expect(act(st, A, { t: 'end', ti: st.ti })).toBe(false);
    expect(act(st, A, { t: 'fight', pay: W(3), ti: st.ti })).toBe(true);
    expect(st.L[B].gone[1]).toBe(true); // ganes o pierdas, el Foso se va
  });
  it('el Blob que sobrevive queda con menos vida', () => {
    const st = ready(fullLair(), lb());
    st.X[A].pos = 6; st.X[A].known[6] = true; st.X[A].known[7] = true;
    act(st, A, { t: 'creep', cell: 7, pay: W(1), ti: st.ti });
    expect(st.mode).toEqual({ k: 'fight' });
    act(st, A, { t: 'fight', pay: W(1), ti: st.ti }); // un dado: como mucho 4, no llega a 6
    expect(st.L[B].dmg[7]).toBe(6 - st.roll!.sum);
    expect(st.X[A].monsters).toBe(0);
  });
  it('abrir un Cofre da un tesoro del mazo y uno de la vista', () => {
    const st = ready(fullLair(), lb());
    act(st, A, { t: 'creep', cell: 6, pay: W(1), ti: st.ti });
    const shown = [...st.display];
    expect(act(st, A, { t: 'open', ti: st.ti })).toBe(true);
    expect(st.ask?.k).toBe('take');
    expect(act(st, A, { t: 'take', id: shown[1], ti: st.ti })).toBe(true);
    expect(st.X[A].hand).toHaveLength(2);
    expect(st.X[A].hand).toContain(shown[1]);
    expect(st.display).toHaveLength(3);
    expect(st.X[A].chests).toBe(1);
  });
  it('correr frena al entrar a algo; retroceder pasa por lo conocido vacío', () => {
    const st = ready(fullLair(), lair({ 0: 'start', 3: 'chest', 20: 'pit', 21: 'pit', 22: 'blob', 23: 'blob', 24: 'blob', 25: 'chest', 26: 'chest', 35: 'exit' }));
    expect(act(st, A, { t: 'hustle', pay: { w: 0, y: 1, g: 0 }, ti: st.ti })).toBe(true);
    act(st, A, { t: 'step', cell: 1, ti: st.ti });
    act(st, A, { t: 'step', cell: 2, ti: st.ti });
    act(st, A, { t: 'step', cell: 3, ti: st.ti }); // Cofre: frena (y ya eran 3 pasos)
    expect(st.mode).toBeNull();
    expect(st.X[A].pos).toBe(3);
    st.X[A].cubes.fresh.y = 1;
    const v = view(st, A);
    expect(v.back.map(([c]) => c).sort()).toEqual([0, 1, 2]);
    expect(act(st, A, { t: 'back', path: [2, 1], pay: { w: 0, y: 1, g: 0 }, ti: st.ti })).toBe(true);
    expect(st.X[A].pos).toBe(1);
  });
  it('salir pide el requisito; el otro juega un último turno y termina', () => {
    const st = ready(fullLair(), lb());
    st.X[A].pos = 12; st.X[A].known[12] = true;
    expect(act(st, A, { t: 'exit', ti: st.ti })).toBe(false);
    st.X[A].chests = 2; st.X[A].monsters = 2;
    expect(act(st, A, { t: 'exit', ti: st.ti })).toBe(true);
    expect(st.cur).toBe(B);
    expect(st.finalFor).toBe(B);
    expect(act(st, B, { t: 'end', ti: st.ti })).toBe(true);
    expect(st.phase).toBe('done');
    expect(st.final![0].pid).toBe(A); // 4 por salir primero y 2 por los monstruos
  });
  it('se queda sin cubos y el turno pasa solo', () => {
    const st = ready(fullLair(), lb());
    st.X[A].cubes.fresh = W(1);
    act(st, A, { t: 'creep', cell: 6, pay: W(1), ti: st.ti });
    expect(st.cur).toBe(B);
    // Refresco: los gastados vuelven a frescos.
    expect(st.X[B].cubes.fresh).toEqual({ w: 4, y: 1, g: 1 });
  });
  it('guardar cubos termina el turno y se usan dos veces', () => {
    const st = ready(fullLair(), lb());
    expect(act(st, A, { t: 'conserve', pool: { w: 2, y: 0, g: 0 }, ti: st.ti })).toBe(true);
    expect(st.cur).toBe(B);
    act(st, B, { t: 'end', ti: st.ti });
    expect(st.X[A].cubes.cons.w).toBe(2);
    expect(act(st, A, { t: 'thaw', c: 'w', ti: st.ti })).toBe(true);
    expect(st.X[A].cubes.fresh.w).toBe(3);
  });
  it('acciones viejas (otro ti) no cuentan', () => {
    const st = ready(fullLair(), lb());
    const ti = st.ti;
    expect(act(st, A, { t: 'creep', cell: 6, pay: W(1), ti })).toBe(true);
    expect(act(st, A, { t: 'creep', cell: 7, pay: W(1), ti })).toBe(false);
  });
});

describe('pagos', () => {
  it('ofrece cada forma distinta de pagar', () => {
    expect(payOptions({ w: 4, y: 1, g: 1 }, [{ any: 2 }, { col: 'g' }])).toHaveLength(5);
    expect(payOptions({ w: 0, y: 0, g: 1 }, [{ any: 2 }, { col: 'g' }])).toEqual([{ w: 0, y: 0, g: 1 }]);
  });
});

describe('tesoros', () => {
  const D = { chests: 0, monsters: 0, traps: 0, exitedFirst: false, allKnown: false };
  it('el ejemplo del manual: Copa serena, Pergamino de la armonía y dos Fragmentos suman 14 (+1 y +1 boca abajo)', () => {
    const r = bestTreasures(['goblet', 'harmonyscroll', 'moon1', 'sun1', 'pilferer', 'warrior'], D);
    expect(r.up.sort()).toEqual(['goblet', 'harmonyscroll', 'moon1', 'sun1'].sort());
    expect(r.total).toBe(1 + 5 + 3 + 3 + 2);
  });
  it('dos Fragmentos con el mismo nombre no se suman', () => {
    const up = ['moon1', 'moon2'].map((id) => TREASURE_BY_ID[id]);
    expect(treasureScore(up[0], up, D)).toBe(1);
  });
});

describe('secretos', () => {
  it('nadie ve el laberinto ni los tesoros del otro', () => {
    const st = ready(fullLair(), fullLair());
    // Dos tesoros que no estén en la muestra (la muestra es pública y sale al azar).
    const secret = st.deck.filter((id) => !st.display.includes(id) && id !== 'moon2' && id !== 'sun2').slice(0, 2);
    st.X[B].hand = secret;
    const v = view(st, A);
    expect(v.hand).toEqual([]);
    expect(v.mine!.feat).toEqual(st.L[A].feat);
    // Del laberinto de B, A solo sabe lo que hay en sus casillas conocidas.
    const map = v.maps[A];
    map.forEach((c, i) => { if (!st.X[A].known[i]) expect(c.f).toBeNull(); });
    const json = JSON.stringify(v);
    for (const id of secret) expect(json).not.toContain(`"${id}"`);
    // Alguien de afuera no ve ningún laberinto.
    const out = view(st, 'z');
    expect(out.mine).toBeNull();
    expect(out.draft).toBeNull();
    expect(out.hand).toEqual([]);
  });
  it('mientras arman, cada uno ve solo el suyo', () => {
    const st = create([A, B], { debug: false });
    act(st, B, { t: 'random' });
    const v = view(st, A);
    expect(v.draft!.feat.every((f) => f === null)).toBe(true);
    expect(JSON.stringify(v.maps) + JSON.stringify(v.mine)).not.toContain('chest');
  });
});

describe('escenas de prueba', () => {
  it('solo andan en modo prueba y dejan lista la situación', () => {
    const st = create([A, B], { debug: false });
    expect(act(st, A, { t: 'scene', k: 'fight' })).toBe(false);
    const d = create([A, B], { debug: true });
    expect(act(d, A, { t: 'scene', k: 'fight' })).toBe(true);
    const b = d.L[B].feat.indexOf('blob');
    expect(open(d.L[B], d.X[A].pos!)).toContain(b);
    expect(d.X[A].known[b]).toBe(true);
    expect(act(d, A, { t: 'scene', k: 'last' })).toBe(true);
    expect(d.finalFor).toBe(A);
    act(d, A, { t: 'end', ti: d.ti });
    expect(d.phase).toBe('done');
  });
});

function total3(p: { w: number; y: number; g: number }) { return p.w + p.y + p.g; }
