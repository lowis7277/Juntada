// Arte de Four Souls (cartas recortadas del mod, en public/fs). Cada carta va en dos tamaños:
// 300 px para la página y 600 px (public/fs/g) para leerla en grande.
const base = `${import.meta.env.BASE_URL}fs/`;

export type Back = 'loot' | 'treasure' | 'monster' | 'character' | 'start';
export const img = {
  /** Una carta por su id ("l/bomb", "m/monstro"). */
  card: (id: string) => `${base}${id}.webp`,
  back: (k: Back) => `${base}b/${k}.webp`,
  big: {
    card: (id: string) => `${base}g/${id}.webp`,
    back: (k: Back) => `${base}g/b/${k}.webp`,
  },
};
