// La grilla de 6×6, las paredes y las reglas de un laberinto legal. Sin React.
// Casillas 0..35 (fila A..F = 0..5, columna 1..6 = 0..5). Paredes en los 60 bordes internos:
// 0..29 son horizontales (entre la fila r y la r+1, columna c: r*6+c) y 30..59 verticales
// (entre la columna c y la c+1, fila r: 30 + r*5 + c).

export const N = 6;
export const CELLS = N * N;
export const EDGES = 60;
export type Feat = 'start' | 'exit' | 'chest' | 'blob' | 'pit';
export const FEAT_COUNT: Record<Feat, number> = { start: 1, exit: 1, chest: 3, blob: 3, pit: 3 };
export const WALLS_MAX = 20;
export const WALLS_MIN = 17;

export interface Lair { walls: number[]; feat: (Feat | null)[] }
export type Dir = 'n' | 'e' | 's' | 'w';

export const rc = (i: number) => [Math.floor(i / N), i % N] as const;
export const cellName = (i: number) => `${'ABCDEF'[Math.floor(i / N)]}${(i % N) + 1}`;
export const isHazard = (f: Feat | null | undefined) => f === 'blob' || f === 'pit';
export const isGoal = (f: Feat | null | undefined) => f === 'chest' || f === 'exit';

/** El borde de una casilla hacia un lado, o null si es la pared de afuera. */
export function edgeOf(i: number, d: Dir): number | null {
  const [r, c] = rc(i);
  if (d === 'n') return r > 0 ? (r - 1) * N + c : null;
  if (d === 's') return r < N - 1 ? r * N + c : null;
  if (d === 'w') return c > 0 ? 30 + r * 5 + (c - 1) : null;
  return c < N - 1 ? 30 + r * 5 + c : null;
}
/** La casilla vecina hacia un lado, o null si se sale de la grilla. */
export function step(i: number, d: Dir): number | null {
  const [r, c] = rc(i);
  if (d === 'n') return r > 0 ? i - N : null;
  if (d === 's') return r < N - 1 ? i + N : null;
  if (d === 'w') return c > 0 ? i - 1 : null;
  return c < N - 1 ? i + 1 : null;
}
export const DIRS: Dir[] = ['n', 'e', 's', 'w'];
export const DIR_NAME: Record<Dir, string> = { n: 'norte', e: 'este', s: 'sur', w: 'oeste' };
export function dirTo(a: number, b: number): Dir | null { return DIRS.find((d) => step(a, d) === b) ?? null; }
/** Las dos casillas de un borde. */
export function edgeCells(e: number): [number, number] {
  if (e < 30) { const r = Math.floor(e / N), c = e % N; return [r * N + c, (r + 1) * N + c]; }
  const k = e - 30, r = Math.floor(k / 5), c = k % 5;
  return [r * N + c, r * N + c + 1];
}

/** Las vecinas a las que se puede pasar (sin pared en medio). */
export function open(l: Lair, i: number): number[] {
  const w = new Set(l.walls);
  const out: number[] = [];
  for (const d of DIRS) { const j = step(i, d); const e = edgeOf(i, d); if (j !== null && e !== null && !w.has(e)) out.push(j); }
  return out;
}
/** Qué lados de una casilla tienen pared (los de afuera siempre). */
export function wallsOf(l: Lair, i: number): Record<Dir, boolean> {
  const w = new Set(l.walls);
  const o = {} as Record<Dir, boolean>;
  for (const d of DIRS) { const e = edgeOf(i, d); o[d] = e === null || w.has(e); }
  return o;
}

export interface Check {
  ok: boolean;
  walls: number;
  /** Piezas que faltan poner (por tipo). */
  missing: Partial<Record<Feat, number>>;
  /** Casillas a las que no se llega desde el Inicio. */
  unreachable: number[];
  /** Objetivos sin un camino que evite dos Trampas o dos Monstruos. */
  peril: number[];
}

export function checkLair(l: Lair): Check {
  const missing: Partial<Record<Feat, number>> = {};
  for (const f of Object.keys(FEAT_COUNT) as Feat[]) {
    const n = FEAT_COUNT[f] - l.feat.filter((x) => x === f).length;
    if (n > 0) missing[f] = n;
  }
  const start = l.feat.indexOf('start');
  const walls = l.walls.length;
  let unreachable: number[] = [];
  let peril: number[] = [];
  if (start >= 0) {
    const seen = new Set([start]);
    const q = [start];
    while (q.length) { const i = q.shift()!; for (const j of open(l, i)) if (!seen.has(j)) { seen.add(j); q.push(j); } }
    unreachable = [...Array(CELLS).keys()].filter((i) => !seen.has(i));
    // Regla del peligro: estados (casilla, trampas pisadas, monstruos pisados), como mucho 1 de cada uno.
    const ok = new Set<number>();
    const key = (i: number, t: number, m: number) => i * 4 + t * 2 + m;
    const vis = new Set([key(start, 0, 0)]);
    const q2: [number, number, number][] = [[start, 0, 0]];
    while (q2.length) {
      const [i, t, m] = q2.shift()!;
      ok.add(i);
      for (const j of open(l, i)) {
        const f = l.feat[j];
        const nt = t + (f === 'pit' ? 1 : 0), nm = m + (f === 'blob' ? 1 : 0);
        if (nt > 1 || nm > 1) continue;
        const k = key(j, nt, nm);
        if (!vis.has(k)) { vis.add(k); q2.push([j, nt, nm]); }
      }
    }
    peril = l.feat.map((f, i) => (isGoal(f) && !ok.has(i) && !unreachable.includes(i) ? i : -1)).filter((i) => i >= 0);
  }
  const ok = !Object.keys(missing).length && walls >= WALLS_MIN && walls <= WALLS_MAX && start >= 0 && !unreachable.length && !peril.length;
  return { ok, walls, missing, unreachable, peril };
}

export const emptyLair = (): Lair => ({ walls: [], feat: Array(CELLS).fill(null) });

/** Un laberinto legal al azar (para la primera partida y las escenas de prueba). */
export function randomLair(rand: () => number = Math.random): Lair {
  const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (let tries = 0; tries < 200; tries++) {
    const l = emptyLair();
    const cells = shuffle([...Array(CELLS).keys()]);
    let k = 0;
    for (const f of Object.keys(FEAT_COUNT) as Feat[]) for (let n = 0; n < FEAT_COUNT[f]; n++) l.feat[cells[k++]] = f;
    if (!checkLair(l).ok && checkLair(l).peril.length) continue;
    for (const e of shuffle([...Array(EDGES).keys()])) {
      if (l.walls.length >= WALLS_MAX) break;
      l.walls.push(e);
      const c = checkLair(l);
      if (c.unreachable.length || c.peril.length) l.walls.pop();
    }
    if (checkLair(l).ok) return l;
  }
  throw new Error('No salió un laberinto legal');
}
