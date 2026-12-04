# Four Souls: expansiones

Todas las expansiones de la 2ª edición (menos las cartas de arte alternativo): **Gold Box** (gb), **Four Souls+** (fsp), **Requiem** (rq), **Warp Zone** (wz) y las **promos** (promo). Las cartas salen del mod de Tabletop Simulator en castellano; acá está el texto de cada una, leído de la imagen.

## Decisiones de Lowis

- Van todas juntas en un PR.
- Cada expansión se prende o se apaga en la sala, al empezar (como las almas bonus).
- Sin las cartas de arte alternativo.

## Reglas nuevas

- **Habitaciones** (Requiem): mazo y espacio de habitación propios. Al empezar se da vuelta una. En el paso final del turno, si murió un monstruo este turno, el jugador activo puede poner una habitación en el descarte (y se repone con la de arriba del mazo). Solo el jugador activo puede usar las habilidades activadas de una habilidad; si el texto dice "vos", es el jugador activo. Algunas se pueden atacar (Gus): se pelea igual que un monstruo, pero no es un monstruo.
- **Indomable**: no se puede poner en el descarte ni sacar de su espacio salvo muriendo.
- **Emboscada** (loot): se juega y se vuelve un monstruo en un espacio no atacado; el jugador activo debe atacarlo una vez adicional.
- **Fuera del juego**: The Harbingers y The Beast no están en ningún mazo; entran por Dogma.
- **Niveles**: algunos objetos suben de nivel (contadores); cada nivel prende lo que dice.
- **Voto**: cada jugador vivo elige a la vez; gana el más votado, los empatados cuentan todos.
- **Contadores huevo** (Tapeworm): fichas sobre jugadores o monstruos.
- Las copias de cartas que ya están en el juego base hacen lo mismo que la base (se marcan `= id`).

## Simplificaciones (para revisar con Lowis)

Cartas que en la app hacen algo más simple que lo impreso, porque el original no entra bien en el motor o le faltan datos:

- **Anima Sola** y **Flip** (The Enigma): falta el otro lado de la carta. Anima Sola se da vuelta y, cada dos activaciones, da loot 1. Flip: al morir recarga el personaje, descarta la mano y da loot 3.
- **Auction Gavel**: una sola vuelta de ofertas, en orden de turnos.
- **Social Goals!**: cuenta 4 metas (loot jugados, monstruos muertos, compras y seises); la de dar 6¢ no se cuenta.
- **The Rainmaker**: la maldición que se busca se le da a un jugador, como cualquier maldición.
- **Possession**: al empezar tu turno podés elegir a otro jugador; se recargan sus objetos y al final de tu turno hace loot 2.
- **Rusty Spoons**: el loot al azar va a tu mano y podés jugar uno más.
- **The Real Left Hand** y **Magic Marker**: suman o restan 1 a una tirada.
- **Shopkeeper!**: una vez por turno, al empezar, el jugador activo puede tirar.
- **Focus**: el nivel 2 todavía no hace nada; el 1 y el 3 sí.
- **Gnawed Leaf**: previene el daño fuera de tu turno, pero no cancela lo demás.
- **Sibling Rivalry**: el otro jugador tira con vos, pero no se reparten las recompensas.
- **Distant Admiration**: el otro te da un loot al azar y podés jugar uno más; no se obliga a jugar ese loot.
- **Polycephalus** (Gold Box): no está en el mod, así que no tiene arte; se muestra con su nombre.

## Cartas

Formato igual que en `four-souls.md`. Monstruos: `id | nombre | vida/evasión/ataque | texto | recompensa | almas`.

### GOLD BOX (gb)
#### Personajes (todos ↷ loot adicional salvo nota)
c/apollyon | Apollyon | 2/1 | inicial: Void
c/void | Void | ↷ Elegí uno: descartá tu mano y loot igual a las descartadas; o poné en descarte un monstruo que no esté siendo atacado o un objeto de tienda. Eterno
c/azazel | Azazel | 2/1 | inicial: Lord of the Pit
c/lord-of-the-pit | Lord of the Pit | ↷ Cancelá un ataque. Ese jugador puede atacar una vez adicional este turno. Eterno
c/the-keeper | The Keeper | 2/1 | inicial: Wooden Nickel
c/wooden-nickel | Wooden Nickel | ↷ Elegí un jugador, tirá: ese jugador gana ¢ igual al resultado. Eterno
c/the-lost | The Lost | 1/1 | Al final de tu turno, recargá hasta 1 personaje. Este personaje vale +1 alma. | inicial: Holy Mantle
c/holy-mantle | Holy Mantle | ↷ Elegí un jugador. La próxima vez que fuera a morir este turno, prevenilo. Si es su turno, cancelá todo lo no resuelto y terminalo. Al final de tu turno, recargá esto. Eterno
#### Tesoros gb
t/9-volt | 9 Volt | [P] Al final de tu turno, podés recargar hasta 2 objetos tuyos.
t/crooked-penny | Crooked Penny | [A ↷] Elegí un jugador, tirá. 1-3: duplicá sus ¢. 4-6: pierde todos sus ¢.
t/dads-key | Dad's Key | [$ descartá un loot] Poné la carta de arriba del mazo de monstruos en un espacio de monstruo que no esté siendo atacado.
t/fruitcake | Fruitcake | [A ↷] Tirá. 1: loot 1. 2-3: ganá 1¢. 4-6: mirá la de arriba de un mazo. Cada vez que un jugador saca el mismo resultado dos veces seguidas en un turno, recargá esto.
t/guppys-tail | Guppy's Tail | [P] Loot +1 en tu paso de loot. Al final de tu turno, descartá un loot. Guppy.
t/i-cant-believe-its-not-butter-bean | I Can't Believe It's Not Butter Bean | [A ↷] Cancelá la habilidad ↷ o $ de un objeto, o un loot que se esté jugando, dirigido a un objeto o tirada tuya.
t/infamy | Infamy | [P] No recibís daño de combate con tiradas de ataque de 1.
t/lemon-mishap | Lemon Mishap | [A ↷] Hasta el final del turno, cada vez que un jugador saca 1 o 2 en una tirada de ataque, 1 de daño a cada monstruo.
t/library-card | Library Card | [A ↷] Jugá un loot adicional este turno.
t/moms-knife | Mom's Knife | [P] +1 ataque. Cada vez que hacés daño de combate a un monstruo con un 6 de ataque, 1 de daño a cada otro monstruo.
t/more-options | More Options | [P] Al inicio de tu turno, podés mirar las 2 de arriba del mazo de tesoros. Podés comprar una vez adicional en tu turno.
t/ouija-board | Ouija Board | [A ↷] Revelá las 4 de arriba del mazo de monstruos. Podés poner un evento revelado en un espacio de monstruo no atacado. El resto al fondo en orden al azar.
t/placenta | Placenta | [P] +1 vida. No recibís daño de combate con tiradas de ataque de 4.
t/plan-c | Plan C | [A ↷] Destruí esto. Si lo hacés, matá un monstruo. Al final del turno, matá a todos los jugadores.
t/skeleton-key | Skeleton Key | [P] Podés atacar hasta 99 veces en tu turno.
t/soy-milk | Soy Milk | [P] Los monstruos tienen +1 evasión en tu turno. Cada vez que hacés daño de combate a un monstruo, 1 de daño a cada otro monstruo.
t/succubus | Succubus | [$ pagá 3¢] Podés jugar hasta 2 loot adicionales este turno.
t/the-bible | The Bible | [A ↷] Elegí uno: destruí una maldición; cancelá tu ataque; matá un monstruo llamado Mom!, Mom's Heart! o It Lives!
t/the-butter-bean | The Butter Bean | [A ↷] Tirá. 6: recargá esto. (en 2ª ed el texto completo quizás sea solo esto; sin efecto real salvo recargar)
t/the-missing-page | The Missing Page | [P] Cada vez que un jugador fuera a sacar un 5, podés obligarlo a volver a tirar.
#### Loot gb (más copias de: 2/3/4 Cents x2 c/u, A Penny x2, Bomb, Pills, Soul Heart)
l/a-sack-2 | A Sack | Loot 3.
l/cancer | Cancer | Trinket. Tenés +1 en tu primera tirada de cada turno.
l/charged-penny | Charged Penny | Ganá 1¢, después recargá un objeto.
l/credit-card | Credit Card | El primer objeto de tienda que un jugador compre este turno cuesta 0¢.
l/holy-card | Holy Card | Elegí un jugador. La próxima vez que fuera a morir este turno, prevenilo. Si es su turno, cancelá todo lo no resuelto y terminalo.
l/jera | Jera | Loot X, X = loot en tu mano.
l/joker | Joker | Mirá la mano de un jugador. Podés robarle un loot.
l/pink-eye | Pink Eye | Trinket. Cada vez que recibís daño de combate de un monstruo o jugador con una tirada de ataque de 1, 1 de daño a ese.
l/two-of-diamonds | Two of Diamonds | Elegí un jugador. Gana X¢, X = sus ¢.
#### Monstruos gb (id | nombre | vida/evasión/ataque | texto | recompensa | almas)
m/begotten | Begotten | 3/4/1 | Mientras esté a 1 vida, +1 ataque. | loot 2 | 0
m/boil | Boil | 2/4/1 | Cada vez que hace daño de combate, se cura 1. | 3¢ | 0
m/charger | Charger | 1/5/1 | — | 3¢ | 0
m/curse-of-fatigue | Curse of Fatigue | maldición | No podés recargar más de 1 objeto en tu paso de recarga. | — | 0
m/curse-of-tiny-hands | Curse of Tiny Hands | maldición | Tu mano máxima es 2 (al final de tu turno descartá hasta 2). | — | 0
m/deaths-head | Death's Head | 2/0/0 | Los monstruos tienen +1 ataque. No puede ser atacado. Cuando otro monstruo muere, este muere. | loot 1 | 0
m/fistula | Fistula | 4/2/1 | Cada vez que recibe daño, +1 evasión hasta el final del turno. | 7¢ | 1
m/gaper | Gaper | 2/4/1 | Cuando muere con un 6 de ataque, el jugador activo debe atacar una vez adicional al mazo de monstruos. | 3¢ | 0
m/gurglings | Gurglings | 4/5/1 | Mientras esté a 2 vida o menos, −1 evasión. | loot 2 | 1
m/hush | Hush | 8/3/2 | — | +2 tesoros | 2
m/i-am-error | I Am Error! | evento | Tirá. 1-2: debés atacar una vez adicional al mazo de monstruos. 3-4: loot 3. 5-6: +1 tesoro. | — | 0
m/imp | Imp | 3/5/1 | Cada vez que el atacante saca un 3 de ataque, +1 evasión hasta el final del turno. | tirá: loot X | 0
m/knight | Knight | 2/6/1 | El atacante también hace daño de combate con tiradas de ataque de 1. | loot 2 | 0
m/parabite | Parabite | 2/3/1 | Cada vez que recibe daño de combate, el atacante tiene −1 en su próxima tirada de ataque este turno. | loot 1 | 0
m/polycephalus | Polycephalus | 3/3/1 | Cada vez que recibe daño, la próxima tirada de ataque este turno tiene −2. | loot 3 | 1
m/ragling | Ragling | 2/3/1 | Cuando muere, después de las recompensas, el jugador activo tira. 1 o 6: ponelo arriba del mazo de monstruos. | loot 1 | 0
m/round-worm | Round Worm | 1/5/1 | Cada vez que hace daño de combate, el atacante tiene +1 en su próxima tirada de ataque este turno. | 4¢ | 0
m/steven | Steven | 4(?)/2/1 | Cada vez que el atacante saca 2 de ataque, recibe 2 de daño. Cada vez que el atacante saca 6 de ataque, cancelá todo lo no resuelto y terminá el turno. | +1 tesoro | 1
m/the-cage | The Cage | 6/4/1 | — | +2 tesoros | 1
m/trap-door | Trap Door! | evento | Tirá. 1-3: mirá las 3 de arriba del mazo de monstruos y ponelas en cualquier orden; podés atacar una vez adicional este turno. 4-6: recibí 1 de daño. | — | 0

