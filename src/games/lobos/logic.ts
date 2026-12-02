// Noche de Lobos: juego de roles ocultos (de la familia del "hombre lobo" tradicional).
// La app hace de narradora. Corre en el celu del anfitrión y no depende de React.
import { gameNow } from '../../core/clock';
import type { PlayerId, Result } from '../../core/types';
import { pick, shuffle } from '../../lib/util';
import { invalidSet, LOOKS_WOLF, PACK, PRESETS, ROLES, type Role, type Team } from './roles';

export { ROLES } from './roles';
export type { Role } from './roles';

export type Phase = 'setup' | 'reveal' | 'night' | 'witch' | 'morning' | 'day' | 'vote' | 'hunter' | 'done';
export type Winner = 'pueblo' | 'lobos' | 'solitario' | 'enamorados';

export const T_NIGHT = 90_000;
export const T_WITCH = 30_000;
export const T_VOTE = 60_000;
export const T_HUNTER = 30_000;
export const T_MORNING = 12_000;
export const DAY_OPTIONS = [120_000, 180_000, 300_000];
/** Opciones especiales de la noche (además de los jugadores). */
export const SPY = '_espiar';
export const SLEEP = '_dormir';

export interface Death { pid: PlayerId; role: Role; cause: 'lobos' | 'pueblo' | 'cazador' | 'bruja' | 'pena' | 'solitario'; day: number }
export interface Note { n: number; day: number; text: string }

export interface State {
  players: PlayerId[];
  roleSet: Role[];
  role: Record<PlayerId, Role>;
  firstRole: Record<PlayerId, Role>;
  alive: Record<PlayerId, boolean>;
  phase: Phase;
  day: number;
  deadline: number;
  dayMs: number;
  ready: Record<PlayerId, boolean>;
  /** Lo que eligió cada uno esta noche (todos eligen algo, así nadie se delata). */
  night: Record<PlayerId, string | null>;
  lastHeal: PlayerId | null;
  lives: Record<PlayerId, number>;
  potions: { heal: boolean; kill: boolean };
  lovers: [PlayerId, PlayerId] | null;
  alfaUsed: boolean;
  alfaBite: boolean;
  tontoOut: Record<PlayerId, boolean>;
  /** Lo que la noche dejó pendiente mientras decide la bruja. */
  pending: { victim: PlayerId | null; bite: boolean; solo: PlayerId | null; healed: boolean } | null;
  witch: { save: boolean; kill: PlayerId | null } | null;
  notes: Record<PlayerId, Note[]>;
  morning: { died: PlayerId[]; saved: boolean } | null;
  votes: Record<PlayerId, PlayerId | 'nadie'>;
  lastVote: { votes: Record<PlayerId, PlayerId | 'nadie'>; out: PlayerId | null } | null;
  hunter: { pid: PlayerId; then: 'day' | 'night' } | null;
  deaths: Death[];
  winner: Winner | null;
  log: { n: number; text: string }[];
  ev: { n: number; type: string };
}

export type Action =
  | { t: 'roles'; roles: Role[] }
  | { t: 'dayLength'; ms: number }
  | { t: 'deal' }
  | { t: 'ready' }
  | { t: 'night'; target: string }
  | { t: 'cupid'; a: PlayerId; b: PlayerId }
  | { t: 'bite'; v: boolean }
  | { t: 'witch'; save: boolean; kill: PlayerId | null }
  | { t: 'vote'; target: PlayerId | 'nadie' }
  | { t: 'shoot'; target: PlayerId }
  | { t: 'skip' };

// ---------- reloj (los tests lo reemplazan) ----------
let clock = () => gameNow();
export function __setClock(fn: () => number) { clock = fn; }

const nm = (p: PlayerId) => `{{${p}}}`;
function log(st: State, text: string) { st.log.push({ n: (st.log.at(-1)?.n ?? 0) + 1, text }); if (st.log.length > 60) st.log.splice(0, st.log.length - 60); }
function bump(st: State, type: string) { st.ev = { n: st.ev.n + 1, type }; }
function note(st: State, p: PlayerId, text: string) { const l = (st.notes[p] ??= []); l.push({ n: (l.at(-1)?.n ?? 0) + 1, day: st.day, text }); }
export const living = (st: State) => st.players.filter((p) => st.alive[p]);
export const teamOf = (r: Role): Team => ROLES[r].team;
const has = (st: State, r: Role) => living(st).find((p) => st.role[p] === r) ?? null;
const inPack = (st: State, p: PlayerId) => PACK.includes(st.role[p]);
const packAlive = (st: State) => living(st).filter((p) => inPack(st, p));
const evenNight = (st: State) => st.day % 2 === 0;

