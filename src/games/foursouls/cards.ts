// Four Souls: las cartas del juego base (2ª edición). Solo datos; lo que hace cada una está en effects.ts.
// El texto en castellano sale de docs/four-souls.md (generado con un script desde ahí: si cambia una carta, se cambia allá primero).
// Las de las expansiones están en cards_exp.ts (de docs/four-souls-expansiones.md).
import { CARDS_EXP } from './cards_exp';

export type Deck = 'char' | 'start' | 'loot' | 'treasure' | 'monster' | 'soul' | 'room';
/** Las expansiones: Gold Box, Four Souls+, Requiem, Warp Zone y las promos. */
export type Exp = 'gb' | 'fsp' | 'rq' | 'wz' | 'promo';
export const EXPS: { k: Exp; name: string; sub: string }[] = [
  { k: 'gb', name: 'Gold Box', sub: '4 personajes, monstruos, tesoros y loot' },
  { k: 'fsp', name: 'Four Souls+', sub: '4 personajes, más jefes y maldiciones' },
  { k: 'rq', name: 'Requiem', sub: '20 personajes, habitaciones y almas bonus' },
  { k: 'wz', name: 'Warp Zone', sub: '20 personajes invitados y cartas raras' },
  { k: 'promo', name: 'Promos', sub: 'Tapeworm, Gish y cartas sueltas' },
];
export interface Reward { loot?: number; cents?: number; treasure?: number; rollCents?: boolean; rollLoot?: boolean }
export interface CardDef {
  id: string;
  deck: Deck;
  name: string;
  text: string;
  /** Personaje: su objeto inicial (Eden elige uno al empezar). */
  start?: string | null;
  /** Objeto con habilidad que se activa (↷ o $). */
  act?: boolean;
  /** Loot: cuántas copias hay en el mazo. */
  n?: number;
  /** Pills: el color. */
  sub?: string;
  /** Loot que queda en juego como objeto pasivo. */
  trinket?: boolean;
  /** Objeto de Guppy (para el alma de Guppy y las cartas que lo buscan). */
  guppy?: boolean;
  /** Objeto violeta (Daddy Haunt, Baby Haunt). */
  haunt?: boolean;
  /** The Chest: vale un alma si lo fueran a destruir. */
  soulish?: boolean;
  /** Monstruos: monstruo, evento o maldición. */
  kind?: 'monster' | 'event' | 'curse';
  hp?: number;
  /** Evasión (null: no se lo puede atacar). */
  ev?: number | null;
  atk?: number | null;
  /** Monstruo sagrado o maldito: su efecto funciona aunque nadie lo ataque. */
  aura?: 'holy' | 'cursed';
  reward?: Reward;
  rewardText?: string;
  souls?: number;
  /** De qué expansión es (sin esto: el juego base). */
  exp?: Exp;
  /** Una copia de una carta del juego base: hace lo mismo. */
  same?: string;
  /** Loot con Emboscada: se vuelve un monstruo. */
  ambush?: boolean;
  /** Indomable: no se puede poner en el descarte ni sacar de su espacio salvo muriendo. */
  indom?: boolean;
  /** Un evento que al salir se vuelve un objeto del jugador activo. */
  becomes?: 'item';
}

