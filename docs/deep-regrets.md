# Deep Regrets

Adaptación para Juntada de *Deep Regrets* (Tettix Games, 2024), juego base para **2 a 5 jugadores**. Sin modo solitario/cooperativo (Ocean Survey) ni expansiones (Lamentable Tentacles, Even Deeper Regrets). Uso privado: los textos de las cartas se copian, pero el arte lo dibujamos nosotros (SVG propios o tipografía); las imágenes del mod no se usan en la app.

Fuentes: reglamento oficial en PDF (*The Angler's Guide*), el mod de Tabletop Simulator (hojas de cartas, Port, The Briny Deep, Ocean Madness y las dos ayudas de jugador en PDF). Las imágenes se bajan con `node scripts/bajar-imagenes-deep-regrets.mjs "<TS_Save_N.json>"` a `deep-regrets-imagenes/` (fuera de git).

> Todo lo marcado con **?** no lo pude confirmar: hay que revisarlo antes de programarlo.

## En una línea

Una semana de pesca (6 días). Cada día tirás tus dados, elegís ir al **Mar** a pescar o al **Puerto** a vender, comprar y montar trofeos. Los peces malditos valen más cuanto más loco estás, y tu locura depende de cuántas cartas de **Regret** (remordimiento) tenés. Gana el que más puntos suma; el que junta el mayor valor de Regrets pierde un trofeo.

## Componentes (juego base)

| Componente | Cantidad | Notas |
|---|---|---|
| Peces | 117 | 39 por profundidad, en 3 cardúmenes de 13 por profundidad |
| Regrets | 60 | valores 0 ×10, 1 ×20, 2 ×20, 3 ×10. En la partida se usan **10 por jugador** (al azar); el resto vuelve a la caja |
| Dinks | 25 | capturas menores (no son peces) |
| Cañas (Rods) | 10 | |
| Reeles (Reels) | 10 | |
| Provisiones (Supplies) | 20 | |
| Dados de jugador | 3 por jugador | **4 caras: 1·1·2·3** (ver dados) |
| Dados de equipo (Tackle) | 24 | 9 celestes, 8 verdes, 7 naranjas (conteo del mod) |
| Dado Omen | 1 | rojo, 1·2·3·4 (Amulet of Agartha) |
| Por jugador | | 1 Can of Worms, 1 Lifeboat, contador de fishbucks (0 a 10), tablero con 3 lugares de montaje |
| Comunes | | Life Preserver (salvavidas), Fishcoin (moneda), marcador de día, ficha de primer jugador |

Las 5 cartas **Biggest Regret** (Curmudgeonly, Lonely, Neurotic, Sentimental, Unambitious) son de la expansión **Lamentable Tentacles** (lo dice su reglamento): quedan afuera. Los tableros de pescador (Fred, Bert, Alba, Isla, Hugo y sus reversos) son todos iguales: solo cambia el dibujo.

## Tablas

### Dados

| Dado | Caras | Cómo se consigue |
|---|---|---|
| Jugador (gris, del color de cada uno) | 1·1·2·3 | 3 al empezar |
| Equipo celeste | 0·0·1·2 | tienda de dados |
| Equipo verde | 1·1·2·3 | tienda de dados |
| Equipo naranja | 2·3·2·3 | tienda de dados; el sábado todos reciben uno |
| Omen (rojo) | 1·2·3·4 | Amulet of Agartha |

Corrección a lo que sabíamos: los dados **no son d6**, son de 4 caras (lo confirman la ayuda de jugador "Dice faces" y los valores del mod). Y el orden de fuerza es **celeste < verde < naranja** (el sábado se reparte naranja, y si no alcanzan, verde, y si no, celeste).

Los dados de equipo se sacan **al azar de la bolsa** (no se elige color). Cuando se gastan vuelven a la bolsa; los de jugador van a la reserva de gastados (*Spent*).

### Locura (Ocean Madness)

| Cartas de Regret | Justo | Maldito | Máx. dados frescos |
|---|---|---|---|
| 0 | +2 | −2 | 4 |
| 1–3 | +1 | −1 | 5 |
| 4–6 | +1 | 0 | 5 |
| 7–9 | 0 | +1 | 6 |
| 10–12 | −1 | +1 | 7 |
| 13+ | −2 | +2 | 8 · **descuento de puerto: cada tienda cuesta 1 $ menos** |

El valor modificado de un pez nunca baja de 0. La Lifeboat dada vuelta **no** cuenta como carta de Regret para la locura.

### Dificultad por tamaño y profundidad (lo que se deduce del dorso)

| Profundidad | Chico | Mediano | Grande | Justos : Malditos |
|---|---|---|---|---|
| I | 0–2 | 1–3 | 2–4 | 2 : 1 |
| II | 1–3 | 2–4 | 3–5 | 1 : 1 |
| III | 2–4 | 3–5 | 4+ | 1 : 3 |

El dorso de cada pez muestra su sombra, o sea su **tamaño**: es información pública aunque la carta esté boca abajo.

### Puerto

| Tienda | 1 $ | 3 $ | 5 $ |
|---|---|---|---|
| Cañas | 1 carta | mirás 3, te quedás 1 | mirás 5, te quedás 2 |
| Reeles | 1 carta | mirás 3, te quedás 1 | mirás 5, te quedás 2 |
| Provisiones | 1 carta | mirás 3, te quedás 2 | mirás 5, te quedás 3 |
| Dados | 1 dado | 2 dados | 3 dados |

Lo que no te quedás vuelve mezclado al mazo. Cada tienda se visita una vez por día. Máximo 10 fishbucks: lo que sobra se pierde.

### Semana

| Día | Efecto al empezar |
|---|---|
| Lunes | (primer día: se saltean Inicio y Declaración; todos arrancan en el Mar, profundidad I) |
| Martes | — |
| Miércoles | todos dan vuelta su Can of Worms boca arriba |
| Jueves | día de pago: todos +2 $ |
| Viernes | todos dan vuelta su Can of Worms boca arriba |
| Sábado | todos reciben un dado naranja (si no alcanzan para todos, verde; si no, celeste) |

Partida corta del reglamento (arrancar el martes): **no se ofrece**, siempre son 6 días.

### Montaje y penalidad

Tres lugares de trofeo: **×2, ×3, ×2**. El que tenga el mayor valor de Regrets al final descarta un pez montado: con **2 jugadores el de menor valor**, con **3 o más el de mayor valor** (calculado con locura y multiplicador). Si empatan varios en el mayor valor, todos descartan.

## Reglas

### Preparación

- Cada jugador: 3 dados de jugador, Can of Worms y Lifeboat boca arriba, 0 $, sin Regrets, en el **Mar, profundidad I**.
- Regrets: se mezclan los 60 y se toman 10 por jugador para el mazo; el resto no se usa.
- Mazos de cañas, reeles, provisiones y Dinks mezclados.
- Peces: se mezclan los 39 de cada profundidad y se arman **3 cardúmenes de 13** por profundidad (9 en total), boca abajo. Al lado, el cementerio de cada profundidad.
- Primer jugador: al azar (en la mesa es "el que tuvo el día más lamentable").

### Un día: 4 fases

1. **Inicio** (no el lunes): avanza el día, la ficha de primer jugador pasa a la izquierda, se descartan todos los peces revelados en el Mar y se aplica el efecto del día. Los barcos en el Mar suben una profundidad (si no están ya en la I).
2. **Refresco** (*Muster your courage*): cada uno tira todos sus dados gastados más los frescos que quiera, y elige cuáles quedan frescos hasta su máximo de dados (tabla de locura); el resto va a gastados. Después, **el salvavidas**: el que tiene la mayor suma de dados frescos (empate: el primero en orden de turno) se lo da a otro jugador a elección. El salvavidas se descarta para bajar 2 la dificultad de un pez o 2 $ el costo de una tienda.
3. **Declaración** (no el lunes): en orden, cada uno elige Mar o Puerto. El que estuvo en Puerto el día anterior y elige Mar vuelve a la profundidad I. Después cada uno equipa una caña y un reel (si tiene); quedan hasta la próxima declaración.
4. **Acción**: en orden, cada uno hace **una acción** o **pasa**. Antes de la acción (o antes de pasar) puede hacer **acciones libres** sin límite.
   - El que pasa queda afuera hasta el día siguiente (ni acciones ni acciones libres). Al pasar, y cada vez que su turno se saltea, recibe un **premio por pasar**: robar un Dink **o** descartar un Regret al azar.
   - Cuando todos menos uno pasaron, el último hace **2 turnos más** y el día termina, sin premio para él.

**Llegar a Puerto** (al declarar o al usar la Lifeboat): (1) vuelve a refrescar dados como en el Refresco, (2) da vuelta su Can of Worms boca arriba, (3) puede descartar un Regret (opcional).

### Acciones en el Mar

- **Pescar** (necesitás al menos un dado fresco):
  1. **Lanzar**: elegís un cardumen de tu profundidad **o más arriba**. El pez de arriba queda "en el anzuelo" y ya no podés cambiar de cardumen. Si está boca abajo, se revela.
  2. **Revelar**: si lo revelaste vos, se resuelven sus habilidades de revelar (ojo).
  3. **Pagar**: gastás dados que sumen **al menos** la dificultad (lo que sobra se pierde). Si no podés o no querés, gastás **un dado cualquiera y robás un Dink**; el pez queda revelado arriba del cardumen hasta el inicio del día siguiente.
  4. **Atrapar**: se resuelven sus habilidades de atrapar (anzuelo) y el pez va a tu mano, **secreto**.
  - Un pez sin dificultad impresa, o con dificultad reducida a 0, se atrapa sin gastar dados (salvo los que exigen una cantidad exacta de dados).
  - **Sobrepesca**: si atrapás el último pez de un cardumen, robás un Regret y ese cardumen ya no se puede pescar. Si el Mar queda vacío, el juego termina en el acto.
- **Abandonar el barco** (una vez por partida, si no pasaste): das vuelta tu Lifeboat y llegás a Puerto en el acto; por el resto del día solo hacés acciones de Puerto. Al final, la Lifeboat dada vuelta suma **10** a tu valor de Regrets.

Acciones libres en el Mar:
- **Tirar plomadas**: antes de pescar, gastás un dado cualquiera por cada profundidad que bajás. Te quedás ahí hasta el inicio del día siguiente (sube una).
- **Can of Worms**: antes de revelar, la das vuelta para espiar un pez y dejarlo arriba o abajo de su cardumen.
- **Comer** un pez de tu mano (habilidad de comer): se descarta; se puede en cualquier momento de la pesca.
- **Salvavidas**: −2 a la dificultad de un pez.
- **Dinks y objetos** que se usen en el Mar.

### Acciones en Puerto

- **Vender** peces de tu mano por su valor con locura. Por cada **maldito** vendido robás un Regret (el precio se calcula antes de robar).
- **Montar** hasta 3 peces en lugares vacíos. Nunca se desmontan ni se reemplazan (salvo Claw Hammer).
- **Comprar** en una tienda que no visitaste hoy, pagando 1, 3 o 5 $. Los dados comprados se tiran y van a frescos (lo que pase el máximo va a gastados).

Acciones libres en Puerto: Dinks y provisiones, comer peces, salvavidas (−2 $ a una tienda).

### Regrets

- **Robar**: del mazo, lo mirás en secreto y queda boca abajo frente a vos. Si el mazo se acaba, se mezcla el descarte y se roba de ahí; si también se acaba, le sacás uno al azar a otro jugador que elijas.
- **Descartar**: elegís cuál (salvo "al azar") y va al descarte.
- Si varios roban o descartan a la vez, se resuelve en orden de turno desde el primer jugador.
- La **cantidad** de cartas es pública y mueve la locura en el momento. El **valor** es secreto y solo cuenta al final.

### Fin y puntaje

El juego termina cuando todos pasan el sábado (o si el Mar se vacía).

1. Todos revelan su valor de Regrets (+10 si dieron vuelta la Lifeboat). El o los que tengan el mayor valor descartan un pez montado (ver penalidad).
2. Puntaje:
   - peces en la mano: valor con locura;
   - peces montados: valor con locura **y después** × multiplicador del lugar;
   - 1 punto por cada 2 fishbucks.
3. Desempate: menor valor de Regrets; después, menos cartas de Regret; si sigue, empatan.

Los peces "a la vista" (Colossal Squid, Gloom Orphan, Parasitic Larvae, Eversquid, Orca) puntúan normalmente como si estuvieran en la mano. Amulet of Agartha, Whispering Skull e Iron Coffin no tienen valor: no se venden ni puntúan (Iron Coffin no figura en el apéndice; se trata igual por decisión nuestra).

### Aclaraciones del apéndice

- **Anguilas, pulpos y el Kraken**: hay que gastar la cantidad de dados pedida aunque la dificultad baje a 0.
- **Amulet of Agartha**: al atraparlo tirás el dado Omen y va a frescos si tu máximo lo permite (si no, a gastados). Es un dado de jugador más. Si tenés que descartar el Amulet, descartás el dado Omen.
- **Colossal Squid / Gloom Orphan / Parasitic Larvae**: se pueden vender o montar; al hacerlo pierden la habilidad.
- **Deep Dealer / Tidal Trafficker / Profound Peddler**: después de resolverlos y descartarlos, el turno termina, sin gastar dados ni robar Dink.
- **Humpback Whale / Whale of Rocabarraigh**: si se revelan pescando, podés volver a pescar; si los revela un objeto o habilidad, seguís el turno.
- **The Plug**: tu turno termina al revelarlo. Desde ahí, al inicio del turno de cada jugador se descarta el pez de arriba del cardumen más arriba a la izquierda (de izquierda a derecha, después la profundidad siguiente). Si se vacían todos, termina el juego.
- **Sea Monkey**: si tenés menos Regrets que jugadores, elegís a quién se los das.
- **Tiburones**: descartar un pez chico no es parte del costo; se hace después de atraparlo y solo si tenés uno.
- **Whispering Skull**: te deja espiar un pez pero no ponerlo abajo como la Can of Worms.
- **Bone Wheel**: en vez de gastar el dado, se gira a un valor menor (los puntos que sobran quedan en el dado).
- **Cloche**: se usa en Puerto o en el Mar sin gastar acción; el pez montado ahí no se puede sacar.
- **Rod of the Dead**: elegís si disparar cada habilidad de revelar por separado. Si no disparás la de un pez sin dificultad impresa (por ejemplo Humpback Whale), se descarta y tu turno termina.

## Qué es público y qué es secreto

| Público (todos lo ven) | Secreto |
|---|---|
| Día, fase, orden, quién es primero y quién pasó | **Peces en la mano** de cada uno (solo se ve cuántos tiene) |
| Dónde está cada uno (Mar y profundidad, o Puerto) | **Valor de los Regrets** de cada uno (solo se ve cuántas cartas tiene) |
| Fishbucks, cantidad de Regrets, nivel de locura | Lo que espía cada uno (Can of Worms, Mermaid, Whispering Skull…) |
| Dados frescos y gastados (con su valor) | Las cartas que mira en la tienda antes de elegir |
| Cañas, reeles, provisiones y Dinks de cada uno (equipados o no), Can of Worms y Lifeboat (de qué lado) | |
| Peces montados y peces "a la vista" | |
| Quién tiene el salvavidas | |
| Cardúmenes: cantidad, peces revelados y **tamaño** del de arriba boca abajo | |
| Cementerios (peces descartados), tamaño de los mazos | |

Al final se muestra todo.

Ninguna vibración ni anuncio depende de un dato secreto (por ejemplo, "robaste un Regret de 3").

## Cómo se adapta a la app

- **El anfitrión** tiene el estado completo; cada celu recibe su vista. Las acciones llevan `ti` (contador de turno) y la app rechaza las viejas.
- **El azar** (dados, moneda, mazos, robos al azar) lo resuelve el anfitrión.
- **Pesca paso a paso**: lanzar → (revelar y resolver) → pagar o Dink → atrapar. Entre pasos, el jugador puede usar acciones libres (comer, Dinks, provisiones, salvavidas). El turno avanza cuando termina la pesca.
- **Decisiones de otros jugadores en medio de un turno** (elegir a quién darle un pez, aceptar la oferta del Iron Coffin, elegir qué Regret descartar, elegir qué pez chico descartar): la partida espera a esa persona y la barra de arriba dice a quién se espera.
- **Refresco**: cada uno elige sus dados frescos en paralelo; el día sigue cuando están todos.
- **Regrets**: la app muestra tus cartas con su valor (solo a vos) y el contador de locura de todos.
- Sin reloj: no hay plazos.
- Sin entrar a mitad de partida (`lateJoin` no).

## Preguntas abiertas

Ninguna. Resueltas (Lowis, 2026-12-02):

- Sin partida corta.
- Cañas, reeles, provisiones y Dinks son públicos.
- Si se acaba el mazo de Regrets se mezcla el descarte.
- Diving Lantern es una provisión normal.
- Selkie y Midas Devil, cruz: **cada uno de los otros jugadores gana 1 $** (no hay aclaración oficial; Sea Bishop usa el mismo formato con "2$").
- Iron Coffin: como Amulet of Agartha y Whispering Skull, no se vende, no tiene valor y no puntúa.

El reglamento usado es la última versión (PDF del 27/5/2025, el mismo que publica Tabletopia como "reglas actualizadas").

### Interpretaciones de la implementación

Cosas que el reglamento no dice del todo y que la app resolvió así (se pueden cambiar):

- **Refresco:** elegís qué dados frescos volver a tirar (los gastados se tiran todos) y, si pasás tu máximo, cuáles quedan frescos. Con 2 jugadores el salvavidas va solo al otro.
- **Acciones libres** (comer, Dinks, provisiones, reeles, salvavidas, Skull, Cloche, Iron Coffin) solo en tu turno.
- **"Si no lo atrapás"** (Scrat, Skitterfin, Northern Stargazer, Brittle Lung) vale solo para el que lo reveló al lanzar y lo soltó con un Dink.
- **Eventos revelados por un objeto** (Deep Dealer y compañía, revelados con Heart of the Fathoms, Diving Lantern, etc.): se resuelven y se descartan, pero tu turno sigue. Al lanzar, terminan el turno.
- **Revelar con objetos o habilidades** dispara las habilidades "al revelar" para quien revela. The Mollusk revela el pez de arriba de cada cardumen de su columna.
- **Espiar** siempre mira el pez de arriba de un cardumen (salvo Lanternfish y Anglerfish, que miran el de abajo).
- **Flip your Can of Worms** = queda boca arriba (se puede volver a usar).
- **Bone Wheel:** el dado más alto que pagaste queda fresco con la cara más alta que no supere lo que sobró.
- **The Plug** descarta al empezar el turno de cada jugador que no pasó (también en los 2 turnos finales).
- **Sábado:** el dado de equipo va a gastados y se tira en el Refresco.
- **Parasitic Larvae / Gloom Orphan:** +1 Regret por cada vez que robás (no por carta).
- **Iron Coffin:** acción libre; el otro acepta o rechaza; si acepta, refresca un dado.
- **Dorso:** como en el juego físico, los eventos no se distinguen boca abajo: su dorso muestra una sombra de pez (los mercaderes, mediana; las ballenas y El Tapón, grande). Recién se sabe que es un evento al revelarlo.
- **Nombres:** las cartas usan nombres en castellano (`names.ts`). Al mantener apretada una carta se ve también el nombre original.
- **Tirar los dados:** en cada Refresco (al empezar el día y al llegar al Puerto) cada jugador toca "Tirar" en su celu; la tirada la hace el anfitrión, pero no avanza hasta que cada uno tira.
- **Avisos:** cada cosa pública que pasa aparece arriba como aviso, con la carta y el motivo ("Por Lubina negra", "Por vender un pez maldito"). Lo secreto (lo que espiás, tus remordimientos) nunca va en un aviso. Los que te nombran y tienen que ver con tus remordimientos se quedan hasta que los tocás; los demás se van solos. Un toque siempre pasa al siguiente. Lo que hiciste vos se dice con voseo ("Soltás…", "Robás…").
- **Lo que robás:** cuando robás un remordimiento, un cachivache o un objeto sin elegirlo, solo tu celu lo muestra en grande, como cuando mirás la carta. Se guarda en tu mano con un toque.
- **Moneda:** la tira el jugador con un toque (ve antes qué pasa con cara y con cruz). El resultado le aparece en grande hasta que lo toca; los demás lo ven en un aviso chico.
- **Sin sonidos:** Deep Regrets no hace ruido; solo vibra.
- **Pescadores:** al empezar, a cada uno le toca uno al azar (Alba, Balb, Berp, Bert, Eela, Fred, Frod, Hogu, Hugo o Isla), sin repetir y sin elegir. Solo cambia el dibujo del tablero.
- **Arte:** las cartas, los dorsos y los tableros usan el arte original (public/dr, en webp). El dorso de un pez muestra la sombra de su tamaño y nunca dice qué pez es.
- **Pantalla:** cada uno juega desde su celu, en una página con scroll como Board Game Arena. Arriba queda fija una barra con el día, qué pasa y las acciones de tu turno. Lo que hay que resolver ya (tirar, responder, la moneda, pagar el pez, bajar, el Ataúd) aparece en una capa encima de todo, que se puede achicar con "Ver la mesa". Bajando: los jugadores (una fila cada uno; tocando, su bote), el Mar y el Puerto en pestañas con el arte original (cardúmenes, barcos, día, mazos, bolsa y tiendas), la tabla de locura con la ficha de cada uno, tu tablero de pescador, tu mano (lata, bote, peces y objetos) y tus remordimientos aparte. El reglamento se abre con el botón ?, solo cuando se busca. Mantener apretada una carta la abre nítida (720 px) con lo que dice en castellano.
- **Ayuda:** el botón "?" abre el tutorial y el reglamento completo (`manual.tsx`), escrito con nuestras palabras siguiendo el manual del juego.
- **Pagar arrastrando:** con un pez en el anzuelo, arrastrás los dados hasta la carta (o los tocás). Tocar un dado que está sobre la carta lo devuelve.
- **Mesa:** si un celu o tablet de la sala es la mesa, muestra el Mar y el Puerto originales con los cardúmenes, los barcos, el día, los mazos, lo que cada uno tiene a la vista y los avisos. No muestra nada secreto (hay un test).
- **Desempate:** la pantalla final ordena por puntos, después menor valor de Regrets y después menos cartas; los puntos de la noche usan solo el puntaje.

## Catálogo de cartas

Transcripción de las imágenes del mod. El texto de las habilidades está tal cual (en inglés); la app lo va a mostrar en castellano.

Notación de íconos:

| Ícono | Significa |
|---|---|
| **PERSIST** | habilidad persistente (vale mientras está revelado) |
| **REVEAL** (ojo) | al revelar |
| **CATCH** (anzuelo) | al atrapar |
| **EAT** (boca) | al comer (descartándolo de la mano) |
| `R` / `2R` | robar 1 / 2 Regrets |
| `✗R` / `2✗R` | descartar 1 / 2 Regrets (a elección); "Random" = al azar |
| `▲` | incrementar un dado (girarlo a su siguiente valor, sin pasar el máximo de sus caras) |
| `⟲` | refrescar un dado (tomar uno, de frescos o gastados, tirarlo y ponerlo en frescos si el máximo lo permite) |
| `$` | fishbucks |
| Flip coin — heads / tails | tirar la Fishcoin: cara / cruz |
| (👁:N) | la dificultad baja a N este turno al revelarlo (Fugu, Porcupine Fish, Mermer) |
| D — | sin dificultad impresa |
| V — | sin valor (no se vende ni puntúa) |

Los peces malditos tienen además en la carta el ícono de "robar Regret al venderlo" (vale para todos los malditos).

Tipos sin tamaño (Tidal Trafficker, Deep Dealer, Profound Peddler, Humpback Whale, Whale of Rocabarraigh, The Plug) son eventos: se resuelven y se descartan (The Plug queda en la mesa).

`#` = profundidad y posición en la hoja del mod (por ejemplo I-07 = hoja 11016, carta 07).

### Profundidad I (39 cartas)

| # | Nombre | Tamaño | Tipo | V | D | Habilidades (texto de la carta) |
|---|---|---|---|---|---|---|
| I-00 | Hammerhead Shark | Grande | Justo | 5 | 3 | CATCH: Discard one small Fish. EAT: 2▲ · "They see above and below at the same time." |
| I-01 | Barracuda | Mediano | Justo | 4 | 3 | EAT: ▲ + 2✗R Random |
| I-02 | Sheepshead | Mediano | Justo | 2 | 1 | EAT: ▲ + ✗R |
| I-04 | Sockeye Salmon | Mediano | Justo | 1 | 1 | EAT: ▲ OR ✗R Random |
| I-05 | Halley's Folly | Grande | Maldito | 4 | 4 | REVEAL: All players R. EAT: 2⟲ + 2R |
| I-06 | Eyefish | Chico | Maldito | 0 | 1 | CATCH: R + Peek at one Fish. EAT: 2⟲ + 2R |
| I-07 | Tiger Shark | Grande | Justo | 5 (mod: 3) | 3 | CATCH: Discard one small Fish. EAT: 2▲ |
| I-08 | Whiptail Stingray | Mediano | Justo | 4 | 3 | REVEAL: Reroll one of your fresh dice. EAT: 2▲ + ✗R |
| I-09 | Striped Marlin | Grande | Justo | 5 | 4 | REVEAL: ✗R. EAT: 2▲ + ✗R |
| I-10 | Goliath Grouper | Grande | Justo | 4 | 2 | EAT: 2▲ + ✗R |
| I-11 | Ghoul Ray | Mediano | Maldito | 2 | 2 | CATCH: R. EAT: 2⟲ + 2R |
| I-12 | Triggerfish | Chico | Justo | 1 | 1 | EAT: ▲ OR ✗R Random |
| I-13 | Coelacanth | Grande | Justo | 4 | 2 | EAT: 2▲ + ✗R Random |
| I-14 | Man O' War | Chico | Justo | 1 | — | REVEAL: Give this to another player of your choice. |
| I-16 | Scrat | Mediano | Maldito | 3 | 3 | REVEAL: If you don't catch Scrat, give it to the player on your right. EAT: 2⟲ + 2R |
| I-17 | Osteofish | Chico | Maldito | 0 | 0 | CATCH: R |
| I-18 | Parasitic Larvae | Grande | Maldito | 1 | — | REVEAL: Catch automatically. Display face up in front of you. Any time you would draw Regret cards, draw one more. |
| I-19 | Filefish | Chico | Justo | 1 | 1 | EAT: ▲ OR ✗R Random |
| I-20 | Flounder | Chico | Justo | 2 | 2 | EAT: ▲ OR ✗R Random |
| I-22 | Sunfish | Grande | Justo | 4 | 2 | REVEAL: All players at Sea ✗R |
| I-23 | Swordfish | Grande | Justo | 5 | 4 | CATCH: ✗R. EAT: 2▲ + ✗R |
| I-24 | Tidal Trafficker | — | — | — | — | REVEAL: R + Take the top card of the Supplies deck. Discard Tidal Trafficker. |
| I-25 | Misery Stalker | Grande | Maldito | 2 | — | REVEAL: Give this to the player with the most Regret cards. If tied, discard Misery Stalker. |
| I-26 | Day Octopus | Mediano | Justo | 3 | 2 | PERSIST: Must be caught with exactly one die. EAT: ▲ + ✗R |
| I-27 | Geist | Chico | Maldito | 0 | 0 | CATCH: R. EAT: ⟲ + R |
| I-29 | Mahi-Mahi | Mediano | Justo | 2 | 1 | EAT: 2▲ + 2✗R Random |
| I-30 | Cutthroat Trout | Chico | Justo | 1 | 1 | EAT: ▲ OR ✗R Random |
| I-31 | Black Seabass | Mediano | Justo | 2 | 1 | EAT: ▲ + ✗R |
| I-32 | Payara | Mediano | Justo | 3 | 2 | EAT: 2▲ + ✗R Random |
| I-34 | Foot | Chico | Maldito | 0 | 0 | REVEAL: All players R. EAT: ⟲ + R |
| I-35 | Tumorous Fish | Mediano | Maldito | 2 | 2 | CATCH: R. EAT: 2⟲ + 2R |
| I-36 | Pram | Mediano | Maldito | 0 | 1 | REVEAL: All players R |
| I-37 | Cax | Grande | Maldito | 3 | 3 | REVEAL: All other players R. EAT: 2⟲ + 2R |
| I-39 | Fugu | Chico | Justo | 3 | 3 (junto: 👁:2) | REVEAL: Difficulty is 2 for this turn only. EAT: Flip coin — heads: 3✗R; tails: 1R |
| I-40 | Flying Gurnard | Chico | Justo | 1 | 1 | EAT: ▲ OR ✗R Random |
| I-41 | Black Scabbardfish | Mediano | Justo | 3 | 2 | EAT: ▲ + ✗R |
| I-42 | Lionfish | Chico | Justo | 1 | 1 | REVEAL: Reroll one of your fresh dice. EAT: ▲ + ✗R |
| I-43 | Corpse | Mediano | Maldito | 1 | 2 | REVEAL: All players R. EAT: 2⟲ + 3R |
| I-44 | Manta Ray | Grande | Justo | 4 | 3 | REVEAL: All players at Sea ✗R |

### Profundidad II (39 cartas)

| # | Nombre | Tamaño | Tipo | V | D | Habilidades (texto de la carta) |
|---|---|---|---|---|---|---|
| II-00 | Porcupine Fish | Chico | Justo | 4 | 4 (👁:2) | REVEAL: Difficulty is 2 for this turn only. EAT: Flip coin — heads: 4✗R; tails: 2R |
| II-01 | Bubo | Mediano | Maldito | 3 | 3 | REVEAL: All players R. EAT: ⟲ + R |
| II-02 | Whispering Skull | Chico | Maldito | — | 2 | CATCH: 2R. Display face-up in front of you. Once per turn you may peek at a Fish of your choice. |
| II-03 | Sub Matriarch | Grande | Maldito | 6 | 2 | PERSIST: Sub Matriarch costs 1 difficulty more to catch for each Fish you have in your hand. |
| II-05 | Mermaid | Mediano | Maldito | 4 | 4 | CATCH: R + Peek at two Fish. EAT: 2⟲ + R + Peek at two Fish. |
| II-06 | Spider Crab | Mediano | Justo | 4 | 3 | EAT: 2▲ + 2✗R |
| II-07 | Siren | Mediano | Maldito | 5 | 3 | REVEAL: All players at Sea may choose to R and move their boat to Depth II. |
| II-08 | Amulet of Agartha | Chico | Maldito | — | 3 | CATCH: 3R. Display face up in front of you. Take the Omen Die and treat it as one of your player dice. |
| II-10 | Iron Coffin | Mediano | Maldito | — | 0 | CATCH: 2R. Display face up in front of you. At any time, you may offer up to two of your Regret cards to another player. If they accept, they may ⟲. |
| II-11 | Lamprey | Chico | Justo | 2 | 1 | REVEAL: Reveal a large Fish from your hand to catch this automatically. EAT: 2▲ |
| II-12 | Frilled Shark | Mediano | Justo | 4 | 2 | CATCH: Discard one small Fish. EAT: 2▲ |
| II-13 | Remora | Chico | Justo | 2 | 1 | REVEAL: Reveal a shark from your hand to catch this automatically. EAT: 2▲ |
| II-14 | Colossal Squid | Grande | Justo | 3 | — | REVEAL: Catch automatically. Display face up in front of you. You can only fish in the column where you caught this. |
| II-15 | Rotfish | Chico | Maldito | 3 | 2 | CATCH: R + Flip your Can of Worms. EAT: ⟲ + R + Flip your Can of Worms. |
| II-16 | Northern Stargazer | Chico | Justo | 3 | 2 | REVEAL: If you don't catch Northern Stargazer, shuffle it into this Shoal. |
| II-17 | Humpback Whale | — | — | — | — | REVEAL: All players 2✗R + ▲. Discard Humpback Whale. This does not count as an action. |
| II-18 | Selkie | Grande | Maldito | 6 | 5 | CATCH: Flip coin — heads: 3$; tails: All other players $ (= 1 $ a cada uno) |
| II-19 | Stye Eel | Chico | Maldito | 3 | 3 | PERSIST: Must be caught with exactly one die. CATCH: R + Peek at one Fish. EAT: R + Peek at two Fish. |
| II-20 | Green Moray | Mediano | Justo | 3 | 2 | PERSIST: Must be caught with exactly one die. EAT: 2▲ |
| II-21 | Orca | Grande | Justo | 0 | 3 | CATCH: Display face-up in front of you. All Foul Fish cost 1 difficulty less to catch. |
| II-24 | Box Jellyfish | Mediano | Justo | 3 | 2 | REVEAL: Reroll one of your fresh dice. |
| II-25 | Giant Octopus | Grande | Justo | 6 | 4 | PERSIST: Must be caught with exactly two dice. EAT: 3▲ + ✗R |
| II-26 | Halibut | Mediano | Justo | 3 | 2 | EAT: 2▲ + 2✗R |
| II-27 | Dunkleosteus | Grande | Maldito | 6 | 5 | CATCH: R + Discard the top Fish of all Shoals. |
| II-29 | Bluefin Tuna | Grande | Justo | 5 | 3 | CATCH: All players ✗R. EAT: 3▲ + 2✗R |
| II-30 | Bathyphysa Conifera | Chico | Justo | 2 | — | REVEAL: Give this to another player of your choice. |
| II-31 | Monkfish | Mediano | Justo | 4 | 3 | EAT: 2▲ + 2✗R |
| II-32 | Midas Devil | Chico | Maldito | 3 | 3 | CATCH: Flip coin — heads: 3$; tails: All other players $ (= 1 $ a cada uno) |
| II-33 | Bowel Angel | Mediano | Maldito | 5 | 4 | REVEAL: All players R. EAT: 2⟲ + 3R |
| II-34 | Sarcastic Fringehead | Chico | Justo | 3 | 2 | EAT: 2▲ |
| II-35 | Fried Egg Jellyfish | Chico | Justo | 2 | 1 | REVEAL: Reroll one of your fresh dice. |
| II-36 | The Mollusk | Mediano | Maldito | 4 | 3 | REVEAL: Reveal all Fish in this column. EAT: 10R + 8✗R |
| II-37 | Brittle Lung | Grande | Maldito | 7 | 5 | REVEAL: R + Must be caught with exactly three dice. If you don't catch Brittle Lung, discard it. |
| II-38 | Stoor Worm | Grande | Maldito | 7 | 5 | CATCH: Discard an item. All other players R. |
| II-39 | Great White Shark | Grande | Justo | 6 | 4 | REVEAL: All players discard one small Fish. |
| II-41 | Cruachan Spawn | Grande | Maldito | 5 | 4 | CATCH: Flip coin — heads: All other players 2R; tails: 4R |
| II-42 | Sea Monkey | Mediano | Maldito | 5 | 4 | CATCH: Flip coin — heads: Give one of your Regrets to each player; tails: Each player gives one of their Regrets to you. |
| II-43 | Deep Dealer | — | — | — | — | REVEAL: 2R + Take the top two cards of the Supplies deck. Discard Deep Dealer. |
| II-44 | Grief Lurker | Grande | Maldito | 3 | — | REVEAL: Give this to the player with the most Regret cards. If tied, discard Grief Lurker. |

### Profundidad III (39 cartas)

| # | Nombre | Tamaño | Tipo | V | D | Habilidades (texto de la carta) |
|---|---|---|---|---|---|---|
| III-02 | No Face | Mediano | Maldito | 5 | 3 | PERSIST: Reveal Two Face from your hand to catch this automatically. CATCH: 2R |
| III-03 | Bride of the Sea | Mediano | Maldito | 6 | 4 | CATCH: Flip coin — heads: All players 2✗R; tails: All players 2R |
| III-04 | Lanternfish | Chico | Justo | 4 | 3 | REVEAL: Peek at the Fish under this one. EAT: 2▲ |
| III-05 | Barreleye | Chico | Justo | 3 | 2 | REVEAL: Peek at the Fish at Depth II in this column. EAT: 2▲ |
| III-06 | Profound Peddler | — | — | — | — | REVEAL: 3R + Take the top three cards of the Supplies deck. Discard Profound Peddler. |
| III-07 | Giant Isopod | Grande | Justo | 6 | 6 | PERSIST: You may discard a large Fish to catch this for free. |
| III-08 | Mermer | Chico | Maldito | 6 | 5 (👁:3) | REVEAL: Difficulty is 3 for this turn only. EAT: Flip coin — heads: 5✗R; tails: 4R |
| III-09 | Trauma Leech | Grande | Maldito | 4 | — | REVEAL: Give this to the player with the most Regret cards. If tied, discard Trauma Leech. |
| III-10 | Deepworm | Chico | Maldito | 5 | 3 | CATCH: R + Flip your Can of Worms. EAT: 2⟲ + 2R |
| III-11 | Gloom Orphan | Grande | Maldito | 5 | — | REVEAL: Catch automatically. Display face-up in front of you. Any time you draw Regret cards, draw one more. You can only fish in the column where you caught this. |
| III-12 | Abyssal Colony | Chico | Maldito | 3 | — | REVEAL: Give this to another player of your choice. |
| III-13 | Slitmouth | Chico | Maldito | 5 | 4 | CATCH: 2R + ▲. EAT: 2⟲ + 2R |
| III-14 | Aphotic Asp | Chico | Maldito | 5 | 3 | CATCH: R. EAT: 2⟲ + 2R |
| III-15 | Two Face | Mediano | Maldito | 5 | 3 | PERSIST: Reveal No Face from your hand to catch this automatically. CATCH: 2R |
| III-16 | Goblin Shark | Mediano | Justo | 6 | 4 | CATCH: Discard one small Fish. |
| III-17 | Kraken | Grande | Maldito | 9 | 7 | PERSIST: Must be caught with exactly three dice. REVEAL: 3R + All other players R |
| III-18 | Rocabarraigh Denizen | Grande | Maldito | 8 | 6 | CATCH: 2R + All other players R |
| III-19 | Varicolla | Chico | Maldito | 5 | 4 | CATCH: 2R + ⟲. EAT: 2⟲ + 2R |
| III-20 | Sea Bishop | Mediano | Maldito | 6 | 4 | CATCH: Flip coin — heads: 4$; tails: All other players 2$ |
| III-22 | Pustor | Chico | Maldito | 5 | 3 | CATCH: Flip coin — heads: All other players R; tails: 3R |
| III-23 | Treasure Chest | Grande | Justo | — | 5 | CATCH: 3✗R + 8$ + Take the top three cards of the Supply deck. Discard Treasure Chest. |
| III-24 | Whale of Rocabarraigh | — | — | — | — | REVEAL: All players 2R + discard one item. Discard Whale of Rocabarraigh. This does not count as an action. |
| III-27 | Hagfish | Chico | Justo | 3 | 2 | PERSIST: Must be caught with exactly one die. EAT: 2▲ |
| III-28 | Gulper Eel | Mediano | Justo | 6 | 4 | PERSIST: Must be caught with exactly two dice. |
| III-29 | Hollow Earth Infant | Grande | Maldito | 9 | 8 | REVEAL: 3R + All other players R. CATCH: Discard the top three Fish of every Shoal. |
| III-30 | Kelpie | Grande | Maldito | 8 | 6 | REVEAL: All players at Sea R |
| III-31 | Mass of Eyes | Grande | Maldito | 7 | 4 | REVEAL: 3R + Peek at three Fish. EAT: 3R + 2⟲ + Peek at three Fish. |
| III-32 | Anglerfish | Chico | Justo | 4 | 3 | CATCH: Peek at the Fish under this one. You may choose to reveal it. EAT: 2▲ |
| III-33 | Skitterfin | Chico | Maldito | 5 | 4 | REVEAL: If you don't catch Skitterfin, give it to the player on your left. EAT: 2⟲ + 2R |
| III-34 | Oarfish | Mediano | Justo | 6 | 5 | REVEAL: All players ✗R |
| III-35 | Magnapinna Squid | Grande | Justo | 7 | 6 | (sin habilidades) |
| III-36 | Benthic Slug | Chico | Maldito | 4 | 2 | CATCH: R + Flip your Can of Worms. EAT: 2⟲ + 2R |
| III-38 | Eversquid | Mediano | Maldito | 2 | 4 | CATCH: 2R. Display face-up in front of you. All Fair Fish cost 1 difficulty less to catch. |
| III-39 | Bathyal Queen | Mediano | Maldito | 7 | 5 | CATCH: 2R + Reveal any number of Fish in any order. |
| III-41 | Phantom Jellyfish | Grande | Justo | 6 | 4 | REVEAL: Reroll one of your fresh dice. |
| III-42 | The Plug | — | — | — | — | Display this face up on the table. At the start of every player's turn, discard the top-leftmost Fish in the Sea. |
| III-43 | Abyssal Star | Mediano | Maldito | 6 | 3 | CATCH: 2R + Peek at one row or column. |
| III-44 | Human | Mediano | Maldito | 6 | 4 | REVEAL: All players R. EAT: 3⟲ + 3R |
| III-W (hoja 11021, una sola carta) | Writhing Mass | Mediano | Maldito | 7 | 5 | REVEAL: Reroll one of your fresh dice. All players R |

### Cañas (Rods, 10)

| # | Nombre | Texto |
|---|---|---|
| ROD-00 | Rod of the Infinite | When you cast, you may discard a Dink to peek at the top three Fish of the Shoal and place them back in any order, before revealing the top Fish. |
| ROD-01 | Wood and Brass Rod | Middling Fish cost 1 less to catch. |
| ROD-02 | Narwhal Rod | All Fish cost 1 less to catch. |
| ROD-03 | Rod of the Dead | Ignore reveal abilities on Fish you reveal. |
| ROD-04 | Rod of Fortune | Fair Fish cost 1 less to catch. |
| ROD-05 | Rod of Manchineel | Foul Fish cost 1 less to catch. |
| ROD-06 | Lucky Pole | Your first Fish each Day costs 2 less to catch. |
| ROD-07 | Split Bamboo Pole | Small Fish cost 1 less to catch. |
| ROD-08 | Rod of the Deep | When you cast, peek at the top two Fish of the Shoal and place them back in any order. Reveal the top Fish. |
| ROD-09 | Trolling Rod | Large Fish cost 1 less to catch. |

### Reeles (Reels, 10)

| # | Nombre | Texto |
|---|---|---|
| REEL-00 | Wood and Brass Reel | Once per day, you may reroll up to two of your Fresh dice. |
| REEL-01 | Abyssal Reel | Once per day, you may set any three Fresh dice to their highest Value. |
| REEL-02 | Stop-Latch | Once per day, you may set any one Fresh die to its highest Value. |
| REEL-03 | Reel of the Deep | Once per day, if you are at Sea, you may place your boat at Depth II. |
| REEL-04 | Reel of the Infinite | Once per day, if you are at Sea, you may move your Boat down one Depth. |
| REEL-05 | Reel of Fortune | Once per day, you may reroll all your Fresh dice until they each have a Value greater than one. |
| REEL-06 | Centerpin Reel | When you would draw a Dink card, draw three instead. |
| REEL-07 | Manifold Reel | Once per day, you may set any two Fresh dice to their highest Value. |
| REEL-08 | Bone Wheel | Retain unspent points on dice. |
| REEL-09 | Solid Brass Reel | Once per day, you may reroll any number of your Fresh dice. |

### Provisiones (Supplies, 20) — se usan descartándolas, salvo Cloche

| # | Nombre | Texto |
|---|---|---|
| SUP-00 | Scotch Egg | ⟲ (refresh one die) |
| SUP-01 | Curious Spyglass | Peek at one column. |
| SUP-02 | Bucket of Chum | 3R + Reduce a Fish Difficulty to 0. |
| SUP-03 | Cask Ale | 2✗R |
| SUP-04 | Absinthe | 5✗R Random. |
| SUP-05 | Jar of Leeches | Reduce a Fish difficulty by 4. |
| SUP-06 | Mermaid Eyes | Peek at two Fish. |
| SUP-07 | Claw Hammer | Use only at Port. Return all of your mounted Fish to your hand. |
| SUP-08 | Book of the Deep | R + Peek at one row. |
| SUP-09 | Halley's Diving Bell | Move your Boat down one Depth. |
| SUP-10 | Restless Stone | 2R + 3⟲ |
| SUP-11 | Diving Lantern | (la esquina dice "$1" en vez de ITEM: es una provisión normal) · Reveal one column in any order. |
| SUP-12 | Moonshine | 4✗R Random. |
| SUP-13 | Cloche | (badge x2, no es descartable) You may mount a small Fish on this card. At the end of the game, if you have the highest Regret Value, discard it. Otherwise, double its Value. |
| SUP-14 | Black Tea | ✗R |
| SUP-15 | Cullen Skink | 2⟲ |
| SUP-16 | Bag of Maggots | Reduce a Fish Difficulty by 2. |
| SUP-17 | Heart of the Fathoms | Reveal all Fish in any order. |
| SUP-18 | Sea Monkey's Paw | R + 2⟲ |
| SUP-19 | Barbadian Dark Rum | 3✗R |

### Dinks (25) — se usan descartándolos

| # | Nombre | Texto |
|---|---|---|
| DINK-00 | Message in a Bottle | ✗R |
| DINK-01 | Moon Jellyfish | Reduce a Fish Difficulty by 1. |
| DINK-02 | Whitebait | Reduce a Fish Difficulty by 1. |
| DINK-03 | Doll Head | Reduce a Shop cost by 1$. |
| DINK-04 | Locket | Reduce a Shop cost by 1$. |
| DINK-05 | Scad | Reduce a Fish Difficulty by 1. |
| DINK-06 | Tire | Reduce a Shop cost by 1$. |
| DINK-07 | Fish Head | Reduce a Fish Difficulty by 1. |
| DINK-08 | Pinfish | Reduce a Fish Difficulty by 1. |
| DINK-09 | Old Boot | No effect, but act like you got something good. |
| DINK-10 | Toe | Reduce a Fish Difficulty by 1. |
| DINK-11 | Clump of Seaweed | No effect, but hang in there. You'll be okay. |
| DINK-12 | Syringe | 2R |
| DINK-13 | Ballyhoo | Reduce a Fish Difficulty by 1. |
| DINK-14 | Shrimp | Reduce a Fish Difficulty by 1. |
| DINK-15 | Ear | Reduce a Fish Difficulty by 1 OR Reduce a Shop cost by 1$. |
| DINK-16 | Pearl | Reduce a Shop cost by 2$. |
| DINK-17 | Sea Glass | ✗R |
| DINK-18 | Pocket Watch | Reduce a Shop cost by 1$. |
| DINK-19 | Wallet | Reduce a Shop cost by 1$. |
| DINK-20 | Crab | Reduce a Fish Difficulty by 2. |
| DINK-21 | Eel | Reduce a Fish Difficulty by 2. |
| DINK-22 | Finger | Reduce a Fish Difficulty by 1. |
| DINK-23 | Bearer Bond | Reduce a Shop cost by 2$. |
| DINK-24 | Odd Ring | 2R |

### Cartas fijas de cada jugador

| Nombre | Texto |
|---|---|
| Can of Worms | Flip: Peek at one Fish, put it back on the top or bottom of the Shoal. |
| Lifeboat | Flip: Make Port from Sea. |

### Regrets

Cada carta física tiene una frase distinta; el mod trae una sola imagen por valor, así que en la app van con el nombre del valor:

| Valor | Nombre | Copias |
|---|---|---|
| 0 | Trivial Regret | 10 |
| 1 | Nagging Regret | 20 |
| 2 | Heavy Regret | 20 |
| 3 | Deep Regret | 10 |

### Diferencias con el mod

- **I-07 Tiger Shark**: el JSON del mod dice valor 3; la carta dice **5**. Va 5.
- **Writhing Mass** está en un mazo aparte de una sola carta (hoja 11021) pero es del juego base: con ella la profundidad III llega a 39.
