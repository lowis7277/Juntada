// Arte del juego (cartas y tableros recortados de los originales, en public/dr).
// Las cartas van en dos tamaños: 300 px para la página y 720 px (public/dr/g) para leerlas en grande.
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
  /** Las mismas cartas, nítidas, para cuando se abren en grande. */
  big: {
    fish: (id: string) => `${base}g/f/${id}.webp`,
    item: (id: string) => `${base}g/i/${id}.webp`,
    regret: (v: number) => `${base}g/r/${v}.webp`,
    tok: (k: 'lifeboat' | 'worms') => `${base}g/b/${k}.webp`,
  },
};
