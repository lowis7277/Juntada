// Las cartas de Cartographers (juego base) para usar con los mapas impresos. Solo datos: ver docs/cartografos.md.
export type Terrain = 'bosque' | 'aldea' | 'granja' | 'agua' | 'monstruo';
export const TERRAIN_NAME: Record<Terrain, string> = { bosque: 'Bosque', aldea: 'Aldea', granja: 'Granja', agua: 'Agua', monstruo: 'Monstruo' };

/** Una forma: filas de '#' (se dibuja) y '.' (hueco). */
export interface Shape { rows: string[]; coin?: boolean }

export interface ExploreCard { kind: 'explore'; id: string; name: string; time: number; terrains: Terrain[]; shapes: Shape[] }
export interface RuinCard { kind: 'ruin'; id: string; name: string }
export interface AmbushCard {
  kind: 'ambush'; id: string; name: string; shape: Shape;
  /** Hacia dónde se pasan los mapas. 'izq' = al de tu izquierda (sentido del reloj). */
  dir: 'izq' | 'der';
  /** Para jugar solo: esquina donde se empieza a probar. */
  corner: string;
}
export type Card = ExploreCard | RuinCard | AmbushCard;

const ex = (id: string, name: string, time: number, terrains: Terrain[], ...shapes: Shape[]): ExploreCard => ({ kind: 'explore', id, name, time, terrains, shapes });

export const EXPLORE: (ExploreCard | RuinCard)[] = [
  { kind: 'ruin', id: 'templo', name: 'Templo en ruinas' },
  { kind: 'ruin', id: 'fuerte', name: 'Fuerte en ruinas' },
  ex('rio', 'Gran río', 1, ['agua'], { rows: ['#', '#', '#'], coin: true }, { rows: ['..#', '.##', '##.'] }),
  ex('sembrados', 'Sembrados', 1, ['granja'], { rows: ['#', '#'], coin: true }, { rows: ['.#.', '###', '.#.'] }),
  ex('caserio', 'Caserío', 1, ['aldea'], { rows: ['#.', '##'], coin: true }, { rows: ['###', '##.'] }),
  ex('olvidado', 'Bosque olvidado', 1, ['bosque'], { rows: ['#.', '.#'], coin: true }, { rows: ['#.', '##', '.#'] }),
  ex('arroyo', 'Arroyo agreste', 2, ['granja', 'agua'], { rows: ['###', '#..', '#..'] }),
  ex('hacienda', 'Hacienda', 2, ['aldea', 'granja'], { rows: ['#.', '##', '#.'] }),
  ex('huerto', 'Huerto', 2, ['bosque', 'granja'], { rows: ['###', '..#'] }),
  ex('arbol', 'Aldea del árbol', 2, ['bosque', 'aldea'], { rows: ['..##', '###.'] }),
  ex('pantanos', 'Pantanos', 2, ['bosque', 'agua'], { rows: ['#..', '###', '#..'] }),
  ex('pesquera', 'Aldea pesquera', 2, ['aldea', 'agua'], { rows: ['####'] }),
  ex('rotas', 'Tierras rotas', 0, ['bosque', 'aldea', 'granja', 'agua', 'monstruo'], { rows: ['#'] }),
];

export const AMBUSH: AmbushCard[] = [
  { kind: 'ambush', id: 'goblin', name: 'Ataque goblin', shape: { rows: ['#..', '.#.', '..#'] }, dir: 'der', corner: 'abajo a la derecha' },
  { kind: 'ambush', id: 'hobgoblin', name: 'Asalto hobgoblin', shape: { rows: ['#.#', '#.#'] }, dir: 'izq', corner: 'arriba a la derecha' },
  { kind: 'ambush', id: 'kobold', name: 'Invasión kobold', shape: { rows: ['#.', '##', '#.'] }, dir: 'izq', corner: 'abajo a la izquierda' },
  { kind: 'ambush', id: 'gnoll', name: 'Incursión gnoll', shape: { rows: ['##', '#.', '##'] }, dir: 'der', corner: 'arriba a la izquierda' },
];

export const CARDS: Record<string, Card> = Object.fromEntries([...EXPLORE, ...AMBUSH].map((c) => [c.id, c]));

