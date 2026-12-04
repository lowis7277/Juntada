// Arte de Hilt: las cartas, el dorso y las fichas del juego original (recortadas del mod de Tabletop
// Simulator, en public/hl). Las chicas (s/) van en la mesa y la mano; las grandes (b/), al mantener apretado.
import { COLOR_NAME, isForce, kindOf, type CardId, type Color, type Kind } from './logic';

const base = `${import.meta.env.BASE_URL}hl/`;
/** Alto / ancho de las cartas originales (382 × 613). */
export const RATIO = 613 / 382;
const KINDS = ['1', '2', '3', '4', '5', '6', '10', 'bait', 'fury', 'legend', 'winter', 'crows', 'doves', 'favor', 'dorso'];
const src = (k: string, big = false) => `${base}${big ? 'b' : 's'}/${k}.webp`;
const chipSrc = (c: Color) => `${base}${c}.webp`;

/** Todas las imágenes de Hilt (son pocas): se bajan de una al entrar, así la mano no aparece a medias. */
export function preloadArt() {
  for (const k of KINDS) new Image().src = src(k);
  for (const c of ['rojo', 'azul', 'oro'] as Color[]) new Image().src = chipSrc(c);
}

export const KIND_NAME: Record<Kind | 'favor', string> = {
  '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '10': '10',
  bait: 'Bait', fury: 'Fury', legend: 'Legend', winter: 'Winter', crows: 'Crows', doves: 'Doves', favor: 'Favor',
};

/** Lo que hace cada carta de destino, en una línea para la mano. */
export const KIND_HINT: Record<Kind | 'favor', string> = {
  '1': '', '2': '', '3': '', '4': '', '5': '', '6': '', '10': '',
  bait: 'Una carta de fuerza que jugaste vuelve a tu mano',
  fury: 'Duplica tus cartas de fuerza',
  legend: 'Vale 10; ni Winter ni Fury la tocan',
  winter: 'Toda carta de fuerza vale 1',
  crows: 'Termina ya: gana quien va arriba',
  doves: 'Termina ya: nadie gana',
  favor: 'Vale 1 y elige la ficha',
};

/** Lo que dice una carta cuando la mantenés apretada. */
export const KIND_INFO: Record<Kind | 'favor', string> = {
  '1': '', '2': '', '3': '', '4': '', '5': '', '6': '', '10': '',
  bait: 'Elegí una carta de fuerza de tu fila: vuelve a tu mano y el Bait queda en su lugar. Vale 0, pero cuenta como carta jugada. Solo se puede jugar si ya tenés una carta de fuerza en tu fila.',
  fury: 'Duplica la suma de tus cartas de fuerza en esta batalla. No duplica la Legend ni el Favor. Cada uno puede jugar una sola por batalla.',
  legend: 'Vale 10. No la afectan Winter ni Fury.',
  winter: 'Va al centro de la mesa: hasta que termine la batalla, cada carta de fuerza de todos vale 1. Hay una sola por batalla.',
  crows: 'Termina la batalla en el momento. Gana quien va arriba en ese instante.',
  doves: 'Termina la batalla en el momento y nadie gana. La misma ficha se juega en la próxima batalla.',
  favor: 'Lo tiene quien ganó la última batalla. Elige qué ficha se juega y vale 1 de fuerza. No cuenta como carta jugada.',
};

const forceInfo = (n: string) => `Carta de fuerza: suma ${n}. Con Winter en la mesa vale 1. Con tu Fury vale el doble.`;
export const infoOf = (id: CardId) => { const k = kindOf(id); return isForce(id) ? forceInfo(k) : KIND_INFO[k]; };

/** La carta en grande con su explicación (para mantener apretado). `now` agrega cuánto vale en esta batalla. */
export function CardInfo({ id, now }: { id: CardId; now?: string | null }) {
  const k = kindOf(id);
  return (
    <>
      <CardFace id={id} w={170} big />
      <h3>{isForce(id) ? `Fuerza ${k}` : KIND_NAME[k]}</h3>
      <span className="peek-kind">{isForce(id) ? 'Carta de fuerza' : k === 'favor' ? 'Carta especial' : 'Carta de destino'}</span>
      <p>{infoOf(id)}</p>
      {now && <p className="peek-now">{now}</p>}
    </>
  );
}

/** Dorso, para contar las cartas que alguien tiene en la mano. */
export function Back({ w = 12 }: { w?: number }) {
  return <img className="h-back" src={src('dorso')} width={w} height={Math.round(w * RATIO)} alt="" draggable={false} />;
}

/** Marca de quién tiene el Favor: la carta en chiquito y la palabra. */
export function FavorMark({ w = 18, text = true }: { w?: number; text?: boolean }) {
  return (
    <span className="h-favor" title="Tiene el Favor">
      <img src={src('favor')} width={w} height={Math.round(w * RATIO)} alt="" draggable={false} />
      {text && <b>Favor</b>}
    </span>
  );
}

export function CardFace({ id, w = 64, dim, big }: { id: CardId; w?: number; dim?: boolean; big?: boolean; corner?: boolean }) {
  const k = kindOf(id);
  const style = { width: w, height: Math.round(w * RATIO) } as const;
  return (
    <span className={`hcard k-${k} ${isForce(id) ? 'force' : 'fate'} ${dim ? 'dim' : ''}`} style={style} role="img" aria-label={KIND_NAME[k]}>
      <img src={src(k, big || w > 110)} alt="" draggable={false} />
    </span>
  );
}

export function Chip({ color, n, size = 20 }: { color: Color; n?: number; size?: number }) {
  return (
    <span className={`hchip c-${color}`} title={`${n ?? 1} ${COLOR_NAME[color]}`}>
      <img src={chipSrc(color)} width={size} height={size} alt="" draggable={false} />
      {n !== undefined && <b>{n}</b>}
    </span>
  );
}

/** La tapa del juego en la sala: tres cartas abiertas y las tres fichas. */
export function Art() {
  return (
    <div className="h-art" role="img" aria-label="Cartas de Hilt y tres fichas">
      <img className="a1" src={src('10')} alt="" />
      <img className="a2" src={src('fury')} alt="" />
      <img className="a3" src={src('winter')} alt="" />
      <span className="h-art-chips">{(['rojo', 'oro', 'azul'] as Color[]).map((c) => <img key={c} src={chipSrc(c)} alt="" />)}</span>
    </div>
  );
}
