# Hilt — diseño

Adaptación de **Hilt** (diseño de Dominique Ehrhard, editorial CMYK) a Juntada. Las reglas salen del reglamento oficial "How to play Hilt". Desde diciembre de 2026 usa el **arte original** (cartas, dorso y fichas), recortado del mod de Tabletop Simulator "Hilt [Scripted]" que tiene Lowis, en `public/hl/` (`s/` chicas, `b/` grandes).

De 3 a 6 jugadores, unos 30 minutos. Cada uno juega desde su celu con su mano; la mesa (filas de cartas, fichas, Favor) es pública.

## Idea

Se juega una serie de **batallas**. En cada una se va por turnos jugando cartas o pasando, hasta que todos pasan. Gana la batalla quien tenga más **fuerza** total y se lleva una **ficha**. Gana el juego quien junta **3 fichas del mismo color** o **una de cada uno de los 3 colores**.

Las cartas no se roban entre batallas: quedarse sin cartas (o ser el último con cartas) cuesta caro.

## Componentes

- **Mazo de 96 cartas** más la carta **Favor** (97 en total).
  - Fuerza: 15 × `1`, y 8 × cada `2`, `3`, `4`, `5`, `6`, `10`.
  - Destino: 15 × Bait, 6 × Fury, 3 × Legend, 3 × Winter, 3 × Crows, 3 × Doves.
- **30 fichas**: 10 rosas (flor), 10 blancas (rueda) y 10 naranjas (sol), como las del juego original. En el código siguen llamándose `rojo`, `azul` y `oro`.

## Preparación

1. Cada jugador recibe 10 cartas, **más 1 por cada ficha que ya tenga**.
2. La carta Favor arranca con un jugador al azar. Los asientos se ordenan al azar; el sentido es el de las agujas del reloj (el "izquierda" del reglamento).
3. Todas las fichas quedan en la reserva.

## Una batalla

1. **El que tiene el Favor elige el color de la ficha** que se juega (solo colores que queden en la reserva). Se la pone en el centro.
2. El Favor ya está en su fila y **vale 1 de fuerza**. No cuenta como carta jugada (no salió de su mano).
3. Arranca el jugador de la izquierda del Favor y se sigue en sentido horario. En su turno cada jugador elige:
   - **Jugar una carta**: boca arriba, a la derecha de su fila (todos la ven).
   - **Pasar**: ya no juega más cartas en esta batalla, pero las que jugó siguen valiendo.
4. Si todos los demás pasaron, el que queda puede jugar todas las cartas que quiera, una tras otra, hasta que pase.
5. Un jugador sin cartas pasa solo.
6. **Pasar y descartar la mano**: si al pasar no tenés ninguna carta de fuerza en la mano, podés mostrarlas y descartar *todas* las que te quedan. Sirve para acelerar el fin de la ronda.
7. La batalla termina cuando todos pasaron (o por Crows o Doves).

### Quién gana

- Gana la fuerza total más alta.
- **Desempate**, en este orden:
  1. quien jugó **menos cartas**: cuentan todas las que bajaste de tu mano (Winter, Fury, Legend, Bait y Crows incluidas); el Favor no, porque no salió de tu mano;
  2. quien tiene la **carta más alta** en su fila (valor impreso; Legend 10; el Favor no cuenta);
  3. el primero en sentido horario **desde el que tiene el Favor** (él incluido).
- El ganador **se lleva la ficha y el Favor**. El Favor queda como su primera carta de la próxima batalla.

### Después de la batalla

- Todas las cartas jugadas se descartan. **No se roban cartas entre batallas.**
- Si **gana alguien el juego** (ver abajo), se termina.
- Si **a lo sumo un jugador conserva cartas en la mano**, termina la **ronda**: ese jugador descarta lo que le queda, se baraja todo el mazo (menos el Favor) y se reparte de nuevo (10 + 1 por ficha). El Favor sigue con quien ganó la última batalla.
- Si no, el que tiene el Favor elige la próxima ficha y empieza otra batalla.

## Fuerza

```
fuerza = (suma de cartas de fuerza) × (2 si jugó Fury) + 10 por cada Legend + 1 si tiene el Favor
```

- Con **Winter** en la mesa, **cada** carta de fuerza vale 1 (para todos). Fury sigue duplicando: queda 2 por carta.
- **Legend** y **Favor** no se duplican ni los afecta Winter.

## Cartas de destino

| Carta | Efecto |
|---|---|
| **Bait** | Elegís **una** carta de fuerza que jugaste en esta batalla: vuelve a tu mano y el Bait queda en la mesa en su lugar. El Bait vale 0 de fuerza pero cuenta como carta jugada en el desempate. Solo se puede jugar si tenés alguna carta de fuerza en tu fila. No sirve para Legend. |
| **Crows** | La batalla termina al instante. Gana quien va con más fuerza en ese momento (mismo desempate). |
| **Doves** | La batalla termina al instante. Nadie gana, el Favor queda donde estaba y **la ficha es la misma** para la próxima batalla (no se elige otra). |
| **Fury** | Duplica la fuerza de todas tus cartas de fuerza. Un jugador solo puede jugar **una** Fury por batalla; varios jugadores pueden tener cada uno la suya. |
| **Legend** | Vale 10. No la afectan Winter ni Fury. |
| **Winter** | Se juega en el **centro** de la mesa (no en tu fila, pero cuenta como carta que jugaste). **Una sola por batalla.** |

