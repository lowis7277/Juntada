// Blood on the Clocktower (Trouble Brewing): roles ocultos. La app la usa solo el Narrador, en su celu.
import type { GameApi, GameDef, Moment, NowLine } from '../../core/types';
import { CHARS } from './chars';
import { act, create, results, view, type State, type View } from './logic';
import { Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li><b>La app la usa solo el Narrador</b>, en su celu. Los jugadores no la necesitan. El Narrador no juega: entra solo a la sala y escribe los nombres en el orden de la ronda. Se juega de 5 a 15, más el Narrador.</li>
      <li><b>Para repartir</b>, el celu pasa de mano en mano: cada uno mantiene apretado para ver su personaje en secreto. Conviene tener impresa la hoja con los personajes para que circule en la mesa.</li>
      <li>Cada uno tiene un personaje secreto. <b>Bueno:</b> Aldeanos y Forasteros. <b>Malo:</b> Esbirros y el Demonio (Diablillo).</li>
      <li><b>De noche</b> todos cierran los ojos. El Narrador despierta a cada personaje tocándole el hombro: le señala a quién elige y el Narrador le muestra la info dando vuelta su pantalla.</li>
      <li><b>De día</b> se charla en voz alta. Los vivos nominan (una vez por día cada uno, y cada uno puede ser nominado una vez por día). Se vota a mano alzada: el Narrador gira la mano desde el de al lado del nominado hasta el nominado, y carga quiénes votaron. Hace falta la mitad de los vivos; el más votado va al patíbulo y se ejecuta al terminar el día. Con empate, nadie.</li>
      <li>Los muertos siguen jugando y hablando, pero no nominan y tienen <b>un solo voto</b> para el resto de la partida.</li>
      <li>Gana el bueno si muere el Demonio. Gana el malo si quedan 2 vivos.</li>
      <li>Borrachos y envenenados no tienen poder y no lo saben: lo que les dicen puede ser falso.</li>
      <li>Personajes: {Object.values(CHARS).map((c) => c.name).join(', ')}.</li>
      <li><a href="https://wiki.bloodontheclocktower.com/Trouble_Brewing" target="_blank" rel="noreferrer">Reglas oficiales (wiki, en inglés)</a></li>
    </ol>
  );
}

const nm = (v: View, id: string) => v.names[id] ?? '?';

function moment(v: View): Moment | null {
  if (!v.isNarr) return null;
  switch (v.phase) {
    case 'night': return { key: `night-${v.day}`, eyebrow: `Noche ${v.day}`, title: 'Cae la noche', sub: 'Pedí que cierren los ojos.', tone: 'night', auto: 2500 };
    case 'day': {
      const d = v.dawn ?? [];
      return { key: `day-${v.day}`, eyebrow: `Día ${v.day}`, title: 'Amanece', sub: d.length ? `Murió ${d.map((p) => nm(v, p)).join(' y ')}. Anuncialo.` : 'Nadie murió esta noche.', tone: 'day', auto: 2500 };
    }
    case 'done': return { key: 'done', title: v.winner === 'bueno' ? 'Gana el bueno' : 'Gana el malo', tone: 'gold' };
    default: return null;
  }
}

function now(v: View, api: GameApi): NowLine | null {
  if (!v.isNarr) return { text: `${api.name(v.narr)} lleva la partida` };
  switch (v.phase) {
    case 'setup': return { text: 'Escribí los nombres y elegí los personajes', me: true };
    case 'reveal': { const n = v.seats.filter((p) => v.grim?.shown[p]).length; return { text: `Pasá el celu: lo vieron ${n} de ${v.seats.length}`, me: true }; }
    case 'night': return { text: 'Llevá la noche paso a paso', tone: 'night', me: true };
    case 'day': {
      const open = v.noms.find((n) => n.open);
      if (open) return { text: `Votación: ${nm(v, open.target)}`, tone: 'red', me: true };
      return { text: v.block ? `En el patíbulo: ${nm(v, v.block)}` : 'A charlar y nominar' };
    }
    case 'done': return { text: v.winner === 'bueno' ? 'Ganó el bueno' : 'Ganó el malo' };
  }
}

export const clocktower: GameDef<State, View> = {
  id: 'clocktower',
  name: 'Blood on the Clocktower',
  tagline: 'roles ocultos: el Narrador lo lleva en su celu',
  onePhone: true,
  min: 1,
  max: 16,
  lateJoin: false,
  Art: () => <span style={{ fontSize: 56 }} aria-hidden="true">🕰️</span>,
  Rules,
  create: (ids) => create(ids),
  act,
  view: (st, p) => view(st, p),
  results,
  isDone: (st) => st.phase === 'done',
  Screen,
  moment,
  now,
  debug: (st) => ({ labels: Object.fromEntries(st.players.map((p) => [p, p === st.narr ? 'narrador' : 'mira'])) }),
};
