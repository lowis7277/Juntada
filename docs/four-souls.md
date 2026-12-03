# Four Souls (The Binding of Isaac: Four Souls)

Adaptación del juego de cartas de Edmund McMillen (Maestro Media), 2ª edición, para jugar en persona, cada uno desde su celu.
Por ahora solo el **juego base**: 11 personajes, 105 tesoros, 104 de loot, 107 monstruos y 3 almas bonus.
Las expansiones se suman después, de a una.

Fuentes, en orden de autoridad:
1. **El texto de cada carta**, del mod de Tabletop Simulator traducido al castellano (más abajo, carta por carta).
2. *Comprehensive Rules* v1.3 de Jon Paull (2019), con errata y aclaraciones de cartas. Son de la 1ª edición: si contradicen una carta, manda la carta.
3. La guía rápida en castellano de @FourSouls_Esp, que viene en el mod.

## Decisiones de Lowis

- **Jugadores:** de 2 a 6.
- **Personaje:** antes de empezar, la sala elige el modo: *cada uno elige el que quiere* o *te tocan 3 al azar y te quedás con uno*.
- **Almas bonus:** se eligen en la sala (sí o no).
- **Plata sin tope:** no hay bolsa de 100¢; cada uno gana lo que diga la carta.
- **Dados:** el número lo saca la app, pero cada uno tira su dado a mano: le aparece un dado grande y tiene que tocarlo. La partida espera hasta que lo toque; los demás ven "Bruno tiene que tirar el dado".
- **Avisos:** todos se van solos en un par de segundos (también "Tu turno"). Si se juntan, quedan los últimos 3. Todo queda en el registro.
- **Combate:** mientras alguien pelea, arriba de todo queda fija una franja con el personaje enfrentado al monstruo: vida, daño, lo que necesita sacar, lo que suma al dado y la última tirada.
- **Responder (la pila):** cuando algo entra en la pila, a **todos** les aparece la misma ventana "¿Respondés?". Se cierra cuando todos tocaron "Paso" o a los **15 segundos**. Como es igual para todos, no delata quién tiene algo para jugar.
- **Negociar:** botón "Dar plata". El trato se arregla en voz alta; dar plata no usa la pila (el que recibe no tiene que aceptar: es un regalo).
- **Pantalla:** tipo Board Game Arena en el celu de cada uno (ver la skill del proyecto). Primero, una maqueta para verla en el celu.

## Reglas

### Preparación
- Se mezclan los mazos de tesoros, de loot y de monstruos.
- **Tienda:** 2 tesoros boca arriba. **Monstruos:** 2 espacios con un monstruo cada uno. Si sale algo que no es un monstruo (un evento o una maldición), va al fondo del mazo.
- Cada jugador recibe su personaje y su objeto inicial, 3 cartas de loot y 3¢. El personaje empieza **desactivado** y el objeto inicial **cargado**.
- Empieza Cain. Si no está, uno al azar.

### El turno
1. **Inicio:** recargás tus objetos y tu personaje. Se disparan los efectos de "al empezar tu turno". Después, looteás 1 (va a la pila).
2. **Acción:** en cualquier orden, podés:
   - jugar **1 carta de loot** (activar tu personaje te deja jugar otra, incluso en el turno de otro);
   - **comprar 1 vez:** un objeto de la tienda o el de arriba del mazo, por 10¢;
   - **atacar 1 vez:** un monstruo de los espacios o el de arriba del mazo;
   - activar objetos (↷ los desactiva; $ se paga cada vez).

   Para comprar, atacar o terminar el turno, la pila tiene que estar vacía.
3. **Final:** se disparan los efectos de "al final de tu turno". Todos los jugadores y monstruos se curan del todo, y se terminan los efectos "hasta el final del turno". Si tenés más de 10 cartas de loot, descartás hasta quedar con 10. Le toca al de la izquierda.

### La pila y la prioridad
- Las cartas de loot, las habilidades ↷ y $, las tiradas, los ataques, las compras, el daño de combate, las muertes y los rellenos van a la pila. Se resuelven **de arriba hacia abajo**: lo último que se jugó se resuelve primero.
- Antes de que se resuelva cada cosa, todos tienen la chance de responder. En Juntada, eso es la ventana de 15 segundos.
- **Cancelar:** lo cancelado sale de la pila sin resolverse y va al descarte.
- **Se esfuma:** si el objetivo ya no está, o la condición ya no se cumple, no hace nada.
- Si varios efectos se disparan a la vez: primero van los de los monstruos (el jugador activo elige el orden) y después los de los jugadores, en orden de turno empezando por el activo.

### Tiradas
- Siempre con un dado de 6. Se tira y la tirada va a la pila junto con los "+X a las tiradas". Ahí se puede responder, por ejemplo para volver a tirar o cambiar el resultado.
- Cuando se resuelve, queda fija y se disparan los efectos de "cada vez que un jugador saque un N".
- El resultado nunca baja de 1 ni pasa de 6.

### Ataque
1. Declarás a qué atacás y va a la pila. Si atacás al mazo, se da vuelta la carta de arriba. Si es un monstruo, va a un espacio. Si no lo es, se juega y el ataque termina.
2. **Tirada de ataque:** si sacás igual o más que la evasión, le pegás y le hacés tu ataque en daño. Si sacás menos, el monstruo te hace su ataque en daño.
3. Se repite hasta que muera uno de los dos.

Algunos efectos te dan ataques extra o te obligan a atacar.

### Muerte de un monstruo
- La muerte va a la pila. Después se dan la recompensa y los efectos de "cuando muera".
- Si es un **jefe** (tiene el ícono de alma), el jugador activo se lo queda como alma. Si no, va al descarte.
- El espacio vacío se rellena con la carta de arriba del mazo. Si sale algo que no es un monstruo, se juega y se repite.

### Muerte de un jugador
- La muerte va a la pila.
- Se descartan las maldiciones que tenga.
- Paga la **penalización de muerte:** descarta 1 loot, pierde 1¢ y destruye 1 objeto que no sea eterno; además se desactivan su personaje y sus objetos. Si era su turno, el turno termina.
- Solo se muere una vez por turno. Se vuelve con la vida llena en el próximo final de turno.

