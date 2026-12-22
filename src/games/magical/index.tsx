// Magical Athlete: los puntos del juego impreso, en un solo celu.
import type { GameDef } from '../../core/types';
import { fx } from '../../lib/fx';
import { BoxArt } from './art';
import { PRIZES, act, create, results, view, type State, type View } from './logic';
import { Rules } from './rules';
import { Screen } from './Screen';

const sum = (v: View) => v.rows.reduce((n, r) => n + r.pts, 0);

export const magical: GameDef<State, View> = {
  id: 'magical',
  name: 'Magical Athlete',
  tagline: 'con el juego impreso: el celu lleva los puntos',
  onePhone: true,
  compact: true,
  min: 1,
  max: 16,
  lateJoin: false,
  Art: BoxArt,
  Rules,
  create,
  act,
  view,
  results,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback: (a, b) => {
    if (a.ti === b.ti) return;
    if (b.phase === 'done') fx.play('win');
    else if (b.race > a.race) fx.play('chime');
    else fx.play(sum(b) > sum(a) ? 'pop' : 'tap');
  },
  now: (v) => ({ text: v.phase === 'setup' ? 'Armando la partida' : v.phase === 'done' ? 'Terminó la partida' : `Carrera ${v.race + 1} de ${PRIZES.length}` }),
};
