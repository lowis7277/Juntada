// Noche de Lobos: juego de roles ocultos (de la familia del "hombre lobo" tradicional).
// La app hace de narradora. Corre en el celu del anfitrión y no depende de React.
import type { PlayerId, Result } from '../../core/types';
import { pick, shuffle } from '../../lib/util';

export type Role = 'lobo' | 'vidente' | 'curandera' | 'cazador' | 'aldeano';
export type Phase = 'reveal' | 'night' | 'morning' | 'day' | 'vote' | 'hunter' | 'done';

export const ROLES: Record<Role, { name: string; team: 'lobos' | 'pueblo'; text: string }> = {
  lobo: { name: 'Lobo', team: 'lobos', text: 'De noche, con los otros lobos, elegís a quién comerse. De día, disimulá.' },
  vidente: { name: 'Vidente', team: 'pueblo', text: 'Cada noche mirás a un jugador y descubrís si es lobo.' },
  curandera: { name: 'Curandera', team: 'pueblo', text: 'Cada noche protegés a alguien (podés ser vos). No a la misma persona dos noches seguidas.' },
  cazador: { name: 'Cazador', team: 'pueblo', text: 'Si te matan, antes de caer le disparás a alguien.' },
  aldeano: { name: 'Aldeano', team: 'pueblo', text: 'No tenés poderes: tenés intuición. Encontrá a los lobos y votalos de día.' },
};

export const T_NIGHT = 90_000;
export const T_VOTE = 60_000;
export const T_HUNTER = 30_000;
export const T_MORNING = 12_000;
export const DAY_OPTIONS = [120_000, 180_000, 300_000];

export interface Death { pid: PlayerId; role: Role; cause: 'lobos' | 'pueblo' | 'cazador'; day: number }

export interface State {
  players: PlayerId[];
  role: Record<PlayerId, Role>;
  alive: Record<PlayerId, boolean>;
  phase: Phase;
  day: number;
  deadline: number;
  dayMs: number;
  ready: Record<PlayerId, boolean>;
  /** Lo que eligió cada uno esta noche (todos eligen algo, así nadie se delata). */
  night: Record<PlayerId, PlayerId | null>;
  lastHeal: PlayerId | null;
  seer: Record<PlayerId, { day: number; who: PlayerId; wolf: boolean }[]>;
  morning: { died: PlayerId[]; saved: boolean } | null;
  votes: Record<PlayerId, PlayerId | 'nadie'>;
  lastVote: { votes: Record<PlayerId, PlayerId | 'nadie'>; out: PlayerId | null } | null;
  hunter: { pid: PlayerId; then: 'day' | 'night' } | null;
  deaths: Death[];
  winner: 'lobos' | 'pueblo' | null;
  log: { n: number; text: string }[];
  ev: { n: number; type: string };
}

export type Action =
  | { t: 'ready' }
  | { t: 'night'; target: PlayerId }
  | { t: 'vote'; target: PlayerId | 'nadie' }
  | { t: 'shoot'; target: PlayerId }
  | { t: 'dayLength'; ms: number }
  | { t: 'skip' };

// ---------- reloj (los tests lo reemplazan) ----------
let clock = () => Date.now();
export function __setClock(fn: () => number) { clock = fn; }

const nm = (p: PlayerId) => `{{${p}}}`;
function log(st: State, text: string) { st.log.push({ n: (st.log.at(-1)?.n ?? 0) + 1, text }); if (st.log.length > 50) st.log.splice(0, st.log.length - 50); }
function bump(st: State, type: string) { st.ev = { n: st.ev.n + 1, type }; }
export const living = (st: State) => st.players.filter((p) => st.alive[p]);
const wolves = (st: State) => living(st).filter((p) => st.role[p] === 'lobo');
export const teamOf = (r: Role) => ROLES[r].team;

/** Reparto de roles según la cantidad de jugadores. */
export function rolesFor(n: number): Role[] {
  const wolvesN = n <= 6 ? 1 : n <= 9 ? 2 : 3;
  const roles: Role[] = Array(wolvesN).fill('lobo');
  roles.push('vidente');
  if (n >= 5) roles.push('curandera');
  if (n >= 6) roles.push('cazador');
  while (roles.length < n) roles.push('aldeano');
  return roles;
}

export function create(ids: PlayerId[]): State {
  const roles = shuffle(rolesFor(ids.length));
  return {
    players: ids.slice(), role: Object.fromEntries(ids.map((p, i) => [p, roles[i]])),
    alive: Object.fromEntries(ids.map((p) => [p, true])),
    phase: 'reveal', day: 0, deadline: 0, dayMs: DAY_OPTIONS[1], ready: {}, night: {}, lastHeal: null,
    seer: {}, morning: null, votes: {}, lastVote: null, hunter: null, deaths: [], winner: null, log: [], ev: { n: 0, type: 'start' },
  };
}

// ---------- fases ----------
function startNight(st: State) {
  st.day++;
  st.phase = 'night'; st.deadline = clock() + T_NIGHT; st.night = {};
  log(st, `🌙 Noche ${st.day}. El pueblo duerme… y alguien no.`);
  bump(st, 'night');
}

