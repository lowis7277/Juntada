// Tutorial de Heavy is the Crown: se muestra la primera vez que este celu juega y después con el botón "?".
import type { TutorialStep } from '../../components/Tutorial';
import { Crown, CrownCard, KnightBack, SealIcon } from './art';

export const TUTORIAL: TutorialStep[] = [
  {
    title: 'Quedate con la corona',
    art: <Crown s={90} />,
    body: (
      <>
        <p>El <b>rey</b> arranca con 1000 de oro y los <b>nobles</b> con 600. El oro de todos se ve en la mesa.</p>
        <p>El rey siempre es el que más oro tiene: apenas alguien lo pasa, se queda con la corona. <b>Al final de la ronda 4, gana el rey.</b></p>
      </>
    ),
  },
  {
    title: 'Tu sello secreto',
    art: <><SealIcon seal="leal" s={74} /><SealIcon seal="cons" s={74} /></>,
    body: (
      <>
        <p>Al empezar cada ronda, cada noble elige en secreto <b>Lealtad</b> o <b>Conspiración</b>. Es una apuesta.</p>
        <p>Si el rey no cambia en toda la ronda, ganan los Leales. Si cambia, ganan los Conspiradores. Para ver tu sello, mantené apretado el botón de abajo.</p>
      </>
    ),
  },
  {
    title: 'Los turnos',
    art: <><CrownCard id="ratero" /><CrownCard id="impuesto" /></>,
    body: (
      <>
        <p>Empieza el rey, con 3 jugadas. Cada noble tiene 2. Una jugada es <b>jugar una carta</b> o <b>descartarla</b>.</p>
        <p>Tocá una carta de tu mano para ver qué hace y a quién se la jugás. Las del rey son púrpura y las de los nobles, verdes.</p>
      </>
    ),
  },
  {
    title: 'Reacciones y caballeros',
    art: <><CrownCard id="escudo" /><KnightBack w={70} /></>,
    body: (
      <>
        <p>Si te juegan algo encima, la app te avisa y tenés unos segundos para <b>reaccionar</b> con una carta como el Escudo.</p>
        <p>Solo el <b>rey</b> pone caballeros: boca abajo, delante de quien quiera. Protegen de una Traición, pero pueden ser un farol, y se van si cae su corona.</p>
      </>
    ),
  },
  {
    title: 'Negociación y cobro',
    art: <span className="tt-gold">+250 / −100</span>,
    body: (
      <>
        <p>Después de los turnos hay 2 minutos para <b>pasarse oro y cambiar cartas</b>. Prometan lo que quieran: nada obliga a cumplir.</p>
        <p>Antes del cobro el rey puede <b>acusar</b> a un noble. Después se dan vuelta los sellos y cada uno cobra o paga.</p>
      </>
    ),
  },
  {
    title: 'La mesa',
    art: <span className="tt-gold">🩸 ⛓️ ⏳</span>,
    body: (
      <>
        <p>Arriba se sienta el rey y los demás, alrededor, en el orden en que juegan. Tocá un asiento para ver todo lo de ese jugador.</p>
        <p>Una línea roja es una <b>Mala Sangre</b> y una flecha dorada, una <b>deuda</b>. El reloj de arena marca a quién se espera.</p>
      </>
    ),
  },
];
