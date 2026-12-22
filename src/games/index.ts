// Registro de juegos. Para sumar uno: importalo acá y agregalo a GAME_LIST (el orden es el de la sala).
import type { GameDef } from '../core/types';
import { crown } from './crown';
import { deepregrets } from './deepregrets';
import { foursouls } from './foursouls';
import { hilt } from './hilt';
import { lobos } from './lobos';
import { pescador } from './pescador';
import { truco } from './truco';
import { clocktower } from './clocktower';
import { cartografos } from './cartografos';
import { justone } from './justone';
import { magical } from './magical';
import { timesup } from './timesup';
import { wavelength } from './wavelength';

export const GAME_LIST: GameDef[] = [pescador, crown, truco, lobos, hilt, deepregrets, foursouls, clocktower, cartografos, magical, justone, wavelength, timesup];

export const GAMES: Record<string, GameDef> = Object.fromEntries(GAME_LIST.map((g) => [g.id, g]));