/** Opciones nocturnas de cada uno. Los que no tienen poder también eligen, para que nadie se delate. */
export function nightOptions(st: State, p: PlayerId): PlayerId[] {
  const r = st.role[p];
  const alive = living(st);
  if (r === 'lobo') return alive.filter((q) => st.role[q] !== 'lobo');
  if (r === 'curandera') return alive.filter((q) => q !== st.lastHeal);
  return alive.filter((q) => q !== p);
}

function resolveNight(st: State) {
  // Los que no eligieron, eligen al azar.
  for (const p of living(st)) if (!st.night[p]) st.night[p] = pick(nightOptions(st, p)) ?? null;
  const ws = wolves(st);
  const count: Record<PlayerId, number> = {};
  for (const w of ws) { const t = st.night[w]; if (t) count[t] = (count[t] ?? 0) + 1; }
  const top = Math.max(0, ...Object.values(count));
  const target = top ? pick(Object.keys(count).filter((q) => count[q] === top)) : null;
  const healer = living(st).find((p) => st.role[p] === 'curandera');
  const heal = healer ? st.night[healer] : null;
  st.lastHeal = heal ?? null;
  const seerP = living(st).find((p) => st.role[p] === 'vidente');
  if (seerP && st.night[seerP]) {
    const who = st.night[seerP]!;
    (st.seer[seerP] ??= []).push({ day: st.day, who, wolf: st.role[who] === 'lobo' });
  }
  const died: PlayerId[] = [];
  const saved = !!target && target === heal;
  if (target && !saved) { kill(st, target, 'lobos'); died.push(target); }
  st.morning = { died, saved };
  st.ready = {};
  log(st, died.length ? `☀️ Amaneció. ${nm(died[0])} no se despertó: era ${ROLES[st.role[died[0]]].name}.` : saved ? '☀️ Amaneció. Los lobos atacaron, pero alguien fue salvado.' : '☀️ Amaneció. Nadie murió esta noche.');
  if (checkWin(st)) return;
  if (target && !saved && st.role[target] === 'cazador') { startHunter(st, target, 'day'); return; }
  st.phase = 'morning'; st.deadline = clock() + T_MORNING;
  bump(st, 'morning');
}

function kill(st: State, p: PlayerId, cause: Death['cause']) {
  st.alive[p] = false;
  st.deaths.push({ pid: p, role: st.role[p], cause, day: st.day });
}

function startDay(st: State) {
  st.phase = 'day'; st.deadline = clock() + st.dayMs;
  log(st, `🗣️ Día ${st.day}: a discutir quién es lobo.`);
  bump(st, 'day');
}

function startVote(st: State) {
  st.phase = 'vote'; st.deadline = clock() + T_VOTE; st.votes = {};
  log(st, '🗳️ A votar. El más votado se va del pueblo.');
  bump(st, 'vote');
}

function resolveVote(st: State) {
  const count: Record<string, number> = {};
  for (const v of Object.values(st.votes)) count[v] = (count[v] ?? 0) + 1;
  const top = Math.max(0, ...Object.values(count));
  const leaders = Object.keys(count).filter((k) => count[k] === top);
  const out = top > 0 && leaders.length === 1 && leaders[0] !== 'nadie' ? leaders[0] : null;
  st.lastVote = { votes: { ...st.votes }, out };
  if (out) {
    kill(st, out, 'pueblo');
    log(st, `⚖️ El pueblo echó a ${nm(out)} (${top} ${top === 1 ? 'voto' : 'votos'}). Era ${ROLES[st.role[out]].name}.`);
  } else log(st, leaders.length > 1 ? '⚖️ Empate: hoy no se va nadie.' : '⚖️ El pueblo decidió no echar a nadie.');
  if (checkWin(st)) return;
  if (out && st.role[out] === 'cazador') { startHunter(st, out, 'night'); return; }
  startNight(st);
}

function startHunter(st: State, pid: PlayerId, then: 'day' | 'night') {
  st.phase = 'hunter'; st.hunter = { pid, then }; st.deadline = clock() + T_HUNTER;
  log(st, `🏹 ${nm(pid)} era el Cazador: antes de caer, dispara.`);
  bump(st, 'hunter');
}

function shoot(st: State, target: PlayerId | null) {
  const h = st.hunter!; st.hunter = null;
  if (target) { kill(st, target, 'cazador'); log(st, `🏹 El Cazador le dispara a ${nm(target)}. Era ${ROLES[st.role[target]].name}.`); }
  if (checkWin(st)) return;
  if (h.then === 'day') { st.phase = 'morning'; st.deadline = clock() + T_MORNING; bump(st, 'morning'); }
  else startNight(st);
}

function checkWin(st: State): boolean {
  const ws = wolves(st).length;
  const others = living(st).length - ws;
  if (ws === 0) st.winner = 'pueblo';
  else if (ws >= others) st.winner = 'lobos';
  if (!st.winner) return false;
  st.phase = 'done';
  log(st, st.winner === 'pueblo' ? '🎉 ¡No quedan lobos! Gana el pueblo.' : '🐺 Los lobos son tantos como el resto: ganan los lobos.');
  bump(st, 'done');
  return true;
}

