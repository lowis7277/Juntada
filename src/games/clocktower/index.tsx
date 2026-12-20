// Blood on the Clocktower (Trouble Brewing): roles ocultos con un Narrador de carne y hueso.
import type { GameApi, GameDef, Moment, NowLine } from '../../core/types';
import { CHARS } from './chars';
import { act, create, results, tick, view, type State, type View } from './logic';
import { Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li><b>Un Narrador</b> no juega: lleva la partida desde su celu (el libro, la noche, quién muere). Se juega de 5 a 15, más el Narrador.</li>
      <li>Cada uno tiene un personaje secreto. <b>Bueno:</b> Aldeanos y Forasteros. <b>Malo:</b> Esbirros y el Demonio (Diablillo).</li>
      <li><b>De noche</b> todos cierran los ojos. El Narrador despierta a cada personaje tocándole el hombro: en su celu elige o ve lo que le muestra.</li>
      <li><b>De día</b> se charla en voz alta. Los vivos nominan (una vez por día cada uno) y todos votan en el celu. Hace falta la mitad de los vivos; el más votado va al patíbulo y se ejecuta al terminar el día. Con empate, nadie.</li>
      <li>Los muertos siguen jugando y hablando, pero no nominan y tienen <b>un solo voto</b> para el resto de la partida.</li>
      <li>Gana el bueno si muere el Demonio. Gana el malo si quedan 2 vivos.</li>
      <li>Borrachos y envenenados no tienen poder y no lo saben: lo que les dicen puede ser falso.</li>
      <li>Personajes: {Object.values(CHARS).map((c) => c.name).join(', ')}.</li>
      <li><a href="https://wiki.bloodontheclocktower.com/Trouble_Brewing" target="_blank" rel="noreferrer">Reglas oficiales (wiki, en inglés)</a></li>
    </ol>
  );
}

const who = (api: GameApi, id: string) => (id === api.me ? 'vos' : api.name(id));

function moment(v: View, api: GameApi): Moment | null {
  switch (v.phase) {
    case 'night': return { key: `night-${v.day}`, eyebrow: `Noche ${v.day}`, title: 'Cae la noche', sub: 'Cerrá los ojos. Si el Narrador te toca el hombro, mirá tu celu.', tone: 'night', auto: 2500 };
    case 'day': {
      const open = v.noms.find((n) => n.open);
      if (open) return { key: `nom-${v.day}-${v.noms.length}`, eyebrow: `Día ${v.day}`, title: `${who(api, open.by)} nomina a ${who(api, open.target)}`, sub: 'Defensa en voz alta y después a votar.', tone: 'red', who: open.target, auto: 2500 };
      const d = v.dawn ?? [];
      return { key: `day-${v.day}`, eyebrow: `Día ${v.day}`, title: 'Amanece', sub: d.length ? `Murió ${d.map((p) => who(api, p)).join(' y ')}.` : 'Nadie murió esta noche.', tone: 'day', who: d.length === 1 ? d[0] : undefined };
    }
    case 'done': return { key: 'done', title: v.winner === 'bueno' ? 'Gana el bueno' : 'Gana el malo', sub: v.isNarr ? undefined : v.won ? '¡Ganaste!' : 'Esta vez no.', tone: v.isNarr ? 'gold' : v.won ? 'green' : 'red' };
    default: return null;
  }
}

function now(v: View, api: GameApi): NowLine | null {
  switch (v.phase) {
    case 'setup': return v.isNarr ? { text: 'Elegí los personajes y repartí', me: true } : { text: `${api.name(v.narr)} arma la partida` };
    case 'reveal': return v.isNarr ? { text: `Listos ${v.readyCount} de ${v.seats.length}`, me: true } : v.me.ready ? { text: 'Esperando al Narrador' } : { text: 'Mirá tu personaje y tocá "Listo"', me: true };
    case 'night': return v.isNarr ? { text: 'Llevá la noche paso a paso', tone: 'night', me: true } : { text: 'Es de noche: ojos cerrados', tone: 'night' };
    case 'day': {
      const open = v.noms.find((n) => n.open);
      if (open) return v.me.canVote && !(api.me in open.votes) ? { text: `¿Votás a ${who(api, open.target)}?`, me: true, tone: 'red' } : { text: `Votación: ${who(api, open.target)}`, tone: 'red' };
      return { text: v.block ? `En el patíbulo: ${who(api, v.block)}` : 'A charlar y nominar' };
    }
    case 'done': return { text: v.winner === 'bueno' ? 'Ganó el bueno' : 'Ganó el malo' };
  }
}

export const clocktower: GameDef<State, View> = {
  id: 'clocktower',
  name: 'Blood on the Clocktower',
  tagline: 'roles ocultos con Narrador',
  min: 6,
  max: 16,
  lateJoin: false,
  Art: () => <span style={{ fontSize: 56 }} aria-hidden="true">🕰️</span>,
  Rules,
  create: (ids) => create(ids),
  act,
  view: (st, p) => view(st, p),
  results,
  tick,
  isDone: (st) => st.phase === 'done',
  Screen,
  moment,
  now,
  debug: (st) => ({ labels: Object.fromEntries(st.players.map((p) => [p, p === st.narr ? 'narrador' : st.char[p] ? `${st.alive[p] ? '' : '† '}${CHARS[st.char[p]].name.toLowerCase()}` : ''])) }),
};
