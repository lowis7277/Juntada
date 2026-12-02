// Efecto de cada carta. Una carta se resuelve en etapas: si necesita preguntarle algo a alguien
// (reacción, voto, apoyo, elección o tirar un dado), deja un paso pendiente y sigue en resume() cuando hay respuesta.
import type { PlayerId } from '../../core/types';
import { CARD } from './cards';
import {
  T_REACT, cardName, canTouch, discardCard, draw, gain, hit, holds, isNoble, lose, log, move, nm, nobles, peek,
  push, removeFromHand, report, rollFor, rshuffle, take, type Card, type Ctx, type Report, type Seal, type State, type Step,
} from './engine';

const SEAL_NAME: Record<Seal, string> = { leal: 'Lealtad', cons: 'Conspiración' };
const yesNo = [{ k: 'si', label: 'Sí' }, { k: 'no', label: 'No' }];

// ---------- reacciones ----------

/** Qué carta puede cancelar esta jugada, y contra quién. */
function shieldFor(st: State, ctx: Ctx): { victim: PlayerId; id: string; seal: boolean } | null {
  const by = ctx.by; const t = ctx.t;
  const card = (victim: string | undefined) => {
    if (!victim || victim === by) return null;
    if (victim === st.king) return isNoble(st, by) ? { victim, id: 'guardia', seal: false } : null;
    return { victim, id: 'escudo', seal: false };
  };
  const seal = (victim: string | undefined) => (victim && victim !== by && isNoble(st, victim) ? { victim, id: 'selloFalso', seal: true } : null);
  switch (ctx.card) {
    case 'ratero': case 'ojoPorOjo': case 'diezmo': case 'dientePorDiente': case 'hincar': case 'anclados':
    case 'recaudador': case 'loroReal': case 'viboras': case 'destierro': case 'castigo':
      return card(t[0]);
    case 'furia': return card(t[0]);
    case 'consejoReal': return card(st.king);
    case 'espia': case 'subRosa': case 'subRosaRey':
      return ctx.mode === 'sello' ? seal(t[0]) : ctx.mode === 'caballero' ? null : card(t[0]);
    case 'susurros': case 'confesionario': return seal(t[0]);
    default: return null;
  }
}

/** Arranca una carta recién jugada: primero la ventana de reacción, si corresponde. */
export function play(st: State, ctx: Ctx) {
  const sh = shieldFor(st, ctx);
  if (sh && holds(st, sh.victim, sh.id)) {
    const def = CARD[sh.id];
    push(st, {
      kind: 'react', who: [sh.victim], ms: T_REACT,
      title: cardName(ctx.card),
      text: sh.seal ? `${nm(st, ctx.by)} quiere mirar tu sello. ¿Usás ${def.name}? Va a ver el contrario.` : `${nm(st, ctx.by)} te jugó ${cardName(ctx.card)}. ¿Usás ${def.name} para cancelarla?`,
      options: [{ k: 'usar', label: `Usar ${def.name}` }, { k: 'pass', label: 'No' }],
      ctx: { ...ctx, stage: 'react', data: { ...ctx.data, shield: sh.id, victim: sh.victim } },
    });
    return;
  }
  run(st, ctx);
}

// ---------- ayudas ----------

/** Les pide a uno o varios jugadores que tiren el dado. Si no tiran a tiempo, la app tira por ellos. */
function askRoll(st: State, ctx: Ctx, who: PlayerId[], title: string, text: string, stage: string, data: Record<string, unknown> = {}) {
  push(st, {
    kind: 'roll', who, open: true, def: 'roll', title, text,
    options: [{ k: 'roll', label: 'Tirar el dado' }],
    ctx: { ...ctx, stage, data: { ...ctx.data, ...data } },
  });
}
const rolledBy = (step: Step) => Object.fromEntries(step.who.map((p) => [p, Number(step.answers[p])]));

function showSeal(st: State, ctx: Ctx, who: PlayerId): Seal | null {
  const s = st.seals[who];
  if (!s) return null;
  return ctx.data.fake ? (s === 'leal' ? 'cons' : 'leal') : s;
}
function peekSeal(st: State, ctx: Ctx, who: PlayerId) {
  if (!canTouch(st, ctx.by, who, 'peek')) return;
  const s = showSeal(st, ctx, who);
  peek(st, ctx.by, `Sello de ${nm(st, who)}`, [s ? SEAL_NAME[s] : 'No tiene sello esta ronda.']);
  log(st, `👁️ ${nm(st, ctx.by)} miró en secreto el sello de ${nm(st, who)}.`);
}
function peekHand(st: State, ctx: Ctx, who: PlayerId): boolean {
  if (!canTouch(st, ctx.by, who, 'peek')) return false;
  peek(st, ctx.by, `Mano de ${nm(st, who)}`, [], st.hands[who].map((c) => c.id));
  log(st, `👁️ ${nm(st, ctx.by)} miró la mano de ${nm(st, who)}.`);
  return true;
}
const knightAt = (st: State, uid: string) => st.knights.find((k) => k.card.uid === uid);
function dropKnight(st: State, uid: string) {
  const i = st.knights.findIndex((k) => k.card.uid === uid);
  if (i >= 0) discardCard(st, st.knights.splice(i, 1)[0].card);
}
function swapGold(st: State, a: PlayerId, b: PlayerId) { [st.gold[a], st.gold[b]] = [st.gold[b], st.gold[a]]; }