// ---------- acciones ----------
export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!a || st.phase === 'done' || !st.players.includes(p)) return false;
  switch (a.t) {
    case 'dayLength':
      if (!ctx.isHost || st.phase !== 'reveal' || !DAY_OPTIONS.includes(a.ms)) return false;
      st.dayMs = a.ms; return true;
    case 'ready':
      if (st.phase === 'reveal') { st.ready[p] = true; if (st.players.every((q) => st.ready[q])) startNight(st); return true; }
      if (st.phase === 'morning') {
        st.ready[p] = true;
        if (living(st).every((q) => st.ready[q])) startDay(st);
        return true;
      }
      return false;
    case 'night': {
      if (st.phase !== 'night' || !st.alive[p] || !nightOptions(st, p).includes(a.target)) return false;
      st.night[p] = a.target;
      if (living(st).every((q) => st.night[q])) resolveNight(st);
      return true;
    }
    case 'vote': {
      if (st.phase !== 'vote' || !st.alive[p]) return false;
      if (a.target !== 'nadie' && (!st.alive[a.target] || a.target === p)) return false;
      st.votes[p] = a.target;
      if (living(st).every((q) => st.votes[q])) resolveVote(st);
      return true;
    }
    case 'shoot': {
      if (st.phase !== 'hunter' || st.hunter?.pid !== p || !st.alive[a.target] || a.target === p) return false;
      shoot(st, a.target); return true;
    }
    case 'skip': {
      // El anfitrión adelanta: termina la fase actual como si se venciera el plazo.
      if (!ctx.isHost) return false;
      st.deadline = 0; return tick(st, clock());
    }
  }
  return false;
}

export function tick(st: State, now: number): boolean {
  if (st.phase === 'done' || st.phase === 'reveal' || now < st.deadline) return false;
  if (st.phase === 'night') resolveNight(st);
  else if (st.phase === 'morning') startDay(st);
  else if (st.phase === 'day') startVote(st);
  else if (st.phase === 'vote') resolveVote(st);
  else if (st.phase === 'hunter') shoot(st, pick(living(st).filter((q) => q !== st.hunter!.pid)) ?? null);
  else return false;
  return true;
}

export function results(st: State): Result[] {
  // Gana el equipo: los ganadores suman 1, y entre ellos los vivos suman 1 más.
  return st.players
    .map((id) => ({ id, score: (teamOf(st.role[id]) === st.winner ? 1 : 0) + (teamOf(st.role[id]) === st.winner && st.alive[id] ? 1 : 0) }))
    .sort((a, b) => b.score - a.score);
}

// ---------- vistas ----------
export interface View {
  now: number; phase: Phase; day: number; deadline: number; dayMs: number;
  players: PlayerId[]; alive: Record<PlayerId, boolean>;
  me: { role: Role; alive: boolean; ready: boolean; nightPick: PlayerId | null; vote: PlayerId | 'nadie' | null };
  /** Solo para los lobos (y los muertos): quiénes son los lobos y qué votaron esta noche. */
  pack: { wolves: PlayerId[]; picks: Record<PlayerId, PlayerId | null> } | null;
  seer: State['seer'][PlayerId];
  nightOptions: PlayerId[];
  nightDone: number;
  votedCount: number;
  morning: State['morning'];
  lastVote: State['lastVote'];
  hunter: State['hunter'];
  deaths: Death[];
  winner: State['winner'];
  /** Los roles de todos: solo al final, o para los muertos (que ya no pueden hablar). */
  roles: Record<PlayerId, Role> | null;
  log: State['log'];
  ev: State['ev'];
}

export function view(st: State, p: PlayerId): View {
  const r = st.role[p];
  const ghost = !st.alive[p];
  const showAll = st.phase === 'done' || ghost;
  return {
    now: clock(), phase: st.phase, day: st.day, deadline: st.deadline, dayMs: st.dayMs,
    players: st.players, alive: st.alive,
    me: { role: r, alive: st.alive[p], ready: !!st.ready[p], nightPick: st.night[p] ?? null, vote: st.votes[p] ?? null },
    pack: r === 'lobo' || showAll ? { wolves: st.players.filter((q) => st.role[q] === 'lobo'), picks: Object.fromEntries(wolves(st).map((w) => [w, st.night[w] ?? null])) } : null,
    seer: r === 'vidente' || showAll ? Object.values(st.seer).flat() : [],
    nightOptions: st.phase === 'night' && st.alive[p] ? nightOptions(st, p) : [],
    nightDone: living(st).filter((q) => st.night[q]).length,
    votedCount: living(st).filter((q) => st.votes[q]).length,
    morning: st.morning, lastVote: st.lastVote, hunter: st.hunter, deaths: st.deaths, winner: st.winner,
    roles: showAll ? st.role : null,
    log: st.log.slice(-12), ev: st.ev,
  };
}