export const CARDS: CardDef[] = [
  {id: "c/isaac", deck: "char", name: "Isaac", start: "c/the-d6", text: ""},
  {id: "c/maggy", deck: "char", name: "Maggy", start: "c/yum-heart", text: ""},
  {id: "c/cain", deck: "char", name: "Cain", start: "c/slight-of-hand", text: "Si controlás esto cuando empieza el juego, vas primero."},
  {id: "c/judas", deck: "char", name: "Judas", start: "c/book-of-belial", text: ""},
  {id: "c/blue-baby", deck: "char", name: "Blue Baby", start: "c/forever-alone", text: ""},
  {id: "c/eve", deck: "char", name: "Eve", start: "c/the-curse", text: ""},
  {id: "c/samson", deck: "char", name: "Samson", start: "c/blood-lust", text: ""},
  {id: "c/lazarus", deck: "char", name: "Lazarus", start: "c/lazarus-rags", text: ""},
  {id: "c/eden", deck: "char", name: "Eden", start: null, text: "Al empezar el juego, mirá las 3 de arriba del mazo de tesoros y elegí una: es tu objeto inicial y gana Eterno. El resto al fondo del mazo."},
  {id: "c/lilith", deck: "char", name: "Lilith", start: "c/incubus", text: ""},
  {id: "c/the-forgotten", deck: "char", name: "The Forgotten", start: "c/the-bone", text: ""},
  {id: "c/the-d6", deck: "start", name: "The D6", act: true, text: "↷ Elegí una tirada de dado; su controlador la vuelve a tirar. Al final de tu turno, recargá esto."},
  {id: "c/yum-heart", deck: "start", name: "Yum Heart", act: true, text: "↷ Elegí un jugador o monstruo: prevení la próxima vez que reciba daño este turno. Al final de tu turno, recargá esto."},
  {id: "c/slight-of-hand", deck: "start", name: "Sleight of Hand", act: true, text: "↷ Mirá las 5 de arriba de un mazo y ponelas en cualquier orden."},
  {id: "c/book-of-belial", deck: "start", name: "Book of Belial", act: true, text: "↷ Sumá o restá 1 a una tirada. Al final de tu turno, recargá esto."},
  {id: "c/forever-alone", deck: "start", name: "Forever Alone", act: true, text: "↷ Elegí uno: robá 1¢ a otro jugador / mirá la carta de arriba de un mazo / descartá un loot y después looteá 1. Cada vez que recibas daño, recargá esto."},
  {id: "c/the-curse", deck: "start", name: "The Curse", act: true, text: "Al empezar tu turno, poné la carta de arriba de un mazo en su descarte. ↷ Poné la carta de arriba de un descarte arriba de su mazo."},
  {id: "c/blood-lust", deck: "start", name: "Blood Lust", act: true, text: "↷ Elegí un jugador o monstruo: gana +1 ataque hasta el final del turno. Al final de tu turno, recargá esto."},
  {id: "c/lazarus-rags", deck: "start", name: "Lazarus' Rags", act: false, text: "(pasivo) Cada vez que mueras, después de pagar las penalizaciones, ganá +1 tesoro."},
  {id: "c/incubus", deck: "start", name: "Incubus", act: true, text: "↷ Elegí uno: mirá la mano de un jugador y podés cambiar una carta tuya por una suya / looteá 1 y después poné una carta de tu mano arriba del mazo de loot."},
  {id: "c/the-bone", deck: "start", name: "The Bone", act: true, text: "↷ Poné un contador acá. $ Sacá 1 contador: sumá 1 a una tirada. $ Sacá 2: hacé 1 de daño a un monstruo o jugador. $ Sacá 5: se convierte en un alma (+1) y pierde todas las habilidades."},
  {id: "l/a-penny", deck: "loot", name: "A Penny!", n: 6, text: "Ganá 1¢."},
  {id: "l/2-cents", deck: "loot", name: "2 Cents!", n: 12, text: "Ganá 2¢."},
  {id: "l/3-cents", deck: "loot", name: "3 Cents!", n: 15, text: "Ganá 3¢."},
  {id: "l/4-cents", deck: "loot", name: "4 Cents!", n: 9, text: "Ganá 4¢."},
  {id: "l/a-nickel", deck: "loot", name: "A Nickel!", n: 5, text: "Ganá 5¢."},
  {id: "l/a-dime", deck: "loot", name: "A Dime!!", n: 1, text: "Ganá 10¢."},
  {id: "l/bomb", deck: "loot", name: "Bomb!", n: 4, text: "Hacé 1 de daño a un monstruo o jugador."},
  {id: "l/gold-bomb", deck: "loot", name: "Gold Bomb!!", n: 1, text: "Hacé 3 de daño a un monstruo o jugador."},
  {id: "l/butter-bean", deck: "loot", name: "Butter Bean!", n: 3, text: "Cancelá la habilidad ↷ o $ de un objeto, o un loot, que se está jugando."},
  {id: "l/dice-shard", deck: "loot", name: "Dice Shard", n: 3, text: "Elegí una tirada de dado; su controlador la vuelve a tirar."},
  {id: "l/lil-battery", deck: "loot", name: "Lil Battery", n: 4, text: "Recargá un objeto."},
  {id: "l/mega-battery", deck: "loot", name: "Mega Battery", n: 1, text: "Elegí un jugador: recargá cada objeto que controle."},
  {id: "l/soul-heart", deck: "loot", name: "Soul Heart", n: 2, text: "Elegí un jugador: prevení el próximo 1 de daño que fuera a recibir este turno."},
  {id: "l/ehwaz", deck: "loot", name: "Ehwaz", n: 1, text: "Poné en el descarte cada monstruo que no esté siendo atacado y reemplazá cada uno con la carta de arriba del mazo de monstruos."},
  {id: "l/dagaz", deck: "loot", name: "Dagaz", n: 1, text: "Elegí uno: destruí una maldición / elegí un jugador y prevení el próximo 1 de daño que fuera a recibir este turno."},
  {id: "l/blank-rune", deck: "loot", name: "Blank Rune", n: 1, text: "Tirá. 1: cada jugador gana 1¢. 2: cada jugador lootea 2. 3: cada jugador recibe 3 de daño. 4: cada jugador gana 4¢. 5: cada jugador lootea 5. 6: cada jugador gana 6¢."},
  {id: "l/pills", deck: "loot", name: "Pills!", sub: "rojas", n: 1, text: "Tirá. 1-2: ganás +1 ataque hasta el final del turno. 3-4: ganás +1 vida hasta el final del turno. 5-6: recibís 1 de daño."},
  {id: "l/pills-2", deck: "loot", name: "Pills!", sub: "amarillas", n: 1, text: "Tirá. 1-2: ganá 4¢. 3-4: ganá 7¢. 5-6: perdé 4¢."},
  {id: "l/pills-3", deck: "loot", name: "Pills!", sub: "azules", n: 1, text: "Tirá. 1-2: looteá 1. 3-4: looteá 3. 5-6: descartá 1 carta de loot."},
  {id: "l/o-the-fool", deck: "loot", name: "0. The Fool", n: 1, text: "Termina el turno. Cancelá todo lo que no se haya resuelto."},
  {id: "l/i-the-magician", deck: "loot", name: "I. The Magician", n: 1, text: "Cambiá el resultado de una tirada a un número que elijas (de 1 a 6)."},
  {id: "l/ii-the-high-priestess", deck: "loot", name: "II. The High Priestess", n: 1, text: "Elegí un jugador o monstruo y tirá: le hacés daño igual al resultado."},
  {id: "l/iii-the-empress", deck: "loot", name: "III. The Empress", n: 1, text: "Elegí un jugador: gana +1 ataque y +1 a las tiradas hasta el final del turno."},
  {id: "l/iv-the-emperor", deck: "loot", name: "IV. The Emperor", n: 1, text: "Mirá las 5 de arriba del mazo de monstruos. Poné 1 arriba y el resto al fondo."},
  {id: "l/v-the-hierophant", deck: "loot", name: "V. The Hierophant", n: 1, text: "Elegí un jugador o monstruo: prevení la próxima vez que reciba daño este turno, hasta 2."},
  {id: "l/vi-the-lovers", deck: "loot", name: "VI. The Lovers", n: 1, text: "Elegí un jugador: gana +2 vida hasta el final del turno."},
  {id: "l/vii-the-chariot", deck: "loot", name: "VII. The Chariot", n: 1, text: "Elegí un jugador: gana +1 ataque y +1 vida hasta el final del turno."},
  {id: "l/viii-justice", deck: "loot", name: "VIII. Justice", n: 1, text: "Elegí un jugador. Looteá y ganá ¢ hasta tener la misma cantidad de cada uno que él."},
  {id: "l/ix-the-hermit", deck: "loot", name: "IX. The Hermit", n: 1, text: "Mirá las 5 de arriba del mazo de tesoros. Poné 1 arriba y el resto al fondo."},
  {id: "l/x-wheel-of-fortune", deck: "loot", name: "X. Wheel of Fortune", n: 1, text: "Tirá. 1: ganá 1¢. 2: recibí 2 de daño. 3: looteá 3. 4: perdé 4¢. 5: ganá 5¢. 6: ganá +1 tesoro."},
  {id: "l/xi-strength", deck: "loot", name: "XI. Strength", n: 1, text: "Elegí un jugador: gana +1 ataque hasta el final del turno y puede atacar una vez más este turno."},
  {id: "l/xii-the-hanged-man", deck: "loot", name: "XII. The Hanged Man", n: 1, text: "Mirá la carta de arriba de cada mazo; podés poner cualquiera al fondo de su mazo. Después looteá 2."},
  {id: "l/xiii-death", deck: "loot", name: "XIII. Death", n: 1, text: "Matá a un jugador."},
  {id: "l/xiv-temperance", deck: "loot", name: "XIV. Temperance", n: 1, text: "Elegí uno: recibí 1 de daño y ganá 4¢ / recibí 2 de daño y ganá 8¢."},
  {id: "l/xv-the-devil", deck: "loot", name: "XV. The Devil", n: 1, text: "Destruí un objeto que controles. Si lo hacés, robá un objeto no eterno de un jugador o de la tienda."},
  {id: "l/xvi-the-tower", deck: "loot", name: "XVI. The Tower", n: 1, text: "Tirá. 1-2: cada jugador recibe 1 de daño. 3-4: cada monstruo recibe 1 de daño. 5-6: cada jugador recibe 2 de daño."},
  {id: "l/xvii-the-stars", deck: "loot", name: "XVII. The Stars", n: 1, text: "Ganá +1 tesoro."},
  {id: "l/xviii-the-moon", deck: "loot", name: "XVIII. The Moon", n: 1, text: "Mirá las 5 de arriba del mazo de loot. Poné 1 arriba y el resto al fondo."},
  {id: "l/xix-the-sun", deck: "loot", name: "XIX. The Sun", n: 1, text: "Poné esto al fondo del mazo de loot. Si lo hacés y es tu turno, tenés un turno extra después de este."},
  {id: "l/xx-judgement", deck: "loot", name: "XX. Judgement", n: 1, text: "Elegí al jugador con más almas (o uno de los empatados): destruye un alma que controle."},
  {id: "l/xxi-the-world", deck: "loot", name: "XXI. The World", n: 1, text: "Mirá la mano de cada jugador y después looteá 2."},
  {id: "l/purple-heart", deck: "loot", name: "Purple Heart", n: 1, trinket: true, text: "Al empezar tu turno, mirá la carta de arriba del mazo de monstruos; podés ponerla al fondo."},
  {id: "l/golden-horseshoe", deck: "loot", name: "Golden Horseshoe", n: 1, trinket: true, text: "Al empezar tu turno, mirá la carta de arriba del mazo de tesoros; podés ponerla al fondo."},
  {id: "l/cains-eye", deck: "loot", name: "Cain's Eye", n: 1, trinket: true, text: "Al empezar tu turno, mirá la carta de arriba del mazo de loot; podés ponerla al fondo."},
  {id: "l/swallowed-penny", deck: "loot", name: "Swallowed Penny", n: 1, trinket: true, text: "Cada vez que recibas daño, ganá 1¢."},
  {id: "l/counterfeit-penny", deck: "loot", name: "Counterfeit Penny", n: 1, trinket: true, text: "Si fueras a ganar ¢, en su lugar ganá esa cantidad +1¢."},
  {id: "l/curved-horn", deck: "loot", name: "Curved Horn", n: 1, trinket: true, text: "Tenés +1 ataque en tu primera tirada de ataque de cada turno."},
  {id: "l/broken-ankh", deck: "loot", name: "Broken Ankh", n: 1, trinket: true, text: "Cuando fueras a morir, tirá. 6: prevení la muerte; si es tu turno, cancelá todo lo que no se haya resuelto y terminá el turno."},
  {id: "l/bloody-penny", deck: "loot", name: "Bloody Penny", n: 1, trinket: true, text: "Cada vez que un jugador muera, antes de pagar las penalizaciones, looteá 1."},
  {id: "l/guppys-hairball", deck: "loot", name: "Guppy's Hairball", guppy: true, n: 1, trinket: true, text: "Cada vez que fueras a recibir daño, tirá. 6: prevení 1 de ese daño."},
  {id: "l/lost-soul", deck: "loot", name: "Lost Soul", n: 1, trinket: true, text: "Cuando entra en juego se convierte en un alma (+1) y deja de ser un objeto."},
  {id: "t/the-compass", deck: "treasure", name: "The Compass", act: false, text: "Al final de tu turno, mirá las 4 de arriba del mazo de loot y ponelas en cualquier orden."},
  {id: "t/cheese-grater", deck: "treasure", name: "Cheese Grater", act: false, text: "Cada vez que un jugador saque un 6, revelá la carta de arriba de cualquier mazo; ponela de vuelta arriba o en el descarte."},
  {id: "t/suicide-king", deck: "treasure", name: "Suicide King", act: false, text: "Cada vez que mueras, antes de pagar las penalizaciones, looteá 3."},
  {id: "t/crystal-ball", deck: "treasure", name: "Crystal Ball", act: true, text: "↷ Antes de que se tire un dado, elegí un número. Si la próxima tirada sale ese número, looteá 3."},
  {id: "t/empty-vessel", deck: "treasure", name: "Empty Vessel", act: false, text: "Mientras tengas 0 cartas de loot en la mano, tenés +1 ataque. Mientras tengas 0¢, tenés +1 a tus tiradas de ataque."},
  {id: "t/smelter", deck: "treasure", name: "Smelter", act: true, text: "$ Descartá una carta de loot: ganá 3¢."},
  {id: "t/synthoil", deck: "treasure", name: "Synthoil", act: false, text: "Tenés +1 a tus tiradas de ataque."},
  {id: "t/guppys-head", deck: "treasure", name: "Guppy's Head", act: true, guppy: true, text: "↷ Elegí un jugador: te da una carta de loot."},
  {id: "t/moms-bra", deck: "treasure", name: "Mom's Bra", act: true, text: "↷ Elegí un jugador o monstruo: la próxima vez que reciba daño, se reduce a 1."},
  {id: "t/chaos-card", deck: "treasure", name: "Chaos Card", act: true, text: "↷ Destruí esto. Si lo hacés, elegí uno: matá a un jugador o monstruo / destruí un objeto o un alma."},
  {id: "t/dinner", deck: "treasure", name: "Dinner", act: false, text: "+1 vida."},
  {id: "t/battery-bum", deck: "treasure", name: "Battery Bum", act: true, text: "$ Pagá 4¢: recargá un objeto."},
  {id: "t/the-d4", deck: "treasure", name: "The D4", act: true, text: "↷ Destruí esto. Si lo hacés, elegí un jugador: cambia cada objeto que controle (los destruye y los reemplaza con cartas de arriba del mazo de tesoros)."},
  {id: "t/spoon-bender", deck: "treasure", name: "Spoon Bender", act: true, text: "↷ Sumá 1 a una tirada."},
  {id: "t/restock", deck: "treasure", name: "Restock", act: false, text: "Al empezar tu turno, podés poner cualquier cantidad de objetos de la tienda en el descarte."},
  {id: "t/book-of-sin", deck: "treasure", name: "Book of Sin", act: true, text: "↷ Tirá. 1-2: ganá 1¢. 3-4: looteá 1. 5-6: ganás +1 vida hasta el final del turno."},
  {id: "t/mystery-sack", deck: "treasure", name: "Mystery Sack", act: true, text: "↷ Tirá. 1-2: looteá 1. 3-4: ganá 4¢. 5-6: nada."},
  {id: "t/daddy-haunt", deck: "treasure", name: "Daddy Haunt", act: false, haunt: true, text: "Si fueras a recibir daño, en su lugar recibí esa cantidad +1. Cuando mueras, antes de pagar las penalizaciones, dáselo a otro jugador."},
  {id: "t/edens-blessing", deck: "treasure", name: "Eden's Blessing", act: false, text: "Al final de tu turno, si tenés 0¢, ganá 6¢."},
  {id: "t/moms-box", deck: "treasure", name: "Mom's Box", act: false, text: "Cada vez que un jugador saque un 4, podés lootear 1 y después descartar un loot."},
  {id: "t/godhead", deck: "treasure", name: "Godhead", act: true, text: "↷ Cambiá el resultado de una tirada a 1 o a 6."},
  {id: "t/the-polaroid", deck: "treasure", name: "The Polaroid", act: false, text: "Al final de tu turno, si tenés 0 cartas de loot en la mano, looteá 2."},
  {id: "t/meat", deck: "treasure", name: "Meat!", act: false, text: "Tenés +1 a tus tiradas de ataque."},
  {id: "t/sack-head", deck: "treasure", name: "Sack Head", act: true, text: "↷ Mirá la carta de arriba de un mazo; podés ponerla al fondo."},
  {id: "t/tarot-cloth", deck: "treasure", name: "Tarot Cloth", act: false, text: "Cada vez que un jugador saque un 4, te tiene que dar una carta de loot."},
  {id: "t/eye-of-greed", deck: "treasure", name: "Eye of Greed", act: false, text: "Cada vez que un jugador saque un 5, ganás 3¢."},
  {id: "t/jawbone", deck: "treasure", name: "Jawbone", act: true, text: "↷ Robá 3¢ a un jugador."},
  {id: "t/shadow", deck: "treasure", name: "Shadow", act: false, text: "Si otro jugador fuera a pagar las penalizaciones de muerte, vos elegís qué objeto destruye y ganás las cartas de loot y los ¢ que fuera a perder."},
  {id: "t/ipecac", deck: "treasure", name: "Ipecac", act: false, text: "+1 ataque. Cada vez que hagas una tirada de ataque de 6, hacé 1 de daño a cada otro jugador."},
  {id: "t/monstros-tooth", deck: "treasure", name: "Monstro's Tooth", act: false, text: "Al empezar tu turno, elegí un jugador al azar: destruye un objeto que controle."},
  {id: "t/champion-belt", deck: "treasure", name: "Champion Belt", act: false, text: "Tenés +1 ataque en tu primera tirada de ataque de cada turno. Podés atacar una vez más en tu turno."},
  {id: "t/moms-purse", deck: "treasure", name: "Mom's Purse", act: false, text: "Looteá +1 en tu paso de looteo."},
  {id: "t/lucky-foot", deck: "treasure", name: "Lucky Foot", act: true, text: "↷ Sumá hasta 2 a una tirada que no sea de ataque."},
  {id: "t/brimstone", deck: "treasure", name: "Brimstone", act: false, text: "+1 ataque. Cada vez que hagas daño de combate a un monstruo, hacé 1 de daño a otro jugador."},
  {id: "t/diplopia", deck: "treasure", name: "Diplopia", act: true, text: "↷ Elegí un objeto pasivo no eterno: esto se convierte en una copia hasta el final del turno."},
  {id: "t/modeling-clay", deck: "treasure", name: "Modeling Clay", act: true, text: "↷ Elegí un objeto no eterno: esto se vuelve una copia de ese objeto (para siempre)."},
  {id: "t/two-of-clubs", deck: "treasure", name: "Two of Clubs", act: true, text: "↷ Elegí un jugador: hasta el final del turno, si fuera a lootear cualquier cantidad, lootea el doble."},
  {id: "t/remote-detonator", deck: "treasure", name: "Remote Detonator", act: true, text: "↷ Cada jugador vota un objeto en juego; se destruye el más votado. Si hay empate, no pasa nada."},
  {id: "t/the-chest", deck: "treasure", name: "The Chest", act: false, soulish: true, text: "Si esto fuera a ser destruido, en su lugar se convierte en un alma."},
  {id: "t/polydactyly", deck: "treasure", name: "Polydactyly", act: false, text: "Podés jugar una carta de loot más en tu turno. +1 ataque en tu primera tirada de ataque de cada turno."},
  {id: "t/decoy", deck: "treasure", name: "Decoy", act: true, text: "↷ Cambiá esto por un objeto no eterno que controle otro jugador."},
  {id: "t/monster-manual", deck: "treasure", name: "Monster Manual", act: true, text: "↷ Elegí un monstruo: el jugador activo tiene que atacarlo este turno si se puede."},
  {id: "t/the-midas-touch", deck: "treasure", name: "The Midas Touch", act: false, text: "Cada vez que muere un monstruo, ganá 3¢."},
  {id: "t/steamy-sale", deck: "treasure", name: "Steamy Sale!", act: false, text: "Los objetos de la tienda que compres cuestan 5¢ menos."},
  {id: "t/boomerang", deck: "treasure", name: "Boomerang", act: true, text: "↷ Elegí otro jugador: robale una carta de loot al azar."},
  {id: "t/the-habit", deck: "treasure", name: "The Habit", act: false, text: "La primera vez que recibas daño en cada turno, podés recargar un objeto."},
  {id: "t/mr-boom", deck: "treasure", name: "Mr. Boom", act: true, text: "↷ Hacé 1 de daño a un monstruo."},
  {id: "t/the-blue-map", deck: "treasure", name: "The Blue Map", act: false, text: "Al final de tu turno, mirá las 4 de arriba del mazo de tesoros y ponelas en cualquier orden."},
  {id: "t/bobs-brain", deck: "treasure", name: "Bob's Brain", act: false, text: "Cada vez que declares un ataque, tirá. 1-2: hacé 1 de daño a un monstruo. 3-4: hacé 1 de daño a un jugador. 5-6: recibí 1 de daño."},
  {id: "t/the-d100", deck: "treasure", name: "The D100", act: true, text: "↷ Tirá. 1: looteá 1. 2: looteá 2. 3: ganá 3¢. 4: ganá 4¢. 5: +1 vida hasta el final del turno. 6: +1 ataque hasta el final del turno."},
  {id: "t/moms-coin-purse", deck: "treasure", name: "Mom's Coin Purse", act: false, text: "Looteá +1 en tu paso de looteo."},
  {id: "t/the-dead-cat-guppy", deck: "treasure", name: "The Dead Cat", act: false, guppy: true, text: "Empieza con 9 contadores. Si fueras a recibir daño mientras tenga contadores, sacale esa cantidad y prevení ese daño."},
  {id: "t/finger", deck: "treasure", name: "Finger!", act: false, text: "Cada vez que un jugador saque un 2, podés cambiar un objeto no eterno tuyo por uno no eterno suyo."},
  {id: "t/guppys-paw", deck: "treasure", name: "Guppy's Paw", act: true, guppy: true, text: "↷ Pagá 1 de vida. Si lo hacés, elegí un jugador: prevení la próxima vez que reciba daño este turno, hasta 2."},
  {id: "t/cambion-conception", deck: "treasure", name: "Cambion Conception", act: false, text: "Cada vez que recibas daño, poné tantos contadores como el daño. Si tiene 6 o más, sacá 6 y ganá +1 tesoro."},
  {id: "t/bum-bo", deck: "treasure", name: "Bum-bo!", act: false, text: "Si fueras a ganar ¢, en su lugar sube de nivel esa cantidad. Nivel 1+: +2 a tu primera tirada de ataque de cada turno. Nivel 10+: +1 ataque. Nivel 25+: podés atacar cualquier cantidad de veces en tu turno."},
  {id: "t/contract-from-below", deck: "treasure", name: "Contract From Below", act: true, text: "$ Destruí 2 objetos que controles: robá un objeto no eterno de un jugador."},
  {id: "t/dead-bird", deck: "treasure", name: "Dead Bird", act: false, text: "Cada vez que un jugador saque un 3, podés mirar su mano y robarle una carta de loot."},
  {id: "t/the-poop", deck: "treasure", name: "The Poop", act: true, text: "Cada vez que recibas daño, poné un contador acá. $ Sacá un contador: prevení el próximo 1 de daño que fueras a recibir este turno."},
  {id: "t/placebo", deck: "treasure", name: "Placebo", act: true, text: "↷ Copia una habilidad ↷ de un objeto no eterno."},
  {id: "t/fanny-pack", deck: "treasure", name: "Fanny Pack", act: false, text: "Cada vez que recibas daño, looteá 1."},
  {id: "t/mini-mush", deck: "treasure", name: "Mini Mush", act: true, text: "↷ Restá hasta 2 a una tirada."},
  {id: "t/portable-slot-machine", deck: "treasure", name: "Portable Slot Machine", act: true, text: "$ Pagá 3¢ y tirá. 1-2: looteá 1. 3-4: ganá 4¢. 5-6: nada."},
  {id: "t/host-hat", deck: "treasure", name: "Host Hat", act: true, text: "↷ Prevení el próximo 1 de daño que fueras a recibir este turno. Cuando prevenís daño así, hacé 1 de daño a otro jugador."},
  {id: "t/no", deck: "treasure", name: "No!", act: true, text: "↷ Cancelá la habilidad ↷ o $ de un objeto."},
  {id: "t/dark-bum", deck: "treasure", name: "Dark Bum", act: false, text: "Al empezar tu turno, tirá. 1-2: ganá 3¢. 3-4: looteá 1. 5-6: recibí 1 de daño."},
  {id: "t/moms-shovel", deck: "treasure", name: "Mom's Shovel", act: true, text: "Entra en juego desactivado. ↷ Destruí esto. Si lo hacés, robá un alma de otro jugador."},
  {id: "t/the-shovel", deck: "treasure", name: "The Shovel", act: true, text: "↷ Poné una carta de monstruo (no evento) del descarte arriba del mazo de monstruos."},
  {id: "t/sacred-heart", deck: "treasure", name: "Sacred Heart", act: false, text: "Cuando fueras a sacar un 1, podés cambiarlo a 6."},
  {id: "t/guppys-collar", deck: "treasure", name: "Guppy's Collar", act: false, guppy: true, text: "Cada vez que fueras a morir, tirá. 1-3: prevení la muerte; si es tu turno, cancelá todo lo que no se haya resuelto y terminá tu turno."},
  {id: "t/glass-cannon", deck: "treasure", name: "Glass Cannon", act: true, text: "↷ Destruí otro objeto y tirá. 1-5: destruí esto y looteá 2. 6: recargá esto."},
  {id: "t/dads-lost-coin", deck: "treasure", name: "Dad's Lost Coin", act: false, text: "Cada vez que un jugador fuera a sacar un 1, podés obligarlo a volver a tirar."},
  {id: "t/box", deck: "treasure", name: "Box!", act: true, text: "↷ Destruí esto. Si lo hacés, podés jugar cualquier cantidad de loot extra hasta el final del turno."},
  {id: "t/pay-to-play", deck: "treasure", name: "Pay To Play", act: true, text: "$ Pagá 10¢: robá un objeto no eterno de un jugador."},
  {id: "t/blank-card", deck: "treasure", name: "Blank Card", act: true, text: "↷ La próxima vez que juegues un loot que no sea trinket ni emboscada este turno, copialo."},
  {id: "t/sack-of-pennies", deck: "treasure", name: "Sack of Pennies", act: true, text: "↷ Ganá 1¢. Cada vez que un jugador saque un 1, podés recargar esto."},
  {id: "t/tech-x", deck: "treasure", name: "Tech X", act: true, text: "↷ Poné un contador acá. $ Sacá 3 contadores: matá a un jugador o monstruo."},
  {id: "t/bum-friend", deck: "treasure", name: "Bum Friend", act: true, text: "↷ Looteá 1 y después poné una carta de tu mano arriba del mazo de loot."},
  {id: "t/spider-mod", deck: "treasure", name: "Spider Mod", act: false, text: "Cada vez que un jugador saque un 5, podés poner en el descarte un monstruo que no esté siendo atacado y reemplazarlo con la de arriba del mazo de monstruos."},
  {id: "t/the-relic", deck: "treasure", name: "The Relic", act: false, text: "Cada vez que un jugador saque un 1, looteá 1."},
  {id: "t/chaos", deck: "treasure", name: "Chaos", act: true, text: "↷ Cada jugador le da su mano al jugador de su izquierda."},
  {id: "t/compost", deck: "treasure", name: "Compost", act: true, text: "↷ La próxima vez que un jugador fuera a lootear, lootea desde arriba del descarte de loot."},
  {id: "t/donation-machine", deck: "treasure", name: "Donation Machine", act: true, text: "$ Dale otro objeto no eterno tuyo a otro jugador: ganás 8¢."},
  {id: "t/moms-razor", deck: "treasure", name: "Mom's Razor", act: false, text: "Cada vez que un jugador saque un 6, podés hacerle 1 de daño."},
  {id: "t/belly-button", deck: "treasure", name: "Belly Button", act: false, text: "Podés jugar una carta de loot más en tu turno. Cada vez que recibas daño, podés recargar tu personaje."},
  {id: "t/potato-peeler", deck: "treasure", name: "Potato Peeler", act: true, text: "↷ Poné la carta de arriba de cada mazo en su descarte."},
  {id: "t/the-battery", deck: "treasure", name: "The Battery", act: true, text: "↷ Recargá otro objeto."},
  {id: "t/dry-baby", deck: "treasure", name: "Dry Baby", act: false, text: "El daño que fueras a recibir se reduce a 1."},
  {id: "t/shiny-rock", deck: "treasure", name: "Shiny Rock", act: false, text: "Cada vez que actives un objeto, ganá 1¢."},
  {id: "t/theres-options", deck: "treasure", name: "There's Options", act: false, text: "Podés mirar la carta de arriba del mazo de tesoros cuando quieras durante tu turno. Podés comprar una vez más en tu turno."},
  {id: "t/pandoras-box", deck: "treasure", name: "Pandora's Box", act: true, text: "↷ Destruí esto. Si lo hacés, tirá. 1: ganá 1¢. 2: ganá 6¢. 3: matá a un monstruo. 4: looteá 3. 5: ganá 9¢. 6: se convierte en un alma (+1) y la ganás."},
  {id: "t/the-d10", deck: "treasure", name: "The D10", act: false, text: "Cada vez que un jugador saque un 3, podés poner la de arriba del mazo de monstruos en un espacio de monstruo que no esté siendo atacado."},
  {id: "t/baby-haunt", deck: "treasure", name: "Baby Haunt", act: false, haunt: true, text: "Los monstruos tienen +1 de evasión en tu turno. Cuando mueras, antes de pagar las penalizaciones, dáselo a otro jugador."},
  {id: "t/golden-razor-blade", deck: "treasure", name: "Golden Razor Blade", act: true, text: "$ Pagá 5¢: hacé 1 de daño a un monstruo o jugador."},
  {id: "t/charged-baby", deck: "treasure", name: "Charged Baby", act: false, text: "Cada vez que un jugador saque un 2, podés recargar un objeto."},
  {id: "t/the-map", deck: "treasure", name: "The Map", act: false, text: "Al final de tu turno, mirá las 4 de arriba del mazo de monstruos y ponelas en cualquier orden."},
  {id: "t/greeds-gullet", deck: "treasure", name: "Greed's Gullet", act: false, text: "Cada vez que mueras, antes de pagar las penalizaciones, ganá 8¢."},
  {id: "t/breakfast", deck: "treasure", name: "Breakfast", act: false, text: "+1 vida."},
  {id: "t/the-d20", deck: "treasure", name: "The D20", act: true, text: "↷ Cambiá un objeto (destruilo y reemplazalo con la de arriba del mazo de tesoros)."},
  {id: "t/curse-of-the-tower", deck: "treasure", name: "Curse of the Tower", act: false, text: "Cada vez que recibas daño, tirá. 1-3: cada otro jugador recibe 1 de daño. 4-6: hacé 1 de daño a un monstruo."},
  {id: "t/goat-head", deck: "treasure", name: "Goat Head", act: false, text: "Al final de tu turno, podés descartar cualquier cantidad de loot y después looteás esa misma cantidad."},
  {id: "t/flush", deck: "treasure", name: "Flush!", act: true, text: "↷ Elegí uno: poné cada monstruo que no esté siendo atacado al fondo del mazo de monstruos / poné cada objeto de la tienda al fondo del mazo de tesoros."},
  {id: "t/starter-deck", deck: "treasure", name: "Starter Deck", act: false, text: "Al final de tu turno, si tenés 8 o más cartas de loot en la mano, looteá 2."},
  {id: "t/razor-blade", deck: "treasure", name: "Razor Blade", act: true, text: "↷ Hacé 1 de daño a un jugador."},
  {id: "t/trinity-shield", deck: "treasure", name: "Trinity Shield", act: false, text: "Los otros jugadores no pueden jugar loot ni activar objetos en tu turno."},
  {id: "m/the-haunt", deck: "monster", name: "The Haunt", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Cada segunda vez que reciba daño en un turno, gana +1 de evasión hasta el final del turno."},
  {id: "m/trite", deck: "monster", name: "Trite", kind: "monster", hp: 1, ev: 5, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 0, text: ""},
  {id: "m/troll-bombs", deck: "monster", name: "Troll Bombs!", kind: "event", souls: 0, text: "¡Recibí 2 de daño! (el jugador activo)"},
  {id: "m/war", deck: "monster", name: "War", kind: "monster", hp: 3, ev: 3, atk: 1, reward: {"cents": 8}, rewardText: "8¢", souls: 1, text: "Cada vez que recibe daño, gana +1 ataque hasta el final del turno."},
  {id: "m/we-need-to-go-deeper", deck: "monster", name: "We Need To Go Deeper!", kind: "event", souls: 0, text: "Poné cualquier cantidad de cartas de monstruo (no eventos) del descarte arriba del mazo de monstruos. El jugador activo puede atacar una vez más este turno."},
  {id: "m/wizzob", deck: "monster", name: "Wizoob", kind: "monster", hp: 3, ev: 5, atk: 1, reward: {"loot": 3}, rewardText: "looteá 3", souls: 0, text: "Cuando muera, el jugador activo elige un jugador: destruye un alma que controle."},
  {id: "m/the-lamb", deck: "monster", name: "The Lamb", kind: "monster", hp: 6, ev: 3, atk: 6, reward: {"cents": 3}, rewardText: "3¢", souls: 1, text: "Cuando muera, el jugador activo puede elegir otro jugador: le da un alma que controle."},
  {id: "m/xl-floor", deck: "monster", name: "XL Floor!", kind: "event", souls: 0, text: "Agregá 1 espacio de monstruo. El jugador activo puede atacar una vez más este turno."},
  {id: "m/wrath", deck: "monster", name: "Wrath", kind: "monster", hp: 3, ev: 3, atk: 1, reward: {"cents": 6}, rewardText: "6¢", souls: 1, text: "Cuando muera, el jugador activo tira. 1-3: cada jugador recibe 1 de daño. 4-6: cada jugador recibe 2 de daño."},
  {id: "m/the-duke-of-flies", deck: "monster", name: "The Duke of Flies", kind: "monster", hp: 4, ev: 3, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 1, text: "Cada vez que fuera a recibir daño, el jugador activo tira. 1: prevení ese daño."},
  {id: "m/rage-creep", deck: "monster", name: "Rage Creep", kind: "monster", hp: 1, ev: 5, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 0, text: "El daño que haga al jugador activo también se lo hace al jugador de su izquierda."},
  {id: "m/red-host", deck: "monster", name: "Red Host", kind: "monster", hp: 2, ev: 3, atk: 2, reward: {"cents": 5}, rewardText: "5¢", souls: 0, text: ""},
  {id: "m/sloth", deck: "monster", name: "Sloth", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"cents": 1}, rewardText: "1¢", souls: 1, text: "Cuando muera, el jugador que lo mató descarta su mano."},
  {id: "m/spider", deck: "monster", name: "Spider", kind: "monster", hp: 1, ev: 4, atk: 1, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: ""},
  {id: "m/squirt", deck: "monster", name: "Squirt", kind: "monster", hp: 2, ev: 3, atk: 1, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: ""},
  {id: "m/ring-of-flies", deck: "monster", name: "Ring of Flies", kind: "monster", hp: 3, ev: 3, atk: 1, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: "Cada vez que el atacante saque 3 en una tirada de ataque, le roba al azar una carta de loot a otro jugador."},
  {id: "m/satan", deck: "monster", name: "Satan!", kind: "monster", hp: 6, ev: 4, atk: 2, reward: {"treasure": 2}, rewardText: "+2 tesoros", souls: 2, text: "Cada vez que el atacante saque 6 en una tirada de ataque, elige un jugador vivo: ese jugador muere."},
  {id: "m/stoney", deck: "monster", name: "Stoney", kind: "monster", hp: 3, ev: null, atk: null, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: "Los monstruos tienen +1 de evasión. No se lo puede atacar. Cuando muere otro monstruo, esto muere."},
  {id: "m/scolex", deck: "monster", name: "Scolex", kind: "monster", hp: 3, ev: 5, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Cada vez que haga daño de combate a un jugador, ese jugador descarta una carta de loot."},
  {id: "m/swarm-of-flies", deck: "monster", name: "Swarm of Flies", kind: "monster", hp: 5, ev: 2, atk: 1, reward: {"cents": 5}, rewardText: "5¢", souls: 0, text: "Cada vez que el atacante saque 5 en una tirada de ataque, recibe 1 de daño."},
  {id: "m/secret-room", deck: "monster", name: "Secret Room!", kind: "event", souls: 0, text: "Tirá. 1: recibí 3 de daño. 2-3: descartá 2 cartas de loot. 4-5: ganá 7¢. 6: ganá +1 tesoro."},
  {id: "m/the-bloat", deck: "monster", name: "The Bloat", kind: "monster", hp: 4, ev: 4, atk: 2, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Cada vez que haga daño de combate, hace 1 de daño a cada jugador que no es el activo."},
  {id: "m/shop-upgrade", deck: "monster", name: "Shop Upgrade!", kind: "event", souls: 0, text: "Agregá 2 espacios a la tienda. El jugador activo puede atacar una vez más este turno."},
  {id: "m/rag-man", deck: "monster", name: "Rag Man", kind: "monster", hp: 2, ev: 3, atk: 2, reward: {"loot": 3}, rewardText: "looteá 3", souls: 1, text: "Cuando muera, después de dar las recompensas, el jugador activo tira. 1 o 6: poné esto arriba del mazo de monstruos."},
  {id: "m/moms-eye", deck: "monster", name: "Mom's Eye", kind: "monster", hp: 1, ev: 4, atk: 2, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: "Cuando muera, el jugador activo puede mirar la mano de un jugador."},
  {id: "m/moms-hand", deck: "monster", name: "Mom's Hand", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"cents": 4}, rewardText: "4¢", souls: 0, text: "Cuando el atacante saque 6 en una tirada de ataque, cancelá todo lo que no se haya resuelto y termina el turno."},
  {id: "m/monstro", deck: "monster", name: "Monstro", kind: "monster", hp: 4, ev: 4, atk: 1, reward: {"cents": 6}, rewardText: "6¢", souls: 1, text: ""},
  {id: "m/mulliboom", deck: "monster", name: "Mulliboom", kind: "monster", hp: 1, ev: 2, atk: 4, reward: {"cents": 6}, rewardText: "6¢", souls: 0, text: "Cuando muera, el jugador activo hace 3 de daño a un jugador."},
  {id: "m/mulligan", deck: "monster", name: "Mulligan", kind: "monster", hp: 1, ev: 3, atk: 1, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: "Cuando muera, agregá 1 espacio de monstruo."},
  {id: "m/pale-fatty", deck: "monster", name: "Pale Fatty", kind: "monster", hp: 4, ev: 3, atk: 1, reward: {"cents": 6}, rewardText: "6¢", souls: 0, text: ""},
  {id: "m/peep", deck: "monster", name: "Peep", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Cuando muera, buscá en el mazo de monstruos una carta llamada The Bloat y ponela en un espacio de monstruo que no esté siendo atacado; después mezclá el mazo."},
  {id: "m/portal", deck: "monster", name: "Portal", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: "Cuando muera, el jugador activo tiene que atacar una vez más."},
  {id: "m/psy-horf", deck: "monster", name: "Psy Horf", kind: "monster", hp: 1, ev: 5, atk: 1, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: "Cuando muera, el jugador activo recarga cada objeto que controle."},
  {id: "m/pin", deck: "monster", name: "Pin", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"cents": 5}, rewardText: "5¢", souls: 1, text: "No recibe daño de combate con tiradas de ataque de 6."},
  {id: "m/pestilence", deck: "monster", name: "Pestilence", kind: "monster", hp: 4, ev: 4, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 1, text: "Cuando muera, el jugador activo reparte 2 de daño como quiera entre cualquier cantidad de monstruos o jugadores."},
  {id: "m/pride", deck: "monster", name: "Pride", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"cents": 5}, rewardText: "5¢", souls: 1, text: "Cuando se declara un ataque contra esto, el jugador activo elige un jugador: descarta 2 cartas de loot."},
  {id: "m/pooter", deck: "monster", name: "Pooter", kind: "monster", hp: 2, ev: 3, atk: 1, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: ""},
  {id: "m/moms-dead-hand", deck: "monster", name: "Mom's Dead Hand", kind: "monster", hp: 2, ev: 5, atk: 1, reward: {"cents": 4}, rewardText: "4¢", souls: 0, text: "Cuando muera, el jugador activo puede robar un objeto no eterno de otro jugador."},
  {id: "m/hopper", deck: "monster", name: "Hopper", kind: "monster", hp: 2, ev: 3, atk: 1, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: "No recibe daño de combate con tiradas de ataque de 6."},
  {id: "m/little-horn", deck: "monster", name: "Little Horn", kind: "monster", hp: 2, ev: 6, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 1, text: ""},
  {id: "m/horf", deck: "monster", name: "Horf", kind: "monster", hp: 1, ev: 4, atk: 1, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: "Con tiradas de ataque de 2, su daño de combate sube en 1."},
  {id: "m/lust", deck: "monster", name: "Lust", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 1, text: "Cada vez que reciba daño de combate, hace 1 de daño al atacante."},
  {id: "m/mask-of-infamy", deck: "monster", name: "Mask of Infamy", kind: "monster", hp: 4, ev: 4, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Mientras tenga 1 de vida, tiene +2 de evasión."},
  {id: "m/i-can-see-forever", deck: "monster", name: "I Can See Forever!", kind: "event", souls: 0, text: "Mirá las 6 de arriba del mazo de loot, ponelas en cualquier orden y después looteá 1."},
  {id: "m/keeper-head", deck: "monster", name: "Keeper Head", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"rollCents": true}, rewardText: "tirá y ganá esa cantidad de ¢", souls: 0, text: "Cada vez que haga daño de combate a un jugador, ese jugador pierde 2¢."},
  {id: "m/mega-fatty", deck: "monster", name: "Mega Fatty", kind: "monster", hp: 3, ev: 3, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 1, text: "Cada vez que haga daño de combate, se cura 1 de vida."},
  {id: "m/larry-jr", deck: "monster", name: "Larry Jr.", kind: "monster", hp: 4, ev: 3, atk: 1, reward: {"cents": 6}, rewardText: "6¢", souls: 1, text: "Mientras tenga 2 de vida o menos, tiene +1 de evasión."},
  {id: "m/mega-troll-bomb", deck: "monster", name: "Mega Troll Bomb!", kind: "event", souls: 0, text: "¡Cada jugador recibe 2 de daño!"},
  {id: "m/leaper", deck: "monster", name: "Leaper", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"cents": 5}, rewardText: "5¢", souls: 0, text: "Con tiradas de ataque de 1, su daño de combate es el doble."},
  {id: "m/mom", deck: "monster", name: "Mom!", kind: "monster", hp: 5, ev: 4, atk: 2, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 2, text: "Con tiradas de ataque de 1, su daño de combate es el doble. Cuando muera, agregá 1 espacio de monstruo."},
  {id: "m/leech", deck: "monster", name: "Leech", kind: "monster", hp: 1, ev: 4, atk: 2, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: ""},
  {id: "m/holy-squirt", deck: "monster", name: "Holy Squirt", aura: "holy", kind: "monster", hp: 2, ev: 3, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 0, text: "Cada vez que un jugador saque un 5, lootea 1."},
  {id: "m/gurdy-jr", deck: "monster", name: "Gurdy Jr.", kind: "monster", hp: 2, ev: 5, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Cada vez que el atacante active un objeto, recibe 1 de daño."},
  {id: "m/gluttony", deck: "monster", name: "Gluttony", kind: "monster", hp: 4, ev: 3, atk: 1, reward: {"loot": 1}, rewardText: "looteá 1", souls: 1, text: "Cada vez que reciba daño de combate con una tirada de ataque de 6, hace 1 de daño al jugador de la izquierda del activo."},
  {id: "m/hanger", deck: "monster", name: "Hanger", kind: "monster", hp: 2, ev: 4, atk: 2, reward: {"cents": 7}, rewardText: "7¢", souls: 0, text: "Cuando muera, agregá 1 espacio a la tienda."},
  {id: "m/gold-chest", deck: "monster", name: "Gold Chest", kind: "event", souls: 0, text: "Tirá. 1-2: ganá +1 tesoro. 3-4: looteá 1. 5-6: looteá 2."},
  {id: "m/holy-dinga", deck: "monster", name: "Holy Dinga", aura: "holy", kind: "monster", hp: 3, ev: 3, atk: 1, reward: {"rollCents": true}, rewardText: "tirá y ganá esa cantidad de ¢", souls: 0, text: "Cada vez que un jugador saque un 6, se cura 1 de vida."},
  {id: "m/gold-chest-2", deck: "monster", name: "Gold Chest", kind: "event", souls: 0, text: "Tirá. 1-2: ganá +1 tesoro. 3-4: ganá 5¢. 5-6: ganá 7¢."},
  {id: "m/holy-dip", deck: "monster", name: "Holy Dip", aura: "holy", kind: "monster", hp: 1, ev: 4, atk: 1, reward: {"cents": 1}, rewardText: "1¢", souls: 0, text: "Cada vez que un jugador saque un 1, gana 1¢."},
  {id: "m/greed", deck: "monster", name: "Greed", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"cents": 9}, rewardText: "9¢", souls: 1, text: "Cada vez que haga daño de combate, cada jugador pierde 4¢."},
  {id: "m/greed-2", deck: "monster", name: "Greed!", kind: "event", souls: 0, text: "Elegí al jugador con más ¢ (o uno de los empatados): pierde toda su plata."},
  {id: "m/holy-keeper-head", deck: "monster", name: "Holy Keeper Head", aura: "holy", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"rollCents": true}, rewardText: "tirá y ganá esa cantidad de ¢", souls: 0, text: "Cada vez que un jugador saque un 4, gana 2¢."},
  {id: "m/greedling", deck: "monster", name: "Greedling", kind: "monster", hp: 2, ev: 5, atk: 1, reward: {"cents": 7}, rewardText: "7¢", souls: 0, text: "Cuando muera, el jugador activo elige un jugador: pierde 7¢."},
  {id: "m/holy-moms-eye", deck: "monster", name: "Holy Mom's Eye", aura: "holy", kind: "monster", hp: 1, ev: 4, atk: 2, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: "Cada vez que un jugador saque un 2, puede recargar un objeto."},
  {id: "m/gurdy", deck: "monster", name: "Gurdy", kind: "monster", hp: 5, ev: 4, atk: 1, reward: {"cents": 7}, rewardText: "7¢", souls: 1, text: ""},
  {id: "m/gemini", deck: "monster", name: "Gemini", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"cents": 5}, rewardText: "5¢", souls: 1, text: "Mientras tenga 1 de vida, tiene +1 ataque."},
  {id: "m/dark-one", deck: "monster", name: "Dark One", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Cada vez que recibe daño, gana +1 ataque hasta el final del turno."},
  {id: "m/envy", deck: "monster", name: "Envy", kind: "monster", hp: 2, ev: 5, atk: 1, reward: {"cents": 1}, rewardText: "1¢", souls: 1, text: "Cuando muera, el jugador activo tiene que atacar una vez más."},
  {id: "m/evil-twin", deck: "monster", name: "Evil Twin", kind: "monster", hp: 3, ev: 5, atk: 2, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 0, text: "El daño que reciba también se lo hace al jugador de la izquierda del activo."},
  {id: "m/death", deck: "monster", name: "Death", kind: "monster", hp: 3, ev: 4, atk: 2, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "Cuando muera, el jugador activo mata a un jugador."},
  {id: "m/famine", deck: "monster", name: "Famine", kind: "monster", hp: 2, ev: 3, atk: 1, reward: {"loot": 3}, rewardText: "looteá 3", souls: 1, text: "Cuando muera, el jugador activo saltea su próximo turno."},
  {id: "m/delirium", deck: "monster", name: "Delirium", kind: "monster", hp: 5, ev: 4, atk: 3, reward: {"treasure": 2}, rewardText: "+2 tesoros", souls: 0, text: "Los otros monstruos tienen +1 de evasión. Cuando muera, poné esto en el mazo de monstruos, 6 cartas debajo de la de arriba."},
  {id: "m/fat-bat", deck: "monster", name: "Fat Bat", kind: "monster", hp: 3, ev: 5, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 0, text: ""},
  {id: "m/devil-deal", deck: "monster", name: "Devil Deal", kind: "event", souls: 0, text: "Elegí uno: poné esto en el descarte / looteá 2 y recibí 1 de daño / recibí 2 de daño, buscá un objeto Guppy en el mazo de tesoros, ganalo y mezclá el mazo."},
  {id: "m/dinga", deck: "monster", name: "Dinga", kind: "monster", hp: 3, ev: 3, atk: 1, reward: {"rollCents": true}, rewardText: "tirá y ganá esa cantidad de ¢", souls: 0, text: "Si muere con una tirada de ataque de 6, su recompensa es el doble."},
  {id: "m/fatty", deck: "monster", name: "Fatty", kind: "monster", hp: 4, ev: 2, atk: 1, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: ""},
  {id: "m/dip", deck: "monster", name: "Dip", kind: "monster", hp: 1, ev: 4, atk: 1, reward: {"cents": 1}, rewardText: "1¢", souls: 0, text: ""},
  {id: "m/fly", deck: "monster", name: "Fly", kind: "monster", hp: 1, ev: 2, atk: 1, reward: {"cents": 1}, rewardText: "1¢", souls: 0, text: ""},
  {id: "m/dople", deck: "monster", name: "Dople", kind: "monster", hp: 2, ev: 4, atk: 2, reward: {"cents": 7}, rewardText: "7¢", souls: 0, text: "El daño que reciba también se lo hace al jugador de la derecha del activo."},
  {id: "m/dark-chest", deck: "monster", name: "Dark Chest", kind: "event", souls: 0, text: "Tirá. 1-2: looteá 1. 3-4: ganá 3¢. 5-6: recibí 2 de daño."},
  {id: "m/curse-of-loss", deck: "monster", name: "Curse of Loss", kind: "curse", souls: 0, text: "Cuando mueras, destruí un alma que controles."},
  {id: "m/cursed-keeper-head", deck: "monster", name: "Cursed Keeper Head", aura: "cursed", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"rollCents": true}, rewardText: "tirá y ganá esa cantidad de ¢", souls: 0, text: "Cada vez que un jugador saque un 1, pierde 2¢."},
  {id: "m/cursed-moms-hand", deck: "monster", name: "Cursed Mom's Hand", aura: "cursed", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"cents": 4}, rewardText: "4¢", souls: 0, text: "Cuando el jugador activo saque un 6, cancelá todo lo que no se haya resuelto y termina el turno."},
  {id: "m/curse-of-pain", deck: "monster", name: "Curse of Pain", kind: "curse", souls: 0, text: "Al empezar tu turno, recibí 1 de daño."},
  {id: "m/curse-of-the-blind", deck: "monster", name: "Curse of the Blind", kind: "curse", souls: 0, text: "Los monstruos tienen +1 de evasión en tu turno."},
  {id: "m/cursed-psy-horf", deck: "monster", name: "Cursed Psy Horf", aura: "cursed", kind: "monster", hp: 1, ev: 5, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 0, text: "Cada vez que un jugador active un objeto, recibe 1 de daño."},
  {id: "m/cursed-chest", deck: "monster", name: "Cursed Chest", kind: "event", souls: 0, text: "Tirá. 1-3: recibí 1 de daño. 4-5: recibí 2 de daño. 6: buscá un objeto Guppy en el mazo de tesoros, ganalo y mezclá el mazo."},
  {id: "m/daddy-long-legs", deck: "monster", name: "Daddy Long Legs", kind: "monster", hp: 4, ev: 4, atk: 1, reward: {"cents": 7}, rewardText: "7¢", souls: 1, text: "Cada vez que el atacante saque 1 en una tirada de ataque, los monstruos ganan +1 de evasión hasta el final del turno."},
  {id: "m/cursed-fatty", deck: "monster", name: "Cursed Fatty", aura: "cursed", kind: "monster", hp: 4, ev: 2, atk: 1, reward: {"loot": 2}, rewardText: "looteá 2", souls: 0, text: "Cada vez que un jugador saque un 5, descarta una carta de loot."},
  {id: "m/dank-globin", deck: "monster", name: "Dank Globin", kind: "monster", hp: 2, ev: 4, atk: 2, reward: {"loot": 2}, rewardText: "looteá 2", souls: 0, text: "Cuando muera, el jugador activo obliga a un jugador a descartar 2 cartas de loot."},
  {id: "m/cursed-gaper", deck: "monster", name: "Cursed Gaper", aura: "cursed", kind: "monster", hp: 2, ev: 4, atk: 1, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: "Cada vez que un jugador saque un 4, cada monstruo gana +1 ataque hasta el final del turno."},
  {id: "m/dark-chest-2", deck: "monster", name: "Dark Chest", kind: "event", souls: 0, text: "Tirá. 1-2: ganá 1¢. 3-4: looteá 2. 5-6: recibí 2 de daño."},
  {id: "m/cursed-horf", deck: "monster", name: "Cursed Horf", aura: "cursed", kind: "monster", hp: 1, ev: 4, atk: 1, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: "Cada vez que un jugador saque un 2, recibe 2 de daño."},
  {id: "m/curse-of-greed", deck: "monster", name: "Curse of Greed", kind: "curse", souls: 0, text: "Al final de tu turno, perdé 4¢."},
  {id: "m/ambush", deck: "monster", name: "Ambush!", kind: "event", souls: 0, text: "El jugador activo tiene que atacar al mazo de monstruos 2 veces este turno."},
  {id: "m/chub", deck: "monster", name: "Chub", kind: "monster", hp: 4, ev: 3, atk: 1, reward: {"cents": 7}, rewardText: "7¢", souls: 1, text: "Cada vez que el atacante saque 1 en una tirada de ataque, se cura 2 de vida."},
  {id: "m/clotty", deck: "monster", name: "Clotty", kind: "monster", hp: 2, ev: 3, atk: 1, reward: {"cents": 4}, rewardText: "4¢", souls: 0, text: ""},
  {id: "m/big-spider", deck: "monster", name: "Big Spider", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"loot": 1}, rewardText: "looteá 1", souls: 0, text: "Cuando muera, el jugador activo puede atacar al mazo de monstruos una vez más."},
  {id: "m/cod-worm", deck: "monster", name: "Cod Worm", kind: "monster", hp: 2, ev: 5, atk: 0, reward: {"cents": 3}, rewardText: "3¢", souls: 0, text: ""},
  {id: "m/black-bony", deck: "monster", name: "Black Bony", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"rollLoot": true}, rewardText: "tirá y looteá esa cantidad", souls: 0, text: "Cuando muera, le hace 1 de daño al jugador que lo mató."},
  {id: "m/boom-fly", deck: "monster", name: "Boom Fly", kind: "monster", hp: 1, ev: 4, atk: 1, reward: {"cents": 4}, rewardText: "4¢", souls: 0, text: "Cuando muera, hace 1 de daño a cada jugador."},
  {id: "m/conjoined-fatty", deck: "monster", name: "Conjoined Fatty", kind: "monster", hp: 4, ev: 3, atk: 2, reward: {"loot": 2}, rewardText: "looteá 2", souls: 0, text: ""},
  {id: "m/carrion-queen", deck: "monster", name: "Carrion Queen", kind: "monster", hp: 3, ev: 4, atk: 1, reward: {"treasure": 1}, rewardText: "+1 tesoro", souls: 1, text: "No recibe daño de combate con tiradas de ataque de 4 o 5."},
  {id: "m/conquest", deck: "monster", name: "Conquest", kind: "monster", hp: 2, ev: 3, atk: 1, reward: {"cents": 6}, rewardText: "6¢", souls: 1, text: "Cuando muera, el jugador activo tiene que atacar una vez más."},
  {id: "m/chest", deck: "monster", name: "Chest", kind: "event", souls: 0, text: "Tirá. 1-2: ganá 1¢. 3-4: ganá 3¢. 5-6: ganá 6¢."},
  {id: "m/curse-of-amnesia", deck: "monster", name: "Curse of Amnesia", kind: "curse", souls: 0, text: "Al final de tu turno, descartá 2 cartas de loot."},
  {id: "m/chest-2", deck: "monster", name: "Chest", kind: "event", souls: 0, text: "Tirá. 1-2: looteá 1. 3-4: looteá 2. 5-6: looteá 3."},
  {id: "s/soul-of-greed", deck: "soul", name: "Soul of Greed", text: "El primer jugador que tenga 25¢ o más gana esta alma. (+1)"},
  {id: "s/soul-of-gluttony", deck: "soul", name: "Soul of Gluttony", text: "El primero con 10 o más cartas de loot en la mano. (+1)"},
  {id: "s/soul-of-guppy", deck: "soul", name: "Soul of Guppy", text: "El primero con 2 o más objetos de Guppy. (+1)"},
];

