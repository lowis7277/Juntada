// Deep Regrets: datos de las cartas del juego base (transcriptas en docs/deep-regrets.md).
// Las habilidades son listas de operaciones (Op) que interpreta effects.ts. Sin React.
import { EVENT_BACK, FISH_ES, ITEM_ES } from './names';

export type Size = 'S' | 'M' | 'L';
export type Depth = 1 | 2 | 3;
/** A quién le toca una operación: vos, todos, los demás, todos los que están en el Mar. */
export type Who = 'me' | 'all' | 'others' | 'allSea';

export type Op =
  | { k: 'drawR'; n: number; who?: Who }
  | { k: 'discR'; n: number; who?: Who; random?: boolean }
  /** Incrementar n veces un dado fresco (girarlo a su siguiente valor). */
  | { k: 'inc'; n: number; who?: Who }
  /** Refrescar n dados (de frescos o gastados: se tiran y van a frescos si el máximo lo permite). */
  | { k: 'refresh'; n: number }
  /** Volver a tirar uno de tus dados frescos (opcional). */
  | { k: 'reroll1' }
  | { k: 'bucks'; n: number; who?: Who }
  | { k: 'coin'; h: Op[]; t: Op[] }
  /** Elegís una de dos. */
  | { k: 'or'; a: Op[]; b: Op[] }
  /** Espiar n peces de arriba de cardúmenes distintos. */
  | { k: 'peek'; n: number }
  | { k: 'peekRow' }
  | { k: 'peekCol' }
  | { k: 'peekLine' }
  /** Espiar el pez de abajo de este (Anglerfish: y podés revelarlo). */
  | { k: 'peekUnder'; reveal?: boolean }
  | { k: 'peekD2col' }
  | { k: 'revealCol' }
  | { k: 'revealColAny' }
  | { k: 'revealAll' }
  | { k: 'revealAny' }
  | { k: 'supplies'; n: number }
  | { k: 'worms' }
  | { k: 'discardSmall'; who?: Who }
  | { k: 'discardItem'; who?: Who }
  /** Este pez va a la mano de otro: a elección, a la derecha, a la izquierda o al que más remordimientos tiene. */
  | { k: 'give'; to: 'choose' | 'right' | 'left' | 'most' }
  /** Si no lo atrapás (lo dejás por un cachivache): darlo, mezclarlo en el cardumen o descartarlo. */
  | { k: 'ifMiss'; then: 'right' | 'left' | 'shuffle' | 'discard' }
  /** Atraparlo gratis y dejarlo a la vista. */
  | { k: 'autoCatch' }
  | { k: 'display' }
  | { k: 'discardThis' }
  /** Hay que atraparlo con exactamente n dados (Brittle Lung lo dice al revelarse). */
  | { k: 'exact'; n: number }
  | { k: 'discardTops'; n: number }
  | { k: 'siren' }
  | { k: 'plug' }
  | { k: 'seaMonkey'; mode: 'give' | 'take' }
  | { k: 'omen' }
  /** Podés volver a pescar (ballenas): no cuenta como acción. */
  | { k: 'again' }
  /** Termina el turno sin pagar ni robar cachivache. */
  | { k: 'endTurn' }
  // ----- objetos -----
  | { k: 'descend' }
  | { k: 'depth2' }
  | { k: 'reduce'; n: number }
  | { k: 'reduceTo0' }
  | { k: 'shopDisc'; n: number }
  | { k: 'returnMounted' }
  | { k: 'setMax'; n: number }
  | { k: 'rerollUpTo'; n: number }
  | { k: 'rerollAny' }
  | { k: 'rerollAllGt1' }
  | { k: 'reduceOrShop'; n: number };

/** Lo que hace un pez que queda a la vista delante de su dueño. */
export type DisplayKind = 'larvae' | 'gloom' | 'squid' | 'orca' | 'eversquid' | 'skull' | 'coffin' | 'amulet';

export interface FishDef {
  id: string;
  /** Nombre original de la carta. */
  nameEn: string;
  /** Sombra del dorso (los eventos no tienen tamaño, pero el dorso muestra una). */
  back: Size;
  /** Posición en la hoja del mod (I-07 = hoja 11016, carta 07). */
  ref: string;
  depth: Depth;
  name: string;
  /** null: eventos (Tidal Trafficker, ballenas, El Tapón…), no tienen tamaño ni tipo. */
  size: Size | null;
  foul: boolean | null;
  /** null: sin valor (no se vende ni puntúa). */
  value: number | null;
  /** null: sin dificultad impresa. */
  diff: number | null;
  /** Al revelarlo, la dificultad es esta por este turno (Fugu, Porcupine Fish, Mermer). */
  revealDiff?: number;
  /** Hay que atraparlo con exactamente esta cantidad de dados. */
  exact?: number;
  /** Anguilas, pulpos y Kraken: los dados exactos se pagan aunque la dificultad baje a 0. */
  mustPay?: boolean;
  shark?: boolean;
  /** Formas de atraparlo gratis mientras está en tu anzuelo. */
  auto?: { kind: 'showSize'; size: Size; onReveal: true } | { kind: 'showShark'; onReveal: true } | { kind: 'showFish'; fish: string } | { kind: 'discardSize'; size: Size };
  /** Sub Matriarch: +1 de dificultad por cada pez en tu mano. */
  perHand?: boolean;
  display?: DisplayKind;
  reveal?: Op[];
  catch?: Op[];
  eat?: Op[];
  /** Texto original de la carta. */
  en: string;
}

const F = (ref: string, id: string, name: string, size: Size | null, foul: boolean | null, value: number | null, diff: number | null, en: string, x: Partial<FishDef> = {}): FishDef => {
  const depth = (ref.startsWith('III') ? 3 : ref.startsWith('II') ? 2 : 1) as Depth;
  return { id, ref, depth, name: FISH_ES[id] ?? name, nameEn: name, back: size ?? EVENT_BACK[id] ?? 'M', size, foul, value, diff, en, ...x };
};
const R = (n = 1, who?: Who): Op => ({ k: 'drawR', n, who });
const X = (n = 1, who?: Who, random?: boolean): Op => ({ k: 'discR', n, who, random });
const INC = (n = 1, who?: Who): Op => ({ k: 'inc', n, who });
const RF = (n = 1): Op => ({ k: 'refresh', n });
const COIN = (h: Op[], t: Op[]): Op => ({ k: 'coin', h, t });
const OR_SMALL: Op[] = [{ k: 'or', a: [INC(1)], b: [X(1, 'me', true)] }];

