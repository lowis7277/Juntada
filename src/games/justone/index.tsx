// Just One: un solo celu para la palabra y los puntos; las pistas van en papel.
import type { GameDef } from '../../core/types';
import { fx } from '../../lib/fx';
import { store } from '../../lib/util';
import { BoxArt } from './art';
import { act, create, results, view, wordOf, type State, type View } from './logic';
import { Rules } from './rules';
import { Screen } from './Screen';

/** Las palabras que ya se jugaron en este celu, para no repetirlas en la próxima partida. */
const USED = 'justone.used';

export const justone: GameDef<State, View> = {
  id: 'justone',
  name: 'Just One',
  tagline: 'con papel y marcador: el celu muestra la palabra y lleva los puntos',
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
    const w = ok && a.t === 'pick' ? wordOf(st) : null;
    // Se guardan las últimas 400: con más de 550 palabras, siempre alcanza para armar una partida nueva.
    if (w) store.set(USED, [...store.get<string[]>(USED, []).filter((x) => x !== w), w].slice(-400));
    return ok;
  },
  view: (st) => view(st),
  results,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback: (a, b) => {
    if (a.ti === b.ti) return;
    if (b.phase === 'done') fx.play('win');
    else if (b.phase === 'result') fx.play(b.last === 'ok' ? 'chime' : 'pop');
    else fx.play('tap');
  },
  now: (v) => ({ text: v.phase === 'setup' ? 'Armando la partida' : v.phase === 'done' ? 'Terminó la partida' : `Quedan ${v.left}` }),
};