export type Group = 'bosque' | 'agua y granja' | 'aldea' | 'espacios';
export const GROUPS: Group[] = ['bosque', 'agua y granja', 'aldea', 'espacios'];

/**
 * Un objetivo. El ejemplo es un mapita entero (sus bordes son los del mapa):
 * F bosque, V aldea, G granja, W agua, M monstruo, m montaña, # cualquier cosa dibujada, . vacío, r ruina vacía, R granja sobre ruina.
 * stars: [fila, columna, estrellas]; puede caer afuera del mapita (para marcar una fila o columna).
 */
export interface Goal { id: string; group: Group; name: string; /** La regla en una línea, para tenerla siempre a la vista. */ short: string; text: string; solo: number; ex: string[]; stars: [number, number, number][]; note: string }

export const GOALS: Goal[] = [
  { id: 'centinela', group: 'bosque', name: 'Bosque centinela', short: '1 por bosque que toca el borde', solo: 25, text: '1 estrella por cada espacio de bosque que toca el borde del mapa.',
    ex: ['F.F.', 'FFF#', '.FF.', '....'], stars: [[0, 0, 1], [0, 2, 1], [1, 0, 1]], note: 'Los bosques de adentro no suman.' },
  { id: 'ramas', group: 'bosque', name: 'Ramasverdes', short: '1 por fila y por columna con algún bosque', solo: 22, text: '1 estrella por cada fila y por cada columna que tenga al menos un bosque.',
    ex: ['F..F', '....', '.F..'], stars: [[0, 4, 1], [2, 4, 1], [3, 0, 1], [3, 1, 1], [3, 3, 1]], note: 'Un mismo bosque sirve para su fila y para su columna.' },
  { id: 'torre', group: 'bosque', name: 'Torre de árboles', short: '1 por bosque con los 4 lados tapados (el borde vale)', solo: 17, text: '1 estrella por cada espacio de bosque rodeado en los 4 lados por espacios rellenos o por el borde del mapa.',
    ex: ['F#..', '#F#.', '.#..', '....'], stars: [[0, 0, 1], [1, 1, 1]], note: 'El de la esquina también vale: el borde cuenta.' },
  { id: 'montana', group: 'bosque', name: 'Bosque de montaña', short: '3 por montaña unida a otra por bosques', solo: 18, text: '3 estrellas por cada montaña conectada con otra montaña por un grupo de bosques.',
    ex: ['mFF.', '..Fm', '....', 'm...'], stars: [[0, 0, 3], [1, 3, 3]], note: 'La montaña de abajo no está conectada.' },
  { id: 'canales', group: 'agua y granja', name: 'Canales del lago', short: '1 por agua que toca granja y por granja que toca agua', solo: 24, text: '1 estrella por cada agua que toca una granja, y 1 por cada granja que toca agua.',
    ex: ['GW..', '.WG.', '...W'], stars: [[0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 2, 1]], note: 'El agua suelta no suma. En diagonal no vale.' },
  { id: 'magos', group: 'agua y granja', name: 'Valle de los magos', short: 'Tocando montaña: 2 por agua, 1 por granja', solo: 22, text: '2 estrellas por cada agua que toca una montaña, y 1 por cada granja que toca una montaña.',
    ex: ['.W..', 'GmG.', '.WW.'], stars: [[0, 1, 2], [1, 0, 1], [1, 2, 1], [2, 1, 2]], note: 'El agua de la esquina no toca la montaña.' },
  { id: 'granero', group: 'agua y granja', name: 'El granero dorado', short: '1 por agua que toca ruina, 3 por granja sobre ruina', solo: 20, text: '1 estrella por cada agua que toca una ruina, y 3 por cada granja dibujada sobre una ruina.',
    ex: ['.Wr.', '..W.', 'R...'], stars: [[0, 1, 1], [1, 2, 1], [2, 0, 3]], note: 'La ruina puede estar vacía o tapada.' },
  { id: 'costera', group: 'agua y granja', name: 'Extensión costera', short: '3 por grupo de granja o de agua, sin tocarse entre sí ni tocar el borde', solo: 27, text: '3 estrellas por cada grupo de granjas que no toca agua ni el borde, y 3 por cada grupo de agua que no toca granjas ni el borde.',
    ex: ['......', '.GG.W.', '......', 'GG.GW.', '......'], stars: [[1, 1.5, 3], [1, 4, 3]], note: 'Abajo, uno toca el borde y los otros dos se tocan entre sí.' },
  { id: 'salvaje', group: 'aldea', name: 'Aldea salvaje', short: '8 por grupo de 6 aldeas o más', solo: 16, text: '8 estrellas por cada grupo de 6 aldeas o más.',
    ex: ['VVV.', 'VVV.', '...V'], stars: [[0.5, 1, 8]], note: 'Un grupo de 12 sigue siendo uno solo.' },
  { id: 'ciudad', group: 'aldea', name: 'Gran ciudad', short: '1 por aldea del grupo más grande que no toca montaña', solo: 16, text: '1 estrella por cada aldea de tu grupo de aldeas más grande que no toca una montaña.',
    ex: ['VV.VVV', '.V..Vm'], stars: [[0, 0, 1], [0, 1, 1], [1, 1, 1]], note: 'El de la derecha es más grande, pero toca una montaña.' },
  { id: 'llanuras', group: 'aldea', name: 'Llanuras Greengold', short: '3 por grupo de aldeas que toca 3 terrenos distintos', solo: 21, text: '3 estrellas por cada grupo de aldeas que toca 3 terrenos distintos o más.',
    ex: ['FVV.', '.GW.', 'V...'], stars: [[0, 1.5, 3]], note: 'Las montañas y los monstruos también cuentan como terreno.' },
  { id: 'fortificada', group: 'aldea', name: 'Aldea fortificada', short: '2 por aldea del segundo grupo más grande', solo: 20, text: '2 estrellas por cada aldea de tu segundo grupo de aldeas más grande.',
    ex: ['VVV.V', 'V...V', '.....'], stars: [[0, 4, 2], [1, 4, 2]], note: 'Si empatan dos como los más grandes, contá uno de ellos.' },
  { id: 'fronteriza', group: 'espacios', name: 'Zona fronteriza', short: '6 por fila o columna llena', solo: 24, text: '6 estrellas por cada fila o columna completamente rellena.',
    ex: ['####', '..#.', '..#.'], stars: [[0, 4, 6], [3, 2, 6]], note: 'Vale cualquier terreno, y también las montañas y el precipicio.' },
  { id: 'baronia', group: 'espacios', name: 'Baronía perdida', short: '3 por espacio de un lado del cuadrado lleno más grande', solo: 24, text: '3 estrellas por cada espacio de un lado del cuadrado relleno más grande que tengas.',
    ex: ['###.', '##..', '...#'], stars: [[1, 0, 3], [1, 1, 3]], note: 'Acá el más grande es de 2×2: son 6. Uno de 4×4 da 12.' },
  { id: 'calzada', group: 'espacios', name: 'La calzada quebrada', short: '3 por diagonal llena, del borde izquierdo al de abajo', solo: 24, text: '3 estrellas por cada diagonal completamente rellena que va del borde izquierdo al borde de abajo.',
    ex: ['#...', '.#..', '..#.', '#..#'], stars: [[0, -1, 3], [3, -1, 3]], note: 'La esquina de abajo a la izquierda sola ya es una diagonal.' },
  { id: 'hervideros', group: 'espacios', name: 'Los hervideros', short: '1 por vacío con los 4 lados tapados (el borde vale)', solo: 20, text: '1 estrella por cada espacio vacío rodeado en los 4 lados por espacios rellenos o por el borde del mapa.',
    ex: ['.#.#', '####', '..#.', '....'], stars: [[0, 0, 1], [0, 2, 1]], note: 'Los vacíos que se tocan entre sí no suman.' },
];
export const GOAL: Record<string, Goal> = Object.fromEntries(GOALS.map((g) => [g.id, g]));

export const EDICTS = ['A', 'B', 'C', 'D'] as const;
export interface Season { name: string; icon: string; time: number; edicts: [number, number] }
export const SEASONS: Season[] = [
  { name: 'Primavera', icon: '🌸', time: 8, edicts: [0, 1] },
  { name: 'Verano', icon: '☀️', time: 8, edicts: [1, 2] },
  { name: 'Otoño', icon: '🍂', time: 7, edicts: [2, 3] },
  { name: 'Invierno', icon: '❄️', time: 6, edicts: [3, 0] },
];