export const FISH: FishDef[] = [
  // ---------------- Profundidad I ----------------
  F('I-00', 'hammerhead', 'Hammerhead Shark', 'L', false, 5, 3, 'CATCH: Discard one small Fish. EAT: 2 increment.', { shark: true, catch: [{ k: 'discardSmall' }], eat: [INC(2)] }),
  F('I-01', 'barracuda', 'Barracuda', 'M', false, 4, 3, 'EAT: increment + discard 2 remordimientos at random.', { eat: [INC(1), X(2, 'me', true)] }),
  F('I-02', 'sheepshead', 'Sheepshead', 'M', false, 2, 1, 'EAT: increment + discard a remordimiento.', { eat: [INC(1), X(1)] }),
  F('I-04', 'sockeye', 'Sockeye Salmon', 'M', false, 1, 1, 'EAT: increment OR discard a remordimiento at random.', { eat: OR_SMALL }),
  F('I-05', 'halleysFolly', "Halley's Folly", 'L', true, 4, 4, 'REVEAL: All players draw a remordimiento. EAT: 2 refresh + draw 2 remordimientos.', { reveal: [R(1, 'all')], eat: [RF(2), R(2)] }),
  F('I-06', 'eyefish', 'Eyefish', 'S', true, 0, 1, 'CATCH: Remordimiento + Peek at one Fish. EAT: 2 refresh + 2 remordimientos.', { catch: [R(1), { k: 'peek', n: 1 }], eat: [RF(2), R(2)] }),
  F('I-07', 'tigerShark', 'Tiger Shark', 'L', false, 5, 3, 'CATCH: Discard one small Fish. EAT: 2 increment.', { shark: true, catch: [{ k: 'discardSmall' }], eat: [INC(2)] }),
  F('I-08', 'whiptail', 'Whiptail Stingray', 'M', false, 4, 3, 'REVEAL: Reroll one of your fresh dice. EAT: 2 increment + discard a remordimiento.', { reveal: [{ k: 'reroll1' }], eat: [INC(2), X(1)] }),
  F('I-09', 'stripedMarlin', 'Striped Marlin', 'L', false, 5, 4, 'REVEAL: discard a remordimiento. EAT: 2 increment + discard a remordimiento.', { reveal: [X(1)], eat: [INC(2), X(1)] }),
  F('I-10', 'goliathGrouper', 'Goliath Grouper', 'L', false, 4, 2, 'EAT: 2 increment + discard a remordimiento.', { eat: [INC(2), X(1)] }),
  F('I-11', 'ghoulRay', 'Ghoul Ray', 'M', true, 2, 2, 'CATCH: Remordimiento. EAT: 2 refresh + 2 remordimientos.', { catch: [R(1)], eat: [RF(2), R(2)] }),
  F('I-12', 'triggerfish', 'Triggerfish', 'S', false, 1, 1, 'EAT: increment OR discard a remordimiento at random.', { eat: OR_SMALL }),
  F('I-13', 'coelacanth', 'Coelacanth', 'L', false, 4, 2, 'EAT: 2 increment + discard a remordimiento at random.', { eat: [INC(2), X(1, 'me', true)] }),
  F('I-14', 'manOWar', "Man O' War", 'S', false, 1, null, 'REVEAL: Give this to another player of your choice.', { reveal: [{ k: 'give', to: 'choose' }] }),
  F('I-16', 'scrat', 'Scrat', 'M', true, 3, 3, "REVEAL: If you don't catch Scrat, give it to the player on your right. EAT: 2 refresh + 2 remordimientos.", { reveal: [{ k: 'ifMiss', then: 'right' }], eat: [RF(2), R(2)] }),
  F('I-17', 'osteofish', 'Osteofish', 'S', true, 0, 0, 'CATCH: Remordimiento.', { catch: [R(1)] }),
  F('I-18', 'parasiticLarvae', 'Parasitic Larvae', 'L', true, 1, null, 'REVEAL: Catch automatically. Display face up in front of you. Any time you would draw remordimiento cards, draw one more.', { display: 'larvae', reveal: [{ k: 'autoCatch' }] }),
  F('I-19', 'filefish', 'Filefish', 'S', false, 1, 1, 'EAT: increment OR discard a remordimiento at random.', { eat: OR_SMALL }),
  F('I-20', 'flounder', 'Flounder', 'S', false, 2, 2, 'EAT: increment OR discard a remordimiento at random.', { eat: OR_SMALL }),
  F('I-22', 'sunfish', 'Sunfish', 'L', false, 4, 2, 'REVEAL: All players at Sea discard a remordimiento.', { reveal: [X(1, 'allSea')] }),
  F('I-23', 'swordfish', 'Swordfish', 'L', false, 5, 4, 'CATCH: discard a remordimiento. EAT: 2 increment + discard a remordimiento.', { catch: [X(1)], eat: [INC(2), X(1)] }),
  F('I-24', 'tidalTrafficker', 'Tidal Trafficker', null, null, null, null, 'REVEAL: Remordimiento + Take the top card of the Supplies deck. Discard Tidal Trafficker.', { reveal: [R(1), { k: 'supplies', n: 1 }, { k: 'discardThis' }, { k: 'endTurn' }] }),
  F('I-25', 'miseryStalker', 'Misery Stalker', 'L', true, 2, null, 'REVEAL: Give this to the player with the most remordimiento cards. If tied, discard Misery Stalker.', { reveal: [{ k: 'give', to: 'most' }] }),
  F('I-26', 'dayOctopus', 'Day Octopus', 'M', false, 3, 2, 'Must be caught with exactly one die. EAT: increment + discard a remordimiento.', { exact: 1, mustPay: true, eat: [INC(1), X(1)] }),
  F('I-27', 'geist', 'Geist', 'S', true, 0, 0, 'CATCH: Remordimiento. EAT: refresh + Remordimiento.', { catch: [R(1)], eat: [RF(1), R(1)] }),
  F('I-29', 'mahiMahi', 'Mahi-Mahi', 'M', false, 2, 1, 'EAT: 2 increment + discard 2 remordimientos at random.', { eat: [INC(2), X(2, 'me', true)] }),
  F('I-30', 'cutthroatTrout', 'Cutthroat Trout', 'S', false, 1, 1, 'EAT: increment OR discard a remordimiento at random.', { eat: OR_SMALL }),
  F('I-31', 'blackSeabass', 'Black Seabass', 'M', false, 2, 1, 'EAT: increment + discard a remordimiento.', { eat: [INC(1), X(1)] }),
  F('I-32', 'payara', 'Payara', 'M', false, 3, 2, 'EAT: 2 increment + discard a remordimiento at random.', { eat: [INC(2), X(1, 'me', true)] }),
  F('I-34', 'foot', 'Foot', 'S', true, 0, 0, 'REVEAL: All players draw a remordimiento. EAT: refresh + Remordimiento.', { reveal: [R(1, 'all')], eat: [RF(1), R(1)] }),
  F('I-35', 'tumorousFish', 'Tumorous Fish', 'M', true, 2, 2, 'CATCH: Remordimiento. EAT: 2 refresh + 2 remordimientos.', { catch: [R(1)], eat: [RF(2), R(2)] }),
  F('I-36', 'pram', 'Pram', 'M', true, 0, 1, 'REVEAL: All players draw a remordimiento.', { reveal: [R(1, 'all')] }),
  F('I-37', 'cax', 'Cax', 'L', true, 3, 3, 'REVEAL: All other players draw a remordimiento. EAT: 2 refresh + 2 remordimientos.', { reveal: [R(1, 'others')], eat: [RF(2), R(2)] }),
  F('I-39', 'fugu', 'Fugu', 'S', false, 3, 3, 'REVEAL: Difficulty is 2 for this turn only. EAT: Flip the coin. Heads: discard 3 remordimientos. Tails: draw a remordimiento.', { revealDiff: 2, eat: [COIN([X(3)], [R(1)])] }),
  F('I-40', 'flyingGurnard', 'Flying Gurnard', 'S', false, 1, 1, 'EAT: increment OR discard a remordimiento at random.', { eat: OR_SMALL }),
  F('I-41', 'blackScabbard', 'Black Scabbardfish', 'M', false, 3, 2, 'EAT: increment + discard a remordimiento.', { eat: [INC(1), X(1)] }),
  F('I-42', 'lionfish', 'Lionfish', 'S', false, 1, 1, 'REVEAL: Reroll one of your fresh dice. EAT: increment + discard a remordimiento.', { reveal: [{ k: 'reroll1' }], eat: [INC(1), X(1)] }),
  F('I-43', 'corpse', 'Corpse', 'M', true, 1, 2, 'REVEAL: All players draw a remordimiento. EAT: 2 refresh + 3 remordimientos.', { reveal: [R(1, 'all')], eat: [RF(2), R(3)] }),
  F('I-44', 'mantaRay', 'Manta Ray', 'L', false, 4, 3, 'REVEAL: All players at Sea discard a remordimiento.', { reveal: [X(1, 'allSea')] }),

  // ---------------- Profundidad II ----------------
  F('II-00', 'porcupine', 'Porcupine Fish', 'S', false, 4, 4, 'REVEAL: Difficulty is 2 for this turn only. EAT: Flip the coin. Heads: discard 4 remordimientos. Tails: draw 2 remordimientos.', { revealDiff: 2, eat: [COIN([X(4)], [R(2)])] }),
  F('II-01', 'bubo', 'Bubo', 'M', true, 3, 3, 'REVEAL: All players draw a remordimiento. EAT: refresh + Remordimiento.', { reveal: [R(1, 'all')], eat: [RF(1), R(1)] }),
  F('II-02', 'whisperingSkull', 'Calavera susurrante', 'S', true, null, 2, 'CATCH: 2 remordimientos. Display face-up in front of you. Once per turn you may peek at a Fish of your choice.', { display: 'skull', catch: [R(2), { k: 'display' }] }),
  F('II-03', 'subMatriarch', 'Sub Matriarch', 'L', true, 6, 2, 'Sub Matriarch costs 1 difficulty more to catch for each Fish you have in your hand.', { perHand: true }),
  F('II-05', 'mermaid', 'Mermaid', 'M', true, 4, 4, 'CATCH: Remordimiento + Peek at two Fish. EAT: 2 refresh + Remordimiento + Peek at two Fish.', { catch: [R(1), { k: 'peek', n: 2 }], eat: [RF(2), R(1), { k: 'peek', n: 2 }] }),
  F('II-06', 'spiderCrab', 'Spider Crab', 'M', false, 4, 3, 'EAT: 2 increment + discard 2 remordimientos.', { eat: [INC(2), X(2)] }),
  F('II-07', 'siren', 'Siren', 'M', true, 5, 3, 'REVEAL: All players at Sea may choose to draw a remordimiento and move their boat to Depth II.', { reveal: [{ k: 'siren' }] }),
  F('II-08', 'amulet', 'Amulet of Agartha', 'S', true, null, 3, 'CATCH: 3 remordimientos. Display face up in front of you. Take the Omen Die and treat it as one of your player dice.', { display: 'amulet', catch: [R(3), { k: 'display' }, { k: 'omen' }] }),
  F('II-10', 'ironCoffin', 'Ataúd de hierro', 'M', true, null, 0, 'CATCH: 2 remordimientos. Display face up in front of you. At any time, you may offer up to two of your remordimiento cards to another player. If they accept, they may refresh.', { display: 'coffin', catch: [R(2), { k: 'display' }] }),
  F('II-11', 'lamprey', 'Lamprey', 'S', false, 2, 1, 'REVEAL: Reveal a large Fish from your hand to catch this automatically. EAT: 2 increment.', { auto: { kind: 'showSize', size: 'L', onReveal: true }, eat: [INC(2)] }),
  F('II-12', 'frilledShark', 'Frilled Shark', 'M', false, 4, 2, 'CATCH: Discard one small Fish. EAT: 2 increment.', { shark: true, catch: [{ k: 'discardSmall' }], eat: [INC(2)] }),
  F('II-13', 'remora', 'Remora', 'S', false, 2, 1, 'REVEAL: Reveal a shark from your hand to catch this automatically. EAT: 2 increment.', { auto: { kind: 'showShark', onReveal: true }, eat: [INC(2)] }),
  F('II-14', 'colossalSquid', 'Colossal Squid', 'L', false, 3, null, 'REVEAL: Catch automatically. Display face up in front of you. You can only fish in the column where you caught this.', { display: 'squid', reveal: [{ k: 'autoCatch' }] }),
  F('II-15', 'rotfish', 'Rotfish', 'S', true, 3, 2, 'CATCH: Remordimiento + Flip your lata de lombrices. EAT: refresh + Remordimiento + Flip your lata de lombrices.', { catch: [R(1), { k: 'worms' }], eat: [RF(1), R(1), { k: 'worms' }] }),
  F('II-16', 'northernStargazer', 'Northern Stargazer', 'S', false, 3, 2, "REVEAL: If you don't catch Northern Stargazer, shuffle it into this Shoal.", { reveal: [{ k: 'ifMiss', then: 'shuffle' }] }),
  F('II-17', 'humpback', 'Humpback Whale', null, null, null, null, 'REVEAL: All players discard 2 remordimientos + increment. Discard Humpback Whale. This does not count as an action.', { reveal: [X(2, 'all'), INC(1, 'all'), { k: 'discardThis' }, { k: 'again' }] }),
  F('II-18', 'selkie', 'Selkie', 'L', true, 6, 5, 'CATCH: Flip the coin. Heads: 3 fishbucks. Tails: All other players 1 fishbuck.', { catch: [COIN([{ k: 'bucks', n: 3 }], [{ k: 'bucks', n: 1, who: 'others' }])] }),
  F('II-19', 'styeEel', 'Stye Eel', 'S', true, 3, 3, 'Must be caught with exactly one die. CATCH: Remordimiento + Peek at one Fish. EAT: Remordimiento + Peek at two Fish.', { exact: 1, mustPay: true, catch: [R(1), { k: 'peek', n: 1 }], eat: [R(1), { k: 'peek', n: 2 }] }),
  F('II-20', 'greenMoray', 'Green Moray', 'M', false, 3, 2, 'Must be caught with exactly one die. EAT: 2 increment.', { exact: 1, mustPay: true, eat: [INC(2)] }),
  F('II-21', 'orca', 'Orca', 'L', false, 0, 3, 'CATCH: Display face-up in front of you. All Foul Fish cost 1 difficulty less to catch.', { display: 'orca', catch: [{ k: 'display' }] }),
  F('II-24', 'boxJelly', 'Box Jellyfish', 'M', false, 3, 2, 'REVEAL: Reroll one of your fresh dice.', { reveal: [{ k: 'reroll1' }] }),
  F('II-25', 'giantOctopus', 'Giant Octopus', 'L', false, 6, 4, 'Must be caught with exactly two dice. EAT: 3 increment + discard a remordimiento.', { exact: 2, mustPay: true, eat: [INC(3), X(1)] }),
  F('II-26', 'halibut', 'Halibut', 'M', false, 3, 2, 'EAT: 2 increment + discard 2 remordimientos.', { eat: [INC(2), X(2)] }),
  F('II-27', 'dunkleosteus', 'Dunkleosteus', 'L', true, 6, 5, 'CATCH: Remordimiento + Discard the top Fish of all Shoals.', { catch: [R(1), { k: 'discardTops', n: 1 }] }),
  F('II-29', 'bluefin', 'Bluefin Tuna', 'L', false, 5, 3, 'CATCH: All players discard a remordimiento. EAT: 3 increment + discard 2 remordimientos.', { catch: [X(1, 'all')], eat: [INC(3), X(2)] }),
  F('II-30', 'bathyphysa', 'Bathyphysa Conifera', 'S', false, 2, null, 'REVEAL: Give this to another player of your choice.', { reveal: [{ k: 'give', to: 'choose' }] }),
  F('II-31', 'monkfish', 'Monkfish', 'M', false, 4, 3, 'EAT: 2 increment + discard 2 remordimientos.', { eat: [INC(2), X(2)] }),
  F('II-32', 'midasDevil', 'Midas Devil', 'S', true, 3, 3, 'CATCH: Flip the coin. Heads: 3 fishbucks. Tails: All other players 1 fishbuck.', { catch: [COIN([{ k: 'bucks', n: 3 }], [{ k: 'bucks', n: 1, who: 'others' }])] }),
  F('II-33', 'bowelAngel', 'Bowel Angel', 'M', true, 5, 4, 'REVEAL: All players draw a remordimiento. EAT: 2 refresh + 3 remordimientos.', { reveal: [R(1, 'all')], eat: [RF(2), R(3)] }),
  F('II-34', 'fringehead', 'Sarcastic Fringehead', 'S', false, 3, 2, 'EAT: 2 increment.', { eat: [INC(2)] }),
  F('II-35', 'friedEgg', 'Fried Egg Jellyfish', 'S', false, 2, 1, 'REVEAL: Reroll one of your fresh dice.', { reveal: [{ k: 'reroll1' }] }),
  F('II-36', 'mollusk', 'The Mollusk', 'M', true, 4, 3, 'REVEAL: Reveal all Fish in this column. EAT: 10 remordimientos + discard 8 remordimientos.', { reveal: [{ k: 'revealCol' }], eat: [R(10), X(8)] }),
  F('II-37', 'brittleLung', 'Brittle Lung', 'L', true, 7, 5, "REVEAL: Remordimiento + Must be caught with exactly three dice. If you don't catch Brittle Lung, discard it.", { reveal: [R(1), { k: 'exact', n: 3 }, { k: 'ifMiss', then: 'discard' }] }),
  F('II-38', 'stoorWorm', 'Stoor Worm', 'L', true, 7, 5, 'CATCH: Discard an item. All other players draw a remordimiento.', { catch: [{ k: 'discardItem' }, R(1, 'others')] }),
  F('II-39', 'greatWhite', 'Great White Shark', 'L', false, 6, 4, 'REVEAL: All players discard one small Fish.', { shark: true, reveal: [{ k: 'discardSmall', who: 'all' }] }),
  F('II-41', 'cruachanSpawn', 'Cruachan Spawn', 'L', true, 5, 4, 'CATCH: Flip the coin. Heads: All other players draw 2 remordimientos. Tails: draw 4 remordimientos.', { catch: [COIN([R(2, 'others')], [R(4)])] }),
  F('II-42', 'seaMonkey', 'Mono de mar', 'M', true, 5, 4, 'CATCH: Flip the coin. Heads: Give one of your remordimientos to each player. Tails: Each player gives one of their remordimientos to you.', { catch: [COIN([{ k: 'seaMonkey', mode: 'give' }], [{ k: 'seaMonkey', mode: 'take' }])] }),
  F('II-43', 'deepDealer', 'Deep Dealer', null, null, null, null, 'REVEAL: 2 remordimientos + Take the top two cards of the Supplies deck. Discard Deep Dealer.', { reveal: [R(2), { k: 'supplies', n: 2 }, { k: 'discardThis' }, { k: 'endTurn' }] }),
  F('II-44', 'griefLurker', 'Grief Lurker', 'L', true, 3, null, 'REVEAL: Give this to the player with the most remordimiento cards. If tied, discard Grief Lurker.', { reveal: [{ k: 'give', to: 'most' }] }),

  // ---------------- Profundidad III ----------------
  F('III-02', 'noFace', 'No Face', 'M', true, 5, 3, 'Reveal Two Face from your hand to catch this automatically. CATCH: 2 remordimientos.', { auto: { kind: 'showFish', fish: 'twoFace' }, catch: [R(2)] }),
  F('III-03', 'bride', 'Bride of the Sea', 'M', true, 6, 4, 'CATCH: Flip the coin. Heads: All players discard 2 remordimientos. Tails: All players draw 2 remordimientos.', { catch: [COIN([X(2, 'all')], [R(2, 'all')])] }),
  F('III-04', 'lanternfish', 'Lanternfish', 'S', false, 4, 3, 'REVEAL: Peek at the Fish under this one. EAT: 2 increment.', { reveal: [{ k: 'peekUnder' }], eat: [INC(2)] }),
  F('III-05', 'barreleye', 'Barreleye', 'S', false, 3, 2, 'REVEAL: Peek at the Fish at Depth II in this column. EAT: 2 increment.', { reveal: [{ k: 'peekD2col' }], eat: [INC(2)] }),
  F('III-06', 'profoundPeddler', 'Profound Peddler', null, null, null, null, 'REVEAL: 3 remordimientos + Take the top three cards of the Supplies deck. Discard Profound Peddler.', { reveal: [R(3), { k: 'supplies', n: 3 }, { k: 'discardThis' }, { k: 'endTurn' }] }),
  F('III-07', 'giantIsopod', 'Giant Isopod', 'L', false, 6, 6, 'You may discard a large Fish to catch this for free.', { auto: { kind: 'discardSize', size: 'L' } }),
  F('III-08', 'mermer', 'Mermer', 'S', true, 6, 5, 'REVEAL: Difficulty is 3 for this turn only. EAT: Flip the coin. Heads: discard 5 remordimientos. Tails: draw 4 remordimientos.', { revealDiff: 3, eat: [COIN([X(5)], [R(4)])] }),
  F('III-09', 'traumaLeech', 'Trauma Leech', 'L', true, 4, null, 'REVEAL: Give this to the player with the most remordimiento cards. If tied, discard Trauma Leech.', { reveal: [{ k: 'give', to: 'most' }] }),
  F('III-10', 'deepworm', 'Deepworm', 'S', true, 5, 3, 'CATCH: Remordimiento + Flip your lata de lombrices. EAT: 2 refresh + 2 remordimientos.', { catch: [R(1), { k: 'worms' }], eat: [RF(2), R(2)] }),
  F('III-11', 'gloomOrphan', 'Gloom Orphan', 'L', true, 5, null, 'REVEAL: Catch automatically. Display face-up in front of you. Any time you draw remordimiento cards, draw one more. You can only fish in the column where you caught this.', { display: 'gloom', reveal: [{ k: 'autoCatch' }] }),
  F('III-12', 'abyssalColony', 'Abyssal Colony', 'S', true, 3, null, 'REVEAL: Give this to another player of your choice.', { reveal: [{ k: 'give', to: 'choose' }] }),
  F('III-13', 'slitmouth', 'Slitmouth', 'S', true, 5, 4, 'CATCH: 2 remordimientos + increment. EAT: 2 refresh + 2 remordimientos.', { catch: [R(2), INC(1)], eat: [RF(2), R(2)] }),
  F('III-14', 'aphoticAsp', 'Aphotic Asp', 'S', true, 5, 3, 'CATCH: Remordimiento. EAT: 2 refresh + 2 remordimientos.', { catch: [R(1)], eat: [RF(2), R(2)] }),
  F('III-15', 'twoFace', 'Two Face', 'M', true, 5, 3, 'Reveal No Face from your hand to catch this automatically. CATCH: 2 remordimientos.', { auto: { kind: 'showFish', fish: 'noFace' }, catch: [R(2)] }),
  F('III-16', 'goblinShark', 'Goblin Shark', 'M', false, 6, 4, 'CATCH: Discard one small Fish.', { shark: true, catch: [{ k: 'discardSmall' }] }),
  F('III-17', 'kraken', 'Kraken', 'L', true, 9, 7, 'Must be caught with exactly three dice. REVEAL: 3 remordimientos + All other players draw a remordimiento.', { exact: 3, mustPay: true, reveal: [R(3), R(1, 'others')] }),
  F('III-18', 'denizen', 'Rocabarraigh Denizen', 'L', true, 8, 6, 'CATCH: 2 remordimientos + All other players draw a remordimiento.', { catch: [R(2), R(1, 'others')] }),
  F('III-19', 'varicolla', 'Varicolla', 'S', true, 5, 4, 'CATCH: 2 remordimientos + refresh. EAT: 2 refresh + 2 remordimientos.', { catch: [R(2), RF(1)], eat: [RF(2), R(2)] }),
  F('III-20', 'seaBishop', 'Sea Bishop', 'M', true, 6, 4, 'CATCH: Flip the coin. Heads: 4 fishbucks. Tails: All other players 2 fishbucks.', { catch: [COIN([{ k: 'bucks', n: 4 }], [{ k: 'bucks', n: 2, who: 'others' }])] }),
  F('III-22', 'pustor', 'Pustor', 'S', true, 5, 3, 'CATCH: Flip the coin. Heads: All other players draw a remordimiento. Tails: draw 3 remordimientos.', { catch: [COIN([R(1, 'others')], [R(3)])] }),
  F('III-23', 'treasureChest', 'Treasure Chest', 'L', false, null, 5, 'CATCH: discard 3 remordimientos + 8 fishbucks + Take the top three cards of the Supply deck. Discard Treasure Chest.', { catch: [X(3), { k: 'bucks', n: 8 }, { k: 'supplies', n: 3 }, { k: 'discardThis' }] }),
  F('III-24', 'whaleRoca', 'Whale of Rocabarraigh', null, null, null, null, 'REVEAL: All players draw 2 remordimientos + discard one item. Discard Whale of Rocabarraigh. This does not count as an action.', { reveal: [R(2, 'all'), { k: 'discardItem', who: 'all' }, { k: 'discardThis' }, { k: 'again' }] }),
  F('III-27', 'hagfish', 'Hagfish', 'S', false, 3, 2, 'Must be caught with exactly one die. EAT: 2 increment.', { exact: 1, eat: [INC(2)] }),
  F('III-28', 'gulperEel', 'Gulper Eel', 'M', false, 6, 4, 'Must be caught with exactly two dice.', { exact: 2, mustPay: true }),
  F('III-29', 'hollowInfant', 'Hollow Earth Infant', 'L', true, 9, 8, 'REVEAL: 3 remordimientos + All other players draw a remordimiento. CATCH: Discard the top three Fish of every Shoal.', { reveal: [R(3), R(1, 'others')], catch: [{ k: 'discardTops', n: 3 }] }),
  F('III-30', 'kelpie', 'Kelpie', 'L', true, 8, 6, 'REVEAL: All players at Sea draw a remordimiento.', { reveal: [R(1, 'allSea')] }),
  F('III-31', 'massOfEyes', 'Mass of Eyes', 'L', true, 7, 4, 'REVEAL: 3 remordimientos + Peek at three Fish. EAT: 3 remordimientos + 2 refresh + Peek at three Fish.', { reveal: [R(3), { k: 'peek', n: 3 }], eat: [R(3), RF(2), { k: 'peek', n: 3 }] }),
  F('III-32', 'anglerfish', 'Anglerfish', 'S', false, 4, 3, 'CATCH: Peek at the Fish under this one. You may choose to reveal it. EAT: 2 increment.', { catch: [{ k: 'peekUnder', reveal: true }], eat: [INC(2)] }),
  F('III-33', 'skitterfin', 'Skitterfin', 'S', true, 5, 4, "REVEAL: If you don't catch Skitterfin, give it to the player on your left. EAT: 2 refresh + 2 remordimientos.", { reveal: [{ k: 'ifMiss', then: 'left' }], eat: [RF(2), R(2)] }),
  F('III-34', 'oarfish', 'Oarfish', 'M', false, 6, 5, 'REVEAL: All players discard a remordimiento.', { reveal: [X(1, 'all')] }),
  F('III-35', 'magnapinna', 'Magnapinna Squid', 'L', false, 7, 6, '(no abilities)'),
  F('III-36', 'benthicSlug', 'Benthic Slug', 'S', true, 4, 2, 'CATCH: Remordimiento + Flip your lata de lombrices. EAT: 2 refresh + 2 remordimientos.', { catch: [R(1), { k: 'worms' }], eat: [RF(2), R(2)] }),
  F('III-38', 'eversquid', 'Eversquid', 'M', true, 2, 4, 'CATCH: 2 remordimientos. Display face-up in front of you. All Fair Fish cost 1 difficulty less to catch.', { display: 'eversquid', catch: [R(2), { k: 'display' }] }),
  F('III-39', 'bathyalQueen', 'Bathyal Queen', 'M', true, 7, 5, 'CATCH: 2 remordimientos + Reveal any number of Fish in any order.', { catch: [R(2), { k: 'revealAny' }] }),
  F('III-41', 'phantomJelly', 'Phantom Jellyfish', 'L', false, 6, 4, 'REVEAL: Reroll one of your fresh dice.', { reveal: [{ k: 'reroll1' }] }),
  F('III-42', 'plug', 'El Tapón', null, null, null, null, "Display this face up on the table. At the start of every player's turn, discard the top-leftmost Fish in the Sea.", { reveal: [{ k: 'plug' }, { k: 'endTurn' }] }),
  F('III-43', 'abyssalStar', 'Abyssal Star', 'M', true, 6, 3, 'CATCH: 2 remordimientos + Peek at one row or column.', { catch: [R(2), { k: 'peekLine' }] }),
  F('III-44', 'human', 'Human', 'M', true, 6, 4, 'REVEAL: All players draw a remordimiento. EAT: 3 refresh + 3 remordimientos.', { reveal: [R(1, 'all')], eat: [RF(3), R(3)] }),
  F('III-W', 'writhingMass', 'Writhing Mass', 'M', true, 7, 5, 'REVEAL: Reroll one of your fresh dice. All players draw a remordimiento.', { reveal: [{ k: 'reroll1' }, R(1, 'all')] }),
];

