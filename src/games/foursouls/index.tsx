// The Binding of Isaac: Four Souls (2ª edición), juego base, de 2 a 6. Diseño en docs/four-souls.md.
import type { GameApi, GameDef, Moment } from '../../core/types';
import { img } from './img';
import { act, create, debugLabels, isDone, results, tick, view, type State, type View } from './logic';
import { feedback, Screen, statusLine } from './Screen';

function Art() {
  return <img src={img.card('c/isaac')} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }} />;
}

function Rules() {
  return (
    <ol>
      <li>Gana el primero que junta <b>4 almas</b>: se ganan matando jefes y con algunas cartas.</li>
      <li>En tu turno looteás 1 y podés jugar <b>1 loot</b>, <b>atacar 1 vez</b> y <b>comprar 1 vez</b> (10¢).</li>
      <li>Atacás tirando un dado: con la evasión del monstruo o más, le pegás; si no, te pega.</li>
      <li>Cuando alguien juega algo o tira, todos pueden responder durante 15 segundos (lo último se resuelve primero).</li>
      <li>Si morís, pagás un loot, 1¢ y un objeto, y volvés al final del turno.</li>
      <li>Mantené apretada cualquier carta para leerla en castellano.</li>
    </ol>
  );
}

/** Los momentos del juego: solo lo público. */
function moment(v: View, api: GameApi): Moment | null {
  if (v.phase === 'done' && v.winner) return { key: 'done', eyebrow: 'Fin de la partida', title: v.winner === api.me ? '¡Ganaste!' : `Gana ${api.name(v.winner)}`, tone: v.winner === api.me ? 'green' : 'gold', who: v.winner, auto: 3000 };
  if (v.phase === 'play' && v.cur) {
    if (v.cur === api.me) return { key: `turn-${v.turnNo}`, title: 'Tu turno', sub: 'Looteás 1. Después: loot, ataque y compra.', tone: 'gold', who: api.me, forMe: true, auto: 1800 };
    return { key: `turn-${v.turnNo}`, title: `Turno de ${api.name(v.cur)}`, tone: 'night', who: v.cur, auto: 1400 };
  }
  return null;
}

export const foursouls: GameDef<State, View> = {
  id: 'foursouls',
  name: 'Four Souls',
  tagline: 'matar monstruos y juntar almas',
  min: 2,
  max: 6,
  lateJoin: false,
  Art,
  Rules,
  create: (ids, opts) => create(ids, opts),
  act,
  view,
  isDone,
  results,
  tick,
  Screen,
  compact: true,
  feedback,
  moment,
  now: statusLine,
  debug: (st) => ({ labels: debugLabels(st) }),
};
