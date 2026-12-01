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

## Cambio de rey

- Apenas un noble tiene **más oro que el rey**, pasa a ser rey en ese momento.
- **Intercambian la mano y el lugar en la mesa.**
- El turno pasa **al siguiente en la fila**: ni el que ascendió ni el ex rey juegan lo que les quedaba.
- Si dos nobles superan al rey a la vez, asciende **el más rico**. Si empatan en oro, tiran un dado: el que saca menos pierde 100 y el otro asciende.
- Cuando cambia el rey, **se borran las marcas** de Leal y Traidor, las deudas de Endeudado se cancelan si el acreedor ascendió, y si el nuevo rey tenía la Bomba Real, se descarta.

## Rondas y turnos

- Son **4 rondas**. La primera va en sentido horario y después se alterna. **Siempre empieza el rey.**
- **Rey:** 3 jugadas por turno. **Noble:** 2 jugadas.
- Cada jugada es **jugar una carta** o **descartar una carta sin efecto**. Las cartas que no se pueden jugar en ese momento (por ejemplo, Traición en la ronda 1) solo se pueden descartar.
- **Al final de tu turno volvés a tener 8 cartas:** si te faltan robás, y si te sobran descartás las que elijas.
- Si se acaba un mazo, se mezcla su descarte.

### Reacciones

Algunas cartas se juegan **fuera de turno**. Cuando alguien te juega algo encima, la app te avisa y tenés **10 segundos** para responder. Las reacciones no cuentan como jugada, y al terminar el turno del que jugaba volvés a tener 8.

## Negociación

Después de que juegan todos, hay **2 minutos** de negociación (termina antes si todos tocan "Listo"). Desde la app se puede:

- **Pasar oro** a cualquier jugador, rey incluido. Cada jugador puede **dar como máximo 400** por negociación.
- **Intercambiar cartas** entre nobles, siempre parejo: das 1 y recibís 1, das 2 y recibís 2. El otro tiene que aceptar.
- **Jurar lealtad al rey** (ver Marcas).

Las promesas se hacen de palabra: nada obliga a cumplirlas.

## Marcas: Leal y Traidor

- Un noble es **Leal** si juró lealtad: con el botón de la negociación, o por Hincar la Rodilla o Can Leal.
- Un Leal pasa a ser **Traidor** si juega una carta contra el rey, si apoya una Traición al Rey o un Campeón de la Gente, o si elige "del lado del traidor" con el Coronador.
- Las marcas están a la vista de todos y se borran cuando cambia el rey.
- Ser Leal da premios (Favor Real) pero te ata las manos. Ser Traidor solo trae castigos (Castigo Ejemplar, Loro Real).

## Caballeros

- Se ponen **boca abajo**. Nadie sabe si es un caballero de verdad o cualquier otra carta: cualquiera puede farolear.
- **Noble:** lo pone delante suyo y cuenta como jugada.
- **Rey:** lo pone delante de cualquier jugador (que no lo puede mirar), **en cualquier momento** y sin gastar jugada. Al final de su turno vuelve a 8.
- Cuando alguien juega una **Traición** contra un jugador protegido, el caballero se da vuelta. Si es de verdad, la Traición falla y el caballero se descarta. Si era otra carta, se descarta y la Traición sigue.

## Glosario

- **Contra alguien:** una carta que le saca oro, le mira la mano, le roba cartas o lo obliga a algo.
- **Dado:** lo tira la app, a la vista de todos. Si un empate tiene que desempatarse, se tira de nuevo.
- **Apoyo:** la app les pregunta a los que pueden apoyar. Tienen **15 segundos** para confirmar desde su celu.

---

