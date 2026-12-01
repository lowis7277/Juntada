// Contenido de Cargo de Conciencia: criaturas, culpas, resaca, cañas, reeles y provisiones.
// Todo es original: nombres, textos y efectos. Las reglas viven en logic.ts.

export type Size = 's' | 'm' | 'l';
/** f = de ley (algo que existe en la naturaleza), u = engendro (no debería existir). */
export type Kind = 'f' | 'u';
export type Depth = 1 | 2 | 3;
export type Tackle = 'lead' | 'copper' | 'silver';

export type Eff =
  | { k: 'regret'; n: number } // robás n culpas
  | { k: 'unregret'; n: number } // descartás n culpas (las más pesadas)
  | { k: 'dink'; n: number } // robás n de resaca
  | { k: 'bucks'; n: number } // ganás n pesos
  | { k: 'inc'; n: number } // subís n veces un dado
  | { k: 'refresh'; n: number } // volvés a tirar n dados y quedan frescos
  | { k: 'others' } // los demás que están en el mar roban 1 culpa
  | { k: 'depth' } // todos los botes en esta hondura roban 1 culpa (vos también)
  | { k: 'allRefresh' } // todos los que están en el mar vuelven a tirar 1 dado
  | { k: 'worms' } // tu lata de lombrices vuelve boca arriba
  | { k: 'tackle'; c: Tackle } // sacás un dado de aparejo de la bolsa
  | { k: 'diff'; n: number } // lo que tenés enganchado baja n de dificultad
  | { k: 'shop'; n: number } // la próxima tienda te sale n menos
  | { k: 'down' } // bajás una hondura sin gastar dado
  | { k: 'escape' } // al destaparlo se va: se descarta y tu turno termina
  | { k: 'again' }; // al destaparlo pasa de largo: se descarta y podés volver a pescar

export interface Species {
  id: string;
  name: string;
  d: Depth;
  size: Size;
  kind: Kind;
  /** null: no se puede pescar (pasa de largo o se escapa). */
  diff: number | null;
  val: number;
  n: number;
  reveal?: Eff[];
  catch?: Eff[];
  eat?: Eff[];
  /** Mientras está destapado, todo lo demás en su hondura es más difícil. */
  persist?: number;
  lore?: string;
}

// ---------- difícultad posible según tamaño y hondura (se ve la sombra antes de destapar) ----------
export const DIFF_RANGE: Record<Depth, Record<Size, [number, number]>> = {
  1: { s: [0, 2], m: [1, 3], l: [2, 4] },
  2: { s: [1, 3], m: [2, 4], l: [3, 5] },
  3: { s: [2, 4], m: [3, 5], l: [4, 6] },
};
export const DEPTH_NAME: Record<Depth, string> = { 1: 'La orilla', 2: 'Media agua', 3: 'Lo hondo' };
export const DEPTH_ROMAN: Record<Depth, string> = { 1: 'I', 2: 'II', 3: 'III' };
export const SIZE_NAME: Record<Size, string> = { s: 'chico', m: 'mediano', l: 'grande' };
export const KIND_NAME: Record<Kind, string> = { f: 'de ley', u: 'engendro' };

type Row = [name: string, size: Size, kind: Kind, diff: number | null, val: number, n: number, extra?: Partial<Species>];

