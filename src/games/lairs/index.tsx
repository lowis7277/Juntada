// LAIRS: cada uno arma un laberinto secreto y explora el del otro. Juego base, para 2.
import type { GameApi, GameDef, Moment } from '../../core/types';
import { act, create, debugLabels, isDone, results, view, type State, type View } from './logic';
import { feedback, Screen, statusLine, Summary } from './Screen';
import { img } from './img';

function Art() {
  return (
    <svg viewBox="0 0 120 80" width="120" height="80" aria-hidden="true">
      <rect x="4" y="4" width="112" height="72" rx="10" fill="#2a241d" stroke="#c8843a" strokeWidth="3" />
      <path d="M4 40h40M60 4v30M80 40h36M60 56v20M30 40v24" stroke="#e9dcb8" strokeWidth="4" strokeLinecap="round" />
      <image href={img.tok('chest')} x="70" y="46" width="26" height="26" />
      <image href={img.tok('blob')} x="14" y="10" width="26" height="26" />
      <image href={img.tok('orange')} x="40" y="46" width="22" height="22" />
    </svg>
  );
}

function moment(v: View, api: GameApi): Moment | null {
  if (v.phase === 'done' && v.final) {
    const top = v.final[0];
    return { key: 'done', eyebrow: 'Fin de la partida', title: top.pid === api.me ? '¡Ganaste!' : `Gana ${api.name(top.pid)}`, tone: top.pid === api.me ? 'green' : 'gold', who: top.pid };
  }
  if (v.phase === 'build') return { key: 'build', eyebrow: 'LAIRS', title: 'Armá tu laberinto', sub: 'En secreto. Después explorás el del otro.', tone: 'night', auto: 2500 };
  if (v.phase === 'explore' && v.cur === api.me) return { key: `turn-${v.turnNo}`, title: v.finalFor === api.me ? 'Tu último turno' : 'Tu turno', sub: 'Tocá una casilla vecina para avanzar o espiar.', tone: 'gold', who: api.me, forMe: true };
  if (v.phase === 'explore' && v.cur) return { key: `turn-${v.turnNo}`, title: `Explora ${api.name(v.cur)}`, tone: 'night', who: v.cur };
  return null;
}

export const lairs: GameDef<State, View> = {
  id: 'lairs',
  name: 'LAIRS',
  tagline: 'armá un laberinto, explorá el del otro',
  min: 2,
  max: 2,
  lateJoin: false,
  Art,
  Rules: Summary,
  create: (ids, opts) => create(ids, opts),
  act,
  view,
  isDone,
  results,
  Screen,
  compact: true,
  feedback,
  moment,
  now: statusLine,
  debug: (st) => ({ labels: debugLabels(st) }),
};
