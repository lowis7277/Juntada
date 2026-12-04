// Recorrido de la pantalla de Four Souls: oscurece todo menos una parte (la que tenga
// data-tour="…"), la lleva a la vista y la explica con un globito. Las partes que no están
// en pantalla en ese momento (los botones si no es tu turno, el combate) se saltean.
import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { store } from '../../lib/util';

export interface TourStep { at: string | null; title: string; text: string }

export const TOUR: TourStep[] = [
  { at: 'top', title: 'La barra de arriba', text: 'Queda siempre arriba. Dice de quién es el turno y qué está pasando. A la derecha: el registro con todo lo que pasó, el ? (reglamento oficial, tutorial y este recorrido) y el menú de la sala.' },
  { at: 'acts', title: 'Tus botones', text: 'En tu turno: Atacar, Comprar y Terminar turno. Abajo, cuántos loot, ataques y compras te quedan. Si un botón está apagado, tocalo igual: te dice por qué.' },
  { at: 'duel', title: 'El combate', text: 'Cuando alguien ataca, la pelea queda en grande encima de todo hasta que termina: el personaje contra el monstruo, con qué números pega y las tiradas. Abajo cambia lo que hay que hacer: tirar, responder o elegir. Si la achicás con "Ver la mesa", acá queda un resumen.' },
  { at: 'players', title: 'Los jugadores', text: 'Vida, ataque, plata, cartas en la mano y almas de cada uno. Tocá una fila para ver su personaje, sus objetos y sus almas, o para darle plata. Cuando algo cambia, salta el número (−1 ❤, +3¢).' },
  { at: 'mons', title: 'Los monstruos', text: 'En tu turno, tocá uno para atacarlo; el mazo de al lado ataca a la carta de arriba. Mantené apretada cualquier carta para leerla en grande y en castellano.' },
  { at: 'rooms', title: 'Las habitaciones', text: 'Con Requiem: afectan a todos mientras están en juego. Algunas tienen algo para usar en tu turno (tocalas) y otras se pueden atacar como un monstruo. Si en el turno murió un monstruo, al final podés descartar una.' },
  { at: 'shop', title: 'La tienda', text: 'Tocá un objeto para comprarlo. Cuesta lo que dice al lado de "Tienda".' },
  { at: 'mine', title: 'Lo tuyo', text: 'Tu personaje (si está cargado, te deja jugar un loot más, también en el turno de otro; algunos de las expansiones tienen su propia habilidad: tocalo para usarla) y tus objetos. Tocá un objeto para usarlo.' },
  { at: 'hand', title: 'Tu mano', text: 'Tocá una carta y después "Jugar". Las apagadas no se pueden jugar ahora: tocalas y te dice por qué.' },
  { at: null, title: '¿Respondés?', text: 'Cuando alguien juega algo o tira el dado, a todos les aparece "¿Respondés?" encima de todo, por 15 segundos, con la pila contada de abajo para arriba: quién jugó qué y a qué responde. Lo de arriba se resuelve primero. Abajo ves quién ya pasó y a quién se espera. Con "Ver la mesa" la achicás para mirar y volvés con el botón de arriba.' },
];

const KEY = 'tour.foursouls';
/** [abierto, abrir, cerrar, ¿ya lo vio este celu?] */
export function useTour(): [boolean, () => void, () => void, boolean] {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => !!store.get(KEY, false));
  return [open, () => setOpen(true), () => { store.set(KEY, true); setSeen(true); setOpen(false); }, seen];
}

type Rect = { top: number; left: number; width: number; height: number };
const PAD = 6;

export function Tour({ onClose }: { onClose: () => void }) {
  // Solo los pasos cuya parte está en pantalla al abrirlo.
  const [steps] = useState(() => TOUR.filter((s) => !s.at || document.querySelector(`[data-tour="${s.at}"]`)));
  const [i, setI] = useState(0);
  const [r, setR] = useState<Rect | null>(null);
  const s = steps[i];
  const last = i === steps.length - 1;

  useLayoutEffect(() => {
    const el = s?.at ? document.querySelector<HTMLElement>(`[data-tour="${s.at}"]`) : null;
    if (!el) { setR(null); return; }
    // La barra de arriba ya se ve; lo demás se trae al medio de la pantalla.
    if (!el.closest('.fs-bar')) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    let raf = 0;
    const measure = () => {
      const b = el.getBoundingClientRect();
      const top = Math.max(4, b.top - PAD);
      const bottom = Math.min(window.innerHeight - 4, b.bottom + PAD);
      const n = { top, left: Math.max(4, b.left - PAD), width: Math.min(window.innerWidth - 8, b.width + PAD * 2), height: Math.max(0, bottom - top) };
      setR((o) => (o && o.top === n.top && o.left === n.left && o.width === n.width && o.height === n.height ? o : n));
      raf = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(raf);
  }, [s?.at]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  if (!s) return null;
  // El globito va abajo de la parte si entra; si no, arriba; si no, abajo de todo.
  const vh = window.innerHeight;
  let bubble: CSSProperties = { bottom: 12 };
  if (r) {
    if (vh - (r.top + r.height) >= 190) bubble = { top: r.top + r.height + 10 };
    else if (r.top >= 190) bubble = { bottom: vh - r.top + 10 };
  } else bubble = { top: '35%' };

  return createPortal(
    <div className="fs fs-tour" role="dialog" aria-modal="true" aria-label="Recorrido de la pantalla">
      {r ? <div className="fs-tour-hole" style={{ top: r.top, left: r.left, width: r.width, height: r.height }} /> : <div className="fs-tour-dim" />}
      <div className="fs-tour-bub" style={bubble}>
        <div className="fs-tour-top">
          <small>{i + 1} de {steps.length}</small>
          <button type="button" className="fs-tour-x" onClick={onClose}>Salir</button>
        </div>
        <h3>{s.title}</h3>
        <p>{s.text}</p>
        <div className="fs-tour-btns">
          {i > 0 && <button type="button" className="btn ghost small" onClick={() => setI(i - 1)}>Atrás</button>}
          <button type="button" className="btn small" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Listo' : 'Siguiente'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