### Almas y cómo se gana
- **Gana el primero que junta 4 almas.** Algunos jefes valen 2.
- **Otras almas:** Lost Soul (loot), The Chest (si la fueran a destruir), Pandora's Box (con un 6) y The Bone (con 5 contadores).
- **Almas bonus** (si se juega con ellas):
  - **Soul of Greed:** la gana el primero que tenga 25¢ o más.
  - **Soul of Gluttony:** el primero con 10 cartas de loot en la mano.
  - **Soul of Guppy:** el primero con 2 objetos de Guppy.

  Cada una se gana una sola vez por partida.

### Otras reglas
- **Eterno:** no se puede destruir ni sacar.
- **Trinket:** un loot que, al jugarse, queda en juego como objeto pasivo.
- **Maldición:** el jugador activo se la da a alguien. Queda frente a ese jugador hasta que muera.
- **Monstruos sagrados y malditos** (fondo celeste o violeta): sus efectos funcionan aunque nadie los esté atacando.
- **Prevenir daño:** cada prevención se usa entera la próxima vez que recibís daño, y dura hasta el final del turno.
- Cuando un mazo se vacía, se mezcla su descarte y se sigue.

## Aclaraciones de Lowis

- **Mystery Sack** y **Portable Slot Machine:** con 5-6 no pasa nada.
- **"!" después del ataque** (The Lamb 6!, Mulliboom 4!): es solo decoración, no cambia nada.

## Simplificaciones de la app

Para que no haya que confirmar todo a cada rato:

- **Belly Button** se recarga solo. (**Sacred Heart** sí pregunta: a veces conviene quedarse con el 1.)
- Los escudos que previenen daño se gastan todos juntos.
- El loot del principio del turno y las muertes no abren ventana para responder.
- Los que no tienen el turno solo pueden jugar algo cuando se abre una ventana (la pila).
- La ventana dura 15 segundos o hasta que pasen todos. Solo esperan los que podrían responder según lo que se ve (tienen loot y forma de jugarlo, o un objeto listo); así no se delata nada.
- **"3 al azar" con 4 o más jugadores:** hay 11 personajes y no se repiten, así que a cada uno le tocan menos de 3 (con 4 jugadores, 2 cada uno; con 6, 1).

## Cartas


Texto de cada carta, sacado de la imagen del mod (en castellano, pasado a voseo). Formato: `id | nombre | texto`. Los monstruos agregan `vida/evasión/ataque`, recompensa y almas. ↷ = activar (desactiva el objeto); $ = pagar.


## Personajes (todos 2 vida, 1 ataque. Habilidad: ↷ Jugá una carta de loot adicional en este turno; puede hacerse en el turno de cualquiera, en respuesta a cualquier acción)
c/isaac | Isaac | objeto inicial: The D6
c/maggy | Maggy | objeto inicial: Yum Heart
c/cain | Cain | Si controlás esto cuando empieza el juego, vas primero. Objeto inicial: Sleight of Hand
c/judas | Judas | Book of Belial
c/blue-baby | Blue Baby | Forever Alone
c/eve | Eve | The Curse
c/samson | Samson | Blood Lust
c/lazarus | Lazarus | Lazarus' Rags
c/eden | Eden | Al empezar el juego, mirá las 3 de arriba del mazo de tesoros y elegí una: es tu objeto inicial y gana Eterno. El resto al fondo del mazo.
c/lilith | Lilith | Incubus
c/the-forgotten | The Forgotten | The Bone

## Objetos iniciales (todos Eternos)
c/the-d6 | The D6 | ↷ Elegí una tirada de dado; su controlador la vuelve a tirar. Al final de tu turno, recargá esto.
c/yum-heart | Yum Heart | ↷ Elegí un jugador o monstruo: prevení la próxima vez que reciba daño este turno. Al final de tu turno, recargá esto.
c/slight-of-hand | Sleight of Hand | ↷ Mirá las 5 de arriba de un mazo y ponelas en cualquier orden.
c/book-of-belial | Book of Belial | ↷ Sumá o restá 1 a una tirada. Al final de tu turno, recargá esto.
c/forever-alone | Forever Alone | ↷ Elegí uno: robá 1¢ a otro jugador / mirá la carta de arriba de un mazo / descartá un loot y después looteá 1. Cada vez que recibas daño, recargá esto.
c/the-curse | The Curse | Al empezar tu turno, poné la carta de arriba de un mazo en su descarte. ↷ Poné la carta de arriba de un descarte arriba de su mazo.
c/blood-lust | Blood Lust | ↷ Elegí un jugador o monstruo: gana +1 ataque hasta el final del turno. Al final de tu turno, recargá esto.
c/lazarus-rags | Lazarus' Rags | (pasivo) Cada vez que mueras, después de pagar las penalizaciones, ganá +1 tesoro.
c/incubus | Incubus | ↷ Elegí uno: mirá la mano de un jugador y podés cambiar una carta tuya por una suya / looteá 1 y después poné una carta de tu mano arriba del mazo de loot.
c/the-bone | The Bone | ↷ Poné un contador acá. $ Sacá 1 contador: sumá 1 a una tirada. $ Sacá 2: hacé 1 de daño a un monstruo o jugador. $ Sacá 5: se convierte en un alma (+1) y pierde todas las habilidades.

