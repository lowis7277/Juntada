// Truco argentino, sin flor: mano a mano, en parejas o en tríos.
import type { GameApi, GameDef, Moment, NowLine } from '../../core/types';
import { Card } from './art';
import { act, create, results, teamName, view, type State, type View } from './logic';
import { feedback, Screen } from './Screen';

function Art() {
  return (
    <svg className="lake" viewBox="0 0 400 220" role="img" aria-label="Paño verde con tres cartas españolas y fósforos">
      <defs><radialGradient id="tr-felt" cx="50%" cy="40%" r="70%"><stop offset="0" stopColor="#24704a" /><stop offset="1" stopColor="#123a26" /></radialGradient></defs>
      <rect width="400" height="220" fill="url(#tr-felt)" />
      <rect x="6" y="6" width="388" height="208" rx="14" fill="none" stroke="#5b3a1e" strokeWidth="6" />
      <foreignObject x="0" y="0" width="400" height="220">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, height: '100%' }}>
          <span style={{ transform: 'rotate(-12deg)' }}><Card id="1-espada" w={70} /></span>
          <span style={{ transform: 'translateY(-10px)' }}><Card id="1-basto" w={70} /></span>
          <span style={{ transform: 'rotate(12deg)' }}><Card id="7-oro" w={70} /></span>
        </div>
      </foreignObject>
    </svg>
  );
}

function Rules() {
  return (
    <ol>
      <li>Se juega mano a mano, en parejas o en tríos, con la baraja española de 40 cartas y sin flor. El anfitrión elige si es a 15 o a 30.</li>
      <li>Cada uno recibe 3 cartas. Se juegan hasta 3 bazas: gana la mano el que gana 2 (las pardas se resuelven como siempre).</li>
      <li>Orden de las cartas: ancho de espada, ancho de basto, siete de espada, siete de oro, treses, doses, anchos falsos, reyes, caballos, sotas, sietes falsos, seis, cinco y cuatro.</li>
      <li>En la primera baza se puede cantar envido, real envido o falta envido. La app calcula los tantos.</li>
      <li>Cuando quieras: truco, retruco y vale cuatro. El que acepta es el único que puede subir.</li>
      <li>Las señas se hacen en la mesa, como siempre. La app solo muestra tus cartas.</li>
    </ol>
  );
}

/** Fin de cada mano y de la partida. Los gritos ("¡Truco!") ya los muestra la pantalla del juego. */
function moment(v: View): Moment | null {
  if (v.done && v.winner !== null) return { key: 'done', title: v.winner === v.myTeam ? '¡Ganaron!' : 'Perdieron', sub: ` llegó a ${v.target}.`, tone: v.winner === v.myTeam ? 'green' : 'red' };
  const o = v.hand?.over;
  if (o) return { key: `over-${v.handNo}`, eyebrow: `Mano ${v.handNo}`, title: o.winner === v.myTeam ? '¡Mano para ustedes!' : `Mano para el `+ (o.winner === 0 ? 'equipo A' : 'equipo B'), sub: `+${o.points} · ${o.why}`, tone: o.winner === v.myTeam ? 'gold' : 'blue' };
  return null;
}

function now(v: View, api: GameApi): NowLine | null {
  if (v.done) return null;
  if (v.can.target) return { text: 'Elegí a cuánto se juega', me: true };
  const h = v.hand; if (!h) return { text: 'El anfitrión elige a cuánto se juega' };
  if (h.over) return { text: `Mano para ${teamName(h.over.winner)} (+${h.over.points})` };
  if (v.can.answer) return { text: v.can.answer === 'truco' ? 'Te cantaron truco: ¿quiero o no quiero?' : 'Te cantaron envido: respondé', me: true, tone: 'red' };
  if (h.trucoPending || h.envido.pending) return { text: 'Esperando la respuesta…' };
  return h.turn === api.me ? { text: 'Te toca jugar una carta', me: true } : { text: `Juega ${api.name(h.turn)}`, who: h.turn };
}

export const truco: GameDef<State, View> = {
  id: 'truco',
  name: 'Truco',
  tagline: 'sin flor, a 15 o a 30',
  min: 2,
  max: 6,
  counts: [2, 4, 6],
  lateJoin: false,
  Art,
  Rules,
  create: (ids) => create(ids),
  act,
  view,
  results,
  isDone: (st) => st.done,
  Screen,
  feedback,
  moment,
  now,
  debug: (st) => ({ pescador: st.hand && !st.hand.over ? st.hand.turn : undefined }),
};
