// Deep Regrets: la cola de trabajos. Corre el día (refresco, salvavidas, declaración, turnos),
// la pesca paso a paso y cada habilidad de las cartas. Cuando alguien tiene que elegir, la cola
// se frena con una pregunta (Ask) y sigue cuando llega la respuesta.
import type { PlayerId } from '../../core/types';
import { DAYS, DIE_NAME, FACES, REGRET_NAMES, opsText, type Op, type Who } from './cards';
import {
  addRolled, bottom, bump, discardRegret, discardTop, drawCard, equipped, extraRegrets, finalScores, findSea, fishDef,
  hasSpecial, itemDef, know, log, maxDice, maxFace, neighbor, nextFace, nm, note, order, rint, roll, rshuffle, seaEmpty,
  shoalCol, shoalDepth, shoalIdx, shoalName, takeRegret, toGrave, rand, canPay as canPayCost, costOf, isFree as isFreeCost, spend as spendDice, type Cost,
  type Ask, type Card, type Die, type Internal, type Job, type Opt, type Reg, type State,
} from './engine';

// ---------- armado de trabajos y preguntas ----------
export const sys = (k: string, p: PlayerId, d: Record<string, any> = {}, x: Partial<Job> = {}): Job => ({ op: { k: `$${k}` } as Internal, p, d, ...x });
const J = (op: Op, p: PlayerId, x: Partial<Job> = {}): Job => ({ op, p, ...x });
/** Los trabajos nuevos van antes que el resto de la cola. */
export function push(st: State, jobs: Job[]) { st.queue.unshift(...jobs); }

type AskIn = Omit<Ask, 'id' | 'pid'>;
/** Frena el trabajo con una pregunta para su jugador. */
function ask(st: State, job: Job, a: AskIn) {
  const id = ++st.seq;
  st.asks.push({ ...a, id, pid: job.p });
  job.d = { ...(job.d ?? {}), ask: id };
  st.queue.unshift(job);
}

export const dieOpt = (d: Die): Opt => ({ k: d.id, label: String(d.v), sub: DIE_NAME[d.kind], kind: 'die', die: { ...d } });
const regOpt = (r: Reg): Opt => ({ k: r.uid, label: String(r.v), sub: REGRET_NAMES[r.v], kind: 'reg', reg: r.v });
const playerOpt = (q: PlayerId): Opt => ({ k: q, label: nm(q), kind: 'player', pid: q });
const shoalOpt = (s: number): Opt => ({ k: String(s), label: shoalName(s), kind: 'shoal', shoal: s });
const fishOpt = (c: Card): Opt => ({ k: c.uid, label: fishDef(c).name, kind: 'fish', fish: c.id });
const itemOpt = (c: Card): Opt => ({ k: c.uid, label: itemDef(c).name, kind: 'item', item: c.id });
const textOpt = (k: string, label: string, sub?: string): Opt => ({ k, label, sub, kind: 'text' });
const YESNO = [textOpt('yes', 'Sí'), textOpt('no', 'No')];

/** Jugadores a los que les toca una operación, en orden de turno desde el primero. */
function players(st: State, who: Who | undefined, p: PlayerId): PlayerId[] {
  if (who === 'all') return order(st);
  if (who === 'others') return order(st).filter((q) => q !== p);
  if (who === 'allSea') return order(st).filter((q) => st.P[q].loc === 'sea');
  return [p];
}
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// ---------- Remordimientos, cachivaches, plata ----------
export function drawRegrets(st: State, p: PlayerId, n: number) {
  if (n <= 0) return;
  const total = n + extraRegrets(st.P[p]);
  const steals: Job[] = [];
  let got = 0;
  for (let i = 0; i < total; i++) {
    const r = takeRegret(st);
    if (r) { st.P[p].regrets.push(r); got++; } else steals.push(sys('steal', p));
  }
  if (got) log(st, `${nm(p)} roba ${plural(got, 'remordimiento', 'remordimientos')}.`);
  bump(st, 'regret', p);
  if (steals.length) push(st, steals);
}
export function drawDinks(st: State, p: PlayerId) {
  const n = hasSpecial(st.P[p], 'centerpin') ? 3 : 1;
  let got = 0;
  for (let i = 0; i < n; i++) { const c = drawCard(st, 'dink'); if (c) { st.P[p].dinks.push(c); got++; } }
  if (got) log(st, `${nm(p)} roba ${plural(got, 'cachivache', 'cachivaches')}.`);
}
export function addBucks(st: State, p: PlayerId, n: number) {
  const P = st.P[p];
  P.bucks = Math.min(10, P.bucks + n);
}
function randomDiscard(st: State, p: PlayerId, n: number) {
  const P = st.P[p];
  let k = 0;
  for (; k < n && P.regrets.length; k++) discardRegret(st, p, P.regrets[rint(P.regrets.length)].uid);
  if (k) { log(st, `${nm(p)} descarta ${plural(k, 'remordimiento', 'remordimientos')} al azar.`); bump(st, 'unregret', p); }
}

// ---------- el Mar ----------
/** Saca un pez del lugar donde esté (Mar, mano, a la vista). */
export function takeFish(st: State, uid: string): Card | null {
  const at = findSea(st, uid);
  if (at) {
    const [c] = st.sea[at.s].splice(at.i, 1);
    if (st.hook?.uid === uid) st.hook = null;
    return { uid: c.uid, id: c.id };
  }
  for (const p of st.seats) {
    const P = st.P[p];
    for (const list of [P.hand, P.shown]) {
      const i = list.findIndex((c) => c.uid === uid);
      if (i >= 0) return list.splice(i, 1)[0];
    }
  }
  return null;
}
/** Sobrepesca: el que vacía un cardumen roba un remordimiento. */
function overfish(st: State, p: PlayerId, s: number) {
  if (st.sea[s].length) return;
  log(st, `Sobrepesca: el cardumen ${shoalName(s)} quedó vacío.`);
  drawRegrets(st, p, 1);
}
/** Revela el pez de arriba del cardumen s (si está boca abajo) y encola sus habilidades. */
function revealTop(st: State, p: PlayerId, s: number, cast: boolean) {
  const sc = st.sea[s][0];
  if (!sc || sc.up) return;
  sc.up = true;
  if (cast && st.hook) st.hook.fresh = true;
  const def = fishDef(sc);
  log(st, `${nm(p)} revela ${def.name} (${shoalName(s)}).`, { fish: sc.id, who: p, why: def.size === null ? 'Es un evento: no se pesca, pasa lo que dice la carta.' : undefined });
  bump(st, 'reveal', p);
  const has = !!def.reveal?.length || def.revealDiff !== undefined;
  if (!has) return;
  if (hasSpecial(st.P[p], 'rodDead')) push(st, [sys('dead', p, { s, uid: sc.uid }, { cast })]);
  else revealOps(st, p, s, sc.uid, cast);
}
function revealOps(st: State, p: PlayerId, s: number, uid: string, cast: boolean) {
  const at = findSea(st, uid);
  if (!at) return;
  const sc = st.sea[at.s][at.i];
  const def = fishDef(sc);
  if (def.revealDiff !== undefined) sc.rd = { v: def.revealDiff, turn: st.turnNo };
  push(st, (def.reveal ?? []).map((op) => J(op, p, { fish: uid, s, cast, src: def.name })));
}
/** Tops boca abajo, para espiar o revelar. */
const hiddenTops = (st: State) => st.sea.map((_, s) => s).filter((s) => st.sea[s][0] && !st.sea[s][0].up);
export function peekShoals(st: State, p: PlayerId, list: number[]) {
  for (const s of list) {
    const c = st.sea[s][0];
    if (!c || c.up) continue;
    know(st, p, c.uid);
    note(st, p, `${shoalName(s)}: ${fishDef(c).name}`, c.id);
  }
  if (list.length) log(st, `${nm(p)} espía ${plural(list.length, 'pez', 'peces')}.`);
  bump(st, 'peek', p);
}

