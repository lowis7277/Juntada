// Heavy is the Crown: acciones de los jugadores, reloj y lo que ve cada uno.
import type { PlayerId, Result } from '../../core/types';
import { CARD, targetsOf, type CardDef, type TargetSpec } from './cards';
import { play, resume } from './effects';
import {
  NEG_GIVE_MAX, ROUNDS, T_REACT, cardName, checkCrown, rollFor, create as createState, discardCard, doCobro, endTurn, isNoble, log, move,
  nextRound, nm, nobles, now, peek, push, removeFromHand, results, sealsDone, startAccuse, startTurn, bump,
  type Bet, type Debt, type Feud, type Mark, type Offer, type Peek, type Phase, type Seal, type State, type Step,
} from './engine';

export type { State } from './engine';
export { results };

export type Action =
  | { t: 'seal'; v: Seal }
  | { t: 'play'; uid: string; mode?: string; targets?: string[] }
  | { t: 'discard'; uid: string }
  | { t: 'knight'; uid: string; on: PlayerId }
  | { t: 'anytime'; uid: string }
  | { t: 'answer'; step: number; v: string }
  | { t: 'give'; to: PlayerId; amt: number }
  | { t: 'offer'; to: PlayerId; uids: string[] }
  | { t: 'accept'; offer: number; uids: string[] }
  | { t: 'reject'; offer: number }
  | { t: 'ready'; v: boolean }
  | { t: 'accuse'; target: PlayerId | null }
  | { t: 'feudPay'; i: number }
  | { t: 'freeDebt'; i: number }
  | { t: 'continue' }
  | { t: 'skipTurn' }
  | { t: 'skipPhase' };

/** Cartas que quedan delante del que las juega (apuestas, peleas, deudas). */
const STAYS = ['malaSangre', 'reflexion', 'explorador', 'endeudado'];

export function create(ids: PlayerId[], opts: { debug: boolean }): State { return createState(ids, opts); }

// ---------- validaciones ----------
/** Por qué no se puede jugar esta carta ahora (null = se puede). No mira si es tu turno. */
export function whyNot(st: State, p: PlayerId, def: CardDef): string | null {
  if (def.reaction) return 'Se usa cuando te atacan';
  if (def.knight) return 'Se pone boca abajo como caballero';
  if (def.anytime) return null;
  if (def.rounds && !def.rounds.includes(st.round)) return `Solo en ${def.rounds.length === 1 ? 'la ronda' : 'las rondas'} ${def.rounds.join(' y ')}`;
  if (def.id === 'derechoDivino' && st.gold[p] > 300) return 'Solo con 300 de oro o menos';
  if (def.id === 'icaro' && st.gold[p] < 100 * (nobles(st).length - 1)) return 'No te alcanza el oro para pagarle a todos';
  const modes = def.modes ? def.modes.map((m) => m.targets ?? []) : [def.targets ?? []];
  if (!modes.some((specs) => specs.every((s, i) => options(st, p, s, specs.slice(0, i)).length > 0))) return 'No hay a quién elegir';
  return null;
}

/** Opciones válidas para un objetivo, sin repetir los ya elegidos del mismo tipo. */
export function options(st: State, p: PlayerId, spec: TargetSpec, before: TargetSpec[] = [], chosen: string[] = []): string[] {
  let list: string[];
  if (spec.kind === 'noble') list = nobles(st).filter((x) => x !== p);
  else if (spec.kind === 'nobleAny') list = nobles(st);
  else if (spec.kind === 'player') list = st.players.filter((x) => x !== p);
  else list = st.knights.map((k) => k.card.uid);
  const sameKind = before.map((b, i) => (b.kind === spec.kind ? chosen[i] : null)).filter(Boolean);
  // Con un objetivo "noble" anterior, el segundo tiene que ser otro (Mala Sangre, Cizaña, etc.).
  if (before.some((b) => b.kind === spec.kind) && chosen.length === 0 && before.filter((b) => b.kind === spec.kind).length >= list.length) return [];
  return list.filter((x) => !sameKind.includes(x));
}

function validTargets(st: State, p: PlayerId, def: CardDef, mode: string | undefined, targets: string[]): boolean {
  if (def.modes && !def.modes.some((m) => m.k === mode)) return false;
  const specs = targetsOf(def, mode);
  if (targets.length !== specs.length) return false;
  return specs.every((s, i) => options(st, p, s, specs.slice(0, i), targets.slice(0, i)).includes(targets[i]));
}

const myTurn = (st: State, p: PlayerId) => st.phase === 'turns' && st.cur === p && st.playsLeft > 0 && !st.pending.length;

