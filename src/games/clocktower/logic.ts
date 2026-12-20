// Blood on the Clocktower (Trouble Brewing) con Narrador de carne y hueso.
// La app lleva el libro (grimorio), el orden de la noche, los votos y los finales; el Narrador decide
// lo que el juego deja en sus manos (info falsa, a quién mata el Diablillo si ataca al Alcalde, etc.).
// Corre en el celu del anfitrión y no depende de React.
import { gameNow } from '../../core/clock';
import type { PlayerId, Result } from '../../core/types';
import {
  CHARS, COUNTS, FIRST_NIGHT, MAX_PLAYERS, MIN_PLAYERS, OTHER_NIGHTS, isEvilKind, ofKind, randomSet, setProblem,
  type CharId, type Kind,
} from './chars';

export type Phase = 'setup' | 'reveal' | 'night' | 'day' | 'done';
export type Team = 'bueno' | 'malo';
export type StepKey = CharId | 'esbirros' | 'demonio';

/** Lo que el Narrador le muestra a alguien de noche. */
export type Info =
  | { k: 'pair'; a: PlayerId | null; b: PlayerId | null; char: CharId | null }
  | { k: 'num'; n: number }
  | { k: 'yesno'; yes: boolean }
  | { k: 'char'; pid: PlayerId; char: CharId }
  | { k: 'minions'; demon: PlayerId | null; minions: PlayerId[] }
  | { k: 'demon'; minions: PlayerId[]; bluffs: CharId[] }
  | { k: 'grimoire'; rows: GrimRow[] }
  | { k: 'became'; char: CharId };

export interface Note { n: number; night: number; from: StepKey; info: Info }
export interface GrimRow { pid: PlayerId; char: CharId; drunkAs: CharId | null; alive: boolean; marks: string[] }

export interface Step {
  key: StepKey;
  /** A quién se despierta (null en la info de Esbirros y Demonio, que va a varios). */
  pid: PlayerId | null;
  /** Cuántos jugadores elige (0 si solo recibe información). */
  pick: number;
  notSelf: boolean;
  state: 'todo' | 'done' | 'skip';
  picks: PlayerId[] | null;
  /** Qué pasó, para el registro del Narrador. */
  out: string;
  /** Lo que la app le propone al Narrador (se calcula una vez, cuando le toca). */
  sug: Suggestion | null;
}

export interface Nom {
  by: PlayerId; target: PlayerId; votes: Record<PlayerId, boolean>; open: boolean; count: number;
  /** Mano alzada: orden del reloj (arranca al lado del nominado y termina en él) y por quién va la aguja. */
  order: PlayerId[]; pos: number;
  /** Quién tiene la mano levantada ahora (se puede subir y bajar hasta que pasa la aguja). */
  raised: Record<PlayerId, boolean>;
  /** Cuándo arrancó la aguja (0 = todavía no). */
  start: number;
}

/** Cómo se juega: lo elige el Narrador al armar. La forma fiel al original viene marcada. */
export interface Opts { handVote: boolean; narrNight: boolean }

export interface State {
  players: PlayerId[];
  narr: PlayerId;
  /** Cómo están sentados (sin el Narrador). Importa para el Cocinero y la Empática. */
  seats: PlayerId[];
  set: CharId[];
  char: Record<PlayerId, CharId>;
  drunkAs: CharId | null;
  redHerring: PlayerId | null;
  bluffs: CharId[];
  alive: Record<PlayerId, boolean>;
  /** Voto que le queda a cada muerto. */
  ghost: Record<PlayerId, boolean>;
  poisoned: PlayerId | null;
  safe: PlayerId | null;
  master: PlayerId | null;
  virginUsed: boolean;
  slayUsed: Record<PlayerId, boolean>;
  phase: Phase;
  /** Número de noche y del día que la sigue. */
  day: number;
  ready: Record<PlayerId, boolean>;
  opts: Opts;
  /** Avisos solo para el Narrador (lo que tiene que decirle a alguien en secreto). */
  alerts: string[];
  steps: Step[];
  cur: number;
  /** Los que mueren esta noche (se anuncian al amanecer). */
  dying: PlayerId[];
  dawn: PlayerId[] | null;
  /** Ejecutado del día (para el Enterrador de esa noche). */
  executed: PlayerId | null;
  executedToday: boolean;
  noms: Nom[];
  block: PlayerId | null;
  top: number;
  winner: Team | null;
  why: string;
  notes: Record<PlayerId, Note[]>;
  log: { n: number; text: string }[];
  ev: { n: number; type: string };
}

export type GrimOp = 'kill' | 'revive' | 'poison' | 'unpoison' | 'ghost' | 'herring';

