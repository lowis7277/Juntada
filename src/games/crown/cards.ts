// Cartas de Heavy is the Crown. La fuente de verdad del diseño es docs/heavy-is-the-crown.md:
// si cambia una carta, se cambia allá y acá.

export type Deck = 'king' | 'noble';

/** A quién se elige al jugar una carta. */
export type TargetKind =
  | 'noble'      // otro noble
  | 'nobleAny'   // cualquier noble, vos incluido
  | 'player'     // cualquier otro jugador, rey incluido
  | 'knight';    // un caballero boca abajo de la mesa

export interface TargetSpec { kind: TargetKind; label: string }

export interface Mode { k: string; label: string; targets?: TargetSpec[] }

export interface CardDef {
  id: string;
  deck: Deck;
  name: string;
  text: string;
  copies: number;
  /** Se juega fuera de turno, cuando la app te lo ofrece. */
  reaction?: boolean;
  /** Se puede jugar en cualquier momento de la ronda y no cuenta como jugada. */
  anytime?: boolean;
  targets?: TargetSpec[];
  /** Si la carta tiene variantes (elegí una), cada una con sus objetivos. */
  modes?: Mode[];
  /** Rondas en las que se puede jugar (si no, solo se descarta). */
  rounds?: number[];
  /** Es un caballero de verdad. */
  knight?: boolean;
}

const N = (id: string, name: string, copies: number, text: string, extra: Partial<CardDef> = {}): CardDef => ({ id, deck: 'noble', name, copies, text, ...extra });
const K = (id: string, name: string, copies: number, text: string, extra: Partial<CardDef> = {}): CardDef => ({ id, deck: 'king', name, copies, text, ...extra });
const T = (kind: TargetKind, label: string): TargetSpec => ({ kind, label });

