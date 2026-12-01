// Cargo de Conciencia: una semana pescando cosas que no deberían existir, con culpas que pesan.
import type { GameDef } from '../../core/types';
import { CargoArt } from './art';
import { LIFEBOAT_REGRET, act, create, results, view, type State, type View } from './logic';
import { feedback, Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Son 6 días de pesca, de lunes a sábado. Cada día arranca tirando tus dados: los <b>frescos</b> sirven para pescar.</li>
      <li>El mar tiene tres honduras con tres cardúmenes cada una. Ves la <b>sombra</b> de lo que hay arriba: chico, mediano o grande. Más hondo, más difícil y más valioso.</li>
      <li>En tu turno en el mar, destapás lo de arriba de un cardumen y pagás su dificultad con dados frescos. Si no podés o no querés, gastás un dado y te llevás <b>resaca</b>.</li>
      <li>Antes de cada día decidís si salís al <b>mar</b> o vas al <b>muelle</b> a vender, colgar trofeos (×2 y ×3) y comprar cañas, reeles, provisiones o dados de aparejo.</li>
      <li>Las <b>culpas</b> se acumulan: todos saben cuántas tenés, pero no cuánto pesan. Con más culpas tenés más dados, lo de ley vale menos y los engendros valen más.</li>
      <li>Cuando todos pasan, termina el día. El último que queda tiene dos turnos más.</li>
      <li>Al final suman la bodega, la pared y la plata. El que carga más culpa (+{LIFEBOAT_REGRET} si se tiró al gomón) descuelga un trofeo.</li>
    </ol>
  );
}

export const cargo: GameDef<State, View> = {
  id: 'cargo',
  name: 'Cargo de Conciencia',
  tagline: 'pesca, culpa y desvarío',
  min: 2,
  max: 5,
  lateJoin: false,
  Art: () => <CargoArt />,
  Rules,
  create: (ids) => create(ids),
  act: (st, pid, a) => act(st, pid, a),
  view: (st, pid) => view(st, pid),
  results,
  isDone: (st) => st.done,
  Screen,
  feedback,
};