const D1: Row[] = [
  ['Pejerrey', 's', 'f', 1, 2, 4],
  ['Mojarra plateada', 's', 'f', 0, 1, 3, { eat: [{ k: 'refresh', n: 1 }] }],
  ['Lisa', 's', 'f', 2, 3, 2],
  ['Calamarete', 's', 'f', 1, 1, 1, { eat: [{ k: 'worms' }] }],
  ['Pescadilla', 'm', 'f', 1, 3, 3],
  ['Róbalo', 'm', 'f', 2, 4, 3],
  ['Corvina rubia', 'm', 'f', 3, 5, 2, { catch: [{ k: 'bucks', n: 1 }] }],
  ['Pulpito colorado', 'm', 'f', 2, 3, 2, { eat: [{ k: 'inc', n: 2 }] }],
  ['Salmón de mar', 'l', 'f', 3, 6, 2],
  ['Mero', 'l', 'f', 4, 7, 2],
  ['Lenguado gordo', 'l', 'f', 2, 4, 2, { eat: [{ k: 'unregret', n: 1 }], lore: 'Comida de domingo. Te reconcilia con todo.' }],
  ['Mojarra con dientes de gente', 's', 'u', 1, 1, 2, { catch: [{ k: 'dink', n: 1 }], lore: 'Sonríe. Tiene una carie.' }],
  ['Ojito', 's', 'u', 0, 0, 2, { eat: [{ k: 'refresh', n: 2 }, { k: 'regret', n: 1 }], lore: 'Un ojo con aletas. Te mira mientras lo comés.' }],
  ['Luz mala del muelle', 's', 'u', 2, 1, 1, { persist: 1, lore: 'Si la mirás fijo, los demás peces se esconden.' }],
  ['Pejerrey que reza', 'm', 'u', 2, 2, 2, { reveal: [{ k: 'depth' }], lore: 'Reza por vos. No te gusta lo que pide.' }],
  ['Bagre con bigote de señor', 'm', 'u', 1, 1, 2, { catch: [{ k: 'bucks', n: 1 }], lore: 'Te cobra peaje por salir del agua.' }],
  ['Cuero chico', 'l', 'u', 3, 3, 2, { catch: [{ k: 'regret', n: 1 }], eat: [{ k: 'inc', n: 3 }], lore: 'Un cuero de vaca que flota solo. Abraza.' }],
  ['Vieja del agua', 'l', 'u', 4, 4, 1, { reveal: [{ k: 'others' }], lore: 'Les cuenta a todos lo que hiciste.' }],
  ['Ballena flaca', 'l', 'u', null, 0, 1, { reveal: [{ k: 'allRefresh' }, { k: 'again' }], lore: 'Pasa por abajo del bote. Se le ven las costillas.' }],
];

const D2: Row[] = [
  ['Merluza', 's', 'f', 1, 3, 3],
  ['Abadejo', 's', 'f', 2, 4, 3],
  ['Pez gallo', 's', 'f', 3, 4, 2, { eat: [{ k: 'inc', n: 2 }] }],
  ['Besugo', 'm', 'f', 2, 4, 2],
  ['Brótola', 'm', 'f', 3, 5, 2],
  ['Raya', 'm', 'f', 4, 6, 2, { catch: [{ k: 'dink', n: 1 }] }],
  ['Centolla', 'm', 'f', 3, 5, 1, { eat: [{ k: 'refresh', n: 2 }] }],
  ['Mero de piedra', 'l', 'f', 4, 8, 2],
  ['Tiburón gatopardo', 'l', 'f', 5, 9, 2],
  ['Pez espada', 'l', 'f', 5, 8, 1, { catch: [{ k: 'bucks', n: 1 }] }],
  ['Merluza que sabe tu nombre', 's', 'u', 1, 1, 3, { reveal: [{ k: 'regret', n: 1 }], lore: 'Lo dice despacito, como tu vieja.' }],
  ['Lengua suelta', 's', 'u', 2, 2, 2, { eat: [{ k: 'dink', n: 2 }], lore: 'Una lengua sola, nadando. Chusma.' }],
  ['Diente de leche', 's', 'u', 3, 3, 2, { catch: [{ k: 'tackle', c: 'copper' }], lore: 'Alguien lo dejó abajo de la almohada del mar.' }],
  ['Pulpo con anteojos', 'm', 'u', 2, 2, 2, { eat: [{ k: 'worms' }], lore: 'Lee. Sabe cosas.' }],
  ['El Familiar', 'm', 'u', 4, 4, 2, { catch: [{ k: 'others' }], lore: 'El perro negro del ingenio aprendió a nadar.' }],
  ['Anguila prestamista', 'm', 'u', null, 0, 2, { reveal: [{ k: 'bucks', n: 2 }, { k: 'regret', n: 1 }, { k: 'escape' }], lore: 'Te deja plata y una deuda, y se va.' }],
  ['Caballito de mar de piel', 'm', 'u', 2, 3, 1, { persist: 1, lore: 'Piel de gente, bien estirada.' }],
  ['Cuero grande', 'l', 'u', 4, 5, 2, { catch: [{ k: 'regret', n: 1 }], lore: 'Se te pega al casco y no te suelta.' }],
  ['Lobizón de agua', 'l', 'u', 5, 6, 2, { reveal: [{ k: 'depth' }], lore: 'Séptimo hijo de una ballena.' }],
  ['Ballena de ojos cerrados', 'l', 'u', null, 0, 1, { reveal: [{ k: 'allRefresh' }, { k: 'again' }], lore: 'Duerme. Sueña con vos.' }],
];

