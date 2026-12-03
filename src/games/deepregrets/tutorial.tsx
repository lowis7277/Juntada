// Tutorial de Deep Regrets: cada paso tiene un dibujito animado que muestra lo que explica.
// Se abre la primera vez que este celu juega y después con el botón "?".
import type { CSSProperties } from 'react';
import type { TutorialStep } from '../../components/Tutorial';
import { DAYS } from './cards';
import { DieFace, FishBack, FishCard, RegretCard } from './art';
import { img } from './img';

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

/** Pasar: el que pasa elige un premio cada vez que lo saltean. */
function Pass() {
  return (
    <div className="tt-pass">
      <span className="tt-pass-a"><img src={img.back('dink')} alt="" draggable={false} /></span>
      <b>o</b>
      <span className="tt-pass-b"><RegretCard v={null} small /></span>
    </div>
  );
}

/** La lata de lombrices, el bote y el salvavidas. */
function Tokens() {
  return (
    <div className="tt-toks">
      <img style={st(0)} src={img.back('worms')} alt="" draggable={false} />
      <img style={st(1)} src={img.back('lifeboat')} alt="" draggable={false} />
      <span style={st(2)} className="tt-ring">🛟</span>
    </div>
  );
}

/** Cómo se usa la pantalla: la barra de arriba queda fija y la página baja con la mesa y lo tuyo. */
function Phone() {
  return (
    <div className="tt-phone tt-page" aria-hidden="true">
      <div className="tt-ph-bar"><i /><b /></div>
      <div className="tt-ph-win">
        <div className="tt-ph-scroll">
          <div className="tt-ph-rows"><i /><i /><i /></div>
          <div className="tt-ph-sea">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</div>
          <div className="tt-ph-mad"><i /><i /><i /></div>
          <div className="tt-ph-board"><span className="tt-ph-dice"><i /><i /><i /></span></div>
          <div className="tt-ph-hand"><i /><i className="on" /><i /><i /></div>
        </div>
      </div>
    </div>
  );
}

export const TUTORIAL: TutorialStep[] = [
  {
    title: 'Una semana en el Mar',
    art: <Week />,
    body: <p>El juego dura <b>6 días</b>, de lunes a sábado. Pescás, vendés y comprás. Al final suman los peces de tu mano, los <b>trofeos</b> montados y la plata… y el que carga con más <b>remordimientos</b> pierde un trofeo.</p>,
  },
  {
    title: 'Cada día tirás tus dados',
    art: <Roll />,
    body: (
      <>
        <p>Al empezar el día, cada uno toca <b>Tirar</b>. Los dados frescos son tu energía: con ellos pescás y bajás de profundidad. Los que usás quedan <b>gastados</b> hasta el día siguiente.</p>
        <p>El que más suma le tira el <b>salvavidas</b> a otro jugador.</p>
      </>
    ),
  },
  {
    title: '¿Mar o Puerto?',
    art: <SeaPort />,
    body: (
      <>
        <p>Cada mañana, el que está en el Mar sube una profundidad. Desde el martes, cada uno elige: quedarse en el <b>Mar</b> (pescar) o ir al <b>Puerto</b> (vender, montar trofeos y comprar). El que estaba en el Puerto vuelve al Mar, a la profundidad I.</p>
        <p>Después, por turnos, cada uno hace <b>una acción</b> o pasa.</p>
      </>
    ),
  },
  {
    title: 'Pescar',
    art: <Fishing />,
    body: (
      <>
        <p>Tocá un cardumen de tu profundidad o más arriba. Se da vuelta el pez de arriba y pagás con dados que <b>sumen al menos su dificultad</b>. Si no te alcanza, o no querés, lo soltás: gastás un dado y robás un <b>cachivache</b>.</p>
        <p>El dorso muestra el tamaño: los grandes son más difíciles. Para bajar, gastás un dado por cada profundidad. Si vaciás un cardumen, robás un remordimiento.</p>
      </>
    ),
  },
  {
    title: 'Justos y malditos',
    art: <FairFoul />,
    body: <p>Los peces <b>justos</b> (borde azul) son de este mundo. Los <b>malditos</b> (borde verde) son abominaciones: hay más cuanto más hondo, y cada uno que <b>vendés</b> te da un remordimiento. Algunos peces hacen cosas al revelarlos, al atraparlos o al comerlos.</p>,
  },
  {
    title: 'El Puerto',
    art: <Port />,
    body: (
      <>
        <p>Al llegar volvés a tirar tus dados, das vuelta tu lata de lombrices y podés descartar un remordimiento.</p>
        <p>En tu turno: <b>vendé</b> peces (máximo 10 $), <b>montá</b> hasta 3 como trofeos (×2, ×3 y ×2 al final, y no se sacan más) o <b>comprá</b> en una tienda (cada una, una vez por día).</p>
      </>
    ),
  },
  {
    title: 'Remordimientos y locura',
    art: <Madness />,
    body: (
      <>
        <p>Cuántas cartas de remordimiento tenés es público y marca tu <b>locura</b>: los peces justos valen menos, los malditos más, y podés tener más dados frescos.</p>
        <p>Lo que vale cada carta (de 0 a 3) es <b>secreto</b>. Al final, el que suma más valor pierde un trofeo.</p>
      </>
    ),
  },
  {
    title: 'Pasar',
    art: <Pass />,
    body: <p>Cuando no podés o no querés hacer nada, pasás y no jugás más ese día. Al pasar, y cada vez que te saltean, elegís: <b>robar un cachivache</b> o <b>descartar un remordimiento</b> al azar. El último que queda juega <b>2 turnos más</b> y termina el día.</p>,
  },
  {
    title: 'Tu lata, tu bote y el salvavidas',
    art: <Tokens />,
    body: (
      <ul>
        <li><b>Lata de lombrices:</b> espiás el pez de arriba de un cardumen y lo dejás arriba o abajo. Se vuelve a dar vuelta en el Puerto, el miércoles y el viernes.</li>
        <li><b>Bote:</b> una vez por partida abandonás el barco y llegás al Puerto en el acto. Al final suma 10 a tus remordimientos.</li>
        <li><b>Salvavidas:</b> −2 a la dificultad de un pez o al precio de una tienda.</li>
      </ul>
    ),
  },
  {
    title: 'Cómo se usa',
    art: <Phone />,
    body: (
      <ul>
        <li>Cada uno juega desde su celu. La <b>barra de arriba</b> queda siempre a la vista: dice qué pasa y tiene los botones de tu turno.</li>
        <li>Lo que hay que resolver ya (tirar los dados, elegir, pagar el pez, bajar) aparece en una <b>capa encima de todo</b>. Con <b>Ver la mesa</b> la achicás y la volvés a abrir desde la barra.</li>
        <li>Bajando está todo lo de la mesa: los <b>jugadores</b> (tocá uno para ver su bote), el <b>Mar</b> y el <b>Puerto</b> con sus tiendas, y la tabla de <b>locura</b>.</li>
        <li>Más abajo, lo tuyo: <b>tu bote</b>, <b>tu mano</b> y <b>tus remordimientos</b>. Tocá una carta para ver qué podés hacer con ella.</li>
        <li><b>Mantené apretada cualquier carta</b> para verla en grande, con lo que dice en castellano.</li>
        <li>El <b>reglamento</b> se abre con el botón <b>?</b> de arriba, cuando lo necesites.</li>
      </ul>
    ),
  },
];
