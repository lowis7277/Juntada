// Deep Regrets: una semana de pesca en un mar que no perdona. Juego base, de 2 a 5.
import type { GameApi, GameDef, Moment, NowLine } from '../../core/types';
import { DAYS } from './cards';
import { Art } from './art';
import { Board } from './Board';
import { act, create, debugLabels, isDone, results, view, type State, type View } from './logic';
import { feedback, fmt, Screen } from './Screen';

function Rules() {
  return (
    <ol>
      <li>Dura una semana: <b>6 días</b>. Cada día tirás tus dados (Refresco), el que más suma regala el salvavidas, y cada uno elige ir al <b>Mar</b> o al <b>Puerto</b>.</li>
      <li>Por turnos, cada uno hace <b>una acción</b> o pasa. El que pasa recibe un premio (un cachivache o descartar un remordimiento al azar) cada vez que lo saltean. Cuando queda uno solo, juega 2 turnos más.</li>
      <li><b>Pescar:</b> elegí un cardumen de tu profundidad o más arriba, se revela el pez de arriba y pagás con dados que sumen al menos su dificultad. Si no podés, gastás un dado y robás un cachivache.</li>
      <li><b>Puerto:</b> vender peces (los malditos dan un remordimiento), montar hasta 3 trofeos (×2, ×3, ×2) o comprar en una tienda.</li>
      <li>Los <b>remordimientos</b> son secretos. Cuantas más cartas tenés, más locura: los peces malditos valen más, los justos menos, y tenés más dados.</li>
      <li>Al final suman los peces en la mano, los montados por su multiplicador y 1 punto cada 2 $. El que tiene el mayor valor de remordimientos pierde un pez montado.</li>
      <li>Mantené apretada cualquier carta para leer qué hace.</li>
    </ol>
  );
}

/** Los momentos del juego: solo lo público (día, fase, turno, fin). */
function moment(v: View, api: GameApi): Moment | null {
  if (v.final) {
    const top = v.final.lines[0];
    return { key: 'done', eyebrow: v.final.reason === 'empty' ? 'El Mar quedó vacío' : 'Fin de la semana', title: top.pid === api.me ? '¡Ganaste!' : `Gana ${api.name(top.pid)}`, tone: top.pid === api.me ? 'green' : 'gold', who: top.pid };
  }
  if (v.phase === 'muster') {
    const sub = v.day === 3 || v.day === 5 ? 'Todos dan vuelta su lata de lombrices.' : v.day === 4 ? 'Día de pago: todos ganan 2 $.' : v.day === 6 ? 'Último día: todos reciben un dado de equipo.' : v.day === 1 ? 'Todos arrancan en el Mar, profundidad I.' : 'Los barcos suben una profundidad.';
    return { key: `day-${v.day}`, eyebrow: `Día ${v.day} de 6`, title: DAYS[v.day - 1], sub, tone: v.day === 6 ? 'red' : 'night' };
  }
  if (v.phase === 'act' && v.cur === api.me) return { key: `turn-${v.turnNo}`, title: 'Tu turno', sub: v.players.find((p) => p.id === api.me)?.loc === 'port' ? 'Vendé, montá o comprá.' : 'Elegí un cardumen para lanzar.', tone: 'gold', who: api.me, forMe: true };
  return null;
}

function now(v: View, api: GameApi): NowLine | null {
  if (v.final) return { text: 'Terminó la semana' };
  if (v.phase === 'pick') {
    const left = v.players.filter((p) => !p.capt);
    if (left.some((p) => p.id === api.me)) return { text: 'Elegí tu pescador', me: true, tone: 'gold' };
    return left.length ? { text: `Eligiendo pescador: ${left.map((p) => api.name(p.id)).join(', ')}`, who: left[0].id } : null;
  }
  if (v.ask) return { text: fmt(api, v.ask.title), me: true, tone: 'gold' };
  if (v.waiting.length) return { text: fmt(api, v.waiting[0].pub), who: v.waiting[0].pid };
  if (v.phase === 'act' && v.cur) {
    if (v.cur === api.me) return { text: v.hook ? 'Pagá el pez o soltalo' : 'Te toca', me: true, tone: 'gold' };
    return { text: `Juega ${api.name(v.cur)}`, who: v.cur };
  }
  return null;
}

export const deepregrets: GameDef<State, View> = {
  id: 'deepregrets',
  name: 'Deep Regrets',
  tagline: 'pescar, vender y arrepentirse',
  min: 2,
  max: 5,
  lateJoin: false,
  Art,
  Rules,
  create: (ids, opts) => create(ids, opts),
  act,
  view,
  isDone,
  results,
  Screen,
  Board,
  compact: true,
  feedback,
  moment,
  now,
  debug: (st) => ({ labels: debugLabels(st) }),
};