const D3: Row[] = [
  ['Bacalao austral', 's', 'f', 2, 5, 2],
  ['Granadero', 's', 'f', 3, 5, 2],
  ['Rape', 'm', 'f', 3, 6, 2, { eat: [{ k: 'inc', n: 3 }] }],
  ['Merluza negra', 'm', 'f', 4, 8, 2],
  ['Calamar gigante', 'l', 'f', 5, 10, 1],
  ['Tiburón dormilón', 'l', 'f', 6, 12, 1, { lore: 'Tiene doscientos años y está cansado.' }],
  ['Ojos de abuela', 's', 'u', 2, 2, 3, { eat: [{ k: 'refresh', n: 2 }, { k: 'regret', n: 1 }], lore: 'Te miran con decepción.' }],
  ['Medusa de lata', 's', 'u', 3, 3, 3, { catch: [{ k: 'tackle', c: 'silver' }], lore: 'Suena como un sonajero.' }],
  ['Langostino que habla', 's', 'u', 4, 4, 3, { reveal: [{ k: 'regret', n: 1 }], lore: 'Dice una sola cosa. Es verdad.' }],
  ['Camahueto', 's', 'u', 2, 1, 2, { eat: [{ k: 'unregret', n: 2 }], lore: 'Un ternerito con un cuerno. Raspalo y te olvidás.' }],
  ['Anguila de Mandinga', 'm', 'u', 3, 4, 3, { catch: [{ k: 'regret', n: 1 }, { k: 'bucks', n: 2 }], lore: 'Siempre paga. Siempre cobra.' }],
  ['Pez cuchillo de nadie', 'm', 'u', 4, 5, 3, { reveal: [{ k: 'depth' }], lore: 'Nadie sabe de quién es. Todos lo sospechan.' }],
  ['Nahuelito', 'm', 'u', 5, 6, 2, { catch: [{ k: 'others' }], lore: 'Nadie te va a creer. Ese es el problema.' }],
  ['Prestamista del fondo', 'm', 'u', null, 0, 2, { reveal: [{ k: 'bucks', n: 3 }, { k: 'regret', n: 2 }, { k: 'escape' }], lore: 'Firma con tinta de calamar.' }],
  ['El Caleuche', 'l', 'u', 6, 9, 1, { catch: [{ k: 'regret', n: 2 }], lore: 'Un barco entero. Con fiesta adentro.' }],
  ['Cuero viejo', 'l', 'u', 5, 7, 3, { catch: [{ k: 'regret', n: 1 }], lore: 'Tiene tatuado el nombre de tu pueblo.' }],
  ['Ballena hueca', 'l', 'u', null, 0, 2, { reveal: [{ k: 'allRefresh' }, { k: 'again' }], lore: 'Adentro se escucha un pueblo.' }],
  ['Basilisco de fondo', 'l', 'u', 4, 5, 2, { persist: 1, lore: 'Salió de un huevo de gallina vieja.' }],
];

const slug = (s: string) => s.normalize('NFD').replace(/[^\w ]/g, '').trim().toLowerCase().replace(/\s+/g, '-');

export const SPECIES: Record<string, Species> = {};
export const SPECIES_BY_DEPTH: Record<Depth, string[]> = { 1: [], 2: [], 3: [] };
([[1, D1], [2, D2], [3, D3]] as [Depth, Row[]][]).forEach(([d, rows]) => {
  for (const [name, size, kind, diff, val, n, extra] of rows) {
    const id = `${d}-${slug(name)}`;
    SPECIES[id] = { id, name, d, size, kind, diff, val, n, ...extra };
    SPECIES_BY_DEPTH[d].push(id);
  }
});

