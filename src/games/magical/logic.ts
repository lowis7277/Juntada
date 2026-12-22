// Magical Athlete: los puntos en un solo celu. La pista, las cartas y los dados van en la mesa.
import type { PlayerId, Result } from '../../core/types';
import { cleanName } from '../../lib/util';

export const MAX = 6;
/** Puntos para el 1.º y el 2.º en cada una de las 4 carreras. */
export const PRIZES: [number, number][] = [[3, 1], [4, 2], [4, 2], [5, 3]];
export type Phase = 'setup' | 'race' | 'finish' | 'done';
export interface Row { name: string; pts: number }
interface Snap { rows: Row[]; race: number; phase: Phase; what: string }
export interface State {
  players: PlayerId[];
  phase: Phase;
  /** Cambia con cada acción: un doble toque no cierra dos carreras. */
  ti: number;
  rows: Row[];
  /** De 0 a 3. */
  race: number;
  /** Lo que se puede deshacer, de lo más viejo a lo más nuevo. */
  past: Snap[];
}
export type Action =
  | { t: 'add'; name: string } | { t: 'names'; names: string[] } | { t: 'del'; i: number } | { t: 'start' }
  | { t: 'pts'; i: number; d: 1 | -1 } | { t: 'finish'; ti: number } | { t: 'back'; ti: number }
  /** Quién salió 1.º y 2.º. null: nadie. Puede ser el mismo jugador (de a 2 o de a 3 corren con dos). */
  | { t: 'prize'; first: number | null; second: number | null; ti: number } | { t: 'undo'; ti: number };

export const create = (ids: PlayerId[]): State => ({ players: ids, phase: 'setup', ti: 0, rows: [], race: 0, past: [] });

const free = (st: State, name: string) => !st.rows.some((r) => r.name.toLowerCase() === name.toLowerCase());
function save(st: State, what: string) {
  st.past.push({ rows: st.rows.map((r) => ({ ...r })), race: st.race, phase: 'race', what });
  if (st.past.length > 60) st.past.shift();
}

export function act(st: State, _pid: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!ctx.isHost) return false;
  if ('ti' in a && a.ti !== st.ti) return false;
  const ok = (i: unknown) => Number.isInteger(i) && !!st.rows[i as number];
  switch (a.t) {
    case 'add': {
      const name = cleanName(a.name);
      if (st.phase !== 'setup' || !name || st.rows.length >= MAX || !free(st, name)) return false;
      st.rows.push({ name, pts: 0 });
      break;
    }
    case 'names': {
      if (st.phase !== 'setup' || !Array.isArray(a.names)) return false;
      st.rows = [];
      for (const n of a.names.map(cleanName)) if (n && free(st, n) && st.rows.length < MAX) st.rows.push({ name: n, pts: 0 });
      break;
    }
    case 'del': if (st.phase !== 'setup' || !ok(a.i)) return false; st.rows.splice(a.i, 1); break;
    case 'start': if (st.phase !== 'setup' || st.rows.length < 2) return false; st.phase = 'race'; break;
    case 'pts': {
      // Nadie baja de cero.
      if (st.phase !== 'race' || !ok(a.i) || (a.d !== 1 && a.d !== -1) || st.rows[a.i].pts + a.d < 0) return false;
      save(st, `${a.d > 0 ? '+1' : '−1'} ${st.rows[a.i].name}`);
      st.rows[a.i].pts += a.d;
      break;
    }
    case 'finish': if (st.phase !== 'race') return false; st.phase = 'finish'; break;
    case 'back': if (st.phase !== 'finish') return false; st.phase = 'race'; break;
    case 'prize': {
      if (st.phase !== 'finish' || (a.first !== null && !ok(a.first)) || (a.second !== null && !ok(a.second))) return false;
      save(st, `el final de la carrera ${st.race + 1}`);
      const [p1, p2] = PRIZES[st.race];
      if (a.first !== null) st.rows[a.first].pts += p1;
      if (a.second !== null) st.rows[a.second].pts += p2;
      if (st.race === PRIZES.length - 1) st.phase = 'done'; else { st.race++; st.phase = 'race'; }
      break;
    }
    case 'undo': {
      const s = st.phase === 'race' || st.phase === 'done' ? st.past.pop() : undefined;
      if (!s) return false;
      st.rows = s.rows; st.race = s.race; st.phase = s.phase;
      break;
    }
    default: return false;
  }
  st.ti++;
  return true;
}

export interface View { phase: Phase; ti: number; rows: Row[]; race: number; undo: string | null }
export const view = (st: State): View => ({ phase: st.phase, ti: st.ti, rows: st.rows, race: st.race, undo: st.past.length ? st.past[st.past.length - 1].what : null });
/** De mayor a menor; los empatados comparten puesto. */
export function ranking(rows: Row[]): { name: string; pts: number; pos: number }[] {
  return rows.map((r) => ({ ...r, pos: 1 + rows.filter((x) => x.pts > r.pts).length })).sort((a, b) => a.pos - b.pos);
}
/** Los puntos son de los nombres escritos, no de la sala: los muestra la pantalla final. */
export const results = (st: State): Result[] => st.players.map((id) => ({ id, score: 0 }));
