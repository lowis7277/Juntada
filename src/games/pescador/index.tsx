// El Pescador: uno pesca, todos mienten menos el pez rojo.
import { Lake } from '../../components/art';
import type { GameApi, GameDef, Moment, NowLine } from '../../core/types';
import { act, create, results, view, type State, type View } from './logic';
import { feedback, Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Cada ronda uno es el <b>pescador</b>: lee la pregunta en voz alta. Él no ve la respuesta.</li>
      <li>Los demás son <b>peces</b> y ven la respuesta en secreto. Uno solo es el <b>pez rojo</b> y dice la verdad. Los <b>peces azules</b> inventan respuestas falsas pero creíbles.</li>
      <li>Los peces responden en voz alta, en el orden que muestra la app.</li>
      <li>El pescador pesca de a un pez. Cada azul pescado suma 1 al botín.</li>
      <li>Puede plantarse cuando quiera y guardar el botín. Si pesca al rojo, pierde todo. Si pesca a todos los azules, se lo lleva.</li>
      <li>Los peces también suman: cada azul que sigue en el agua al final de la ronda suma 1, y el rojo suma 1 si lo pescan.</li>
      <li>Cada uno es pescador 2 veces. Gana quien tenga más puntos.</li>
    </ol>
  );
}

/** Cada ronda arranca anunciando quién pesca; al final, la revelación. Nada secreto (el rojo no se nombra). */
function moment(v: View, api: GameApi): Moment | null {
  if (v.done) return { key: 'done', title: 'Fin de la pesca', sub: 'Así quedaron los puntos.', tone: 'gold' };
  if (v.phase === 'reveal') return { key: `reveal-${v.ti}`, title: v.result?.type === 'red' ? '¡Pescó al rojo!' : v.result?.type === 'all' ? '¡Pescó a todos los azules!' : v.result?.type === 'stop' ? 'Se plantó' : 'Fin de la ronda', tone: v.result?.type === 'red' ? 'red' : 'blue' };
  return { key: `round-${v.ti}`, eyebrow: `Ronda ${v.ti + 1} de ${v.turns}`, title: v.pesc === api.me ? 'Sos el pescador' : `Pesca ${api.name(v.pesc)}`, sub: v.pesc === api.me ? 'Escuchá las respuestas y pescá a los azules.' : 'Mantené apretado para ver tu color y la respuesta.', tone: 'blue', who: v.pesc, forMe: v.pesc === api.me };
}

function now(v: View, api: GameApi): NowLine | null {
  if (v.done) return null;
  if (v.phase === 'reveal') return { text: 'Revelación: así terminó la ronda' };
  return v.pesc === api.me ? { text: 'Pescá un pez o plantate', me: true } : { text: `Pesca ${api.name(v.pesc)}`, who: v.pesc };
}

export const pescador: GameDef<State, View> = {
  id: 'pescador',
  name: 'El Pescador',
  tagline: 'preguntas y mentiras',
  min: 4,
  max: 8,
  lateJoin: false,
  Art: () => <Lake />,
  Rules,
  create,
  act,
  view,
  results,
  isDone: (st) => st.done,
  Screen,
  feedback,
  moment,
  now,
  debug: (st) => (st.r && !st.done ? { pescador: st.r.pesc, red: st.r.red } : null),
};