#### Copias gb (hacen lo mismo que la carta base)
l/2-cents-gb | 2 Cents! | = l/2-cents
l/2-cents-gb-2 | 2 Cents! | = l/2-cents
l/3-cents-gb | 3 Cents! | = l/3-cents
l/3-cents-gb-2 | 3 Cents! | = l/3-cents
l/4-cents-gb | 4 Cents! | = l/4-cents
l/4-cents-gb-2 | 4 Cents! | = l/4-cents
l/a-penny-gb | A Penny! | = l/a-penny
l/a-penny-gb-2 | A Penny! | = l/a-penny
l/bomb-gb | Bomb! | = l/bomb
l/pills-gb | Pills! | = l/pills
l/soul-heart-gb | Soul Heart | = l/soul-heart

### FOUR SOULS+ (fsp)
#### Personajes fsp (2/1, ↷ loot adicional)
c/bum-bo | Bum-bo | 2/1 | inicial: Bag-o-Trash
c/bag-o-trash | Bag-o-Trash | [$ 3¢] Jugá un loot adicional este turno. [$ 4¢] Loot 1. [$ 6¢] 1 de daño a un monstruo o jugador. Eterno
c/dark-judas | Dark Judas | 2/1 | inicial: Dark Arts
c/dark-arts | Dark Arts | [P] Cada vez que un jugador saca un 6, ganá 2¢. Cada vez que otro jugador muere, loot 1. Eterno
c/guppy | Guppy | 2/1 | inicial: Infestation
c/infestation | Infestation | [A ↷] Loot 2, después descartá 1 loot. Eterno
c/whore-of-babylon | Whore of Babylon | 2/1 | inicial: Gimpy
c/gimpy | Gimpy | [P] Cada vez que recibís daño, elegí uno: ganá 2¢; loot 1 y descartá 1 loot; +2 ataque hasta el final del turno. Eterno
#### Loot fsp (más copias de 2/3/4 Cents, A Nickel, A Penny, Bomb, Dice Shard, Lil Battery, Pills)
l/aaa-battery | AAA Battery | Trinket. Al final de tu turno, tirá. 4-6: recargá un objeto.
l/ansuz | Ansuz | Mirá las 4 de arriba de un mazo y ponelas en cualquier orden.
l/black-rune | Black Rune | Tirá. 1-2: 1 de daño a cada monstruo. 3-4: re-roleá un objeto. 5-6: descartá tu mano y loot 3.
l/butter-bean-fsp | Butter Bean! | = l/butter-bean (copia)
l/card | ? Card | Al jugarla, elegí un objeto: copia una de sus habilidades ↷.
l/get-out-of-jail-card | Get Out of Jail Card | Los otros jugadores no pueden jugar loot ni activar objetos hasta el final del turno.
l/gold-key | Gold Key | El jugador activo puede atacar el mazo de monstruos cualquier cantidad de veces hasta el final del turno.
l/perthro | Perthro | Re-roleá un objeto (destruilo y reemplazalo con el de arriba del mazo de tesoros).
l/poker-chip | Poker Chip | Trinket. La primera vez que fueras a ganar ¢ en cada uno de tus turnos, tirá. 1-3: en su lugar ganás 1¢. 4-6: ganás el doble.
l/tape-worm | Tape Worm | Trinket. Cada vez que fallás una tirada de ataque, 1 de daño a otro jugador.
l/the-left-hand | The Left Hand | Trinket. Cada vez que otro jugador muere, podés recargar un objeto.
#### Monstruos fsp
m/angel-room | Angel Room | evento | Tirá. 1: +2 tesoros. 2-3: +1 tesoro. 4-6: loot 2. | — | 0
m/blastocyst | Blastocyst | 5/4/1 | Cuando muere, expandí los espacios de monstruo en 2. El jugador activo puede atacar al mazo de monstruos una vez adicional. | loot 1 | 1
m/bony | Bony | 2/3/1 | Cada vez que el atacante saca 1 de ataque, +2 ataque hasta el final del turno. | loot 1 | 0
m/boss-rush | Boss Rush! | evento | Revelá del mazo de monstruos hasta revelar 2 jefes. Ponelos en uno o más espacios no atacados, el resto al descarte. El jugador activo debe atacar una vez adicional a uno de ellos este turno. | — | 0
m/brain | Brain | 2/3/1 | Cada vez que el atacante saca 6 de ataque, recibe 1 de daño. | loot 1 | 0
m/curse-of-blood-lust | Curse of Blood Lust | maldición | Debés atacar en tu turno si podés. | — | 0
m/curse-of-impulse | Curse of Impulse | maldición | Al final de tu turno, desactivá cada objeto tuyo y tu personaje. | — | 0
m/cursed-globin | Cursed Globin | 3/4/1 | Cada vez que un jugador saca un 3, cada monstruo se cura 2. | tirá: loot X | 0
m/cursed-tumor | Cursed Tumor | 3/4/1 | Cada vez que un jugador saca un 4, ese jugador recibe 1 de daño. | tirá: ganá X¢ | 0
m/dingle | Dingle | 3/3/1 | Cada vez que el jugador activo le hace daño, tira. 1-2: recibe 1 de daño. 3-4: cada jugador recibe 1 de daño. 5-6: recibe 1 de daño. | 6¢ | 1
m/flaming-hopper | Flaming Hopper | 1/4/2 | No recibe daño de combate con tiradas de ataque de 6. | 4¢ | 0
m/globin | Globin | 4/4/1 | Cuando llega a 1 vida, el jugador activo tira. 1-4: recibe 1 de daño. 5-6: se cura 2. | loot 3 | 0
m/head-trauma | Head Trauma | evento | Descartá 2 loot. | — | 0
m/headless-horseman | Headless Horseman | 3/3/2 | La primera vez que fuera a morir cada turno, prevenilo; se cura 2, +1 evasión y −1 ataque hasta el final del turno. | +1 tesoro | 1
m/holy-bony | Holy Bony | 1/3/1 | Cada vez que un jugador saca un 6, puede mirar las 3 de arriba de un mazo y ordenarlas. | loot 2 | 0
m/holy-chest | Holy Chest | evento | Tirá. 1-2: prevení los próximos 2 de daño que recibirías este turno; podés atacar una vez adicional. 3-5: ganá 7¢. 6: esto se vuelve un alma, ganala. | — | 1 (solo con 6)
m/holy-mulligan | Holy Mulligan | 1/3/1 | Cuando muere, expandí los espacios de monstruo en 2. El jugador activo puede atacar una vez adicional este turno. | 3¢ | 0
m/isaac | Isaac! | 7/3/1 | (ícono de jefe final) Cada vez que recibe daño, el jugador activo elige un jugador vivo: le hace 1 de daño. | +1 tesoro | 2
m/krampus | Krampus | 4/4/2 | El jugador activo debe atacarlo una vez cada turno si puede. | +1 tesoro | 1
m/moms-heart | Mom's Heart! | 8/4/2 | Cuando un jugador gana esta alma, elige al jugador con más almas (o uno de los empatados): ese jugador gana la partida. | — | 2
m/monstro-ii | Monstro II | 5/4/1 | (ícono calavera) Cada vez que hace daño de combate, el jugador activo tira. 1-3: 1 de daño al jugador de tu derecha. 4-6: al de tu izquierda. | +1 tesoro | 1
m/nerve-ending | Nerve Ending | 4/2/1 | — | 3¢ | 0
m/roundy | Roundy | 3/4/2 | Cada vez que hace daño de combate, 1 de daño a cada otro monstruo. | 6¢ | 0
m/spiked-chest | Spiked Chest | evento | Tirá. 1-2: recibí 1 de daño. 3-4: recibí 1 de daño, loot 1. 5-6: recibí 1 de daño, +1 tesoro. | — | 0
m/sucker | Sucker | 1/3/1 | Cuando muere, 1 de daño a cada jugador. | loot 1 | 0
m/swarmer | Swarmer | 4/3/2 | Cuando muere, expandí los espacios de monstruo en 2. | +1 tesoro | 0
m/the-fallen | The Fallen | 4/5/2 | Cuando muere, mirá las 5 de arriba del mazo de monstruos y ordenalas. | +1 tesoro | 1
m/troll-bombs-fsp | Troll Bombs! | = m/troll-bombs (copia)
m/tumor | Tumor | 2/5/2 | Cada vez que recibe daño, 1 de daño a cada jugador no activo. | 6¢ | 0
m/widow | Widow | 3/4/1 | — | loot 2 | 1
#### Tesoros fsp
t/1-up | 1-Up | [P] Cuando fueras a morir en tu turno, destruí esto: prevení la muerte, curate al máximo y cancelá tu ataque. Podés atacar una vez adicional este turno.
t/20-20 | 20/20 | [A ↷] Sumá hasta 2 a una tirada de ataque.
t/abaddon | Abaddon | [P] +3 ataque. Cada vez que recibís daño, ¡morís!
t/athame | Athame | [$ descartá un loot] Obligá a un jugador a descartar 2 loot.
t/black-candle | Black Candle | [A ↷] Revelá las 6 de arriba del mazo de monstruos. Dale las maldiciones reveladas a los jugadores que elijas. El resto al fondo en cualquier orden.
t/cursed-eye | Cursed Eye | [P] Tu daño de combate con 6 de ataque es +3. Cuando sacás 1 de ataque, terminá tu turno (cancelá todo lo no resuelto).
t/distant-admiration | Distant Admiration | [A ↷] Elegí otro jugador: te da un loot, revelalo y debés jugarlo si podés. No usa tu jugada de loot.
t/divorce-papers | Divorce Papers | [A ↷] Destruí esto. Si lo hacés, elegí otro jugador: te da la mitad de sus ¢ y loot (redondeando abajo) y después te da un objeto.
t/euthanasia | Euthanasia | [P] Cada vez que sacás el mismo resultado dos veces seguidas en tiradas de ataque en el mismo turno, matá al monstruo que atacás.
t/forget-me-now | Forget Me Now | [A ↷] Destruí esto. Si lo hacés, cada jugador destruye un alma que controle.
t/game-breaking-bug | Game Breaking Bug! | [P] Cada vez que un jugador saca un 1, podés re-rolear un objeto suyo.
t/guppys-eye | Guppy's Eye | [P] Cada otro jugador juega con la mano revelada. Guppy.
t/head-of-krampus | Head of Krampus | [A ↷] Tirá. 1-3: 1 de daño a cada jugador. 4-6: 1 de daño a cada monstruo.
t/head-of-the-keeper | Head of the Keeper | [P] Cada vez que hacés daño, ganá 1¢. Cada vez que matás un monstruo o jugador, ganá 2¢.
t/hourglass | Hourglass | [P] Cada vez que un jugador saca un 2, podés desactivar un objeto.
t/lard | Lard | [P] +2 vida. Cada vez que recibís daño, descartá un loot.
t/libra | Libra | [A ↷] Cambiá el resultado de una tirada a 3.
t/magnet | Magnet | [P] Cada vez que un jugador gana ¢, te debe dar 1¢.
t/mama-haunt | Mama Haunt | [P, violeta: tesoro maldito] Tu personaje no se recarga en tu paso de recarga. Cuando morís, antes de pagar penalidades, dale esto a otro jugador.
t/moms-eye-shadow | Mom's Eye Shadow | [P] (ícono calavera) Si otro jugador declara un ataque a un monstruo, podés elegir qué monstruo ataca.
t/mutant-spider | Mutant Spider | [A ↷] La próxima vez que un jugador fuera a tirar un dado, tira 4 en su lugar; vos elegís cuál vale.
t/p-h-d | P.H.D. | [P] Podés sumar o restar 1 a cualquiera de tus tiradas que no sean de ataque.
t/polyphemus | Polyphemus | [P] +2 ataque. Los monstruos tienen +1 evasión en tu turno.
t/rainbow-baby | Rainbow Baby | [A ↷] Elegí uno: cada jugador loot 1; cada jugador gana 2¢; cada jugador recibe 1 de daño.
t/red-candle | Red Candle | [A ↷] Antes de que se tire un dado, elegí un número. Hasta el final del turno, cada vez que sale ese número, 1 de daño a un monstruo o jugador.
t/rubber-cement | Rubber Cement | [P] Cada vez que fallás una tirada de ataque, tirá. 1-3: 1 de daño a un monstruo o jugador.
t/smart-fly | Smart Fly | [A ↷] Mirá la de arriba de un mazo; ponela en el descarte o devolvela arriba. Cada vez que recibís daño, podés recargar esto.
t/telepathy-for-dummies | Telepathy for Dummies | [P] Al inicio de tu turno, tirá: podés cambiar el resultado de tu próxima tirada de este turno a ese número.
t/the-wiz | The Wiz | [P] Los monstruos tienen +1 evasión en tu turno. Cada vez que hacés daño de combate, 1 de daño a otro monstruo o jugador.