// ---------- culpas: 0 a 3 de peso. Se reparten 10 por jugador. ----------
export const REGRETS: [peso: number, texto: string][] = [
  [0, 'Pusiste "jaja" sin reírte.'],
  [0, 'Le dijiste "igualmente" al mozo que te deseó buen provecho.'],
  [0, 'Saludaste a alguien que saludaba a otro.'],
  [0, 'Te reíste de un chiste que no entendiste.'],
  [0, 'Fingiste no ver a un conocido en el súper.'],
  [0, 'Te comiste la última medialuna sin avisar.'],
  [0, 'Dejaste una serie a medio ver con alguien.'],
  [0, 'Dijiste que el mate estaba rico.'],
  [1, 'Faltaste al cumple de tu primo y dijiste que tenías fiebre.'],
  [1, 'Le debés plata al Tano desde hace tres veranos.'],
  [1, 'Prometiste llamar a tu abuela el domingo.'],
  [1, 'Te quedaste con el vuelto de más.'],
  [1, 'Le echaste la culpa al perro.'],
  [1, 'Contaste un secreto "a una sola persona".'],
  [1, 'Nunca devolviste el libro que te prestaron.'],
  [1, 'Dejaste la red tirada en la playa.'],
  [1, 'Le cambiaste el nombre al pescado para venderlo más caro.'],
  [1, 'Le pusiste agua al gasoil del bote.'],
  [1, 'Votaste en la asamblea del puerto sin leer nada.'],
  [1, 'Le dijiste al gringo que el lago no tenía nada raro.'],
  [1, 'Te llevaste un ancla que no era tuya.'],
  [1, 'Te hiciste el dormido cuando sonó el teléfono.'],
  [1, 'Le prometiste a tu hijo que lo llevabas a pescar.'],
  [1, 'Dijiste "ya salgo" y no te habías ni bañado.'],
  [1, 'Le contaste el final de la novela a tu tía.'],
  [1, 'Te quedaste con el cuchillo bueno del barco.'],
  [1, 'Firmaste por otro en la lista del sindicato.'],
  [1, 'No fuiste a la boda de tu mejor amigo.'],
  [2, 'Le mentiste a tu hermana sobre la herencia de la lancha.'],
  [2, 'Dejaste que culparan al pibe de la heladera.'],
  [2, 'Faltaste al velorio del viejo Ramírez.'],
  [2, 'Vendiste el bote de tu viejo sin preguntarle a nadie.'],
  [2, 'Cortaste la red de otro para que pase tu cardumen.'],
  [2, 'Te fuiste del pueblo y no volviste para la inundación.'],
  [2, 'Le dijiste a Marta que la ibas a esperar.'],
  [2, 'Tiraste al agua algo que alguien estaba buscando.'],
  [2, 'Te quedaste con la plata de la colecta de la capilla.'],
  [2, 'Hiciste que echaran a tu compañero del barco.'],
  [2, 'Le diste a tu perro y nunca volvió a confiar en vos.'],
  [2, 'Juraste en la iglesia algo que no pensabas cumplir.'],
  [2, 'Abandonaste al Chueco en la escollera esa noche.'],
  [2, 'Mentiste en la declaración del naufragio.'],
  [2, 'Te reíste en el entierro de tu padrino.'],
  [3, 'Esa noche en el muelle. Ya sabés cuál.'],
  [3, 'No contestaste la radio cuando pedían ayuda.'],
  [3, 'Dejaste que el Lito saliera con la tormenta.'],
  [3, 'Lo que había en el freezer no era pescado.'],
  [3, 'Le soltaste la mano.'],
  [3, 'Sabías que el casco estaba podrido.'],
  [3, 'Volviste solo.'],
];

// ---------- resaca: chucherías del fondo. No suman puntos. ----------
export interface CardDef { name: string; effs: Eff[]; n: number; text?: string }
export const DINKS: CardDef[] = [
  { name: 'Plomada torcida', effs: [{ k: 'diff', n: 1 }], n: 5 },
  { name: 'Gusano gordo', effs: [{ k: 'inc', n: 1 }], n: 5 },
  { name: 'Cupón mojado', effs: [{ k: 'shop', n: 1 }], n: 5 },
  { name: 'Anzuelo oxidado', effs: [{ k: 'refresh', n: 1 }], n: 4 },
  { name: 'Botella con un papelito', effs: [{ k: 'worms' }], n: 3 },
  { name: 'Moneda vieja', effs: [{ k: 'bucks', n: 1 }], n: 3 },
];

