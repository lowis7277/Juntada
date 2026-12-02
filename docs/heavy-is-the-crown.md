# Heavy is the Crown — diseño

Juego de 4 a 8 jugadores: intriga en la corte, oro, traiciones y una corona que pesa. Medieval con humor, algo de fantasía y algunos toques serios.

Este documento es la fuente de verdad del juego. Si cambia una regla o una carta, se cambia acá primero.

## Cómo se gana

- Uno arranca con **1000 de oro** y es el **rey**. El resto arranca con **600** y son **nobles**. La app reparte al azar.
- El rey es siempre el que más oro tiene. Al terminar la **ronda 4**, gana el rey.
- Los puntos de la noche (3, 2 y 1) se reparten según el oro final.

## El oro

- Es **público**: siempre se ve cuánto tiene cada uno.
- Hay un **banco** con oro infinito. Algunas cartas sacan oro del banco y otras lo tiran ahí.
- **Mínimo 0:** con 0 seguís jugando. Si te sacan más de lo que tenés, perdés lo que haya.
- **Máximo 2000:** lo que te sobre va al banco.

## Una ronda

Son **4 rondas**. La primera va en sentido horario y después se alterna. Cada ronda tiene cuatro partes:

1. **Sellos:** cada noble elige en secreto su sello para la ronda (ver Sellos).
2. **Turnos:** empieza siempre el rey y después cada noble, en el sentido de la ronda.
3. **Negociación:** 2 minutos.
4. **Acusación y cobro de los sellos.**

### Turnos

- **Rey:** 3 jugadas por turno. **Noble:** 2 jugadas.
- Cada jugada es **jugar una carta** o **descartar una carta sin efecto**. Las cartas que no se pueden jugar en ese momento (por ejemplo, Traición en la ronda 1) solo se pueden descartar.
- **Al final de tu turno volvés a tener 8 cartas:** si te faltan robás, y si te sobran descartás las que elijas.
- Cada uno juega solo cartas de su mazo: **las cartas del rey y las de los nobles nunca se cruzan**. Si se acaba un mazo, se mezcla su descarte.

### Reacciones

Algunas cartas se juegan **fuera de turno**. Cuando alguien te juega algo encima, la app te avisa y tenés **10 segundos** para responder. Las reacciones no cuentan como jugada, y al terminar el turno del que jugaba volvés a tener 8.

### Negociación

Dura **2 minutos**, o menos si todos tocan "Listo". Desde la app se puede:

- **Pasar oro** a cualquier jugador, rey incluido. Cada jugador puede **dar como máximo 400** por negociación.
- **Intercambiar cartas** entre nobles, siempre parejo: das 1 y recibís 1, das 2 y recibís 2. El otro tiene que aceptar.

Las promesas y los juramentos se hacen de palabra: nada obliga a cumplirlos.

## Sellos

La lealtad es **secreta** y es una **apuesta sobre la corona**.

- Al empezar cada ronda, cada noble elige en secreto un sello: **Lealtad** o **Conspiración**. Nadie lo ve, ni siquiera el rey. Lo que se promete en voz alta puede ser verdad o mentira: el sello es lo único que cuenta.
- **La corona se sostiene** si el rey es el mismo desde que se eligieron los sellos hasta el cobro. Si cambió de rey al menos una vez, **la corona cayó**.

### Acusación

Antes del cobro, el rey puede acusar a **un** noble, o elegir no acusar a nadie (si no elige en 30 segundos, no acusa). Si acusa, el sello del acusado se da vuelta a la vista de todos:

- **Era Conspirador:** no cobra nada en esta ronda y le paga **200** al rey.
- **Era Leal:** el rey le paga **200** por la ofensa.

### Cobro

Los sellos se dan vuelta todos juntos y se paga:

| | La corona se sostuvo | La corona cayó |
|---|---|---|
| **Leal** | gana 150 del banco | pierde 100 al banco |
| **Conspirador** | pierde 100 al banco | gana 250 del banco |