#### Copias fsp (hacen lo mismo que la carta base)
l/2-cents-fsp | 2 Cents! | = l/2-cents
l/2-cents-fsp-2 | 2 Cents! | = l/2-cents
l/2-cents-fsp-3 | 2 Cents! | = l/2-cents
l/3-cents-fsp | 3 Cents! | = l/3-cents
l/3-cents-fsp-2 | 3 Cents! | = l/3-cents
l/3-cents-fsp-3 | 3 Cents! | = l/3-cents
l/3-cents-fsp-4 | 3 Cents! | = l/3-cents
l/4-cents-fsp | 4 Cents! | = l/4-cents
l/4-cents-fsp-2 | 4 Cents! | = l/4-cents
l/a-nickel-fsp | A Nickel! | = l/a-nickel
l/a-penny-fsp | A Penny! | = l/a-penny
l/a-penny-fsp-2 | A Penny! | = l/a-penny
l/a-penny-fsp-3 | A Penny! | = l/a-penny
l/bomb-fsp | Bomb! | = l/bomb
l/dice-shard-fsp | Dice Shard | = l/dice-shard
l/lil-battery-fsp | Lil Battery | = l/lil-battery
l/pills-fsp | Pills! | = l/pills
l/pills-fsp-2 | Pills! | = l/pills
l/pills-fsp-3 | Pills! | = l/pills
t/daddy-long-legs | Daddy Long Legs | [P] Al inicio de tu turno, 1 de daño a un monstruo o jugador.

### PROMOS (promo)
#### Promo: cartas sueltas (en TTS sin mazo; reclasificadas por su tipo real)
m/gish | Gish | 6/3/1 | El jugador activo debe atacarlo una vez cada turno si puede. Cuando muere, elegí un jugador: salta su próximo turno. | +1 tesoro | 1
t/lil-gish | Lil' Gish | [A ↷] Elegí un objeto desactivado: no se recarga al inicio del próximo turno de quien lo controla.
l/short-fuse | Short Fuse | Trinket. Cuando esto es destruido, 2 de daño a un monstruo o jugador.
l/rainbow-tapeworm | Rainbow Tapeworm | Trinket. Al inicio de tu turno, tirá. 4-6: esto se vuelve una copia de otro objeto no eterno hasta el final del turno.
c/tapeworm | Tapeworm | 2/1 | inicial: Pink Proglottid
c/pink-proglottid | Pink Proglottid | [A ↷] Poné un contador huevo en un jugador o monstruo, o sacale uno. [P] Cada vez que un jugador o monstruo con contador huevo muere, cada jugador sin contador huevo hace loot igual a los contadores huevo que tenía. Eterno
#### Monstruos promo
m/henry | Henry | 1/6/0 | Cuando el atacante falla una tirada de ataque, cancelá el ataque y ponelo al fondo del mazo de monstruos. | +1 tesoro | 0
m/it-lives | It Lives! | 8/3/4 | Cuando un jugador gana esta alma, elige al jugador con más almas (o uno de los empatados): ese jugador gana. | — | 2
m/the-bloat-promo | The Bloat (B) | 4/4/2 | Cada vez que recibe daño, 1 de daño a un jugador que elige el jugador activo. | +1 tesoro | 1
m/the-bloat-promo-2 | The Bloat (A) | 5/3/2 | Cuando se pone en un espacio de monstruo o muere, 2 de daño a un jugador no activo al azar. | +1 tesoro | 1
m/dick-knot | Dick Knot! | 6/1/1 | Cada vez que un jugador declara un ataque, poné un contador acá. +1 evasión y +1 ataque por contador. Al inicio de cada turno, si tiene 6+ contadores, muere junto con el jugador activo. | 1¢ | 0
m/tapeworm | Tapeworm | 4/2/4 | Cuando muere, poné un contador huevo en el jugador activo. Cuando un jugador con contador huevo muere, si esto está en el descarte, sacale todos sus contadores huevo y el jugador activo pone esto en un espacio de monstruo no atacado. | loot 4 | 0
m/christian-broadcasts | "Christian Broadcasts" | 6/3/1 | Cuando muere, elegí otro monstruo y un jugador: mueren. Cuando muere, expandí los espacios de monstruo en 2. | loot 3 | 0
m/corrupted-data | Corrupted Data | evento | Cada jugador da su mano al de su izquierda. Cada jugador da su personaje y su objeto eterno al de su derecha. Recargá cada objeto eterno y personaje. | — | 0
m/dogma-2 | Dogma | 5/3/3 | Cuando el atacante saca 1 de ataque, cada jugador muere. Cuando muere, cada otro monstruo muere. | +2 tesoros | 0
m/tv-static | TV Static | evento | Poné cada monstruo en el descarte, después expandí los espacios de monstruo en 1. El jugador activo puede atacar una vez adicional este turno. | — | 0
m/ultra-pride | Ultra Pride | 4/4/1 | Cada vez que un jugador muere, poné un contador acá. +1 ataque por contador. Con 6+ contadores, el jugador activo debe atacarlo una vez cada turno si puede. | loot 1 por contador | 1
#### Tesoros promo
t/dads-ring | Dad's Ring | [P] Cada vez que declarás un ataque a un monstruo, tirá. 5-6: ese monstruo tiene −1 evasión hasta el final del turno.
t/moms-ring | Mom's Ring | [P] +1 ataque. Cuando ganás o comprás esto, loot 1.
t/black-proglottid | Black Proglottid | [P] Al inicio o final de tu turno, podés poner un contador huevo en un jugador o monstruo sin contador huevo. Cada vez que un jugador o monstruo muere, por cada contador huevo que tenía, cada jugador sin contador huevo gana 2¢. Sacá todos los contadores huevo del muerto.
t/red-proglottid | Red Proglottid | [$ 5¢] Poné un contador huevo en un jugador o monstruo. [P] Jugadores y monstruos con contadores huevo tienen +1 ataque por contador. Cuando un jugador o monstruo muere, sacale todos sus contadores huevo.
t/white-proglottid | White Proglottid | [A ↷] Poné un contador huevo en otro jugador. [P] Los jugadores con contador huevo pueden ser atacados y tienen evasión 4+. Cuando un jugador con contador huevo muere, sacale sus contadores y quien lo mató hace loot 1.
t/dead-eye | Dead Eye | [P] Cada vez que hacés daño a un monstruo, +1 ataque hasta el final del turno.
t/epic-fetus | Epic Fetus! | [A ↷] 1 de daño a un monstruo, a un jugador y a vos.
t/marked | Marked | [P] Podés cambiar tu primera tirada de ataque de cada turno a 5.
t/cube-of-meat | Cube of Meat (1) | [P] No recibís daño de combate con tiradas de ataque de 1. Si controlás otro objeto o alma llamado Cube of Meat o Ultra Flesh Kid!, +1 ataque.
t/cube-of-meat-2 | Cube of Meat (2) | [P] No recibís daño de combate con tiradas de ataque de 2. Si controlás otro Cube of Meat o Ultra Flesh Kid!, +1 vida.
t/cube-of-meat-3 | Cube of Meat (3) | [P] No recibís daño de combate con tiradas de ataque de 3. Si controlás otro Cube of Meat o Ultra Flesh Kid!, tampoco con 4.
t/edens-soul | Eden's Soul | Entra en juego desactivado. [A ↷] Destruí esto: mirá las 7 de arriba del mazo de tesoros, ganá 2, el resto al fondo al azar.
t/glitter-bombs | Glitter Bombs | [A ↷] Jugá con la de arriba del mazo de loot revelada hasta el final del turno; podés jugarla (con las reglas normales de momento y costo).
t/moms-heels | Mom's Heels | [P] Podés atacar una vez adicional en tu turno. Prevení la primera vez que fueras a recibir daño de combate cada turno.
t/moms-lipstick | Mom's Lipstick | [P] Podés atacar una vez adicional en tu turno. +1 en tu primera tirada de cada turno.
t/moms-underwear | Mom's Underwear | [P] Podés atacar una vez adicional en tu turno. +2 en la primera tirada de ataque de cada ataque después del primero de cada turno.
t/my-little-unicorn | My Little Unicorn | [A ↷] Prevení todo el daño que recibirías hasta el final del turno. Si sacás 1-3 este turno, cancelá todo lo no resuelto y terminá el turno.
t/seraphim | Seraphim | [P] +1 a tu 1ª, 3ª y 5ª tirada de ataque de cada turno.
t/the-stairway | The Stairway | [P] Cada vez que declarás una compra, antes de elegir, podés mirar las 7 de arriba del mazo de tesoros y ordenarlas.
t/three-dollar-bill | Three Dollar Bill | [P] Cada vez que fueras a hacer daño a un monstruo o jugador, tirá. 4-5: curate 1. 6: sumá 1 a ese daño.

