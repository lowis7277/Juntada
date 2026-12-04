// Baja todo el arte de Four Souls de una, al entrar a la partida (se juega con wifi): así ninguna
// carta tarda en aparecer después, ni la chica ni la nítida. Las imágenes quedan guardadas en memoria.
import { useSyncExternalStore } from 'react';
import { ALL, type Exp } from './cards';
import { img, type Back } from './img';

let done = 0;
let total = 0;
const keep: HTMLImageElement[] = [];
const subs = new Set<() => void>();
const BACKS: Back[] = ['loot', 'treasure', 'monster', 'character', 'start'];

function urls(exps: readonly Exp[]): string[] {
  const CARDS = ALL.filter((c) => !c.exp || exps.includes(c.exp));
  const out = BACKS.map((b) => img.back(b));
  for (const c of CARDS) out.push(img.card(c.id));
  // Las nítidas al final: primero lo que se ve en la página.
  for (const b of BACKS) out.push(img.big.back(b));
  for (const c of CARDS) out.push(img.big.card(c.id));
  return [...new Set(out)];
}

const list: string[] = [];
let i = 0;
let started = false;
/** Empieza a bajar todo, de a 6 imágenes. Si después se suman expansiones, agrega lo que falta. */
export function preloadArt(exps: readonly Exp[] = []) {
  if (typeof Image === 'undefined') return;
  const have = new Set(list);
  const more = urls(exps).filter((u) => !have.has(u));
  if (!more.length) return;
  list.push(...more);
  total = list.length;
  subs.forEach((f) => f());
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
  if (started && i < list.length - more.length) return; // ya hay 6 bajando
  started = true;
  for (let k = 0; k < 6; k++) next();
}

const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
/** Cuántas imágenes ya bajaron, de cuántas. */
export function useArtProgress() {
  const n = useSyncExternalStore(subscribe, () => done, () => done);
  return { done: n, total };
}
