# Juntada — guía para Claude

Juntada es una app web (PWA) para jugar **en persona**, cada uno desde su celu. Una sala central y juegos que se enchufan. El primero es **El Pescador**. La usan dos personas que programan con Claude, así que esta guía es el acuerdo común: seguila aunque el pedido no la mencione.

Publicada en GitHub Pages: https://lowis7277.github.io/Juntada/. **Todo lo que entra a `main` se compila y se publica solo** (GitHub Actions), así que nunca se trabaja directo en `main`.

Stack: **Vite + TypeScript + React**, tests con **Vitest**, conexión entre celus con **PeerJS**. Requiere Node.js (LTS).

## Cómo trabajamos (obligatorio)

1. Antes de tocar nada: `git switch main`, `git pull` y `npm install`. Después creá una rama: `git switch -c tipo/descripcion-corta` (por ejemplo `juego/impostor` o `fix/reconexion`).
2. Commits chicos y con mensaje en español.
3. Antes de abrir el PR, corré `npm run check` (tipos y tests): tiene que pasar. Probalo también en el navegador (ver "Cómo probar").
4. Abrí un pull request con `gh pr create` y completá la plantilla. En cada PR, GitHub corre tipos, tests y build. `main` está protegida: sin PR aprobado por el otro y sin el check en verde, no entra.
5. No hagas merge de tu propio PR sin aprobación, ni fuerces un push a `main`.
6. Si el cambio toca la sala (`src/core`, `src/net`, `src/app`, `src/lib`, `src/components`, `src/styles`), decilo en el PR: afecta a todos los juegos.
7. Nada de dependencias nuevas sin motivo. Si sumás una, explicá en el PR para qué.

## Comandos

```
npm install        instalar dependencias
npm run dev        servidor local en http://localhost:8765/Juntada/
npm test           tests
npm run check      tipos + tests (correlo antes de cada PR)
npm run build      compila a dist/ (lo mismo que hace GitHub al publicar)
```

## Estructura

```
index.html                     entrada de Vite
public/                        íconos, manifest y service worker (se copian tal cual)
src/main.tsx                   arranca la app
src/app/controller.ts          roles (anfitrión, jugador, prueba), red, sesión y recuperación; useApp()
src/app/App.tsx                pantallas: inicio, conectando, sala, juego y barra del modo prueba
src/core/types.ts              tipos compartidos: GameDef, GameApi, vistas y mensajes
src/core/host.ts               Host: estado de la sala y del juego, vistas por jugador, resultados del último juego, pausa
src/core/clock.ts              reloj de los juegos (gameNow), que se frena mientras la partida está en pausa
src/net/peer.ts                PeerJS: HostNet (anfitrión) y ClientNet (jugadores), pings y reconexión
src/lib/util.ts                almacenamiento, azar, nombres, posiciones con empate
src/lib/looks.ts               fichas de los jugadores (color + dibujo) y cómo se reparten sin repetir color
src/lib/fx.ts                  sonidos sintetizados, vibración, pantalla encendida
src/components/art.tsx         arte SVG original (peces, anzuelo, lago, logo, íconos)
src/components/Hold.tsx        burbujas y botón de "mantener apretado para ver"
src/components/Peek.tsx        cartas que se explican: tocar hace lo de siempre, mantener apretado las abre en grande
src/components/Tutorial.tsx    tutorial salteable de un juego (aparece la primera vez en cada celu)
src/components/ui.tsx          piezas comunes: Ficha, GameHeader, TimerRing, Tabs, Sheet, Count (números animados), MomentSplash y NowBar
src/components/Avisos.tsx      cola de avisos en grande (avisos.push): de a uno, se cierran tocándolos, con "+N" de los que quedan
src/components/Invite.tsx      invitar a la sala: QR y compartir (menú del celu, WhatsApp, Telegram, Discord, copiar)
src/components/FichaPicker.tsx elegir tu ficha
src/components/DrawPad.tsx     dibujar tu ficha a mano (se achica a 96×96 y viaja aparte de las vistas)
src/styles/app.css             estilos de toda la app (tokens en :root)
src/styles/ui.css              estilos de las piezas comunes y las animaciones
src/games/index.ts             registro de juegos (GAME_LIST)
src/games/pescador/            El Pescador: logic.ts (reglas), Screen.tsx (pantallas), preguntas.ts, index.tsx y tests
src/games/crown/               Heavy is the Crown: cards.ts, engine.ts (estado y fases), effects.ts (cada carta),
                               logic.ts (acciones, reloj y vistas), Screen.tsx (la mesa), art.tsx (cartas), Fx.tsx (avisos),
                               tutorial.tsx y tests. Diseño en docs/heavy-is-the-crown.md
src/games/truco/               Truco: logic.ts (reglas, envido y truco), Screen.tsx, art.tsx (baraja española) y tests
src/games/lobos/               Noche de Lobos: logic.ts (roles, noche, día, votación, reloj), Screen.tsx, art.tsx y tests
src/games/hilt/                Hilt: logic.ts (batallas, fuerza, cartas de destino, fichas, vista previa), Screen.tsx (la mesa),
                               art.tsx, tutorial.tsx y tests. Diseño en docs/hilt.md
docs/                          diseño de cada juego: si cambia una regla, se cambia ahí primero
```