### WARP ZONE (wz)
#### Sueltas wz
s/strawberry | Strawberry | el primer jugador que saca un 1 tres veces en su turno gana esta alma. +1 alma
r/the-isaac-of-isaac-re-isaac | The Isaac of Isaac: Re-Isaac | Cada jugador se llama Isaac, y cada objeto tiene "↷: elegí una tirada; su dueño la vuelve a tirar", gana Eterno y pierde todas sus otras habilidades.
#### Personajes wz (2/1; cada uno con su ↷ propio en vez del loot adicional salvo nota)
c/abe | Abe | 2/1 | ↷ loot adicional | inicial: Possession
c/possession | Possession | [P] Al inicio de tu turno, podés recargar cada objeto que controle otro jugador. Hasta el final del turno podés activar sus objetos como si fueran tuyos. Al final de tu turno, ese jugador hace loot 2. Eterno
c/ash | Ash | 2/1 | ↷ loot adicional | inicial: Ball of Tumors
c/ball-of-tumors | Ball of Tumors | Empieza en nivel 6. Si tiene nivel > 0, en lugar de pagar la penalidad de muerte, baja de nivel. Nivel 2+: podés jugar un loot adicional en tu turno. Nivel 4+: al final de tu turno, descartá un loot y loot 2. Eterno
c/baba | Baba | 2/1 | ↷ Elegí otro jugador: revela su mano. Elegí un loot no trinket ni emboscada de su mano: hasta el final del turno podés jugar una copia sin usar jugada de loot. | inicial: Is You
c/is-you | Is You | [P] Al inicio de tu turno, elegí un objeto eterno de otro jugador: esto gana todas sus habilidades hasta el inicio de tu próximo turno. Eterno
c/blind-johnny | Blind Johnny | 2/1 | (ícono calavera) ↷ Elegí un jugador: te da un loot. | inicial: Johnny's Knives
c/johnnys-knives | Johnny's Knives | (ícono calavera) [A ↷] 1 de daño a un monstruo o jugador. Cada vez que otro jugador muere, recargá esto. Eterno
c/blue-archer | Blue Archer | 2/1 | ↷ loot adicional | inicial: Bow and Arrow
c/bow-and-arrow | Bow and Arrow | [A ↷] Poné un contador de caza en un monstruo. Los monstruos con contador de caza tienen −1 evasión. Cada vez que muere un monstruo con contador de caza, ganá 3¢. Eterno
c/boyfriend | Boyfriend | 2/1 | ↷ loot adicional (en cualquier turno) | inicial: Girlfriend
c/girlfriend | Girlfriend | [P] Cada vez que sacás el mismo resultado dos veces seguidas en uno de tus turnos, poné un contador acá. Cada vez que morís, sacá la mitad de los contadores (redondeando abajo). +1 vida cada 2 contadores. [A ↷] Restá 1 a una tirada. Eterno
c/bum-bo-the-weird | Bum-bo the Weird | 2/1 | ↷ loot adicional | inicial: Strange Marble
c/strange-marble | Strange Marble | [P] Cada vez que muere un monstruo o jugador, podés recargar un objeto. Al inicio de tu turno, podés revelar la de arriba del mazo de loot; si no es trinket ni emboscada, cada jugador puede jugar una copia sin usar jugada de loot. Eterno
c/caprain-viridian | Captain Viridian | 2/1 | ↷ Recargá un objeto eterno (en cualquier turno, en respuesta). | inicial: Gravity
c/gravity | Gravity | [A ↷] Dá vuelta una tirada (pasa a ser 7 − resultado). Al final de tu turno, recargá esto. Eterno
c/crewmate | Crewmate | 2/1 | ↷ loot adicional. Cuando votás, podés votar una vez adicional. | inicial: Emergency Meeting!
c/emergency-meeting | Emergency Meeting! | [A ↷] Cada jugador vota un monstruo o jugador; el/los más votados reciben 1 de daño. Al final de tu turno, recargá esto. Eterno
c/edmund | Edmund | 2/1 | ↷ loot adicional | inicial: The Real Left Hand
c/the-real-left-hand | The Real Left Hand | [A ↷] Cambiá un número en el texto de una carta en juego o de un loot que se está jugando en 1, hasta el final del turno (entre 1 y 6). Eterno
c/guy-spelunky | Guy Spelunky | 2/1 | ↷ loot adicional (cualquier turno) | inicial: Spelunking Pack
c/spelunking-pack | Spelunking Pack | Empieza con 3 contadores. Cada vez que matás un monstruo, poné 2 contadores. [$ sacá un contador] Elegí uno: sumá 1 a tu tirada; ganá 3¢; poné un objeto de tienda en el descarte. Eterno
c/johnny | Johnny | 2/1 | ↷ loot adicional | inicial: Football
c/football | Football | [P] Al final de tu turno, cada otro jugador hace loot 2. [A ↷] Dale esto a otro jugador y tirá: 1-4: cada jugador loot 1. 5-6: descartá 2 loot, después cada jugador que controle un personaje llamado Johnny hace loot 2. Eterno
c/lollypop | Lollypop | [P] Cada vez que ganás recompensas por matar monstruos, elegí otro jugador: también las gana. Cada vez que otro jugador gana recompensas por matar monstruos, vos ganás la mitad (abajo). Eterno
c/pink-knight | Pink Knight | 2/1 | ↷ loot adicional (cualquier turno) | inicial: Lollypop
c/psycho-goreman | Psycho Goreman | 2/2 | ↷ loot adicional | inicial: Hunky Boys
c/hunky-boys | Hunky Boys | [P] +1 vida mientras no sea tu turno. Eterno
c/quote | Quote | 2/1 | ↷ Dá vuelta (desactivá) un objeto eterno tuyo si podés, después recargalo. | inicial: Polar Star
c/polar-star | Polar Star | [A ↷] Elegí uno: poné un contador acá; o sacá cualquier cantidad de contadores: +1 ataque en tu próxima tirada de ataque este turno por cada contador sacado. Eterno
c/salas-fingers | Salad Fingers | 2/1 | ↷ loot adicional | inicial: Rusty Spoons
c/rusty-spoons | Rusty Spoons | [P] Al inicio de tu turno, cada jugador hace loot 1. [A ↷] Elegí un jugador: pone un loot al azar de su mano debajo de esto; hasta el final del turno podés jugarlo sin usar jugada de loot. Al final de tu turno, recargá esto. Eterno
c/steven | Steven | 2(?)/1 | ↷ (ícono especial) Podés jugar hasta X loot adicionales este turno, X = tus almas. | inicial: Lil Steven
c/lil-steven | Lil Steven | [P] Cada vez que muere un monstruo o jugador, poné un contador acá. [$ sacá 10 contadores] El jugador activo juega un turno extra después de este. Eterno
c/the-knight | The Knight | 2/1 | ↷ loot adicional (cualquier turno) | inicial: Focus
c/focus | Focus | Cada vez que ganás o te dan un alma, sube de nivel. Nivel 1+: +1 ataque en tu primera tirada de ataque de cada turno. Nivel 2+: la primera vez que activás tu personaje en cada ronda, recargalo. Nivel 3+: prevení la primera vez que recibirías daño cada turno. Eterno
c/the-silent | The Silent | 2/1 | ↷ loot adicional (cualquier turno) | inicial: Ring of the Snake
c/ring-of-the-snake | Ring of the Snake | [P] Cada vez que declarás un ataque, recargá tu personaje y loot 1. Eterno
c/yung-venuz | Yung Venuz | 2/1 | ↷ loot adicional | inicial: Pop Pop!
c/pop-pop | Pop Pop! | [A ↷] Copiá un loot (no trinket ni emboscada) que se está jugando. Eterno
#### Loot wz
l/bible-thump | Bible Thump! | Loot 2, después loot 2 por cada jugador que murió este turno.
l/blanks | Blanks | Elegí un jugador. Prevení la próxima vez que recibiría daño este turno; cuando se previene, hacé ese mismo daño a un monstruo u otro jugador.
l/cheep-cheep-cheep | Cheep Cheep Cheep! | Elegí un jugador. Hasta el inicio de su próximo turno, su personaje se llama Gallina y los otros jugadores activos deben atacarlo una vez en sus turnos si pueden. Tiene evasión 3+ para el ataque.
l/chunk-of-amber | Chunk of Amber | Tirá. Ganá X¢, X = 2 × resultado.
l/cow-on-a-trash-farm | Cow on a Trash Farm | Elegí un jugador. Hasta el inicio de su próximo turno, su personaje se llama Vaca y pierde sus habilidades; cada objeto suyo se llama Basura y pierde sus habilidades salvo Eterno.
l/demon-form | Demon Form | +2 ataque hasta el final del turno.
l/fiend-fire | Fiend Fire | Costo: descartá tu mano. Hacé X de daño repartido entre monstruos o jugadores, X = cartas descartadas.
l/greed-butt | Greed Butt! | EMBOSCADA: se vuelve un monstruo 8/2/1 en un espacio no atacado; el jugador activo debe atacarlo una vez adicional este turno. Cuando se pone en un espacio, expandí los espacios de monstruo en 1. | 13¢
l/jester | Jester | Re-roleá cualquier cantidad de objetos tuyos.
l/loot-card | Loot Card | Trinket. Cuando entra en juego, loot 1. Al final de tu turno, podés devolverla a tu mano.
l/murder | Murder! | Los jugadores pueden ser atacados hasta el final del turno (evasión 4+). Al final del turno, si murió un jugador no activo, esta carta vuelve a la mano de quien la jugó.
l/witch | Witch | Elegí uno: 1 de daño a un monstruo o jugador; sumá o restá 1 a una tirada; cancelá la habilidad ↷ o $ de un objeto o un loot que se está jugando.
#### Monstruos wz
m/a-dead-horse | A Dead Horse | 1/2/0 | Cada vez que fuera a recibir daño, prevenilo y tirá. 1-2: cancelá el ataque contra esto. 3-6: ganá 3¢. | 25¢ | 0
m/ballos | Ballos! | 4/4/1 | Cuando muere, después de las recompensas, si no tenía contadores, poné un contador y ponelo en un espacio no atacado. +2 ataque mientras tenga un contador. | loot 5 | 2
m/balrog | Balrog | 5/4/1 | Cuando muere, se vuelve un objeto con "↷: destruí esto; si lo hacés, matá un jugador o monstruo" y pierde sus otras habilidades. El jugador activo lo gana. | "¡Oh, sí!" (el objeto) | 0
m/brea-in-distress | Brea in Distress | evento | Tirá. 1-4: saltás tu próximo turno. 5-6: se vuelve un objeto con "+1 vida" y pierde sus otras habilidades; ganalo. | — | 0
m/curse-of-the-suspicious | Curse of the Suspicious | maldición | Los otros jugadores pueden atacarte; tenés evasión 3+ para el ataque. | — | 0
m/death-trapper | Death Trapper | 3/4/1 | Cada vez que un monstruo recibe daño, los monstruos tienen +1 evasión hasta el final del turno. | +1 tesoro | 1
m/dont-starve | Don't Starve! | evento | Cada jugador puede descartar una carta; si no, recibe 1 de daño. Se repite hasta que quede 1 o ningún jugador vivo. | — | 0
m/exp-sito | Expósito | 6/6/6 | Cada vez que muere un monstruo, poné un contador acá; con 6+ contadores, muere. El jugador activo debe atacar al mazo de monstruos una vez cada turno si puede. INDOMABLE. | loot 6 | 1
m/fuck-bloat | F*** Bloat | evento | Los jugadores a la derecha e izquierda del activo reciben 2 de daño. Buscá en el mazo de monstruos todas las cartas llamadas "The Bloat" y ponelas en uno o más espacios no atacados. Mezclá el mazo. | — | 0
m/golden-idol | Golden Idol | evento→objeto | Al entrar en juego se vuelve un objeto; el jugador activo lo gana. [P] Al final de tu turno, ganá 10¢. Los otros jugadores pueden atacarte (evasión 4+). Cuando otro jugador te mata, dáselo. Eterno | — | 0
m/grandparent | Grandparent | 5/4/1 | Cuando se le declara un ataque, poné un contador. +1 ataque por contador. Al 3er contador, muere y cada jugador recibe 3 de daño. INDOMABLE. | +1 tesoro | 1
m/grubfather | Grubfather | evento→objeto | Al entrar en juego se vuelve un objeto; el jugador activo lo gana. [P] Mientras controles 1+ objetos no eternos, los monstruos tienen +1 evasión en tu turno. [$ destruí un objeto tuyo] Dáselo a otro jugador. Eterno | — | 0
m/hubert-cumberdale | Hubert Cumberdale | 3/4/1 | Cuando muere, si hizo daño de combate a un jugador este turno, ponelo en un espacio de monstruo al final del turno. Cuando muere, elegí otro jugador: muere. | loot 1 | 0
m/javon | Javon! | 4/3/2 | Al inicio de cada turno, el jugador activo re-rolea un objeto de tienda y después 1 de daño a un jugador al azar. | robá un objeto de la tienda | 0
m/keke-is-you | Keke Is You | 3/4/1 | (ícono calavera) Al inicio de cada turno, el jugador activo elige otro jugador. Si esto fuera a morir este turno, en su lugar cancelá el ataque contra esto, el jugador elegido muere, esto se cura al máximo y el jugador activo hace loot 3. | loot 3 | 0
m/leatherneck | Leatherneck | 6/4/1 | Cada vez que recibe daño, 1 de daño a un jugador al azar. | +1 tesoro | 0
m/lil-hunter | Lil Hunter | 3/3/2 | Al entrar en juego, expandí los espacios de monstruo en 1; el jugador activo debe atacar una vez adicional este turno. Al final del turno, ponelo en el mazo de monstruos 4 cartas desde arriba. | loot 2 | 1
m/melqu-ades | Melquíades | 5/4/1 | Cada vez que recibe daño, poné un contador. Con 5+ contadores, −2 evasión. | +2 tesoros | 1
m/nightmare-tick | Nightmare Tick | evento | Tirá. 1-4: morís. 5-6: se vuelve un objeto con "cuando fueras a sacar un 1, podés cambiarlo a 2 o 3" y pierde sus otras habilidades; ganalo. | — | 0
m/peeper | Peeper | 1/5/1 | Cuando muere, se vuelve un objeto con "+1 vida" y pierde sus otras habilidades; el jugador activo lo gana. Cuando el atacante falla una tirada de ataque, cancelá el ataque. | loot 1 | 0
m/qwop | QWOP! | evento | Cada jugador tira 3 veces. El/los de mayor suma ganan +1 tesoro. El/los de menor suma mueren. Cada jugador gana 1¢. | — | 0
m/shopkeeper | Shopkeeper! | 4/5/2 | Cada vez que el jugador activo podría comprar, puede tirar. 1-4: debe hacer un ataque adicional contra esto. 5-6: el próximo objeto de tienda que compre este turno cuesta 0¢. | robá un objeto de la tienda | 0
m/the-butcher | The Butcher | 5/4/2 | Cada vez que el atacante saca 1 de ataque, tira: recibe daño igual al resultado. Cada vez que mata a un jugador, poné un contador: +1 ataque por contador. INDOMABLE. | loot 3 y ganá 6¢ | 1
m/the-collector | The Collector | 4/4/1 | Cada vez que muere un jugador, poné un contador. +1 vida por contador. | +1 tesoro por contador | 1
m/the-gorm | The Gorm | 5/5/1 | Al final de cada turno, el jugador activo descarta un loot. Las tiradas de ataque de 1 contra esto son golpes y el daño de combate que recibe de ellas es el doble. INDOMABLE. | loot 3 y ganá 6¢ | 1
m/the-impostor | The Impostor! | 4/4/1 | (ícono calavera) La primera vez que muere un jugador cada turno, cada jugador vivo vota un jugador vivo; los más votados mueren. INDOMABLE. | loot 1 | 0
m/the-purple-shirted-eye-stabber | The Purple-Shirted Eye Stabber | 3/3/3 | Al final de cada turno, si el jugador activo jugó un loot este turno, le hace 1 de daño. | loot 3 | 0
m/the-radiance | The Radiance | 7/6/5 | Cada vez que muere un jugador, poné un contador; −1 evasión por contador. El jugador activo hace loot +1 en su paso de loot. INDOMABLE. | loot 10 | 1
m/time-eater | Time Eater | 6/5/1 | (ícono calavera) Al final de cada turno, poné un contador. Al 12º contador, el jugador con más almas (o uno de los empatados) gana. INDOMABLE. | jugás un turno extra después de este | 1
m/trial-by-trolley | Trial by Trolley! | evento | (ícono calavera) Cada jugador vota 2 jugadores distintos; los más votados mueren. | — | 0
m/zombie-jesus | Zombie Jesus | 6/2/1 | (ícono calavera) Al inicio de cada turno, el jugador activo tira. 3-4: matá al jugador de tu derecha. 5-6: al de tu izquierda. | ¡esto te mata! | 0
#### Tesoros wz
t/aubrey | Aubrey | [P] Cada vez que comprás un objeto de tienda, loot 3.
t/birthday-cake | Birthday Cake | [P] (ícono calavera) Al inicio de tu turno, elegí cualquier cantidad de jugadores: hacen loot 1.
t/boxing-glove | Boxing Glove | [A ↷] Poné un monstruo no atacado al fondo del mazo de monstruos. Cada vez que muere un monstruo, recargá esto.
t/diogenes-pot | Diogenes' Pot | [P] No recibís daño de combate con tiradas de ataque de 2 o 3. Cada vez que sacás 1 de ataque, morís.
t/doorway | Doorway | [A ↷] Elegí uno: poné cada monstruo no atacado en el descarte; poné cada objeto de tienda en el descarte; poné cada habitación en el descarte.
t/george | George | [P] Cada vez que declarás un ataque, antes de elegir, podés mirar las 5 de arriba del mazo de monstruos y ordenarlas.
t/gun-that-can-kill-the-past | Gun That Can Kill the Past | [A ↷] Destruí esto. Si lo hacés, cancelá todo lo no resuelto; jugás un turno extra después de este.
t/hitops | Hitops | [P] No recibís daño de combate con tiradas de ataque de 4 o 5. Al inicio del turno de cada otro jugador, podés ofrecerle "chocar los cinco": si acepta, tampoco recibe daño de combate con 4 o 5 hasta el final del turno.
t/newgrounds-tank | Newgrounds Tank | [P] +1 vida y +1 ataque. Los monstruos tienen +1 evasión en tu turno.
t/ser-junkan | Ser Junkan | [$ descartá un loot] Sube de nivel. Nivel 4+: +1 vida. Nivel 8+: los monstruos tienen −1 evasión en tu turno. Nivel 10+: no recibís daño de combate con tiradas de ataque de 1 o 2.
t/spewer | Spewer | [$ descartá un loot] Tirá (si era Pills!, tirá 3 veces). 1-2: +1 vida hasta el final del turno. 3-4: +1 ataque hasta el final del turno. 5-6: recibí 1 de daño.
t/the-crowdfunder | The Crowdfunder | [$ 2¢] Tirá. 3-4: 1 de daño a otro jugador. 5-6: 1 de daño a un monstruo.
t/tony | Tony | [P] +1 ataque. +1 ataque más mientras no controles otros objetos no eternos.
t/water-bottle | Water Bottle | [A ↷] Tirá. 1-3: tirá otra vez. 4: 1 de daño a un monstruo o jugador y tirá otra vez. 5: 1 de daño a un monstruo o jugador. 6: si es tu turno, terminalo (cancelá todo lo no resuelto).