// ---------- pasos ----------
function complete(s: Step): boolean {
  const n = Object.keys(s.answers).length;
  if (s.kind === 'support') return s.who.filter((p) => s.answers[p] === 'si').length >= s.need || n >= s.who.length;
  return n >= s.who.length;
}

function finish(st: State) {
  const s = st.pending.shift(); if (!s) return;
  // Si alguien no tiró el dado a tiempo, la app tira por él.
  if (s.kind === 'roll') for (const p of s.who) if (!(p in s.answers)) s.answers[p] = String(rollFor(st, p, s.title));
  const c = s.ctx.card;
  if (c === '_endTurn') {
    const picked = (s.answers[s.who[0]] ?? '').split(',').filter(Boolean);
    const hand = st.hands[s.who[0]];
    const extra = hand.length - 8;
    const chosen = picked.length === extra ? picked : hand.slice(-extra).map((x) => x.uid);
    for (const u of chosen) { const card = removeFromHand(st, s.who[0], u); if (card) discardCard(st, card); }
    st.turnIdx++;
    startTurn(st);
    return;
  }
  if (c === '_accuse') { applyAccuse(st, s.ctx.t[0], s.answers[s.who[0]] === 'usar'); return; }
  resume(st, s);
}

function answer(st: State, p: PlayerId, id: number, v: string): boolean {
  const s = st.pending[0];
  if (!s || s.id !== id || !s.who.includes(p) || p in s.answers) return false;
  if (s.kind === 'discardDown') {
    const uids = v.split(',').filter(Boolean);
    const hand = st.hands[p].map((c) => c.uid);
    if (uids.length !== s.need || new Set(uids).size !== uids.length || !uids.every((u) => hand.includes(u))) return false;
  } else if (s.kind === 'pick') {
    if (!st.hands[s.owner!]?.some((c) => c.uid === v)) return false;
  } else if (!s.options.some((o) => o.k === v)) return false;
  // Tirar el dado: el número lo saca el anfitrión, no el celu del que tira.
  s.answers[p] = s.kind === 'roll' ? String(rollFor(st, p, s.title)) : v;
  if (complete(s)) finish(st);
  return true;
}

/** Después de cada cosa: revisa la corona y, si el turno se terminó, pasa al siguiente. */
function drain(st: State) {
  for (let guard = 0; guard < 40; guard++) {
    if (st.pending.length) return;
    checkCrown(st);
    if (st.pending.length) return;
    if (st.phase === 'turns' && st.cur && st.playsLeft <= 0) { endTurn(st); continue; }
    return;
  }
}

// ---------- acusación ----------
function applyAccuse(st: State, target: PlayerId, fake: boolean) {
  const seal = st.seals[target];
  if (!seal || !isNoble(st, target)) { doCobro(st); return; }
  const shown: Seal = fake ? (seal === 'leal' ? 'cons' : 'leal') : seal;
  if (fake) { const c = st.hands[target].find((x) => x.id === 'selloFalso'); if (c) { removeFromHand(st, target, c.uid); discardCard(st, c); } log(st, `${nm(st, target)} usó un Sello Falso.`); }
  st.accused = { pid: target, shown };
  if (shown === 'cons') { const x = move(st, target, st.king, 200); log(st, `⚖️ El rey acusó a ${nm(st, target)}: su sello dice Conspiración. Le paga ${x} al rey y no cobra esta ronda.`); }
  else { const x = move(st, st.king, target, 200); log(st, `⚖️ El rey acusó a ${nm(st, target)}, pero su sello dice Lealtad. El rey le paga ${x} por la ofensa.`); }
  doCobro(st);
}

// ---------- acciones ----------
export function act(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (st.done || !a) return false;
  const ok = doAct(st, p, a, ctx);
  if (ok) drain(st);
  return ok;
}

