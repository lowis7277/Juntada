// Arte del juego (cartas y tableros recortados de los originales, en public/dr).
import type { Size } from './cards';

const base = `${import.meta.env.BASE_URL}dr/`;

export const img = {
  fish: (id: string) => `${base}f/${id}.webp`,
  item: (id: string) => `${base}i/${id}.webp`,
  regret: (v: number) => `${base}r/${v}.webp`,
  /** Dorso de un pez: la sombra muestra el tamaño, nunca qué pez es. */
  fishBack: (depth: number, size: Size) => `${base}b/f${depth}${size}.webp`,
  back: (k: 'rod' | 'reel' | 'supply' | 'dink' | 'regret' | 'lifeboat' | 'worms') => `${base}b/${k}.webp`,
  sea: `${base}t/sea.webp`,
  port: `${base}t/port.webp`,
  captain: (c: string) => `${base}t/c/${c}.webp`,
};
