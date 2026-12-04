// El reglamento de Four Souls, corto, en la hoja de "?". El detalle está en docs/four-souls.md.
export function Manual() {
  return (
    <div className="fs-manual">
      <h3>Cómo se gana</h3>
      <p>Gana el primero que junta <b>4 almas</b>. Algunos jefes valen 2. También dan almas Lost Soul, The Chest, Pandora's Box, The Bone y, si se juega con ellas, las almas bonus (25¢, 10 cartas de loot o 2 objetos de Guppy).</p>
      <h3>El turno</h3>
      <ol>
        <li><b>Inicio:</b> se recargan tu personaje y tus objetos, y looteás 1.</li>
        <li><b>Acción:</b> jugá 1 loot, atacá 1 vez y comprá 1 vez (10¢), en cualquier orden. Activar tu personaje te deja jugar otro loot. Para atacar, comprar o terminar, la pila tiene que estar vacía.</li>
        <li><b>Final:</b> todos se curan del todo y se terminan los efectos "hasta el final del turno". Si tenés más de 10 cartas, descartás hasta 10.</li>
      </ol>
      <h3>La pila</h3>
      <p>Los loot, las habilidades de los objetos, las tiradas, los ataques y las compras van a la pila. Antes de que se resuelva cada cosa, todos ven la misma ventana para responder (15 segundos, o hasta que todos pasan). Se resuelve de arriba hacia abajo.</p>
      <h3>Atacar</h3>
      <p>Elegís un monstruo o la de arriba del mazo. Tirás: si sacás su evasión o más, le hacés tu ataque en daño; si no, te hace su ataque. Se repite hasta que muere uno. Si al atacar el mazo sale un evento o una maldición, se juega y el ataque termina.</p>
      <h3>Morir</h3>
      <p>Descartás 1 loot, perdés 1¢, se destruye 1 objeto que no sea eterno y se desactivan tu personaje y tus objetos. Se pierden las maldiciones. Si era tu turno, termina. Volvés con la vida llena al final del turno.</p>
      <h3>Expansiones</h3>
      <p>Se eligen al armar la partida: Gold Box, Four Souls+, Requiem, Warp Zone y las promos. Sus cartas se mezclan con las del juego base.</p>
      <ul>
        <li><b>Personajes con habilidad propia:</b> en vez del loot de más, tienen otra habilidad que se activa como un objeto (tocá tu personaje).</li>
        <li><b>Habitaciones (Requiem):</b> afectan a todos mientras están en juego. Algunas se usan en tu turno y otras se atacan como un monstruo. Al final del turno, si murió un monstruo, el jugador activo puede descartar una.</li>
        <li><b>Emboscadas (Warp Zone):</b> loot que se juega en cualquier momento y se pone como monstruo en la mesa.</li>
        <li><b>Huevos y contadores:</b> se ven al lado de cada jugador y debajo de cada monstruo.</li>
      </ul>
      <h3>Otras cosas</h3>
      <ul>
        <li><b>↷</b> = activar (lo desactiva hasta que se recargue). <b>$</b> = se paga cada vez.</li>
        <li><b>Eterno:</b> no se puede destruir ni robar.</li>
        <li><b>Trinket:</b> un loot que queda en juego como objeto.</li>
        <li><b>Prevenir daño:</b> se usa la próxima vez que recibís daño, y dura hasta el final del turno.</li>
        <li><b>Monstruos sagrados y malditos:</b> sus efectos funcionan aunque nadie los ataque.</li>
        <li><b>Dar plata:</b> abrí la fila de un jugador. El trato se arregla en voz alta.</li>
      </ul>
    </div>
  );
}