// ---------- fin ----------
export function endGame(st: State, reason: 'week' | 'empty') {
  st.final = finalScores(st, reason);
  st.phase = 'done';
  st.queue = [];
  st.asks = [];
  st.mus = {};
  st.cur = null;
  st.hook = null;
  log(st, reason === 'empty' ? 'El Mar quedó vacío: termina la partida.' : 'Termina la semana.');
  bump(st, 'end');
}

// ---------- Refresco (en paralelo) ----------
function musAsk(st: State, p: PlayerId, mus: 'roll' | 'keep', a: Omit<AskIn, 'mus'>) {
  st.asks = st.asks.filter((x) => !(x.mus && x.pid === p));
  st.asks.push({ ...a, mus, id: ++st.seq, pid: p });
}
export function startMuster(st: State, p: PlayerId) {
  const P = st.P[p];
  // Cada uno tira sus dados: la pregunta espera a que toque "Tirar".
  st.mus[p] = 'pick';
  musAsk(st, p, 'roll', {
    title: 'Refresco',
    text: P.fresh.length ? 'Tirá tus dados gastados. Si querés, marcá también dados frescos para volver a tirarlos.' : 'Tirá tus dados.',
    opts: P.fresh.map(dieOpt), min: 0, max: P.fresh.length, pub: `${nm(p)} está tirando sus dados`,
  });
}
function rollMuster(st: State, p: PlayerId, ids: string[]) {
  const P = st.P[p];
  const rolled = P.spent.splice(0).concat(P.fresh.filter((d) => ids.includes(d.id)));
  rolled.forEach(roll);
  bump(st, 'roll', p);
  const all = P.fresh.filter((d) => !ids.includes(d.id)).concat(rolled);
  P.fresh = all;
  const max = maxDice(st, p);
  if (all.length <= max) { delete st.mus[p]; return; }
  st.mus[p] = 'keep';
  musAsk(st, p, 'keep', {
    title: 'Refresco', text: `Elegí los ${max} dados que quedan frescos. El resto va a gastados.`,
    opts: all.map(dieOpt), min: max, max, pub: `${nm(p)} está eligiendo sus dados`,
  });
}
export function answerMuster(st: State, a: Ask, pick: string[]) {
  const p = a.pid;
  st.asks = st.asks.filter((x) => x.id !== a.id);
  if (st.mus[p] === 'pick') { rollMuster(st, p, pick); return; }
  const P = st.P[p];
  P.spent.push(...P.fresh.filter((d) => !pick.includes(d.id)));
  P.fresh = P.fresh.filter((d) => pick.includes(d.id));
  delete st.mus[p];
}

// ---------- el día ----------
export function dayJobs(st: State, first: boolean): Job[] {
  const jobs: Job[] = [sys('musterAll', st.seats[0]), sys('wait', st.seats[0]), sys('ring', st.seats[0])];
  if (!first) for (const p of order(st)) jobs.push(sys('declare', p));
  jobs.push(sys('firstTurn', st.seats[0]));
  return jobs;
}
export function arrivalJobs(p: PlayerId): Job[] {
  return [sys('muster', p), sys('wait', p), sys('wormsUp', p), sys('optDiscard', p)];
}
function startTurn(st: State, p: PlayerId) {
  st.cur = p;
  st.acted = false;
  st.skull = false;
  st.again = false;
  st.hook = null;
  st.turnNo++;
  if (st.plug) {
    const s = st.sea.findIndex((sh) => sh.length > 0);
    if (s >= 0) {
      const c = discardTop(st, s);
      if (c) log(st, `El Tapón se lleva ${fishDef(c).name} (${shoalName(s)}).`, { fish: c.id, why: 'Al empezar cada turno, El Tapón descarta el primer pez del Mar.' });
    }
    if (seaEmpty(st)) { endGame(st, 'empty'); return; }
  }
  bump(st, 'turn', p);
}
/** Después del turno de cur: el siguiente que no pasó, con premios para los salteados. */
function advance(st: State) {
  st.hook = null;
  if (seaEmpty(st)) { endGame(st, 'empty'); return; }
  const cur = st.cur!;
  const active = st.seats.filter((q) => !st.P[q].passed);
  if (!active.length) { push(st, [sys('dayEnd', cur)]); return; }
  if (st.extra !== null) {
    if (!st.P[cur].passed) st.extra--;
    if (st.extra <= 0) { push(st, [sys('dayEnd', cur)]); return; }
  } else if (active.length === 1 && st.seats.length > 1) {
    st.extra = 2;
    log(st, `Solo queda ${nm(active[0])}: le quedan 2 turnos.`);
  }
  const i = st.seats.indexOf(cur), n = st.seats.length;
  const jobs: Job[] = [];
  for (let j = 1; j <= n; j++) {
    const q = st.seats[(i + j) % n];
    if (st.P[q].passed) jobs.push(sys('reward', q));
    else { jobs.push(sys('turn', q)); break; }
  }
  push(st, jobs);
}
function dayStart(st: State) {
  st.day++;
  st.first = (st.first + 1) % st.seats.length;
  st.extra = null;
  st.hook = null;
  for (let s = 0; s < 9; s++) {
    const up = st.sea[s].filter((c) => c.up);
    for (const c of up) toGrave(st, c);
    st.sea[s] = st.sea[s].filter((c) => !c.up);
  }
  for (const p of st.seats) {
    const P = st.P[p];
    P.passed = false;
    P.shops = [];
    P.caught = 0;
    P.reelUsed = false;
    if (P.loc === 'sea' && P.depth > 1) P.depth = (P.depth - 1) as 1 | 2;
  }
  const name = DAYS[st.day - 1];
  if (st.day === 3 || st.day === 5) { for (const p of st.seats) st.P[p].worms = true; log(st, `${name}: todos dan vuelta su lata de lombrices.`); }
  else if (st.day === 4) { for (const p of st.seats) addBucks(st, p, 2); log(st, `${name}, día de pago: todos ganan 2 $.`); }
  else if (st.day === 6) {
    for (const p of order(st)) {
      const kind = (['orange', 'green', 'teal'] as const).find((k) => st.bag.some((d) => d.kind === k));
      if (!kind) break;
      const i = st.bag.findIndex((d) => d.kind === kind);
      st.P[p].spent.push(st.bag.splice(i, 1)[0]);
    }
    log(st, `${name}: todos reciben un dado de equipo.`);
  } else log(st, `Empieza el ${name}.`);
  bump(st, 'day');
}