## Loot (104 cartas, 51 distintas). Entre paréntesis, cuántas hay de cada una.
### Monedas y básicas
l/a-penny | A Penny! (6) | Ganá 1¢.
l/2-cents | 2 Cents! (12) | Ganá 2¢.
l/3-cents | 3 Cents! (15) | Ganá 3¢.
l/4-cents | 4 Cents! (9) | Ganá 4¢.
l/a-nickel | A Nickel! (5) | Ganá 5¢.
l/a-dime | A Dime!! (1) | Ganá 10¢.
l/bomb | Bomb! (4) | Hacé 1 de daño a un monstruo o jugador.
l/gold-bomb | Gold Bomb!! (1) | Hacé 3 de daño a un monstruo o jugador.
l/butter-bean | Butter Bean! (3) | Cancelá la habilidad ↷ o $ de un objeto, o un loot, que se está jugando.
l/dice-shard | Dice Shard (3) | Elegí una tirada de dado; su controlador la vuelve a tirar.
l/lil-battery | Lil Battery (4) | Recargá un objeto.
l/mega-battery | Mega Battery (1) | Elegí un jugador: recargá cada objeto que controle.
l/soul-heart | Soul Heart (2) | Elegí un jugador: prevení el próximo 1 de daño que fuera a recibir este turno.
l/ehwaz | Ehwaz (1) | Poné en el descarte cada monstruo que no esté siendo atacado y reemplazá cada uno con la carta de arriba del mazo de monstruos.
l/dagaz | Dagaz (1) | Elegí uno: destruí una maldición / elegí un jugador y prevení el próximo 1 de daño que fuera a recibir este turno.
l/blank-rune | Blank Rune (1) | Tirá. 1: cada jugador gana 1¢. 2: cada jugador lootea 2. 3: cada jugador recibe 3 de daño. 4: cada jugador gana 4¢. 5: cada jugador lootea 5. 6: cada jugador gana 6¢.
l/pills | Pills! (rojas) | Tirá. 1-2: ganás +1 ataque hasta el final del turno. 3-4: ganás +1 vida hasta el final del turno. 5-6: recibís 1 de daño.
l/pills-2 | Pills! (amarillas) | Tirá. 1-2: ganá 4¢. 3-4: ganá 7¢. 5-6: perdé 4¢.
l/pills-3 | Pills! (azules) | Tirá. 1-2: looteá 1. 3-4: looteá 3. 5-6: descartá 1 carta de loot.
### Tarot
l/o-the-fool | 0. The Fool | Termina el turno. Cancelá todo lo que no se haya resuelto.
l/i-the-magician | I. The Magician | Cambiá el resultado de una tirada a un número que elijas (de 1 a 6).
l/ii-the-high-priestess | II. The High Priestess | Elegí un jugador o monstruo y tirá: le hacés daño igual al resultado.
l/iii-the-empress | III. The Empress | Elegí un jugador: gana +1 ataque y +1 a las tiradas hasta el final del turno.
l/iv-the-emperor | IV. The Emperor | Mirá las 5 de arriba del mazo de monstruos. Poné 1 arriba y el resto al fondo.
l/v-the-hierophant | V. The Hierophant | Elegí un jugador o monstruo: prevení la próxima vez que reciba daño este turno, hasta 2.
l/vi-the-lovers | VI. The Lovers | Elegí un jugador: gana +2 vida hasta el final del turno.
l/vii-the-chariot | VII. The Chariot | Elegí un jugador: gana +1 ataque y +1 vida hasta el final del turno.
l/viii-justice | VIII. Justice | Elegí un jugador. Looteá y ganá ¢ hasta tener la misma cantidad de cada uno que él.
l/ix-the-hermit | IX. The Hermit | Mirá las 5 de arriba del mazo de tesoros. Poné 1 arriba y el resto al fondo.
l/x-wheel-of-fortune | X. Wheel of Fortune | Tirá. 1: ganá 1¢. 2: recibí 2 de daño. 3: looteá 3. 4: perdé 4¢. 5: ganá 5¢. 6: ganá +1 tesoro.
l/xi-strength | XI. Strength | Elegí un jugador: gana +1 ataque hasta el final del turno y puede atacar una vez más este turno.
l/xii-the-hanged-man | XII. The Hanged Man | Mirá la carta de arriba de cada mazo; podés poner cualquiera al fondo de su mazo. Después looteá 2.
l/xiii-death | XIII. Death | Matá a un jugador.
l/xiv-temperance | XIV. Temperance | Elegí uno: recibí 1 de daño y ganá 4¢ / recibí 2 de daño y ganá 8¢.
l/xv-the-devil | XV. The Devil | Destruí un objeto que controles. Si lo hacés, robá un objeto no eterno de un jugador o de la tienda.
l/xvi-the-tower | XVI. The Tower | Tirá. 1-2: cada jugador recibe 1 de daño. 3-4: cada monstruo recibe 1 de daño. 5-6: cada jugador recibe 2 de daño.
l/xvii-the-stars | XVII. The Stars | Ganá +1 tesoro.
l/xviii-the-moon | XVIII. The Moon | Mirá las 5 de arriba del mazo de loot. Poné 1 arriba y el resto al fondo.
l/xix-the-sun | XIX. The Sun | Poné esto al fondo del mazo de loot. Si lo hacés y es tu turno, tenés un turno extra después de este.
l/xx-judgement | XX. Judgement | Elegí al jugador con más almas (o uno de los empatados): destruye un alma que controle.
l/xxi-the-world | XXI. The World | Mirá la mano de cada jugador y después looteá 2.
### Trinkets (quedan en juego como objetos)
l/purple-heart | Purple Heart | Al empezar tu turno, mirá la carta de arriba del mazo de monstruos; podés ponerla al fondo.
l/golden-horseshoe | Golden Horseshoe | Al empezar tu turno, mirá la carta de arriba del mazo de tesoros; podés ponerla al fondo.
l/cains-eye | Cain's Eye | Al empezar tu turno, mirá la carta de arriba del mazo de loot; podés ponerla al fondo.
l/swallowed-penny | Swallowed Penny | Cada vez que recibas daño, ganá 1¢.
l/counterfeit-penny | Counterfeit Penny | Si fueras a ganar ¢, en su lugar ganá esa cantidad +1¢.
l/curved-horn | Curved Horn | Tenés +1 ataque en tu primera tirada de ataque de cada turno.
l/broken-ankh | Broken Ankh | Cuando fueras a morir, tirá. 6: prevení la muerte; si es tu turno, cancelá todo lo que no se haya resuelto y terminá el turno.
l/bloody-penny | Bloody Penny | Cada vez que un jugador muera, antes de pagar las penalizaciones, looteá 1.
l/guppys-hairball | Guppy's Hairball (Guppy) | Cada vez que fueras a recibir daño, tirá. 6: prevení 1 de ese daño.
l/lost-soul | Lost Soul | Cuando entra en juego se convierte en un alma (+1) y deja de ser un objeto.