export const CARDS: CardDef[] = [
  // ---------- mazo de los nobles ----------
  N('aliado', 'Aliado', 2, 'Elegí otro noble. Él decide: ganás 100 del banco o pagás 200 al banco.', { targets: [T('noble', 'Quién decide')] }),
  N('malaSangre', 'Mala Sangre', 2, 'Elegí 2 nobles. Al comienzo de cada ronda ganás 200 del banco, hasta que uno le pague 200 al otro.', { targets: [T('noble', 'Primer noble'), T('noble', 'Segundo noble')] }),
  N('donMendigo', 'Don del Mendigo', 2, 'Todos los nobles con 300 o menos ganan 200 del banco.'),
  N('traicion', 'Traición', 2, 'Te llevás todo el oro de un noble, si otro noble te apoya. No se juega en la ronda 1.', { targets: [T('noble', 'Víctima')], rounds: [2, 3, 4] }),
  N('traicionRey', 'Traición al Rey', 2, 'Con el apoyo de 2 nobles, el rey tira: 1 a 3, intercambian oro y lugar; 4 a 6, el rey gana 200. No se juega en la ronda 1.', { rounds: [2, 3, 4] }),
  N('consejoReal', 'Consejo Real', 2, 'Todos votan. Si todos dicen que sí, le sacás 100 al rey. Si alguno dice que no, perdés 100.'),
  N('derechoDivino', 'Derecho Divino', 1, 'Con 5 o 6 en el dado ganás 1200. Solo con 300 o menos de oro, en las rondas 3 y 4.', { rounds: [3, 4] }),
  N('rencor', 'Rencor', 2, 'Un jugador te tiene que dar permiso para sacarle 200 a un noble. Si no te lo da, perdés 100.', { targets: [T('player', 'Quién da permiso'), T('noble', 'A quién le sacás')] }),
  N('manoAmiga', 'Mano Amiga', 2, 'Robá 2 cartas y ganá 1 jugada extra este turno.'),
  N('reflexion', 'Reflexión', 2, 'Apostá a que un noble juega una Traición antes de que termine la ronda siguiente: +300 si acertás, −100 si no.', { targets: [T('noble', 'Quién va a traicionar')] }),
  N('icaro', 'Ícaro', 2, 'Dado: de 4 a 6, cada noble te paga 100; de 1 a 3, le pagás 100 a cada uno. Necesitás oro para pagarle a todos.'),
  N('endeudado', 'Endeudado', 2, 'Dado: de 3 a 6, un noble te paga 100 al comienzo de cada ronda, hasta que alguien te pague 200 para liberarlo.', { targets: [T('noble', 'El deudor')] }),
  N('aislamiento', 'Aislamiento', 2, 'Hasta tu próximo turno nadie puede mirar tus cartas ni tu sello, ni sacarte oro.'),
  N('coronador', 'Coronador', 2, 'Cuando alguien juega una Traición al Rey, elegí un lado (+1 o −1 al dado del rey). Si ganás, +100; si perdés, pagás 300.', { reaction: true }),
  N('caballero', 'Caballero', 4, 'Ponelo boca abajo delante tuyo: te protege de una Traición. Cuenta como jugada.', { knight: true }),
  N('ojoPorOjo', 'Ojo por Ojo', 3, 'Vos y otro noble tiran un dado. Si sacás más, le sacás 200.', { targets: [T('noble', 'Rival')] }),
  N('campeon', 'Campeón de la Gente', 1, 'Nominá a un noble. Si todos los demás nobles están de acuerdo, tira contra el rey: si gana, se queda con su oro y su lugar. Solo en la ronda 4.', { targets: [T('nobleAny', 'Nominado')], rounds: [4] }),
  N('bombaReal', 'Bomba Real', 1, 'Vos y todos los demás nobles pierden 800. No te la pueden robar. Sirve para presionar.'),
  N('explorador', 'Explorador', 2, 'Apostá a que un noble va a ser rey al terminar la ronda siguiente: +300 si acertás, −100 si no.', { targets: [T('nobleAny', 'Futuro rey')] }),
  N('tratadoSombrio', 'Tratado Sombrío', 2, 'Dale a otro jugador, rey incluido, 100 o 200 del banco.', { modes: [{ k: '100', label: 'Dar 100', targets: [T('player', 'A quién')] }, { k: '200', label: 'Dar 200', targets: [T('player', 'A quién')] }] }),
  N('subRosa', 'Sub Rosa', 2, 'Mirá una mano, un sello o un caballero. Si miraste cartas, con 4 o más te quedás con esa carta (o se descarta si es del rey).', {
    modes: [
      { k: 'mano', label: 'Mirar una mano', targets: [T('player', 'De quién')] },
      { k: 'sello', label: 'Mirar un sello', targets: [T('noble', 'De quién')] },
      { k: 'caballero', label: 'Mirar un caballero', targets: [T('knight', 'Qué caballero')] },
    ],
  }),
  N('subsidios', 'Subsidios', 1, 'Cada noble gana según su oro: con 0, 300; hasta 300, 200; hasta 500, 100.'),
  N('suprimir', 'Suprimir Rebeliones', 2, 'El rey tira un dado: si saca de 1 a 3, ganás 200 y cada otro noble 100.'),
  N('diezmo', 'Diezmo', 2, 'Un jugador tiene que elegir a un noble que te pague 100.', { targets: [T('player', 'Quién elige')] }),
  N('desprotegido', 'Desprotegido', 2, 'Con 5 o 6 en el dado se descartan todos los caballeros de la mesa, menos los tuyos.'),
  N('furia', 'Furia', 2, 'Elegí una: perdés 100 y un noble pierde 300, o un jugador paga 100 al banco.', {
    modes: [{ k: 'a', label: 'Perder 100 y que un noble pierda 300', targets: [T('noble', 'Quién pierde 300')] }, { k: 'b', label: 'Que un jugador pague 100', targets: [T('player', 'Quién paga')] }],
  }),
  N('susurros', 'Susurros', 2, 'Mirá en secreto el sello de otro noble.', { targets: [T('noble', 'De quién')] }),
  N('dobleAgente', 'Doble Agente', 2, 'Cambiá tu sello en secreto. En cualquier momento de la ronda, sin gastar jugada.', { anytime: true }),
  N('selloFalso', 'Sello Falso', 2, 'Si alguien mira tu sello o te acusan, ve el contrario.', { reaction: true }),
  N('llamado', 'Llamado a las Armas', 2, 'En el cobro de esta ronda, si la corona cae, los Conspiradores ganan 400 en vez de 250.'),
  N('ratero', 'Ratero', 4, 'Robale 100 a un noble.', { targets: [T('noble', 'A quién')] }),
  N('contrabando', 'Contrabando', 3, 'Ganá 100 del banco.'),
  N('espia', 'Espía', 2, 'Mirá la mano o el sello de cualquier jugador.', { modes: [{ k: 'mano', label: 'Mirar una mano', targets: [T('player', 'De quién')] }, { k: 'sello', label: 'Mirar un sello', targets: [T('noble', 'De quién')] }] }),
  N('escudo', 'Escudo Familiar', 4, 'Cancelá una carta jugada contra vos. No sirve contra la Traición.', { reaction: true }),

  // ---------- mazo del rey ----------
  K('pesteNegra', 'Peste Negra', 1, 'Los nobles tiran de a pares. Si en un par alguno saca 1, los dos pierden 200.'),
  K('dientePorDiente', 'Diente por Diente', 2, 'Perdés 100 y un jugador pierde 400.', { targets: [T('noble', 'Quién pierde 400')] }),
  K('hincar', 'Hincar la Rodilla', 2, 'Un noble elige: descarta la carta de su mano que elijas vos, o paga 200.', { targets: [T('noble', 'Quién se arrodilla')] }),
  K('manoAmigaRey', 'Mano Amiga', 2, 'Robá 2 cartas y ganá 1 jugada extra este turno.'),
  K('caballeroRey', 'Caballero', 4, 'Ponelo boca abajo delante de cualquiera para protegerlo de una Traición. En cualquier momento, sin gastar jugada.', { knight: true }),
  K('anclados', 'Anclados', 2, 'Un noble elige: pierde 200, o el jugador que vos elijas te da 100.', { targets: [T('noble', 'Quién elige'), T('player', 'Quién te paga si elige eso')] }),
  K('canLeal', 'Can Leal', 2, 'Dale a un noble de 100 a 300 del banco. En el cobro, si resulta Conspirador, te lo devuelve.', {
    modes: [100, 200, 300].map((n) => ({ k: String(n), label: `Dar ${n}`, targets: [T('noble', 'A quién')] })),
  }),
  K('reyLoco', 'Rey Loco', 1, 'Todos tiran un dado. El noble que saca 1 pierde 300. Vos también tirás: si sacás 1, perdés 500.'),
  K('recaudador', 'Recaudador', 2, 'Un jugador elige a alguien que pierda 200.', { targets: [T('noble', 'Quién elige')] }),
  K('loroReal', 'Loro Real', 2, 'Un noble paga 150 al banco.', { targets: [T('noble', 'Quién paga')] }),
  K('marea', 'Marea Cambiante', 2, 'Hasta tu próximo turno, 2 nobles solo se pueden sacar oro entre ellos (la Traición no cuenta).', { targets: [T('noble', 'Primer noble'), T('noble', 'Segundo noble')] }),
  K('viboras', 'Víboras', 2, 'Señalá a un noble. Si al menos un noble vota que sí, paga 300.', { targets: [T('noble', 'El señalado')] }),
  K('subRosaRey', 'Sub Rosa', 2, 'Mirá la mano o el sello de un noble. Si miraste la mano, con 4 o más le descartás una carta.', {
    modes: [{ k: 'mano', label: 'Mirar la mano', targets: [T('noble', 'De quién')] }, { k: 'sello', label: 'Mirar el sello', targets: [T('noble', 'De quién')] }],
  }),
  K('chivo', 'Chivo Expiatorio', 1, 'Los nobles votan, en orden y a la vista, a otro noble para que pierda 300. Empate: dado.'),
  K('ojoRey', 'El Ojo del Rey', 2, 'Hasta tu próximo turno, el noble que mire o le saque oro a quien elijas paga 100.', { targets: [T('noble', 'A quién protegés')] }),
  K('cabalgamos', 'Cabalgamos Juntos', 2, '2 nobles tiran un dado: el que saca menos pierde 200. Pueden acordar perder 100 cada uno.', { targets: [T('noble', 'Primer jinete'), T('noble', 'Segundo jinete')] }),
  K('confesionario', 'Confesionario', 2, 'Mirá en secreto el sello de un noble.', { targets: [T('noble', 'De quién')] }),
  K('inquisicion', 'Inquisición', 2, 'Elegí 2 nobles: te enterás, solo vos, si tienen el mismo sello o distinto.', { targets: [T('noble', 'Primer noble'), T('noble', 'Segundo noble')] }),
  K('censo', 'Censo', 1, 'La app anuncia cuántos Conspiradores hay esta ronda, sin nombres.'),
  K('edicto', 'Edicto de Lealtad', 2, 'En el cobro de esta ronda, si la corona se sostiene, los Leales ganan 250 en vez de 150.'),
  K('impuesto', 'Impuesto Real', 3, 'Cada noble te paga 50.'),
  K('favorReal', 'Favor Real', 2, 'Dale 150 de tu oro a un noble.', { targets: [T('noble', 'A quién')] }),
  K('destierro', 'Destierro', 2, 'Un noble se saltea su próximo turno.', { targets: [T('noble', 'A quién')] }),
  K('cizana', 'Cizaña', 2, 'Dos nobles eligen en secreto si perdonan o cobran. Si los dos perdonan, +50 cada uno; si uno cobra, le saca 200 al otro; si cobran los dos, −150 cada uno. Vos ganás 100 por cada uno que cobra.', { targets: [T('noble', 'Primer noble'), T('noble', 'Segundo noble')] }),
  K('castigo', 'Castigo Ejemplar', 2, 'Un noble pierde 100. En el cobro, si resulta Conspirador, pierde 250 más y te los quedás.', { targets: [T('noble', 'A quién')] }),
  K('guardia', 'Guardia Real', 3, 'Cancelá una carta que un noble jugó contra vos. No sirve contra la Traición al Rey.', { reaction: true }),
];

export const CARD: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/** Objetivos de una carta según el modo elegido. */
export function targetsOf(def: CardDef, mode?: string): TargetSpec[] {
  if (def.modes) return def.modes.find((m) => m.k === mode)?.targets ?? [];
  return def.targets ?? [];
}

/** Cartas que necesitan una reacción para cancelarse, según quién es el objetivo. */
export const SHIELDS = { noble: 'escudo', king: 'guardia', seal: 'selloFalso' } as const;
