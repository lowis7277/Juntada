// Tutorial de Deep Regrets: cada paso tiene un dibujito animado que muestra lo que explica.
// Se abre la primera vez que este celu juega y después con el botón "?".
import type { CSSProperties } from 'react';
import type { TutorialStep } from '../../components/Tutorial';
import { DAYS } from './cards';
import { DieFace, FishBack, FishCard, RegretCard } from './art';

const st = (i: number) => ({ '--i': i } as CSSProperties);

/** La semana: los días se encienden uno tras otro. */
function Week() {
  return (
    <div className="tt-week">
      {DAYS.map((d, i) => <span key={d} style={st(i)}>{d.slice(0, 3)}</span>)}
    </div>
  );
}

/** Los dados ruedan y caen con su número. */
function Roll() {
  return (
    <div className="tt-roll">
      <span style={st(0)}><DieFace kind="player" v={3} s={46} /></span>
      <span style={st(1)}><DieFace kind="player" v={1} s={46} /></span>
      <span style={st(2)}><DieFace kind="player" v={2} s={46} /></span>
    </div>
  );
}

/** El barco va del Mar al Puerto y vuelve. */
function SeaPort() {
  return (
    <svg className="tt-seaport" viewBox="0 0 240 90" width="240" height="90" aria-hidden="true">
      <rect x="0" y="40" width="240" height="50" rx="8" fill="#123c48" />
      <rect x="0" y="62" width="240" height="28" fill="#0d2440" />
      <path d="M150 40 L150 16 L176 6 L202 16 L202 40 Z" fill="#244a58" />
      <rect x="170" y="22" width="12" height="18" fill="#f5c451" opacity=".85" />
      <rect x="140" y="36" width="96" height="6" fill="#7a5532" />
      <text x="40" y="84" fill="#8fe0e6" fontSize="11" fontWeight="900" fontFamily="Nunito">MAR</text>
      <text x="170" y="84" fill="#f5c451" fontSize="11" fontWeight="900" fontFamily="Nunito">PUERTO</text>
      <g className="tt-boat">
        <path d="M0 0 L34 0 L28 9 L6 9 Z" fill="#c98a4b" />
        <path d="M17 -1 L17 -22 L29 -4 Z" fill="#eaf6f4" />
      </g>
    </svg>
  );
}

/** Pescar: se da vuelta la carta y los dados pagan la dificultad. */
function Fishing() {
  return (
    <div className="tt-fish">
      <div className="tt-flip">
        <span className="tt-flip-a"><FishBack depth={1} size="M" /></span>
        <span className="tt-flip-b"><FishCard id="blackSeabass" small diff={1} /></span>
      </div>
      <div className="tt-pay">
        <span style={st(0)}><DieFace kind="player" v={2} s={34} /></span>
        <b>≥ 1</b>
      </div>
    </div>
  );
}

/** Justos y malditos: el maldito trae un remordimiento. */
function FairFoul() {
  return (
    <div className="tt-ff">
      <FishCard id="flounder" small />
      <span className="tt-ff-foul"><FishCard id="ironCoffin" small /><span className="tt-reg"><RegretCard v={2} small /></span></span>
    </div>
  );
}

/** El Puerto: la plata sube y un pez se monta. */
function Port() {
  return (
    <div className="tt-port">
      <span className="tt-coins"><b style={st(0)}>$</b><b style={st(1)}>$</b><b style={st(2)}>$</b></span>
      <div className="tt-mounts">
        <span>×2</span>
        <span className="tt-mount"><FishCard id="coelacanth" small /></span>
        <span>×2</span>
      </div>
    </div>
  );
}

/** La locura: con más remordimientos, los peces justos valen menos y los malditos más. */
function Madness() {
  return (
    <div className="tt-mad">
      <div className="tt-stack">{[0, 1, 2, 3].map((i) => <span key={i} style={st(i)}><RegretCard v={null} small /></span>)}</div>
      <div className="tt-scale">
        <span className="tt-fair">justos <b>−</b></span>
        <span className="tt-foul">malditos <b>+</b></span>
      </div>
    </div>
  );
}