## Fin del juego

Gana quien junta **3 fichas del mismo color** o **1 ficha de cada color**. Se mira apenas termina cada batalla.

## Decisiones de la adaptación

Cosas que el reglamento deja abiertas y acá quedaron así:

- El **Favor no cuenta como carta jugada** ni como "carta más alta" en el desempate (lo confirma el tutorial en video).
- **Winter** va al centro, pero cuenta como carta jugada por quien la bajó.
- Bait **sin** cartas de fuerza en tu fila no se puede jugar.
- La mano se descarta **solo cuando elegís pasar y descartar**, y únicamente si no tenés cartas de fuerza. Nunca se descarta sola.
- Tras **Doves**, la ficha queda igual aunque justo haya que redistribuir.
- Si **nadie** conserva cartas tras una batalla, también termina la ronda.
- Reserva de fichas: si un color se agota, deja de poder elegirse.

## Puntos de la noche

Resultado de la partida: `fichas + 1 si ganó`. Así el ganador siempre queda arriba aunque otro tenga la misma cantidad de fichas. Los tres primeros reciben 3, 2 y 1 puntos de la noche, como en el resto de los juegos.

## Qué ve cada celu

- **Público**: filas de cartas jugadas, Winter, Favor, fichas de cada uno, reserva, cantidad de cartas de cada mano, quién pasó, de quién es el turno.
- **Privado**: tus propias cartas. `view()` nunca incluye las manos de los demás (hay un test).

## Pantalla

La pantalla es una mesa con el paño violeta del juego original, aprobada por Lowis en una maqueta (2026-12-04).

- **Los demás van en recuadros de dos columnas**, en el orden en que juegan después de vos (de izquierda a derecha y de arriba abajo). Cada recuadro muestra el nombre, cuántas cartas tiene en la mano (el dorso con el número, bien grande), el **Favor** (la carta en chiquito y la palabra, en naranja), las fichas, las cartas que jugó y la fuerza. Tocar un recuadro abre sus cartas en grande.
- **En el centro** van la ficha en juego (grande, late despacito) y el Winter, si hay. Con una cantidad impar de rivales, el centro ocupa el lugar que sobra en la grilla. Un recuadro sin cartas jugadas queda bajito.
- **Arriba, una frase dice qué pasa**: de quién es el turno y quién va ganando. La fuerza de quien va ganando se resalta en naranja. "Va ganando" usa el mismo desempate que el final (`leader` en `logic.ts`).
- **Lo tuyo va en una línea arriba de la mano** (borde rosa, naranja cuando te toca): tus fichas, el Favor si lo tenés, tus cartas jugadas en chiquito y tu fuerza. No hay recuadro tuyo en la mesa: la mano tapa media pantalla y Lowis no quería verlo repetido.
- **La mano queda fija abajo**, con un borde claro en cada carta para que los números no se mezclen. Tocar una carta la levanta y dice qué hace y qué pasaría si la jugás, por ejemplo "Vos: 16 → 19, pasás a ganar" (`preview` en `logic.ts`). Recién "Jugar" la baja. Si no se puede jugar, dice por qué.
- **Mantener apretada cualquier carta**, de la mano o de la mesa, la abre en grande con su explicación (`src/components/Peek.tsx`). En la compu sirve el botón derecho.
- **Cartas:** las originales, con su proporción (382 × 613). Las de destino traen el texto en inglés; al mantenerlas apretadas se explican en castellano.
- **Avisos:** cuando otro baja una carta de destino, se anuncia en grande unos segundos en todos los celus. Para eso, `last` guarda la última carta jugada, que es pública. Si ibas ganando y te pasan, la frase de arriba lo dice y el celu vibra.
- **Animaciones:** la carta jugada cae sobre la fila, la fuerza cuenta hasta su valor nuevo, la ficha cae sobre el recuadro del que ganó y las cartas entran a la mano al repartir. Con "reducir movimiento" activado en el celu, no se animan.
- **El tutorial** (`tutorial.tsx`, con `src/components/Tutorial.tsx`) aparece la primera vez que el celu juega Hilt y se puede saltear. El botón "?" lo vuelve a abrir. La partida no lo espera.

## Acciones

Todas llevan `ti`, que sube con cada cambio de estado, para que un doble toque o una acción vieja no avance dos veces.

- `{ t: 'pick', ti, color }`
- `{ t: 'play', ti, card, take? }` (`take` solo con Bait: la carta de fuerza que vuelve a la mano)
- `{ t: 'pass', ti, discard? }`
- `{ t: 'next', ti }` (tras cada batalla; lo toca quien tiene el Favor o el anfitrión)
