// Las reglas en corto, para el "?" y para el inicio.
export function Rules() {
  return (
    <ol>
      <li><b>Hace falta</b> papel y algo para escribir para cada uno, mejor un marcador. Juegan de 3 a 7, todos en el mismo equipo. Un solo celu.</li>
      <li><b>El que adivina</b> dice un número del 1 al 5 en voz alta. No toca ni mira el celu: lo tienen los demás.</li>
      <li><b>Los demás</b> tocan ese número, miran la palabra y cada uno escribe en secreto una sola palabra como pista. Si alguien no la conoce, el que adivina dice otro número.</li>
      <li><b>Comparan</b> las pistas sin que las vea el que adivina, y sacan <b>todas</b> las repetidas. También cuentan como repetidas las de la misma familia: "príncipe" y "princesa", o singular y plural.</li>
      <li><b>No vale</b> una pista que sea la misma palabra en otro idioma, de su misma familia, inventada, o que suene igual.</li>
      <li><b>Adivina</b> con las pistas que quedaron: tiene un solo intento, o puede pasar. Si no quedó ninguna pista, pasa.</li>
      <li><b>Si acierta</b>, 1 punto. <b>Si pasa</b>, pierden esa carta. <b>Si se equivoca</b>, pierden esa y la siguiente; en la última carta, pierden un punto.</li>
      <li>En cada ronda adivina el siguiente; si tenía el celu, lo pasa. Son 13 cartas.</li>
      <li><b>Si son 3</b>, cada uno escribe dos pistas distintas, en papeles separados.</li>
    </ol>
  );
}