export type Action =
  | { t: 'narr'; pid: PlayerId }
  | { t: 'set'; chars: CharId[] }
  | { t: 'random' }
  | { t: 'seat'; pid: PlayerId; dir: -1 | 1 }
  | { t: 'deal' }
  | { t: 'ready' }
  | { t: 'start' }
  | { t: 'pick'; step: number; picks: PlayerId[] }
  | { t: 'info'; step: number; info?: Info }
  | { t: 'kill'; step: number; victim: PlayerId | null; newImp?: PlayerId | null }
  | { t: 'skip'; step: number }
  | { t: 'dawn' }
  | { t: 'nominate'; target: PlayerId; by?: PlayerId }
  | { t: 'vote'; i: number; yes: boolean }
  | { t: 'close' }
  | { t: 'cancelNom' }
  | { t: 'slay'; target: PlayerId }
  | { t: 'endDay' }
  | { t: 'execute'; pid: PlayerId }
  | { t: 'grim'; pid: PlayerId; op: GrimOp }
  | { t: 'win'; team: Team }
  | { t: 'opts'; opts: Partial<Opts> }
  | { t: 'raise'; up: boolean; pid?: PlayerId }
  | { t: 'clock' };

// ---------- utilidades ----------
let rnd = () => Math.random();
let clock = () => gameNow();
/** Los tests manejan el reloj. */
export function __setClock(fn: () => number) { clock = fn; }
/** Cuánto tarda la aguja en pasar por cada jugador. */
export const STEP = 1500;
/** Respiro antes de que la aguja arranque. */
export const LEAD = 2000;
/** Los tests fijan el azar. */
export function __setRandom(fn: () => number) { rnd = fn; }
const pickOne = <T,>(a: readonly T[]): T | undefined => (a.length ? a[Math.floor(rnd() * a.length)] : undefined);
const mix = <T,>(a: readonly T[]): T[] => { const l = a.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

const nm = (p: PlayerId) => `{{${p}}}`;
function log(st: State, text: string) { st.log.push({ n: (st.log.at(-1)?.n ?? 0) + 1, text }); if (st.log.length > 80) st.log.splice(0, st.log.length - 80); }
function bump(st: State, type: string) { st.ev = { n: st.ev.n + 1, type }; }
function note(st: State, p: PlayerId, from: StepKey, info: Info) { const l = (st.notes[p] ??= []); l.push({ n: (l.at(-1)?.n ?? 0) + 1, night: st.day, from, info }); }

export const kindOf = (st: State, p: PlayerId): Kind => CHARS[st.char[p]].kind;
export const isEvil = (st: State, p: PlayerId) => isEvilKind(kindOf(st, p));
export const teamOf = (st: State, p: PlayerId): Team => (isEvil(st, p) ? 'malo' : 'bueno');
/** El personaje que cree tener (el Borracho cree ser un Aldeano). */
export const seen = (st: State, p: PlayerId): CharId | null => (st.char[p] === 'borracho' ? st.drunkAs : st.char[p] ?? null);
/** Tiene su poder: no es el Borracho ni está envenenado. */
export const sober = (st: State, p: PlayerId) => st.char[p] !== 'borracho' && st.poisoned !== p;
export const living = (st: State) => st.seats.filter((p) => st.alive[p]);
const holder = (st: State, c: CharId) => st.seats.find((p) => st.char[p] === c) ?? null;
const others = (st: State, p: PlayerId | null) => st.seats.filter((q) => q !== p);
export const threshold = (st: State) => Math.ceil(living(st).length / 2);

// ---------- armado ----------
export function create(ids: PlayerId[]): State {
  const narr = ids[0];
  const seats = ids.filter((p) => p !== narr);
  return {
    players: ids.slice(), narr, seats, set: COUNTS[seats.length] ? randomSet(seats.length, rnd) : [],
    char: {}, drunkAs: null, redHerring: null, bluffs: [],
    alive: Object.fromEntries(ids.map((p) => [p, true])), ghost: {}, poisoned: null, safe: null, master: null,
    virginUsed: false, slayUsed: {}, phase: 'setup', day: 0, ready: {}, opts: { handVote: true, narrNight: true }, alerts: [], steps: [], cur: 0, dying: [], dawn: null,
    executed: null, executedToday: false, noms: [], block: null, top: 0, winner: null, why: '', notes: {}, log: [],
    ev: { n: 0, type: 'start' },
  };
}

/** Reparte los personajes. Los tests pasan `fixed` (en el orden de los asientos). */
export function deal(st: State, fixed?: CharId[], drunkAs?: CharId) {
  const chars = fixed ?? mix(st.set);
  st.set = chars.slice();
  st.seats.forEach((p, i) => { st.char[p] = chars[i]; });
  const free = ofKind('aldeano').filter((c) => !chars.includes(c));
  st.drunkAs = chars.includes('borracho') ? drunkAs ?? pickOne(free) ?? null : null;
  const good = st.seats.filter((p) => !isEvil(st, p));
  st.redHerring = pickOne(good) ?? null;
  st.bluffs = mix([...ofKind('aldeano'), ...ofKind('forastero')].filter((c) => !chars.includes(c) && c !== st.drunkAs && c !== 'borracho')).slice(0, 3);
  st.phase = 'reveal'; st.ready = {};
  log(st, '🎴 El Narrador repartió los personajes.');
  bump(st, 'deal');
}

// ---------- noche ----------
const PICKS: Partial<Record<CharId, [number, boolean]>> = {
  envenenador: [1, false], monje: [1, true], diablillo: [1, false], criacuervos: [1, false], adivina: [2, false], mayordomo: [1, true],
};

function startNight(st: State) {
  st.day++;
  st.phase = 'night';
  st.poisoned = null; st.safe = null; st.dying = [];
  const list: StepKey[] = st.day === 1 ? FIRST_NIGHT : OTHER_NIGHTS;
  st.steps = [];
  for (const k of list) {
    if (k === 'esbirros' || k === 'demonio') {
      if (st.seats.length >= 7) st.steps.push({ key: k, pid: null, pick: 0, notSelf: false, state: 'todo', picks: null, out: '', sug: null });
      continue;
    }
    for (const p of st.seats) {
      if (seen(st, p) !== k) continue;
      const [pick, notSelf] = PICKS[k] ?? [0, false];
      st.steps.push({ key: k, pid: p, pick, notSelf, state: 'todo', picks: null, out: '', sug: null });
    }
  }
  st.cur = 0;
  advance(st);
  log(st, `🌙 Noche ${st.day}. Todos cierran los ojos.`);
  bump(st, 'night');
}

/** ¿Este paso se hace ahora? (Los muertos no se despiertan, salvo el Criacuervos que murió esta noche.) */
function applies(st: State, s: Step): boolean {
  if (s.key === 'esbirros') return st.seats.some((p) => st.alive[p] && kindOf(st, p) === 'esbirro');
  if (s.key === 'demonio') return st.seats.some((p) => st.alive[p] && st.char[p] === 'diablillo');
  const p = s.pid!;
  if (s.key === 'criacuervos') return st.dying.includes(p);
  if (!st.alive[p] || st.dying.includes(p)) return false;
  if (s.key === 'enterrador') return !!st.executed;
  // Si cambió de personaje (el Esbirro que pasa a ser Diablillo), ya no hace lo de antes.
  return seen(st, p) === s.key;
}

function advance(st: State) {
  while (st.cur < st.steps.length) {
    const s = st.steps[st.cur];
    if (s.state === 'todo' && applies(st, s)) { s.sug = suggest(st, s); return; }
    if (s.state === 'todo') s.state = 'skip';
    st.cur++;
  }
}

function finishStep(st: State, s: Step, out: string) {
  s.state = 'done'; s.out = out;
  st.cur = st.steps.indexOf(s) + 1;
  advance(st);
  bump(st, 'step');
}

/** Efecto de lo que eligió alguien que no necesita respuesta del Narrador. */
function applyPick(st: State, s: Step) {
  const p = s.pid!, t = s.picks![0];
  if (s.key === 'envenenador') { st.poisoned = t; finishStep(st, s, `Envenenó a ${nm(t)}.`); }
  else if (s.key === 'monje') { if (sober(st, p)) st.safe = t; finishStep(st, s, `Protegió a ${nm(t)}${sober(st, p) ? '' : ' (no cuenta: sin poder)'}.`); }
  else if (s.key === 'mayordomo') { st.master = t; finishStep(st, s, `Eligió de amo a ${nm(t)}.`); }
}

const evilNeighbors = (st: State, p: PlayerId) => {
  const n = st.seats.length, i = st.seats.indexOf(p);
  const up = (q: PlayerId) => st.alive[q] && !st.dying.includes(q);
  const look = (dir: number) => { for (let k = 1; k < n; k++) { const q = st.seats[(i + dir * k + n * k) % n]; if (q === p) return null; if (up(q)) return q; } return null; };
  const l = look(-1), r = look(1);
  const set = [l, r].filter((q, j, a): q is PlayerId => !!q && a.indexOf(q) === j);
  return set.filter((q) => isEvil(st, q)).length;
};
export const evilPairs = (st: State) => st.seats.filter((p, i) => isEvil(st, p) && isEvil(st, st.seats[(i + 1) % st.seats.length])).length;

function pairOf(st: State, p: PlayerId, kind: Kind, truthful: boolean): Info {
  const pool = others(st, p).filter((q) => kindOf(st, q) === kind);
  if (truthful) {
    const t = pickOne(pool);
    if (!t) return { k: 'pair', a: null, b: null, char: null };
    const o = pickOne(others(st, p).filter((q) => q !== t))!;
    const [a, b] = mix([t, o]);
    return { k: 'pair', a, b, char: st.char[t] };
  }
  const [a, b] = mix(others(st, p)).slice(0, 2);
  const wrong = ofKind(kind).filter((c) => c !== st.char[a] && c !== st.char[b]);
  return { k: 'pair', a, b, char: pickOne(wrong) ?? null };
}

export interface Suggestion { info: Info | null; truthful: boolean; hint: string | null; kill?: { victim: PlayerId | null; newImp: PlayerId | null; why: string } }

/** Lo que la app le propone al Narrador para el paso actual. */
export function suggest(st: State, s: Step): Suggestion {
  const p = s.pid;
  const truthful = !p || sober(st, p);
  const tricky = st.set.includes('recluso') || st.set.includes('espia');
  const hint = tricky && ['lavandera', 'bibliotecario', 'investigador', 'cocinero', 'empatica', 'adivina', 'criacuervos', 'enterrador'].includes(s.key)
    ? 'El Recluso puede contar como malo, Esbirro o Demonio, y el Espía como bueno, Aldeano o Forastero: si querés, cambiá la info.' : null;
  const other = (c: CharId) => pickOne(Object.keys(CHARS).filter((x) => x !== c) as CharId[])!;
  switch (s.key) {
    case 'lavandera': return { info: pairOf(st, p!, 'aldeano', truthful), truthful, hint };
    case 'bibliotecario': return { info: pairOf(st, p!, 'forastero', truthful), truthful, hint };
    case 'investigador': return { info: pairOf(st, p!, 'esbirro', truthful), truthful, hint };
    case 'cocinero': { const n = evilPairs(st); return { info: { k: 'num', n: truthful ? n : n ? n - 1 : 1 }, truthful, hint }; }
    case 'empatica': { const n = evilNeighbors(st, p!); return { info: { k: 'num', n: truthful ? n : (n + 1) % 3 }, truthful, hint }; }
    case 'adivina': {
      if (!s.picks) return { info: null, truthful, hint };
      const yes = s.picks.some((q) => st.char[q] === 'diablillo' || q === st.redHerring);
      return { info: { k: 'yesno', yes: truthful ? yes : !yes }, truthful, hint };
    }
    case 'enterrador': { const e = st.executed!; return { info: { k: 'char', pid: e, char: truthful ? st.char[e] : other(st.char[e]) }, truthful, hint }; }
    case 'criacuervos': {
      if (!s.picks) return { info: null, truthful, hint };
      const t = s.picks[0];
      return { info: { k: 'char', pid: t, char: truthful ? st.char[t] : other(st.char[t]) }, truthful, hint };
    }
    case 'diablillo': {
      if (!s.picks) return { info: null, truthful, hint: null };
      const t = s.picks[0];
      const minions = living(st).filter((q) => kindOf(st, q) === 'esbirro');
      const dama = minions.find((q) => st.char[q] === 'dama');
      const k = (victim: PlayerId | null, why: string, newImp: PlayerId | null = null) => ({ info: null, truthful, hint: null, kill: { victim, newImp, why } });
      if (!sober(st, p!)) return k(null, 'El Diablillo está envenenado: no muere nadie.');
      if (!st.alive[t]) return k(null, 'Eligió a alguien que ya estaba muerto: no muere nadie.');
      if (t === p) {
        const heir = (dama && living(st).length >= 5 ? dama : pickOne(minions)) ?? null;
        return k(t, heir ? 'Se eligió a sí mismo: muere y un Esbirro pasa a ser el Diablillo.' : 'Se eligió a sí mismo y no quedan Esbirros: muere y gana el bueno.', heir);
      }
      if (st.safe === t) return k(null, 'El Monje lo protegió: no muere nadie.');
      if (st.char[t] === 'soldado' && sober(st, t)) return k(null, 'Es el Soldado: no muere nadie.');
      if (st.char[t] === 'alcalde' && sober(st, t)) return k(t, 'Es el Alcalde: si querés, hacé que muera otro en su lugar.');
      return k(t, `Muere ${nm(t)}.`);
    }
    default: return { info: null, truthful, hint: null };
  }
}

function grimRows(st: State): GrimRow[] {
  return st.seats.map((p) => ({ pid: p, char: st.char[p], drunkAs: st.char[p] === 'borracho' ? st.drunkAs : null, alive: st.alive[p] && !st.dying.includes(p), marks: marks(st, p) }));
}
export function marks(st: State, p: PlayerId): string[] {
  const m: string[] = [];
  if (st.poisoned === p) m.push('envenenado');
  if (st.safe === p) m.push('protegido');
  if (st.redHerring === p && st.set.includes('adivina')) m.push('cortina de humo');
  if (st.master === p && st.set.includes('mayordomo')) m.push('amo');
  if (st.dying.includes(p)) m.push('muere esta noche');
  if (!st.alive[p] && st.ghost[p]) m.push('voto de muerto');
  if (st.slayUsed[p]) m.push('ya disparó');
  return m;
}

function sendInfo(st: State, s: Step, info?: Info) {
  if (s.key === 'esbirros') {
    const minions = st.seats.filter((q) => kindOf(st, q) === 'esbirro');
    const demon = st.seats.find((q) => st.char[q] === 'diablillo') ?? null;
    for (const m of minions.filter((q) => st.alive[q])) note(st, m, s.key, { k: 'minions', demon, minions });
    finishStep(st, s, 'Los Esbirros vieron quién es el Demonio.');
    return;
  }
  if (s.key === 'demonio') {
    const minions = st.seats.filter((q) => kindOf(st, q) === 'esbirro');
    const bluffs = info?.k === 'demon' ? info.bluffs.filter((c) => c in CHARS).slice(0, 3) : st.bluffs;
    st.bluffs = bluffs;
    for (const d of st.seats.filter((q) => st.char[q] === 'diablillo' && st.alive[q])) note(st, d, s.key, { k: 'demon', minions, bluffs });
    finishStep(st, s, 'El Demonio vio a sus Esbirros y 3 personajes para mentir.');
    return;
  }
  const p = s.pid!;
  if (s.key === 'espia') { note(st, p, s.key, { k: 'grimoire', rows: grimRows(st) }); finishStep(st, s, 'El Espía vio el libro.'); return; }
  const i = info ?? s.sug?.info ?? suggest(st, s).info;
  if (!i) return;
  note(st, p, s.key, i);
  finishStep(st, s, `Le mostró: ${infoText(i)}.`);
}

/** La info en una línea (con {{pid}} para los nombres). */
export function infoText(i: Info): string {
  switch (i.k) {
    case 'pair': return i.char && i.a && i.b ? `${nm(i.a)} o ${nm(i.b)} es ${CHARS[i.char].name}` : 'no hay ninguno en juego';
    case 'num': return String(i.n);
    case 'yesno': return i.yes ? 'sí' : 'no';
    case 'char': return `${nm(i.pid)} es ${CHARS[i.char].name}`;
    case 'minions': return i.demon ? `el Demonio es ${nm(i.demon)}` : 'no hay Demonio';
    case 'demon': return `tus Esbirros: ${i.minions.map(nm).join(', ') || 'ninguno'}; para mentir: ${i.bluffs.map((c) => CHARS[c].name).join(', ')}`;
    case 'grimoire': return 'el libro';
    case 'became': return `ahora sos ${CHARS[i.char].name}`;
  }
}

function makeImp(st: State, p: PlayerId) {
  st.alerts.push(`${nm(p)} (${CHARS[st.char[p]].name}) ahora es el Diablillo: avisale en secreto.`);
  st.char[p] = 'diablillo';
  note(st, p, 'diablillo', { k: 'became', char: 'diablillo' });
}

// ---------- muertes y finales ----------
function end(st: State, team: Team, why: string) {
  if (st.winner) return;
  st.winner = team; st.why = why; st.phase = 'done';
  log(st, `🏁 ${why}`);
  bump(st, 'done');
}

function die(st: State, p: PlayerId) {
  if (!st.alive[p]) return;
  const before = living(st).length;
  st.alive[p] = false; st.ghost[p] = true;
  if (st.char[p] === 'diablillo') {
    const dama = holder(st, 'dama');
    if (dama && st.alive[dama] && sober(st, dama) && before >= 5) makeImp(st, dama);
  }
}

/** ¿Terminó? Gana el bueno si no queda Demonio vivo; el malo si quedan 2 vivos. */
function check(st: State) {
  if (st.winner) return;
  if (!living(st).some((p) => st.char[p] === 'diablillo')) { end(st, 'bueno', 'Murió el Demonio: gana el bueno.'); return; }
  if (living(st).length <= 2) end(st, 'malo', 'Quedan 2 vivos: gana el malo.');
}

function execute(st: State, p: PlayerId, why: string) {
  st.executed = p; st.executedToday = true;
  for (const n of st.noms) n.open = false;
  log(st, `⚖️ ${why}`);
  const saint = st.char[p] === 'santo' && sober(st, p);
  die(st, p);
  bump(st, 'execute');
  if (saint) { end(st, 'malo', `Ejecutaron al Santo: gana el malo.`); return; }
  check(st);
}

function dawn(st: State) {
  for (const s of st.steps.slice(st.cur)) if (s.state === 'todo') s.state = 'skip';
  st.cur = st.steps.length;
  const died = st.dying.slice();
  for (const p of died) die(st, p);
  st.dying = [];
  st.dawn = died;
  st.executed = null; st.executedToday = false;
  st.noms = []; st.block = null; st.top = 0;
  st.phase = 'day';
  log(st, died.length ? `☀️ Amanece. Murió ${died.map(nm).join(' y ')}.` : '☀️ Amanece. Nadie murió esta noche.');
  bump(st, 'dawn');
  check(st);
}

function endDay(st: State) {
  if (st.block && !st.executedToday) execute(st, st.block, `Ejecutaron a ${nm(st.block)}.`);
  else if (!st.executedToday) log(st, '⚖️ Hoy no se ejecutó a nadie.');
  if (st.winner) return;
  const mayor = holder(st, 'alcalde');
  if (!st.executedToday && living(st).length === 3 && mayor && st.alive[mayor] && sober(st, mayor)) {
    end(st, 'bueno', 'Quedan 3 vivos, no hubo ejecución y el Alcalde vive: gana el bueno.');
    return;
  }
  startNight(st);
}

// ---------- día ----------
const openNom = (st: State) => st.noms.find((n) => n.open) ?? null;
export const canVoteNow = (st: State, p: PlayerId) => st.seats.includes(p) && (st.alive[p] || !!st.ghost[p]);

/** Orden del reloj para votar a mano: del de al lado del nominado hasta el nominado (solo los que pueden votar). */
export function clockOrder(st: State, target: PlayerId): PlayerId[] {
  const n = st.seats.length, i = st.seats.indexOf(target);
  return Array.from({ length: n }, (_, k) => st.seats[(i + 1 + k) % n]).filter((q) => canVoteNow(st, q));
}

function closeVote(st: State) {
  const n = openNom(st);
  if (!n) return false;
  n.open = false;
  const yes = Object.keys(n.votes).filter((q) => n.votes[q]);
  for (const q of yes) if (!st.alive[q]) st.ghost[q] = false;
  n.count = yes.length;
  const need = threshold(st);
  let res: string;
  if (n.count >= need && n.count > st.top) { st.top = n.count; st.block = n.target; res = `${nm(n.target)} va al patíbulo`; }
  else if (n.count >= need && n.count === st.top) { st.block = null; res = 'empate: nadie va al patíbulo'; }
  else res = n.count >= need ? 'no alcanza para superar al que está en el patíbulo' : `no alcanza (hacían falta ${need})`;
  log(st, `🗳️ ${nm(n.target)}: ${n.count} ${n.count === 1 ? 'voto' : 'votos'}${yes.length ? ` (${yes.map(nm).join(', ')})` : ''}, ${res}.`);
  bump(st, 'close');
  return true;
}

// ---------- acciones ----------
export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!a || !st.players.includes(p)) return false;
  const isNarr = p === st.narr;
  if (st.phase === 'done') return false;
  switch (a.t) {
    case 'narr':
      if (st.phase !== 'setup' || !(ctx.isHost || isNarr) || !st.players.includes(a.pid)) return false;
      st.narr = a.pid;
      st.seats = st.players.filter((q) => q !== a.pid);
      if (COUNTS[st.seats.length]) st.set = randomSet(st.seats.length, rnd);
      return true;
    case 'set':
      if (st.phase !== 'setup' || !isNarr || !Array.isArray(a.chars) || !a.chars.every((c) => c in CHARS)) return false;
      st.set = [...new Set(a.chars)]; return true;
    case 'random':
      if (st.phase !== 'setup' || !isNarr || !COUNTS[st.seats.length]) return false;
      st.set = randomSet(st.seats.length, rnd); return true;
    case 'seat': {
      if (st.phase !== 'setup' || !isNarr) return false;
      const i = st.seats.indexOf(a.pid), j = i + a.dir;
      if (i < 0 || j < 0 || j >= st.seats.length) return false;
      [st.seats[i], st.seats[j]] = [st.seats[j], st.seats[i]]; return true;
    }
    case 'deal':
      if (st.phase !== 'setup' || !isNarr || setProblem(st.seats.length, st.set)) return false;
      deal(st); return true;
    case 'ready':
      if (st.phase !== 'reveal' || isNarr) return false;
      st.ready[p] = true; return true;
    case 'start':
      if (st.phase !== 'reveal' || !isNarr) return false;
      startNight(st); return true;
    case 'pick': {
      const s = st.steps[a.step];
      if (st.phase !== 'night' || !s || a.step !== st.cur || !s.pick || !(isNarr || (p === s.pid && !st.opts.narrNight)) || (s.picks && !isNarr)) return false;
      const picks = Array.isArray(a.picks) ? [...new Set(a.picks)] : [];
      if (picks.length !== s.pick || !picks.every((q) => st.seats.includes(q)) || (s.notSelf && picks.includes(s.pid!))) return false;
      s.picks = picks;
      s.sug = suggest(st, s);
      bump(st, 'pick');
      if (['envenenador', 'monje', 'mayordomo'].includes(s.key)) applyPick(st, s);
      return true;
    }
    case 'info': {
      const s = st.steps[a.step];
      if (st.phase !== 'night' || !isNarr || !s || a.step !== st.cur || ['envenenador', 'monje', 'mayordomo', 'diablillo'].includes(s.key)) return false;
      if (['adivina', 'criacuervos'].includes(s.key) && !s.picks) return false;
      if (a.info && !validInfo(st, a.info)) return false;
      const before = s.state;
      sendInfo(st, s, a.info);
      return s.state !== before;
    }
    case 'kill': {
      const s = st.steps[a.step];
      if (st.phase !== 'night' || !isNarr || !s || a.step !== st.cur || s.key !== 'diablillo') return false;
      const v = a.victim && st.seats.includes(a.victim) && st.alive[a.victim] ? a.victim : null;
      const imp = s.pid!;
      if (v) st.dying.push(v);
      let out = v ? `Muere ${nm(v)}.` : 'No muere nadie.';
      if (v === imp) {
        const heir = a.newImp && st.alive[a.newImp] && kindOf(st, a.newImp) === 'esbirro' ? a.newImp : null;
        if (heir) { makeImp(st, heir); out += ` ${nm(heir)} pasa a ser el Diablillo.`; }
      }
      finishStep(st, s, out);
      return true;
    }
    case 'skip': {
      const s = st.steps[a.step];
      if (st.phase !== 'night' || !isNarr || !s || a.step !== st.cur) return false;
      s.state = 'skip'; s.out = 'Salteado.'; st.cur++; advance(st); bump(st, 'step'); return true;
    }
    case 'dawn':
      if (st.phase !== 'night' || !isNarr) return false;
      dawn(st); return true;
    case 'nominate': {
      const by = isNarr && a.by ? a.by : p;
      if (st.phase !== 'day' || st.executedToday || openNom(st) || !st.seats.includes(by) || !st.alive[by] || !st.seats.includes(a.target)) return false;
      if (!isNarr && by !== p) return false;
      if (st.noms.some((n) => n.by === by) || st.noms.some((n) => n.target === a.target)) return false;
      if (st.char[a.target] === 'virgen' && !st.virginUsed) {
        st.virginUsed = true;
        if (st.alive[a.target] && sober(st, a.target) && kindOf(st, by) === 'aldeano') {
          st.noms.push({ by, target: a.target, votes: {}, open: false, count: 0, order: [], pos: 0, raised: {}, start: 0 });
          execute(st, by, `${nm(by)} nominó a ${nm(a.target)} y lo ejecutan en el acto.`);
          return true;
        }
      }
      st.noms.push({ by, target: a.target, votes: {}, open: true, count: 0, order: clockOrder(st, a.target), pos: 0, raised: {}, start: 0 });
      log(st, `👉 ${nm(by)} nomina a ${nm(a.target)}.`);
      bump(st, 'nom');
      return true;
    }
    case 'raise': {
      const n = openNom(st);
      const q = isNarr && a.pid ? a.pid : p;
      if (st.phase !== 'day' || !st.opts.handVote || !n) return false;
      const k = n.order.indexOf(q);
      if (k < 0 || k < n.pos) return false;
      n.raised[q] = !!a.up; return true;
    }
    case 'clock': {
      const n = openNom(st);
      if (st.phase !== 'day' || !isNarr || !st.opts.handVote || !n || n.start) return false;
      n.start = clock() + LEAD; bump(st, 'clock'); return true;
    }
    case 'opts':
      if (st.phase !== 'setup' || !isNarr || !a.opts) return false;
      if (typeof a.opts.handVote === 'boolean') st.opts.handVote = a.opts.handVote;
      if (typeof a.opts.narrNight === 'boolean') st.opts.narrNight = a.opts.narrNight;
      return true;
    case 'vote': {
      const n = st.noms[a.i];
      if (st.phase !== 'day' || st.opts.handVote || !n || !n.open || !canVoteNow(st, p)) return false;
      n.votes[p] = !!a.yes;
      if (st.seats.filter((q) => canVoteNow(st, q)).every((q) => q in n.votes)) closeVote(st);
      return true;
    }
    case 'close':
      if (st.phase !== 'day' || !isNarr) return false;
      return closeVote(st);
    case 'cancelNom': {
      const n = openNom(st);
      if (st.phase !== 'day' || !isNarr || !n) return false;
      st.noms.splice(st.noms.indexOf(n), 1); log(st, `↩️ El Narrador anuló la nominación de ${nm(n.target)}.`); return true;
    }
    case 'slay': {
      if (st.phase !== 'day' || !st.seats.includes(p) || !st.alive[p] || seen(st, p) !== 'cazador' || st.slayUsed[p] || !st.seats.includes(a.target)) return false;
      st.slayUsed[p] = true;
      const hit = st.char[p] === 'cazador' && sober(st, p) && st.alive[a.target] && st.char[a.target] === 'diablillo';
      log(st, `🏹 ${nm(p)} le dispara a ${nm(a.target)}: ${hit ? '¡muere!' : 'no pasa nada.'}`);
      if (hit) die(st, a.target);
      bump(st, 'slay');
      check(st);
      return true;
    }
    case 'endDay':
      if (st.phase !== 'day' || !isNarr) return false;
      if (openNom(st)) closeVote(st);
      endDay(st); return true;
    case 'execute':
      if (st.phase !== 'day' || !isNarr || st.executedToday || !st.seats.includes(a.pid)) return false;
      execute(st, a.pid, `El Narrador ejecuta a ${nm(a.pid)}.`); return true;
    case 'grim': {
      if (!isNarr || !st.seats.includes(a.pid) || (st.phase !== 'night' && st.phase !== 'day')) return false;
      const q = a.pid;
      if (a.op === 'kill') { if (!st.alive[q]) return false; if (st.phase === 'night') { if (!st.dying.includes(q)) st.dying.push(q); } else { die(st, q); log(st, `☠️ Muere ${nm(q)}.`); check(st); } }
      else if (a.op === 'revive') { if (st.dying.includes(q)) st.dying = st.dying.filter((x) => x !== q); else if (!st.alive[q]) { st.alive[q] = true; log(st, `✨ ${nm(q)} vuelve a la vida.`); } else return false; }
      else if (a.op === 'poison') st.poisoned = q;
      else if (a.op === 'unpoison') { if (st.poisoned !== q) return false; st.poisoned = null; }
      else if (a.op === 'ghost') { if (st.alive[q]) return false; st.ghost[q] = !st.ghost[q]; }
      else if (a.op === 'herring') { if (isEvil(st, q)) return false; st.redHerring = q; }
      else return false;
      bump(st, 'grim');
      return true;
    }
    case 'win':
      if (!isNarr || (st.phase !== 'night' && st.phase !== 'day')) return false;
      end(st, a.team, `El Narrador da por terminada la partida: gana el ${a.team}.`); return true;
  }
  return false;
}

