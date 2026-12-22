// Wavelength: un solo celu con el dial, la tarjeta y los puntos. La pista se dice en voz alta.
import type { GameDef } from '../../core/types';
import { fx } from '../../lib/fx';
import { store } from '../../lib/util';
import { BoxArt } from './art';
import { act, bandOf, create, keyOf, results, view, type State, type View } from './logic';
import { Rules } from './rules';
import { Screen } from './Screen';

/** Las tarjetas que ya se jugaron en este celu, para no repetirlas en la próxima partida. */
const USED = 'wavelength.used';

export const wavelength: GameDef<State, View> = {
  id: 'wavelength',
  name: 'Wavelength',
  tagline: 'una pista, una aguja y a discutir: ¿dónde cae entre los dos extremos?',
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
    if (ok && a.t === 'given') store.set(USED, [...store.get<string[]>(USED, []).filter((x) => x !== keyOf(st.card)), keyOf(st.card)].slice(-120));
    return ok;
  },
  view: (st) => view(st),
  results,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback: (a, b) => {
    if (a.ti === b.ti) return;
    if (b.phase === 'done') fx.play('win');
    else if (b.phase === 'result') fx.play(bandOf(b.dial, b.target!) >= 3 ? 'chime' : 'pop');
    else fx.play('tap');
  },
  now: (v) => ({ text: v.phase === 'setup' ? 'Armando la partida' : v.phase === 'done' ? 'Terminó la partida' : `Ronda ${v.round}` }),
};