function doAct(st: State, p: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  switch (a.t) {
    case 'seal': {
      if (st.phase !== 'seals' || !isNoble(st, p) || (a.v !== 'leal' && a.v !== 'cons')) return false;
      st.seals[p] = a.v;
      if (nobles(st).every((x) => st.seals[x])) sealsDone(st);
      return true;
    }
    case 'play': {
      if (!myTurn(st, p)) return false;
      const c = st.hands[p].find((x) => x.uid === a.uid); if (!c) return false;
      const def = CARD[c.id]; if (whyNot(st, p, def) || def.anytime) return false;
      const targets = a.targets ?? [];
      if (!validTargets(st, p, def, a.mode, targets)) return false;
      removeFromHand(st, p, c.uid);
      st.playsLeft--;
      if (!STAYS.includes(c.id)) discardCard(st, c);
      const on = targets.filter((x) => st.players.includes(x)).map((x) => nm(st, x));
      log(st, `${nm(st, p)} juega ${def.name}${on.length ? ' → ' + on.join(' y ') : ''}.`);
      st.lastPlay = { n: (st.lastPlay?.n ?? 0) + 1, by: p, card: c.id, t: targets.filter((x) => st.players.includes(x)) };
      bump(st, 'play', p);
      play(st, { card: c.id, uid: c.uid, by: p, t: targets, mode: a.mode, stage: 'main', data: { card: c } });
      return true;
    }
    case 'discard': {
      if (!myTurn(st, p)) return false;
      const c = removeFromHand(st, p, a.uid); if (!c) return false;
      discardCard(st, c); st.playsLeft--;
      log(st, `${nm(st, p)} descarta una carta.`);
      return true;
    }
    case 'knight': {
      const c = st.hands[p].find((x) => x.uid === a.uid);
      // Solo el rey pone caballeros (de verdad o de farol), en cualquier momento y sin gastar jugada.
      if (!c || c.id === 'bombaReal' || !st.players.includes(a.on) || p !== st.king) return false;
      if (!['turns', 'negotiation', 'accuse'].includes(st.phase)) return false;
      removeFromHand(st, p, c.uid);
      st.knights.push({ card: c, on: a.on, by: p });
      st.lastPlay = { n: (st.lastPlay?.n ?? 0) + 1, by: p, card: null, t: [a.on] };
      log(st, `🛡️ ${nm(st, p)} pone un caballero boca abajo delante de ${a.on === p ? 'sí mismo' : nm(st, a.on)}.`);
      return true;
    }
    case 'anytime': {
      if (!['turns', 'negotiation', 'accuse'].includes(st.phase) || !isNoble(st, p) || !st.seals[p]) return false;
      const c = st.hands[p].find((x) => x.uid === a.uid);
      if (!c || !CARD[c.id].anytime) return false;
      removeFromHand(st, p, c.uid); discardCard(st, c);
      st.seals[p] = st.seals[p] === 'leal' ? 'cons' : 'leal';
      peek(st, p, 'Doble Agente', [`Tu sello ahora es ${st.seals[p] === 'leal' ? 'Lealtad' : 'Conspiración'}.`]);
      log(st, `🎭 ${nm(st, p)} jugó un Doble Agente.`);
      return true;
    }
    case 'answer': return answer(st, p, a.step, String(a.v));
    case 'give': {
      if (st.phase !== 'negotiation' || !st.neg || !st.players.includes(a.to) || a.to === p) return false;
      const amt = Math.floor(Number(a.amt));
      const given = st.neg.given[p] ?? 0;
      if (!(amt > 0) || amt > st.gold[p] || given + amt > NEG_GIVE_MAX) return false;
      st.neg.given[p] = given + amt;
      move(st, p, a.to, amt);
      log(st, `💰 ${nm(st, p)} le pasa ${amt} a ${nm(st, a.to)}.`);
      return true;
    }
    case 'offer': {
      if (st.phase !== 'negotiation' || !st.neg || !isNoble(st, p) || !isNoble(st, a.to) || a.to === p) return false;
      const uids = [...new Set(a.uids ?? [])];
      if (!uids.length || !uids.every((u) => st.hands[p].some((c) => c.uid === u))) return false;
      const id = (st.neg.offers.reduce((m, o) => Math.max(m, o.id), 0)) + 1;
      st.neg.offers = st.neg.offers.filter((o) => !(o.from === p && o.to === a.to));
      st.neg.offers.push({ id, from: p, to: a.to, uids });
      log(st, `🤝 ${nm(st, p)} le ofrece a ${nm(st, a.to)} cambiar ${uids.length} ${uids.length === 1 ? 'carta' : 'cartas'}.`);
      return true;
    }
    case 'accept': {
      if (st.phase !== 'negotiation' || !st.neg) return false;
      const o = st.neg.offers.find((x) => x.id === a.offer);
      if (!o || o.to !== p) return false;
      const mine = [...new Set(a.uids ?? [])];
      if (mine.length !== o.uids.length || !mine.every((u) => st.hands[p].some((c) => c.uid === u)) || !o.uids.every((u) => st.hands[o.from].some((c) => c.uid === u))) return false;
      const theirs = o.uids.map((u) => removeFromHand(st, o.from, u)!);
      const ours = mine.map((u) => removeFromHand(st, p, u)!);
      st.hands[p].push(...theirs); st.hands[o.from].push(...ours);
      const moved = new Set([...o.uids, ...mine]);
      st.neg.offers = st.neg.offers.filter((x) => x.id !== o.id && !x.uids.some((u) => moved.has(u)));
      log(st, `🤝 ${nm(st, o.from)} y ${nm(st, p)} cambiaron ${mine.length} ${mine.length === 1 ? 'carta' : 'cartas'}.`);
      return true;
    }
    case 'reject': {
      if (!st.neg) return false;
      const o = st.neg.offers.find((x) => x.id === a.offer);
      if (!o || (o.to !== p && o.from !== p)) return false;
      st.neg.offers = st.neg.offers.filter((x) => x.id !== o.id);
      return true;
    }
    case 'ready': {
      if (st.phase !== 'negotiation' || !st.neg) return false;
      st.neg.ready[p] = !!a.v;
      if (st.players.every((x) => st.neg!.ready[x])) startAccuse(st);
      return true;
    }
    case 'accuse': {
      if (st.phase !== 'accuse' || p !== st.king || st.pending.length) return false;
      if (a.target === null) { log(st, `${nm(st, p)} no acusa a nadie.`); doCobro(st); return true; }
      if (!isNoble(st, a.target) || !st.seals[a.target]) return false;
      if (st.hands[a.target].some((c) => c.id === 'selloFalso')) {
        push(st, { kind: 'react', who: [a.target], ms: T_REACT, title: 'Acusación', text: `El rey te acusa. ¿Usás un Sello Falso? Va a ver el sello contrario al tuyo.`, options: [{ k: 'usar', label: 'Usar Sello Falso' }, { k: 'pass', label: 'No' }], ctx: { card: '_accuse', uid: '', by: p, t: [a.target], stage: 'main', data: {} } });
        return true;
      }
      applyAccuse(st, a.target, false);
      return true;
    }
    case 'feudPay': {
      const f: Feud | undefined = st.feuds[a.i];
      if (!f || (p !== f.a && p !== f.b) || st.gold[p] < 200) return false;
      const other = p === f.a ? f.b : f.a;
      move(st, p, other, 200);
      st.feuds.splice(a.i, 1); discardCard(st, f.card);
      log(st, `${nm(st, p)} le paga 200 a ${nm(st, other)}: se termina la Mala Sangre.`);
      return true;
    }
    case 'freeDebt': {
      const d: Debt | undefined = st.debts[a.i];
      if (!d || p === d.creditor || st.gold[p] < 200) return false;
      move(st, p, d.creditor, 200);
      st.debts.splice(a.i, 1); discardCard(st, d.card);
      log(st, `${nm(st, p)} le paga 200 a ${nm(st, d.creditor)} y libera a ${nm(st, d.debtor)} de su deuda.`);
      return true;
    }
    case 'continue': {
      if (st.phase !== 'cobro' || (p !== st.king && !ctx.isHost)) return false;
      nextRound(st);
      return true;
    }
    case 'skipTurn': {
      if (!ctx.isHost || st.phase !== 'turns' || !st.cur) return false;
      log(st, `El anfitrión saltea el turno de ${nm(st, st.cur)}.`);
      st.pending = []; st.playsLeft = 0;
      return true;
    }
    case 'skipPhase': {
      if (!ctx.isHost || !st.debug) return false;
      st.deadline = 0;
      return tick(st, now());
    }
  }
  return false;
}