- El rey no tiene sello. Si alguien asciende a mitad de ronda, pierde su sello, y el ex rey queda sin sello hasta la ronda siguiente: ninguno de los dos cobra.
- Como el oro es público, el cobro deja ver qué sello tuvo cada uno. Así cada uno se arma una reputación, pero en la ronda siguiente puede elegir otro sello.

### La regla de oro de los sellos

**Nada que la mesa pueda ver depende del sello antes del cobro.** Por eso las cartas que tocan sellos son de tres tipos:

1. **Le dan información a una sola persona.** La app se lo muestra solo al que juega la carta, que después puede contar la verdad o mentir.
2. **Se resuelven en el cobro,** cuando los sellos se dan vuelta igual.
3. **Juegan con los sellos sin mirarlos:** cambiarlos, falsificarlos o contarlos.

## Cambio de rey

- Apenas un noble tiene **más oro que el rey**, pasa a ser rey en ese momento.
- **Intercambian la mano completa y el lugar en la mesa.** El nuevo rey recibe las cartas del rey y el ex rey las de noble.
- El turno pasa **al siguiente en la fila**: ni el que ascendió ni el ex rey juegan lo que les quedaba.
- Si dos nobles superan al rey a la vez, asciende **el más rico**. Si empatan en oro, tiran un dado: el que saca menos pierde 100 y el otro asciende.
- Si el nuevo rey tenía deudas a su favor (Endeudado), se cancelan. Si tenía la Bomba Real, se descarta.

## Caballeros

- **Solo el rey pone caballeros.** Los nobles no tienen caballeros en su mazo.
- El rey pone una carta **boca abajo** delante de cualquier jugador, él incluido, **en cualquier momento** y sin gastar jugada. Puede ser un Caballero de verdad o cualquier otra carta de su mano: nadie sabe cuál es, ni siquiera el protegido, que no la puede mirar. Al final de su turno el rey vuelve a 8.
- **Duran lo que dura el mandato:** cuando cambia el rey, todas las cartas que puso el rey anterior se descartan sin mostrarse. El nuevo rey arranca sin caballeros en la mesa.
- Cuando alguien juega una **Traición** contra un jugador protegido, el caballero se da vuelta. Si es de verdad, la Traición falla y el caballero se descarta. Si era otra carta, se descarta y la Traición sigue.
- Así el caballero es una herramienta política del rey: protege a quien le conviene, a cambio de lealtad, y esa protección se termina si pierde la corona.

## Glosario

- **Contra alguien:** una carta que le saca oro, le mira la mano o el sello, le descarta cartas o lo obliga a algo.
- **Dado:** lo tira la app, a la vista de todos. Si un empate tiene que desempatarse, se tira de nuevo.
- **Apoyo y votos:** la app les pregunta a los que pueden participar. Tienen **15 segundos** para responder desde su celu.

---

## Mazo de los nobles (68 cartas)

