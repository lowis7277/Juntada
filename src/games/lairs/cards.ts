// LAIRS (juego base): los tesoros, los peligros y lo que hace falta para salir. Solo datos.
// El texto original de cada carta y su traducción están en docs/lairs.md.

export type TType = 'book' | 'statue' | 'amulet' | 'shard' | 'scroll' | 'cup' | 'crown' | 'orb';
export type Key = 'harmony' | 'discord' | null;

export interface Treasure {
  id: string;
  name: string;
  /** Nombre original de la carta (dos Fragmentos con el mismo nombre no se suman entre sí). */
  orig: string;
  base: number;
  type: TType;
  key: Key;
  /** Lo que dice la carta, en castellano. */
  text: string;
  /** Poder que se usa gastando el cubo verde. */
  power?: 'locate' | 'learn';
}

const T = (id: string, name: string, orig: string, base: number, type: TType, key: Key, text: string, power?: Treasure['power']): Treasure => ({ id, name, orig, base, type, key, text, power });

export const TREASURES: Treasure[] = [
  T('darksecrets', 'Volumen de secretos oscuros', 'Volume of Dark Secrets', 1, 'book', 'discord', '+3 si tenés otro Libro.'),
  T('tome', 'Tomo de la divinidad', 'Tome of Divinity', 1, 'book', 'harmony', '+3 si tenés otro Libro.'),
  T('guardian', 'Estatua del guardián', 'Guardian Statue', 1, 'statue', null, '+1 por cada otra Estatua. +2 si tenés algún Amuleto.'),
  T('priest', 'Estatua del sacerdote', 'Priest Statue', 1, 'statue', null, '+1 por cada otra Estatua. +2 si tenés alguna Copa.'),
  T('demon', 'Estatua del demonio', 'Demon Statue', 2, 'statue', 'discord', '+1 por cada otra Estatua.'),
  T('goddess', 'Estatua de la diosa', 'Goddess Statue', 2, 'statue', 'harmony', '+1 por cada otra Estatua.'),
  T('pilferer', 'Colgante del ratero', "Pilferer's Pendant", 1, 'amulet', null, '+1 por cada Cofre que abriste.'),
  T('warrior', 'Amuleto del guerrero', "Warrior's Amulet", 1, 'amulet', null, '+1 por cada Monstruo que derrotaste.'),
  T('trapster', 'Medallón del trampero', "Trapster's Medallion", 1, 'amulet', null, '+2 por cada Trampa que desarmaste.'),
  T('moon1', 'Fragmento de luna', 'Moon Shard', 1, 'shard', null, '+2 por cada Fragmento que tengas con otro nombre.'),
  T('moon2', 'Fragmento de luna', 'Moon Shard', 1, 'shard', null, '+2 por cada Fragmento que tengas con otro nombre.'),
  T('sun1', 'Fragmento de sol', 'Sun Shard', 1, 'shard', null, '+2 por cada Fragmento que tengas con otro nombre.'),
  T('sun2', 'Fragmento de sol', 'Sun Shard', 1, 'shard', null, '+2 por cada Fragmento que tengas con otro nombre.'),
  T('harmonyscroll', 'Pergamino de la armonía', 'Scroll of Harmony', 3, 'scroll', null, '+2 por cada objeto de Armonía.'),
  T('discordscroll', 'Pergamino de la discordia', 'Scroll of Discord', 3, 'scroll', null, '+2 por cada objeto de Discordia.'),
  T('shatteredgrail', 'Grial roto', 'Shattered Grail', 1, 'cup', 'discord', '+4 si tenés otra Copa. +2 si tenés un Fragmento.'),
  T('grimchalice', 'Cáliz siniestro', 'Grim Chalice', 1, 'cup', 'discord', '+4 si tenés otra Copa.'),
  T('goblet', 'Copa serena', 'Tranquil Goblet', 1, 'cup', 'harmony', '+4 si tenés otra Copa.'),
  T('stygian', 'Corona estigia', 'Stygian Crown', 2, 'crown', null, '+1 si tenés otra Corona. +3 si saliste primero del laberinto.'),
  T('tiara', 'Tiara del caminante', "Gladewalker's Tiara", 2, 'crown', null, '+1 si tenés otra Corona. +3 si en tu mapa no queda ninguna casilla Desconocida.'),
  T('obsidian', 'Orbe de obsidiana', 'Obsidian Orb', 2, 'orb', null, 'Gastá el cubo verde: el rival elige una pieza que no conocés y se ubica en tu mapa, diciendo qué es.', 'locate'),
  T('ethereal', 'Orbe etéreo', 'Ethereal Orb', 2, 'orb', null, 'Gastá el cubo verde: conocés la casilla Desconocida que elijas.', 'learn'),
];
export const TREASURE_BY_ID: Record<string, Treasure> = Object.fromEntries(TREASURES.map((t) => [t.id, t]));