// ---------- reloj ----------
export function tick(st: State, t: number): boolean {
  if (st.done) return false;
  const head = st.pending[0];
  if (head) {
    if (t < head.deadline) return false;
    finish(st); drain(st);
    return true;
  }
  if (t < st.deadline) return false;
  if (st.phase === 'seals') sealsDone(st);
  else if (st.phase === 'negotiation') startAccuse(st);
  else if (st.phase === 'accuse') { log(st, `${nm(st, st.king)} no acusa a nadie.`); doCobro(st); }
  else if (st.phase === 'cobro') nextRound(st);
  else return false;
  drain(st);
  return true;
}

// ---------- vistas ----------
export interface StepView {
  id: number; kind: Step['kind']; title: string; text: string; who: PlayerId[]; deadline: number;
  mine: boolean; answered: boolean; options: { k: string; label: string }[];
  answers: Record<PlayerId, string> | null; need: number;
  cards: { uid: string; id: string }[] | null;
  /** Tiradas en grupos (las parejas de la Peste Negra): públicas, para que se vea con quién quedó cada uno. */
  groups: PlayerId[][] | null;
}

export interface View {
  now: number; round: number; rounds: number; dir: 1 | -1; phase: Phase; deadline: number; done: boolean;
  king: PlayerId; seats: PlayerId[]; cur: PlayerId | null; playsLeft: number;
  players: { id: PlayerId; gold: number; king: boolean; hand: number; knights: { uid: string; by: PlayerId }[]; status: string[]; sealed: boolean; ready: boolean }[];
  me: { gold: number; seal: Seal | null; hand: { uid: string; id: string; why: string | null }[]; givenLeft: number; isNoble: boolean };
  feuds: { owner: PlayerId; a: PlayerId; b: PlayerId }[];
  debts: { creditor: PlayerId; debtor: PlayerId }[];
  bets: Pick<Bet, 'owner' | 'kind' | 'who' | 'round'>[];
  marks: Pick<Mark, 'kind' | 'pid' | 'amount'>[];
  flags: State['flags'];
  steps: StepView[];
  offers: (Offer & { cards: string[] | null })[];
  cobro: State['cobro'];
  accused: State['accused'];
  log: State['log'];
  peeks: Peek[];
  final: Result[] | null;
  ev: State['ev'];
  rolls: State['rolls'];
  report: State['report'];
  lastPlay: State['lastPlay'];
}

