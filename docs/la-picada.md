# La Picada — diseño

Juego original para 4 a 8 jugadores, de unos 15 minutos. Llega una fuente a la mesa y cada uno elige **en secreto** cuántas porciones agarra. Si alcanza para todos, cada uno come lo suyo. Si no alcanza, se arma la pelea y los más glotones se quedan sin nada. Antes de elegir se puede hablar, prometer y mentir.

Este documento es la fuente de verdad del juego.

## Cómo se juega

- Son **8 rondas**: 7 fuentes al azar y, al final, **la última porción**.
- En cada ronda llega una fuente con una cantidad de **porciones** y un **valor por porción**. Todos la ven.
- Cada uno elige en secreto cuántas porciones agarra: **0, 1, 2 o 3**. Puede sumar un **cubierto** (ver abajo).
- Cuando eligieron todos, se revela todo junto.
- Gana el que más puntos tiene al final: el **Glotón Mayor**.

## El reparto

Sea **T** el total de porciones que agarraron entre todos y **P** las porciones de la fuente:

- **T ≤ P — alcanzó:** cada uno suma lo que agarró × el valor.
- **T = P — fuente limpia:** además, todos los que agarraron al menos una suman **+1**.
- **T > P — ¡se armó la pelea!:** los que agarraron **más que nadie** no comen y **pierden 1** por desubicados. El resto suma lo suyo. Si todos agarraron lo mismo, todos son "los más glotones": nadie come y todos pierden 1.

## Las fuentes

| Fuente | Porciones | Valor | Detalle |
|---|---|---|---|
| **Empanadas** | jugadores + 1 | 1 | — |
| **Asado** | jugadores + 3 | 1 | Hay de sobra… o eso parece. |
| **Flan con dulce de leche** | jugadores − 1 | 2 | Poco y muy rico. |
| **Locro picante** | jugadores + 1 | 1 | El que agarra 3 pierde 1 por enchilado, alcance o no. |
| **Pizza de la casa** | jugadores | 1 | — |
| **Fernet misterioso** | secreto | 1 | Se ve un rango ("entre 4 y 7"); el número real se revela al final. |
| **Torta de cumpleaños** | jugadores | 1 | Si alcanza, el que agarró exactamente 1 suma +1 por buenos modales. |
| **Picada de fiambres** | jugadores × 2 | 1 | La fuente grande. |
| **La última porción** | 1 | 5 | Siempre es la ronda 8. Si la agarra uno solo, suma 5. Si la agarran dos o más, cada uno pierde 2. Acá solo se puede elegir 0 o 1. |

## Los cubiertos

Cada uno arranca con **2 cubiertos al azar** de estos cuatro. Cada cubierto se usa una sola vez en la partida, en la ronda que elijas, junto con tus porciones:

- **Servilleta:** si se arma la pelea, a vos no te toca: comés lo que agarraste aunque hayas sido de los más glotones.
- **Plato doble:** lo que comés esta ronda vale el doble. Si perdés por glotón, perdés el doble.
- **Táper:** si alcanzó y sobraron porciones, te llevás 1 sobrante más.
- **Mirón:** apenas lo usás, ves cuántas porciones agarró un jugador que ya eligió. Se usa antes de confirmar.

## Detalles de la app

- Nadie ve lo que eligió otro hasta que eligen todos (salvo el Mirón).
- El anfitrión puede revelar si alguien no elige: el que no eligió agarra 1.
- Los cubiertos usados se ven al revelar.
- Puntos de la noche: 3, 2 y 1 según el puntaje final, con empates compartidos.