/** Quiénes votan la víctima de la manada esta noche. */
function hunters(st: State): PlayerId[] {
  const pack = packAlive(st);
  const voters = pack.filter((p) => st.role[p] !== 'lobovidente' && !(st.role[p] === 'solitario' && evenNight(st)));
  if (voters.length) return voters;
  // El lobo vidente caza si quedó solo.
  return pack.filter((p) => st.role[p] === 'lobovidente');
}

// ---------- armado ----------
export function create(ids: PlayerId[]): State {
  const roleSet = (PRESETS[ids.length] ?? PRESETS[Math.min(10, Math.max(5, ids.length))]).slice(0, ids.length);
  return {
    players: ids.slice(), roleSet, role: {}, firstRole: {}, alive: Object.fromEntries(ids.map((p) => [p, true])),
    phase: 'setup', day: 0, deadline: 0, dayMs: DAY_OPTIONS[1], ready: {}, night: {}, lastHeal: null, lives: {},
    potions: { heal: true, kill: true }, lovers: null, alfaUsed: false, alfaBite: false, tontoOut: {}, pending: null, witch: null,
    notes: {}, morning: null, votes: {}, lastVote: null, hunter: null, deaths: [], winner: null, log: [], ev: { n: 0, type: 'start' },
  };
}

/** Reparte los roles elegidos. (También lo usan los tests para fijar roles.) */
export function deal(st: State, fixed?: Role[]) {
  const roles = fixed ?? shuffle(st.roleSet);
  st.players.forEach((p, i) => { st.role[p] = roles[i]; st.firstRole[p] = roles[i]; st.lives[p] = roles[i] === 'anciano' ? 2 : 1; });
  st.roleSet = roles.slice().sort();
  st.phase = 'reveal'; st.ready = {};
  // Los hermanos se conocen.
  const bros = st.players.filter((p) => st.role[p] === 'hermano');
  if (bros.length === 2) { note(st, bros[0], `Tu hermano es ${nm(bros[1])}.`); note(st, bros[1], `Tu hermano es ${nm(bros[0])}.`); }
  bump(st, 'deal');
}

// ---------- noche ----------
function startNight(st: State) {
  st.day++;
  st.phase = 'night'; st.deadline = clock() + T_NIGHT; st.night = {}; st.alfaBite = false;
  log(st, `🌙 Noche ${st.day}. El pueblo duerme… y alguien no.`);
  bump(st, 'night');
}

/** Opciones nocturnas de cada uno. Los que no tienen poder también eligen, para que nadie se delate. */
export function nightOptions(st: State, p: PlayerId): string[] {
  const r = st.role[p];
  const alive = living(st);
  const others = alive.filter((q) => q !== p);
  if (r === 'cupido' && st.day === 1) return [];
  if (r === 'nina') return [SPY, SLEEP];
  if (r === 'solitario' && evenNight(st)) return others;
  if (hunters(st).includes(p)) return alive.filter((q) => !inPack(st, q));
  if (r === 'curandera') return alive.filter((q) => q !== st.lastHeal);
  return others;
}
const nightDone = (st: State, p: PlayerId) => (st.role[p] === 'cupido' && st.day === 1 ? !!st.lovers : !!st.night[p]);

