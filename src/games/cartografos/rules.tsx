// Las reglas en corto, para el "?" y para el inicio.
export function Rules() {
  return (
    <ol>
      <li><b>Hace falta</b> un mapa impreso y un lápiz para cada uno. La app reemplaza las cartas: un solo celu, en el medio de la mesa.</li>
      <li><b>Cada turno</b> sale una carta y todos dibujan a la vez en su mapa: eligen un terreno y una forma. Se puede girar y dar vuelta. No puede salirse ni pisar algo ocupado; las montañas y el precipicio cuentan como ocupados.</li>
      <li><b>Si no te entra</b> ninguna forma, dibujá un cuadrado solo donde quieras, del terreno que quieras.</li>
      <li><b>Ruina:</b> la forma que sale después tiene que tapar una ruina. Si no podés, dibujá un cuadrado solo donde quieras.</li>
      <li><b>Emboscada:</b> pasan los mapas y cada uno dibuja monstruos en el mapa del vecino.</li>
      <li><b>Monedas:</b> marcá una si la forma que elegiste trae moneda, o si completás los 4 lados de una montaña.</li>
      <li><b>Fin de la estación:</b> cuando se llena el tiempo, cada uno suma los 2 objetivos que tocan, +1 por cada moneda marcada y −1 por cada espacio vacío que toca un monstruo. Las monedas vuelven a sumar en cada estación.</li>
      <li><b>Tocar</b> es compartir un lado; en diagonal no vale. Un <b>grupo</b> son espacios del mismo terreno unidos por los lados.</li>
      <li>Son 4 estaciones. Gana el que juntó más estrellas.</li>
      <li><a href="https://cdn.shopify.com/s/files/1/0525/7753/4134/files/CART-Rulebook-Web.pdf" target="_blank" rel="noreferrer">Reglamento oficial (PDF, en inglés)</a></li>
    </ol>
  );
}
