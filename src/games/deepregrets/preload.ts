// Baja todo el arte de Deep Regrets de una, al entrar a la partida (se juega con wifi): así ninguna
// carta tarda en aparecer después, ni la chica ni la nítida. Las imágenes quedan guardadas en memoria.
import { useSyncExternalStore } from 'react';
import { CAPTAINS, FISH, ITEMS } from './cards';
import { img } from './img';

let done = 0;
let total = 0;
const keep: HTMLImageElement[] = [];
const subs = new Set<() => void>();

function urls(): string[] {
  const out = [img.sea, img.port, ...CAPTAINS.map((c) => img.captain(c))];
  for (const k of ['rod', 'reel', 'supply', 'dink', 'regret', 'lifeboat', 'worms'] as const) out.push(img.back(k));
  for (const d of [1, 2, 3]) for (const s of ['S', 'M', 'L'] as const) out.push(img.fishBack(d, s));
  for (const v of [0, 1, 2, 3]) out.push(img.regret(v), img.big.regret(v));
  out.push(img.big.tok('worms'), img.big.tok('lifeboat'));
  for (const f of FISH) out.push(img.fish(f.id));
  for (const i of ITEMS) out.push(img.item(i.id));
  // Las nítidas al final: primero lo que se ve en la página.
  for (const f of FISH) out.push(img.big.fish(f.id));
  for (const i of ITEMS) out.push(img.big.item(i.id));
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