/** Cómo se usa la pantalla: la bandeja de abajo y las pestañas. */
function Phone() {
  return (
    <div className="tt-phone" aria-hidden="true">
      <div className="tt-ph-sea">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className={i === 1 ? 'on' : ''} />)}</div>
      <div className="tt-ph-dock">
        <span className="tt-ph-dice"><i /><i /><i /></span>
        <span className="tt-ph-btn" />
        <span className="tt-ph-tabs"><i className="on" /><i /><i /><i /></span>
      </div>
      <span className="tt-finger" />
    </div>
  );
}

export const TUTORIAL: TutorialStep[] = [
  {
    title: 'Una semana en el Mar',
    art: <Week />,
    body: <p>El juego dura <b>6 días</b>. Pescás, vendés y comprás. Al final gana el que tiene más valor en peces y plata… sin dejarse comer por los <b>remordimientos</b>.</p>,
  },
  {
    title: 'Cada día tirás tus dados',
    art: <Roll />,
    body: (
      <>
        <p>Al empezar el día, cada uno toca <b>Tirar</b>. Los dados frescos son tu energía: con ellos pescás y bajás de profundidad.</p>
        <p>Los que usás quedan <b>gastados</b> hasta el día siguiente.</p>
      </>
    ),
  },
  {
    title: '¿Mar o Puerto?',
    art: <SeaPort />,
    body: <p>Desde el martes, cada mañana elegís: seguir en el <b>Mar</b> (pescar) o ir al <b>Puerto</b> (vender, montar trofeos y comprar). Por turnos, cada uno hace <b>una acción</b> o pasa.</p>,
  },
  {
    title: 'Pescar',
    art: <Fishing />,
    body: (
      <>
        <p>Tocá un cardumen de tu profundidad o más arriba. Se da vuelta el pez y pagás con dados que <b>sumen al menos su dificultad</b>.</p>
        <p>El dorso muestra el tamaño: los grandes son más difíciles. Si no te alcanza, lo soltás: gastás un dado y robás un cachivache.</p>
      </>
    ),
  },
  {
    title: 'Justos y malditos',
    art: <FairFoul />,
    body: <p>Los peces <b>justos</b> (borde turquesa) son tranquilos. Los <b>malditos</b> (borde violeta) suelen valer más, pero atraparlos o venderlos te da <b>remordimientos</b>.</p>,
  },
  {
    title: 'El Puerto',
    art: <Port />,
    body: (
      <>
        <p><b>Vendé</b> peces por plata (máximo 10 $), <b>montá</b> hasta 3 como trofeos (valen ×2, ×3 y ×2 al final) o <b>comprá</b> cañas, reeles, provisiones y dados.</p>
      </>
    ),
  },
  {
    title: 'Remordimientos y locura',
    art: <Madness />,
    body: (
      <>
        <p>Los remordimientos son <b>secretos</b>. Cuantas más cartas tenés, más <b>locura</b>: los peces justos valen menos, los malditos más, y podés tener más dados.</p>
        <p>Al final, el que suma el mayor valor de remordimientos <b>pierde un pez montado</b>.</p>
      </>
    ),
  },
  {
    title: 'Cómo se usa',
    art: <Phone />,
    body: (
      <ul>
        <li>Abajo están <b>tus dados</b> y lo que podés hacer ahora.</li>
        <li>Con un pez en el anzuelo, <b>arrastrá tus dados</b> hasta la carta para pagarlo.</li>
        <li>En <b>Bote</b> está el tablero de tu pescador: plata, dados, trofeos, caña y reel.</li>
        <li>Las pestañas muestran el <b>Mar</b> (o el Puerto), <b>tu mano</b>, <b>tu bote</b> y <b>qué pasó</b>.</li>
        <li>Arriba aparece un aviso con cada cosa que pasa y por qué.</li>
        <li><b>Mantené apretada</b> cualquier carta para leerla. El botón <b>?</b> vuelve a abrir esta ayuda.</li>
      </ul>
    ),
  },
];