// ---------- intérprete ----------
/** Corre la cola hasta que haga falta una respuesta. */
export function run(st: State) {
  let guard = 0;
  while (st.queue.length && st.phase !== 'done' && guard++ < 10000) {
    if (st.asks.some((a) => !a.mus)) return;
    const job = st.queue[0];
    if (job.op.k === '$wait' && Object.keys(st.mus).length) return;
    st.queue.shift();
    st.src = job.src ?? null;
    step(st, job);
    st.src = null;
  }
}

function step(st: State, job: Job) {
  const op = job.op;
  // Operaciones para varios jugadores: una por jugador, en orden de turno.
  const who = (op as { who?: Who }).who;
  if (!op.k.startsWith('$') && who && who !== 'me') {
    push(st, players(st, who, job.p).map((q) => J({ ...op, who: undefined } as Op, q, { fish: job.fish, s: job.s, cast: job.cast, src: job.src })));
    return;
  }
  if (op.k.startsWith('$')) sysStep(st, job, op.k.slice(1));
  else opStep(st, job, op as Op);
}

// ---------- pasos internos ----------
function sysStep(st: State, job: Job, k: string) {
  const p = job.p, P = st.P[p], d = job.d ?? {}, ans = job.ans;
  switch (k) {
    case 'wait': return;
    case 'musterAll':
      st.phase = 'muster';
      for (const q of st.seats) startMuster(st, q);
      return;
    case 'muster': startMuster(st, p); return;
    case 'ring': {
      st.phase = 'ring';
      const ord = order(st);
      const giver = ord.reduce((a, q) => (sum(st.P[q].fresh) > sum(st.P[a].fresh) ? q : a), ord[0]);
      const others = ord.filter((q) => q !== giver);
      if (!others.length) { st.ring = giver; return; }
      const job2 = { ...job, p: giver };
      if (!ans) {
        if (others.length === 1) { giveRing(st, giver, others[0]); return; }
        ask(st, job2, { title: 'Salvavidas', text: 'Tenés la mayor suma de dados frescos: dale el salvavidas a otro jugador.', opts: others.map(playerOpt), min: 1, max: 1, pub: `${nm(giver)} está dando el salvavidas` });
        return;
      }
      giveRing(st, giver, ans[0]);
      return;
    }
    case 'declare': {
      st.phase = 'declare';
      if (!ans) {
        ask(st, job, {
          title: `${DAYS[st.day - 1]}: ¿adónde vas?`, opts: [textOpt('sea', 'Al Mar', P.loc === 'port' ? 'Volvés a la profundidad I' : `Seguís en la profundidad ${P.depth}`), textOpt('port', 'Al Puerto', 'Vender, montar y comprar')],
          min: 1, max: 1, pub: `${nm(p)} está eligiendo adónde ir`,
        });
        return;
      }
      const jobs: Job[] = [];
      if (ans[0] === 'port') {
        log(st, `${nm(p)} va al Puerto.`);
        if (P.loc !== 'port') { P.loc = 'port'; jobs.push(...arrivalJobs(p)); }
      } else {
        if (P.loc === 'port') { P.loc = 'sea'; P.depth = 1; }
        log(st, `${nm(p)} sale al Mar.`);
      }
      jobs.push(sys('equip', p, { kind: 'rod' }), sys('equip', p, { kind: 'reel' }));
      push(st, jobs);
      return;
    }
    case 'equip': {
      const kind = d.kind as 'rod' | 'reel';
      const own = P.items.filter((c) => itemDef(c).kind === kind);
      if (!own.length) return;
      if (!ans) {
        ask(st, job, { title: kind === 'rod' ? 'Equipá una caña' : 'Equipá un reel', opts: [...own.map(itemOpt), textOpt('none', 'Ninguno')], min: 1, max: 1, pub: `${nm(p)} se está equipando` });
        return;
      }
      const uid = ans[0] === 'none' ? null : ans[0];
      if (kind === 'rod') P.rod = uid; else P.reel = uid;
      return;
    }
    case 'wormsUp': P.worms = true; return;
    case 'optDiscard': {
      if (!P.regrets.length) return;
      if (!ans) {
        ask(st, job, { title: 'Llegaste al Puerto', text: 'Podés descartar un remordimiento.', opts: P.regrets.map(regOpt), min: 0, max: 1, pub: `${nm(p)} está llegando al Puerto` });
        return;
      }
      if (ans[0]) { discardRegret(st, p, ans[0]); log(st, `${nm(p)} descarta un remordimiento.`); bump(st, 'unregret', p); }
      return;
    }
    case 'firstTurn': {
      st.phase = 'act';
      const q = order(st).find((x) => !st.P[x].passed)!;
      startTurn(st, q);
      return;
    }
    case 'turn': startTurn(st, p); return;
    case 'afterTurn': advance(st); return;
    case 'dayEnd':
      if (st.day >= 6) endGame(st, 'week');
      else { dayStart(st); push(st, dayJobs(st, false)); }
      return;
    case 'reward': {
      const opts: Opt[] = [];
      if (st.decks.dink.length) opts.push(textOpt('dink', hasSpecial(P, 'centerpin') ? 'Robar 3 cachivaches' : 'Robar un cachivache'));
      if (P.regrets.length) opts.push(textOpt('reg', 'Descartar un remordimiento al azar'));
      if (!opts.length) return;
      if (!ans) {
        if (opts.length === 1) { job.ans = [opts[0].k]; sysStep(st, job, k); return; }
        ask(st, job, { title: 'Premio por pasar', opts, min: 1, max: 1, pub: `${nm(p)} está eligiendo su premio por pasar` });
        return;
      }
      if (ans[0] === 'dink') drawDinks(st, p); else randomDiscard(st, p, 1);
      return;
    }
    case 'steal': {
      const from = st.seats.filter((q) => q !== p && st.P[q].regrets.length);
      if (!from.length) return;
      if (!ans) {
        ask(st, job, { title: 'No quedan remordimientos', text: 'Elegí a quién le sacás uno al azar.', opts: from.map(playerOpt), min: 1, max: 1, pub: `${nm(p)} elige a quién sacarle un remordimiento` });
        return;
      }
      const Q = st.P[ans[0]];
      const [r] = Q.regrets.splice(rint(Q.regrets.length), 1);
      P.regrets.push(r);
      log(st, `${nm(p)} le saca un remordimiento a ${nm(ans[0])}.`);
      return;
    }
    // ----- pesca -----
    case 'rodDeep': {
      const s = d.s as number;
      const top = st.sea[s].slice(0, d.n as number);
      if (top.length < 2 || top[0].up) { top.forEach((c) => know(st, p, c.uid)); return; }
      top.forEach((c) => know(st, p, c.uid));
      if (!ans) {
        ask(st, job, { title: 'Ordená los peces', text: 'Tocá en el orden en que quedan, de arriba hacia abajo.', opts: top.map(fishOpt), min: top.length, max: top.length, ordered: true, pub: `${nm(p)} está mirando el cardumen ${shoalName(s)}` });
        return;
      }
      const sorted = ans.map((uid) => top.find((c) => c.uid === uid)!);
      st.sea[s].splice(0, top.length, ...sorted);
      log(st, `${nm(p)} mira y ordena ${plural(top.length, 'pez', 'peces')} de ${shoalName(s)}.`);
      return;
    }
    case 'rodInf': {
      if (!P.dinks.length || (st.sea[d.s][0]?.up ?? true)) return;
      if (!ans) {
        ask(st, job, { title: 'Caña del infinito', text: '¿Descartás un cachivache para mirar los 3 peces de arriba y ordenarlos?', opts: [...P.dinks.map(itemOpt), textOpt('no', 'No')], min: 1, max: 1, pub: `${nm(p)} está lanzando` });
        return;
      }
      if (ans[0] === 'no') return;
      const c = P.dinks.find((x) => x.uid === ans[0]);
      if (!c) return;
      P.dinks = P.dinks.filter((x) => x !== c);
      bottom(st, c);
      push(st, [sys('rodDeep', p, { s: d.s, n: 3 })]);
      return;
    }
    case 'fixHook': fixHook(st, d.s); return;
    case 'reveal': revealTop(st, p, d.s, !!job.cast); return;
    case 'dead': {
      const at = findSea(st, d.uid);
      if (!at) return;
      const def = fishDef(st.sea[at.s][at.i]);
      if (!ans) {
        ask(st, job, { title: 'Caña de los muertos', text: `¿Activás "al revelar" de ${def.name}?`, show: [def.id], opts: YESNO, min: 1, max: 1, pub: `${nm(p)} está decidiendo` });
        return;
      }
      if (ans[0] === 'yes') { revealOps(st, p, at.s, d.uid, !!job.cast); return; }
      if (def.diff === null) {
        const c = takeFish(st, d.uid);
        if (c) { toGrave(st, c); log(st, `${def.name} se descarta.`); }
      }
      return;
    }
    case 'hooked': {
      const h = st.hook;
      if (h && st.sea[h.s][0]?.uid === h.uid) return; // espera: pagar, cachivache o atrapar gratis
      st.hook = null;
      if (st.again) { st.again = false; st.acted = false; return; }
      push(st, [sys('afterTurn', p)]);
      return;
    }
    case 'land': {
      const h = st.hook;
      if (!h) return;
      const sc = st.sea[h.s][0];
      if (!sc || sc.uid !== h.uid) return;
      st.sea[h.s].shift();
      st.hook = null;
      const c: Card = { uid: sc.uid, id: sc.id };
      P.hand.push(c);
      P.caught++;
      log(st, `${nm(p)} atrapa ${fishDef(c).name}.`, { fish: c.id, who: p, why: fishDef(c).foul ? 'Es un pez maldito: vale más con locura, pero venderlo da remordimientos.' : undefined });
      bump(st, 'catch', p);
      overfish(st, p, h.s);
      push(st, [...(fishDef(c).catch ?? []).map((op) => J(op, p, { fish: c.uid, s: h.s, src: fishDef(c).name })), sys('afterTurn', p)]);
      return;
    }
    case 'wormsPlace': {
      const s = d.s as number;
      const c = st.sea[s][0];
      if (!c) return;
      if (!ans) {
        ask(st, job, { title: 'Lata de lombrices', text: `${shoalName(s)}: ${fishDef(c).name}. ¿Lo dejás arriba o lo mandás abajo del cardumen?`, show: [c.id], opts: [textOpt('top', 'Dejarlo arriba'), textOpt('bottom', 'Mandarlo abajo')], min: 1, max: 1, pub: `${nm(p)} está espiando con su lata de lombrices` });
        return;
      }
      if (ans[0] === 'bottom') { st.sea[s].push(st.sea[s].shift()!); log(st, `${nm(p)} manda al fondo el pez de arriba de ${shoalName(s)}.`); }
      else log(st, `${nm(p)} deja arriba el pez que espió en ${shoalName(s)}.`);
      return;
    }
    case 'keep': {
      const cards = d.cards as Card[];
      const n = Math.min(d.keep as number, cards.length);
      if (!ans) {
        ask(st, job, { title: 'Tienda', text: `Quedate con ${n === 1 ? '1 carta' : `${n} cartas`}. Las otras vuelven al mazo.`, opts: cards.map(itemOpt), min: n, max: n, pub: `${nm(p)} está eligiendo en la tienda` });
        return;
      }
      const kept = cards.filter((c) => ans.includes(c.uid));
      const rest = cards.filter((c) => !ans.includes(c.uid));
      P.items.push(...kept);
      const deck = d.deck as 'rod' | 'reel' | 'supply';
      st.decks[deck] = rshuffle(st.decks[deck].concat(rest));
      log(st, `${nm(p)} se queda con ${kept.map((c) => itemDef(c).name).join(' y ')}.`);
      return;
    }
    case 'coffin': {
      const from = d.from as PlayerId;
      const regs = (d.regs as string[]).filter((u) => st.P[from].regrets.some((r) => r.uid === u));
      if (!regs.length) return;
      if (!ans) {
        ask(st, job, { title: 'Ataúd de hierro', text: `${nm(from)} te ofrece ${plural(regs.length, 'remordimiento', 'remordimientos')}. Si aceptás, refrescás un dado.`, opts: [textOpt('yes', 'Aceptar'), textOpt('no', 'Rechazar')], min: 1, max: 1, pub: `${nm(p)} está pensando si acepta el Ataúd` });
        return;
      }
      if (ans[0] !== 'yes') { log(st, `${nm(p)} rechaza el Ataúd: no acepta remordimientos.`); return; }
      for (const u of regs) {
        const F = st.P[from];
        const i = F.regrets.findIndex((r) => r.uid === u);
        P.regrets.push(F.regrets.splice(i, 1)[0]);
      }
      log(st, `${nm(p)} acepta ${plural(regs.length, 'remordimiento', 'remordimientos')} con el Ataúd.`);
      bump(st, 'regret', p);
      push(st, [J({ k: 'refresh', n: 1 }, p)]);
      return;
    }
    case 'peekPick': {
      // d.mode: 'row' | 'col' | 'line'
      const lines: Opt[] = [];
      if (d.mode !== 'col') for (const r of [1, 2, 3]) lines.push(textOpt(`r${r}`, `Fila ${['I', 'II', 'III'][r - 1]}`));
      if (d.mode !== 'row') for (const c of [1, 2, 3]) lines.push(textOpt(`c${c}`, `Columna ${c}`));
      if (!ans) {
        ask(st, job, { title: 'Espiar', text: d.mode === 'row' ? 'Elegí una fila.' : d.mode === 'col' ? 'Elegí una columna.' : 'Elegí una fila o una columna.', opts: lines, min: 1, max: 1, pub: `${nm(p)} está por espiar` });
        return;
      }
      const n = Number(ans[0].slice(1));
      const list = ans[0][0] === 'r' ? [0, 1, 2].map((c) => shoalIdx(n, c)) : [1, 2, 3].map((dd) => shoalIdx(dd, n - 1));
      peekShoals(st, p, list.filter((s) => st.sea[s][0] && !st.sea[s][0].up));
      return;
    }
    case 'revealOrder': {
      const list = (d.list as number[]).filter((s) => st.sea[s][0] && !st.sea[s][0].up);
      if (!list.length) return;
      if (!ans) {
        const min = d.any ? 0 : list.length;
        ask(st, job, { title: 'Revelar', text: d.any ? 'Tocá los cardúmenes que querés revelar, en orden.' : 'Tocá los cardúmenes en el orden en que se revelan.', opts: list.map(shoalOpt), min, max: list.length, ordered: true, pub: `${nm(p)} está revelando peces` });
        return;
      }
      push(st, ans.map((k2) => sys('reveal', p, { s: Number(k2) })));
      return;
    }
    case 'colPick': {
      if (!ans) {
        ask(st, job, { title: 'Diving Lantern', text: 'Elegí una columna.', opts: [1, 2, 3].map((c) => textOpt(String(c - 1), `Columna ${c}`)), min: 1, max: 1, pub: `${nm(p)} está por revelar una columna` });
        return;
      }
      const c = Number(ans[0]);
      push(st, [sys('revealOrder', p, { list: [1, 2, 3].map((dd) => shoalIdx(dd, c)) })]);
      return;
    }
    case 'siren': {
      if (!ans) {
        ask(st, job, { title: 'Sirena cantora', text: '¿Robás un remordimiento y llevás tu barco a la profundidad II?', show: ['siren'], opts: YESNO, min: 1, max: 1, pub: `${nm(p)} escucha a la Sirena cantora` });
        return;
      }
      if (ans[0] === 'yes') { drawRegrets(st, p, 1); P.depth = 2; log(st, `${nm(p)} sigue a la Sirena cantora a la profundidad II.`); }
      return;
    }
    case 'smGive': {
      const list = (d.list as PlayerId[]).slice();
      if (!list.length || !P.regrets.length) return;
      if (P.regrets.length < list.length && !d.chosen) {
        if (!ans) {
          ask(st, job, { title: 'Mono de mar', text: `Tenés menos remordimientos que jugadores: elegí a ${P.regrets.length === 1 ? 'quién le das' : `los ${P.regrets.length} a los que les das`}.`, opts: list.map(playerOpt), min: P.regrets.length, max: P.regrets.length, pub: `${nm(p)} reparte remordimientos` });
          return;
        }
        push(st, [sys('smGive', p, { list: ans, chosen: true })]);
        return;
      }
      const to = list[0];
      if (!ans) {
        ask(st, job, { title: 'Mono de mar', text: `¿Qué remordimiento le das a ${nm(to)}?`, opts: P.regrets.map(regOpt), min: 1, max: 1, pub: `${nm(p)} reparte remordimientos` });
        return;
      }
      moveRegret(st, p, to, ans[0]);
      push(st, [sys('smGive', p, { list: list.slice(1), chosen: true })]);
      return;
    }
    case 'smTake': {
      const to = d.to as PlayerId;
      if (!P.regrets.length) return;
      if (!ans) {
        ask(st, job, { title: 'Mono de mar', text: `Tenés que darle uno de tus remordimientos a ${nm(to)}.`, opts: P.regrets.map(regOpt), min: 1, max: 1, pub: `${nm(p)} elige qué remordimiento darle a ${nm(to)}` });
        return;
      }
      moveRegret(st, p, to, ans[0]);
      return;
    }
    case 'give': {
      const others = st.seats.filter((q) => q !== p);
      if (!ans) {
        ask(st, job, { title: d.name as string, text: '¿A quién se lo das?', show: [d.id], opts: others.map(playerOpt), min: 1, max: 1, pub: `${nm(p)} elige a quién darle ${d.name}` });
        return;
      }
      giveFish(st, p, d.uid, ans[0]);
      return;
    }
  }
}

