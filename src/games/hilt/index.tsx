// Hilt: batallas de fuerza y destino. Gana quien junta 3 fichas del mismo color o una de cada uno.
import type { GameDef } from '../../core/types';
import { Art } from './art';
import { act, create, results, view, type State, type View } from './logic';
import { feedback, Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Se juega en batallas. Cada uno empieza con 10 cartas (más 1 por cada ficha que ya ganó). El que tiene el <b>Favor</b> elige el color de la ficha en juego.</li>
      <li>Por turnos, cada uno juega una carta boca arriba o pasa. Quien pasó no juega más en esa batalla. Si todos los demás pasaron, el último puede jugar todas las que quiera.</li>
      <li>Cuando todos pasan, gana la <b>fuerza</b> más alta: se lleva la ficha y el Favor, que ya cuenta como 1 en la próxima batalla. Empate: gana quien jugó menos cartas, después la carta más alta y después el orden desde el Favor.</li>
      <li>Las cartas no se roban entre batallas. Cuando solo queda uno con cartas, termina la ronda: se baraja todo y se reparte de nuevo.</li>
      <li>Gana quien junta <b>3 fichas del mismo color</b> o <b>una de cada color</b>.</li>
      <li><b>Destino:</b> Bait queda en la mesa en lugar de una carta de fuerza que jugaste, y esa vuelve a tu mano. Crows termina la batalla ya y gana quien va arriba. Doves la termina sin ganador. Fury duplica tus cartas de fuerza (una por batalla). Legend vale 10. Winter deja toda carta de fuerza en 1 (una por batalla).</li>
      <li>Si pasás sin cartas de fuerza en la mano, podés descartar toda la mano para acelerar el fin de la ronda.</li>
    </ol>
  );
}

export const hilt: GameDef<State, View> = {
  id: 'hilt',
  name: 'Hilt',
  tagline: 'cartas, faroles y fichas',
  min: 3,
  max: 6,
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
  debug: (st) => ({ labels: Object.fromEntries(st.seats.map((p) => [p, `${st.hands[p].length}c`])) }),
};
