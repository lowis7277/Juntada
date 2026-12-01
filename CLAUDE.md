# Juntada — guía para Claude

Juntada es una app web (PWA) para jugar **en persona**, cada uno desde su celu. Una sala central y juegos que se enchufan. El primero es **El Pescador**. La usan dos personas que programan con Claude, así que esta guía es el acuerdo común: seguila aunque el pedido no la mencione.

Publicada en GitHub Pages: https://lowis7277.github.io/Juntada/. **Todo lo que entra a `main` se publica solo**, así que nunca se trabaja directo en `main`.

## Cómo trabajamos (obligatorio)

1. Antes de tocar nada: `git switch main`, `git pull`, y después `git switch -c tipo/descripcion-corta` (por ejemplo `juego/impostor` o `fix/reconexion`).
2. Commits chicos y con mensaje en español.
3. Probalo (ver "Cómo probar") antes de abrir el PR.
4. Abrí un pull request con `gh pr create` y completá la plantilla. El otro lo revisa y lo aprueba. `main` está protegida: sin PR aprobado no entra.
5. No hagas merge de tu propio PR sin aprobación, ni fuerces un push a `main`.
6. Si el cambio toca la sala (`js/host.js`, `js/net.js`, `js/app.js`, `js/util.js`, `css/app.css`), decilo en el PR: afecta a todos los juegos.

## Estructura

```
index.html                 carga todo, sin build
css/app.css                estilos de toda la app (tokens en :root)
js/util.js                 J.store, J.fx (sonido/vibración), J.wake, J.hold y J.overlay ("mantener para ver")
js/art.js                  arte SVG original (peces, lago, logo, íconos)
js/net.js                  PeerJS: HostNet (anfitrión) y ClientNet (jugadores), pings y reconexión
js/host.js                 J.Host: estado de la sala y del juego, vistas por jugador, puntos de la noche
js/app.js                  pantallas (inicio, sala, juego), modo prueba, sesión y recuperación
js/games/pescador.js       El Pescador
js/games/pescador-preguntas.js   preguntas [categoría, pregunta, respuesta]
sw.js, manifest.webmanifest, icon*  PWA
```

Sin frameworks ni npm: JavaScript plano con un global `J`. Las librerías externas van por CDN con versión fija (hoy solo `peerjs@1.5.4` en unpkg).

## Arquitectura (lo que no hay que romper)

- **El anfitrión manda.** Su celu tiene el estado (`J.Host`) y lo guarda en `localStorage` para recuperar la partida si recarga. Los demás solo mandan acciones y reciben su vista.
- **Cada jugador recibe solo lo que puede ver.** `view(estado, pid)` arma una vista por jugador: nunca mandes datos secretos de otros (ej. al pescador jamás le llega la respuesta ni quién es el rojo). Todo lo secreto se decide en el anfitrión.
- **Las acciones llevan la ronda (`ti`)** para que un doble toque o una acción vieja no avancen dos veces.
- **Redibujo:** las pantallas se rearman con `innerHTML` en cada vista nueva. El estado de UI local (selección, carta abierta) va en `api.local`, que sobrevive entre redibujos.
- **Sonido y vibración** van en `feedback(vistaAnterior, vista, api)`, disparados por el contador `ev.n`. Ninguna vibración puede depender de un dato secreto (delataría al jugador).

## Cómo agregar un juego

1. Creá `js/games/<id>.js` y registralo con `J.registerGame({...})`:
   - Datos: `id`, `name`, `tagline`, `min`, `max`, `lateJoin` y `rulesHTML`, más `art()`, que devuelve el SVG de la tarjeta.
   - Lógica, que corre en el anfitrión:
     - `create(ids, {debug})` → estado
     - `act(estado, pid, accion, {isHost})` → `true` si cambió
     - `view(estado, pid, {isHost})`
     - `isDone(estado)` y `results(estado)` → `[{id, score}]` ordenado
   - Pantalla, que corre en cada celu: `render(root, vista, api)` y, opcional, `feedback(...)` y `debug(estado)`, que alimenta la barra del modo prueba.
2. Sumá el `<script>` en `index.html` (antes de `js/app.js`).
3. Sumá el archivo a `SHELL` en `sw.js` y subí el número de `CACHE` (`juntada-v2`, `v3`…).
4. `api` trae: `me`, `isHost`, `debug`, `name(id)`, `send(accion)`, `backToRoom()`, `rerender()`, `local` y `night`.

Cada juego decide si se puede entrar a mitad de partida (`lateJoin`). El Pescador no lo permite.

## Cómo probar

- Servidor local: `python -m http.server 8765` en la raíz del repo (en Mac, `python3`). También está en `.claude/launch.json` para el panel de previsualización.
- **Modo prueba:** `http://localhost:8765/?debug` → "Probar" crea una sala falsa con 4 a 8 jugadores. La barra de arriba cambia de jugador y marca al pescador y al rojo.
- **Online real:** varias pestañas con `?p=a`, `?p=b`… Cada una usa su propio almacenamiento, así que funcionan como celus distintos. Una crea la sala y las otras se unen con el código. Usa el servidor público de PeerJS, así que hace falta internet.
- Probá en vista de celular (unos 375 px de ancho): la app se usa en vertical.
- Revisá la consola: no tiene que haber errores.

## Estilo y contenido

- Textos de la interfaz en **español rioplatense con voseo** ("tocá", "mantené"), cortos y claros.
- Estética: lago de noche, peces en SVG propios, botones grandes para el pulgar. Colores siempre con las variables de `:root` en `css/app.css`.
- Todo el contenido tiene que ser **original**: arte, textos y preguntas. Nada copiado de juegos existentes.

### Preguntas de El Pescador

- Respuestas **cortas y abiertas** (un número, un nombre, un lugar), para que los azules puedan mentir creíble.
- Datos **poco conocidos**. Nada de "¿A o B?", nada de datos que cambian con el tiempo (récords, "el más vendido"), poca historia.
- **Verificá cada dato** antes de agregarlo. Si no se puede confirmar, no va.
- El id de cada pregunta es un hash del texto: si cambiás el texto, cuenta como pregunta nueva. No pasa nada.

## Reglas acordadas de El Pescador

- De 4 a 8 jugadores. Cada uno es pescador 2 veces. Los peces responden en voz alta, en el orden al azar que muestra la app.
- **Botín:** cada azul pescado suma +1. Si el pescador pesca al rojo, pierde el botín. Si pesca a todos los azules, se lo lleva. Puede plantarse cuando quiera.
- **Puntos de los peces:** cada azul que sigue en el agua al final de la ronda suma +1, y el rojo suma +1 si lo pescan.
- **Empates:** se resuelven en voz alta, la app no desempata.
- **Puntos de la noche:** cada juego terminado da 3, 2 y 1 a los tres primeros (los empatados reciben lo mismo).