const sum = (ds: Die[]) => ds.reduce((a, x) => a + x.v, 0);
function giveRing(st: State, giver: PlayerId, to: PlayerId) {
  st.ring = to;
  log(st, `${nm(giver)} le da el salvavidas a ${nm(to)}.`);
  bump(st, 'ring', to);
}
function moveRegret(st: State, from: PlayerId, to: PlayerId, uid: string) {
  const F = st.P[from];
  const i = F.regrets.findIndex((r) => r.uid === uid);
  if (i < 0) return;
  st.P[to].regrets.push(F.regrets.splice(i, 1)[0]);
  log(st, `${nm(from)} le da un remordimiento a ${nm(to)}.`);
  bump(st, 'regret', to);
}
function giveFish(st: State, p: PlayerId, uid: string, to: PlayerId) {
  const c = takeFish(st, uid);
  if (!c) return;
  st.P[to].hand.push(c);
  log(st, `${nm(p)} le da ${fishDef(c).name} a ${nm(to)}.`);
  bump(st, 'give', to);
}

// ---------- operaciones de las cartas ----------
function opStep(st: State, job: Job, op: Op) {
  const p = job.p, P = st.P[p], ans = job.ans;
  switch (op.k) {
    case 'drawR': drawRegrets(st, p, op.n); return;
    case 'discR': {
      if (!P.regrets.length) return;
      if (op.random) { randomDiscard(st, p, op.n); return; }
      if (op.n >= P.regrets.length) {
        const n = P.regrets.length;
        for (const r of P.regrets.slice()) discardRegret(st, p, r.uid);
        log(st, `${nm(p)} descarta ${plural(n, 'remordimiento', 'remordimientos')}.`);
        bump(st, 'unregret', p);
        return;
      }
      if (!ans) {
        ask(st, job, { title: 'Descartar remordimientos', text: op.n === 1 ? 'Elegí qué remordimiento descartás.' : `Elegí ${op.n} remordimientos para descartar.`, opts: P.regrets.map(regOpt), min: op.n, max: op.n, pub: `${nm(p)} está descartando remordimientos` });
        return;
      }
      for (const u of ans) discardRegret(st, p, u);
      log(st, `${nm(p)} descarta ${plural(ans.length, 'remordimiento', 'remordimientos')}.`);
      bump(st, 'unregret', p);
      return;
    }
    case 'inc': {
      if (op.n > 1) { push(st, Array.from({ length: op.n }, () => J({ k: 'inc', n: 1 }, p, { fish: job.fish, src: job.src }))); return; }
      const opts = P.fresh.filter((x) => nextFace(x) !== null);
      if (!opts.length) return;
      if (!ans) {
        ask(st, job, { title: 'Subir un dado', text: 'Elegí un dado fresco: pasa a su siguiente valor.', opts: opts.map(dieOpt), min: 1, max: 1, pub: `${nm(p)} está subiendo un dado` });
        return;
      }
      const x = P.fresh.find((y) => y.id === ans[0]);
      const nv = x && nextFace(x);
      if (x && nv !== null && nv !== undefined) { x.v = nv; log(st, `${nm(p)} sube un dado a ${nv}.`); }
      return;
    }
    case 'refresh': {
      const dice = P.fresh.concat(P.spent);
      const k = Math.min(op.n, dice.length);
      if (!k) return;
      const pick = ans ?? (dice.length <= op.n ? dice.map((x) => x.id) : null);
      if (!pick) {
        ask(st, job, { title: 'Refrescar', text: k === 1 ? 'Elegí un dado para tirar (de frescos o gastados).' : `Elegí ${k} dados para tirar (de frescos o gastados).`, opts: [...P.fresh.map((x) => ({ ...dieOpt(x), sub: `fresco · ${DIE_NAME[x.kind]}` })), ...P.spent.map((x) => ({ ...dieOpt(x), sub: `gastado · ${DIE_NAME[x.kind]}` }))], min: k, max: k, pub: `${nm(p)} está refrescando` });
        return;
      }
      for (const id of pick) {
        const f = P.fresh.find((x) => x.id === id);
        if (f) { roll(f); continue; }
        const i = P.spent.findIndex((x) => x.id === id);
        if (i < 0) continue;
        const [x] = P.spent.splice(i, 1);
        addRolled(st, p, roll(x));
      }
      log(st, `${nm(p)} refresca ${plural(pick.length, 'dado', 'dados')}.`);
      bump(st, 'dice', p);
      return;
    }
    case 'reroll1':
    case 'rerollUpTo':
    case 'rerollAny': {
      if (!P.fresh.length) return;
      const max = op.k === 'reroll1' ? 1 : op.k === 'rerollUpTo' ? op.n : P.fresh.length;
      if (!ans) {
        ask(st, job, { title: 'Volver a tirar', text: max === 1 ? '¿Volvés a tirar uno de tus dados frescos?' : 'Elegí qué dados frescos volvés a tirar.', opts: P.fresh.map(dieOpt), min: 0, max: Math.min(max, P.fresh.length), pub: `${nm(p)} puede volver a tirar` });
        return;
      }
      for (const id of ans) { const x = P.fresh.find((y) => y.id === id); if (x) roll(x); }
      if (ans.length) { log(st, `${nm(p)} vuelve a tirar ${plural(ans.length, 'dado', 'dados')}.`); bump(st, 'dice', p); }
      return;
    }
    case 'setMax': {
      const opts = P.fresh.filter((x) => x.v < maxFace(x));
      if (!opts.length) return;
      if (!ans) {
        ask(st, job, { title: 'Dados al máximo', text: `Elegí hasta ${op.n} ${op.n === 1 ? 'dado' : 'dados'}: quedan en su valor más alto.`, opts: opts.map(dieOpt), min: 0, max: Math.min(op.n, opts.length), pub: `${nm(p)} acomoda sus dados` });
        return;
      }
      for (const id of ans) { const x = P.fresh.find((y) => y.id === id); if (x) x.v = maxFace(x); }
      if (ans.length) { log(st, `${nm(p)} pone ${plural(ans.length, 'dado', 'dados')} al máximo.`); bump(st, 'dice', p); }
      return;
    }
    case 'rerollAllGt1': {
      for (const x of P.fresh) { let g = 0; do roll(x); while (x.v <= 1 && g++ < 200); }
      log(st, `${nm(p)} vuelve a tirar sus dados hasta que todos valen más de 1.`);
      bump(st, 'dice', p);
      return;
    }
    case 'bucks': addBucks(st, p, op.n); log(st, `${nm(p)} gana ${op.n} $.`); bump(st, 'bucks', p); return;
    case 'coin': {
      // La moneda la tira el jugador: primero se le pide que la tire, después sale cara o cruz.
      if (!ans) {
        ask(st, job, {
          title: 'Tirá la moneda', opts: [textOpt('flip', 'Tirar la moneda')], min: 1, max: 1,
          coin: { h: opsText(op.h), t: opsText(op.t) }, pub: `${nm(p)} está por tirar la moneda`,
        });
        return;
      }
      const heads = rand() < 0.5;
      st.coin = { n: (st.coin?.n ?? 0) + 1, heads, who: p };
      log(st, `Moneda (${nm(p)}): ${heads ? 'cara' : 'cruz'}.`);
      bump(st, 'coin', p);
      push(st, (heads ? op.h : op.t).map((o) => J(o, p, { fish: job.fish, s: job.s, src: job.src })));
      return;
    }
    case 'or': {
      if (!ans) {
        ask(st, job, { title: 'Elegí una', opts: [textOpt('a', opsText(op.a)), textOpt('b', opsText(op.b))], min: 1, max: 1, pub: `${nm(p)} está eligiendo` });
        return;
      }
      push(st, (ans[0] === 'a' ? op.a : op.b).map((o) => J(o, p, { fish: job.fish, s: job.s, src: job.src })));
      return;
    }
    case 'peek': {
      const tops = hiddenTops(st);
      const k = Math.min(op.n, tops.length);
      if (!k) return;
      if (!ans) {
        ask(st, job, { title: 'Espiar', text: k === 1 ? 'Elegí un cardumen: ves el pez de arriba.' : `Elegí ${k} cardúmenes distintos: ves el pez de arriba de cada uno.`, opts: tops.map(shoalOpt), min: k, max: k, pub: `${nm(p)} está espiando` });
        return;
      }
      peekShoals(st, p, ans.map(Number));
      return;
    }
    case 'peekRow': push(st, [sys('peekPick', p, { mode: 'row' })]); return;
    case 'peekCol': push(st, [sys('peekPick', p, { mode: 'col' })]); return;
    case 'peekLine': push(st, [sys('peekPick', p, { mode: 'line' })]); return;
    case 'peekUnder': {
      const s = job.s;
      if (s === undefined) return;
      const at = job.fish ? findSea(st, job.fish) : null;
      const i = at ? at.i + 1 : 0;
      const c = st.sea[s][i];
      if (!c || c.up) return;
      know(st, p, c.uid);
      note(st, p, `${shoalName(s)}${i ? ' (abajo)' : ''}: ${fishDef(c).name}`, c.id);
      log(st, `${nm(p)} espía un pez de ${shoalName(s)}.`);
      if (!op.reveal || i !== 0) return;
      if (!ans) {
        ask(st, job, { title: fishDef(c).name, text: `Abajo había ${fishDef(c).name}. ¿Lo revelás?`, show: [c.id], opts: YESNO, min: 1, max: 1, pub: `${nm(p)} está decidiendo` });
        return;
      }
      if (ans[0] === 'yes') revealTop(st, p, s, false);
      return;
    }
    case 'peekD2col': {
      if (job.s === undefined) return;
      const s = shoalIdx(2, shoalCol(job.s));
      peekShoals(st, p, st.sea[s][0] && !st.sea[s][0].up ? [s] : []);
      return;
    }
    case 'revealCol': {
      if (job.s === undefined) return;
      const c = shoalCol(job.s);
      push(st, [1, 2, 3].map((dd) => sys('reveal', p, { s: shoalIdx(dd, c) })));
      return;
    }
    case 'revealColAny': push(st, [sys('colPick', p)]); return;
    case 'revealAll': push(st, [sys('revealOrder', p, { list: hiddenTops(st) })]); return;
    case 'revealAny': push(st, [sys('revealOrder', p, { list: hiddenTops(st), any: true })]); return;
    case 'supplies': {
      let got = 0;
      for (let i = 0; i < op.n; i++) { const c = drawCard(st, 'supply'); if (c) { P.items.push(c); got++; } }
      if (got) log(st, `${nm(p)} se lleva ${plural(got, 'provisión', 'provisiones')}.`);
      return;
    }
    case 'worms': P.worms = true; return;
    case 'discardSmall': {
      const small = P.hand.filter((c) => fishDef(c).size === 'S');
      if (!small.length) return;
      const pick = ans ?? (small.length === 1 ? [small[0].uid] : null);
      if (!pick) {
        ask(st, job, { title: 'Descartar un pez chico', opts: small.map(fishOpt), min: 1, max: 1, pub: `${nm(p)} está descartando un pez chico` });
        return;
      }
      const c = takeFish(st, pick[0]);
      if (c) { toGrave(st, c); log(st, `${nm(p)} descarta ${fishDef(c).name}.`); }
      return;
    }
    case 'discardItem': {
      const items = P.items;
      if (!items.length) return;
      const pick = ans ?? (items.length === 1 ? [items[0].uid] : null);
      if (!pick) {
        ask(st, job, { title: 'Descartar un objeto', opts: items.map(itemOpt), min: 1, max: 1, pub: `${nm(p)} está descartando un objeto` });
        return;
      }
      const i = P.items.findIndex((c) => c.uid === pick[0]);
      if (i < 0) return;
      const [c] = P.items.splice(i, 1);
      if (P.rod === c.uid) P.rod = null;
      if (P.reel === c.uid) P.reel = null;
      if (P.cloche && itemDef(c).special === 'cloche') { toGrave(st, P.cloche); P.cloche = null; }
      bottom(st, c);
      log(st, `${nm(p)} descarta ${itemDef(c).name}.`);
      return;
    }
    case 'give': {
      if (!job.fish) return;
      const def = fishDef(findFishId(st, job.fish) ?? '');
      if (!def) return;
      if (op.to === 'right' || op.to === 'left') { giveFish(st, p, job.fish, neighbor(st, p, op.to)); return; }
      if (op.to === 'most') {
        const counts = st.seats.map((q) => st.P[q].regrets.length);
        const top = Math.max(...counts);
        const most = st.seats.filter((q) => st.P[q].regrets.length === top);
        if (most.length > 1) {
          const c = takeFish(st, job.fish);
          if (c) { toGrave(st, c); log(st, `Empate en remordimientos: ${def.name} se descarta.`); }
          return;
        }
        giveFish(st, p, job.fish, most[0]);
        return;
      }
      if (st.seats.length === 2) { giveFish(st, p, job.fish, st.seats.find((q) => q !== p)!); return; }
      push(st, [sys('give', p, { uid: job.fish, name: def.name, id: def.id })]);
      return;
    }
    case 'ifMiss': {
      if (!job.cast || !job.fish) return;
      const at = findSea(st, job.fish);
      if (at) st.sea[at.s][at.i].miss = op.then;
      return;
    }
    case 'autoCatch': {
      if (!job.fish) return;
      const at = findSea(st, job.fish);
      if (!at) return;
      const c = takeFish(st, job.fish)!;
      P.shown.push(c);
      P.caught++;
      const def = fishDef(c);
      if (def.display === 'squid' || def.display === 'gloom') P.col = shoalCol(at.s);
      log(st, `${nm(p)} atrapa ${def.name} y queda a la vista.`, { fish: c.id, who: p });
      bump(st, 'catch', p);
      overfish(st, p, at.s);
      return;
    }
    case 'display': {
      if (!job.fish) return;
      const i = P.hand.findIndex((c) => c.uid === job.fish);
      if (i >= 0) P.shown.push(P.hand.splice(i, 1)[0]);
      return;
    }
    case 'discardThis': {
      if (!job.fish) return;
      const c = takeFish(st, job.fish);
      if (c) { toGrave(st, c); log(st, `${fishDef(c).name} se descarta.`); }
      return;
    }
    case 'exact': {
      if (!job.fish) return;
      const at = findSea(st, job.fish);
      if (at) st.sea[at.s][at.i].exact = op.n;
      return;
    }
    case 'discardTops': {
      let n = 0;
      for (let s = 0; s < 9; s++) for (let i = 0; i < op.n; i++) if (discardTop(st, s)) n++;
      log(st, `Se descartan ${plural(n, 'pez', 'peces')} de arriba de los cardúmenes.`);
      bump(st, 'sea');
      return;
    }
    case 'siren': push(st, players(st, 'allSea', p).map((q) => sys('siren', q))); return;
    case 'plug': {
      st.plug = true;
      if (job.fish) takeFish(st, job.fish);
      log(st, 'El Tapón queda en la mesa: al empezar cada turno se descarta el primer pez del Mar.');
      bump(st, 'plug');
      return;
    }
    case 'seaMonkey': {
      const others = order(st).filter((q) => q !== p);
      if (op.mode === 'give') push(st, [sys('smGive', p, { list: others })]);
      else push(st, others.map((q) => sys('smTake', q, { to: p })));
      return;
    }
    case 'omen': {
      if (!st.omen) return;
      const x = st.omen;
      st.omen = null;
      addRolled(st, p, roll(x));
      log(st, `${nm(p)} se lleva el dado del Presagio.`);
      return;
    }
    case 'again': if (job.cast) { st.again = true; st.hook = null; } return;
    case 'endTurn': if (job.cast) st.hook = null; return;
    case 'descend': if (P.loc === 'sea' && P.depth < 3) { P.depth = (P.depth + 1) as 2 | 3; log(st, `${nm(p)} baja a la profundidad ${P.depth}.`); } return;
    case 'depth2': if (P.loc === 'sea') { P.depth = 2; log(st, `${nm(p)} lleva su barco a la profundidad II.`); } return;
    case 'reduce':
    case 'reduceOrShop':
      if (st.hook && st.hook.p === p) st.hook.red += op.n;
      return;
    case 'reduceTo0': if (st.hook && st.hook.p === p) st.hook.to0 = true; return;
    case 'shopDisc': return;
    case 'returnMounted': {
      const back = P.mounted.filter((c): c is Card => !!c);
      P.hand.push(...back);
      P.mounted = [null, null, null];
      if (back.length) log(st, `${nm(p)} desmonta ${plural(back.length, 'pez', 'peces')}.`);
      return;
    }
  }
}

