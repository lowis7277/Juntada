// Noche de Lobos: roles ocultos, la app hace de narradora.
import type { GameApi, GameDef, Moment, NowLine } from '../../core/types';
import { Village } from './art';
import { act, create, results, tick, view, type State, type View } from './logic';
import { ROLES } from './roles';
import { feedback, Screen, WIN_TEXT } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Cada uno recibe un rol secreto. Antes de repartir, el anfitrión elige qué roles se juegan: la app sugiere una mezcla equilibrada según cuántos son y muestra un medidor de balance.</li>
      <li>La app hace de narradora: nadie se queda afuera moderando.</li>
      <li><b>De noche</b> todos tocan algo en el celu, así nadie se delata. La manada elige a quién comerse; los roles con poderes los usan.</li>
      <li><b>De día</b> se discute en voz alta y después se vota en el celu. El más votado se va del pueblo (con empate, nadie).</li>
      <li>Al morir se revela tu rol. Los muertos ven todo, pero no hablan.</li>
      <li>Gana el pueblo si no quedan lobos; ganan los lobos si son tantos como el resto. Algunos roles (Lobo solitario, enamorados) ganan por su cuenta.</li>
      <li>Roles: {Object.values(ROLES).map((r) => r.name).join(', ')}.</li>
    </ol>
  );
}

const who = (api: GameApi, id: string) => (id === api.me ? 'Vos' : api.name(id));

/** Los momentos del juego. Solo dependen de lo público (fase, día, muertes, ganador). */
function moment(v: View, api: GameApi): Moment | null {
  switch (v.phase) {
    case 'night': return { key: `night-${v.day}`, eyebrow: `Noche ${v.day}`, title: 'Cae la noche', sub: 'El pueblo duerme… y alguien no. Todos miren su celu y toquen algo.', tone: 'night' };
    case 'morning': {
      const died = v.morning?.died ?? [];
      return { key: `morning-${v.day}`, eyebrow: `Día ${v.day}`, title: 'Amanece', sub: died.length ? `${died.map((d) => who(api, d)).join(' y ')} no ${died.length > 1 ? 'se despertaron' : died[0] === api.me ? 'te despertaste' : 'se despertó'}.` : 'Nadie murió esta noche.', tone: 'day', who: died.length === 1 ? died[0] : undefined };
    }
    case 'day': return { key: `day-${v.day}`, eyebrow: `Día ${v.day}`, title: 'A discutir', sub: `${Math.round(v.dayMs / 60000)} minutos para encontrar a los lobos.`, tone: 'day' };
    case 'vote': return { key: `vote-${v.day}`, eyebrow: `Día ${v.day}`, title: 'A votar', sub: 'El más votado se va del pueblo.', tone: 'gold', forMe: v.me.canVote };
    case 'hunter': return v.hunter ? { key: `hunter-${v.day}-${v.hunter.pid}`, title: v.hunter.pid === api.me ? '¡Disparale a alguien!' : '¡El cazador dispara!', sub: v.hunter.pid === api.me ? 'Antes de caer, elegí a quién te llevás.' : `${api.name(v.hunter.pid)} era el Cazador.`, tone: 'red', who: v.hunter.pid, forMe: v.hunter.pid === api.me } : null;
    case 'done': return v.winner ? { key: 'done', title: WIN_TEXT[v.winner], sub: v.won ? '¡Ganaste!' : 'Esta vez no.', tone: v.won ? 'green' : 'red' } : null;
    default: return null;
  }
}

function now(v: View, api: GameApi): NowLine | null {
  const left = v.actorIds.length - v.doneIds.length;
  switch (v.phase) {
    case 'setup': return api.isHost ? { text: 'Elegí los roles y repartí', me: true } : { text: 'El anfitrión está eligiendo los roles' };
    case 'reveal': return v.me.ready ? { text: `Esperando a ${left} ${left === 1 ? 'jugador' : 'jugadores'}` } : { text: 'Mirá tu rol en secreto y tocá "Listo"', me: true };
    case 'night':
      if (!v.me.alive) return { text: `Los vivos eligen: faltan ${left}`, tone: 'night' };
      return v.doneIds.includes(api.me) ? { text: `Ya elegiste. Faltan ${left}`, tone: 'night' } : { text: 'Es de noche: elegí en tu celu', tone: 'night', me: true };
    case 'witch': return { text: 'La noche sigue…', tone: 'night' };
    case 'morning': return { text: 'Amanece en el pueblo' };
    case 'day': return { text: 'A discutir en voz alta: ¿quién es lobo?' };
    case 'vote': return v.me.canVote && !v.me.vote ? { text: 'Votá a quién echar del pueblo', me: true } : { text: `Votaron ${v.votedCount} de ${v.voters}` };
    case 'hunter': return v.hunter ? (v.hunter.pid === api.me ? { text: 'Elegí a quién dispararle', me: true, tone: 'red' } : { text: `${api.name(v.hunter.pid)} (Cazador) elige a quién dispararle`, who: v.hunter.pid, tone: 'red' }) : null;
    case 'done': return v.winner ? { text: WIN_TEXT[v.winner] } : null;
  }
}

export const lobos: GameDef<State, View> = {
  id: 'lobos',
  name: 'Noche de Lobos',
  tagline: 'roles ocultos, la app narra',
  min: 5,
  max: 10,
  lateJoin: false,
  Art: () => <Village />,
  Rules,
  create: (ids) => create(ids),
  act,
  view: (st, p) => view(st, p),
  results,
  tick,
  isDone: (st) => st.phase === 'done',
  Screen,
  feedback,
  moment,
  now,
  debug: (st) => ({ labels: Object.fromEntries(st.players.map((p) => [p, st.role[p] ? `${st.alive[p] ? '' : '† '}${ROLES[st.role[p]].name.toLowerCase()}` : ''])) }),
};