function validInfo(st: State, i: Info): boolean {
  const okP = (q: unknown) => typeof q === 'string' && st.seats.includes(q);
  const okC = (c: unknown) => typeof c === 'string' && c in CHARS;
  switch (i?.k) {
    case 'pair': return i.char === null ? true : okP(i.a) && okP(i.b) && i.a !== i.b && okC(i.char);
    case 'num': return Number.isInteger(i.n) && i.n >= 0 && i.n <= 20;
    case 'yesno': return typeof i.yes === 'boolean';
    case 'char': return okP(i.pid) && okC(i.char);
    case 'demon': return Array.isArray(i.bluffs) && i.bluffs.every(okC);
    default: return false;
  }
}

/** La aguja avanza sola: al pasar por cada jugador, su mano queda fija como voto. */
export function tick(st: State, now: number): boolean {
  const n = st.phase === 'day' ? openNom(st) : null;
  if (!n || !n.start || !st.opts.handVote) return false;
  let changed = false;
  while (n.open && n.pos < n.order.length && now >= n.start + (n.pos + 1) * STEP) {
    const q = n.order[n.pos];
    n.votes[q] = !!n.raised[q] && canVoteNow(st, q);
    n.pos++; changed = true;
  }
  if (n.open && n.pos >= n.order.length) { closeVote(st); changed = true; }
  return changed;
}