## Arquitectura (lo que no hay que romper)

- **El anfitrión manda.** Su celu tiene el estado (`Host`) y lo guarda en `localStorage` para recuperar la partida si recarga. Los demás solo mandan acciones y reciben su vista.
- **Cada jugador recibe solo lo que puede ver.** `view(estado, pid)` arma una vista por jugador: nunca mandes datos secretos de otros. Por ejemplo, al pescador jamás le llega la respuesta ni quién es el rojo. Todo lo secreto se decide en el anfitrión. Esto tiene tests: mantenelos.
- **La lógica del juego no depende de React ni del navegador** (`logic.ts`), así se puede testear.
- **Las acciones llevan la ronda (`ti`)** para que un doble toque o una acción vieja no avancen dos veces.
- **Estado de pantalla:** va en `useState` dentro del componente del juego. La app monta la pantalla con `key = jugador`, y El Pescador usa `key = ronda` para que todo arranque de cero en cada ronda.
- **Sonido y vibración** van en `feedback(vistaAnterior, vista, api)`, disparados por el contador `ev.n`. Ninguna vibración puede depender de un dato secreto: delataría al jugador.
- **Los avisos se cierran tocándolos.** Así nadie se pierde lo que pasó. La excepción son los poco importantes, como que le toca a otro jugador (un momento con `who` que no es `forMe`): esos se van solos (`avisos.push(nodo, clase, { auto: ms })`). Nada de `setTimeout` para ocultar un aviso: los avisos en grande ("Tu turno", la carta que alguien jugó, un canto) van con `avisos.push(...)` de `src/components/Avisos.tsx`, que los muestra en cola, de a uno, y cada toque pasa al siguiente. Los avisos cortos de la sala (`app.toast`) también esperan un toque. Ningún aviso puede trabar el juego: se cierran con un toque en cualquier parte y los cortos van arriba, lejos de los botones. Un juego puede pedir que todos sus avisos se vayan solos (`auto` en el `Moment` y en `avisos.push`): Four Souls lo hace porque con tantas cartas los toques molestaban.

## Cómo agregar un juego

1. Creá `src/games/<id>/` con:
   - `logic.ts`: estado, acciones y vistas tipados, con las funciones `create`, `act`, `view` y `results`.
   - `Screen.tsx`: las pantallas, que reciben `{ view, api }`.
   - `index.tsx`: exporta el `GameDef` (ver `src/core/types.ts`).
   - `logic.test.ts`: tests de las reglas y de que nadie vea lo que no debe.