export const TYPE_NAME: Record<TType, string> = {
  book: 'Libro', statue: 'Estatua', amulet: 'Amuleto', shard: 'Fragmento', scroll: 'Pergamino', cup: 'Copa', crown: 'Corona', orb: 'Orbe',
};
export const KEY_NAME = { harmony: 'Armonía', discord: 'Discordia' } as const;

/** Lo que cuenta para los bonus de los tesoros. */
export interface Deeds { chests: number; monsters: number; traps: number; exitedFirst: boolean; allKnown: boolean }

/** Puntos de un tesoro boca arriba, dado el resto de los que están boca arriba. */
export function treasureScore(t: Treasure, up: Treasure[], d: Deeds): number {
  const others = up.filter((x) => x !== t);
  const has = (ty: TType) => others.some((x) => x.type === ty);
  const count = (ty: TType) => others.filter((x) => x.type === ty).length;
  let b = 0;
  switch (t.id) {
    case 'darksecrets': case 'tome': b = has('book') ? 3 : 0; break;
    case 'guardian': b = count('statue') + (has('amulet') ? 2 : 0); break;
    case 'priest': b = count('statue') + (has('cup') ? 2 : 0); break;
    case 'demon': case 'goddess': b = count('statue'); break;
    case 'pilferer': b = d.chests; break;
    case 'warrior': b = d.monsters; break;
    case 'trapster': b = 2 * d.traps; break;
    case 'moon1': case 'moon2': case 'sun1': case 'sun2': b = 2 * others.filter((x) => x.type === 'shard' && x.orig !== t.orig).length; break;
    case 'harmonyscroll': b = 2 * others.filter((x) => x.key === 'harmony').length; break;
    case 'discordscroll': b = 2 * others.filter((x) => x.key === 'discord').length; break;
    case 'shatteredgrail': b = (has('cup') ? 4 : 0) + (has('shard') ? 2 : 0); break;
    case 'grimchalice': case 'goblet': b = has('cup') ? 4 : 0; break;
    case 'stygian': b = (has('crown') ? 1 : 0) + (d.exitedFirst ? 3 : 0); break;
    case 'tiara': b = (has('crown') ? 1 : 0) + (d.allKnown ? 3 : 0); break;
  }
  return t.base + b;
}

/** La mejor forma de dejar hasta 4 tesoros boca arriba: el resto vale 1 cada uno. */
export function bestTreasures(ids: string[], d: Deeds): { up: string[]; down: string[]; total: number; each: Record<string, number> } {
  const all = ids.map((id) => TREASURE_BY_ID[id]);
  const k = Math.min(4, all.length);
  let best = { up: [] as number[], total: -1 };
  const pickRec = (start: number, chosen: number[]) => {
    if (chosen.length === k) {
      const up = chosen.map((i) => all[i]);
      const total = up.reduce((a, t) => a + treasureScore(t, up, d), 0) + (all.length - k);
      if (total > best.total) best = { up: chosen.slice(), total };
      return;
    }
    for (let i = start; i < all.length; i++) { chosen.push(i); pickRec(i + 1, chosen); chosen.pop(); }
  };
  pickRec(0, []);
  const upT = best.up.map((i) => all[i]);
  const each: Record<string, number> = {};
  upT.forEach((t) => { each[t.id] = treasureScore(t, upT, d); });
  return { up: upT.map((t) => t.id), down: ids.filter((_, i) => !best.up.includes(i)), total: Math.max(0, best.total), each };
}

/** Peligros del juego base. */
export const HAZ = {
  blob: { name: 'Blob hambriento', orig: 'Hungry Blob', target: 6, strike: 'Cansás 2 cubos cualesquiera.' },
  pit: { name: 'Foso engrasado', orig: 'Greased Pit', target: 5, strike: 'Cansás 2 cubos Frescos.' },
} as const;

/** Los requisitos para salir (alcanza uno). */
export const canLeave = (chests: number, monsters: number) => chests >= 3 || monsters >= 3 || (chests >= 2 && monsters >= 2);

/** Puntos por monstruos derrotados: el 2.º vale 2 y el 3.º 4 más. */
export const monsterPoints = (n: number) => [0, 0, 2, 6][Math.min(3, n)];

/** Caras de los dados: no son dados comunes. */
export const DIE = [1, 2, 2, 3, 3, 4];