| Carta | Copias | Efecto |
|---|---|---|
| **Aliado** | 2 | Elegí otro noble. Él decide: o ganás 100 del banco, o pagás 200 al banco. Los demás pueden intentar convencerlo. |
| **Mala Sangre** | 2 | Elegí 2 nobles. Al comienzo de cada ronda ganás 200 del banco, hasta que uno de ellos le pague 200 al otro (lo pueden hacer en cualquier momento). |
| **Don del Mendigo** | 2 | Todos los nobles con 300 o menos ganan 200 del banco. |
| **Traición** | 2 | Elegí un noble: te llevás **todo** su oro. Los demás nobles (menos la víctima) pueden apoyarte; con un apoyo se resuelve, sin ninguno falla. No se puede jugar en la ronda 1. |
| **Traición al Rey** | 2 | Necesita el apoyo de **2 nobles**. Si lo tiene, el rey tira un dado: **1 a 3**, intercambian oro y lugar (vos sos el nuevo rey); **4 a 6**, el rey se queda y gana 200 del banco. No se puede jugar en la ronda 1. |
| **Consejo Real** | 2 | Todos los demás jugadores votan. Si todos votan que sí, le sacás 100 al rey. Si alguno vota que no, perdés 100 al banco. |
| **Derecho Divino** | 1 | Tirás un dado: con 5 o 6 ganás 1200 del banco. Solo si tenés 300 o menos, y solo en las rondas 3 y 4. |
| **Rencor** | 2 | Elegí un jugador: tiene que darte permiso para sacarle 200 a un noble que elijas vos. Si no te lo da, perdés 100 al banco. |
| **Mano Amiga** | 2 | Robá 2 cartas y ganá 1 jugada extra este turno. |
| **Reflexión** | 2 | Apostá a que un noble va a jugar una Traición antes de que termine la ronda siguiente. Si acertás, ganás 300 del banco; si no, perdés 100. La carta queda delante tuyo hasta entonces. |
| **Ícaro** | 2 | Tirás un dado: de 4 a 6, cada noble te paga 100; de 1 a 3, le pagás 100 a cada noble. Solo si tenés oro para pagarle a todos. |
| **Endeudado** | 2 | Tirás un dado: de 3 a 6, un noble que elijas te paga 100 al comienzo de cada ronda, hasta que alguien lo libere pagándote 200 (en cualquier momento). |
| **Aislamiento** | 2 | Hasta tu próximo turno nadie puede mirar tus cartas ni tu sello, ni sacarte oro. |
| **Coronador** *(reacción)* | 2 | Cuando alguien juega una Traición al Rey, elegí un lado: **del lado del rey** (+1 a su dado) o **del lado del traidor** (−1). Si tu lado gana, ganás 100 del banco; si pierde, pagás 300 al banco. |
| **Ojo por Ojo** | 3 | Vos y otro noble tiran un dado. Si sacás más, le sacás 200. |
| **Campeón de la Gente** | 1 | Nominá a un noble. Si todos los demás nobles están de acuerdo, él y el rey tiran un dado: si gana el nominado, intercambia oro y lugar con el rey. Solo en la ronda 4. |
| **Bomba Real** | 1 | Vos y todos los demás nobles pierden 800 al banco. No te la pueden robar; solo se juega, se descarta o se intercambia en la negociación. Sirve sobre todo para presionar. |
| **Explorador** | 2 | Apostá a que un noble va a ser rey al terminar la ronda siguiente. Si acertás, ganás 300 del banco; si no, perdés 100. La carta queda delante tuyo hasta entonces. |
| **Tratado Sombrío** | 2 | Dale a otro jugador, rey incluido, 100 o 200 del banco. |
| **Sub Rosa** | 2 | Mirá la mano de cualquier jugador, un caballero boca abajo o el sello de un noble. Si miraste cartas, tirás un dado: con 4 o más, te quedás con esa carta si es de un noble, o se descarta si es del rey o un caballero. |
| **Subsidios** | 1 | Cada noble gana del banco según su oro: con 0, 300; de 1 a 300, 200; de 301 a 500, 100. |
| **Suprimir Rebeliones** | 2 | El rey tira un dado: si saca de 1 a 3, ganás 200 y cada otro noble 100, todo del banco. |
| **Diezmo** | 2 | Elegí un jugador: tiene que elegir a un noble que te pague 100. |
| **Desprotegido** | 2 | Tirás un dado: con 5 o 6 se descartan todos los caballeros boca abajo, menos el que tengas delante vos. |
| **Furia** | 2 | Elegí una: perdés 100 al banco y un noble que elijas pierde 300, **o** un jugador que elijas paga 100 al banco. |
| **Susurros** | 2 | Mirá en secreto el sello de otro noble. |
| **Doble Agente** | 2 | Cambiá tu sello en secreto. Se puede jugar en cualquier momento de la ronda, incluso fuera de tu turno. |
| **Sello Falso** *(reacción)* | 2 | Si alguien mira tu sello o te acusan, ve el sello contrario al que tenés. |
| **Llamado a las Armas** | 2 | En el cobro de esta ronda, si la corona cae, los Conspiradores ganan 400 en vez de 250. |
| **Ratero** | 4 | Robale 100 a un noble. |
| **Contrabando** | 3 | Ganá 100 del banco. |
| **Espía** | 2 | Mirá la mano o el sello de cualquier jugador. |
| **Escudo Familiar** *(reacción)* | 4 | Cancelá una carta jugada contra vos. No sirve contra la Traición: para eso están los caballeros del rey. |

