// Heavy is the Crown: intriga en la corte, oro, traiciones y una corona que pesa.
// Reglas y cartas: docs/heavy-is-the-crown.md
import type { GameApi, GameDef, Moment, NowLine } from '../../core/types';
import { ThroneRoom } from './art';
import { act, create, debugInfo, results, tick, view, type State, type View } from './logic';
import { feedback, Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Uno arranca con 1000 de oro y es el <b>rey</b>; el resto, con 600, son <b>nobles</b>. El rey siempre es el más rico: apenas alguien lo supera, le quita la corona, el lugar y la mano.</li>
      <li>Son 4 rondas. El rey juega 3 cartas de su mazo y cada noble 2 del suyo. Siempre se vuelve a tener 8.</li>
      <li>Al empezar cada ronda, cada noble elige en secreto un <b>sello</b>: Lealtad o Conspiración. Si la corona se sostiene, ganan los Leales; si cae, los Conspiradores.</li>
      <li>Después de los turnos hay 2 minutos de <b>negociación</b>: se pasan oro (hasta 400 cada uno) y se cambian cartas parejo. Las promesas no obligan.</li>
      <li>Antes del cobro, el rey puede <b>acusar</b> a un noble. Si acierta un Conspirador, le saca 200; si se equivoca, paga 200.</li>
      <li>Solo el rey pone <b>caballeros</b> boca abajo delante de alguien (o un farol). Protegen de la Traición y se van si el rey pierde la corona.</li>
      <li>Al final de la ronda 4, gana el rey.</li>
    </ol>
  );
}

const nm = (api: GameApi, id: string) => (id === api.me ? 'vos' : api.name(id));

/** Los momentos: nueva ronda, cada turno, nuevo rey, negociación, acusación, cobro y final. Todo público. */
function moment(v: View, api: GameApi): Moment | null {
  const eyebrow = `Ronda ${v.round} de ${v.rounds}`;
  if (v.done) return { key: 'final', title: v.king === api.me ? '¡La corona es tuya!' : `¡${api.name(v.king)} se queda con la corona!`, tone: v.king === api.me ? 'green' : 'gold', who: v.king };
  if (v.ev.type === 'crown' && v.phase === 'turns') return { key: `crown-${v.ev.n}`, eyebrow, title: v.king === api.me ? '¡Sos el nuevo rey!' : '¡Nuevo rey!', sub: v.king === api.me ? 'La corona pesa: ahora te toca sostenerla.' : `${api.name(v.king)} tiene más oro y se queda con la corona.`, tone: 'gold', who: v.king, forMe: v.king === api.me };
  switch (v.phase) {
    case 'seals': return { key: `seals-${v.round}`, eyebrow, title: v.me.isNoble ? 'Elegí tu sello' : 'Los nobles eligen su sello', sub: v.me.isNoble ? 'En secreto: Lealtad o Conspiración.' : 'En secreto. Ni vos lo ves.', tone: 'gold', forMe: v.me.isNoble };
    case 'turns': return v.cur ? { key: `turn-${v.round}-${v.cur}`, eyebrow, title: v.cur === api.me ? 'Tu turno' : `Turno de ${api.name(v.cur)}`, sub: v.cur === api.me ? `${v.playsLeft} jugadas: tocá una carta de tu mano.` : undefined, tone: v.cur === api.me ? 'gold' : 'blue', who: v.cur, forMe: v.cur === api.me } : null;
    case 'negotiation': return { key: `nego-${v.round}`, eyebrow, title: 'Negociación', sub: 'Pasen oro, cambien cartas y prometan lo que quieran.', tone: 'gold' };
    case 'accuse': return { key: `accuse-${v.round}`, eyebrow, title: v.king === api.me ? '¿Acusás a alguien?' : 'El rey puede acusar', sub: v.king === api.me ? 'Si acertás un Conspirador, te paga 200.' : 'Si acierta un Conspirador, le saca 200.', tone: 'red', who: v.king, forMe: v.king === api.me };
    case 'cobro': return v.cobro ? { key: `cobro-${v.round}`, eyebrow, title: v.cobro.fell ? 'La corona cayó' : 'La corona se sostuvo', sub: v.cobro.fell ? 'Cobran los Conspiradores.' : 'Cobran los Leales.', tone: v.cobro.fell ? 'red' : 'gold' } : null;
  }
  return null;
}

function now(v: View, api: GameApi): NowLine | null {
  if (v.done) return null;
  const step = v.steps[0];
  if (step) {
    if (step.mine && !step.answered) return { text: `${step.title}: te toca responder`, me: true, tone: 'red' };
    return { text: `${step.title}: esperando a ${step.who.map((p) => nm(api, p)).join(', ')}`, who: step.who.length === 1 ? step.who[0] : undefined };
  }
  switch (v.phase) {
    case 'seals': {
      const nobles = v.players.filter((p) => !p.king); const done = nobles.filter((p) => p.sealed).length;
      return v.me.isNoble && !v.me.seal ? { text: 'Elegí tu sello en secreto', me: true } : { text: `Eligieron su sello ${done} de ${nobles.length}` };
    }
    case 'turns':
      if (!v.cur) return null;
      return v.cur === api.me ? { text: `Tu turno · ${v.playsLeft} ${v.playsLeft === 1 ? 'jugada' : 'jugadas'}: tocá una carta`, me: true } : { text: `Juega ${api.name(v.cur)} · ${v.playsLeft} ${v.playsLeft === 1 ? 'jugada' : 'jugadas'}`, who: v.cur };
    case 'negotiation': return { text: `Negociación · listos ${v.players.filter((p) => p.ready).length} de ${v.players.length}` };
    case 'accuse': return v.king === api.me ? { text: 'Decidí si acusás a alguien', me: true, tone: 'red' } : { text: `${api.name(v.king)} decide si acusa a alguien`, who: v.king };
    case 'cobro': return { text: 'Cobro de los sellos' };
  }
  return null;
}

export const crown: GameDef<State, View> = {
  id: 'crown',
  name: 'Heavy is the Crown',
  tagline: 'oro, traiciones y una corona',
  min: 4,
  max: 8,
  lateJoin: false,
  Art: ThroneRoom,
  Rules,
  create,
  act,
  view,
  results,
  tick,
  isDone: (st) => st.done,
  Screen,
  feedback,
  moment,
  now,
  debug: (st) => debugInfo(st),
};
