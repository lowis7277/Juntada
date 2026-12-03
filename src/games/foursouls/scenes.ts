// Escenas de prueba de Four Souls: solo andan en el modo prueba (st.debug). Arman una situación
// para probar una parte del juego sin jugar la partida entera. Las cartas se sacan de los mazos,
// así no se duplica nada.
import type { PlayerId } from '../../core/types';
import type { State } from './engine';

export type SceneK = 'fight';
export const SCENE_NAME: Record<SceneK, string> = {
  fight: 'Pelea: tu turno con loot y objetos',
};

export function scene(st: State, me: PlayerId, k: SceneK): boolean {
  if (!st.debug || st.phase !== 'play' || !st.seats.includes(me)) return false;
  void k;
  return false;
}
