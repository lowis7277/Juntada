// Fichas de los jugadores: un color y un dibujo que los identifican en todos los juegos.
// Una ficha es un número: color * 10 + dibujo.

export const LOOK_COLORS = ['#f5c451', '#4fb3e8', '#5fd39a', '#ff8fb1', '#b79cff', '#ff9e5e', '#7fe0dc', '#f0503c', '#c3e36b', '#e7dcc6'];

/** Dibujos en un cuadro de 24×24, con trazo (stroke). */
export const LOOK_GLYPHS: { id: string; name: string; d: string }[] = [
  { id: 'pez', name: 'Pez', d: 'M3 12c3-5 9-6 13-3l4-2v10l-4-2c-4 3-10 2-13-3z' },
  { id: 'estrella', name: 'Estrella', d: 'M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.3 9.2l6.1-.6z' },
  { id: 'corazon', name: 'Corazón', d: 'M12 20s-8-5-8-11a4.5 4.5 0 018-2.6A4.5 4.5 0 0120 9c0 6-8 11-8 11z' },
  { id: 'luna', name: 'Luna', d: 'M20 14A8 8 0 1110 4a6 6 0 0010 10z' },
  { id: 'montana', name: 'Montaña', d: 'M2 19l7-12 4 6 3-4 6 10z' },
  { id: 'sol', name: 'Sol', d: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2' },
  { id: 'hoja', name: 'Hoja', d: 'M5 19C5 10 10 5 20 4c0 10-5 15-14 15zM5 19l8-8' },
  { id: 'rayo', name: 'Rayo', d: 'M13 2L5 13h6l-1 9 8-11h-6z' },
  { id: 'gota', name: 'Gota', d: 'M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z' },
  { id: 'ancla', name: 'Ancla', d: 'M12 7a2 2 0 100-4 2 2 0 000 4zM12 7v14M5 13a7 7 0 0014 0M8 10h8' },
];

export const N_COLORS = LOOK_COLORS.length;
export const N_GLYPHS = LOOK_GLYPHS.length;

export const isLook = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < N_COLORS * N_GLYPHS;
export const colorOf = (look: number) => Math.floor(look / N_GLYPHS) % N_COLORS;
export const glyphOf = (look: number) => look % N_GLYPHS;
export const makeLook = (color: number, glyph: number) => (color % N_COLORS) * N_GLYPHS + (glyph % N_GLYPHS);

/**
 * Elige la ficha de un jugador que entra: respeta la que pidió, pero si el color ya lo tiene otro,
 * le da el siguiente color libre (así nadie se confunde en la mesa).
 */
export function assignLook(wanted: number | undefined, taken: number[], seat: number): number {
  const used = new Set(taken.map(colorOf));
  const base = isLook(wanted) ? wanted : makeLook(seat, seat);
  let c = colorOf(base);
  for (let i = 0; i < N_COLORS && used.has(c); i++) c = (c + 1) % N_COLORS;
  return makeLook(c, glyphOf(base));
}