export function results(st: State): Result[] {
  return st.players.map((id) => ({ id, score: id !== st.narr && st.char[id] && st.winner && teamOf(st, id) === st.winner ? 1 : 0 })).sort((a, b) => b.score - a.score);
}

// ---------- vistas ----------
export interface Task { step: number; key: StepKey; pick: number; notSelf: boolean; picked: PlayerId[] | null }

export interface NarrView {
  set: CharId[]; problem: string | null; rows: GrimRow[]; drunkAs: CharId | null; bluffs: CharId[];
  steps: (Step & { label: string })[]; cur: number; sug: Suggestion | null; ready: PlayerId[]; alerts: string[];
}

export interface View {
  phase: Phase; day: number; narr: PlayerId; isNarr: boolean; opts: Opts;
  seats: PlayerId[]; alive: Record<PlayerId, boolean>; ghost: Record<PlayerId, boolean>;
  counts: Record<Kind, number> | null;
  me: { char: CharId | null; team: Team | null; ready: boolean; notes: Note[]; canVote: boolean; canNominate: boolean; canSlay: boolean; master: boolean };
  task: Task | null;
  noms: Nom[]; block: PlayerId | null; top: number; need: number; executedToday: boolean;
  dawn: PlayerId[] | null;
  readyCount: number;
  winner: Team | null; why: string; won: boolean;
  /** Al final, todos los personajes. */
  reveal: GrimRow[] | null;
  /** Solo para el Narrador. */
  grim: NarrView | null;
  log: State['log']; ev: State['ev']; now: number;
}

