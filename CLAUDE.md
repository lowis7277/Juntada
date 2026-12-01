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
src/core/host.ts               Host: estado de la sala y del juego, vistas por jugador, puntos de la noche
src/net/peer.ts                PeerJS: HostNet (anfitrión) y ClientNet (jugadores), pings y reconexión
src/lib/util.ts                almacenamiento, azar, nombres, posiciones con empate
src/lib/fx.ts                  sonidos sintetizados, vibración, pantalla encendida
src/components/art.tsx         arte SVG original (peces, anzuelo, lago, logo, íconos)
src/components/Hold.tsx        burbujas y botón de "mantener apretado para ver"
src/styles/app.css             estilos de toda la app (tokens en :root)
src/games/index.ts             registro de juegos (GAME_LIST)
src/games/pescador/            El Pescador: logic.ts (reglas), Screen.tsx (pantallas), preguntas.ts, index.tsx y tests
src/games/cargo/               Cargo de Conciencia: content.ts (criaturas, culpas, equipo), logic.ts, Screen.tsx, art.tsx, cargo.css y tests
```

## Arquitectura (lo que no hay que romper)

- **El anfitrión manda.** Su celu tiene el estado (`Host`) y lo guarda en `localStorage` para recuperar la partida si recarga. Los demás solo mandan acciones y reciben su vista.
- **Cada jugador recibe solo lo que puede ver.** `view(estado, pid)` arma una vista por jugador: nunca mandes datos secretos de otros. Por ejemplo, al pescador jamás le llega la respuesta ni quién es el rojo. Todo lo secreto se decide en el anfitrión. Esto tiene tests: mantenelos.
- **La lógica del juego no depende de React ni del navegador** (`logic.ts`), así se puede testear.
- **Las acciones llevan la ronda (`ti`)** para que un doble toque o una acción vieja no avancen dos veces.
- **Estado de pantalla:** va en `useState` dentro del componente del juego. La app monta la pantalla con `key = jugador`, y El Pescador usa `key = ronda` para que todo arranque de cero en cada ronda.
- **Sonido y vibración** van en `feedback(vistaAnterior, vista, api)`, disparados por el contador `ev.n`. Ninguna vibración puede depender de un dato secreto: delataría al jugador.

## Cómo agregar un juego

1. Creá `src/games/<id>/` con:
   - `logic.ts`: estado, acciones y vistas tipados, con las funciones `create`, `act`, `view` y `results`.
   - `Screen.tsx`: las pantallas, que reciben `{ view, api }`.
   - `index.tsx`: exporta el `GameDef` (ver `src/core/types.ts`).
   - `logic.test.ts`: tests de las reglas y de que nadie vea lo que no debe.
2. Sumalo a `GAME_LIST` en `src/games/index.ts`.
3. `api` trae: `me`, `isHost`, `debug`, `name(id)`, `send(accion)`, `backToRoom()` y `night`.

Cada juego decide si se puede entrar a mitad de partida (`lateJoin`). El Pescador no lo permite.

## Cómo probar

- `npm run dev` y abrí `http://localhost:8765/Juntada/?debug`. "Probar" crea una sala falsa con 4 a 8 jugadores. La barra de arriba cambia de jugador y marca al pescador y al rojo. También está en `.claude/launch.json` para el panel de previsualización.
- **Online real:** varias pestañas con `?p=a`, `?p=b`… Cada una usa su propio almacenamiento, así que funcionan como celus distintos. Una crea la sala y las otras se unen con el código. Usa el servidor público de PeerJS, así que hace falta internet.
- Probá en vista de celular (unos 375 px de ancho): la app se usa en vertical.
- Revisá la consola: no tiene que haber errores.

## Estilo y contenido

- Textos de la interfaz en **español rioplatense con voseo** ("tocá", "mantené"), cortos y claros.
- Estética: lago de noche, peces en SVG propios, botones grandes para el pulgar. Colores siempre con las variables de `:root` en `src/styles/app.css`.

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
- **Puntos de la noche:** cada juego terminado da 3, 2 y 1 a los tres primeros (los empatados reciben lo mismo).

## Reglas de Cargo de Conciencia

Juego de pesca con riesgo, culpas y desvarío. Las mecánicas siguen las de un juego de mesa de pesca existente; **nombres, criaturas, textos, culpas, equipo y arte son propios** (ambientación: pueblo de pesca patagónico, con folclore de acá). No copiar cartas ni textos del original.

- De 2 a 5 jugadores, 6 días (lunes a sábado). Cada uno arranca con 3 dados, la lata de lombrices y el gomón.
- **Cada día:** arranque (miércoles y viernes se llena la lata, jueves +$2, sábado un dado de aparejo), ánimo (se tiran los dados gastados), salvavidas (el que suma más en frescos se lo da a otro), mar o muelle (en orden; el lunes todos al mar; el que estuvo en el muelle vuelve a la orilla) y turnos hasta que todos pasan. El último que queda tiene dos turnos más.
- **Mar:** 3 honduras × 3 cardúmenes de 13. Se ve el tamaño antes de destapar. Pagar la dificultad con dados frescos o soltar (gastás un dado y robás resaca). Vaciar un cardumen da una culpa.
- **Muelle:** vender (engendros dan culpa, tope $10), colgar hasta 3 trofeos (×2, ×2, ×3) o una tienda por turno ($1, $3 o $5).
- **Desvarío** según la cantidad de culpas: cambia el valor de lo de ley y de los engendros, y cuántos dados frescos entran.
- **Final:** bodega + pared + plata. El que carga más culpa (+10 si usó el gomón) descuelga un trofeo: el de menos valor con 2 o 3 jugadores, el de más con 4 o 5. Desempata menos culpa y, después, menos cartas de culpa.
- **Números elegidos por nosotros** (el manual no los dejaba leer, se pueden ajustar en `content.ts`): tabla de desvarío, caras de los dados de aparejo, día de pago, salvavidas −2 y la regla del trofeo según cantidad de jugadores.
