// La Picada: cada uno agarra en secreto porciones de una fuente; si no alcanza, pierden los más glotones.
// Diseño completo en docs/la-picada.md. Corre en el celu del anfitrión y no depende de React.
import type { PlayerId, Result } from '../../core/types';
import { pick, shuffle } from '../../lib/util';

export type DishId = 'empanadas' | 'asado' | 'flan' | 'locro' | 'pizza' | 'fernet' | 'torta' | 'fiambres' | 'ultima';
export type Tool = 'servilleta' | 'doble' | 'taper' | 'miron';

export interface Dish { id: DishId; name: string; text: string; portions: (n: number) => number; value: number; hidden?: boolean; max?: number }

export const DISHES: Record<DishId, Dish> = {
  empanadas: { id: 'empanadas', name: 'Empanadas', text: 'Una docena bien repartida.', portions: (n) => n + 1, value: 1 },
  asado: { id: 'asado', name: 'Asado', text: 'Hay de sobra… o eso parece.', portions: (n) => n + 3, value: 1 },
  flan: { id: 'flan', name: 'Flan con dulce de leche', text: 'Poco y muy rico: cada porción vale 2.', portions: (n) => n - 1, value: 2 },
  locro: { id: 'locro', name: 'Locro picante', text: 'El que agarra 3 pierde 1 por enchilado, alcance o no.', portions: (n) => n + 1, value: 1 },
  pizza: { id: 'pizza', name: 'Pizza de la casa', text: 'Una porción por cabeza. Si todos se portan bien.', portions: (n) => n, value: 1 },
  fernet: { id: 'fernet', name: 'Fernet misterioso', text: 'Nadie sabe cuánto queda en la botella.', portions: (n) => n - 1 + Math.floor(Math.random() * 4), value: 1, hidden: true },
  torta: { id: 'torta', name: 'Torta de cumpleaños', text: 'Si alcanza, el que agarró exactamente 1 suma +1 por buenos modales.', portions: (n) => n, value: 1 },
  fiambres: { id: 'fiambres', name: 'Picada de fiambres', text: 'La fuente grande.', portions: (n) => n * 2, value: 1 },
  ultima: { id: 'ultima', name: 'La última porción', text: 'Si la agarra uno solo, suma 5. Si la agarran dos o más, cada uno pierde 2.', portions: () => 1, value: 5, max: 1 },
};

export const TOOLS: Record<Tool, { name: string; text: string }> = {
  servilleta: { name: 'Servilleta', text: 'Si se arma la pelea, comés lo tuyo igual.' },
  doble: { name: 'Plato doble', text: 'Lo que comés vale el doble (y si perdés por glotón, perdés el doble).' },
  taper: { name: 'Táper', text: 'Si alcanzó y sobró, te llevás 1 porción más.' },
  miron: { name: 'Mirón', text: 'Mirá cuántas agarró alguien que ya eligió.' },
};

export const ROUNDS = 8;

export interface Line { pid: PlayerId; took: number; tool: Tool | null; delta: number; note: string }

export interface State {
  players: PlayerId[];
  round: number;
  order: DishId[];
  portions: number;
  range: [number, number] | null;
  phase: 'pick' | 'reveal' | 'done';
  picks: Record<PlayerId, { took: number; tool: Tool | null } | null>;
  tools: Record<PlayerId, Tool[]>;
  peeks: Record<PlayerId, { n: number; who: PlayerId; took: number }[]>;
  score: Record<PlayerId, number>;
  reveal: { total: number; portions: number; outcome: 'ok' | 'limpia' | 'pelea'; lines: Line[] } | null;
  log: { n: number; text: string }[];
  ev: number;
}

export type Action =
  | { t: 'pick'; took: number; tool: Tool | null; round: number }
  | { t: 'peek'; who: PlayerId; round: number }
  | { t: 'reveal'; round: number }
  | { t: 'next'; round: number };