## Tesoros (105). [A] = activo (dorado), [P] = pasivo (plateado)
t/the-compass | The Compass [P] | Al final de tu turno, mirá las 4 de arriba del mazo de loot y ponelas en cualquier orden.
t/cheese-grater | Cheese Grater [P] | Cada vez que un jugador saque un 6, revelá la carta de arriba de cualquier mazo; ponela de vuelta arriba o en el descarte.
t/suicide-king | Suicide King [P] | Cada vez que mueras, antes de pagar las penalizaciones, looteá 3.
t/crystal-ball | Crystal Ball [A] | ↷ Antes de que se tire un dado, elegí un número. Si la próxima tirada sale ese número, looteá 3.
t/empty-vessel | Empty Vessel [P] | Mientras tengas 0 cartas de loot en la mano, tenés +1 ataque. Mientras tengas 0¢, tenés +1 a tus tiradas de ataque.
t/smelter | Smelter [A] | $ Descartá una carta de loot: ganá 3¢.
t/synthoil | Synthoil [P] | Tenés +1 a tus tiradas de ataque.
t/guppys-head | Guppy's Head [A] (Guppy) | ↷ Elegí un jugador: te da una carta de loot.
t/moms-bra | Mom's Bra [A] | ↷ Elegí un jugador o monstruo: la próxima vez que reciba daño, se reduce a 1.
t/chaos-card | Chaos Card [A] | ↷ Destruí esto. Si lo hacés, elegí uno: matá a un jugador o monstruo / destruí un objeto o un alma.
t/dinner | Dinner [P] | +1 vida.
t/battery-bum | Battery Bum [A] | $ Pagá 4¢: recargá un objeto.
t/the-d4 | The D4 [A] | ↷ Destruí esto. Si lo hacés, elegí un jugador: cambia cada objeto que controle (los destruye y los reemplaza con cartas de arriba del mazo de tesoros).
t/spoon-bender | Spoon Bender [A] | ↷ Sumá 1 a una tirada.
t/restock | Restock [P] | Al empezar tu turno, podés poner cualquier cantidad de objetos de la tienda en el descarte.
t/book-of-sin | Book of Sin [A] | ↷ Tirá. 1-2: ganá 1¢. 3-4: looteá 1. 5-6: ganás +1 vida hasta el final del turno.
t/mystery-sack | Mystery Sack [A] | ↷ Tirá. 1-2: looteá 1. 3-4: ganá 4¢. 5-6: nada.
t/daddy-haunt | Daddy Haunt [P, violeta] | Si fueras a recibir daño, en su lugar recibí esa cantidad +1. Cuando mueras, antes de pagar las penalizaciones, dáselo a otro jugador.
t/edens-blessing | Eden's Blessing [P] | Al final de tu turno, si tenés 0¢, ganá 6¢.
t/moms-box | Mom's Box [P] | Cada vez que un jugador saque un 4, podés lootear 1 y después descartar un loot.
t/godhead | Godhead [A] | ↷ Cambiá el resultado de una tirada a 1 o a 6.
t/the-polaroid | The Polaroid [P] | Al final de tu turno, si tenés 0 cartas de loot en la mano, looteá 2.
t/meat | Meat! [P] | Tenés +1 a tus tiradas de ataque.
t/sack-head | Sack Head [A] | ↷ Mirá la carta de arriba de un mazo; podés ponerla al fondo.
t/tarot-cloth | Tarot Cloth [P] | Cada vez que un jugador saque un 4, te tiene que dar una carta de loot.
t/eye-of-greed | Eye of Greed [P] | Cada vez que un jugador saque un 5, ganás 3¢.
t/jawbone | Jawbone [A] | ↷ Robá 3¢ a un jugador.
t/shadow | Shadow [P] | Si otro jugador fuera a pagar las penalizaciones de muerte, vos elegís qué objeto destruye y ganás las cartas de loot y los ¢ que fuera a perder.
t/ipecac | Ipecac [P] | +1 ataque. Cada vez que hagas una tirada de ataque de 6, hacé 1 de daño a cada otro jugador.
t/monstros-tooth | Monstro's Tooth [P] | Al empezar tu turno, elegí un jugador al azar: destruye un objeto que controle.
t/champion-belt | Champion Belt [P] | Tenés +1 ataque en tu primera tirada de ataque de cada turno. Podés atacar una vez más en tu turno.
t/moms-purse | Mom's Purse [P] | Looteá +1 en tu paso de looteo.
t/lucky-foot | Lucky Foot [A] | ↷ Sumá hasta 2 a una tirada que no sea de ataque.
t/brimstone | Brimstone [P] | +1 ataque. Cada vez que hagas daño de combate a un monstruo, hacé 1 de daño a otro jugador.
t/diplopia | Diplopia [A] | ↷ Elegí un objeto pasivo no eterno: esto se convierte en una copia hasta el final del turno.
t/modeling-clay | Modeling Clay [A] | ↷ Elegí un objeto no eterno: esto se vuelve una copia de ese objeto (para siempre).
t/two-of-clubs | Two of Clubs [A] | ↷ Elegí un jugador: hasta el final del turno, si fuera a lootear cualquier cantidad, lootea el doble.
t/remote-detonator | Remote Detonator [A] | ↷ Cada jugador vota un objeto en juego; se destruye el más votado. Si hay empate, no pasa nada.
t/the-chest | The Chest [P, alma +1] | Si esto fuera a ser destruido, en su lugar se convierte en un alma.
t/polydactyly | Polydactyly [P] | Podés jugar una carta de loot más en tu turno. +1 ataque en tu primera tirada de ataque de cada turno.
t/decoy | Decoy [A] | ↷ Cambiá esto por un objeto no eterno que controle otro jugador.
t/monster-manual | Monster Manual [A] | ↷ Elegí un monstruo: el jugador activo tiene que atacarlo este turno si se puede.
t/the-midas-touch | The Midas Touch [P] | Cada vez que muere un monstruo, ganá 3¢.
t/steamy-sale | Steamy Sale! [P] | Los objetos de la tienda que compres cuestan 5¢ menos.
t/boomerang | Boomerang [A] | ↷ Elegí otro jugador: robale una carta de loot al azar.
t/the-habit | The Habit [P] | La primera vez que recibas daño en cada turno, podés recargar un objeto.
t/mr-boom | Mr. Boom [A] | ↷ Hacé 1 de daño a un monstruo.
t/the-blue-map | The Blue Map [P] | Al final de tu turno, mirá las 4 de arriba del mazo de tesoros y ponelas en cualquier orden.
t/bobs-brain | Bob's Brain [P] | Cada vez que declares un ataque, tirá. 1-2: hacé 1 de daño a un monstruo. 3-4: hacé 1 de daño a un jugador. 5-6: recibí 1 de daño.
t/the-d100 | The D100 [A] | ↷ Tirá. 1: looteá 1. 2: looteá 2. 3: ganá 3¢. 4: ganá 4¢. 5: +1 vida hasta el final del turno. 6: +1 ataque hasta el final del turno.
t/moms-coin-purse | Mom's Coin Purse [P] | Looteá +1 en tu paso de looteo.
t/the-dead-cat-guppy | The Dead Cat [P] (Guppy) | Empieza con 9 contadores. Si fueras a recibir daño mientras tenga contadores, sacale esa cantidad y prevení ese daño.
t/finger | Finger! [P] | Cada vez que un jugador saque un 2, podés cambiar un objeto no eterno tuyo por uno no eterno suyo.
t/guppys-paw | Guppy's Paw [A] (Guppy) | ↷ Pagá 1 de vida. Si lo hacés, elegí un jugador: prevení la próxima vez que reciba daño este turno, hasta 2.
t/cambion-conception | Cambion Conception [P] | Cada vez que recibas daño, poné tantos contadores como el daño. Si tiene 6 o más, sacá 6 y ganá +1 tesoro.
t/bum-bo | Bum-bo! [P] | Si fueras a ganar ¢, en su lugar sube de nivel esa cantidad. Nivel 1+: +2 a tu primera tirada de ataque de cada turno. Nivel 10+: +1 ataque. Nivel 25+: podés atacar cualquier cantidad de veces en tu turno.
t/contract-from-below | Contract From Below [A] | $ Destruí 2 objetos que controles: robá un objeto no eterno de un jugador.
t/dead-bird | Dead Bird [P] | Cada vez que un jugador saque un 3, podés mirar su mano y robarle una carta de loot.
t/the-poop | The Poop [A] | Cada vez que recibas daño, poné un contador acá. $ Sacá un contador: prevení el próximo 1 de daño que fueras a recibir este turno.
t/placebo | Placebo [A] | ↷ Copia una habilidad ↷ de un objeto no eterno.
t/fanny-pack | Fanny Pack [P] | Cada vez que recibas daño, looteá 1.
t/mini-mush | Mini Mush [A] | ↷ Restá hasta 2 a una tirada.
t/portable-slot-machine | Portable Slot Machine [A] | $ Pagá 3¢ y tirá. 1-2: looteá 1. 3-4: ganá 4¢. 5-6: nada.
t/host-hat | Host Hat [A] | ↷ Prevení el próximo 1 de daño que fueras a recibir este turno. Cuando prevenís daño así, hacé 1 de daño a otro jugador.
t/no | No! [A] | ↷ Cancelá la habilidad ↷ o $ de un objeto.
t/dark-bum | Dark Bum [P] | Al empezar tu turno, tirá. 1-2: ganá 3¢. 3-4: looteá 1. 5-6: recibí 1 de daño.
t/moms-shovel | Mom's Shovel [A] | Entra en juego desactivado. ↷ Destruí esto. Si lo hacés, robá un alma de otro jugador.
t/the-shovel | The Shovel [A] | ↷ Poné una carta de monstruo (no evento) del descarte arriba del mazo de monstruos.
t/sacred-heart | Sacred Heart [P] | Cuando fueras a sacar un 1, podés cambiarlo a 6.
t/guppys-collar | Guppy's Collar [P] (Guppy) | Cada vez que fueras a morir, tirá. 1-3: prevení la muerte; si es tu turno, cancelá todo lo que no se haya resuelto y terminá tu turno.
t/glass-cannon | Glass Cannon [A] | ↷ Destruí otro objeto y tirá. 1-5: destruí esto y looteá 2. 6: recargá esto.
t/dads-lost-coin | Dad's Lost Coin [P] | Cada vez que un jugador fuera a sacar un 1, podés obligarlo a volver a tirar.
t/box | Box! [A] | ↷ Destruí esto. Si lo hacés, podés jugar cualquier cantidad de loot extra hasta el final del turno.
t/pay-to-play | Pay To Play [A] | $ Pagá 10¢: robá un objeto no eterno de un jugador.
t/blank-card | Blank Card [A] | ↷ La próxima vez que juegues un loot que no sea trinket ni emboscada este turno, copialo.
t/sack-of-pennies | Sack of Pennies [A] | ↷ Ganá 1¢. Cada vez que un jugador saque un 1, podés recargar esto.
t/tech-x | Tech X [A] | ↷ Poné un contador acá. $ Sacá 3 contadores: matá a un jugador o monstruo.
t/bum-friend | Bum Friend [A] | ↷ Looteá 1 y después poné una carta de tu mano arriba del mazo de loot.
t/spider-mod | Spider Mod [P] | Cada vez que un jugador saque un 5, podés poner en el descarte un monstruo que no esté siendo atacado y reemplazarlo con la de arriba del mazo de monstruos.
t/the-relic | The Relic [P] | Cada vez que un jugador saque un 1, looteá 1.
t/chaos | Chaos [A] | ↷ Cada jugador le da su mano al jugador de su izquierda.
t/compost | Compost [A] | ↷ La próxima vez que un jugador fuera a lootear, lootea desde arriba del descarte de loot.
t/donation-machine | Donation Machine [A] | $ Dale otro objeto no eterno tuyo a otro jugador: ganás 8¢.
t/moms-razor | Mom's Razor [P] | Cada vez que un jugador saque un 6, podés hacerle 1 de daño.
t/belly-button | Belly Button [P] | Podés jugar una carta de loot más en tu turno. Cada vez que recibas daño, podés recargar tu personaje.
t/potato-peeler | Potato Peeler [A] | ↷ Poné la carta de arriba de cada mazo en su descarte.
t/the-battery | The Battery [A] | ↷ Recargá otro objeto.
t/dry-baby | Dry Baby [P] | El daño que fueras a recibir se reduce a 1.
t/shiny-rock | Shiny Rock [P] | Cada vez que actives un objeto, ganá 1¢.
t/theres-options | There's Options [P] | Podés mirar la carta de arriba del mazo de tesoros cuando quieras durante tu turno. Podés comprar una vez más en tu turno.
t/pandoras-box | Pandora's Box [A] | ↷ Destruí esto. Si lo hacés, tirá. 1: ganá 1¢. 2: ganá 6¢. 3: matá a un monstruo. 4: looteá 3. 5: ganá 9¢. 6: se convierte en un alma (+1) y la ganás.
t/the-d10 | The D10 [P] | Cada vez que un jugador saque un 3, podés poner la de arriba del mazo de monstruos en un espacio de monstruo que no esté siendo atacado.
t/baby-haunt | Baby Haunt [P, violeta] | Los monstruos tienen +1 de evasión en tu turno. Cuando mueras, antes de pagar las penalizaciones, dáselo a otro jugador.
t/golden-razor-blade | Golden Razor Blade [A] | $ Pagá 5¢: hacé 1 de daño a un monstruo o jugador.
t/charged-baby | Charged Baby [P] | Cada vez que un jugador saque un 2, podés recargar un objeto.
t/the-map | The Map [P] | Al final de tu turno, mirá las 4 de arriba del mazo de monstruos y ponelas en cualquier orden.
t/greeds-gullet | Greed's Gullet [P] | Cada vez que mueras, antes de pagar las penalizaciones, ganá 8¢.
t/breakfast | Breakfast [P] | +1 vida.
t/the-d20 | The D20 [A] | ↷ Cambiá un objeto (destruilo y reemplazalo con la de arriba del mazo de tesoros).
t/curse-of-the-tower | Curse of the Tower [P] | Cada vez que recibas daño, tirá. 1-3: cada otro jugador recibe 1 de daño. 4-6: hacé 1 de daño a un monstruo.
t/goat-head | Goat Head [P] | Al final de tu turno, podés descartar cualquier cantidad de loot y después looteás esa misma cantidad.
t/flush | Flush! [A] | ↷ Elegí uno: poné cada monstruo que no esté siendo atacado al fondo del mazo de monstruos / poné cada objeto de la tienda al fondo del mazo de tesoros.
t/starter-deck | Starter Deck [P] | Al final de tu turno, si tenés 8 o más cartas de loot en la mano, looteá 2.
t/razor-blade | Razor Blade [A] | ↷ Hacé 1 de daño a un jugador.
t/trinity-shield | Trinity Shield [P] | Los otros jugadores no pueden jugar loot ni activar objetos en tu turno.