// ---------- provisiones: se usan una vez ----------
export const SUPPLIES: CardDef[] = [
  { name: 'Termo de mate', effs: [{ k: 'refresh', n: 2 }], n: 3 },
  { name: 'Alfajor de fruta', effs: [{ k: 'inc', n: 2 }], n: 3 },
  { name: 'Red de mano', effs: [{ k: 'diff', n: 2 }], n: 3 },
  { name: 'Petaca de ginebra', effs: [{ k: 'unregret', n: 1 }], n: 2 },
  { name: 'Diario de ayer', effs: [{ k: 'worms' }], n: 2 },
  { name: 'Billetera ajena', effs: [{ k: 'bucks', n: 3 }, { k: 'regret', n: 1 }], n: 2 },
  { name: 'Dado de plata en su cajita', effs: [{ k: 'tackle', c: 'silver' }], n: 2 },
  { name: 'Mapa del fondo', effs: [{ k: 'down' }], n: 3 },
];

// ---------- cañas: una equipada por día, cambian la dificultad ----------
export type RodFx =
  | { k: 'size'; size: Size }
  | { k: 'depth'; d: Depth }
  | { k: 'kind'; kind: Kind }
  | { k: 'reach' }
  | { k: 'first' };
export const RODS: { name: string; fx: RodFx; text: string }[] = [
  { name: 'Caña de bambú', fx: { k: 'size', size: 's' }, text: 'Lo chico tiene −1 de dificultad.' },
  { name: 'Caña de fibra', fx: { k: 'size', size: 'm' }, text: 'Lo mediano tiene −1 de dificultad.' },
  { name: 'Caña de altura', fx: { k: 'size', size: 'l' }, text: 'Lo grande tiene −1 de dificultad.' },
  { name: 'Caña de orilla', fx: { k: 'depth', d: 1 }, text: 'En la orilla, −1 de dificultad.' },
  { name: 'Caña de media agua', fx: { k: 'depth', d: 2 }, text: 'En media agua, −1 de dificultad.' },
  { name: 'Caña lastrada', fx: { k: 'depth', d: 3 }, text: 'En lo hondo, −1 de dificultad.' },
  { name: 'Caña bendita', fx: { k: 'kind', kind: 'f' }, text: 'Lo de ley tiene −1 de dificultad.' },
  { name: 'Caña torcida', fx: { k: 'kind', kind: 'u' }, text: 'Los engendros tienen −1 de dificultad.' },
  { name: 'Caña larga', fx: { k: 'reach' }, text: 'Podés pescar una hondura más abajo que tu bote.' },
  { name: 'Caña de la suerte', fx: { k: 'first' }, text: 'Lo primero que intentás pescar cada día tiene −2.' },
];

// ---------- reeles: uno equipado por día, efectos varios ----------
export type ReelFx =
  | { k: 'dink2' }
  | { k: 'sell'; kind: Kind }
  | { k: 'sinker' }
  | { k: 'big' }
  | { k: 'small' }
  | { k: 'shield' }
  | { k: 'port' }
  | { k: 'quiet' }
  | { k: 'exact' }
  | { k: 'mount' };
export const REELS: { name: string; fx: ReelFx; text: string }[] = [
  { name: 'Reel chirriante', fx: { k: 'dink2' }, text: 'Cuando se te escapa algo, robás 2 de resaca en vez de 1.' },
  { name: 'Reel de feria', fx: { k: 'sell', kind: 'f' }, text: 'Lo de ley se vende a +1.' },
  { name: 'Reel negro', fx: { k: 'sell', kind: 'u' }, text: 'Los engendros se venden a +1.' },
  { name: 'Reel aceitado', fx: { k: 'sinker' }, text: 'Bajar una hondura no te cuesta dado, una vez por día.' },
  { name: 'Reel dorado', fx: { k: 'big' }, text: 'Cada vez que pescás algo grande, +$1.' },
  { name: 'Reel de carrete doble', fx: { k: 'small' }, text: 'Cada vez que pescás algo chico, robás 1 de resaca.' },
  { name: 'Reel con freno', fx: { k: 'shield' }, text: 'El primer engendro que vendés cada día no te da culpa.' },
  { name: 'Reel de lata', fx: { k: 'port' }, text: 'Cada vez que llegás al muelle, +$1.' },
  { name: 'Reel silencioso', fx: { k: 'quiet' }, text: 'Lo que destapás no te hace nada al aparecer.' },
  { name: 'Reel gastado', fx: { k: 'exact' }, text: 'Si pagás justo, sin que sobre nada, subís un dado.' },
];