### REQUIEM (rq)
#### Requiem sueltas
m/the-harbingers | The Harbingers | 4/4/1 | El jugador activo debe atacarlo una vez cada turno si puede. Si fuera a morir, en su lugar poné un contador: el jugador activo gana +1 tesoro, cancelá su ataque y se cura al máximo. Con 4+ contadores, dalo vuelta (→ The Beast). INDOMABLE. | — | 0
#### Personajes rq (2/1, ↷ loot adicional salvo nota)
c/bethany | Bethany | 2/1 | inicial: Book of Virtues
c/book-of-virtues | Book of Virtues | [P] Cada vez que hacés daño de combate, tirá. 5-6: 1 de daño a un monstruo o jugador. Cada vez que matás un monstruo, elegí otro jugador: vos y ese jugador hacen loot 1. Eterno
c/flash-isaac | Flash Isaac | 2/1 | inicial: Classic Roller
c/classic-roller | Classic Roller | [A ↷] Elegí una tirada: su dueño la vuelve a tirar pero con 2 dados. Elegí otro jugador: ese elige cuál vale. Al final de tu turno, recargá esto. Eterno
c/jacob-esau | Jacob & Esau | 2/1 | inicial: Sibling Rivalry
c/sibling-rivalry | Sibling Rivalry | [A ↷] Elegí un jugador no activo. La próxima vez que el activo declare un ataque este turno, el elegido hace una tirada de ataque después de cada tirada de ataque del activo para ese ataque. Si el monstruo muere en este ataque, el elegido también gana las recompensas. Eterno
c/the-baleful | The Baleful | 1/1 | (ícono calavera) ↷ loot adicional. Con 1 o 2 almas, +1 ataque; con 3+ almas, +2 en su lugar. | inicial: Soulbond
c/soulbound | Soulbond | [P] Cada vez que morís, elegí otro jugador: muere. No perdés ¢ ni descartás loot al pagar la penalidad de muerte. Eterno
c/the-benighted | The Benighted | 2/1 | inicial: Hemoptysis
c/hemoptysis | Hemoptysis | [A ↷] Poné un contador acá. [$ sacá un contador] Elegí un monstruo: su ataque pasa a 1. [$ sacá 2 contadores] 1 de daño a hasta 2 monstruos o jugadores. Eterno
c/the-broken | The Broken | 2/1 | inicial: Spindown Dice
c/spindown-dice | Spindown Dice | [A ↷] (ícono calavera) Destruí un objeto. Si era de un jugador, ese jugador puede robar un objeto de la tienda. Al final de tu turno, tirá. 4-6: recargá esto. Eterno
c/the-capricious | The Capricious | 2/1 | ↷ Elegí uno: jugá un loot adicional este turno; o poné un objeto de tienda en el descarte. | inicial: Glitch
c/glitch | Glitch | [P] Al iniciar tu turno, elegí un objeto de tienda: esto gana sus habilidades hasta el final del turno. Al terminar tu turno, elegí un objeto de tienda: gana sus habilidades hasta el inicio de tu próximo turno. Recargá esto. Eterno
c/the-curdled | The Curdled | 2/1 | inicial: Sumptorium
c/sumptorium | Sumptorium | [P] Cada vez que recibís daño, poné un contador. [$ sacá 2 contadores] Un monstruo tiene −1 evasión hasta el final del turno. Eterno
c/hypercoagulation | Hypercoagulation | [P] Al inicio de tu turno, poné un contador. +1 vida por contador. Al final de tu turno, si tiene 3+ contadores, sacalos todos y loot 3. Eterno  (de The Dauntless)
c/the-dauntless | The Dauntless | 1/1 | ↷ loot adicional (cualquier turno) | inicial: Hypercoagulation
c/the-deceiver | The Deceiver | 2/1 | inicial: Ceremonial Blade
c/ceremonial-blade | Ceremonial Blade | [A ↷] Jugá un loot adicional este turno. Al final de tu turno, loot 1 y descartá 1 loot. Cada vez que matás un monstruo, loot 1. Eterno
c/the-deserter | The Deserter | 2/1 | inicial: Anima Sola
c/anima-sola | Anima Sola | [A ↷] Dá vuelta este objeto. Cuando queda de este lado, loot 1. Eterno (no se destruye ni descarta). DOBLE FAZ: falta el otro lado
c/the-empty | The Empty | 2/1 | inicial: Abyss
c/abyss | Abyss | [A ↷] Destruí un objeto tuyo. Si lo hacés, poné un contador acá. +1 ataque cada 2 contadores. Eterno
c/the-enigma | The Enigma | 2/1 | inicial: Flip
c/flip | Flip | [P] Cada vez que morís, después de pagar penalidades, dá vuelta tu personaje si podés, recargalo, descartá tu mano y loot 3. Eterno. (The Enigma es DOBLE FAZ: falta el dorso)
m/the-beast | The Beast | 6/6/6 | Cuando muere, cada jugador destruye cada alma que controle, después cada jugador gana +2 tesoros y hace loot 6. INDOMABLE. Empieza fuera del juego (es el dorso de The Harbingers). | +1 tesoro | 1
c/the-fettered | The Fettered | 2/1 | inicial: Dead Weight
c/dead-weight | Dead Weight | [P] No recibís daño de combate con tiradas de ataque de 1. [A ↷] Cancelá la habilidad condicional de un monstruo u objeto no eterno. Al final de tu turno, recargá esto. Eterno
c/the-harlot | The Harlot | 2/1 | inicial: Gello
c/gello | Gello | [A ↷] Elegí un monstruo que esté siendo atacado: curalo al máximo y después hacé daño igual a lo curado a otro monstruo. Si no es tu turno, cancelá el ataque; el jugador activo puede atacar una vez adicional este turno. Eterno
c/the-hoarder | The Hoarder | 2/1 | inicial: Bag of Crafting
c/bag-of-crafting | Bag of Crafting | [$ descartá un loot] Poné un contador acá. [$ sacá 4 contadores] Ganá +1 tesoro. Eterno
c/the-miser | The Miser | 2/1 | inicial: Keeper's Bargain
c/keepers-bargain | Keeper's Bargain | [A ↷] Cada otro jugador puede elegir ganar 1¢. Ganá 1¢ más 1¢ por cada jugador que lo hizo. [P] Los objetos de tienda que comprás cuestan 3¢ menos. Eterno
c/berserk | Berserk | [P] Podés atacar una vez adicional en tu turno. Cada vez que matás un monstruo, +1 vida hasta el final del turno. Eterno (de The Savage)
c/the-savage | The Savage | 2/1 | inicial: Berserk
c/the-soiled | The Soiled | 2/1 | inicial: IBS
c/ibs | IBS | [$ descartá un loot] Elegí uno: cancelá tu ataque a un monstruo; ganá 3¢. [$ descartá 2 loot] Cancelá la habilidad ↷ o $ de un objeto o un loot que se está jugando. Eterno
c/the-zealot | The Zealot | 2/1 | inicial: Lemegeton
c/lemegeton | Lemegeton | [A ↷] Ganá +1 tesoro. La próxima vez que termine tu turno, destruí un objeto tuyo. Eterno
#### Almas bonus rq
s/soul-of-envy | Soul of Envy | La primera vez que un jugador controla su 3ª alma, el jugador activo elige al jugador con menos almas (o uno de los empatados): gana esta alma.
s/soul-of-lust | Soul of Lust | Cada vez que un jugador mata un monstruo, poné un contador. Al 6º contador, el jugador activo gana esta alma.
s/soul-of-pride | Soul of Pride | Cada vez que un jugador gana un tesoro, poné un contador. Al 6º contador, el jugador activo gana esta alma.
s/soul-of-sloth | Soul of Sloth | La primera vez que un jugador controla 4 objetos, el jugador activo elige al jugador con menos objetos (o uno de los empatados): gana esta alma.
s/soul-of-wrath | Soul of Wrath | Cada vez que muere un jugador, poné un contador. Al 6º contador, el jugador activo gana esta alma.
#### Loot rq (más copias de 2/3/4 Cents, A Nickel, Bomb x3, Butter Bean x3, Dice Shard x3, Lil Battery x2, Pills, Soul Heart)
l/a-lucky-penny | A Lucky Penny! | Ganá 1¢. Las recompensas se duplican hasta el final del turno.
l/a-sack | A Sack | Loot 3. (igual que l/a-sack-2 de gb)
l/ace-of-diamonds | Ace of Diamonds | Ganá X¢, X = espacios de monstruo + loot en tu mano.
l/algiz | Algiz | Elegí un jugador: cada objeto suyo gana Eterno hasta el final del turno.
l/bag-lunch | Bag Lunch | Trinket. Si fuera a ser destruido y no tiene contadores, en su lugar poné un contador. +1 vida mientras tenga un contador.
l/berkano | Berkano | Destruí un objeto. Si era de un jugador, ese jugador roba un objeto de la tienda.
l/black-heart | Black Heart | Elegí un jugador. Prevení el próximo 1 de daño que recibiría este turno. Hasta el final del turno, cuando ese jugador muere, 2 de daño a cada otro jugador salvo ese jugador y vos. (x2)
l/broken-remote | Broken Remote | Trinket. Cada vez que activás un objeto, podés poner una habitación o monstruo no atacado en el descarte.
l/callus | Callus | Trinket. Prevení todo el daño que recibirías que no sea de combate.
l/dads-note | Dad's Note | Elegí hasta 3 monstruos (no eventos) del descarte y ponelos en espacios no atacados.
l/emergency-contact | Emergency Contact | Cancelá un ataque a un monstruo y ponelo al fondo del mazo de monstruos.
l/golden-trinket | Golden Trinket | Trinket. Al entrar en juego, poné un contador dorado en otro objeto no eterno tuyo. Tiene las habilidades de los otros objetos con contador dorado.
l/hagalaz | Hagalaz | Mirá las 5 de arriba del mazo de monstruos o de habitaciones y ordenalas; después poné una habitación o monstruo no atacado en el descarte.
l/key | Key | Elegí uno: el jugador activo puede atacar una vez adicional este turno; o poné la de arriba del mazo de monstruos en un espacio no atacado.
l/lucky-toe | Lucky Toe | Trinket. Si fueras a hacer loot, salvo en el paso de loot, hacé esa cantidad +1.
l/magic-marker | Magic Marker | Cambiá un número en el texto de una carta en juego o de un loot que se está jugando en 1, hasta el final del turno (entre 1 y 6).
l/mega-bomb | Mega Bomb! | 2 de daño a un monstruo o jugador.
l/pills-rq-2 | Pills! | = l/pills (rojas) pero tirando 3 veces: "¡Tirá 3 veces!" 1-2 +1 ataque, 3-4 +1 vida, 5-6 1 de daño (cada tirada resuelve).
l/rib-of-greed | Rib of Greed | Trinket. Las habilidades y la penalidad de muerte no pueden hacerte descartar loot ni perder ¢.
l/souls-heart | Soul Heart | = l/soul-heart (copia con otro nombre de archivo)
l/sticky-nickel | Sticky Nickel | Tirá. 1-3: dale esto al jugador de tu izquierda. 4-6: ganá 5¢.
l/tick | Tick | Trinket, Eterno. La primera vez que matás un monstruo en tu turno, curate 1 y podés atacar una vez adicional este turno.
l/two-of-spades | Two of Spades | Elegí otro jugador: loot X, X = loot en su mano.
l/wishbone | Wishbone | Trinket. Cuando es destruido, ganá +1 tesoro.
#### Tesoros rq
t/abel | Abel | [P] (ícono calavera) Cada vez que hacés daño de combate a un monstruo, tirá. 4-6: 1 de daño a otro monstruo o jugador.
t/alabaster-box | Alabaster Box | [P] Al inicio de tu turno, poné un contador. 2º: ganá 10¢. 4º: loot 4. 6º: +2 tesoros.
t/auction-gavel | Auction Gavel | [A ↷] (ícono calavera) Elegí un objeto de tienda. Los otros jugadores ofertan ¢ en orden de turnos (empezando en 1+), pueden superar la mayor oferta; termina cuando nadie sube. El ganador te paga lo ofertado y roba el objeto.
t/backstabber | Backstabber | [P] Podés atacar a jugadores con más almas que vos (evasión 3+). Cada vez que matás un jugador, loot 1.
t/ball-of-bandages | Ball of Bandages | [P] No recibís daño de combate con tiradas de ataque de 3.
t/battery-pack | Battery Pack | [P] Al final de tu turno, poné un contador. [$ sacá 2 contadores] Recargá cada objeto de un jugador.
t/birthright | Birthright | [A ↷] Se vuelve una copia de un objeto eterno tuyo (pierde Eterno). Cambio permanente.
t/blood-puppy | Blood Puppy | [P] Cada vez que muere un jugador, sube de nivel. Nivel 4+: +1 ataque. Nivel 8+: al inicio de tu turno, 1 de daño a un monstruo o jugador. Nivel 10+: al inicio de tu turno, tirá: 1-3 morís.
t/bobby-bomb | Bobby Bomb | [P] Cuando lo ganás o comprás, revelá las 10 de arriba del mazo de loot: las "Bomb" a tu mano, el resto al fondo. Al inicio de tu turno, poné una "Bomb" del descarte de loot en tu mano.
t/book-of-the-dead | Book of the Dead | [A ↷] Poné un monstruo (no evento) del descarte en un espacio no atacado.
t/car-battery | Car Battery | Solo se recarga por sus propias habilidades. [A ↷] Recargá hasta otros 3 objetos en juego. [$ 7¢] Recargá esto.
t/chocolate-milk | Chocolate Milk | [P] Al inicio de tu turno, poné un contador; si tiene 3+, sacalos todos y 1 de daño a un monstruo o jugador. Con 2 contadores, +1 ataque.
t/consolation-prize | Consolation Prize | [P] Al inicio de tu turno, loot X, X = almas del que más tiene − tus almas.
t/cursed-soul | Cursed Soul | [P, maldito violeta] Al inicio de tu turno, recibí 1 de daño y poné un contador; con 6+ se vuelve un alma (+1) y pierde sus habilidades. Al final de tu turno, dáselo a otro jugador.
t/damocles | Damocles | [P] Si fueras a ganar tesoros, ganás esa cantidad +1. Cuando morís, antes de pagar penalidades, destruí esto.
t/eternal-d6 | Eternal D6 | [A ↷] Poné un contador. [$ sacá 2 contadores] Hasta el final del turno, si un jugador fuera a sacar 2 o 3, en su lugar es 1.
t/experimental-treatment | Experimental Treatment | [$ destruí esto] Tirá. 1: morís. 2: loot 3. 3: ganá 9¢. 4: +1 tesoro. 5: +2 tesoros. 6: se vuelve un alma (+1), ganala.
t/fetal-haunt | Fetal Haunt | [P, maldito violeta] Al final de tu turno, dale un loot a otro jugador. Cuando morís, antes de pagar penalidades, dáselo a otro jugador.
t/fire-mind | Fire Mind | [P] Tu daño de combate con 6 de ataque es el doble. El daño de combate que recibís con 1 de ataque es el doble.
t/friendly-ball | Friendly Ball | [A ↷] Si no hay cartas debajo, poné un monstruo no atacado debajo de esto. [A ↷] Poné el monstruo de debajo en un espacio no atacado; el jugador activo debe atacarlo una vez adicional este turno.
t/friendly-sack | Friendly Sack | [A ↷] Mirá las 3 de arriba del mazo de loot: una a tu mano y el resto a la mano de otro jugador.
t/gnawed-leaf | Gnawed Leaf | [P] (ícono calavera) Prevení todo el daño que recibirías fuera de tu turno. La primera vez cada turno que otro jugador juegue un loot dirigido a vos o algo tuyo, podés cancelarlo.
t/hallowed-ground | Hallowed Ground | [P] Cada vez que un jugador saca un 2, poné un contador. [$ sacá 3 contadores] Poné la de arriba del descarte de loot en tu mano.
t/halo-of-flies | Halo of Flies | [P] No recibís daño de combate con tiradas de ataque de 1 o 6.
t/hand-me-downs | Hand-Me-Downs | [A ↷] Cada otro jugador puede elegir hacer loot 1; cada uno que lo hizo te da un loot.
t/handicapped-placard | Handicapped Placard | [P] Los monstruos tienen −X evasión en tu turno, X = almas del que más tiene − tus almas.
t/jar-of-flies | Jar of Flies | [P] Cada vez que muere un monstruo, poné un contador. [A ↷] Sacá 1 o más contadores: loot 1. Si sacás 3+, en su lugar 1 de daño a un monstruo.
t/judas-shadow | Judas' Shadow | [P] Cada vez que morís, antes de pagar penalidades, poné 2 contadores. Cuando es destruido, ganá X¢ y loot X, X = contadores.
t/keepers-box | Keeper's Box | [P] Al entrar en juego, expandí los espacios de tienda en 2. Cada vez que otro jugador compra un objeto de tienda, ganás 2¢ y loot 1.
t/keepers-penny | Keeper's Penny | [P] Cuando lo ganás o comprás, ganá 9¢. [A ↷] Poné un contador; ganá ¢ igual a los contadores; después dáselo a otro jugador.
t/keepers-sack | Keeper's Sack | [P] Cuando lo ganás o comprás, ganá 14¢. [$ 4¢] Dáselo a otro jugador. Al final del turno, descartá un loot; si no podés, recibí 2 de daño. Eterno
t/lil-chest | Lil Chest | [P] Cada vez que matás un monstruo, tirá. 1-2: ganá 2¢. 3-4: loot 2 y poné un loot de tu mano arriba del mazo de loot. 5-6: recargá cada objeto tuyo.
t/lodestone | Lodestone | [P] Cada vez que un jugador saca un 3, elegí un monstruo: −1 evasión hasta el final del turno.
t/lunch | Lunch | [P] +1 vida.
t/magic-skin | Magic Skin | [A ↷] Ganá +1 tesoro, poné un contador y dáselo a otro jugador. Al inicio de tu turno, tirá: si sale menos que los contadores, destruí esto y todos tus otros objetos.
t/mama-mega | Mama Mega | [A ↷] Destruí esto. Si lo hacés, 3 de daño a cada monstruo y jugador.
t/marbles | Marbles | [A ↷] Elegí una carta no eterna en juego: poné un contador de un tipo que ya tenga, o sacale uno.
t/member-card | Member Card | [A ↷] Mirá las 3 de arriba del mazo de tesoros y ordenalas; después poné un objeto de tienda en el descarte. [P] Los objetos de tienda que comprás cuestan 4¢ menos.
t/moms-bottle-of-pills | Mom's Bottle of Pills | [P] Cuando lo ganás o comprás, revelá las 10 de arriba del mazo de loot: las "Pills!" a tu mano, el resto al fondo. Al inicio de tu turno, poné una "Pills!" del descarte de loot en tu mano.
t/pageant-boy | Pageant Boy | [$ destruí esto] Tirá: ganá X¢, X = 4 × resultado.
t/playdough-cookie | Playdough Cookie | [P] Al inicio de tu turno, podés elegir un objeto no eterno: poné un contador o sacale uno. Si no, ganá 1¢.
t/punching-bag | Punching Bag | [P] +2 vida. Este objeto puede ser atacado (2/5/1, recompensa 5¢).
t/r-key | R Key | Entra en juego desactivado. [A ↷] Destruí esto: destruí todas las almas; cada jugador descarta su mano y hace loot 3.
t/red-key | Red Key | [A ↷] Mirá las 3 de arriba del mazo de habitaciones o de monstruos; podés poner una en un espacio y devolver el resto. No se puede activar durante un ataque.
t/rock-bottom | Rock Bottom | [P] Cuando lo ganás o comprás, poné contadores igual a los loot en tu mano. Al final de tu turno, si tenés menos loot que contadores, loot 2.
t/sacrificial-dagger | Sacrificial Dagger | [P] Cada vez que un jugador saca un 1, poné un contador. [$ sacá 3 contadores] 1 de daño a un monstruo o jugador.
t/spelunker-hat | Spelunker Hat | [P] Al inicio de tu turno, podés mirar las 3 de arriba de un mazo y ordenarlas.
t/the-clicker | The Clicker | [A ↷] Destruí esto. Si lo hacés, elegí un personaje fuera del juego: reemplazá tu personaje con él y tu objeto inicial con el suyo.
t/the-jar | The Jar | [$ 4¢] Elegí un jugador o monstruo: prevení el próximo 1 de daño que recibiría este turno.
t/trick-penny | Trick Penny | [P] Los objetos de tienda cuestan 1¢ menos. Tus objetos $ cuestan 1¢ menos al activarlos. Cada vez que comprás de la tienda o del mazo de tesoros, ganá 1¢. Al final de tu turno, ganá 1¢.
t/ultra-flesh-kid | Ultra Flesh Kid! | [P] Cada vez que muere un monstruo o jugador, poné un contador. Al final de tu turno, con 12+ contadores, se vuelve un alma (+1) y pierde sus habilidades.
t/undefined | Undefined | [A ↷] Elegí un objeto de tienda: esto se vuelve una copia hasta el inicio de tu próximo turno; recargá esto. Al inicio de tu turno, podés descartar un objeto de tienda.
t/x-ray-vision | X-Ray Vision | [A ↷] Mirá la mano de un jugador y la de arriba de un mazo; podés poner esa carta en el descarte. Al final de tu turno, recargá esto.
#### Monstruos rq
m/baby-plum | Baby Plum | 4/2/1 | (ícono calavera) Cada vez que recibe daño, el jugador activo tira. 1-2: recibe 1 de daño. 3-4: el jugador a su izquierda recibe 1. 5-6: el de su derecha recibe 1. | tirá: ganá X¢ | 1
m/betrayal | Betrayal! | evento | Elegí otro jugador y tirá. 1-2: robale 5¢. 3-4: robale un loot al azar. 5: robale un objeto no eterno. 6: robale un alma. | — | 0
m/brownie | Brownie | 6/5/1 | Cada vez que recibe daño, −1 evasión hasta el final del turno. | +1 tesoro | 1
m/charmed-bony | Charmed Bony | 2/3/1 | Cuando muere, después de las recompensas, elegí otro jugador: gana 5¢. Cada vez que el atacante saca 6 de ataque, el atacante hace 1 de daño a un jugador. | 5¢ | 0
m/charmed-clotty | Charmed Clotty | 2/3/1 | Cuando muere, después de las recompensas, elegí otro jugador: loot 1. | loot 1 | 0
m/charmed-dip | Charmed Dip | 1/4/1 | Cuando muere, después de las recompensas, elegí otro jugador: recarga un objeto suyo. | 2¢ | 0
m/charmed-fat-bat | Charmed Fat Bat | 4/3/1 | Cuando muere, después de las recompensas, elegí otro jugador: gana +1 tesoro. | +1 tesoro | 0
m/charmed-fatty | Charmed Fatty | 5/2/1 | Cuando muere, después de las recompensas, elegí otro jugador: loot 2. Cada vez que hace daño de combate a un jugador, ese jugador descarta un loot. | loot 2 | 0
m/charmed-globin | Charmed Globin | 4/3/1 | Cuando muere, después de las recompensas, elegí otro jugador: loot 3. Cada vez que el atacante falla una tirada de ataque, se cura 1. | loot 3 | 0
m/charmed-greedling | Charmed Greedling | 1/6/0 | Cuando muere, después de las recompensas, elegí otro jugador: gana 10¢. | 6¢ | 0
m/charmed-keeper | Charmed Keeper | 2/3/2 | Cuando muere, después de las recompensas, elegí otro jugador: tira y gana ¢ igual al resultado. Cada vez que hace daño de combate a un jugador, ese pierde 2¢. | tirá: ganá X¢ | 0
m/charmed-monstro | Charmed Monstro | 4/3/1 | Si el jugador activo fuera a ganar esta alma, en su lugar elige otro jugador: ese gana el alma. | +2 tesoros | 1
m/clog | Clog | 5/4/1 | Cuando muere, cada jugador da su mano al de su izquierda. | loot 3 | 1
m/corny | Corny | 1/4/1 | (ícono calavera) Cuando muere, 2 de daño a un jugador no activo al azar. | 4¢ | 0
m/curse-of-empathy | Curse of Empathy | maldición | Cada vez que muere un monstruo, descartá un loot y perdé 1¢. | — | 0
m/curse-of-the-hollow | Curse of the Hollow | maldición | Al final de tu turno, descartá X loot y perdé X¢, X = tus almas. | — | 0
m/curse-of-the-hunted | Curse of the Hunted | maldición | Los monstruos tienen +1 ataque en tu turno. | — | 0
m/curse-of-the-soulless | Curse of the Soulless | maldición | No podés ganar almas. Si fuera a ir al descarte, en su lugar dáselo a otro jugador. | — | 0
m/cursed-dople | Cursed Dople | 3/4/2 | (ícono calavera) Cada vez que recibe daño, 1 de daño a cada jugador no activo. | tirá: ganá X¢ | 0
m/cursed-lil-haunt | Cursed Lil Haunt | 3/3/1 | (ícono calavera) Si un jugador fuera a tirar un dado, en su lugar tira 2; el jugador a su izquierda elige cuál vale. | loot 1 | 0
m/cursed-mulliboom | Cursed Mulliboom | 1/4/3 | Cada vez que muere un monstruo, 3 de daño a un jugador al azar. | 2¢ | 0
m/cursed-mulligan | Cursed Mulligan | 2/4/1 | Cada vez que muere un monstruo, expandí los espacios de monstruo en 1. | loot 1 | 0
m/dogma | Dogma | 4/3/3 | Cuando se le declara un ataque, poné cada otro monstruo en el descarte. Cuando muere, poné The Harbingers (de fuera del juego) en un espacio no atacado. | +2 tesoros | 0
m/double-treasure | Double Treasure! | evento | Elegí otro jugador: vos y él ganan +1 tesoro cada uno. | — | 0
m/dressing-table | Dressing Table | evento | Re-roleá cualquier cantidad de objetos tuyos. | — | 0
m/golden-troll-bomb | Golden Troll Bomb! | evento | (ícono calavera) Elegí un jugador: recibe 2 de daño. Poné esto en el mazo de monstruos 4 cartas desde arriba. | — | 0
m/gutted-fatty | Gutted Fatty | 5/3/1 | Cuando muere, expandí los espacios de monstruo en 1. El jugador activo debe hacer un ataque adicional. | +1 tesoro | 0
m/holy-brain | Holy Brain | 2/3/1 | Cada vez que un jugador saca un 3, cada monstruo tiene −1 evasión hasta el final del turno. | loot 1 | 0
m/holy-greedling | Holy Greedling | 2/3/1 | Cada vez que muere un monstruo, el jugador activo puede ganar 3¢. | tirá: ganá X¢ | 0
m/holy-portal | Holy Portal | 2/4/1 | Cada vez que muere un monstruo, el jugador activo puede atacar una vez adicional este turno. | 5¢ | 0
m/holy-psy-horf | Holy Psy Horf | 3/3/1 | Al final de cada turno, el jugador activo hace loot 1. | loot 3 | 0
m/hornfel | Hornfel | 2/5/1 | Cuando fuera a hacer daño de combate al jugador activo, prevenilo y 1 de daño a un jugador al azar. | +1 tesoro | 1
m/lust-for-blood | Lust for Blood! | evento | Elegí un jugador: debés hacer un ataque adicional contra él (evasión 4+). Si muere este turno, le da al jugador activo el objeto que destruiría por la penalidad de muerte. | — | 0
m/mama-gurdy | Mama Gurdy | 7/3/2 | — | tirá: loot X | 1
m/mega-satan | Mega Satan | 6/6/6 | (ícono calavera) Los jugadores pueden ser atacados (+4 evasión). Al final de cada turno, si el jugador activo es el único vivo, gana la partida. INDOMABLE. | +2 tesoros | 2
m/mother | Mother | 8/1/8 | Cada vez que recibe daño, +1 evasión hasta el final del turno. Cuando muere, expandí los espacios de monstruo en 2. | +1 tesoro | 2
m/mothers-shadow | Mother's Shadow! | evento | Cada jugador con más objetos (o empatado) muere. Poné esto en el mazo de monstruos 6 cartas desde arriba. | — | 0
m/mushroom | Mushroom | 3/3/1 | Cada vez que hace daño de combate al atacante, 1 de daño a cada otro jugador. | loot 1 | 0
m/null | Null | 3/4/1 | No recibe daño de combate de cada segunda tirada de ataque contra él (una sí, una no). | 6¢ | 0
m/overflow | Overflow! | evento | Cada jugador tira. 1-2: salta su próximo turno. | — | 0
m/peeping-fatty | Peeping Fatty | 3/4/1 | Cuando muere, mirá las 5 de arriba del mazo de loot y ordenalas. | loot 2 | 0
m/pitfall | Pitfall! | evento | Terminá el turno (cancelá todo lo no resuelto). | — | 0
m/rag-mega | Rag Mega | 5/5/1 | Cuando se le declara un ataque, cada jugador no activo descarta un loot. Cuando muere, el jugador activo mata hasta otros 3 jugadores. | +1 tesoro | 1
m/red-ghost | Red Ghost | 3/4/1 | (ícono calavera) Cada vez que recibe daño, el jugador activo elige otro jugador: recibe 1 de daño. | loot 3 | 0
m/sister-vis | Sisters Vis | 6/4/2 | Cuando se le declara un ataque, el jugador activo elige otro jugador: hace una tirada de ataque después de cada una del activo. Si muere este turno, ese jugador gana +1 tesoro. | +1 tesoro | 1
m/the-rainmaker | The Rainmaker | 3/4/1 | Cada vez que un jugador saca un 1, ese jugador hace loot 1. Cuando muere, buscá en el mazo de monstruos una maldición y ponela en un espacio no atacado; mezclá. | loot 3 | 1
m/the-scourge | The Scourge | 3/4/1 | (ícono calavera) Cuando fuera a recibir daño, cada jugador vivo vota Látigo o Tufo. Si gana Látigo, prevení ese daño y cada jugador no activo recibe 1 de daño. Si gana Tufo o empate, el jugador activo hace loot 1. | loot 2 | 1
m/the-siren | The Siren | 4/3/1 | El jugador activo puede atacar a otros jugadores (evasión +4). | loot 1 | 1
m/tnt-barrel | TNT Barrel | evento | Elegí un jugador o monstruo y tirá. 1-4: vos y ese reciben 2 de daño. 5-6: ese recibe 4 de daño. | — | 0
m/troll-bombs-rq | Troll Bombs! | = m/troll-bombs (copia)
m/turdlings | Turdlings | 2/2/2 | Solo recibe daño de combate con tiradas de ataque de 2. Cuando el atacante hace su 2ª tirada de ataque este turno, después del daño de combate, cancelá el ataque. | loot 2 | 1
m/ultra-greed | Ultra Greed! | 8/5/1 | Después de cada tirada de ataque del jugador activo contra esto, cada otro jugador en orden hace una tirada de ataque contra esto. Quien lo mate gana sus recompensas. | 40¢ | 1
m/whipper | Whipper | 3/4/1 | Cada vez que un jugador declara un ataque, el jugador activo tira. 1-2: 1 de daño a ese jugador. | 5¢ | 0
#### Habitaciones rq (apaisadas; solo el jugador activo usa sus habilidades activadas; "vos" = el jugador activo)
r/all-hallows-eve | All Hallows' Eve | Los jugadores no pueden ganar almas.
r/angelic-intervention | Angelic Intervention | Cada vez que el jugador activo ataca al mazo de monstruos, después de poner la carta en un espacio, puede cancelar su ataque.
r/battle-royale | Battle Royale!!! | El jugador activo puede atacar a otros jugadores (evasión +3). Cuando muere un jugador que fue atacado este turno, le da al jugador activo el objeto que destruiría por la penalidad de muerte.
r/battle-royale-2 | Battle Royale!!!!! | Igual pero los atacados tienen +5 evasión.
r/battle-royale-3 | Battle Royale!!!! | Igual pero los atacados tienen +4 evasión.
r/beggar | Beggar | [$ 3¢] Tirá. 3-4: ganá 2¢. 5: loot 2. 6: ganá +1 tesoro y poné esto en el descarte.
r/black-champions | Black Champions | Los monstruos tienen +1 ataque.
r/blessing-of-gluttony | Blessing of Gluttony | El jugador activo hace loot +1 en su paso de loot.
r/blessing-of-greed | Blessing of Greed | Al inicio de cada turno, el jugador activo gana 3¢.
r/blessing-of-steam | Blessing of Steam | Los objetos de tienda que compra el jugador activo cuestan 5¢ menos.
r/blessing-of-the-inner-eye | Blessing of the Inner Eye | Cada vez que un jugador declara un ataque, antes de elegir, puede mirar las 3 de arriba del mazo de monstruos y ordenarlas.
r/blessing-of-the-sack | Blessing of the Sack | Recibís el doble de recompensas (el jugador activo).
r/blind-rage | Blind Rage | El jugador activo debe atacar al mazo de monstruos una vez cada turno si puede.
r/blood-donation | Blood Donation | [$ pagá 1 vida] Ganá 3¢.
r/blood-lust | Blood Lust | El jugador activo debe atacar cada turno si puede. La primera vez que declara un ataque cada turno, debe atacar una vez adicional este turno.
r/blood-money | Blood Money | Cada vez que muere un jugador, cada otro jugador gana 4¢.
r/bomb-bum | Bomb Bum | [$ descartá un loot] Tirá (si tenía "Bomb" en el nombre, tirá 3 veces). 1-4: 1 de daño a un monstruo o jugador. 5-6: recibí 1 de daño.
r/bum-bo-is-loose | Bum-bo Is Loose! | Al final del turno, el jugador activo pierde 2¢.
r/butter-fingers | Butter Fingers | Al final del turno, el jugador activo descarta un loot.
r/challenge-room | Challenge Room | Cada vez que muere un monstruo, el jugador activo tira. 4-6: debe atacar una vez adicional este turno.
r/conjoined-twin | Conjoined Twin | (ícono calavera) Cada vez que muere un monstruo, quien lo mató mata a otro jugador.
r/devil-beggar | Devil Beggar | [$ pagá 1 vida] Tirá. 1-2: loot 2. 3-5: loot 1. 6: recibí 1 de daño.
r/dice-room-2 | Dice Room! | Al entrar en juego, el jugador activo re-rolea cada objeto suyo. Al final del turno, poné esto en el descarte.
r/dice-room-3 | Dice Room!!!!!! | Al entrar en juego, re-roleá cada objeto en juego; cada jugador descarta su mano y hace loot 3; poné cada monstruo en el descarte. Al final del turno, poné esto en el descarte.
r/dice-room-4 | Dice Room!!!!! | Al entrar en juego, poné cada monstruo en el descarte. Al final del turno, poné esto en el descarte.
r/dice-room-5 | Dice Room!! | Al entrar en juego, cada jugador descarta su mano y hace loot 3. Al final del turno, poné esto en el descarte.
r/dice-room-6 | Dice Room!!!! | Al entrar en juego, cada jugador re-rolea cada objeto suyo. Al final del turno, poné esto en el descarte.
r/dice-room | Dice Room!!! | Al entrar en juego, poné cada objeto de tienda en el descarte. Al final del turno, poné esto en el descarte.
r/edens-blessing | Eden's Blessing | Al inicio del turno, el jugador activo puede re-rolear un objeto suyo.
r/equality | Equality | Si un jugador fuera a ganar ¢, en su lugar cada jugador gana esa cantidad.
r/eternal-chest | Eternal Chest | [$ descartá un loot] Tirá. 3: ganá 4¢. 4-5: ganá 7¢. 6: +1 tesoro y loot 1.
r/floor-spikes | Floor Spikes | Cada vez que un jugador saca un 1, recibe 1 de daño.
r/fortune-teller | Fortune Teller | [$ 3¢] Tirá. 3: loot 1. 4: loot 2. 5: loot 3. 6: loot 6 y poné esto en el descarte.
r/greed-looms | Greed Looms | Al final del turno, si el jugador activo no compró un objeto de tienda, descarta su mano.
r/gus | Gus | HABITACIÓN ATACABLE 9/3/1. Cuando se le declara un ataque, cada jugador no activo tira; 4-6: también hace una tirada de ataque contra esto después de cada tirada del activo en este ataque. | cada jugador gana +1 tesoro | 1
r/haunted | Haunted! | Cada vez que un jugador gana un alma, salta su próximo turno.
r/heavy-is-the-head | Heavy Is the Head | El jugador con más objetos (y empatados) solo puede recargar un objeto en su paso de recarga.
r/i-am-error | I Am Error | Al inicio del turno, tirá. 1-2: poné un monstruo en el descarte y reemplazalo con el de arriba del mazo. 3-4: re-roleá un objeto tuyo. 5: descartá tu mano y loot 3. 6: todas las anteriores.
r/isaacs-blessing | Isaac's Blessing | Cada vez que un jugador fuera a sacar 1 o 6, puede volver a tirar.
r/key-master | Key Master | [$ descartá un loot] Tirá (si tenía "Key" en el nombre, tirá 3 veces). 5-6: +1 tesoro.
r/laser-eye | Laser Eye! | Cada vez que un jugador hace loot, recibe 1 de daño.
r/maggys-blessing | Maggy's Blessing | Los jugadores tienen +1 vida.
r/might-for-the-meek | Might for the Meek | El/los jugadores con menos almas tienen +1 ataque y pueden atacar una vez adicional en su turno.
r/pity-for-the-poor | Pity for the Poor | El/los jugadores con menos almas pueden comprar un objeto de tienda por 0¢ en su turno.
r/planetarium | Planetarium | Al inicio del turno, el jugador activo puede ganar +1 tesoro.
r/red-champions | Red Champions | Los monstruos tienen +1 vida.
r/red-vise | Red Vise | Al final del turno, si el jugador activo tiene 1 o menos loot en la mano, recibe 1 de daño.
r/restock-machine | Restock Machine | [$ 2¢] Poné cada objeto de tienda, o cada monstruo no atacado, en el descarte.
r/samsons-blessing | Samson's Blessing | Los jugadores tienen +1 ataque.
r/shadow-of-famine | Shadow of Famine | Los jugadores no pueden activar más de una habilidad cada turno ni jugar más de un loot cada turno.
r/shadow-of-war | Shadow of War | Cuando muere un jugador, antes de pagar la penalidad, debe destruir un objeto suyo.
r/shell-game | Shell Game | [$ 3¢] Tirá. 3: ganá 1¢. 4: loot 1. 5: ganá 5¢. 6: +1 tesoro y poné esto en el descarte.
r/slot-machine | Slot Machine | [$ 3¢] Tirá. 2: ganá 1¢. 3: 2¢. 4: 5¢. 5: 7¢. 6: 15¢ y poné esto en el descarte.
r/social-goals | Social Goals! | Metas en común (se anotan a medida que se cumplen; no se puede descartar hasta completar 4): 1. Jugar 5 loot. 2. Matar 3 monstruos. 3. Darle 6¢ o más a otro jugador de una vez. 4. Comprar 3 veces. 5. Sacar un 6 tres veces. Al completar 4, cada jugador gana +2 tesoros.
r/spider-webs | Spider Webs | Al final del turno, el jugador activo desactiva su personaje.
r/splash-damage | Splash Damage | (ícono calavera) Cada vez que un jugador hace daño a un monstruo, le hace 1 de daño al jugador de su izquierda.
r/spoils-of-war | Spoils of War | Cada vez que muere un jugador, cada otro jugador hace loot 1.
r/static-shock | Static Shock | Cada vez que un jugador activa un objeto, recibe 1 de daño.
r/tax-for-the-mighty | Tax for the Mighty | Mientras algún jugador tenga almas, el/los que tienen más deben pagar 2¢ a cada otro jugador para atacar.
r/the-mirror | The Mirror | Al inicio del turno, el jugador activo puede pagar vida hasta quedar en 1. Si lo hace, cada vez que muere un monstruo este turno, gana +1 tesoro.
r/white-champions | White Champions | Los monstruos tienen +1 evasión.