## Mazo del rey (52 cartas)

| Carta | Copias | Efecto |
|---|---|---|
| **Peste Negra** | 1 | Los nobles se emparejan al azar y cada uno tira un dado. Si en una pareja alguno saca 1, los dos pierden 200 al banco. Si son impares, uno tira solo. |
| **Diente por Diente** | 2 | Perdés 100 al banco y un jugador que elijas pierde 400 al banco. |
| **Hincar la Rodilla** | 2 | Un noble elige: **descarta** la carta de su mano que elijas vos, o paga 200 al banco. |
| **Mano Amiga** | 2 | Robá 2 cartas y ganá 1 jugada extra este turno. |
| **Caballero** | 4 | Ponelo boca abajo delante de cualquier jugador para protegerlo de una Traición. No lo puede mirar. En cualquier momento y sin gastar jugada. También podés poner cualquier otra carta como farol. Se descarta cuando dejás de ser rey. |
| **Anclados** | 2 | Elegí un noble y a otro jugador. El noble elige: pierde 200 al banco, o el jugador que elegiste te da 100. |
| **Can Leal** | 2 | Dale a un noble de 100 a 300 del banco (vos elegís cuánto). En el cobro, si resulta Conspirador, te lo devuelve. |
| **Rey Loco** | 1 | Todos tiran un dado. El noble que saca 1 pierde 300 al banco. Vos también tirás: si sacás 1, perdés 500. |
| **Recaudador** | 2 | Elegí un jugador: tiene que elegir a alguien que pierda 200 al banco. |
| **Loro Real** | 2 | Un noble paga 150 al banco. |
| **Marea Cambiante** | 2 | Elegí 2 nobles: hasta tu próximo turno solo se pueden sacar oro entre ellos (la Traición no cuenta). |
| **Víboras** | 2 | Señalá a un jugador. Los nobles votan: si al menos uno vota que sí, el señalado paga 300 al banco. |
| **Sub Rosa** | 2 | Mirá la mano o el sello de un noble. Si miraste la mano, tirás un dado: con 4 o más, le descartás una carta que elijas. |
| **Chivo Expiatorio** | 1 | Los nobles votan, en orden y a la vista, empezando por el que está a tu derecha, a otro noble para que pierda 300 al banco. Si hay empate, decide un dado. |
| **El Ojo del Rey** | 2 | Protegé a un jugador hasta tu próximo turno: si un noble le mira las cartas o el sello, o le saca oro, ese noble paga 100 al banco. |
| **Cabalgamos Juntos** | 2 | Elegí 2 jugadores: tiran un dado y el que saca menos pierde 200 al banco. Después de tirar pueden acordar perder 100 cada uno en su lugar. |
| **Confesionario** | 2 | Mirá en secreto el sello de un noble. |
| **Inquisición** | 2 | Elegí 2 nobles: la app te dice, solo a vos, si tienen **el mismo sello o distinto**, pero no cuál. |
| **Censo** | 1 | La app anuncia a toda la mesa cuántos Conspiradores hay en esta ronda, sin nombres. |
| **Edicto de Lealtad** | 2 | En el cobro de esta ronda, si la corona se sostiene, los Leales ganan 250 en vez de 150. |
| **Impuesto Real** | 3 | Cada noble te paga 50. |
| **Favor Real** | 2 | Dale 150 de tu oro a un noble. |
| **Destierro** | 2 | Un noble se saltea su próximo turno: no juega ni roba. |
| **Cizaña** | 2 | Elegí 2 nobles. Cada uno elige en secreto si **perdona** o **cobra**, y se revela todo junto. Si los dos perdonan, ganan 50 cada uno. Si uno cobra y el otro perdona, el que cobra le saca 200 al otro. Si cobran los dos, pierden 150 cada uno. Vos ganás 100 del banco por cada uno que cobra. |
| **Castigo Ejemplar** | 2 | Un noble pierde 100 al banco. En el cobro, si resulta Conspirador, pierde 250 más y te los quedás vos. |
| **Guardia Real** *(reacción)* | 3 | Cancelá una carta que un noble jugó contra vos. No sirve contra la Traición al Rey: eso se decide con el dado. |