export function stepLabel(s: Step): string {
  if (s.key === 'esbirros') return 'Esbirros: ven quién es el Demonio';
  if (s.key === 'demonio') return 'Demonio: ve a sus Esbirros y 3 personajes para mentir';
  return CHARS[s.key].name;
}

export function view(st: State, p: PlayerId): View {
  const isNarr = p === st.narr;
  const seat = st.seats.includes(p);
  const c = seat ? seen(st, p) : null;
  const s = st.steps[st.cur];
  const task = st.phase === 'night' && !st.opts.narrNight && s && s.pid === p && s.pick > 0 && !isNarr
    ? { step: st.cur, key: s.key, pick: s.pick, notSelf: s.notSelf, picked: s.picks } : null;
  const n = st.seats.length;
  const counts = COUNTS[n] && st.phase !== 'setup' ? (() => { const has = st.set.includes('baron') ? 2 : 0; const [a, f, e, d] = COUNTS[n]; return { aldeano: a - has, forastero: f + has, esbirro: e, demonio: d }; })() : null;
  const nomOpen = openNom(st);
  return {
    phase: st.phase, day: st.day, narr: st.narr, isNarr, opts: st.opts, seats: st.seats,
    // De noche las muertes todavía no se ven: se anuncian al amanecer.
    alive: st.alive, ghost: st.ghost, counts,
    me: {
      char: st.phase === 'setup' ? null : c,
      team: seat && st.char[p] ? (st.char[p] === 'borracho' ? 'bueno' : teamOf(st, p)) : null,
      ready: !!st.ready[p], notes: st.opts.narrNight ? [] : st.notes[p] ?? [],
      canVote: st.phase === 'day' && !st.opts.handVote && !!nomOpen && canVoteNow(st, p),
      canNominate: st.phase === 'day' && seat && st.alive[p] && !st.executedToday && !nomOpen && !st.noms.some((x) => x.by === p),
      canSlay: st.phase === 'day' && seat && st.alive[p] && c === 'cazador' && !st.slayUsed[p],
      master: c === 'mayordomo',
    },
    task,
    noms: st.noms, block: st.block, top: st.top, need: threshold(st), executedToday: st.executedToday,
    dawn: st.dawn, readyCount: st.seats.filter((q) => st.ready[q]).length,
    winner: st.winner, why: st.why, won: !!st.winner && seat && !!st.char[p] && teamOf(st, p) === st.winner,
    reveal: st.phase === 'done' ? grimRows(st) : null,
    grim: isNarr ? {
      set: st.set, problem: COUNTS[n] ? setProblem(n, st.set) : `Se juega de ${MIN_PLAYERS} a ${MAX_PLAYERS} jugadores, más el Narrador.`,
      rows: st.phase === 'setup' ? [] : grimRows(st), drunkAs: st.drunkAs, bluffs: st.bluffs,
      steps: st.steps.map((x) => ({ ...x, label: stepLabel(x) })), cur: st.cur,
      sug: st.phase === 'night' && s ? s.sug : null,
      ready: st.seats.filter((q) => st.ready[q]),
      alerts: st.alerts.slice(-5),
    } : null,
    log: st.log.slice(-30), ev: st.ev, now: clock(),
  };
}