/** Todas las cartas: el juego base y las expansiones. */
export const ALL: CardDef[] = [...CARDS, ...CARDS_EXP];
export const CARD: Record<string, CardDef> = Object.fromEntries(ALL.map((c) => [c.id, c]));
// Lo que el texto de la carta no dice en números.
Object.assign(CARD['l/greed-butt'], { kind: 'monster', hp: 8, ev: 2, atk: 1, reward: { cents: 13 }, rewardText: '13¢', souls: 0 });
for (const id of ['m/balrog', 'm/golden-idol', 'm/grubfather']) CARD[id].act = true;
/** Fuera del juego: no están en ningún mazo (entran por Dogma). */
export const OUTSIDE = new Set(['m/the-harbingers', 'm/the-beast']);

/** Lo que entra en una partida con estas expansiones. */
export function pool(deck: Deck, exps: readonly Exp[] = []): CardDef[] {
  return ALL.filter((c) => c.deck === deck && (!c.exp || exps.includes(c.exp)) && !OUTSIDE.has(c.id));
}
export const CHARS = pool('char');
export const LOOT = pool('loot');
export const TREASURES = pool('treasure');
export const MONSTERS = pool('monster');
export const BONUS_SOULS = pool('soul');
export const def = (id: string): CardDef => CARD[id];
/** La carta del juego base de la que es copia (o ella misma). */
export const base = (id: string): string => CARD[id]?.same ?? id;
/** El ataque y la vida de un personaje (casi todos 2/1). */
export const charHp = (id: string) => CARD[id]?.hp ?? 2;
export const charAtk = (id: string) => CARD[id]?.atk ?? 1;