#### Copias rq (hacen lo mismo que la carta base)
l/2-cents-rq | 2 Cents! | = l/2-cents
l/2-cents-rq-2 | 2 Cents! | = l/2-cents
l/2-cents-rq-3 | 2 Cents! | = l/2-cents
l/2-cents-rq-4 | 2 Cents! | = l/2-cents
l/2-cents-rq-5 | 2 Cents! | = l/2-cents
l/3-cents-rq | 3 Cents! | = l/3-cents
l/3-cents-rq-2 | 3 Cents! | = l/3-cents
l/3-cents-rq-3 | 3 Cents! | = l/3-cents
l/3-cents-rq-4 | 3 Cents! | = l/3-cents
l/3-cents-rq-5 | 3 Cents! | = l/3-cents
l/3-cents-rq-6 | 3 Cents! | = l/3-cents
l/4-cents-rq | 4 Cents! | = l/4-cents
l/4-cents-rq-2 | 4 Cents! | = l/4-cents
l/4-cents-rq-3 | 4 Cents! | = l/4-cents
l/4-cents-rq-4 | 4 Cents! | = l/4-cents
l/a-nickel-rq | A Nickel! | = l/a-nickel
l/bomb-rq | Bomb! | = l/bomb
l/bomb-rq-2 | Bomb! | = l/bomb
l/bomb-rq-3 | Bomb! | = l/bomb
l/butter-bean-rq | Butter Bean! | = l/butter-bean
l/butter-bean-rq-2 | Butter Bean! | = l/butter-bean
l/butter-bean-rq-3 | Butter Bean! | = l/butter-bean
l/dice-shard-rq | Dice Shard | = l/dice-shard
l/dice-shard-rq-2 | Dice Shard | = l/dice-shard
l/dice-shard-rq-3 | Dice Shard | = l/dice-shard
l/lil-battery-rq | Lil Battery | = l/lil-battery
l/lil-battery-rq-2 | Lil Battery | = l/lil-battery
l/pills-rq | Pills! | = l/pills
l/soul-heart-rq | Soul Heart | = l/soul-heart

