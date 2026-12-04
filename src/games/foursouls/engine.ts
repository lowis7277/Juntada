// Four Souls: el estado de la partida y las utilidades (mazos, plata, registro, azar).
// Lo que hace cada carta y cómo avanza el turno está en effects.ts. Reglas en docs/four-souls.md.
import type { PlayerId } from '../../core/types';
import { gameNow } from '../../core/clock';
import { CARD, charAtk, charHp, def, pool, type CardDef, type Exp } from './cards';

// ---------- azar y reloj (se pueden reemplazar en los tests) ----------
let rng: () => number = Math.random;
export function __setRng(f: (() => number) | null) { rng = f ?? Math.random; }
export const rand = () => rng();
export const rint = (n: number) => Math.floor(rng() * n);
export const d6 = () => 1 + rint(6);
export function rshuffle<T>(xs: readonly T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
let clock: () => number = gameNow;
export function __setNow(f: (() => number) | null) { clock = f ?? gameNow; }
export const now = () => clock();

/** Lo que dura la ventana para responder. */
export const WINDOW_MS = 15000;

// ---------- tipos ----------
export interface Card { uid: string; id: string }
/** Un objeto en juego (tesoro, objeto inicial, trinket). */
export interface Item extends Card {
  charged: boolean;
  counters: number;
  eternal: boolean;
  /** Modeling Clay: se volvió una copia de otro objeto. */
  copy?: string | null;
  /** Diplopia: copia de otro objeto hasta el final del turno. */
  tmp?: string | null;
  /** Golden Trinket: tiene un contador dorado. */
  gold?: boolean;
  /** Punching Bag: se lo puede atacar como a un monstruo. */
  mon?: Mon;
  /** Friendly Ball: el monstruo que tiene debajo. */
  under?: Card | null;
  /** Lo que haga falta recordar de cada objeto (niveles, número elegido, lado). */
  f?: Record<string, any>;
}
/** Un alma: un jefe, un objeto que se volvió alma o un alma bonus. */
export interface Soul extends Card { v: number }
/** Prevención de daño: entera (`all`) o de una cantidad, la próxima vez que reciba daño este turno. */
export interface Shield { n: number | 'all' }

export interface Mon extends Card {
  dmg: number;
  tAtk: number;
  tEv: number;
  shields: Shield[];
  /** Mom's Bra: la próxima vez que reciba daño, se reduce a 1. */
  bra: boolean;
  /** Veces que recibió daño este turno (The Haunt). */
  hits: number;
  /** Contadores sobre el monstruo (Dick Knot, Ultra Pride, The Collector…). */
  counters: number;
  /** Bow and Arrow: tiene un contador de caza. */
  hunt?: boolean;
  /** Lo que haga falta recordar (hizo daño este turno, ya se salvó…). */
  f?: Record<string, any>;
}

export interface Pl {
  char: string;
  /** El personaje está cargado (se puede activar para jugar un loot más). */
  charOn: boolean;
  items: Item[];
  curses: Card[];
  souls: Soul[];
  hand: Card[];
  cents: number;
  dmg: number;
  tAtk: number;
  tHp: number;
  /** +X a todas las tiradas hasta el final del turno (The Empress). */
  tRoll: number;
  shields: Shield[];
  bra: boolean;
  /** Murió este turno: vuelve con la vida llena al final del turno. */
  dead: boolean;
  /** Famine: saltea su próximo turno. */
  skip: boolean;
  /** Veces que recibió daño este turno (The Habit). */
  hurt: number;
  /** Loot que todavía puede jugar este turno. */
  plays: number;
  /** Two of Clubs: lootea el doble hasta el final del turno. */
  double: boolean;
  /** Bum-bo!: su nivel (la plata que hubiera ganado). */
  bumbo: number;
  /** Estados que duran hasta el final del turno (se borran al terminar cada turno). */
  t: Record<string, any>;
  /** Estados que duran más (Cheep Cheep Cheep, Cow on a Trash Farm, Lil' Gish…). */
  f: Record<string, any>;
}

/** Algo en la pila. */
export interface SItem {
  uid: string;
  k: 'loot' | 'abil' | 'roll' | 'attack' | 'buy' | 'end';
  p: PlayerId;
  /** La carta que lo originó. */
  id?: string;
  /** Lo que ve todo el mundo: "Bomb! → Caro". */
  label: string;
  d: Record<string, any>;
  /** Tirada: el valor que salió y lo que se le sumó. */
  v?: number;
  base?: number;
  atk?: boolean;
}

export interface Opt {
  k: string;
  label: string;
  sub?: string;
  /** Una carta para dibujar en la opción. */
  card?: string;
  /** Otra carta que va con esa (el objeto inicial de un personaje). */
  card2?: string;
  pid?: PlayerId;
}
/** Algo que la app le pregunta a un jugador. Solo lo ve ese jugador; los demás ven `pub`. */
export interface Ask {
  id: number;
  pid: PlayerId;
  title: string;
  text?: string;
  opts: Opt[];
  min: number;
  max: number;
  pub: string;
  /** Se puede echar atrás (elegir el blanco de un loot antes de jugarlo). */
  cancel?: boolean;
  /** Cartas para mostrar arriba de las opciones. */
  show?: string[];
  /** Tocar una opción solo la marca; después hay que confirmar con este verbo ("Elegir"). */
  confirm?: string;
  /** Es una tirada: la pantalla dibuja el dado grande para tirarlo a mano. */
  die?: { atk: boolean; src?: string; multi?: { n: number; by: PlayerId; src?: string } };
  /** Se tiraron varios dados: cuáles salieron, quién los tiró y por qué (Classic Roller, Mutant Spider…). */
  dice?: { p: PlayerId; vals: number[]; src?: string };
}

/** Un trabajo pendiente. `k` dice qué hacer; `d` sus datos; `ans` la respuesta a su pregunta; `roll` la tirada que esperaba. */
export interface Job {
  k: string;
  p: PlayerId;
  d: Record<string, any>;
  ans?: string[];
  roll?: number;
  /** Espera a que se resuelva este elemento de la pila (una tirada). */
  wait?: string;
}

export interface LogLine { n: number; t: string; card?: string }
export type Phase = 'setup' | 'pick' | 'play' | 'done';

export interface State {
  debug: boolean;
  seats: PlayerId[];
  P: Record<PlayerId, Pl>;
  phase: Phase;
  /** Opciones de la partida (las elige el anfitrión al empezar). */
  /** rooms: con las habitaciones de Requiem y Warp Zone (se pueden sacar). */
  /** souls: las almas bonus que se sacaron (por id); el resto de las de las expansiones elegidas, en juego. */
  opts: { mode: 'free' | 'three'; bonus: boolean; exps: Exp[]; rooms: boolean; noSouls?: string[] };
  /** A quién le toca. */
  cur: number;
  turnNo: number;
  /** Lo que le queda al jugador activo en este turno. */
  turn: {
    atk: number;
    buy: number;
    /** Ya hizo la primera tirada de ataque del turno. */
    rolledAtk: boolean;
    /** Ataques obligatorios (Portal, Envy, Conquest): cuántos y si son al mazo. */
    must: number;
    mustDeck: number;
    /** Monster Manual: el monstruo que tiene que atacar. */
    manual: string | null;
    /** Box!: loot sin límite. */
    free: boolean;
    /** The Sun: turno extra después de este. */
    again: boolean;
    /** Crystal Ball: el número elegido y quién lo eligió. */
    crystal: { p: PlayerId; n: number } | null;
    /** Compost: el próximo looteo sale del descarte. */
    compost: boolean;
    /** Blank Card: copiar el próximo loot. */
    blank: PlayerId | null;
    ending: boolean;
    /** Lo que pasó en el turno y las cartas que duran hasta el final del turno (ver exp_*.ts). */
    f: Record<string, any>;
  };
  decks: Record<DeckK, Card[]>;
  disc: Record<DeckK, Card[]>;
  /** Habitaciones (Requiem): los espacios de habitación. Se guardan como monstruos (Gus se puede atacar). */
  rooms: Mon[][];
  /** Cartas fuera del juego (The Harbingers, The Beast). */
  out: Card[];
  /** Turno extra de otro jugador (Gun That Can Kill the Past): después se sigue desde acá. */
  resume?: number | null;
  /** Contadores huevo (Tapeworm): "p:<jugador>" o "m:<monstruo>" → cuántos. */
  eggs: Record<string, number>;
  /** Contadores de las almas bonus (Soul of Lust, Pride, Wrath). */
  bonusN: Record<string, number>;
  shop: (Card | null)[];
  /** Espacios de monstruo: cada uno es una pila (el de arriba es el último). */
  mons: Mon[][];
  /** Evasión extra de todos los monstruos hasta el final del turno (Daddy Long Legs). */
  tEvAll: number;
  /** Atq extra de todos los monstruos hasta el final del turno (Cursed Gaper). */
  tAtkAll: number;
  bonus: Card[];
  stack: SItem[];
  /** Trabajos en curso, por capas: la de arriba es la última. */
  frames: Job[][];
  /** Ventana para responder al elemento de arriba de la pila. */
  win: { uid: string; until: number; passed: PlayerId[] } | null;
  /** El elemento de arriba que ya tuvo su ventana. */
  cleared: string | null;
  /** Tiradas resueltas: uid → valor final. */
  rolled: Record<string, number>;
  /** El ataque en curso. `mon` es el monstruo (o "p:<jugador>" si se ataca a un jugador); `ev` la evasión del jugador atacado;
   *  `helpers` los que hacen una tirada de ataque más después de cada una del activo (Sibling Rivalry, Gus, Ultra Greed…). */
  /** A los que ya se avisó que están a un alma de ganar. */
  near?: PlayerId[];
  combat: { p: PlayerId; mon: string; n: number; last?: { v: number; hit: boolean }; hist?: { v: number; hit: boolean; p: PlayerId }[]; ev?: number; helpers?: PlayerId[] } | null;
  asks: Ask[];
  seq: number;
  ti: number;
  log: LogLine[];
  logN: number;
  ev: { n: number; type: string; who?: PlayerId; card?: string; v?: number };
  winner: PlayerId | null;
  /** Para elegir personaje: los que le ofrecen a cada uno. */
  offers: Record<PlayerId, string[]>;
  /** Remote Detonator: los votos de cada votación. */
  votes: Record<string, Record<PlayerId, string>>;
}

// ---------- registro y eventos ----------
export const nm = (p: PlayerId) => `{{${p}}}`;
export function log(st: State, t: string, card?: string) {
  st.log.push({ n: ++st.logN, t, card });
  if (st.log.length > 80) st.log.splice(0, st.log.length - 80);
}
export function bump(st: State, type: string, who?: PlayerId, x: { card?: string; v?: number } = {}) {
  st.ev = { n: st.ev.n + 1, type, who, ...x };
}
export const uid = (st: State, pre: string) => `${pre}${++st.seq}`;

// ---------- creación ----------
export function newPl(char: string): Pl {
  return {
    char, charOn: false, items: [], curses: [], souls: [], hand: [], cents: 0, dmg: 0, tAtk: 0, tHp: 0, tRoll: 0,
    shields: [], bra: false, dead: false, skip: false, hurt: 0, plays: 0, double: false, bumbo: 0, t: {}, f: {},
  };
}

export function create(ids: PlayerId[], opts: { debug: boolean }): State {
  const st: State = {
    debug: opts.debug, seats: ids.slice(), P: {}, phase: 'setup', opts: { mode: 'three', bonus: true, exps: [], rooms: true },
    cur: 0, turnNo: 0,
    turn: freshTurn(),
    decks: { loot: [], treasure: [], monster: [], room: [] }, disc: { loot: [], treasure: [], monster: [], room: [] },
    shop: [null, null], mons: [[], []], tEvAll: 0, tAtkAll: 0, bonus: [], rooms: [], out: [], eggs: {}, bonusN: {},
    stack: [], frames: [], win: null, cleared: null, rolled: {}, combat: null,
    asks: [], seq: 0, ti: 0, log: [], logN: 0, ev: { n: 0, type: 'start' }, winner: null, offers: {}, votes: {},
  };
  for (const p of ids) st.P[p] = newPl('');
  buildDecks(st);
  return st;
}
/** Arma los mazos con las expansiones elegidas. */
export function buildDecks(st: State) {
  let n = 0;
  const mk = (c: CardDef) => ({ uid: `c${++n}`, id: c.id });
  const x = st.opts.exps;
  st.decks.loot = rshuffle(pool('loot', x).flatMap((c) => Array.from({ length: c.n ?? 1 }, () => mk(c))));
  st.decks.treasure = rshuffle(pool('treasure', x).map(mk));
  st.decks.monster = rshuffle(pool('monster', x).map(mk));
  st.decks.room = st.opts.rooms ? rshuffle(pool('room', x).map(mk)) : [];
  st.out = x.includes('rq') ? [mk(CARD['m/the-harbingers'])] : [];
  st.seq = Math.max(st.seq, n);
}

export function freshTurn(): State['turn'] {
  return { atk: 1, buy: 1, rolledAtk: false, must: 0, mustDeck: 0, manual: null, free: false, again: false, crystal: null, compost: false, blank: null, ending: false, f: {} };
}

// ---------- consultas ----------
export const active = (st: State): PlayerId => st.seats[st.cur];
/** En orden de turno, empezando por el activo. */
export const order = (st: State): PlayerId[] => st.seats.slice(st.cur).concat(st.seats.slice(0, st.cur));
export const left = (st: State, p: PlayerId) => st.seats[(st.seats.indexOf(p) + 1) % st.seats.length];
export const right = (st: State, p: PlayerId) => st.seats[(st.seats.indexOf(p) - 1 + st.seats.length) % st.seats.length];
/** El id con el que se comporta un objeto (Modeling Clay y Diplopia lo cambian). */
export const behave = (it: Item) => it.tmp ?? it.f?.as ?? it.copy ?? it.id;
export const has = (P: Pl, id: string) => P.items.some((it) => behave(it) === id);
export const count = (P: Pl, id: string) => P.items.filter((it) => behave(it) === id).length;
export const holders = (st: State, id: string): PlayerId[] => order(st).filter((p) => has(st.P[p], id));
export const cursed = (P: Pl, id: string) => P.curses.some((c) => c.id === id);
export const soulsOf = (P: Pl) => P.souls.reduce((a, s) => a + s.v, 0) + (P.char === 'c/the-lost' ? 1 : 0);
export const isGuppy = (it: Item) => !!def(behave(it))?.guppy;

export function maxHp(st: State, p: PlayerId) {
  const P = st.P[p];
  return Math.max(1, charHp(P.char) + P.tHp + count(P, 't/dinner') + count(P, 't/breakfast') + mod(st, 'hp', p));
}
export function hpLeft(st: State, p: PlayerId) { return Math.max(0, maxHp(st, p) - st.P[p].dmg); }
export function atkOf(st: State, p: PlayerId) {
  const P = st.P[p];
  let a = charAtk(P.char) + P.tAtk + count(P, 't/ipecac') + count(P, 't/brimstone') + mod(st, 'atk', p);
  if (has(P, 't/empty-vessel') && P.hand.length === 0) a++;
  a += (st.eggs[`p:${p}`] ?? 0) * redEggs(st);
  if (has(P, 't/bum-bo') && P.bumbo >= 10) a++;
  if (st.combat?.p === p && !st.turn.rolledAtk) {
    a += count(P, 't/curved-horn') + count(P, 't/champion-belt') + count(P, 't/polydactyly');
  }
  return a;
}

export function allMons(st: State): { m: Mon; slot: number }[] {
  return st.mons.flatMap((s, slot) => (s.length ? [{ m: s[s.length - 1], slot }] : []));
}
/** Busca un monstruo (o algo que se pelea como uno: Gus, Punching Bag). `slot` es -1 si no está en un espacio de monstruo. */
export function findMon(st: State, uid: string): { m: Mon; slot: number; room?: number; bag?: string } | null {
  const x = allMons(st).find((y) => y.m.uid === uid);
  if (x) return x;
  for (let i = 0; i < st.rooms.length; i++) { const r = st.rooms[i][st.rooms[i].length - 1]; if (r?.uid === uid) return { m: r, slot: -1, room: i }; }
  for (const p of st.seats) for (const it of st.P[p].items) if (it.mon?.uid === uid) return { m: it.mon, slot: -1, bag: it.uid };
  return null;
}
export const monDef = (m: Mon) => def(m.id);
export function monHp(m: Mon, st?: State) { return (monDef(m).hp ?? 1) + (st ? mod(st, 'mhp', m) : 0); }
export function monLeft(m: Mon, st?: State) { return Math.max(0, monHp(m, st) - m.dmg); }
export function monAtk(st: State, m: Mon) {
  let a = Math.max(0, (monDef(m).atk ?? 0) + m.tAtk + st.tAtkAll + mod(st, 'matk', m) + (st.eggs[`m:${m.uid}`] ?? 0) * redEggs(st));
  if (m.id === 'm/gemini' && monLeft(m) === 1) a++;
  return a;
}
export function monEv(st: State, m: Mon) {
  let e = (monDef(m).ev ?? 99) + m.tEv + st.tEvAll;
  const ms = allMons(st).map((x) => x.m);
  e += ms.filter((o) => o.id === 'm/stoney').length;
  e += ms.filter((o) => o.id === 'm/delirium' && o.uid !== m.uid).length;
  if (m.id === 'm/mask-of-infamy' && monLeft(m) === 1) e += 2;
  if (m.id === 'm/larry-jr' && monLeft(m) <= 2) e += 1;
  const a = st.P[active(st)];
  if (a) {
    e += count(a, 't/baby-haunt');
    if (cursed(a, 'm/curse-of-the-blind')) e++;
  }
  e += mod(st, 'ev', m);
  if (m.hunt) e--;
  return Math.max(1, e);
}
export const attackable = (m: Mon) => monDef(m).ev != null && m.id !== 'm/stoney' && m.id !== 'm/deaths-head';
export const inCombat = (st: State, m: Mon) => st.combat?.mon === m.uid;

// ---------- mazos ----------
export type DeckK = 'loot' | 'treasure' | 'monster' | 'room';
export const DECK_NAME: Record<DeckK, string> = { loot: 'loot', treasure: 'tesoros', monster: 'monstruos', room: 'habitaciones' };
/** Saca la carta de arriba; si el mazo está vacío, mezcla el descarte. */
export function draw(st: State, k: DeckK): Card | null {
  if (!st.decks[k].length && st.disc[k].length) {
    st.decks[k] = rshuffle(st.disc[k]);
    st.disc[k] = [];
    log(st, `Se mezcla el descarte de ${DECK_NAME[k]}.`);
  }
  return st.decks[k].shift() ?? null;
}
export function peek(st: State, k: DeckK, n: number): Card[] {
  if (st.decks[k].length < n && st.disc[k].length) {
    st.decks[k] = st.decks[k].concat(rshuffle(st.disc[k]));
    st.disc[k] = [];
  }
  return st.decks[k].slice(0, n);
}
export const deckOf = (id: string): DeckK => {
  const d = def(id).deck;
  return d === 'loot' ? 'loot' : d === 'monster' ? 'monster' : d === 'room' ? 'room' : 'treasure';
};
export function discard(st: State, c: Card) {
  const d = CARD[c.id]?.deck;
  if (d === 'loot') st.disc.loot.push({ uid: c.uid, id: c.id });
  else if (d === 'treasure') st.disc.treasure.push({ uid: c.uid, id: c.id });
  else if (d === 'monster') st.disc.monster.push({ uid: c.uid, id: c.id });
  else if (d === 'room') st.disc.room.push({ uid: c.uid, id: c.id });
  // Los objetos iniciales, personajes y almas bonus no van a ningún mazo.
}

export function newItem(c: Card, eternal = false): Item {
  const d = def(c.id);
  return { uid: c.uid, id: c.id, charged: !!d.act && c.id !== 't/moms-shovel', counters: c.id === 't/the-dead-cat-guppy' ? 9 : 0, eternal };
}
export function newMon(c: Card): Mon {
  return { uid: c.uid, id: c.id, dmg: 0, tAtk: 0, tEv: 0, shields: [], bra: false, hits: 0, counters: 0 };
}

/** Busca un objeto en juego. */
export function findItem(st: State, uid: string): { it: Item; p: PlayerId } | null {
  for (const p of st.seats) {
    const it = st.P[p].items.find((x) => x.uid === uid);
    if (it) return { it, p };
  }
  return null;
}

// ---------- lo que hacen las cartas solas (expansiones) ----------
// Cada carta en juego puede tener "ganchos": cosas que pasan cada vez que algo ocurre (on) y números
// que suma (vida, ataque, evasión…). Los registran los archivos exp_*.ts; acá solo se recorren.
/** Una carta en juego que puede tener ganchos: un objeto, un personaje, una maldición, un monstruo o una habitación. */
export interface Src { id: string; own: PlayerId | null; it?: Item; m?: Mon; card?: Card }
export type Mod = 'hp' | 'atk' | 'ev' | 'matk' | 'mhp' | 'cost' | 'lootStep' | 'atks' | 'buys' | 'plays' | 'roll' | 'atkRoll' | 'souls' | 'reward';
export interface HookSet {
  on?: Record<string, (st: State, s: Src, e: any) => Job[] | void>;
  mod?: Partial<Record<Mod, (st: State, s: Src, x: any) => number>>;
  /** No recibe daño de combate con esta tirada de ataque (jugador que defiende). */
  immune?: (st: State, s: Src, p: PlayerId, v: number) => boolean;
  /** Cómo cuenta una tirada de ataque: si pega, si no hace daño, cuánto daño de más o por cuánto se multiplica. */
  combat?: (st: State, s: Src, e: { p: PlayerId; v: number; m: Mon }) => { hit?: boolean; immune?: boolean; dmg?: number; mult?: number } | void;
}
export const HOOK: Record<string, HookSet> = {};
/** Ganchos que escuchan aunque la carta no esté en juego (Tapeworm en el descarte). */
export const ANY: Record<string, ((st: State, e: any) => Job[] | void)[]> = {};
/** Las cartas en juego que pueden tener ganchos, en orden de turno. */
export function sources(st: State): Src[] {
  const out: Src[] = [];
  const isaac = st.rooms.some((r) => r.at(-1)?.id === 'r/the-isaac-of-isaac-re-isaac');
  for (const p of order(st)) {
    const P = st.P[p];
    if (!P) continue;
    const cow = !!P.f.cow;
    if (P.char && !cow) out.push({ id: P.char, own: p });
    if (!isaac && !cow) for (const it of P.items) {
      out.push({ id: behave(it), own: p, it });
      // Is You, Glitch, Undefined: ganan las habilidades de otro, pero siguen haciendo lo suyo.
      if (it.f?.as && behave(it) !== it.id) out.push({ id: it.id, own: p, it });
      if (behave(it) === 'l/golden-trinket') for (const q of st.seats) for (const g of st.P[q].items) if (g.gold && g !== it) out.push({ id: behave(g), own: p, it });
    }
    for (const c of P.curses) out.push({ id: c.id, own: p, card: c });
  }
  for (const { m } of allMons(st)) out.push({ id: m.id, own: null, m });
  for (const r of st.rooms) { const m = r[r.length - 1]; if (m) out.push({ id: m.id, own: null, m }); }
  return out;
}
/** Lo que suman las cartas en juego a un número. */
export function mod(st: State, k: Mod, x: any): number {
  let n = 0;
  for (const s of sources(st)) { const f = HOOK[s.id]?.mod?.[k]; if (f) n += f(st, s, x); }
  return n;
}
/** Red Proglottid: los que tienen huevos tienen +1 de ataque por huevo. */
export function redEggs(st: State) {
  return st.seats.reduce((a, q) => a + count(st.P[q], 't/red-proglottid'), 0) > 0 ? 1 : 0;
}
/** Las habitaciones en juego. */
export const roomsIn = (st: State): Mon[] => st.rooms.flatMap((r) => (r.length ? [r[r.length - 1]] : []));
export const hasRoom = (st: State, id: string) => roomsIn(st).some((r) => r.id === id);
