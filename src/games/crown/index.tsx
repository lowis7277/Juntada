// Heavy is the Crown: intriga en la corte, oro, traiciones y una corona que pesa.
// Reglas y cartas: docs/heavy-is-the-crown.md
import type { GameDef } from '../../core/types';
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
      <li>Al final de la ronda 4, gana el rey.</li>
    </ol>
  );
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
  debug: (st) => debugInfo(st),
};
