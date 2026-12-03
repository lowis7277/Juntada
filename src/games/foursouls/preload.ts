// Baja todo el arte de Four Souls de una, al entrar a la partida (se juega con wifi): así ninguna
// carta tarda en aparecer después, ni la chica ni la nítida. Las imágenes quedan guardadas en memoria.
import { useSyncExternalStore } from 'react';
import { CARDS } from './cards';
import { img, type Back } from './img';

let done = 0;
let total = 0;
const keep: HTMLImageElement[] = [];
const subs = new Set<() => void>();
const BACKS: Back[] = ['loot', 'treasure', 'monster', 'character', 'start'];

function urls(): string[] {
  const out = BACKS.map((b) => img.back(b));
  for (const c of CARDS) out.push(img.card(c.id));
  // Las nítidas al final: primero lo que se ve en la página.
  for (const b of BACKS) out.push(img.big.back(b));
  for (const c of CARDS) out.push(img.big.card(c.id));
  return [...new Set(out)];
}

/** Empieza a bajar todo (una sola vez por sesión), de a 6 imágenes. */
export function preloadArt() {
  if (total || typeof Image === 'undefined') return;
  const list = urls();
  total = list.length;
  let i = 0;
  const next = () => {
    if (i >= list.length) return;
    const im = new Image();
    const fin = () => { done++; subs.forEach((f) => f()); next(); };
    im.onload = fin;
    im.onerror = fin;
    im.decoding = 'async';
    im.src = list[i++];
    keep.push(im);
  };
  for (let k = 0; k < 6; k++) next();
}

const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
/** Cuántas imágenes ya bajaron, de cuántas. */
export function useArtProgress() {
  const n = useSyncExternalStore(subscribe, () => done, () => done);
  return { done: n, total };
}
