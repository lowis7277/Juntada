// Las reglas en corto, para el "?" y para el inicio.
export function Rules() {
  return (
    <ol>
      <li><b>Hace falta</b> el juego en la mesa: la pista, las cartas de corredores, un dado y una pieza para cada uno. La app lleva solo los puntos.</li>
      <li><b>Durante la carrera</b>, tocá + o − cuando alguien gana o pierde puntos por una estrella o por el poder de su corredor. Nadie baja de cero.</li>
      <li><b>Cuando termina la carrera</b>, tocá quién salió 1.º y quién 2.º: la app suma lo que vale esa carrera.</li>
      <li><b>Puntos para el 1.º y el 2.º:</b> carrera 1, 3 y 1; carreras 2 y 3, 4 y 2; carrera 4, 5 y 3.</li>
      <li>Son 4 carreras. Gana el que juntó más puntos.</li>
      <li><b>Si tocaste mal</b>, el botón de deshacer vuelve para atrás, de a un paso.</li>
    </ol>
  );
}
