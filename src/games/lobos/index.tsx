// Noche de Lobos: roles ocultos, la app hace de narradora.
import type { GameDef } from '../../core/types';
import { Village } from './art';
import { act, create, results, tick, view, type State, type View } from './logic';
import { feedback, Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Cada uno recibe un rol secreto: <b>Lobo</b>, <b>Vidente</b>, <b>Curandera</b>, <b>Cazador</b> o <b>Aldeano</b>. La app hace de narradora: nadie se queda afuera moderando.</li>
      <li><b>De noche</b> todos tocan algo en el celu, así nadie se delata. Los lobos eligen a quién comerse, la vidente descubre si alguien es lobo y la curandera protege a alguien.</li>
      <li><b>De día</b> se discute en voz alta y después se vota en el celu. El más votado se va del pueblo (con empate, nadie).</li>
      <li>Al morir se revela tu rol. El Cazador, al caer, le dispara a alguien. Los muertos ven todo, pero no hablan.</li>
      <li>Gana el pueblo si echa a todos los lobos. Ganan los lobos si llegan a ser tantos como el resto.</li>
    </ol>
  );
}

export const lobos: GameDef<State, View> = {
  id: 'lobos',
  name: 'Noche de Lobos',
  tagline: 'roles ocultos, la app narra',
  min: 5,
  max: 10,
  lateJoin: false,
  Art: () => <Village />,
  Rules,
  create: (ids) => create(ids),
  act,
  view: (st, p) => view(st, p),
  results,
  tick,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback,
  debug: (st) => ({ labels: Object.fromEntries(st.players.map((p) => [p, (st.alive[p] ? '' : '† ') + { lobo: 'lobo', vidente: 'vidente', curandera: 'curandera', cazador: 'cazador', aldeano: '' }[st.role[p]]])) }),
};
