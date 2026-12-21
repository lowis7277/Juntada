import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AMBUSH, CARDS, EXPLORE, GOAL, GOALS, GROUPS, SEASONS } from './cards';
import { __setShuffle, act, create, timeOf, view, type Action, type State } from './logic';

const H = { isHost: true };
const go = (st: State, a: Action) => act(st, 'a', a, H);
const flip = (st: State) => go(st, { t: 'flip', ti: st.ti });
beforeEach(() => __setShuffle((a) => [...a]));
afterEach(() => __setShuffle(null));
/** Una partida empezada con el mazo dado arriba de todo. */
function game(top: string[] = []): State {
  const st = create(['a']); go(st, { t: 'start' });
  st.deck = [...top, ...st.deck.filter((x) => !top.includes(x))];
  return st;
}

describe('cartas', () => {
  it('son las 41 del juego base', () => {
    expect([EXPLORE.length, AMBUSH.length, GOALS.length, SEASONS.length, 4]).toEqual([13, 4, 16, 4, 4]);
    expect(Object.keys(CARDS)).toHaveLength(17);
    for (const g of GROUPS) expect(GOALS.filter((x) => x.group === g)).toHaveLength(4);
  });
  it('las formas tienen la cantidad de cuadrados del original', () => {
    const n = (id: string) => { const c = CARDS[id]; return (c.kind === 'explore' ? c.shapes : c.kind === 'ambush' ? [c.shape] : []).map((s) => s.rows.join('').replace(/\./g, '').length); };
    expect(['rio', 'sembrados', 'caserio', 'olvidado'].map(n)).toEqual([[3, 5], [2, 5], [3, 5], [2, 4]]);
    expect(['arroyo', 'hacienda', 'huerto', 'arbol', 'pantanos', 'pesquera', 'rotas'].flatMap(n)).toEqual([5, 4, 4, 5, 5, 4, 1]);
    expect(['goblin', 'hobgoblin', 'kobold', 'gnoll'].flatMap(n)).toEqual([3, 4, 4, 5]);
  });
});

describe('armado', () => {
  it('sale un objetivo de cada tipo, siempre', () => {
    __setShuffle(null);
    for (let k = 0; k < 50; k++) expect(create(['a']).goals.map((g) => GOAL[g].group).sort()).toEqual([...GROUPS].sort());
  });
  it('se pueden sortear otros solo antes de empezar', () => {
    const st = create(['a']);
    expect(go(st, { t: 'draw' })).toBe(true);
    go(st, { t: 'start' });
    expect(go(st, { t: 'draw' })).toBe(false);
    expect(go(st, { t: 'solo', on: true })).toBe(false);
  });
  it('el mazo arranca con las 13 de exploración y una emboscada', () => {
    const st = game();
    expect(st.deck).toHaveLength(14); expect(st.ambush).toHaveLength(3); expect(view(st).hidden).toBe(1);
  });
});

describe('dar vuelta', () => {
  it('un doble toque da vuelta una sola', () => {
    const st = game(['rio', 'arroyo']); const ti = st.ti;
    expect(go(st, { t: 'flip', ti })).toBe(true); expect(go(st, { t: 'flip', ti })).toBe(false);
    expect(st.shown).toEqual(['rio']);
  });
  it('después de una ruina (o de las dos) sale otra enseguida, y va sobre una ruina', () => {
    const a = game(['templo', 'rio', 'huerto']); flip(a);
    expect(a.shown).toEqual(['templo', 'rio']); expect(view(a).onRuin).toBe(true);
    flip(a); expect(view(a).onRuin).toBe(false);
    const b = game(['templo', 'fuerte', 'rio']); flip(b);
    expect(b.shown).toHaveLength(3); expect(view(b).onRuin).toBe(true);
  });
  it('una emboscada después de una ruina se resuelve, y la ruina vale para la siguiente', () => {
    const st = game(['templo', 'goblin', 'rio']); flip(st);
    expect(st.shown).toEqual(['templo', 'goblin']); expect(view(st)).toMatchObject({ ruin: true, onRuin: false });
    flip(st); expect(view(st)).toMatchObject({ ruin: false, onRuin: true });
  });
});

describe('estaciones', () => {
  it('termina al llegar al tiempo o pasarlo, y ahí no salen más cartas', () => {
    const st = game(['rio', 'arroyo', 'hacienda', 'huerto', 'arbol']);
    for (let k = 0; k < 4; k++) { flip(st); expect(view(st).over).toBe(false); }
    expect(go(st, { t: 'score', ti: st.ti })).toBe(false);
    flip(st);
    expect(view(st)).toMatchObject({ time: 9, over: true });
    expect(flip(st)).toBe(false);
    expect(go(st, { t: 'score', ti: st.ti })).toBe(true); expect(st.phase).toBe('score');
  });
  it('la emboscada que salió se va; la que no salió se queda y se suma otra', () => {
    const top = ['arroyo', 'hacienda', 'huerto', 'arbol'];
    const end = (st: State) => { for (let g = 0; g < 20 && !view(st).over; g++) flip(st); go(st, { t: 'score', ti: st.ti }); go(st, { t: 'next', ti: st.ti }); };
    const a = game(['goblin', ...top]); end(a);
    expect(view(a).hidden).toBe(1); expect(a.deck).not.toContain('goblin');
    const b = game(top); end(b);
    expect(view(b).hidden).toBe(2); expect(b.deck).toHaveLength(15);
  });
  it('partidas enteras al azar: siempre terminan en 4 estaciones, sin cartas repetidas', () => {
    __setShuffle(null);
    for (let k = 0; k < 200; k++) {
      const st = create(['a']); go(st, { t: 'start' });
      for (let n = 0; st.phase !== 'done'; n++) {
        expect(n).toBeLessThan(100);
        if (st.phase === 'score') { go(st, { t: 'next', ti: st.ti }); continue; }
        if (view(st).over) { expect(timeOf(st.shown)).toBeGreaterThanOrEqual(SEASONS[st.season].time); go(st, { t: 'score', ti: st.ti }); continue; }
        expect(flip(st)).toBe(true);
        const all = [...st.deck, ...st.shown, ...st.ambush]; expect(new Set(all).size).toBe(all.length);
      }
      expect(st.season).toBe(3);
    }
  });
  it('la vista no cuenta el orden del mazo', () => {
    const v = view(game()); expect(v).not.toHaveProperty('deck'); expect(v).not.toHaveProperty('ambush');
  });
});