const nm = (p: PlayerId) => `{{${p}}}`;
function log(st: State, text: string) { st.log.push({ n: (st.log.at(-1)?.n ?? 0) + 1, text }); if (st.log.length > 40) st.log.splice(0, st.log.length - 40); }
export const dishOf = (st: State) => DISHES[st.order[st.round - 1]];

export function create(ids: PlayerId[]): State {
  const pool: DishId[] = ['empanadas', 'asado', 'flan', 'locro', 'pizza', 'fernet', 'torta', 'fiambres'];
  const order = [...shuffle(pool).slice(0, ROUNDS - 1), 'ultima' as DishId];
  const allTools: Tool[] = ['servilleta', 'doble', 'taper', 'miron'];
  const st: State = {
    players: ids.slice(), round: 0, order, portions: 0, range: null, phase: 'pick',
    picks: {}, tools: Object.fromEntries(ids.map((p) => [p, shuffle(allTools).slice(0, 2)])),
    peeks: Object.fromEntries(ids.map((p) => [p, []])),
    score: Object.fromEntries(ids.map((p) => [p, 0])), reveal: null, log: [], ev: 0,
  };
  startRound(st);
  return st;
}

function startRound(st: State) {
  st.round++;
  const d = dishOf(st);
  const n = st.players.length;
  st.portions = Math.max(1, d.portions(n));
  st.range = d.hidden ? [Math.max(1, n - 1), n + 2] : null;
  st.picks = Object.fromEntries(st.players.map((p) => [p, null]));
  st.phase = 'pick'; st.reveal = null;
  log(st, `— Ronda ${st.round}: llega ${d.name}${d.hidden ? '' : ` (${st.portions} porciones)`}. —`);
  st.ev++;
}

function resolve(st: State) {
  const d = dishOf(st);
  for (const p of st.players) if (!st.picks[p]) st.picks[p] = { took: 1, tool: null };
  const takes = st.players.map((p) => st.picks[p]!.took);
  const total = takes.reduce((a, b) => a + b, 0);
  const P = st.portions;
  const max = Math.max(...takes);
  const allSame = takes.every((x) => x === takes[0]);
  const lines: Line[] = [];
  let outcome: 'ok' | 'limpia' | 'pelea' = total > P ? 'pelea' : total === P ? 'limpia' : 'ok';

  if (d.id === 'ultima') {
    const takers = st.players.filter((p) => st.picks[p]!.took > 0);
    outcome = takers.length > 1 ? 'pelea' : takers.length === 1 ? 'limpia' : 'ok';
    for (const p of st.players) {
      const { took, tool } = st.picks[p]!;
      let delta = 0; let note = 'no la tocó';
      if (took && takers.length === 1) { delta = 5 * (tool === 'doble' ? 2 : 1); note = '¡se la comió!'; }
      else if (took && tool === 'servilleta') { delta = 0; note = 'se salvó con la servilleta'; }
      else if (took) { delta = -2 * (tool === 'doble' ? 2 : 1); note = 'se peleó por la última'; }
      lines.push({ pid: p, took, tool, delta, note });
    }
  } else {
    const leftover = Math.max(0, P - total);
    for (const p of st.players) {
      const { took, tool } = st.picks[p]!;
      const mult = tool === 'doble' ? 2 : 1;
      let delta = 0; let note = '';
      const greedy = outcome === 'pelea' && (allSame || took === max) && took > 0;
      if (greedy && tool !== 'servilleta') { delta = -1 * mult; note = allSame ? 'todos igual: nadie come' : 'el más glotón: no come'; }
      else {
        delta = took * d.value * mult;
        note = took ? `comió ${took}` : 'no agarró';
        if (greedy) note += ' (servilleta)';
        if (outcome === 'limpia' && took > 0) { delta += 1; note += ', fuente limpia'; }
        if (d.id === 'torta' && outcome !== 'pelea' && took === 1) { delta += 1; note += ', buenos modales'; }
        if (tool === 'taper' && outcome === 'ok' && leftover > 0) { delta += d.value; note += ', táper'; }
      }
      if (d.id === 'locro' && took === 3) { delta -= 1; note += ', enchilado'; }
      lines.push({ pid: p, took, tool, delta, note });
    }
  }
  for (const l of lines) st.score[l.pid] += l.delta;
  st.reveal = { total, portions: P, outcome, lines };
  st.phase = 'reveal';
  log(st, outcome === 'pelea' ? `¡Se armó la pelea! Agarraron ${total} y había ${P}.` : outcome === 'limpia' ? `¡Fuente limpia! Agarraron justo ${P}.` : `Alcanzó: agarraron ${total} de ${P}.`);
  st.ev++;
}