// ---------- efectos ----------
export function run(st: State, ctx: Ctx) {
  const { by, t } = ctx;
  const king = st.king;
  switch (ctx.card) {
    // ===== nobles =====
    case 'aliado':
      push(st, { kind: 'choice', who: [t[0]], title: 'Aliado', text: `${nm(st, by)} te pide ayuda. Decidí: ¿gana 100 o paga 200?`, options: [{ k: 'gana', label: 'Que gane 100' }, { k: 'paga', label: 'Que pague 200' }], def: 'gana', ctx: { ...ctx, stage: 'aliado' } });
      return;
    case 'malaSangre':
      st.feuds.push({ owner: by, a: t[0], b: t[1], card: ctx.data.card as Card });
      log(st, `Mala Sangre: ${nm(st, by)} cobra 200 por ronda mientras ${nm(st, t[0])} y ${nm(st, t[1])} no se paguen 200.`);
      return;
    case 'donMendigo':
      for (const p of nobles(st)) if (st.gold[p] <= 300) { gain(st, p, 200); log(st, `Don del Mendigo: ${nm(st, p)} gana 200.`); }
      return;
    case 'traicion': {
      // Apuestas de Reflexión: se cumplen apenas se juega.
      for (const b of st.bets.filter((x) => x.kind === 'reflexion' && x.who === by)) { gain(st, b.owner, 300); log(st, `Reflexión: ${nm(st, b.owner)} acertó. +300.`); discardCard(st, b.card); }
      st.bets = st.bets.filter((x) => !(x.kind === 'reflexion' && x.who === by));
      const k = st.knights.find((x) => x.on === t[0]);
      if (k) {
        dropKnight(st, k.card.uid);
        if (CARD[k.card.id].knight) { log(st, `⚔️ Un caballero de verdad protegía a ${nm(st, t[0])}: la Traición falla.`); return; }
        log(st, `El "caballero" de ${nm(st, t[0])} era ${cardName(k.card.id)}: la Traición sigue.`);
      }
      const who = nobles(st).filter((p) => p !== by && p !== t[0]);
      if (!who.length) { log(st, 'Nadie puede apoyar la Traición: falla.'); return; }
      push(st, { kind: 'support', who, open: true, need: 1, def: 'no', title: 'Traición', text: `${nm(st, by)} quiere quedarse con todo el oro de ${nm(st, t[0])}. ¿Lo apoyás?`, options: yesNo, ctx: { ...ctx, stage: 'traicion' } });
      return;
    }
    case 'traicionRey': {
      const who = nobles(st).filter((p) => p !== by);
      push(st, { kind: 'support', who, open: true, need: 2, def: 'no', title: 'Traición al Rey', text: `${nm(st, by)} se levanta contra ${nm(st, king)}. Necesita 2 apoyos. ¿Lo apoyás?`, options: yesNo, ctx: { ...ctx, stage: 'traicionRey' } });
      return;
    }
    case 'consejoReal': {
      const who = st.players.filter((p) => p !== by);
      push(st, { kind: 'vote', who, open: true, def: 'no', title: 'Consejo Real', text: `${nm(st, by)} propone sacarle 100 al rey. Tiene que votar que sí todo el mundo.`, options: yesNo, ctx: { ...ctx, stage: 'consejo' } });
      return;
    }
    case 'derechoDivino':
      askRoll(st, ctx, [by], 'Derecho Divino', 'Tirá el dado: con 5 o 6 los cielos te dan 1200.', 'derechoDivino');
      return;
    case 'rencor':
      push(st, { kind: 'choice', who: [t[0]], title: 'Rencor', text: `${nm(st, by)} te pide permiso para sacarle 200 a ${nm(st, t[1])}.`, options: [{ k: 'si', label: 'Le doy permiso' }, { k: 'no', label: 'No' }], def: 'no', ctx: { ...ctx, stage: 'rencor' } });
      return;
    case 'manoAmiga': case 'manoAmigaRey':
      draw(st, by, 2); st.playsLeft += 1;
      log(st, `${nm(st, by)} roba 2 cartas y gana una jugada extra.`);
      return;
    case 'reflexion':
      st.bets.push({ owner: by, kind: 'reflexion', who: t[0], round: st.round + 1, card: ctx.data.card as Card });
      log(st, `Reflexión: ${nm(st, by)} apuesta a que ${nm(st, t[0])} va a jugar una Traición antes del final de la ronda ${st.round + 1}.`);
      return;
    case 'icaro':
      askRoll(st, ctx, [by], 'Ícaro', 'Tirá el dado: de 4 a 6, cada noble te paga 100; de 1 a 3, les pagás vos.', 'icaro');
      return;
    case 'endeudado':
      askRoll(st, ctx, [by], 'Endeudado', `Tirá el dado: con 3 o más, ${nm(st, t[0])} queda endeudado con vos.`, 'endeudado');
      return;
    case 'aislamiento':
      st.statuses.push({ kind: 'aislado', pid: by, until: by });
      log(st, `${nm(st, by)} se aísla hasta su próximo turno.`);
      return;
    case 'ojoPorOjo':
      askRoll(st, ctx, [by, t[0]], 'Ojo por Ojo', `Tiran los dos. Si ${nm(st, by)} saca más, le saca 200 a ${nm(st, t[0])}.`, 'ojoPorOjo');
      return;
    case 'campeon': {
      const who = nobles(st).filter((p) => p !== by);
      if (!who.length) { run(st, { ...ctx, card: 'campeonGo' }); return; }
      push(st, { kind: 'vote', who, open: true, def: 'no', title: 'Campeón de la Gente', text: `${nm(st, by)} nomina a ${nm(st, t[0])} para desafiar al rey. Tienen que estar todos de acuerdo.`, options: yesNo, ctx: { ...ctx, stage: 'campeon' } });
      return;
    }
    case 'campeonGo':
      askRoll(st, ctx, [t[0], king], 'Campeón de la Gente', `${nm(st, t[0])} desafía al rey: si saca más, se queda con su oro y su lugar.`, 'campeonGo');
      return;
    case 'bombaReal':
      for (const p of nobles(st)) hit(st, by, p, 800);
      log(st, `💣 ${nm(st, by)} hizo estallar la Bomba Real: todos los nobles pierden 800.`);
      return;
    case 'explorador':
      st.bets.push({ owner: by, kind: 'explorador', who: t[0], round: st.round + 1, card: ctx.data.card as Card });
      log(st, `Explorador: ${nm(st, by)} apuesta a que ${nm(st, t[0])} va a ser rey al terminar la ronda ${st.round + 1}.`);
      return;
    case 'tratadoSombrio': {
      const amt = Number(ctx.mode) || 100; gain(st, t[0], amt);
      log(st, `Tratado Sombrío: ${nm(st, t[0])} recibe ${amt} del banco.`);
      return;
    }
    case 'subRosa': {
      if (ctx.mode === 'sello') { peekSeal(st, ctx, t[0]); return; }
      if (ctx.mode === 'caballero') {
        const k = knightAt(st, t[0]); if (!k) return;
        peek(st, by, `Caballero delante de ${nm(st, k.on)}`, [CARD[k.card.id].knight ? 'Es un caballero de verdad.' : `Es ${cardName(k.card.id)}: un farol.`], [k.card.id]);
        log(st, `👁️ ${nm(st, by)} espió un caballero delante de ${nm(st, k.on)}.`);
        askRoll(st, ctx, [by], 'Sub Rosa', 'Tirá el dado: con 4 o más, el caballero se descarta.', 'subRosaKnight');
        return;
      }
      if (!peekHand(st, ctx, t[0])) return;
      askRoll(st, ctx, [by], 'Sub Rosa', t[0] === king ? 'Tirá el dado: con 4 o más, le descartás una carta al rey.' : 'Tirá el dado: con 4 o más, te quedás con una carta.', 'subRosaRoll');
      return;
    }
    case 'subsidios':
      for (const p of nobles(st)) {
        const g = st.gold[p]; const amt = g === 0 ? 300 : g <= 300 ? 200 : g <= 500 ? 100 : 0;
        if (amt) { gain(st, p, amt); log(st, `Subsidios: ${nm(st, p)} gana ${amt}.`); }
      }
      return;
    case 'suprimir':
      askRoll(st, ctx, [king], 'Suprimir Rebeliones', `${nm(st, by)} te reta: si sacás de 1 a 3, ganan los nobles.`, 'suprimir');
      return;
    case 'diezmo': {
      const opts = nobles(st).filter((p) => p !== by);
      if (!opts.length) return;
      const def = opts.includes(t[0]) ? t[0] : opts[0];
      push(st, { kind: 'choice', who: [t[0]], title: 'Diezmo', text: `Elegí qué noble le paga 100 a ${nm(st, by)}.`, options: opts.map((p) => ({ k: p, label: nm(st, p) })), def, ctx: { ...ctx, stage: 'diezmo' } });
      return;
    }
    case 'desprotegido':
      askRoll(st, ctx, [by], 'Desprotegido', 'Tirá el dado: con 5 o 6 se descartan los caballeros de los demás.', 'desprotegido');
      return;
    case 'furia':
      if (ctx.mode === 'a') { lose(st, by, 100); const x = hit(st, by, t[0], 300); log(st, `Furia: ${nm(st, by)} pierde 100 y ${nm(st, t[0])} pierde ${x}.`); }
      else { const x = hit(st, by, t[0], 100); log(st, `Furia: ${nm(st, t[0])} paga ${x} al banco.`); }
      return;
    case 'susurros': peekSeal(st, ctx, t[0]); return;
    case 'llamado': st.flags.llamado = true; log(st, `📯 ${nm(st, by)} hace un Llamado a las Armas: si la corona cae, los Conspiradores cobran 400.`); return;
    case 'ratero': { const x = take(st, by, t[0], 100); log(st, `${nm(st, by)} le roba ${x} a ${nm(st, t[0])}.`); return; }
    case 'contrabando': gain(st, by, 100); log(st, `${nm(st, by)} gana 100 de contrabando.`); return;
    case 'espia':
      if (ctx.mode === 'sello') peekSeal(st, ctx, t[0]); else peekHand(st, ctx, t[0]);
      return;

    // ===== rey =====
    case 'pesteNegra': {
      const ns = rshuffle(nobles(st));
      const pairs: PlayerId[][] = [];
      for (let i = 0; i < ns.length; i += 2) pairs.push(ns.slice(i, i + 2));
      log(st, '☠️ Peste Negra. Parejas: ' + pairs.map((pr) => pr.map((p) => nm(st, p)).join(' y ')).join('; ') + '.');
      askRoll(st, ctx, ns, 'Peste Negra', 'La app armó las parejas al azar. Tiren todos: si en una pareja alguno saca 1, los dos pierden 200.', 'peste', { pairs });
      return;
    }
    case 'dientePorDiente': { lose(st, by, 100); const x = hit(st, by, t[0], 400); log(st, `Diente por Diente: el rey pierde 100 y ${nm(st, t[0])} pierde ${x}.`); return; }
    case 'hincar':
      push(st, { kind: 'choice', who: [t[0]], title: 'Hincar la Rodilla', text: `El rey te pide que te arrodilles. ¿Descartás la carta que él elija, o pagás 200?`, options: [{ k: 'descartar', label: 'Descartar una carta' }, { k: 'pagar', label: 'Pagar 200' }], def: st.gold[t[0]] >= 200 ? 'pagar' : 'descartar', ctx: { ...ctx, stage: 'hincar' } });
      return;
    case 'anclados':
      push(st, { kind: 'choice', who: [t[0]], title: 'Anclados', text: `¿Perdés 200, o ${nm(st, t[1])} le da 100 al rey?`, options: [{ k: 'perder', label: 'Pierdo 200' }, { k: 'otro', label: `Que pague ${nm(st, t[1])}` }], def: 'perder', ctx: { ...ctx, stage: 'anclados' } });
      return;
    case 'canLeal': {
      const amt = Number(ctx.mode) || 100; gain(st, t[0], amt);
      st.marks.push({ kind: 'canLeal', pid: t[0], amount: amt, round: st.round });
      log(st, `Can Leal: ${nm(st, t[0])} recibe ${amt}. Si en el cobro resulta Conspirador, lo devuelve.`);
      return;
    }
    case 'reyLoco':
      askRoll(st, ctx, [...nobles(st), by], 'Rey Loco', 'Tiran todos. El noble que saca 1 pierde 300; si el rey saca 1, pierde 500.', 'reyLoco');
      return;
    case 'recaudador': {
      const opts = st.players.filter((p) => p !== t[0]);
      push(st, { kind: 'choice', who: [t[0]], title: 'Recaudador', text: 'Elegí a quién le cobra el recaudador 200.', options: opts.map((p) => ({ k: p, label: nm(st, p) })), def: opts.find((p) => p !== by) ?? opts[0], ctx: { ...ctx, stage: 'recaudador' } });
      return;
    }
    case 'loroReal': { const x = hit(st, by, t[0], 150); log(st, `Loro Real: ${nm(st, t[0])} paga ${x}.`); return; }
    case 'marea':
      st.statuses.push({ kind: 'marea', pid: t[0], with: t[1], until: by }, { kind: 'marea', pid: t[1], with: t[0], until: by });
      log(st, `Marea Cambiante: hasta el próximo turno del rey, ${nm(st, t[0])} y ${nm(st, t[1])} solo se pueden sacar oro entre ellos.`);
      return;
    case 'viboras': {
      const who = nobles(st).filter((p) => p !== t[0]);
      if (!who.length) return;
      push(st, { kind: 'vote', who, open: true, def: 'no', title: 'Víboras', text: `El rey señala a ${nm(st, t[0])}. Si al menos uno vota que sí, paga 300.`, options: yesNo, ctx: { ...ctx, stage: 'viboras' } });
      return;
    }
    case 'subRosaRey': {
      if (ctx.mode === 'sello') { peekSeal(st, ctx, t[0]); return; }
      if (!peekHand(st, ctx, t[0])) return;
      askRoll(st, ctx, [by], 'Sub Rosa', `Tirá el dado: con 4 o más, le descartás una carta a ${nm(st, t[0])}.`, 'subRosaReyRoll');
      return;
    }
    case 'chivo': {
      const ns = nobles(st);
      if (ns.length < 2) return;
      const n = st.seats.length; const ks = st.seats.indexOf(by);
      const order = Array.from({ length: n - 1 }, (_, i) => st.seats[((ks + (i + 1) * st.dir) % n + n) % n]).filter((p) => p !== by);
      chivoNext(st, { ...ctx, stage: 'chivo', data: { ...ctx.data, order, votes: {} } });
      return;
    }
    case 'ojoRey':
      st.statuses.push({ kind: 'ojo', pid: t[0], until: by });
      log(st, `El Ojo del Rey cuida a ${nm(st, t[0])} hasta el próximo turno del rey.`);
      return;
    case 'cabalgamos':
      askRoll(st, ctx, [t[0], t[1]], 'Cabalgamos Juntos', 'Tiran los dos: el que saca menos pierde 200.', 'cabalgamosRoll');
      return;
    case 'confesionario': peekSeal(st, ctx, t[0]); return;
    case 'inquisicion': {
      const a = st.seals[t[0]]; const b = st.seals[t[1]];
      peek(st, by, 'Inquisición', [`${nm(st, t[0])} y ${nm(st, t[1])} tienen ${a && a === b ? 'el mismo sello' : 'sellos distintos'}.`]);
      log(st, `👁️ El rey interrogó a ${nm(st, t[0])} y ${nm(st, t[1])}.`);
      return;
    }
    case 'censo': {
      const c = nobles(st).filter((p) => st.seals[p] === 'cons').length;
      log(st, `📜 Censo: esta ronda hay ${c} ${c === 1 ? 'Conspirador' : 'Conspiradores'} en la corte.`);
      return;
    }
    case 'edicto': st.flags.edicto = true; log(st, '📜 Edicto de Lealtad: si la corona se sostiene, los Leales cobran 250.'); return;
    case 'impuesto':
      for (const p of nobles(st)) { const x = take(st, by, p, 50); if (x) log(st, `Impuesto: ${nm(st, p)} paga ${x}.`); }
      return;
    case 'favorReal': { const x = move(st, by, t[0], 150); log(st, `Favor Real: ${nm(st, t[0])} recibe ${x} del rey.`); return; }
    case 'destierro': st.statuses.push({ kind: 'desterrado', pid: t[0], until: t[0] }); log(st, `${nm(st, t[0])} queda desterrado: se saltea su próximo turno.`); return;
    case 'cizana':
      // Dilema: los dos eligen en secreto y se revela todo junto.
      log(st, `🐍 El rey siembra cizaña entre ${nm(st, t[0])} y ${nm(st, t[1])}. Cada uno elige en secreto: perdonar o cobrar.`);
      push(st, {
        kind: 'vote', who: [t[0], t[1]], open: false, def: 'perdonar', title: 'Cizaña',
        text: `El rey te enfrenta con el otro. Si perdonan los dos, ganan 50 cada uno. Si uno cobra, le saca 200 al que perdonó. Si cobran los dos, pierden 150 cada uno. El rey gana 100 por cada uno que cobra.`,
        options: [{ k: 'perdonar', label: 'Perdonar' }, { k: 'cobrar', label: 'Cobrar' }],
        ctx: { ...ctx, stage: 'cizana' },
      });
      return;
    case 'castigo': {
      const x = hit(st, by, t[0], 100);
      st.marks.push({ kind: 'castigo', pid: t[0], amount: 250, round: st.round });
      log(st, `Castigo Ejemplar: ${nm(st, t[0])} pierde ${x}. Si en el cobro resulta Conspirador, pierde 250 más.`);
      return;
    }
    default:
      log(st, `${cardName(ctx.card)} no hace nada.`);
  }
}

