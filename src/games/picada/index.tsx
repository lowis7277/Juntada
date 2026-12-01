// La Picada: llega una fuente y cada uno agarra en secreto. Si no alcanza, pierden los más glotones.
// Diseño completo en docs/la-picada.md
import type { GameDef } from '../../core/types';
import { DishArt } from './art';
import { act, create, results, view, type State, type View } from './logic';
import { feedback, Screen } from './Screen';

function Art() {
  return (
    <svg className="lake" viewBox="0 0 400 220" role="img" aria-label="Una mesa con mantel a cuadros y fuentes de empanadas, pizza y flan">
      <defs><pattern id="pc-mantel" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#3b1f1a" /><rect width="16" height="16" fill="#7a2a28" /><rect x="16" y="16" width="16" height="16" fill="#7a2a28" /></pattern></defs>
      <rect width="400" height="220" fill="url(#pc-mantel)" />
      <foreignObject x="0" y="0" width="400" height="220">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', gap: 4 }}>
          <DishArt id="empanadas" s={120} /><DishArt id="pizza" s={130} /><DishArt id="flan" s={110} />
        </div>
      </foreignObject>
    </svg>
  );
}

function Rules() {
  return (
    <ol>
      <li>Llega una fuente con cierta cantidad de porciones. Cada uno elige en secreto cuántas agarra: 0, 1, 2 o 3.</li>
      <li>Si alcanza, cada uno suma lo que agarró. Si agarran justo lo que había, todos suman 1 más.</li>
      <li>Si no alcanza, se arma la pelea: los que agarraron más que nadie no comen y pierden 1.</li>
      <li>Antes de elegir, hablen: prometan, amenacen, mientan. Nada obliga.</li>
      <li>Cada uno tiene 2 cubiertos especiales de una sola vez: Servilleta, Plato doble, Táper o Mirón.</li>
      <li>Son 8 rondas. La última es la última porción: vale 5 si la agarra uno solo.</li>
    </ol>
  );
}

export const picada: GameDef<State, View> = {
  id: 'picada',
  name: 'La Picada',
  tagline: 'glotonería y promesas rotas',
  min: 4,
  max: 8,
  lateJoin: false,
  Art,
  Rules,
  create: (ids) => create(ids),
  act,
  view: (st, p) => view(st, p),
  results,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback,
};
