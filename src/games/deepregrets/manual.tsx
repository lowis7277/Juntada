// Reglamento de Deep Regrets para consultar en cualquier momento (botón "?").
// Está escrito con nuestras palabras siguiendo el orden del manual del juego (The Angler's Guide).
// Si cambia una regla, se cambia primero en docs/deep-regrets.md y después acá.
import type { ReactNode } from 'react';
import { DIFF_RANGE, FACES, FISH_BY_ID, ITEM_BY_ID, MADNESS_ROWS, MOUNTS, madness } from './cards';

const fish = (id: string) => <b>{FISH_BY_ID[id]?.name ?? id}</b>;
const item = (id: string) => <b>{ITEM_BY_ID[id]?.name ?? id}</b>;
const sign = (n: number) => (n > 0 ? `+${n}` : String(n));

function Sec({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="dr-man-sec" open={open}>
      <summary>{title}</summary>
      <div className="dr-man-b">{children}</div>
    </details>
  );
}

export function Manual() {
  const rows = [0, 1, 4, 7, 10, 13].map((n, i) => ({ r: MADNESS_ROWS[i], m: madness(n) }));
  return (
    <div className="dr-man">
      <Sec title="De qué se trata" open>
        <p>Una semana de pesca: seis días, de lunes a sábado. Cada día tirás tus dados (tu energía), elegís quedarte en el <b>Mar</b> a pescar o ir al <b>Puerto</b> a vender y equiparte, y después se juega por turnos hasta que todos pasan.</p>
        <p>Gana el que más puntos suma al final con los peces de su mano, sus trofeos y su plata. Pero los <b>remordimientos</b> se acumulan: dan locura (que cambia lo que valen los peces) y el que termina con más valor de remordimientos pierde uno de sus trofeos.</p>
      </Sec>

      <Sec title="Lo que tiene cada uno">
        <ul>
          <li>Un tablero de pescador con 3 lugares para trofeos (×{MOUNTS.join(', ×')}) y la plata, de 0 a 10 $.</li>
          <li>3 dados de jugador (caras {FACES.player.join(', ')}).</li>
          <li>Una <b>lata de lombrices</b> y un <b>bote</b>, boca arriba.</li>
          <li>El barco arranca en el Mar, en la profundidad I.</li>
        </ul>
        <p>En el Mar hay 3 profundidades con 3 cardúmenes cada una, de 13 peces boca abajo. El mazo de remordimientos tiene 10 cartas por jugador.</p>
      </Sec>

      <Sec title="Las fases de cada día">
        <ol>
          <li><b>Inicio</b> (no el lunes): avanza el día, el primer jugador pasa al siguiente, se descartan los peces que quedaron boca arriba en el Mar y se aplica lo del día:
            <ul>
              <li>Miércoles y viernes: todos dan vuelta su lata de lombrices boca arriba.</li>
              <li>Jueves: día de pago, todos ganan 2 $.</li>
              <li>Sábado: todos reciben un dado naranja (si no alcanzan, verde; si no, celeste).</li>
            </ul>
            Además, los barcos que están en el Mar suben una profundidad (si no están ya en la I).
          </li>
          <li><b>Refresco:</b> cada uno toma sus dados gastados (y los frescos que quiera), los tira y elige cuáles quedan frescos hasta su máximo de dados (ver Locura). El resto queda gastado. El que más suma en dados frescos (en empate, el primero en el orden) le tira el <b>salvavidas</b> a otro jugador.</li>
          <li><b>Declaración</b> (no el lunes): empezando por el primer jugador, cada uno dice si pasa el día en el Mar o en el Puerto. El que estaba en el Puerto vuelve al Mar en la profundidad I. Si tenés cañas o reeles, equipás una caña y un reel hasta la próxima declaración.</li>
          <li><b>Acciones:</b> por turnos, cada uno hace una acción o pasa (ver abajo).</li>
        </ol>
      </Sec>

      <Sec title="Turnos y pasar">
        <p>En tu turno hacés <b>una acción</b> (según estés en el Mar o en el Puerto) y, antes o después, todas las <b>acciones libres</b> que quieras. Si no podés hacer ninguna acción, tenés que pasar.</p>
        <p>El que pasa ya no juega ese día: ni acciones ni acciones libres. Al pasar, y cada vez que lo saltean en el orden, elige: <b>robar un cachivache</b> o <b>descartar un remordimiento al azar</b>.</p>
        <p>Cuando queda uno solo sin pasar, juega <b>2 turnos más</b> y el día termina, sin más premios por pasar.</p>
      </Sec>

      <Sec title="En el Mar: pescar">
        <p>Necesitás al menos un dado fresco. Pescar tiene cuatro pasos:</p>
        <ol>
          <li><b>Lanzar:</b> elegís un cardumen de tu profundidad o más arriba. Su pez de arriba queda en tu anzuelo; si está boca abajo, se da vuelta para que lo vean todos.</li>
          <li><b>Al revelar:</b> si el pez tiene una habilidad al revelarse, se resuelve ahora.</li>
          <li><b>Pagar:</b> gastás dados que sumen al menos su dificultad. Lo que sobra se pierde. Los dados de jugador van a gastados; los de equipo vuelven a la bolsa. Si no podés o no querés pagar, gastás <b>un dado cualquiera</b> y robás un <b>cachivache</b>; el pez queda boca arriba hasta el día siguiente.</li>
          <li><b>Atrapar:</b> se resuelve su habilidad al atraparlo y va a tu mano, en secreto.</li>
        </ol>
        <p>Si un pez no tiene dificultad, o algo la baja a 0, no hace falta gastar dados. Se intenta un solo pez por acción y ahí termina tu turno.</p>
        <p><b>Sobrepesca:</b> si atrapás el último pez de un cardumen, robás un remordimiento y ese cardumen ya no se puede pescar. Si el Mar queda vacío, el juego termina en el acto.</p>
      </Sec>

      <Sec title="En el Mar: abandonar el barco">
        <p>Una vez por partida, como acción y si no pasaste, das vuelta tu <b>bote</b> y llegás al Puerto en el acto (con todo lo de llegar al Puerto). Por el resto del día solo hacés acciones de Puerto.</p>
        <p>El bote no se vuelve a dar vuelta. Al final suma <b>10</b> a tu valor de remordimientos, pero no cuenta como carta para la locura.</p>
      </Sec>

      <Sec title="En el Mar: acciones libres">
        <ul>
          <li><b>Bajar (plomadas):</b> antes de pescar, gastás un dado cualquiera por cada profundidad que bajás. Te quedás ahí hasta la mañana siguiente.</li>
          <li><b>Lata de lombrices:</b> antes de revelar, la das vuelta para espiar el pez de arriba de un cardumen y dejarlo arriba o mandarlo abajo.</li>
          <li><b>Comer un pez:</b> si tiene habilidad al comer, la usás descartándolo de tu mano, en cualquier momento de la pesca.</li>
          <li><b>Salvavidas:</b> lo descartás para bajar 2 la dificultad de un pez.</li>
          <li><b>Cachivaches y objetos:</b> algunos se usan en el Mar.</li>
        </ul>
      </Sec>

      <Sec title="Los peces">
        <p>El dorso muestra el <b>tamaño</b> (la sombra) y con eso la dificultad posible:</p>
        <table className="dr-man-t">
          <thead><tr><th>Prof.</th><th>Chico</th><th>Mediano</th><th>Grande</th></tr></thead>
          <tbody>{([1, 2, 3] as const).map((d) => <tr key={d}><td>{['I', 'II', 'III'][d - 1]}</td><td>{DIFF_RANGE[d].S}</td><td>{DIFF_RANGE[d].M}</td><td>{DIFF_RANGE[d].L}</td></tr>)}</tbody>
        </table>
        <p>Los grandes suelen valer más por lo que cuestan, y a más profundidad, más difíciles.</p>
        <p>Hay peces <b>justos</b> (borde azul, de este mundo) y <b>malditos</b> (borde verde, abominaciones). Cuanto más hondo, más malditos. Cada maldito que vendés te da un remordimiento.</p>
        <p>Habilidades: <b>persistente</b> (vale mientras está boca arriba), <b>al revelar</b>, <b>al atrapar</b> y <b>al comer</b>. Algunas tiran la <b>moneda</b> (cara o cruz).</p>
        <p>Los <b>cachivaches</b> son pescas chicas (carnada, descuentos…): no son peces, no les afecta la locura y no suman al final. Si el mazo se vacía, no robás nada.</p>
      </Sec>

      <Sec title="En el Puerto">
        <p><b>Al llegar</b> (al declarar o con el bote): volvés a tirar tus dados como en el refresco, das vuelta tu lata de lombrices boca arriba y podés descartar un remordimiento.</p>
        <p>En tu turno hacés <b>una</b> de estas:</p>
        <ul>
          <li><b>Vender:</b> cualquier cantidad de peces de tu mano, por su valor con tu locura. Nunca tenés más de 10 $: lo que sobra se pierde. Por cada maldito vendido robás un remordimiento (después de cobrarlo).</li>
          <li><b>Montar:</b> hasta 3 peces en los lugares libres de tu tablero. No se desmontan ni se reemplazan nunca.</li>
          <li><b>Comprar:</b> en una tienda que no visitaste hoy, pagando 1, 3 o 5 $:
            <ul>
              <li>Cañas y reeles: 1 $ la de arriba; 3 $ mirás 3 y te quedás 1; 5 $ mirás 5 y te quedás 2.</li>
              <li>Provisiones: 1 $ la de arriba; 3 $ mirás 3 y te quedás 2; 5 $ mirás 5 y te quedás 3.</li>
              <li>Dados de equipo: 1, 2 o 3 dados de la bolsa. Los tirás y van a frescos (si te pasás del máximo, a gastados). Al gastarlos vuelven a la bolsa.</li>
            </ul>
          </li>
        </ul>
        <p>Dados de equipo: celeste {FACES.teal.join('·')}, verde {FACES.green.join('·')}, naranja {FACES.orange.join('·')}.</p>
        <p>Acciones libres en el Puerto: usar el salvavidas (−2 $ en una tienda), usar cachivaches y provisiones, y comer peces.</p>
      </Sec>

      <Sec title="Remordimientos">
        <p><b>Robar:</b> tomás la carta de arriba del mazo, la mirás en secreto y la dejás boca abajo. Si el mazo se vacía, se roba del descarte; si también está vacío, le sacás uno al azar a otro jugador.</p>
        <p><b>Descartar:</b> elegís uno tuyo y va boca abajo al descarte. Si varios roban o descartan a la vez, se hace en el orden de turno.</p>
        <p>Dos cosas distintas: la <b>cantidad de cartas</b> es pública y marca tu locura; el <b>valor</b> de cada carta (0 a 3) es secreto y solo cuenta al final.</p>
      </Sec>

      <Sec title="Locura">
        <p>Se mira en todo momento por tu cantidad de cartas de remordimiento:</p>
        <table className="dr-man-t">
          <thead><tr><th>Cartas</th><th>Justos</th><th>Malditos</th><th>Dados máx.</th></tr></thead>
          <tbody>{rows.map(({ r, m }) => <tr key={r}><td>{r}</td><td>{sign(m.fair)}</td><td>{sign(m.foul)}</td><td>{m.maxDice}</td></tr>)}</tbody>
        </table>
        <ul>
          <li>El cambio de valor vale para vender y para el puntaje final. Un pez nunca vale menos de 0.</li>
          <li>El máximo de dados solo se mira al refrescar o conseguir dados. Si tu locura baja, no devolvés los que ya tenés frescos.</li>
          <li>En la última fila, cada tienda te cuesta 1 $ menos: la más barata sale gratis.</li>
        </ul>
      </Sec>

      <Sec title="El final">
        <p>El juego termina el sábado, cuando todos pasaron (o antes, si el Mar queda vacío).</p>
        <ol>
          <li>Todos muestran sus remordimientos y suman su valor (+10 si dieron vuelta el bote). El de mayor valor descarta un trofeo: con 2 jugadores, el de menor valor; con más, el de mayor valor (calculado como en el puntaje).</li>
          <li>Puntaje: los peces de la mano por su valor con tu locura, los montados por su valor con tu locura multiplicado por su lugar, y 1 punto cada 2 $.</li>
          <li>Empate: gana el de menor valor de remordimientos; si siguen, el de menos cartas; si siguen, empatan.</li>
        </ol>
      </Sec>

      <Sec title="Casos especiales">
        <ul>
          <li>{fish('styeEel')}, {fish('gulperEel')}, los pulpos y el {fish('kraken')}: los dados exactos que piden se gastan aunque algo baje la dificultad a 0.</li>
          <li>{fish('amulet')}: no se vende ni suma. Te da el dado del Presagio, que tirás y usás como un dado de jugador. Si lo descartás, perdés el dado.</li>
          <li>{fish('colossalSquid')}, {fish('gloomOrphan')} y {fish('parasiticLarvae')}: se venden y se montan normalmente, y al hacerlo pierden su habilidad. Si los tenés boca arriba, suman al final.</li>
          <li>{fish('deepDealer')}, {fish('tidalTrafficker')} y {fish('profoundPeddler')}: después de resolverlos y descartarlos, termina tu turno, sin gastar dados ni robar cachivache.</li>
          <li>{fish('eversquid')} y {fish('orca')}: suman normalmente al final.</li>
          <li>{fish('humpback')} y {fish('whaleRoca')}: si salen al pescar, podés volver a pescar. Si los reveló un objeto o habilidad, seguís tu turno después de resolverlos.</li>
          <li>{fish('plug')}: al revelarlo termina tu turno. Desde ahí, al empezar cada turno se descarta el pez de arriba del primer cardumen con peces (de izquierda a derecha y de arriba abajo). Si el Mar se vacía, termina el juego.</li>
          <li>{fish('seaMonkey')}: si tenés menos remordimientos que jugadores, elegís a quién se los das.</li>
          <li>Tiburones: descartar un pez chico no es parte del pago; pasa después de atraparlo, y solo si tenés uno.</li>
          <li>{fish('whisperingSkull')}: no se vende ni suma. Te deja espiar un pez, pero no mandarlo abajo como la lata.</li>
          <li>{item('boneWheel')}: los puntos que te sobran quedan en el dado (lo girás a un valor menor en vez de gastarlo).</li>
          <li>{item('cloche')}: se usa en el Mar o en el Puerto y no es una acción. El pez que pongas ahí no se saca más.</li>
          <li>{item('rodDead')}: elegís si se activa cada habilidad. Si no activás la de un pez sin dificultad (como la ballena), se descarta y termina tu turno.</li>
        </ul>
      </Sec>
    </div>
  );
}