function chivoNext(st: State, ctx: Ctx) {
  const order = ctx.data.order as PlayerId[];
  const votes = ctx.data.votes as Record<PlayerId, PlayerId | null>;
  const nextVoter = order.find((p) => !(p in votes) && isNoble(st, p));
  if (!nextVoter) { chivoEnd(st, ctx); return; }
  const opts = nobles(st).filter((p) => p !== nextVoter);
  const tally = Object.values(votes).filter(Boolean).map((p) => nm(st, p!)).join(', ');
  push(st, {
    kind: 'chivo', who: [nextVoter], open: true, def: 'pass', title: 'Chivo Expiatorio',
    text: `Votá a quién le cargan la culpa (pierde 300).${tally ? ' Votos hasta ahora: ' + tally + '.' : ''}`,
    options: opts.map((p) => ({ k: p, label: nm(st, p) })), ctx: { ...ctx, stage: 'chivo' },
  });
}
function chivoEnd(st: State, ctx: Ctx) {
  const votes = ctx.data.votes as Record<PlayerId, PlayerId | null>;
  const count: Record<PlayerId, number> = {};
  for (const v of Object.values(votes)) if (v) count[v] = (count[v] ?? 0) + 1;
  const ids = Object.keys(count);
  if (!ids.length) { log(st, 'Chivo Expiatorio: nadie votó.'); return; }
  const top = Math.max(...ids.map((p) => count[p]));
  let tied = ids.filter((p) => count[p] === top);
  if (tied.length > 1) log(st, 'Empate en el Chivo Expiatorio: el que saque menos pierde.');
  while (tied.length > 1) {
    const rolls = tied.map((p) => ({ p, r: rollFor(st, p, 'Chivo Expiatorio') }));
    const low = Math.min(...rolls.map((x) => x.r));
    tied = rolls.filter((x) => x.r === low).map((x) => x.p);
  }
  const x = hit(st, ctx.by, tied[0], 300);
  log(st, `🐐 ${nm(st, tied[0])} es el chivo expiatorio y pierde ${x}.`);
}