export const FISH_BY_ID: Record<string, FishDef> = Object.fromEntries(FISH.map((f) => [f.id, f]));

// ---------------- objetos y cachivaches ----------------
export type ItemKind = 'rod' | 'reel' | 'supply' | 'dink';
/** Modificadores pasivos de las cañas: tamaño o tipo de pez que cuesta menos. */
export type RodMod = { size?: Size; foul?: boolean; all?: true; first?: true; n: number };

export interface ItemDef {
  id: string;
  kind: ItemKind;
  name: string;
  nameEn: string;
  /** Se usa descartándolo (provisiones y cachivaches) o una vez por día (reeles). */
  use?: Op[];
  /** Dónde se puede usar: por defecto en el Mar y en el Puerto. */
  where?: 'sea' | 'port';
  /** Se usa mientras hay un pez en tu anzuelo, para pagarlo (reducciones). */
  onHook?: boolean;
  /** Se usa al comprar en el Puerto (descuentos). */
  onShop?: boolean;
  rod?: RodMod;
  /** Otras cañas y reeles con efecto propio. */
  special?: 'rodInfinite' | 'rodDead' | 'rodDeep' | 'centerpin' | 'boneWheel' | 'cloche';
  en: string;
}

const I = (id: string, kind: ItemKind, name: string, en: string, x: Partial<ItemDef> = {}): ItemDef => ({ id, kind, name: ITEM_ES[id] ?? name, nameEn: name, en, ...x });