Las copias son un punto de partida: se van a ajustar con una simulación de muchas partidas para que ni el rey ni los nobles ganen siempre.

## Detalles de la app

Decisiones tomadas al programarlo, para casos que las reglas no cubrían:

- **Plazos y qué pasa si nadie responde:** sellos 30 s (queda Lealtad); reacciones 10 s (no se usa); votos y apoyos 15 s (cuenta como "no"); elecciones 15 s (la opción más neutra); acusación 30 s (no acusa); cobro 60 s o cuando el rey toca "Siguiente".
- **Reacciones:** solo sirven contra cartas que te eligen a vos como objetivo. Las cartas que afectan a todos (Impuesto Real, Peste Negra) no se pueden cancelar. La app solo abre la ventana de reacción si tenés una carta que sirva.
- **Sello Falso** funciona contra Confesionario, Susurros, Espía, Sub Rosa y la acusación. No contra la Inquisición, que compara dos sellos sin mirar ninguno.
- **Volver a 8:** al final de cada turno, todos los que tengan menos de 8 cartas roban.
- **Cambio de rey en el turno de otro:** si el que asciende o el ex rey estaba jugando, su turno termina. Si jugaba un tercero, sigue con sus jugadas.
- **Chivo Expiatorio:** votan en orden empezando por el noble que sigue al rey en el sentido de la ronda.
- **Doble Agente** no cuenta como jugada.
- **El anfitrión** puede saltear el turno de alguien que se quedó sin conexión.

## Pantalla

La corte se muestra como una mesa, porque se juega en persona y así cada uno se ubica enseguida.

- **El rey arriba, como en un trono**, con la corona encima. Los demás van alrededor en el orden en que están sentados, empezando por el rey en sentido horario. La mesa es igual en todos los celus. Cuando cambia el rey, los asientos se deslizan a su lugar nuevo, porque el nuevo rey y el viejo cambian de lugar.
- **Cada asiento** muestra la ficha y el nombre, el oro (cuenta hasta el valor nuevo cuando cambia), las cartas en la mano, los caballeros boca abajo y los estados (🔒 aislado, 🚪 desterrado, 👁️ protegido, 🌊 marea). El de turno brilla en azul. El reloj de arena marca a quién espera una pregunta. Tocar un asiento abre todo lo de ese jugador, con los botones para pagar una Mala Sangre o liberar una deuda.
- **Entre los asientos:** una Mala Sangre es una línea roja punteada entre los dos nobles y una deuda es una flecha dorada del deudor al acreedor.
- **En el centro** van el sentido de la ronda (↻ o ↺) durante los turnos y el Edicto o el Llamado si están en juego. La ronda, la fase, el reloj y las jugadas que quedan van en el encabezado, y la barra de arriba dice qué pasa.
- **Cartas:** las del rey son púrpura con marco dorado y las de los nobles, verde azulado con marco plateado. Cada una lleva un ícono según lo que hace (oro, daga, dado, ojo, escudo, pergamino, yelmo, reloj de arena, corona, calavera, cartas, cadena, bomba o máscara) y el texto en un pergamino.
- **Avisos:** la carta jugada se muestra en grande en todos los celus ("¡Contra vos!" si te toca). Los cambios de fase, de turno y de rey los anuncia la app (`moment` en `index.tsx`); el cambio de rey se anuncia en cualquier fase, también si pasa en la negociación. Los dados ruedan en grande.
- **Animaciones:** las cartas entran a la mano, los caballeros caen delante del asiento y los sellos se dan vuelta de a uno en el cobro. Con "reducir movimiento" activado en el celu, no se animan.
- **El tutorial** (`tutorial.tsx`) aparece la primera vez que el celu juega y se puede saltear. El botón "?" lo vuelve a abrir. La partida no lo espera.