function resolveNight(st: State) {
  // Los que no eligieron, eligen al azar (Cupido incluido).
  for (const p of living(st)) {
    if (nightDone(st, p)) continue;
    if (st.role[p] === 'cupido' && st.day === 1) { const two = shuffle(living(st)).slice(0, 2); setLovers(st, p, two[0], two[1]); continue; }
    st.night[p] = pick(nightOptions(st, p)) ?? null;
  }
  // Víctima de la manada.
  const count: Record<PlayerId, number> = {};
  for (const w of hunters(st)) { const t = st.night[w]; if (t && st.alive[t]) count[t] = (count[t] ?? 0) + 1; }
  const top = Math.max(0, ...Object.values(count));
  const victim = top ? pick(Object.keys(count).filter((q) => count[q] === top)) : null;
  const alfa = has(st, 'alfa');
  const bite = !!(victim && alfa && st.alfaBite && !st.alfaUsed && hunters(st).includes(alfa));
  // Caza propia del lobo solitario (noches pares).
  const sol = has(st, 'solitario');
  const solo = sol && evenNight(st) ? (st.night[sol] as PlayerId | null) : null;
  // Vidente, lobo vidente y niña curiosa se enteran de lo suyo.
  const seer = has(st, 'vidente');
  if (seer && st.night[seer] && st.alive[st.night[seer]!]) {
    const who = st.night[seer]!;
    note(st, seer, `${nm(who)} ${LOOKS_WOLF.includes(st.role[who]) ? 'es lobo' : 'no es lobo'}.`);
  }
  const lv = has(st, 'lobovidente');
  if (lv && !hunters(st).includes(lv) && st.night[lv] && st.alive[st.night[lv]!]) {
    const who = st.night[lv]!;
    note(st, lv, `${nm(who)} es ${ROLES[st.role[who]].name}.`);
  }
  const nina = has(st, 'nina');
  if (nina && st.night[nina] === SPY) {
    note(st, nina, victim ? `Espiaste: los lobos eligieron a ${nm(victim)}.` : 'Espiaste, pero los lobos no eligieron a nadie.');
    if (Math.random() < 1 / 3) for (const w of packAlive(st)) note(st, w, `Los descubrió espiando la Niña curiosa: es ${nm(nina)}.`);
  }
  // Curandera.
  const healer = has(st, 'curandera');
  const heal = healer ? (st.night[healer] as PlayerId | null) : null;
  st.lastHeal = heal;
  const healed = !!victim && victim === heal;
  st.pending = { victim: healed ? null : victim, bite, solo, healed };
  if (healed) note(st, healer!, `Salvaste a ${nm(victim!)} de los lobos.`);
  // Si hay bruja con pociones, decide ella antes de amanecer.
  const witch = has(st, 'bruja');
  if (witch && (st.potions.heal || st.potions.kill)) {
    st.phase = 'witch'; st.deadline = clock() + T_WITCH; st.witch = null;
    bump(st, 'witch');
    return;
  }
  dawn(st);
}

function setLovers(st: State, cupid: PlayerId, a: PlayerId, b: PlayerId) {
  st.lovers = [a, b];
  note(st, cupid, `Uniste a ${nm(a)} y ${nm(b)}.`);
  note(st, a, `💘 Estás enamorado de ${nm(b)} (es ${ROLES[st.role[b]].name}). Si muere, morís de pena.`);
  note(st, b, `💘 Estás enamorado de ${nm(a)} (es ${ROLES[st.role[a]].name}). Si muere, morís de pena.`);
}

/** Amanece: se aplican las muertes de la noche. */
function dawn(st: State) {
  const p = st.pending!; st.pending = null;
  const died: PlayerId[] = [];
  let saved = p.healed;
  const w = st.witch; st.witch = null;
  if (p.victim) {
    if (w?.save) { saved = true; }
    else if (p.bite) {
      st.role[p.victim] = 'lobo'; st.alfaUsed = true;
      note(st, p.victim, '🐺 Te mordió el Lobo alfa: ahora sos Lobo. Ganás con la manada.');
      for (const q of packAlive(st)) if (q !== p.victim) note(st, q, `${nm(p.victim)} fue mordido: ahora es de la manada.`);
    } else if (st.lives[p.victim] > 1) {
      st.lives[p.victim]--; note(st, p.victim, 'Los lobos te atacaron, pero aguantaste. La próxima no.'); saved = true;
    } else { kill(st, p.victim, 'lobos'); died.push(p.victim); }
  }
  if (p.solo && st.alive[p.solo]) { kill(st, p.solo, 'solitario'); died.push(p.solo); }
  if (w?.kill && st.alive[w.kill]) { kill(st, w.kill, 'bruja'); died.push(w.kill); }
  died.push(...grief(st));
  st.morning = { died, saved };
  st.ready = {};
  log(st, died.length ? `☀️ Amaneció. ${died.map((d) => `${nm(d)} (${ROLES[st.role[d]].name})`).join(' y ')} no ${died.length > 1 ? 'se despertaron' : 'se despertó'}.` : '☀️ Amaneció. Nadie murió esta noche.');
  if (checkWin(st)) return;
  const hunter = died.find((d) => st.role[d] === 'cazador');
  if (hunter) { startHunter(st, hunter, 'day'); return; }
  st.phase = 'morning'; st.deadline = clock() + T_MORNING;
  bump(st, 'morning');
}

