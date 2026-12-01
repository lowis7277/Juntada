// Registro de juegos. Para sumar uno: importalo acá y agregalo a GAME_LIST (el orden es el de la sala).
import type { GameDef } from '../core/types';
import { pescador } from './pescador';
import { picada } from './picada';

export const GAME_LIST: GameDef[] = [pescador, picada];

export const GAMES: Record<string, GameDef> = Object.fromEntries(GAME_LIST.map((g) => [g.id, g]));