function findFishId(st: State, uid: string): string | null {
  const at = findSea(st, uid);
  if (at) return st.sea[at.s][at.i].id;
  for (const p of st.seats) for (const c of st.P[p].hand.concat(st.P[p].shown)) if (c.uid === uid) return c.id;
  return null;
}

// ---------- acciones del jugador ----------
/** ¿Puede hacer acciones libres ahora? (su turno, sin nada pendiente) */
export const canFree = (st: State, p: PlayerId) =>
  st.phase === 'act' && st.cur === p && !st.P[p].passed && !st.queue.length && !st.asks.length;
/** ¿Puede hacer su acción del turno? */
export const canMain = (st: State, p: PlayerId) => canFree(st, p) && !st.acted && !st.hook;

/** Cardúmenes donde puede lanzar. */
export function castable(st: State, p: PlayerId): number[] {
  const P = st.P[p];
  if (P.loc !== 'sea' || !P.fresh.length) return [];
  return st.sea.map((_, s) => s).filter((s) => st.sea[s].length && shoalDepth(s) <= P.depth && (P.col === null || shoalCol(s) === P.col || !hasColLock(st, p)));
}
const hasColLock = (st: State, p: PlayerId) => st.P[p].shown.some((c) => ['squid', 'gloom'].includes(fishDef(c).display ?? ''));