function kill(st: State, p: PlayerId, cause: Death['cause']) {
  if (!st.alive[p]) return;
  st.alive[p] = false;
  st.deaths.push({ pid: p, role: st.role[p], cause, day: st.day });
}
/** Si murió un enamorado, el otro muere de pena. */
function grief(st: State): PlayerId[] {
  if (!st.lovers) return [];
  const [a, b] = st.lovers;
  if (st.alive[a] !== st.alive[b]) {
    const other = st.alive[a] ? a : b;
    kill(st, other, 'pena');
    log(st, `💔 ${nm(other)} muere de pena.`);
    return [other];
  }
  return [];
}

// ---------- día ----------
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
export const canVote = (st: State, p: PlayerId) => st.alive[p] && !st.tontoOut[p];
const voters = (st: State) => living(st).filter((p) => canVote(st, p));

function resolveVote(st: State) {
  const count: Record<string, number> = {};
  for (const [p, v] of Object.entries(st.votes)) count[v] = (count[v] ?? 0) + (st.role[p] === 'alcalde' ? 2 : 1);
  const top = Math.max(0, ...Object.values(count));
  const leaders = Object.keys(count).filter((k) => count[k] === top);
  const out = top > 0 && leaders.length === 1 && leaders[0] !== 'nadie' ? leaders[0] : null;
  st.lastVote = { votes: { ...st.votes }, out };
  if (out && st.role[out] === 'tonto' && !st.tontoOut[out]) {
    st.tontoOut[out] = true;
    log(st, `⚖️ El pueblo iba a echar a ${nm(out)}… pero es el Tonto del pueblo. Se queda, sin voto.`);
    startNight(st);
    return;
  }
  if (out) {
    kill(st, out, 'pueblo');
    log(st, `⚖️ El pueblo echó a ${nm(out)}. Era ${ROLES[st.role[out]].name}.`);
  } else log(st, leaders.length > 1 ? '⚖️ Empate: hoy no se va nadie.' : '⚖️ El pueblo decidió no echar a nadie.');
  const extra = grief(st);
  if (checkWin(st)) return;
  const hunter = [out, ...extra].find((d) => d && st.role[d] === 'cazador');
  if (hunter) { startHunter(st, hunter, 'night'); return; }
  startNight(st);
}

function startHunter(st: State, pid: PlayerId, then: 'day' | 'night') {
  st.phase = 'hunter'; st.hunter = { pid, then }; st.deadline = clock() + T_HUNTER;
  log(st, `🏹 ${nm(pid)} era el Cazador: antes de caer, dispara.`);
  bump(st, 'hunter');
}
function shoot(st: State, target: PlayerId | null) {
  const h = st.hunter!; st.hunter = null;
  if (target) { kill(st, target, 'cazador'); log(st, `🏹 El Cazador le dispara a ${nm(target)}. Era ${ROLES[st.role[target]].name}.`); grief(st); }
  if (checkWin(st)) return;
  if (h.then === 'day') { st.phase = 'morning'; st.deadline = clock() + T_MORNING; bump(st, 'morning'); }
  else startNight(st);
}

// ---------- quién gana ----------
function checkWin(st: State): boolean {
  const alive = living(st);
  const lovers = st.lovers;
  const mixed = lovers && teamOf(st.role[lovers[0]]) !== teamOf(st.role[lovers[1]]);
  const wolvesTeam = alive.filter((p) => teamOf(st.role[p]) === 'lobos').length;
  const killers = alive.filter((p) => inPack(st, p)).length;
  if (mixed && lovers && alive.length === 2 && st.alive[lovers[0]] && st.alive[lovers[1]]) st.winner = 'enamorados';
  else if (alive.length === 1 && st.role[alive[0]] === 'solitario') st.winner = 'solitario';
  else if (killers === 0) st.winner = 'pueblo';
  else if (wolvesTeam > 0 && wolvesTeam >= alive.length - wolvesTeam && !has(st, 'solitario')) st.winner = 'lobos';
  if (!st.winner) return false;
  st.phase = 'done';
  log(st, {
    pueblo: '🎉 ¡No quedan lobos! Gana el pueblo.',
    lobos: '🐺 Los lobos son tantos como el resto: ganan los lobos.',
    solitario: '🐺 El Lobo solitario quedó solo: gana él.',
    enamorados: '💘 Solo quedan los enamorados: ganan ellos.',
  }[st.winner]);
  bump(st, 'done');
  return true;
}

