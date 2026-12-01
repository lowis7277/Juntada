// Noche de Lobos: roles ocultos, la app hace de narradora.
import type { GameDef } from '../../core/types';
import { Village } from './art';
import { act, create, results, tick, view, type State, type View } from './logic';
import { ROLES } from './roles';
import { feedback, Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Cada uno recibe un rol secreto. Antes de repartir, el anfitrión elige qué roles se juegan: la app sugiere una mezcla equilibrada según cuántos son y muestra un medidor de balance.</li>
      <li>La app hace de narradora: nadie se queda afuera moderando.</li>
      <li><b>De noche</b> todos tocan algo en el celu, así nadie se delata. La manada elige a quién comerse; los roles con poderes los usan.</li>
      <li><b>De día</b> se discute en voz alta y después se vota en el celu. El más votado se va del pueblo (con empate, nadie).</li>
      <li>Al morir se revela tu rol. Los muertos ven todo, pero no hablan.</li>
      <li>Gana el pueblo si no quedan lobos; ganan los lobos si son tantos como el resto. Algunos roles (Lobo solitario, enamorados) ganan por su cuenta.</li>
      <li>Roles: {Object.values(ROLES).map((r) => r.name).join(', ')}.</li>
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
  debug: (st) => ({ labels: Object.fromEntries(st.players.map((p) => [p, st.role[p] ? `${st.alive[p] ? '' : '† '}${ROLES[st.role[p]].name.toLowerCase()}` : ''])) }),
};