export function view(st: State, p: PlayerId): View {
  const neg = st.neg;
  return {
    now: now(), round: st.round, rounds: ROUNDS, dir: st.dir, phase: st.phase, deadline: st.deadline, done: st.done,
    king: st.king, seats: st.seats, cur: st.cur, playsLeft: st.playsLeft,
    players: st.seats.map((id) => ({
      id, gold: st.gold[id], king: id === st.king, hand: st.hands[id].length,
      knights: st.knights.filter((k) => k.on === id).map((k) => ({ uid: k.card.uid, by: k.by })),
      status: st.statuses.filter((s) => s.pid === id).map((s) => s.kind),
      sealed: !!st.seals[id], ready: !!neg?.ready[id],
    })),
    me: {
      gold: st.gold[p], seal: st.seals[p] ?? null, isNoble: isNoble(st, p),
      hand: st.hands[p].map((c) => ({ uid: c.uid, id: c.id, why: whyNot(st, p, CARD[c.id]) })),
      givenLeft: NEG_GIVE_MAX - (neg?.given[p] ?? 0),
    },
    feuds: st.feuds.map(({ owner, a, b }) => ({ owner, a, b })),
    debts: st.debts.map(({ creditor, debtor }) => ({ creditor, debtor })),
    bets: st.bets.map(({ owner, kind, who, round }) => ({ owner, kind, who, round })),
    marks: st.marks.map(({ kind, pid, amount }) => ({ kind, pid, amount })),
    flags: st.flags,
    steps: st.pending.map((s, i) => {
      const mine = i === 0 && s.who.includes(p) && !(p in s.answers);
      const picker = (s.kind === 'pick' || s.kind === 'discardDown') && s.who.includes(p);
      return {
        id: s.id, kind: s.kind, title: s.title, text: s.text, who: s.who, deadline: s.deadline, need: s.need,
        mine, answered: p in s.answers, options: mine && !picker ? s.options : [],
        answers: s.open ? s.answers : null,
        cards: picker && mine ? st.hands[s.owner ?? p].map((c) => ({ uid: c.uid, id: c.id })) : null,
        groups: s.kind === 'roll' && Array.isArray(s.ctx.data?.pairs) ? (s.ctx.data.pairs as PlayerId[][]) : null,
      };
    }),
    offers: (neg?.offers ?? []).filter((o) => o.from === p || o.to === p).map((o) => ({ ...o, cards: o.uids.map((u) => st.hands[o.from].find((c) => c.uid === u)?.id ?? '?') })),
    cobro: st.cobro, accused: st.accused,
    log: st.log.slice(-14),
    peeks: st.priv[p] ?? [],
    final: st.done ? results(st) : null,
    ev: st.ev,
    rolls: st.rolls,
    report: st.report,
    lastPlay: st.lastPlay,
  };
}

/** Para la barra del modo prueba: quién es rey y qué sello tiene cada uno. */
export function debugInfo(st: State) {
  const labels: Record<PlayerId, string> = {};
  for (const p of st.players) labels[p] = p === st.king ? '👑' : st.seals[p] === 'cons' ? 'conspira' : st.seals[p] === 'leal' ? 'leal' : '';
  return { labels };
}

export { cardName, nm };
