# Juntada

Juegos para jugar en persona, cada uno desde su celu. Uno crea la sala, los demás se suman con un código de 4 letras y el anfitrión elige el juego.

**Jugar:** https://lowis7277.github.io/Juntada/

Desde el celu, "Agregar a pantalla de inicio" la deja instalada como una app.

## Juegos

- **El Pescador** (4 a 8 jugadores): uno pesca y lee una pregunta. Los peces responden en voz alta: uno solo dice la verdad, los demás mienten.

## Correrla en tu compu

Necesitás [Node.js](https://nodejs.org/) (versión LTS).

```
npm install
npm run dev
```

Abrí `http://localhost:8765/Juntada/?debug` y tocá "Probar" para jugar una partida falsa, cambiando de jugador desde la barra de arriba.

- `npm test`: corre los tests.
- `npm run check`: revisa tipos y tests; corrélo antes de cada pull request.

## Colaborar

- Nunca se sube directo a `main`: todo lo que entra ahí se compila y se publica solo en el link.
- Cada cambio va en una rama propia y entra por pull request. Necesita la aprobación del otro y que pasen los tests automáticos.
- Las reglas, la estructura y cómo agregar un juego están en [CLAUDE.md](CLAUDE.md). Claude la lee sola, y también sirve para leerla vos.