export const ITEMS: ItemDef[] = [
  // Cañas (se equipan; son pasivas)
  I('rodInfinite', 'rod', 'Caña del infinito', 'When you cast, you may discard a cachivache to peek at the top three Fish of the Shoal and place them back in any order, before revealing the top Fish.', { special: 'rodInfinite' }),
  I('woodBrassRod', 'rod', 'Wood and Brass Rod', 'Middling Fish cost 1 less to catch.', { rod: { size: 'M', n: 1 } }),
  I('narwhalRod', 'rod', 'Narwhal Rod', 'All Fish cost 1 less to catch.', { rod: { all: true, n: 1 } }),
  I('rodDead', 'rod', 'Caña de los muertos', 'Ignore reveal abilities on Fish you reveal.', { special: 'rodDead' }),
  I('rodFortune', 'rod', 'Rod of Fortune', 'Fair Fish cost 1 less to catch.', { rod: { foul: false, n: 1 } }),
  I('rodManchineel', 'rod', 'Rod of Manchineel', 'Foul Fish cost 1 less to catch.', { rod: { foul: true, n: 1 } }),
  I('luckyPole', 'rod', 'Lucky Pole', 'Your first Fish each Day costs 2 less to catch.', { rod: { first: true, n: 2 } }),
  I('bambooPole', 'rod', 'Split Bamboo Pole', 'Small Fish cost 1 less to catch.', { rod: { size: 'S', n: 1 } }),
  I('rodDeep', 'rod', 'Rod of the Deep', 'When you cast, peek at the top two Fish of the Shoal and place them back in any order. Reveal the top Fish.', { special: 'rodDeep' }),
  I('trollingRod', 'rod', 'Trolling Rod', 'Large Fish cost 1 less to catch.', { rod: { size: 'L', n: 1 } }),
  // Reeles (se equipan; los "una vez por día" se usan cuando querés en tu turno)
  I('woodBrassReel', 'reel', 'Wood and Brass Reel', 'Once per day, you may reroll up to two of your Fresh dice.', { use: [{ k: 'rerollUpTo', n: 2 }] }),
  I('abyssalReel', 'reel', 'Abyssal Reel', 'Once per day, you may set any three Fresh dice to their highest Value.', { use: [{ k: 'setMax', n: 3 }] }),
  I('stopLatch', 'reel', 'Stop-Latch', 'Once per day, you may set any one Fresh die to its highest Value.', { use: [{ k: 'setMax', n: 1 }] }),
  I('reelDeep', 'reel', 'Reel of the Deep', 'Once per day, if you are at Sea, you may place your boat at Depth II.', { use: [{ k: 'depth2' }], where: 'sea' }),
  I('reelInfinite', 'reel', 'Reel of the Infinite', 'Once per day, if you are at Sea, you may move your Boat down one Depth.', { use: [{ k: 'descend' }], where: 'sea' }),
  I('reelFortune', 'reel', 'Reel of Fortune', 'Once per day, you may reroll all your Fresh dice until they each have a Value greater than one.', { use: [{ k: 'rerollAllGt1' }] }),
  I('centerpin', 'reel', 'Centerpin Reel', 'When you would draw a cachivache card, draw three instead.', { special: 'centerpin' }),
  I('manifoldReel', 'reel', 'Manifold Reel', 'Once per day, you may set any two Fresh dice to their highest Value.', { use: [{ k: 'setMax', n: 2 }] }),
  I('boneWheel', 'reel', 'Bone Wheel', 'Retain unspent points on dice.', { special: 'boneWheel' }),
  I('solidBrassReel', 'reel', 'Solid Brass Reel', 'Once per day, you may reroll any number of your Fresh dice.', { use: [{ k: 'rerollAny' }] }),
  // Provisiones (se descartan al usarlas)
  I('scotchEgg', 'supply', 'Scotch Egg', 'Discard: refresh.', { use: [RF(1)] }),
  I('spyglass', 'supply', 'Curious Spyglass', 'Discard: Peek at one column.', { use: [{ k: 'peekCol' }] }),
  I('chum', 'supply', 'Bucket of Chum', 'Discard: 3 remordimientos + Reduce a Fish Difficulty to 0.', { use: [R(3), { k: 'reduceTo0' }], onHook: true }),
  I('caskAle', 'supply', 'Cask Ale', 'Discard: discard 2 remordimientos.', { use: [X(2)] }),
  I('absinthe', 'supply', 'Absinthe', 'Discard: discard 5 remordimientos at random.', { use: [X(5, 'me', true)] }),
  I('leeches', 'supply', 'Jar of Leeches', 'Discard: Reduce a Fish difficulty by 4.', { use: [{ k: 'reduce', n: 4 }], onHook: true }),
  I('mermaidEyes', 'supply', 'Mermaid Eyes', 'Discard: Peek at two Fish.', { use: [{ k: 'peek', n: 2 }] }),
  I('clawHammer', 'supply', 'Claw Hammer', 'Discard: Use only at Port. Return all of your mounted Fish to your hand.', { use: [{ k: 'returnMounted' }], where: 'port' }),
  I('bookDeep', 'supply', 'Book of the Deep', 'Discard: Remordimiento + Peek at one row.', { use: [R(1), { k: 'peekRow' }] }),
  I('divingBell', 'supply', "Halley's Diving Bell", 'Discard: Move your Boat down one Depth.', { use: [{ k: 'descend' }], where: 'sea' }),
  I('restlessStone', 'supply', 'Restless Stone', 'Discard: 2 remordimientos + 3 refresh.', { use: [R(2), RF(3)] }),
  I('divingLantern', 'supply', 'Diving Lantern', 'Discard: Reveal one column in any order.', { use: [{ k: 'revealColAny' }] }),
  I('moonshine', 'supply', 'Moonshine', 'Discard: discard 4 remordimientos at random.', { use: [X(4, 'me', true)] }),
  I('cloche', 'supply', 'Cloche', 'You may mount a small Fish on this card. At the end of the game, if you have the highest remordimiento Value, discard it. Otherwise, double its Value.', { special: 'cloche' }),
  I('blackTea', 'supply', 'Black Tea', 'Discard: discard a remordimiento.', { use: [X(1)] }),
  I('cullenSkink', 'supply', 'Cullen Skink', 'Discard: 2 refresh.', { use: [RF(2)] }),
  I('maggots', 'supply', 'Bag of Maggots', 'Discard: Reduce a Fish Difficulty by 2.', { use: [{ k: 'reduce', n: 2 }], onHook: true }),
  I('heartFathoms', 'supply', 'Heart of the Fathoms', 'Discard: Reveal all Fish in any order.', { use: [{ k: 'revealAll' }] }),
  I('monkeyPaw', 'supply', "Mono de mar's Paw", 'Discard: Remordimiento + 2 refresh.', { use: [R(1), RF(2)] }),
  I('darkRum', 'supply', 'Barbadian Dark Rum', 'Discard: discard 3 remordimientos.', { use: [X(3)] }),
  // cachivaches
  I('bottle', 'dink', 'Message in a Bottle', 'Discard: discard a remordimiento.', { use: [X(1)] }),
  I('moonJelly', 'dink', 'Moon Jellyfish', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('whitebait', 'dink', 'Whitebait', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('dollHead', 'dink', 'Doll Head', 'Discard: Reduce a Shop cost by 1.', { use: [{ k: 'shopDisc', n: 1 }], onShop: true }),
  I('locket', 'dink', 'Locket', 'Discard: Reduce a Shop cost by 1.', { use: [{ k: 'shopDisc', n: 1 }], onShop: true }),
  I('scad', 'dink', 'Scad', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('tire', 'dink', 'Tire', 'Discard: Reduce a Shop cost by 1.', { use: [{ k: 'shopDisc', n: 1 }], onShop: true }),
  I('fishHead', 'dink', 'Fish Head', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('pinfish', 'dink', 'Pinfish', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('oldBoot', 'dink', 'Old Boot', 'No effect, but act like you got something good.'),
  I('toe', 'dink', 'Toe', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('seaweed', 'dink', 'Clump of Seaweed', "No effect, but hang in there. You'll be okay."),
  I('syringe', 'dink', 'Syringe', 'Discard: draw 2 remordimientos.', { use: [R(2)] }),
  I('ballyhoo', 'dink', 'Ballyhoo', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('shrimp', 'dink', 'Shrimp', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('ear', 'dink', 'Ear', 'Discard: Reduce a Fish Difficulty by 1 OR Reduce a Shop cost by 1.', { use: [{ k: 'reduceOrShop', n: 1 }], onHook: true, onShop: true }),
  I('pearl', 'dink', 'Pearl', 'Discard: Reduce a Shop cost by 2.', { use: [{ k: 'shopDisc', n: 2 }], onShop: true }),
  I('seaGlass', 'dink', 'Sea Glass', 'Discard: discard a remordimiento.', { use: [X(1)] }),
  I('pocketWatch', 'dink', 'Pocket Watch', 'Discard: Reduce a Shop cost by 1.', { use: [{ k: 'shopDisc', n: 1 }], onShop: true }),
  I('wallet', 'dink', 'Wallet', 'Discard: Reduce a Shop cost by 1.', { use: [{ k: 'shopDisc', n: 1 }], onShop: true }),
  I('crab', 'dink', 'Crab', 'Discard: Reduce a Fish Difficulty by 2.', { use: [{ k: 'reduce', n: 2 }], onHook: true }),
  I('eel', 'dink', 'Eel', 'Discard: Reduce a Fish Difficulty by 2.', { use: [{ k: 'reduce', n: 2 }], onHook: true }),
  I('finger', 'dink', 'Finger', 'Discard: Reduce a Fish Difficulty by 1.', { use: [{ k: 'reduce', n: 1 }], onHook: true }),
  I('bearerBond', 'dink', 'Bearer Bond', 'Discard: Reduce a Shop cost by 2.', { use: [{ k: 'shopDisc', n: 2 }], onShop: true }),
  I('oddRing', 'dink', 'Odd Ring', 'Discard: draw 2 remordimientos.', { use: [R(2)] }),
];

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

// ---------------- Remordimientos ----------------
export const REGRET_NAMES = ['Remordimiento pasajero', 'Remordimiento persistente', 'Remordimiento pesado', 'Remordimiento profundo'];
/** Valores del mazo completo: 0 ×10, 1 ×20, 2 ×20, 3 ×10. En la partida se usan 10 por jugador. */
export const REGRET_COUNTS = [10, 20, 20, 10];

// ---------------- dados ----------------
export type DieKind = 'player' | 'teal' | 'green' | 'orange' | 'omen';
export const FACES: Record<DieKind, number[]> = {
  player: [1, 1, 2, 3],
  teal: [0, 0, 1, 2],
  green: [1, 1, 2, 3],
  orange: [2, 3, 2, 3],
  omen: [1, 2, 3, 4],
};
export const DIE_NAME: Record<DieKind, string> = { player: 'de jugador', teal: 'celeste', green: 'verde', orange: 'naranja', omen: 'del Presagio' };
/** Dados de equipo en la bolsa (conteo del mod). */
export const TACKLE_COUNTS: Record<'teal' | 'green' | 'orange', number> = { teal: 9, green: 8, orange: 7 };

// ---------------- tablas ----------------
/** Locura según la cantidad de cartas de remordimiento: modificador de justos, de malditos y máximo de dados. */
export function madness(cards: number): { level: number; fair: number; foul: number; maxDice: number; discount: number } {
  if (cards <= 0) return { level: 0, fair: 2, foul: -2, maxDice: 4, discount: 0 };
  if (cards <= 3) return { level: 1, fair: 1, foul: -1, maxDice: 5, discount: 0 };
  if (cards <= 6) return { level: 2, fair: 1, foul: 0, maxDice: 5, discount: 0 };
  if (cards <= 9) return { level: 3, fair: 0, foul: 1, maxDice: 6, discount: 0 };
  if (cards <= 12) return { level: 4, fair: -1, foul: 1, maxDice: 7, discount: 0 };
  return { level: 5, fair: -2, foul: 2, maxDice: 8, discount: 1 };
}
export const MADNESS_ROWS = ['0', '1–3', '4–6', '7–9', '10–12', '13+'];
export const MOUNTS = [2, 3, 2];
export const SHOP_PRICES = [1, 3, 5];
export const BUCKS_MAX = 10;
export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
/** Dificultad esperable por tamaño y profundidad (lo que dice el dorso). */
export const DIFF_RANGE: Record<Depth, Record<Size, string>> = {
  1: { S: '0–2', M: '1–3', L: '2–4' },
  2: { S: '1–3', M: '2–4', L: '3–5' },
  3: { S: '2–4', M: '3–5', L: '4+' },
};
export const SIZE_NAME: Record<Size, string> = { S: 'chico', M: 'mediano', L: 'grande' };

// ---------------- textos en castellano ----------------
const whoText = (who: Who | undefined, verbMe: string, verbAll: string): string =>
  who === 'all' ? `Todos ${verbAll}` : who === 'others' ? `Los demás ${verbAll}` : who === 'allSea' ? `Todos los que están en el Mar ${verbAll}` : verbMe;
const reg = (n: number) => (n === 1 ? '1 remordimiento' : `${n} remordimientos`);

export function opText(op: Op): string {
  switch (op.k) {
    case 'drawR': return whoText(op.who, `robás ${reg(op.n)}`, `roban ${reg(op.n)}`);
    case 'discR': return whoText(op.who, `descartás ${reg(op.n)}`, `descartan ${reg(op.n)}`) + (op.random ? ' al azar' : '');
    case 'inc': return whoText(op.who, op.n === 1 ? 'subís un dado' : `subís dados ${op.n} veces`, 'suben un dado');
    case 'refresh': return op.n === 1 ? 'refrescás un dado' : `refrescás ${op.n} dados`;
    case 'reroll1': return 'podés volver a tirar un dado fresco';
    case 'bucks': return whoText(op.who, `ganás ${op.n} $`, `ganan ${op.n} $ cada uno`);
    case 'coin': return `moneda: cara, ${opsText(op.h)}; cruz, ${opsText(op.t)}`;
    case 'or': return `${opsText(op.a)} o ${opsText(op.b)}`;
    case 'peek': return op.n === 1 ? 'espiás un pez' : `espiás ${op.n} peces`;
    case 'peekRow': return 'espiás una fila';
    case 'peekCol': return 'espiás una columna';
    case 'peekLine': return 'espiás una fila o una columna';
    case 'peekUnder': return op.reveal ? 'espiás el pez de abajo y podés revelarlo' : 'espiás el pez de abajo';
    case 'peekD2col': return 'espiás el pez de la profundidad II de esta columna';
    case 'revealCol': return 'se revelan todos los peces de esta columna';
    case 'revealColAny': return 'revelás una columna en el orden que quieras';
    case 'revealAll': return 'revelás todos los peces en el orden que quieras';
    case 'revealAny': return 'revelás los peces que quieras en el orden que quieras';
    case 'supplies': return op.n === 1 ? 'te llevás la provisión de arriba' : `te llevás ${op.n} provisiones de arriba`;
    case 'worms': return 'tu lata de lombrices vuelve boca arriba';
    case 'discardSmall': return whoText(op.who, 'descartás un pez chico', 'descartan un pez chico');
    case 'discardItem': return whoText(op.who, 'descartás un objeto', 'descartan un objeto');
    case 'give': return op.to === 'choose' ? 'se lo das a quien elijas' : op.to === 'right' ? 'va al de tu derecha' : op.to === 'left' ? 'va al de tu izquierda' : 'va al que tiene más remordimientos (si empatan, se descarta)';
    case 'ifMiss': return op.then === 'right' ? 'si no lo atrapás, va al de tu derecha' : op.then === 'left' ? 'si no lo atrapás, va al de tu izquierda' : op.then === 'shuffle' ? 'si no lo atrapás, se mezcla en el cardumen' : 'si no lo atrapás, se descarta';
    case 'autoCatch': return 'lo atrapás solo y queda a la vista';
    case 'display': return 'queda a la vista';
    case 'discardThis': return 'se descarta';
    case 'exact': return `hay que atraparlo con ${op.n} dados exactos`;
    case 'discardTops': return op.n === 1 ? 'se descarta el pez de arriba de cada cardumen' : `se descartan los ${op.n} peces de arriba de cada cardumen`;
    case 'siren': return 'los que están en el Mar pueden robar un remordimiento e ir a la profundidad II';
    case 'plug': return 'queda en la mesa: al empezar cada turno se descarta el primer pez del Mar';
    case 'seaMonkey': return op.mode === 'give' ? 'le das un remordimiento a cada uno' : 'cada uno te da un remordimiento';
    case 'omen': return 'te llevás el dado del Presagio';
    case 'again': return 'podés volver a pescar';
    case 'endTurn': return 'termina tu turno';
    case 'descend': return 'bajás una profundidad';
    case 'depth2': return 'tu barco va a la profundidad II';
    case 'reduce': return `−${op.n} a la dificultad del pez`;
    case 'reduceTo0': return 'la dificultad del pez pasa a 0';
    case 'shopDisc': return `−${op.n} $ en una tienda`;
    case 'reduceOrShop': return `−${op.n} a la dificultad o −${op.n} $ en una tienda`;
    case 'returnMounted': return 'tus peces montados vuelven a tu mano';
    case 'setMax': return op.n === 1 ? 'un dado fresco a su valor máximo' : `${op.n} dados frescos a su valor máximo`;
    case 'rerollUpTo': return `volvés a tirar hasta ${op.n} dados frescos`;
    case 'rerollAny': return 'volvés a tirar los dados frescos que quieras';
    case 'rerollAllGt1': return 'volvés a tirar tus dados frescos hasta que todos valgan más de 1';
  }
}

export function opsText(ops: Op[]): string {
  const t = ops.filter((o) => o.k !== 'endTurn').map(opText).join(', ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Texto de un pez en castellano, por partes. */
export function fishLines(f: FishDef): { tag: string; text: string }[] {
  const out: { tag: string; text: string }[] = [];
  if (f.exact) out.push({ tag: 'Siempre', text: `Hay que atraparlo con exactamente ${f.exact} ${f.exact === 1 ? 'dado' : 'dados'}.` });
  if (f.perHand) out.push({ tag: 'Siempre', text: 'Cuesta 1 más por cada pez en tu mano.' });
  if (f.auto) {
    const a = f.auto;
    const t = a.kind === 'showSize' ? 'Mostrá un pez grande de tu mano y lo atrapás gratis.'
      : a.kind === 'showShark' ? 'Mostrá un tiburón de tu mano y lo atrapás gratis.'
      : a.kind === 'showFish' ? `Mostrá ${FISH_BY_ID[a.fish].name} de tu mano y lo atrapás gratis.`
      : 'Podés descartar un pez grande para atraparlo gratis.';
    out.push({ tag: 'onReveal' in a ? 'Al revelar' : 'Siempre', text: t });
  }
  if (f.revealDiff !== undefined) out.push({ tag: 'Al revelar', text: `La dificultad es ${f.revealDiff} por este turno.` });
  if (f.reveal?.length) out.push({ tag: f.size ? 'Al revelar' : 'Evento', text: opsText(f.reveal) + '.' });
  if (f.catch?.length) out.push({ tag: 'Al atrapar', text: opsText(f.catch) + '.' });
  if (f.display) out.push({ tag: 'A la vista', text: DISPLAY_TEXT[f.display] });
  if (f.eat?.length) out.push({ tag: 'Al comer', text: opsText(f.eat) + '.' });
  return out;
}

export const DISPLAY_TEXT: Record<DisplayKind, string> = {
  larvae: 'Cada vez que robás remordimientos, robás uno más.',
  gloom: 'Cada vez que robás remordimientos, robás uno más. Solo podés pescar en la columna donde lo atrapaste.',
  squid: 'Solo podés pescar en la columna donde lo atrapaste.',
  orca: 'Los peces malditos te cuestan 1 menos.',
  eversquid: 'Los peces justos te cuestan 1 menos.',
  skull: 'Una vez por turno podés espiar un pez.',
  coffin: 'Cuando quieras, podés ofrecerle hasta 2 de tus remordimientos a otro jugador; si acepta, refresca un dado.',
  amulet: 'Tenés el dado del Presagio (1·2·3·4) como un dado de jugador más.',
};

export function itemText(it: ItemDef): string {
  if (it.rod) {
    const r = it.rod;
    const what = r.first ? 'Tu primer pez de cada día' : r.all ? 'Todos los peces' : r.size ? `Los peces ${SIZE_NAME[r.size]}s` : r.foul ? 'Los peces malditos' : 'Los peces justos';
    return `${what} ${r.first ? 'cuesta' : 'cuestan'} ${r.n} menos.`;
  }
  switch (it.special) {
    case 'rodInfinite': return 'Al lanzar, podés descartar un cachivache para espiar los 3 peces de arriba del cardumen y ordenarlos antes de revelar.';
    case 'rodDead': return 'Ignorás las habilidades "al revelar" de los peces que revelás (elegís cuáles).';
    case 'rodDeep': return 'Al lanzar, espiás los 2 peces de arriba del cardumen y los ordenás. Después se revela el de arriba.';
    case 'centerpin': return 'Cuando robás un cachivache, robás 3.';
    case 'boneWheel': return 'Los puntos de dado que sobran al pagar se guardan en un dado.';
    case 'cloche': return 'Podés montar un pez chico acá. Al final vale el doble, salvo que tengas el mayor valor de remordimientos: ahí se descarta.';
  }
  if (!it.use) return 'Sin efecto.';
  const t = opsText(it.use);
  return it.kind === 'reel' ? `Una vez por día: ${t.charAt(0).toLowerCase() + t.slice(1)}.` : `${t}.`;
}