/** ¿Este jugador ganó? */
export function won(st: State, p: PlayerId): boolean {
  const w = st.winner; if (!w) return false;
  if (w === 'enamorados') return !!st.lovers?.includes(p) || st.firstRole[p] === 'cupido';
  if (w === 'solitario') return st.role[p] === 'solitario';
  if (w === 'lobos') return teamOf(st.role[p]) === 'lobos';
  return teamOf(st.role[p]) === 'pueblo';
}

// ---------- acciones ----------
export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!a || st.phase === 'done' || !st.players.includes(p)) return false;
  switch (a.t) {
    case 'roles':
      if (!ctx.isHost || st.phase !== 'setup' || !Array.isArray(a.roles) || !a.roles.every((r) => r in ROLES) || a.roles.length > st.players.length) return false;
      st.roleSet = a.roles.slice(); return true;
    case 'dayLength':
      if (!ctx.isHost || st.phase !== 'setup' || !DAY_OPTIONS.includes(a.ms)) return false;
      st.dayMs = a.ms; return true;
    case 'deal':
      if (!ctx.isHost || st.phase !== 'setup' || invalidSet(st.roleSet, st.players.length)) return false;
      deal(st); log(st, '🎴 Se repartieron los roles.'); return true;
    case 'ready':
      if (st.phase === 'reveal') { st.ready[p] = true; if (st.players.every((q) => st.ready[q])) startNight(st); return true; }
      if (st.phase === 'morning') { st.ready[p] = true; if (living(st).every((q) => st.ready[q])) startDay(st); return true; }
      return false;
    case 'night': {
      if (st.phase !== 'night' || !st.alive[p] || !nightOptions(st, p).includes(a.target)) return false;
      st.night[p] = a.target;
      if (living(st).every((q) => nightDone(st, q))) resolveNight(st);
      return true;
    }
    case 'cupid': {
      if (st.phase !== 'night' || st.day !== 1 || st.role[p] !== 'cupido' || st.lovers || a.a === a.b || !st.alive[a.a] || !st.alive[a.b]) return false;
      setLovers(st, p, a.a, a.b);
      if (living(st).every((q) => nightDone(st, q))) resolveNight(st);
      return true;
    }
    case 'bite':
      if (st.phase !== 'night' || st.role[p] !== 'alfa' || st.alfaUsed) return false;
      st.alfaBite = !!a.v; return true;
    case 'witch': {
      if (st.phase !== 'witch' || st.role[p] !== 'bruja' || !st.alive[p]) return false;
      const save = !!a.save && st.potions.heal && !!st.pending?.victim;
      const k = a.kill && st.potions.kill && st.alive[a.kill] ? a.kill : null;
      if (save) st.potions.heal = false;
      if (k) st.potions.kill = false;
      st.witch = { save, kill: k };
      dawn(st);
      return true;
    }
    case 'vote': {
      if (st.phase !== 'vote' || !canVote(st, p)) return false;
      if (a.target !== 'nadie' && (!st.alive[a.target] || a.target === p)) return false;
      st.votes[p] = a.target;
      if (voters(st).every((q) => st.votes[q])) resolveVote(st);
      return true;
    }
    case 'shoot':
      if (st.phase !== 'hunter' || st.hunter?.pid !== p || !st.alive[a.target] || a.target === p) return false;
      shoot(st, a.target); return true;
    case 'skip':
      if (!ctx.isHost) return false;
      st.deadline = 0; return tick(st, clock());
  }
  return false;
}

export function tick(st: State, now: number): boolean {
  if (['done', 'reveal', 'setup'].includes(st.phase) || now < st.deadline) return false;
  if (st.phase === 'night') resolveNight(st);
  else if (st.phase === 'witch') { st.witch = { save: false, kill: null }; dawn(st); }
  else if (st.phase === 'morning') startDay(st);
  else if (st.phase === 'day') startVote(st);
  else if (st.phase === 'vote') resolveVote(st);
  else if (st.phase === 'hunter') shoot(st, pick(living(st).filter((q) => q !== st.hunter!.pid)) ?? null);
  else return false;
  return true;
}

export function results(st: State): Result[] {
  // Los ganadores suman 1, y entre ellos los vivos 1 más.
  return st.players.map((id) => ({ id, score: (won(st, id) ? 1 : 0) + (won(st, id) && st.alive[id] ? 1 : 0) })).sort((a, b) => b.score - a.score);
}