// ---------- dados ----------
export const TACKLE_FACES: Record<Tackle, number[]> = { lead: [0, 0, 1, 2], copper: [1, 1, 2, 3], silver: [2, 3, 2, 3] };
export const TACKLE_BAG: Record<Tackle, number> = { lead: 10, copper: 8, silver: 6 };
export const TACKLE_NAME: Record<Tackle, string> = { lead: 'plomo', copper: 'cobre', silver: 'plata' };

// ---------- desvarío: según cuántas culpas tenés ----------
export interface MadRow { min: number; name: string; f: number; u: number; max: number; disc: number }
export const MADNESS: MadRow[] = [
  { min: 0, name: 'Entero', f: 2, u: -2, max: 4, disc: 0 },
  { min: 1, name: 'Medio raro', f: 1, u: -1, max: 4, disc: 0 },
  { min: 4, name: 'Nublado', f: 1, u: 0, max: 5, disc: 0 },
  { min: 7, name: 'Perdido', f: 0, u: 1, max: 5, disc: 0 },
  { min: 10, name: 'Desquiciado', f: -1, u: 1, max: 6, disc: 0 },
  { min: 13, name: 'Del otro lado', f: -2, u: 2, max: 6, disc: 1 },
];
export const madRow = (regrets: number): MadRow => {
  let r = MADNESS[0];
  for (const m of MADNESS) if (regrets >= m.min) r = m;
  return r;
};

export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const WALL_MULT = [2, 2, 3];
export const MAX_BUCKS = 10;
export const PAYDAY = 2;
export const SHOP_COST = [1, 3, 5];
export const SHOP_DRAW: Record<'rod' | 'reel' | 'sup' | 'tackle', [draw: number, keep: number][]> = {
  rod: [[1, 1], [3, 1], [5, 2]],
  reel: [[1, 1], [3, 1], [5, 2]],
  sup: [[1, 1], [3, 2], [5, 3]],
  tackle: [[1, 1], [2, 2], [3, 3]],
};
export const SHOP_NAME = { rod: 'Cañas', reel: 'Reeles', sup: 'Provisiones', tackle: 'Aparejos' } as const;

// ---------- textos de efectos ----------
const TK = (c: Tackle) => `un dado de ${TACKLE_NAME[c]}`;
export function effText(e: Eff): string {
  switch (e.k) {
    case 'regret': return e.n === 1 ? 'robás 1 culpa' : `robás ${e.n} culpas`;
    case 'unregret': return e.n === 1 ? 'descartás tu culpa más pesada' : `descartás tus ${e.n} culpas más pesadas`;
    case 'dink': return e.n === 1 ? 'robás 1 de resaca' : `robás ${e.n} de resaca`;
    case 'bucks': return `ganás $${e.n}`;
    case 'inc': return e.n === 1 ? 'subís un dado 1 punto' : `subís ${e.n} puntos entre tus dados`;
    case 'refresh': return e.n === 1 ? 'volvés a tirar un dado y queda fresco' : `volvés a tirar ${e.n} dados y quedan frescos`;
    case 'others': return 'los demás que están en el mar roban 1 culpa';
    case 'depth': return 'todos los botes en esta hondura roban 1 culpa';
    case 'allRefresh': return 'todos los que están en el mar vuelven a tirar un dado';
    case 'worms': return 'tu lata de lombrices vuelve a estar llena';
    case 'tackle': return `sacás ${TK(e.c)} de la bolsa`;
    case 'diff': return `lo que tenés enganchado baja ${e.n} de dificultad`;
    case 'shop': return `la próxima tienda te sale $${e.n} menos`;
    case 'down': return 'bajás una hondura sin gastar dado';
    case 'escape': return 'se va y tu turno termina';
    case 'again': return 'pasa de largo: podés volver a pescar';
  }
}
export const effsText = (effs: Eff[]): string => {
  const s = effs.map(effText).join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
};
