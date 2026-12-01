// Registro de juegos. Para sumar uno: importalo acá y agregalo a GAME_LIST (el orden es el de la sala).
import type { GameDef } from '../core/types';
import { cargo } from './cargo';
import { pescador } from './pescador';

export const GAME_LIST: GameDef[] = [pescador, cargo];

export const GAMES: Record<string, GameDef> = Object.fromEntries(GAME_LIST.map((g) => [g.id, g]));