// ---------- vistas ----------
export interface View {
  now: number; phase: Phase; day: number; deadline: number; dayMs: number;
  players: PlayerId[]; alive: Record<PlayerId, boolean>;
  roleSet: Role[];
  me: {
    role: Role | null; alive: boolean; ready: boolean; nightPick: string | null; vote: PlayerId | 'nadie' | null;
    canVote: boolean; lover: PlayerId | null; notes: Note[]; nightTask: 'cupid' | 'pick' | null; hunts: boolean; soloNight: boolean;
    canBite: boolean; biting: boolean;
  };
  /** Solo para la manada (y los muertos): quiénes son y qué votaron esta noche. */
  pack: { wolves: PlayerId[]; picks: Record<PlayerId, string | null>; bite: boolean } | null;
  /** Solo para la bruja, mientras decide. */
  witch: { victim: PlayerId | null; heal: boolean; kill: boolean } | null;
  nightOptions: string[];
  nightDone: number;
  votedCount: number;
  voters: number;
  /** Quiénes ya hicieron lo que pide la fase (eligieron de noche, votaron o tocaron "Listo"). No dice qué eligieron. */
  doneIds: PlayerId[];
  /** Quiénes tienen que hacer algo en esta fase. */
  actorIds: PlayerId[];
  morning: State['morning'];
  lastVote: State['lastVote'];
  hunter: State['hunter'];
  deaths: Death[];
  winner: Winner | null;
  won: boolean;
  /** Los roles de todos: solo al final, o para los muertos (que ya no pueden hablar). */
  roles: Record<PlayerId, Role> | null;
  firstRoles: Record<PlayerId, Role> | null;
  lovers: State['lovers'] | null;
  log: State['log'];
  ev: State['ev'];
}

function progress(st: State): { doneIds: PlayerId[]; actorIds: PlayerId[] } {
  if (st.phase === 'night') { const a = living(st); return { actorIds: a, doneIds: a.filter((q) => nightDone(st, q)) }; }
  if (st.phase === 'vote') { const a = voters(st); return { actorIds: a, doneIds: a.filter((q) => !!st.votes[q]) }; }
  if (st.phase === 'reveal') return { actorIds: st.players, doneIds: st.players.filter((q) => st.ready[q]) };
  if (st.phase === 'morning') { const a = living(st); return { actorIds: a, doneIds: a.filter((q) => st.ready[q]) }; }
  return { actorIds: [], doneIds: [] };
}

export function view(st: State, p: PlayerId): View {
  const r = st.role[p] ?? null;
  const ghost = st.phase !== 'setup' && !st.alive[p];
  const showAll = st.phase === 'done' || ghost;
  const iAmPack = r ? PACK.includes(r) : false;
  const lover = st.lovers?.includes(p) ? st.lovers.find((x) => x !== p)! : null;
  return {
    now: clock(), phase: st.phase, day: st.day, deadline: st.deadline, dayMs: st.dayMs,
    players: st.players, alive: st.alive, roleSet: st.roleSet,
    me: {
      role: r, alive: st.alive[p], ready: !!st.ready[p], nightPick: st.night[p] ?? null, vote: st.votes[p] ?? null,
      canVote: canVote(st, p), lover, notes: st.notes[p] ?? [],
      nightTask: st.phase === 'night' && st.alive[p] ? (r === 'cupido' && st.day === 1 && !st.lovers ? 'cupid' : 'pick') : null,
      hunts: st.phase === 'night' && hunters(st).includes(p), soloNight: r === 'solitario' && evenNight(st),
      canBite: r === 'alfa' && !st.alfaUsed && st.phase === 'night', biting: r === 'alfa' && st.alfaBite,
    },
    pack: iAmPack || showAll ? { wolves: st.players.filter((q) => inPack(st, q)), picks: Object.fromEntries(hunters(st).map((w) => [w, st.night[w] ?? null])), bite: st.alfaBite && !st.alfaUsed && st.phase === 'night' } : null,
    witch: st.phase === 'witch' && r === 'bruja' ? { victim: st.pending?.victim ?? null, heal: st.potions.heal, kill: st.potions.kill } : null,
    nightOptions: st.phase === 'night' && st.alive[p] ? nightOptions(st, p) : [],
    nightDone: living(st).filter((q) => nightDone(st, q)).length,
    votedCount: voters(st).filter((q) => st.votes[q]).length,
    voters: voters(st).length,
    ...progress(st),
    morning: st.morning, lastVote: st.lastVote, hunter: st.hunter, deaths: st.deaths, winner: st.winner, won: won(st, p),
    roles: showAll ? st.role : null, firstRoles: showAll ? st.firstRole : null, lovers: showAll ? st.lovers : null,
    log: st.log.slice(-14), ev: st.ev,
  };
}