export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!a || st.phase === 'done' || a.round !== st.round || !st.players.includes(p)) return false;
  const d = dishOf(st);
  if (a.t === 'pick') {
    if (st.phase !== 'pick') return false;
    const max = d.max ?? 3;
    if (!Number.isInteger(a.took) || a.took < 0 || a.took > max) return false;
    if (a.tool && (a.tool === 'miron' || !st.tools[p].includes(a.tool))) return false;
    // Si cambia de idea, recupera el cubierto que había puesto.
    const prev = st.picks[p];
    if (prev?.tool) st.tools[p].push(prev.tool);
    if (a.tool) st.tools[p].splice(st.tools[p].indexOf(a.tool), 1);
    st.picks[p] = { took: a.took, tool: a.tool };
    if (st.players.every((q) => st.picks[q])) resolve(st);
    else st.ev++;
    return true;
  }
  if (a.t === 'peek') {
    if (st.phase !== 'pick' || !st.tools[p].includes('miron') || a.who === p || !st.picks[a.who]) return false;
    st.tools[p].splice(st.tools[p].indexOf('miron'), 1);
    st.peeks[p].push({ n: (st.peeks[p].at(-1)?.n ?? 0) + 1, who: a.who, took: st.picks[a.who]!.took });
    log(st, `👀 ${nm(p)} usó el Mirón.`);
    return true;
  }
  if (a.t === 'reveal') {
    if (st.phase !== 'pick' || !ctx.isHost) return false;
    resolve(st);
    return true;
  }
  if (a.t === 'next') {
    if (st.phase !== 'reveal') return false;
    if (st.round >= ROUNDS) { st.phase = 'done'; log(st, '🏁 Se levantó la mesa.'); st.ev++; return true; }
    startRound(st);
    return true;
  }
  return false;
}

export function results(st: State): Result[] {
  return st.players.map((id) => ({ id, score: st.score[id] })).sort((a, b) => b.score - a.score);
}

export interface View {
  round: number; rounds: number; phase: State['phase'];
  dish: Dish & { portionsShown: number | null; range: [number, number] | null };
  chosen: Record<PlayerId, boolean>;
  mine: { took: number; tool: Tool | null } | null;
  tools: Tool[];
  peeks: State['peeks'][PlayerId];
  score: Record<PlayerId, number>;
  reveal: State['reveal'];
  log: State['log'];
  players: PlayerId[];
  ev: number;
}

export function view(st: State, p: PlayerId): View {
  const d = dishOf(st);
  return {
    round: st.round, rounds: ROUNDS, phase: st.phase,
    dish: { ...d, portionsShown: d.hidden && st.phase === 'pick' ? null : st.portions, range: st.range },
    chosen: Object.fromEntries(st.players.map((q) => [q, !!st.picks[q]])),
    mine: st.picks[p] ?? null,
    tools: st.tools[p] ?? [],
    peeks: st.peeks[p] ?? [],
    score: st.score, reveal: st.reveal, log: st.log.slice(-10), players: st.players, ev: st.ev,
  };
}

/** Elige al azar (para pruebas). */
export const randomTake = (st: State) => pick([0, 1, 1, 2, 2, 3].filter((x) => x <= (dishOf(st).max ?? 3)));