export function doCast(st: State, p: PlayerId, s: number): boolean {
  if (!canMain(st, p) || !castable(st, p).includes(s)) return false;
  const P = st.P[p];
  const top = st.sea[s][0];
  st.acted = true;
  st.hook = { p, s, uid: top.uid, fresh: false, red: 0, to0: false };
  log(st, `${nm(p)} lanza en ${shoalName(s)}.`);
  bump(st, 'cast', p);
  const jobs: Job[] = [];
  const rod = equipped(P, 'rod');
  const sp = rod ? itemDef(rod).special : undefined;
  if (sp === 'rodDeep') jobs.push(sys('rodDeep', p, { s, n: 2 }));
  if (sp === 'rodInfinite') jobs.push(sys('rodInf', p, { s }));
  jobs.push(sys('fixHook', p, { s }), sys('reveal', p, { s }, { cast: true }), sys('hooked', p, {}, { cast: true }));
  push(st, jobs);
  return true;
}

/** Después de ordenar con una caña, el anzuelo queda en el nuevo pez de arriba. */
export function fixHook(st: State, s: number) {
  if (st.hook && st.sea[s][0]) st.hook.uid = st.sea[s][0].uid;
}

export function doPay(st: State, p: PlayerId, ids: string[]): boolean {
  const h = st.hook;
  if (!h || h.p !== p || st.queue.length || st.asks.length) return false;
  const P = st.P[p];
  const sc = st.sea[h.s][0];
  if (!sc || sc.uid !== h.uid) return false;
  if (new Set(ids).size !== ids.length) return false;
  const dice = ids.map((id) => P.fresh.find((x) => x.id === id));
  if (dice.some((x) => !x)) return false;
  const cost = costOfHook(st, p);
  if (!cost) return false;
  const ok = isFreeCost(cost) ? ids.length === 0 : ids.length > 0 && canPayCost(cost, dice as Die[]);
  if (!ok) return false;
  // Bone Wheel: los puntos que sobran quedan en uno de los dados pagados.
  let keep: Die | null = null;
  if (ids.length && hasSpecial(P, 'boneWheel')) {
    const left = sum(dice as Die[]) - cost.diff;
    const big = (dice as Die[]).slice().sort((a, b) => b.v - a.v)[0];
    const faces = FACE_OF(big).filter((v) => v > 0 && v <= Math.min(left, big.v));
    if (left > 0 && faces.length) { big.v = Math.max(...faces); keep = big; }
  }
  spendDice(st, p, ids.filter((id) => id !== keep?.id));
  if (ids.length) log(st, `${nm(p)} paga con ${plural(ids.length - (keep ? 1 : 0), 'dado', 'dados')}${keep ? ' (la Rueda de hueso guarda un dado)' : ''}.`);
  push(st, [sys('land', p)]);
  return true;
}

