// Arte de LAIRS (recortado del mod de Tabletop Simulator, en public/lr).
// Tesoros en dos tamaños: 300 px para la página y 720 px (public/lr/g) para leerlos en grande.
import { useSyncExternalStore } from 'react';
import { TREASURES } from './cards';

const base = `${import.meta.env.BASE_URL}lr/`;
export type Tok = 'pit' | 'chest' | 'blob' | 'start' | 'exit' | 'orange' | 'purple' | 'wall';

export const img = {
  tok: (k: Tok) => `${base}${k}.webp`,
  card: (id: string) => `${base}t/${id}.webp`,
  big: (id: string) => `${base}g/${id}.webp`,
};

// Se baja todo al entrar (se juega con wifi): de a 6 imágenes.
let done = 0;
let total = 0;
const keep: HTMLImageElement[] = [];
const subs = new Set<() => void>();
function urls() {
  const out: string[] = (['pit', 'chest', 'blob', 'start', 'exit', 'orange', 'purple', 'wall'] as Tok[]).map(img.tok);
  for (const id of ['back', 'blobcard', 'pitcard', ...TREASURES.map((t) => t.id)]) out.push(img.card(id));
  for (const id of ['blobcard', 'pitcard', ...TREASURES.map((t) => t.id)]) out.push(img.big(id));
  return out;
}
export function preloadArt() {
  if (total || typeof Image === 'undefined') return;
  const list = urls();
  total = list.length;
  let i = 0;
  const next = () => {
    if (i >= list.length) return;
    const im = new Image();
    const fin = () => { done++; subs.forEach((f) => f()); next(); };
    im.onload = fin; im.onerror = fin; im.decoding = 'async';
    im.src = list[i++];
    keep.push(im);
  };
  for (let k = 0; k < 6; k++) next();
}
const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
export function useArtProgress() {
  const n = useSyncExternalStore(subscribe, () => done, () => done);
  return { done: n, total };
}