// Cada ejemplo se puntúa con la regla de verdad: las estrellas dibujadas tienen que dar lo mismo.
describe('los ejemplos de los objetivos', () => {
  const score = (id: string, ex: string[]): number => {
    const h = ex.length, w = ex[0].length;
    const at = (y: number, x: number) => (y < 0 || x < 0 || y >= h || x >= w ? null : ex[y][x]);
    const ter = (y: number, x: number) => { const c = at(y, x); return c === 'R' ? 'G' : c; };
    const nb = (y: number, x: number): [number, number][] => [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]];
    const cells: [number, number][] = ex.flatMap((r, y) => [...r].map((_, x) => [y, x] as [number, number]));
    const full = (y: number, x: number) => { const c = at(y, x); return c === null || (c !== '.' && c !== 'r'); };
    const has = (y: number, x: number, t: string) => nb(y, x).some(([a, b]) => ter(a, b) === t);
    const edge = (y: number, x: number) => nb(y, x).some(([a, b]) => at(a, b) === null);
    const count = (f: (y: number, x: number) => number | boolean) => cells.reduce((n, [y, x]) => n + Number(f(y, x)), 0);
    const clusters = (t: string) => {
      const seen = new Set<string>(); const out: [number, number][][] = [];
      for (const c of cells) {
        if (ter(...c) !== t || seen.has(`${c}`)) continue;
        const g: [number, number][] = [c]; seen.add(`${c}`);
        for (let i = 0; i < g.length; i++) for (const n of nb(...g[i])) if (ter(...n) === t && !seen.has(`${n}`)) { seen.add(`${n}`); g.push(n); }
        out.push(g);
      }
      return out.sort((a, b) => b.length - a.length);
    };
    const rows = ex.map((_, y) => [...ex[0]].map((__, x) => [y, x] as [number, number]));
    const cols = [...ex[0]].map((_, x) => ex.map((__, y) => [y, x] as [number, number]));
    switch (id) {
      case 'centinela': return count((y, x) => ter(y, x) === 'F' && edge(y, x));
      case 'ramas': return [...rows, ...cols].filter((l) => l.some((c) => ter(...c) === 'F')).length;
      case 'torre': return count((y, x) => ter(y, x) === 'F' && nb(y, x).every((c) => full(...c)));
      case 'montana': {
        const ok = new Set<string>();
        for (const g of clusters('F')) { const m = new Set(g.flatMap((c) => nb(...c)).filter((c) => at(...c) === 'm').map(String)); if (m.size > 1) m.forEach((c) => ok.add(c)); }
        return ok.size * 3;
      }
      case 'canales': return count((y, x) => (ter(y, x) === 'W' && has(y, x, 'G')) || (ter(y, x) === 'G' && has(y, x, 'W')));
      case 'magos': return count((y, x) => (has(y, x, 'm') ? (ter(y, x) === 'W' ? 2 : ter(y, x) === 'G' ? 1 : 0) : 0));
      case 'granero': return count((y, x) => (at(y, x) === 'R' ? 3 : ter(y, x) === 'W' && nb(y, x).some((c) => 'rR'.includes(at(...c) ?? '?')) ? 1 : 0));
      case 'costera': return 3 * (['G', 'W'] as const).flatMap((t) => clusters(t).filter((g) => g.every((c) => !edge(...c) && !has(...c, t === 'G' ? 'W' : 'G')))).length;
      case 'salvaje': return 8 * clusters('V').filter((g) => g.length >= 6).length;
      case 'ciudad': return clusters('V').find((g) => g.every((c) => !has(...c, 'm')))?.length ?? 0;
      case 'llanuras': return 3 * clusters('V').filter((g) => new Set(g.flatMap((c) => nb(...c)).map((c) => ter(...c)).filter((t) => t && !'V.r'.includes(t))).size >= 3).length;
      case 'fortificada': return 2 * (clusters('V')[1]?.length ?? 0);
      case 'fronteriza': return 6 * [...rows, ...cols].filter((l) => l.every((c) => full(...c))).length;
      case 'baronia': {
        let best = 0;
        for (const [y, x] of cells) for (let s = 1; y + s <= h && x + s <= w; s++) if (cells.every(([a, b]) => a < y || b < x || a >= y + s || b >= x + s || full(a, b))) best = Math.max(best, s);
        return best * 3;
      }
      case 'calzada': return 3 * ex.filter((_, y) => h - y <= w && Array.from({ length: h - y }, (__, k) => full(y + k, k)).every(Boolean)).length;
      case 'hervideros': return count((y, x) => !full(y, x) && nb(y, x).every((c) => full(...c)));
      default: return -1;
    }
  };
  it.each(GOALS.map((g) => [g.name, g] as const))('%s', (_, g) => {
    expect(new Set(g.ex.map((r) => r.length)).size).toBe(1);
    expect(g.stars.reduce((n, s) => n + s[2], 0)).toBe(score(g.id, g.ex));
  });
});