export function doDink(st: State, p: PlayerId, id: string | null): boolean {
  const h = st.hook;
  if (!h || h.p !== p || st.queue.length || st.asks.length) return false;
  const P = st.P[p];
  if (P.fresh.length) {
    if (!id || !P.fresh.some((x) => x.id === id)) return false;
    const sc0 = st.sea[h.s][0];
    log(st, `${nm(p)} suelta ${fishDef(sc0).name}.`, { fish: sc0.id, who: p, why: 'Si no alcanzan los dados (o no se quiere pagar), se gasta un dado y se roba un cachivache.' });
    spendDice(st, p, [id]);
    st.src = 'soltar el pez';
    drawDinks(st, p);
    st.src = null;
  } else if (id) return false;
  const sc = st.sea[h.s][0];
  if (!id) log(st, `${nm(p)} suelta ${fishDef(sc).name}.`, { fish: sc.id, who: p });
  bump(st, 'dink', p);
  if (sc && h.fresh && sc.miss) {
    const then = sc.miss;
    delete sc.miss;
    if (then === 'right' || then === 'left') giveFish(st, p, sc.uid, neighbor(st, p, then));
    else if (then === 'discard') { const c = takeFish(st, sc.uid); if (c) { toGrave(st, c); log(st, `${fishDef(c).name} se descarta.`); } }
    else {
      const c = st.sea[h.s].shift()!;
      c.up = false;
      const i = rint(st.sea[h.s].length + 1);
      st.sea[h.s].splice(i, 0, c);
      log(st, `${fishDef(c).name} se mezcla en el cardumen ${shoalName(h.s)}.`);
    }
  }
  st.hook = null;
  push(st, [sys('afterTurn', p)]);
  return true;
}