## Mazo de los nobles (64 cartas)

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
| **Endeudado** | 2 | Tirás un dado: de 3 a 6, un noble que elijas te paga 100 al comienzo de cada ronda, hasta que alguien lo libere pagándote 200 (en cualquier momento). Las deudas se cancelan si pasás a ser rey. |
| **Aislamiento** | 2 | Hasta tu próximo turno nadie puede mirar tus cartas ni sacarte oro. |
| **Coronador** *(reacción)* | 2 | Cuando alguien juega una Traición al Rey, elegí un lado: **del lado del rey** (+1 a su dado) o **del lado del traidor** (−1). Si tu lado gana, ganás 100 del banco; si pierde, pagás 300 al banco. |
| **Caballero** | 4 | Ponelo boca abajo delante tuyo: te protege de una Traición. Cuenta como jugada. |
| **Ojo por Ojo** | 3 | Vos y otro noble tiran un dado. Si sacás más, le sacás 200. |
| **Campeón de la Gente** | 1 | Nominá a un noble. Si todos los demás nobles están de acuerdo, él y el rey tiran un dado: si gana el nominado, intercambia oro y lugar con el rey. Solo en la ronda 4. |
| **Bomba Real** | 1 | Vos y todos los demás nobles pierden 800 al banco. No te la pueden robar; solo se juega, se descarta o se intercambia en la negociación. Sirve sobre todo para presionar. |
| **Explorador** | 2 | Apostá a que un noble va a ser rey al terminar la ronda siguiente. Si acertás, ganás 300 del banco; si no, perdés 100. La carta queda delante tuyo hasta entonces. |
| **Tratado Sombrío** | 2 | Dale a otro jugador, rey incluido, 100 o 200 del banco. |
| **Sub Rosa** | 2 | Mirá la mano de cualquier jugador o un caballero boca abajo. Después tirás un dado: con 4 o más, te quedás con esa carta. |
| **Subsidios** | 1 | Cada noble gana del banco según su oro: con 0, 300; de 1 a 300, 200; de 301 a 500, 100. |
| **Suprimir Rebeliones** | 2 | El rey tira un dado: si saca de 1 a 3, ganás 200 y cada otro noble 100, todo del banco. |
| **Diezmo** | 2 | Elegí un jugador: tiene que elegir a un noble que te pague 100. |
| **Desprotegido** | 2 | Tirás un dado: con 5 o 6 se descartan todos los caballeros boca abajo menos los tuyos. |
| **Furia** | 2 | Elegí una: perdés 100 al banco y un noble que elijas pierde 300, **o** un jugador que elijas paga 100 al banco. |
| **Ratero** | 4 | Robale 100 a un noble. |
| **Contrabando** | 3 | Ganá 100 del banco. |
| **Espía** | 2 | Mirá la mano de cualquier jugador. |
| **Escudo Familiar** *(reacción)* | 4 | Cancelá una carta jugada contra vos. No sirve contra la Traición: para eso están los caballeros. |

## Mazo del rey (45 cartas)

| Carta | Copias | Efecto |
|---|---|---|
| **Peste Negra** | 1 | Los nobles se emparejan al azar y cada uno tira un dado. Si en una pareja alguno saca 1, los dos pierden 200 al banco. Si son impares, uno tira solo. |
| **Diente por Diente** | 2 | Perdés 100 al banco y un jugador que elijas pierde 400 al banco. |
| **Hincar la Rodilla** | 2 | Un noble elige: **jura lealtad** (queda Leal) o paga 300 al banco. Si no le alcanza, jura. |
| **Mano Amiga** | 2 | Robá 2 cartas y ganá 1 jugada extra este turno. |
| **Caballero** | 4 | Ponelo boca abajo delante de cualquier jugador para protegerlo de una Traición. No lo puede mirar. |
| **Anclados** | 2 | Elegí un noble y a otro jugador. El noble elige: pierde 200 al banco, o el jugador que elegiste te da 100. |
| **Can Leal** | 2 | Ofrecele a un noble de 100 a 300 del banco (vos elegís cuánto). Si acepta, se lo lleva y queda **Leal**. |
| **Rey Loco** | 1 | Todos tiran un dado. El noble que saca 1 pierde 300 al banco. Vos también tirás: si sacás 1, perdés 500. |
| **Recaudador** | 2 | Elegí un jugador: tiene que elegir a alguien que pierda 200 al banco. |
| **Loro Real** | 2 | Un noble paga 100 al banco; si es Traidor, 300. |
| **Marea Cambiante** | 2 | Elegí 2 nobles: hasta tu próximo turno solo se pueden sacar oro entre ellos (la Traición no cuenta). |
| **Víboras** | 2 | Señalá a un jugador. Los nobles votan: si al menos uno vota que sí, el señalado paga 300 al banco. |
| **Sub Rosa** | 2 | Mirá la mano de un jugador. Tirás un dado: con 4 o más, le descartás una carta que elijas. |
| **Chivo Expiatorio** | 1 | Los nobles votan, en orden y a la vista, empezando por el que está a tu derecha, a otro noble para que pierda 300 al banco. Si hay empate, decide un dado. |
| **El Ojo del Rey** | 2 | Protegé a un jugador hasta tu próximo turno: si un noble le mira las cartas o le saca oro, ese noble paga 100 al banco. |
| **Cabalgamos Juntos** | 2 | Elegí 2 jugadores: tiran un dado y el que saca menos pierde 200 al banco. Después de tirar pueden acordar perder 100 cada uno en su lugar. |
| **Impuesto Real** | 3 | Cada noble te paga 50. |
| **Favor Real** | 2 | Dale 100 de tu oro a un noble. Si es Leal, le das 200: 100 tuyo y 100 del banco. |
| **Destierro** | 2 | Un noble se saltea su próximo turno: no juega ni roba. |
| **Cizaña** | 2 | Elegí 2 nobles: el primero le saca 100 al segundo. |
| **Castigo Ejemplar** | 2 | Un noble pierde 100 al banco. Si es Traidor, pierde 250 y te los quedás vos. |
| **Guardia Real** *(reacción)* | 3 | Cancelá una carta que un noble jugó contra vos. No sirve contra la Traición al Rey: eso se decide con el dado. |

Las copias son un punto de partida: se van a ajustar con una simulación de muchas partidas para que ni el rey ni los nobles ganen siempre.
