// Tutorial de Hilt: se muestra la primera vez que este celu juega y después con el botón "?".
import type { TutorialStep } from '../../components/Tutorial';
import { CardFace, Chip } from './art';

const plus = <b className="tt-op">+</b>;

export const TUTORIAL: TutorialStep[] = [
  {
    title: 'Ganá fichas',
    art: <><Chip color="rojo" size={40} /><Chip color="rojo" size={40} /><Chip color="rojo" size={40} /><b className="tt-op">o</b><Chip color="rojo" size={40} /><Chip color="azul" size={40} /><Chip color="oro" size={40} /></>,
    body: <p>Se juegan batallas y cada una da una ficha. Gana el juego quien junta <b>3 fichas del mismo color</b> o <b>una de cada color</b>.</p>,
  },
  {
    title: 'Una batalla',
    art: <><CardFace id="favor" w={56} /><Chip color="azul" size={40} /></>,
    body: (
      <>
        <p>Quien tiene el <b>Favor</b> elige qué ficha se juega. Después, por turnos, cada uno <b>juega una carta</b> o <b>pasa</b>.</p>
        <p>Si pasás, no jugás más en esa batalla, pero lo que bajaste sigue sumando.</p>
      </>
    ),
  },
  {
    title: 'Gana la fuerza más alta',
    art: <><CardFace id="5.0" w={52} />{plus}<CardFace id="3.0" w={52} /><b className="tt-op">= 8</b></>,
    body: (
      <>
        <p>Cuando todos pasaron, gana quien suma más. Se lleva la ficha y el Favor, que vale 1 en la batalla siguiente.</p>
        <p>Si hay empate, gana quien jugó <b>menos cartas</b>.</p>
      </>
    ),
  },
  {
    title: 'Cuidá tus cartas',
    art: <><CardFace id="10.0" w={52} /><CardFace id="6.0" w={52} /><CardFace id="2.0" w={52} /></>,
    body: (
      <>
        <p>Arrancás con 10 cartas y <b>no se roban más</b> entre batallas: lo que gastás ahora te falta después.</p>
        <p>Cuando solo a uno le quedan cartas, se reparte de nuevo: 10 más una por cada ficha que tengas.</p>
      </>
    ),
  },
  {
    title: 'Cartas de destino',
    art: <><CardFace id="fury.0" w={44} /><CardFace id="winter.0" w={44} /><CardFace id="crows.0" w={44} /><CardFace id="bait.0" w={44} /></>,
    body: (
      <ul>
        <li><b>Fury</b> duplica tus cartas de fuerza. <b>Legend</b> vale 10.</li>
        <li><b>Winter</b> deja toda carta de fuerza en 1, para todos.</li>
        <li><b>Bait</b> te devuelve a la mano una carta de fuerza que jugaste.</li>
        <li><b>Crows</b> termina la batalla ya. <b>Doves</b> también, pero nadie gana.</li>
      </ul>
    ),
  },
  {
    title: 'Cómo se usa',
    art: <><CardFace id="4.0" w={52} corner /><CardFace id="fury.1" w={52} corner /></>,
    body: (
      <ul>
        <li><b>Tocá</b> una carta de tu mano: te dice qué hace y cuánto quedarías sumando. Para bajarla, tocá <b>Jugar</b>.</li>
        <li><b>Mantené apretada</b> cualquier carta, también las de la mesa, para verla en grande.</li>
        <li>Tocá a un jugador para ver todas las cartas que jugó.</li>
        <li>El botón <b>?</b> de arriba vuelve a abrir esta ayuda.</li>
      </ul>
    ),
  },
];