/** Atrapar gratis mostrando o descartando un pez de la mano (Lamprey, Remora, No Face, Two Face, Giant Isopod). */
export function doAuto(st: State, p: PlayerId, uid: string): boolean {
  const h = st.hook;
  if (!h || h.p !== p || st.queue.length || st.asks.length) return false;
  const sc = st.sea[h.s][0];
  const a = fishDef(sc).auto;
  if (!a) return false;
  const P = st.P[p];
  const c = P.hand.find((x) => x.uid === uid);
  if (!c) return false;
  const def = fishDef(c);
  if ((a.kind === 'showSize' || a.kind === 'showShark') && !h.fresh) return false;
  if (a.kind === 'showSize' && def.size !== a.size) return false;
  if (a.kind === 'showShark' && !def.shark) return false;
  if (a.kind === 'showFish' && def.id !== a.fish) return false;
  if (a.kind === 'discardSize') {
    if (def.size !== a.size) return false;
    P.hand = P.hand.filter((x) => x !== c);
    toGrave(st, c);
    log(st, `${nm(p)} descarta ${def.name} para atrapar ${fishDef(sc).name}.`);
  } else log(st, `${nm(p)} muestra ${def.name} para atrapar ${fishDef(sc).name}.`);
  push(st, [sys('land', p)]);
  return true;
}

const FACE_OF = (x: Die) => FACES[x.kind];
export function costOfHook(st: State, p: PlayerId): Cost | null {
  const h = st.hook;
  if (!h || h.p !== p) return null;
  const sc = st.sea[h.s][0];
  return sc && sc.uid === h.uid ? costOf(st, p, sc) : null;
}