## Monstruos (107). Formato: id | nombre | vida/evasión/ataque | texto | recompensa | almas
## Sin estadísticas = evento (se resuelve al revelarse y va al descarte)
m/the-haunt | The Haunt | 3/4/1 | Cada segunda vez que reciba daño en un turno, gana +1 de evasión hasta el final del turno. | +1 tesoro | 1
m/trite | Trite | 1/5/1 | — | looteá 2 | 0
m/troll-bombs | Troll Bombs! | evento | ¡Recibí 2 de daño! (el jugador activo) | — | 0
m/war | War | 3/3/1 | Cada vez que recibe daño, gana +1 ataque hasta el final del turno. | 8¢ | 1
m/we-need-to-go-deeper | We Need To Go Deeper! | evento | Poné cualquier cantidad de cartas de monstruo (no eventos) del descarte arriba del mazo de monstruos. El jugador activo puede atacar una vez más este turno. | — | 0
m/wizzob | Wizoob | 3/5/1 | Cuando muera, el jugador activo elige un jugador: destruye un alma que controle. | looteá 3 | 0
m/the-lamb | The Lamb | 6/3/6 | Cuando muera, el jugador activo puede elegir otro jugador: le da un alma que controle. | 3¢ | 1
m/xl-floor | XL Floor! | evento | Agregá 1 espacio de monstruo. El jugador activo puede atacar una vez más este turno. | — | 0
m/wrath | Wrath | 3/3/1 | Cuando muera, el jugador activo tira. 1-3: cada jugador recibe 1 de daño. 4-6: cada jugador recibe 2 de daño. | 6¢ | 1
m/the-duke-of-flies | The Duke of Flies | 4/3/1 | Cada vez que fuera a recibir daño, el jugador activo tira. 1: prevení ese daño. | looteá 2 | 1
m/rage-creep | Rage Creep | 1/5/1 | El daño que haga al jugador activo también se lo hace al jugador de su izquierda. | looteá 2 | 0
m/red-host | Red Host | 2/3/2 | — | 5¢ | 0
m/sloth | Sloth | 3/4/1 | Cuando muera, el jugador que lo mató descarta su mano. | 1¢ | 1
m/spider | Spider | 1/4/1 | — | looteá 1 | 0
m/squirt | Squirt | 2/3/1 | — | looteá 1 | 0
m/ring-of-flies | Ring of Flies | 3/3/1 | Cada vez que el atacante saque 3 en una tirada de ataque, le roba al azar una carta de loot a otro jugador. | 3¢ | 0
m/satan | Satan! | 6/4/2 | Cada vez que el atacante saque 6 en una tirada de ataque, elige un jugador vivo: ese jugador muere. | +2 tesoros | 2
m/stoney | Stoney | 3/–/– | Los monstruos tienen +1 de evasión. No se lo puede atacar. Cuando muere otro monstruo, esto muere. | looteá 1 | 0
m/scolex | Scolex | 3/5/1 | Cada vez que haga daño de combate a un jugador, ese jugador descarta una carta de loot. | +1 tesoro | 1
m/swarm-of-flies | Swarm of Flies | 5/2/1 | Cada vez que el atacante saque 5 en una tirada de ataque, recibe 1 de daño. | 5¢ | 0
m/secret-room | Secret Room! | evento | Tirá. 1: recibí 3 de daño. 2-3: descartá 2 cartas de loot. 4-5: ganá 7¢. 6: ganá +1 tesoro. | — | 0
m/the-bloat | The Bloat | 4/4/2 | Cada vez que haga daño de combate, hace 1 de daño a cada jugador que no es el activo. | +1 tesoro | 1
m/shop-upgrade | Shop Upgrade! | evento | Agregá 2 espacios a la tienda. El jugador activo puede atacar una vez más este turno. | — | 0
m/rag-man | Rag Man | 2/3/2 | Cuando muera, después de dar las recompensas, el jugador activo tira. 1 o 6: poné esto arriba del mazo de monstruos. | looteá 3 | 1
m/moms-eye | Mom's Eye | 1/4/2 | Cuando muera, el jugador activo puede mirar la mano de un jugador. | looteá 1 | 0
m/moms-hand | Mom's Hand | 2/4/1 | Cuando el atacante saque 6 en una tirada de ataque, cancelá todo lo que no se haya resuelto y termina el turno. | 4¢ | 0
m/monstro | Monstro | 4/4/1 | — | 6¢ | 1
m/mulliboom | Mulliboom | 1/2/4! | Cuando muera, el jugador activo hace 3 de daño a un jugador. | 6¢ | 0
m/mulligan | Mulligan | 1/3/1 | Cuando muera, agregá 1 espacio de monstruo. | 3¢ | 0
m/pale-fatty | Pale Fatty | 4/3/1 | — | 6¢ | 0
m/peep | Peep | 3/4/1 | Cuando muera, buscá en el mazo de monstruos una carta llamada The Bloat y ponela en un espacio de monstruo que no esté siendo atacado; después mezclá el mazo. | +1 tesoro | 1
m/portal | Portal | 2/4/1 | Cuando muera, el jugador activo tiene que atacar una vez más. | 3¢ | 0
m/psy-horf | Psy Horf | 1/5/1 | Cuando muera, el jugador activo recarga cada objeto que controle. | looteá 1 | 0
m/pin | Pin | 2/4/1 | No recibe daño de combate con tiradas de ataque de 6. | 5¢ | 1
m/pestilence | Pestilence | 4/4/1 | Cuando muera, el jugador activo reparte 2 de daño como quiera entre cualquier cantidad de monstruos o jugadores. | looteá 2 | 1
m/pride | Pride | 2/4/1 | Cuando se declara un ataque contra esto, el jugador activo elige un jugador: descarta 2 cartas de loot. | 5¢ | 1
m/pooter | Pooter | 2/3/1 | — | looteá 1 | 0
m/moms-dead-hand | Mom's Dead Hand | 2/5/1 | Cuando muera, el jugador activo puede robar un objeto no eterno de otro jugador. | 4¢ | 0
m/hopper | Hopper | 2/3/1 | No recibe daño de combate con tiradas de ataque de 6. | 3¢ | 0
m/little-horn | Little Horn | 2/6/1 | — | looteá 2 | 1
m/horf | Horf | 1/4/1 | Con tiradas de ataque de 2, su daño de combate sube en 1. | 3¢ | 0
m/lust | Lust | 2/4/1 | Cada vez que reciba daño de combate, hace 1 de daño al atacante. | looteá 2 | 1
m/mask-of-infamy | Mask of Infamy | 4/4/1 | Mientras tenga 1 de vida, tiene +2 de evasión. | +1 tesoro | 1
m/i-can-see-forever | I Can See Forever! | evento | Mirá las 6 de arriba del mazo de loot, ponelas en cualquier orden y después looteá 1. | — | 0
m/keeper-head | Keeper Head | 2/4/1 | Cada vez que haga daño de combate a un jugador, ese jugador pierde 2¢. | tirá y ganá esa cantidad de ¢ | 0
m/mega-fatty | Mega Fatty | 3/3/1 | Cada vez que haga daño de combate, se cura 1 de vida. | looteá 2 | 1
m/larry-jr | Larry Jr. | 4/3/1 | Mientras tenga 2 de vida o menos, tiene +1 de evasión. | 6¢ | 1
m/mega-troll-bomb | Mega Troll Bomb! | evento | ¡Cada jugador recibe 2 de daño! | — | 0
m/leaper | Leaper | 2/4/1 | Con tiradas de ataque de 1, su daño de combate es el doble. | 5¢ | 0
m/mom | Mom! | 5/4/2 | Con tiradas de ataque de 1, su daño de combate es el doble. Cuando muera, agregá 1 espacio de monstruo. | +1 tesoro | 2
m/leech | Leech | 1/4/2 | — | looteá 1 | 0
m/holy-squirt | Holy Squirt (sagrado) | 2/3/1 | Cada vez que un jugador saque un 5, lootea 1. | looteá 2 | 0
m/gurdy-jr | Gurdy Jr. | 2/5/1 | Cada vez que el atacante active un objeto, recibe 1 de daño. | +1 tesoro | 1
m/gluttony | Gluttony | 4/3/1 | Cada vez que reciba daño de combate con una tirada de ataque de 6, hace 1 de daño al jugador de la izquierda del activo. | looteá 1 | 1
m/hanger | Hanger | 2/4/2 | Cuando muera, agregá 1 espacio a la tienda. | 7¢ | 0
m/gold-chest | Gold Chest | evento | Tirá. 1-2: ganá +1 tesoro. 3-4: looteá 1. 5-6: looteá 2. | — | 0
m/holy-dinga | Holy Dinga (sagrado) | 3/3/1 | Cada vez que un jugador saque un 6, se cura 1 de vida. | tirá y ganá esa cantidad de ¢ | 0
m/gold-chest-2 | Gold Chest | evento | Tirá. 1-2: ganá +1 tesoro. 3-4: ganá 5¢. 5-6: ganá 7¢. | — | 0
m/holy-dip | Holy Dip (sagrado) | 1/4/1 | Cada vez que un jugador saque un 1, gana 1¢. | 1¢ | 0
m/greed | Greed | 3/4/1 | Cada vez que haga daño de combate, cada jugador pierde 4¢. | 9¢ | 1
m/greed-2 | Greed! | evento | Elegí al jugador con más ¢ (o uno de los empatados): pierde toda su plata. | — | 0
m/holy-keeper-head | Holy Keeper Head (sagrado) | 2/4/1 | Cada vez que un jugador saque un 4, gana 2¢. | tirá y ganá esa cantidad de ¢ | 0
m/greedling | Greedling | 2/5/1 | Cuando muera, el jugador activo elige un jugador: pierde 7¢. | 7¢ | 0
m/holy-moms-eye | Holy Mom's Eye (sagrado) | 1/4/2 | Cada vez que un jugador saque un 2, puede recargar un objeto. | looteá 1 | 0
m/gurdy | Gurdy | 5/4/1 | — | 7¢ | 1
m/gemini | Gemini | 3/4/1 | Mientras tenga 1 de vida, tiene +1 ataque. | 5¢ | 1
m/dark-one | Dark One | 3/4/1 | Cada vez que recibe daño, gana +1 ataque hasta el final del turno. | +1 tesoro | 1
m/envy | Envy | 2/5/1 | Cuando muera, el jugador activo tiene que atacar una vez más. | 1¢ | 1
m/evil-twin | Evil Twin | 3/5/2 | El daño que reciba también se lo hace al jugador de la izquierda del activo. | +1 tesoro | 0
m/death | Death | 3/4/2 | Cuando muera, el jugador activo mata a un jugador. | +1 tesoro | 1
m/famine | Famine | 2/3/1 | Cuando muera, el jugador activo saltea su próximo turno. | looteá 3 | 1
m/delirium | Delirium | 5/4/3 | Los otros monstruos tienen +1 de evasión. Cuando muera, poné esto en el mazo de monstruos, 6 cartas debajo de la de arriba. | +2 tesoros | 0
m/fat-bat | Fat Bat | 3/5/1 | — | +1 tesoro | 0
m/devil-deal | Devil Deal | evento | Elegí uno: poné esto en el descarte / looteá 2 y recibí 1 de daño / recibí 2 de daño, buscá un objeto Guppy en el mazo de tesoros, ganalo y mezclá el mazo. | — | 0
m/dinga | Dinga | 3/3/1 | Si muere con una tirada de ataque de 6, su recompensa es el doble. | tirá y ganá esa cantidad de ¢ | 0
m/fatty | Fatty | 4/2/1 | — | looteá 1 | 0
m/dip | Dip | 1/4/1 | — | 1¢ | 0
m/fly | Fly | 1/2/1 | — | 1¢ | 0
m/dople | Dople | 2/4/2 | El daño que reciba también se lo hace al jugador de la derecha del activo. | 7¢ | 0
m/dark-chest | Dark Chest | evento | Tirá. 1-2: looteá 1. 3-4: ganá 3¢. 5-6: recibí 2 de daño. | — | 0
m/curse-of-loss | Curse of Loss | maldición | Cuando mueras, destruí un alma que controles. | — | 0
m/cursed-keeper-head | Cursed Keeper Head (maldito) | 2/4/1 | Cada vez que un jugador saque un 1, pierde 2¢. | tirá y ganá esa cantidad de ¢ | 0
m/cursed-moms-hand | Cursed Mom's Hand (maldito) | 2/4/1 | Cuando el jugador activo saque un 6, cancelá todo lo que no se haya resuelto y termina el turno. | 4¢ | 0
m/curse-of-pain | Curse of Pain | maldición | Al empezar tu turno, recibí 1 de daño. | — | 0
(Maldiciones: cuando entra en juego, el jugador activo se la da a un jugador. Cuando ese jugador muere, la pone en el descarte.)
m/curse-of-the-blind | Curse of the Blind | maldición | Los monstruos tienen +1 de evasión en tu turno. | — | 0
m/cursed-psy-horf | Cursed Psy Horf (maldito) | 1/5/1 | Cada vez que un jugador active un objeto, recibe 1 de daño. | looteá 2 | 0
m/cursed-chest | Cursed Chest | evento | Tirá. 1-3: recibí 1 de daño. 4-5: recibí 2 de daño. 6: buscá un objeto Guppy en el mazo de tesoros, ganalo y mezclá el mazo. | — | 0
m/daddy-long-legs | Daddy Long Legs | 4/4/1 | Cada vez que el atacante saque 1 en una tirada de ataque, los monstruos ganan +1 de evasión hasta el final del turno. | 7¢ | 1
m/cursed-fatty | Cursed Fatty (maldito) | 4/2/1 | Cada vez que un jugador saque un 5, descarta una carta de loot. | looteá 2 | 0
m/dank-globin | Dank Globin | 2/4/2 | Cuando muera, el jugador activo obliga a un jugador a descartar 2 cartas de loot. | looteá 2 | 0
m/cursed-gaper | Cursed Gaper (maldito) | 2/4/1 | Cada vez que un jugador saque un 4, cada monstruo gana +1 ataque hasta el final del turno. | 3¢ | 0
m/dark-chest-2 | Dark Chest | evento | Tirá. 1-2: ganá 1¢. 3-4: looteá 2. 5-6: recibí 2 de daño. | — | 0
m/cursed-horf | Cursed Horf (maldito) | 1/4/1 | Cada vez que un jugador saque un 2, recibe 2 de daño. | 3¢ | 0
m/curse-of-greed | Curse of Greed | maldición | Al final de tu turno, perdé 4¢. | — | 0
m/ambush | Ambush! | evento | El jugador activo tiene que atacar al mazo de monstruos 2 veces este turno. | — | 0
m/chub | Chub | 4/3/1 | Cada vez que el atacante saque 1 en una tirada de ataque, se cura 2 de vida. | 7¢ | 1
m/clotty | Clotty | 2/3/1 | — | 4¢ | 0
m/big-spider | Big Spider | 3/4/1 | Cuando muera, el jugador activo puede atacar al mazo de monstruos una vez más. | looteá 1 | 0
m/cod-worm | Cod Worm | 2/5/0 | — | 3¢ | 0
m/black-bony | Black Bony | 3/4/1 | Cuando muera, le hace 1 de daño al jugador que lo mató. | tirá y looteá esa cantidad | 0
m/boom-fly | Boom Fly | 1/4/1 | Cuando muera, hace 1 de daño a cada jugador. | 4¢ | 0
m/conjoined-fatty | Conjoined Fatty | 4/3/2 | — | looteá 2 | 0
m/carrion-queen | Carrion Queen | 3/4/1 | No recibe daño de combate con tiradas de ataque de 4 o 5. | +1 tesoro | 1
m/conquest | Conquest | 2/3/1 | Cuando muera, el jugador activo tiene que atacar una vez más. | 6¢ | 1
m/chest | Chest | evento | Tirá. 1-2: ganá 1¢. 3-4: ganá 3¢. 5-6: ganá 6¢. | — | 0
m/curse-of-amnesia | Curse of Amnesia | maldición | Al final de tu turno, descartá 2 cartas de loot. | — | 0
m/chest-2 | Chest | evento | Tirá. 1-2: looteá 1. 3-4: looteá 2. 5-6: looteá 3. | — | 0

### Almas bonus
s/soul-of-greed | Soul of Greed | El primer jugador que tenga 25¢ o más gana esta alma. (+1)
s/soul-of-gluttony | Soul of Gluttony | El primero con 10 o más cartas de loot en la mano. (+1)
s/soul-of-guppy | Soul of Guppy | El primero con 2 o más objetos de Guppy. (+1)
