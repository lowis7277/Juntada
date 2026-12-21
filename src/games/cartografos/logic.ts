// Cartógrafos: el mazo y los objetivos en un solo celu, en el medio de la mesa. Los mapas y los puntos van en papel.
import type { PlayerId, Result } from '../../core/types';
import { shuffle as mix } from '../../lib/util';
import { AMBUSH, CARDS, EXPLORE, GOAL, GOALS, GROUPS, SEASONS } from './cards';

export type Phase = 'setup' | 'play' | 'score' | 'done';
export interface State {
  players: PlayerId[];
  phase: Phase;
  /** Cambia con cada acción: un doble toque no da vuelta dos cartas. */
  ti: number;
  /** Juega una sola persona: cambian las emboscadas y el final. */
  solo: boolean;
  /** Los objetivos debajo de los edictos A, B, C y D. */
  goals: string[];
  season: number;
  deck: string[];
  /** Las cartas dadas vuelta en esta estación, de la primera a la última. */
  shown: string[];
  ambush: string[];
  /** Salió una ruina y todavía no salió la carta que va sobre ella. */
  ruin: boolean;
  /** La carta de exploración de ahora va sobre una ruina. */
  onRuin: boolean;
}
export type Action =
  | { t: 'draw' } | { t: 'solo'; on: boolean } | { t: 'start' }
  | { t: 'flip'; ti: number } | { t: 'score'; ti: number } | { t: 'next'; ti: number };

let shuffle = mix;
/** Solo para los tests: fijar cómo se mezcla. */
export const __setShuffle = (f: typeof mix | null) => { shuffle = f ?? mix; };

/** Un objetivo de cada pila, repartidos al azar entre los edictos. */
function drawGoals(): string[] {
  return shuffle(GROUPS.map((g) => shuffle(GOALS.filter((x) => x.group === g))[0].id));
}

export function create(ids: PlayerId[]): State {
  return { players: ids, phase: 'setup', ti: 0, solo: false, goals: drawGoals(), season: 0, deck: [], shown: [], ambush: [], ruin: false, onRuin: false };
}

export const timeOf = (shown: string[]): number => shown.reduce((n, id) => { const c = CARDS[id]; return n + (c.kind === 'explore' ? c.time : 0); }, 0);
const isOver = (st: State) => timeOf(st.shown) >= SEASONS[st.season].time;

/** Arma el mazo de la estación: todas las de exploración, las emboscadas que no salieron y una nueva. */
function buildDeck(st: State) {
  const left = st.deck.filter((id) => CARDS[id].kind === 'ambush');
  const extra = st.ambush.splice(0, 1);
  st.deck = shuffle([...EXPLORE.map((c) => c.id), ...left, ...extra]);
  st.shown = []; st.ruin = false; st.onRuin = false;
}

export function act(st: State, _pid: PlayerId, a: Action, ctx: { isHost: boolean }): boolean {
  if (!ctx.isHost) return false;
  if ('ti' in a && a.ti !== st.ti) return false;
  switch (a.t) {
    case 'draw': if (st.phase !== 'setup') return false; st.goals = drawGoals(); break;
    case 'solo': if (st.phase !== 'setup' || st.solo === a.on) return false; st.solo = a.on; break;
    case 'start':
      if (st.phase !== 'setup') return false;
      st.ambush = shuffle(AMBUSH.map((c) => c.id)); st.phase = 'play'; st.season = 0; buildDeck(st);
      break;
    case 'flip': {
      if (st.phase !== 'play' || isOver(st)) return false;
      // Después de una ruina se da vuelta otra enseguida. Una emboscada en el medio se resuelve igual y la ruina espera.
      for (;;) {
        const id = st.deck.shift();
        if (!id) return false;
        st.shown.push(id);
        const k = CARDS[id].kind;
        if (k === 'ruin') { st.ruin = true; continue; }
        if (k === 'ambush') { st.onRuin = false; break; }
        st.onRuin = st.ruin; st.ruin = false;
        break;
      }
      break;
    }
    case 'score': if (st.phase !== 'play' || !isOver(st)) return false; st.phase = 'score'; break;
    case 'next':
      if (st.phase !== 'score') return false;
      if (st.season === 3) { st.phase = 'done'; break; }
      st.season++; st.phase = 'play'; buildDeck(st);
      break;
    default: return false;
  }
  st.ti++;
  return true;
}

/** Lo que muestra el celu de la mesa. Nunca lleva el orden del mazo ni qué emboscada hay adentro. */
export interface View {
  phase: Phase; ti: number; solo: boolean; goals: string[]; season: number; shown: string[];
  left: number; time: number; over: boolean; ruin: boolean; onRuin: boolean;
  /** Emboscadas escondidas en el mazo ahora. */
  hidden: number;
  /** Lo que se resta al final jugando solo. */
  soloSum: number;
}
export function view(st: State): View {
  return {
    phase: st.phase, ti: st.ti, solo: st.solo, goals: st.goals, season: st.season, shown: st.shown,
    left: st.deck.length, time: timeOf(st.shown), over: st.phase !== 'setup' && isOver(st), ruin: st.ruin, onRuin: st.onRuin,
    hidden: st.deck.filter((id) => CARDS[id].kind === 'ambush').length,
    soloSum: st.goals.reduce((n, g) => n + GOAL[g].solo, 0),
  };
}
/** Los puntos van en los mapas de papel. */
export const results = (st: State): Result[] => st.players.map((id) => ({ id, score: 0 }));
