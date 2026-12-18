// Tutorial de LAIRS: aparece la primera vez que este celu juega y después desde el "?".
import type { CSSProperties } from 'react';
import type { TutorialStep } from '../../components/Tutorial';
import { img, type Tok } from './img';

const st = (i: number) => ({ '--i': i } as CSSProperties);
function Toks({ list }: { list: Tok[] }) {
  return <div className="tt-lr-toks">{list.map((t, i) => <img key={t + i} src={img.tok(t)} alt="" style={st(i)} />)}</div>;
}
function Cubes() {
  return <div className="tt-lr-cubes">{['w', 'w', 'w', 'w', 'y', 'g'].map((c, i) => <i key={i} className={`lr-cube ${c}`} style={st(i)} />)}</div>;
}
function Mini() {
  // Un mapa que se va descubriendo de a una casilla.
  return (
    <svg className="tt-lr-map" viewBox="0 0 150 100" width="180" height="120" aria-hidden="true">
      {[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={c * 30} y={r * 33} width={29} height={32} rx={3} className={r === 1 && c < 4 ? 'k' : 'u'} style={st(c)} />))}
      <line x1={0} y1={33} x2={120} y2={33} className="w" />
      <line x1={30} y1={66} x2={90} y2={66} className="w" />
      <image href={img.tok('orange')} x={92} y={36} width={26} height={26} className="p" />
    </svg>
  );
}

export const TUTORIAL: TutorialStep[] = [
  { title: 'Dos laberintos', art: <Toks list={['start', 'chest', 'blob', 'pit', 'exit']} />, body: <p>Cada uno arma un laberinto secreto en su celu. Después, por turnos, <b>explorás el del otro</b>: buscás Cofres, peleás Monstruos y escapás por la Salida.</p> },
  { title: 'Armar', art: <Toks list={['wall', 'chest', 'blob']} />, body: <p>Elegí una pieza y tocá una casilla para ponerla. Tocá entre dos casillas para poner una pared (17 a 20). La app te avisa si algo no vale: cuando todo está bien, tocá <b>Listo</b>. Si no tenés ganas, <b>Al azar</b>.</p> },
  { title: 'Tu mapa se dibuja solo', art: <Mini />, body: <p>Empezás en el Inicio del otro. Cada casilla que pisás o espiás aparece en tu mapa con sus paredes y lo que hay. Tocá una casilla vecina para <b>avanzar</b> o <b>espiar</b>.</p> },
  { title: 'Tus cubos', art: <Cubes />, body: <p>Cada acción se paga con cubos. El <b>amarillo</b> sirve para correr y retroceder, el <b>verde</b> para espiar. Los gastados vuelven al empezar tu turno; los cansados tardan uno más. Podés guardar hasta 3 para el turno que viene.</p> },
  { title: 'Peligros', art: <Toks list={['blob', 'pit']} />, body: <p>Si caés en un peligro sin conocerlo, te golpea. Para pelear o desarmar, cada cubo es un dado. Si espiás antes, entrás sin golpe pero tenés que pelear ahí mismo.</p> },
  { title: 'Tesoros y salida', art: <Toks list={['chest', 'exit']} />, body: <p>Cada Cofre da 2 tesoros (uno secreto y uno de la vista). Con 3 Cofres, 3 Monstruos o 2 y 2, podés salir: el primero suma 4 y el otro juega un último turno. Mantené apretado un tesoro para leerlo.</p> },
];
