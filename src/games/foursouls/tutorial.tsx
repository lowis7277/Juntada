// Tutorial de Four Souls: lo justo para arrancar. Se abre solo la primera vez en cada celu.
import type { TutorialStep } from '../../components/Tutorial';
import { img } from './img';

const pic = (id: string) => <img src={img.card(id)} alt="" style={{ width: 110, borderRadius: 8, margin: '0 auto', display: 'block' }} />;

export const TUTORIAL: TutorialStep[] = [
  { title: 'Juntá 4 almas', art: pic('m/monstro'), body: <p>Gana el primero que junta <b>4 almas</b>. Casi todas salen de matar a los jefes (los monstruos con el ícono de alma).</p> },
  { title: 'Tu turno', art: pic('l/a-nickel'), body: <p>Al empezar, robás 1 loot. Después podés <b>jugar 1 loot</b>, <b>atacar 1 vez</b> y <b>comprar 1 vez</b> (10¢), en el orden que quieras. Arriba de todo están los botones.</p> },
  { title: 'Tu personaje', art: pic('c/isaac'), body: <p>Si está cargado, te deja jugar <b>un loot más</b>, incluso en el turno de otro. Se activa solo cuando jugás un loot sin tener jugadas. Se recarga al empezar tu turno.</p> },
  { title: 'Atacar', art: pic('l/dice-shard'), body: <p>Elegís un monstruo y tirás: con su evasión o más, le pegás; si no, te pega él. Se repite hasta que muere uno de los dos. Al morir, el monstruo da su recompensa.</p> },
  { title: '¿Respondés?', art: pic('c/the-d6'), body: <p>Cuando alguien juega algo o tira un dado, a todos les aparece la misma ventana por <b>15 segundos</b>. Podés responder con un loot o un objeto (por ejemplo, volver a tirar un dado) o tocar <b>Paso</b>. Lo último que se juega se resuelve primero.</p> },
  { title: 'Expansiones', art: pic('c/the-capricious'), body: <p>Si se juega con expansiones, hay personajes con <b>su propia habilidad</b> (tocá tu personaje para usarla), <b>habitaciones</b> que cambian las reglas para todos y cartas con contadores o huevos. Todo se explica manteniendo apretada la carta.</p> },
  { title: 'Leé las cartas', art: pic('t/the-d20'), body: <p>Mantené apretada cualquier carta para leerla en grande, en castellano. Tocá tus objetos para usarlos. Si morís, pagás: un loot, 1¢ y un objeto, y volvés al final del turno.</p> },
];
