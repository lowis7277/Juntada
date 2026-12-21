// Cartógrafos: el mazo y los objetivos para jugar con los mapas impresos. Un solo celu, en el medio de la mesa.
import type { GameDef } from '../../core/types';
import { fx } from '../../lib/fx';
import { BoxArt } from './art';
import { CARDS, SEASONS } from './cards';
import { act, create, results, view, type State, type View } from './logic';
import { Rules } from './rules';
import { Screen } from './Screen';

export const cartografos: GameDef<State, View> = {
  id: 'cartografos',
  name: 'Cartógrafos',
  tagline: 'con los mapas impresos: el celu hace de mazo, en el medio',
  onePhone: true,
  compact: true,
  min: 1,
  max: 16,
  lateJoin: false,
  Art: BoxArt,
  Rules,
  create: (ids) => create(ids),
  act,
  view: (st) => view(st),
  results,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback: (a, b) => {
    if (a.ti === b.ti) return;
    if (b.phase === 'done') { fx.play('win'); return; }
    if (b.phase === 'score') { fx.play('chime'); return; }
    const last = b.shown[b.shown.length - 1];
    if (b.shown.length > a.shown.length && last) { const amb = CARDS[last].kind === 'ambush'; fx.play(amb ? 'alarm' : 'pop'); if (amb) fx.vib(80); } else fx.play('tap');
  },
  now: (v) => ({ text: v.phase === 'setup' ? 'Armando la partida' : v.phase === 'done' ? 'Terminó la partida' : SEASONS[v.season].name }),
};