2. Sumalo a `GAME_LIST` en `src/games/index.ts`.
3. `api` trae: `me`, `isHost`, `debug`, `name(id)`, `look(id)` (la ficha, para `<Ficha>`), `send(accion)` y `backToRoom()`.
4. Si el juego tiene plazos (votos, reacciones, negociación con reloj), implementá `tick(estado, ahora)`: el anfitrión lo llama cada medio segundo. Guardá los plazos con el reloj de `src/core/clock.ts` (`gameNow()`, que se frena en las pausas) y mandá `now` en la vista para que cada celu corrija la diferencia de reloj. Heavy is the Crown es el ejemplo.
5. Para que siempre se entienda qué está pasando: implementá `moment(vista, api)` (cada vez que cambia su `key`, la app suma a la cola de avisos una pantalla con sonido y vibración: "Cae la noche", "Tu turno") y `now(vista, api)` (la línea de arriba: "Juega Caro"). Usá `GameHeader`, `TimerRing` y `Ficha` de `src/components/ui.tsx` para que todos los juegos se vean parecidos. Noche de Lobos es el ejemplo. Ninguno de los dos puede depender de un dato secreto.

Cada juego decide si se puede entrar a mitad de partida (`lateJoin`). El Pescador no lo permite.

**Juegos de un solo celu:** si el juego va en la mesa y la app solo ayuda (Blood on the Clocktower, lo lleva el Narrador), marcá `onePhone` en su `GameDef`. Sale en la sección "En persona" del inicio, abre sin sala ni internet (`app.startSolo`) y no aparece en la lista de la sala. Las ayudas para juegos impresos que no son un `GameDef` (la de LAIRS, `public/lairs-ayuda.html`) también van en esa sección.

**Pantalla compacta:** un juego con mucho para mostrar (Deep Regrets) puede marcar `compact` en su `GameDef`: la app no muestra la barra de la sala ni la de "qué pasa ahora", y el juego dibuja su propia línea con `now` y un botón que llama a `api.openMenu()` (pausa, sonido, terminar). Si se corta la conexión, la barra vuelve.

## Cómo probar

- `npm run dev` y abrí `http://localhost:8765/Juntada/?debug`. "Probar" crea una sala falsa con 2 a 10 jugadores. La barra de arriba cambia de jugador y marca al pescador y al rojo. También está en `.claude/launch.json` para el panel de previsualización.
- **Online real:** varias pestañas con `?p=a`, `?p=b`… Cada una usa su propio almacenamiento, así que funcionan como celus distintos. Una crea la sala y las otras se unen con el código. Usa el servidor público de PeerJS, así que hace falta internet.
- Probá en vista de celular (unos 375 px de ancho): la app se usa en vertical.
- Revisá la consola: no tiene que haber errores.

## Estilo y contenido

- Textos de la interfaz en **español rioplatense con voseo** ("tocá", "mantené"), cortos y claros.
- Estética: lago de noche, peces en SVG propios, botones grandes para el pulgar. Colores siempre con las variables de `:root` en `src/styles/app.css`. La acción principal es dorada (`.btn`); `.btn.blue` y `.btn.ghost` para las secundarias.
- Cada jugador tiene su ficha (color + dibujito, o un dibujo hecho a mano) y se muestra con `<Ficha look={api.look(id)} />` en todos los juegos. Los dibujos los reparte el anfitrión aparte de las vistas (mensaje `pics`): nunca los metas en la vista de un juego.

### Preguntas de El Pescador

- Respuestas **cortas y abiertas** (un número, un nombre, un lugar), para que los azules puedan mentir creíble. Hasta 60 caracteres: lo controla un test.
- Datos **poco conocidos**. Nada de "¿A o B?", nada de datos que cambian con el tiempo (récords, "el más vendido"), poca historia.
- **Verificá cada dato** antes de agregarlo. Si no se puede confirmar, no va.
- El id de cada pregunta es un hash del texto: si cambiás el texto, cuenta como pregunta nueva. No pasa nada.

## Reglas acordadas de El Pescador

- De 4 a 8 jugadores. Cada uno es pescador 2 veces. Los peces responden en voz alta, en el orden al azar que muestra la app.
- **Botín:** cada azul pescado suma +1. Si el pescador pesca al rojo, pierde el botín. Si pesca a todos los azules, se lo lleva. Puede plantarse cuando quiera.
- **Puntos de los peces:** cada azul que sigue en el agua al final de la ronda suma +1, y el rojo suma +1 si lo pescan.
- **Empates:** se resuelven en voz alta, la app no desempata.
