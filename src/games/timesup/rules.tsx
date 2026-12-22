// Las reglas en corto, para el "?" y para el inicio.
export function Rules() {
  return (
    <ol>
      <li><b>Hace falta</b> un solo celu y al menos 4 personas, en equipos.</li>
      <li><b>En tu turno</b> agarrás el celu y hacés que tu equipo adivine todos los personajes que pueda antes de que suene. Cada uno vale 1 punto.</li>
      <li>Después le toca a otro equipo. Los que quedaron sin adivinar siguen en juego. En cada equipo va rotando el que describe.</li>
      <li><b>Son tres rondas con los mismos personajes.</b> Cada una termina cuando se adivinaron todos.</li>
      <li><b>Ronda 1, hablando:</b> decí lo que quieras, menos el nombre, una parte del nombre, letras o rimas. Pueden arriesgar las veces que quieran. No se puede pasar.</li>
      <li><b>Ronda 2, una sola palabra:</b> una palabra por personaje, y la podés repetir. Tienen un solo intento: si le erran o se te escapa otra palabra, tocá "Pasar".</li>
      <li><b>Ronda 3, solo mímica:</b> gestos y ruidos, sin hablar. También un solo intento.</li>
      <li>Los que pasaste vuelven al mazo cuando termina tu turno.</li>
      <li><b>Al sonar</b>, si marcaste uno de más, tocalo para sacarlo. Si justo lo dijeron, también se puede sumar.</li>
      <li><b>Personajes propios:</b> antes de empezar pueden escribir los suyos. Quedan guardados en el celu y los nuevos entran seguro.</li>
      <li>Gana el equipo con más puntos entre las tres rondas.</li>
    </ol>
  );
}
