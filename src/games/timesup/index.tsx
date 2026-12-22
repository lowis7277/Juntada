// Time's Up: un solo celu que pasa de mano en mano. Es el mazo, el reloj y el tanteador.
import type { GameDef } from '../../core/types';
import { fx } from '../../lib/fx';
import { store } from '../../lib/util';
import { BoxArt } from './art';
import { ROUNDS, act, create, results, tick, view, type State, type View } from './logic';
import { Rules } from './rules';
import { Screen } from './Screen';

/** Los personajes que ya salieron en este celu, para no repetirlos en la próxima partida. */
const USED = 'timesup.used';

export const timesup: GameDef<State, View> = {
  id: 'timesup',
  name: "Time's Up",
  tagline: 'los mismos personajes tres veces: hablando, con una palabra y con mímica',
  onePhone: true,
  compact: true,
  min: 1,
  max: 16,
  lateJoin: false,
  Art: BoxArt,
  Rules,
  create: (ids) => create(ids, store.get<string[]>(USED, [])),
  act: (st, pid, a, ctx) => {
    const ok = act(st, pid, a, ctx);
    if (ok && (a.t === 'start' || a.t === 'swap')) store.set(USED, [...new Set([...store.get<string[]>(USED, []), ...st.all])].slice(-300));
    return ok;
  },
  tick,
  view: (st) => view(st),
  results,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback: (a, b) => {
    if (a.ti === b.ti) return;
    if (b.phase === 'done') fx.play('win');
    else if (a.phase === 'play' && b.phase === 'review') { if (b.last) { fx.play('alarm'); fx.vib([200, 100, 200, 100, 400]); } else fx.play('chime'); }
    else if (a.phase === 'play' && b.phase === 'play' && b.left < a.left) fx.play('coin');
    else fx.play('tap');
  },
  now: (v) => ({ text: v.phase === 'setup' ? 'Armando la partida' : v.phase === 'done' ? 'Terminó la partida' : `Ronda ${v.round + 1} de ${ROUNDS}` }),
};
