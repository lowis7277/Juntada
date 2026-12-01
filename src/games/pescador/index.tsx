// El Pescador: uno pesca, todos mienten menos el pez rojo.
import { Lake } from '../../components/art';
import type { GameDef } from '../../core/types';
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
  debug: (st) => (st.r && !st.done ? { pescador: st.r.pesc, red: st.r.red } : null),
};