/** Termina un paso pendiente con sus respuestas (o lo que haya al vencer el plazo). */
export function resume(st: State, step: Step) {
  const ctx = step.ctx; const { by, t } = ctx;
  const a = (p: PlayerId) => step.answers[p] ?? step.def;
  const one = a(step.who[0]);
  const rolls = step.kind === 'roll' ? rolledBy(step) : {};
  const r1 = rolls[step.who[0]];
  switch (ctx.stage) {
    case 'react': {
      const victim = ctx.data.victim as PlayerId; const shield = ctx.data.shield as string;
      if (one === 'usar') {
        const c = holds(st, victim, shield);
        if (c) {
          removeFromHand(st, victim, c.uid); discardCard(st, c);
          if (shield === 'selloFalso') { log(st, `${nm(st, victim)} usó un Sello Falso.`); run(st, { ...ctx, stage: 'main', data: { ...ctx.data, fake: true } }); return; }
          log(st, `🛡️ ${nm(st, victim)} usó ${cardName(shield)}: ${cardName(ctx.card)} se cancela.`);
          return;
        }
      }
      run(st, { ...ctx, stage: 'main' });
      return;
    }
    case 'aliado':
      if (one === 'paga') { const x = lose(st, by, 200); log(st, `${nm(st, t[0])} decidió que ${nm(st, by)} pague ${x}.`); }
      else { gain(st, by, 100); log(st, `${nm(st, t[0])} ayudó: ${nm(st, by)} gana 100.`); }
      return;
    case 'traicion': {
      const yes = step.who.filter((p) => step.answers[p] === 'si');
      if (!yes.length) { log(st, 'Nadie apoyó la Traición: falla.'); return; }
      log(st, `${nm(st, yes[0])} apoya la Traición.`);
      const x = take(st, by, t[0], st.gold[t[0]], by, true);
      log(st, `🗡️ ${nm(st, by)} se queda con todo el oro de ${nm(st, t[0])}: ${x}.`);
      return;
    }
    case 'traicionRey': {
      const yes = step.who.filter((p) => step.answers[p] === 'si');
      if (yes.length < 2) { log(st, `La Traición al Rey no juntó 2 apoyos: falla.`); return; }
      log(st, `${yes.slice(0, 2).map((p) => nm(st, p)).join(' y ')} apoyan la Traición al Rey.`);
      const holders = nobles(st).filter((p) => holds(st, p, 'coronador'));
      if (holders.length) {
        push(st, { kind: 'coronador', who: holders, open: true, ms: T_REACT, def: 'pass', title: 'Coronador', text: `¿Te metés en la Traición al Rey? Del lado del rey suma 1 a su dado; del lado del traidor, resta 1. Si ganás, +100; si perdés, pagás 300.`, options: [{ k: 'rey', label: 'Del lado del rey (+1)' }, { k: 'traidor', label: 'Del lado del traidor (−1)' }, { k: 'pass', label: 'No me meto' }], ctx: { ...ctx, stage: 'traicionReyDado' } });
        return;
      }
      askKingRoll(st, ctx, {});
      return;
    }
    case 'traicionReyDado': {
      const sides: Record<PlayerId, string> = {};
      for (const p of step.who) {
        const s = step.answers[p];
        if (s === 'rey' || s === 'traidor') { const c = holds(st, p, 'coronador'); if (c) { removeFromHand(st, p, c.uid); discardCard(st, c); sides[p] = s; } }
      }
      askKingRoll(st, ctx, sides);
      return;
    }
    case 'traicionReyRoll': {
      const sides = (ctx.data.sides ?? {}) as Record<PlayerId, string>;
      const king = step.who[0];
      const mods = Object.values(sides).reduce((s, x) => s + (x === 'rey' ? 1 : -1), 0);
      const r = r1 + mods;
      if (mods) log(st, `Con los coronadores, el dado del rey queda en ${r}.`);
      const traitorWins = r <= 3;
      if (traitorWins) { swapGold(st, by, king); log(st, `🗡️ La traición triunfa: ${nm(st, by)} y ${nm(st, king)} intercambian su oro.`); }
      else { gain(st, king, 200); log(st, `👑 ${nm(st, king)} aplasta la traición y gana 200.`); }
      for (const [p, side] of Object.entries(sides)) {
        const won = (side === 'traidor') === traitorWins;
        if (won) { gain(st, p, 100); log(st, `Coronador: ${nm(st, p)} eligió bien. +100.`); }
        else { const x = lose(st, p, 300); log(st, `Coronador: ${nm(st, p)} eligió mal. −${x}.`); }
      }
      return;
    }
    case 'consejo': {
      const all = step.who.every((p) => step.answers[p] === 'si');
      if (all) { const x = take(st, by, st.king, 100); log(st, `El Consejo Real aprobó: ${nm(st, by)} le saca ${x} al rey.`); }
      else { const x = lose(st, by, 100); log(st, `El Consejo Real no aprobó: ${nm(st, by)} pierde ${x}.`); }
      return;
    }
    case 'derechoDivino':
      if (r1 >= 5) { gain(st, by, 1200); log(st, `✨ ¡Los cielos hablaron! ${nm(st, by)} gana 1200.`); } else log(st, 'Los cielos no responden.');
      return;
    case 'icaro': {
      const others = nobles(st).filter((p) => p !== by);
      if (r1 >= 4) { for (const p of others) take(st, by, p, 100); log(st, `${nm(st, by)} vuela alto: cada noble le paga 100.`); }
      else { for (const p of others) move(st, by, p, 100); log(st, `${nm(st, by)} se quema: le paga 100 a cada noble.`); }
      return;
    }
    case 'endeudado':
      if (r1 >= 3) { st.debts.push({ creditor: by, debtor: t[0], card: ctx.data.card as Card }); log(st, `${nm(st, t[0])} queda endeudado con ${nm(st, by)}: 100 por ronda hasta que alguien pague 200 para liberarlo.`); }
      else { discardCard(st, ctx.data.card as Card); log(st, 'No hubo deuda.'); }
      return;
    case 'ojoPorOjo': {
      const x1 = rolls[by]; const x2 = rolls[t[0]];
      if (x1 === x2) { log(st, 'Empate: tiran de nuevo.'); askRoll(st, ctx, [by, t[0]], 'Ojo por Ojo', 'Empataron: tiran de nuevo.', 'ojoPorOjo'); return; }
      if (x1 > x2) { const x = take(st, by, t[0], 200); log(st, `${nm(st, by)} le saca ${x} a ${nm(st, t[0])}.`); }
      else log(st, `${nm(st, t[0])} se defiende: no pasa nada.`);
      return;
    }
    case 'campeonGo': {
      const [champ, king] = step.who;
      if (rolls[champ] === rolls[king]) { log(st, 'Empate: tiran de nuevo.'); askRoll(st, ctx, [champ, king], 'Campeón de la Gente', 'Empataron: tiran de nuevo.', 'campeonGo'); return; }
      if (rolls[champ] > rolls[king] && king === st.king) { swapGold(st, champ, king); log(st, `¡El pueblo corona a ${nm(st, champ)}!`); }
      else log(st, `${nm(st, st.king)} conserva el trono.`);
      return;
    }
    case 'rencor':
      if (one === 'si') { const x = take(st, by, t[1], 200); log(st, `${nm(st, t[0])} dio permiso: ${nm(st, by)} le saca ${x} a ${nm(st, t[1])}.`); }
      else { const x = lose(st, by, 100); log(st, `${nm(st, t[0])} no dio permiso: ${nm(st, by)} pierde ${x}.`); }
      return;
    case 'campeon': {
      const all = step.who.every((p) => step.answers[p] === 'si');
      if (!all) { log(st, 'No hubo acuerdo: el Campeón de la Gente se queda en casa.'); return; }
      run(st, { ...ctx, card: 'campeonGo', stage: 'main' });
      return;
    }
    case 'subRosaKnight':
      if (r1 >= 4) { dropKnight(st, t[0]); log(st, 'El caballero se descarta.'); }
      return;
    case 'subRosaRoll': {
      if (r1 < 4) return;
      const owner = t[0]; const fromKing = owner === st.king;
      const uids = st.hands[owner].filter((c) => fromKing || c.id !== 'bombaReal').map((c) => c.uid);
      if (!uids.length) return;
      push(st, { kind: 'pick', who: [by], owner, need: 1, title: 'Sub Rosa', text: fromKing ? 'Elegí qué carta del rey se descarta.' : 'Elegí la carta que te quedás.', options: uids.map((u) => ({ k: u, label: u })), def: uids[0], ms: 30_000, ctx: { ...ctx, stage: 'subRosaPick' } });
      return;
    }
    case 'subRosaReyRoll':
      if (r1 < 4 || !st.hands[t[0]].length) return;
      push(st, { kind: 'pick', who: [by], owner: t[0], need: 1, title: 'Sub Rosa', text: 'Elegí qué carta le descartás.', options: st.hands[t[0]].map((c) => ({ k: c.uid, label: c.uid })), def: st.hands[t[0]][0].uid, ms: 30_000, ctx: { ...ctx, stage: 'descartarDe' } });
      return;
    case 'subRosaPick': {
      const owner = step.owner!; const c = removeFromHand(st, owner, one);
      if (!c) return;
      if (owner === st.king || c.id === 'bombaReal') { discardCard(st, c); log(st, `${nm(st, by)} le hizo descartar una carta a ${nm(st, owner)}.`); }
      else { st.hands[by].push(c); log(st, `${nm(st, by)} se quedó con una carta de ${nm(st, owner)}.`); }
      return;
    }
    case 'descartarDe': {
      const c = removeFromHand(st, step.owner!, one);
      if (c) { discardCard(st, c); log(st, `${nm(st, step.owner!)} descarta ${cardName(c.id)}.`); }
      return;
    }
    case 'suprimir':
      if (r1 <= 3) { gain(st, by, 200); for (const p of nobles(st)) if (p !== by) gain(st, p, 100); log(st, `Patético. ${nm(st, by)} gana 200 y cada otro noble 100.`); }
      else log(st, 'El rey mantiene el orden.');
      return;
    case 'desprotegido':
      if (r1 >= 5) { for (const k of st.knights.filter((x) => x.on !== by)) dropKnight(st, k.card.uid); log(st, 'Todos los caballeros de la mesa (menos el que tenía delante) se descartan.'); }
      return;
    case 'diezmo': { const x = take(st, by, one, 100); log(st, `Diezmo: ${nm(st, one)} le paga ${x} a ${nm(st, by)}.`); return; }
    case 'peste': {
      const lines: Report['lines'] = [];
      for (const pair of ctx.data.pairs as PlayerId[][]) {
        const desc = pair.map((p) => `${nm(st, p)} (🎲 ${rolls[p]})`).join(' y ') + (pair.length === 1 ? ' (sin pareja)' : '');
        if (!pair.some((p) => rolls[p] === 1)) { lines.push({ text: `${desc}: ${pair.length > 1 ? 'se salvan' : 'se salva'}.`, tone: 'good' }); log(st, `☠️ ${desc}: ${pair.length > 1 ? 'se salvan' : 'se salva'}.`); continue; }
        const lost = pair.filter((p) => isNoble(st, p)).map((p) => `${nm(st, p)} pierde ${hit(st, by, p, 200)}`);
        lines.push({ text: `${desc}: salió un 1. ${lost.join(', ')}.`, tone: 'bad' });
        log(st, `☠️ ${desc}: salió un 1 y ${pair.length > 1 ? 'pierden' : 'pierde'} 200.`);
      }
      report(st, '☠️ Peste Negra', lines);
      return;
    }
    case 'reyLoco':
      for (const p of step.who) {
        if (rolls[p] !== 1) continue;
        if (p === st.king) { lose(st, p, 500); log(st, 'El rey loco se castiga a sí mismo: pierde 500.'); }
        else { const x = hit(st, by, p, 300); log(st, `${nm(st, p)} pierde ${x}.`); }
      }
      return;
    case 'hincar':
      if (one === 'pagar') { const x = hit(st, by, t[0], 200); log(st, `${nm(st, t[0])} paga ${x} para no arrodillarse.`); return; }
      if (!st.hands[t[0]].length) return;
      log(st, `${nm(st, t[0])} se arrodilla: el rey elige qué carta descarta.`);
      push(st, { kind: 'pick', who: [by], owner: t[0], need: 1, title: 'Hincar la Rodilla', text: `Elegí qué carta descarta ${nm(st, t[0])}.`, options: st.hands[t[0]].map((c) => ({ k: c.uid, label: c.uid })), def: st.hands[t[0]][0].uid, ms: 30_000, ctx: { ...ctx, stage: 'descartarDe' } });
      return;
    case 'anclados':
      if (one === 'otro') { const x = take(st, by, t[1], 100); log(st, `Anclados: ${nm(st, t[1])} le da ${x} al rey.`); }
      else { const x = hit(st, by, t[0], 200); log(st, `Anclados: ${nm(st, t[0])} pierde ${x}.`); }
      return;
    case 'recaudador': { const x = hit(st, by, one, 200); log(st, `Recaudador: ${nm(st, t[0])} eligió a ${nm(st, one)}, que pierde ${x}.`); return; }
    case 'viboras': {
      const yes = step.who.filter((p) => step.answers[p] === 'si');
      if (yes.length) { const x = hit(st, by, t[0], 300); log(st, `🐍 ${yes.map((p) => nm(st, p)).join(', ')} levantaron la mano: ${nm(st, t[0])} paga ${x}.`); }
      else log(st, `Nadie levantó la mano contra ${nm(st, t[0])}.`);
      return;
    }
    case 'chivo': {
      const voter = step.who[0]; const v = step.answers[voter];
      const votes = { ...(ctx.data.votes as Record<PlayerId, PlayerId | null>), [voter]: v && v !== 'pass' ? v : null };
      if (v && v !== 'pass') log(st, `${nm(st, voter)} vota a ${nm(st, v)}.`);
      chivoNext(st, { ...ctx, data: { ...ctx.data, votes } });
      return;
    }
    case 'cizana': {
      const [p1, p2] = step.who;
      const c1 = a(p1) === 'cobrar'; const c2 = a(p2) === 'cobrar';
      const say = (p: PlayerId, c: boolean) => `${nm(st, p)} ${c ? 'cobra' : 'perdona'}`;
      log(st, `🐍 Cizaña: ${say(p1, c1)} y ${say(p2, c2)}.`);
      if (!c1 && !c2) { gain(st, p1, 50); gain(st, p2, 50); log(st, 'Se perdonaron: ganan 50 cada uno.'); }
      else if (c1 && c2) { lose(st, p1, 150); lose(st, p2, 150); log(st, 'Desconfiaron los dos: pierden 150 cada uno.'); }
      else { const [w, l] = c1 ? [p1, p2] : [p2, p1]; const x = move(st, l, w, 200); log(st, `${nm(st, w)} traicionó a ${nm(st, l)} y le saca ${x}.`); }
      const cobradores = (c1 ? 1 : 0) + (c2 ? 1 : 0);
      if (cobradores && by === st.king) { gain(st, by, 100 * cobradores); log(st, `El rey se ríe: gana ${100 * cobradores}.`); }
      return;
    }
    case 'cabalgamosRoll': {
      const [p1, p2] = step.who;
      if (rolls[p1] === rolls[p2]) { log(st, 'Empate: tiran de nuevo.'); askRoll(st, ctx, [p1, p2], 'Cabalgamos Juntos', 'Empataron: tiran de nuevo.', 'cabalgamosRoll'); return; }
      const loser = rolls[p1] < rolls[p2] ? p1 : p2;
      push(st, { kind: 'vote', who: [p1, p2], open: true, def: 'no', title: 'Cabalgamos Juntos', text: `${nm(st, loser)} sacó menos y pierde 200. ¿Acuerdan perder 100 cada uno en su lugar? Tienen que aceptar los dos.`, options: [{ k: 'si', label: 'Perder 100 cada uno' }, { k: 'no', label: 'No' }], ctx: { ...ctx, stage: 'cabalgamos', data: { ...ctx.data, loser } } });
      return;
    }
    case 'cabalgamos': {
      const both = step.who.every((p) => step.answers[p] === 'si');
      if (both) { for (const p of t) hit(st, by, p, 100); log(st, `${nm(st, t[0])} y ${nm(st, t[1])} cabalgan juntos: pierden 100 cada uno.`); }
      else { const l = ctx.data.loser as PlayerId; const x = hit(st, by, l, 200); log(st, `${nm(st, l)} pierde ${x}.`); }
      return;
    }
  }
}

function askKingRoll(st: State, ctx: Ctx, sides: Record<PlayerId, string>) {
  const mods = Object.values(sides).reduce((s, x) => s + (x === 'rey' ? 1 : -1), 0);
  askRoll(st, ctx, [st.king], 'Traición al Rey', `${nm(st, st.king)} tira por la corona: de 1 a 3 gana el traidor; de 4 a 6, el rey.${mods ? ` Los coronadores suman ${mods > 0 ? '+' : ''}${mods}.` : ''}`, 'traicionReyRoll', { sides });
}
