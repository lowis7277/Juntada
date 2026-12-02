// Cola de avisos en grande ("Tu turno", la carta que alguien jugó, un canto del Truco…).
// Regla de la app: los avisos se cierran tocándolos, nunca solos. Si se juntan varios,
// se ven de a uno: cada toque pasa al siguiente y abajo se ve cuántos quedan.
import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Item = { id: number; node: ReactNode; cls: string };

let items: Item[] = [];
let nextId = 1;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const avisos = {
  /** Suma un aviso al final de la cola. `cls` va en la capa que lo envuelve (por ejemplo `dim` para oscurecer el fondo). */
  push(node: ReactNode, cls = '') { items = [...items, { id: nextId++, node, cls }]; emit(); },
  /** Cierra el aviso que se está viendo y muestra el siguiente. */
  next() { if (!items.length) return; items = items.slice(1); emit(); },
  /** Vacía la cola (por ejemplo al cambiar de jugador en el modo prueba). */
  clear() { if (!items.length) return; items = []; emit(); },
  /** La cola actual; el primero es el que se ve. */
  list(): readonly Item[] { return items; },
};

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const snapshot = () => items;

/** Capa que muestra el primer aviso de la cola. Con `hidden` (por ejemplo en pausa) la cola espera. */
export function AvisoLayer({ hidden = false }: { hidden?: boolean }) {
  const q = useSyncExternalStore(subscribe, snapshot, snapshot);
  if (hidden || !q.length) return null;
  const a = q[0];
  const more = q.length - 1;
  return createPortal(
    // key = id: cada aviso nuevo entra con su animación.
    <div key={a.id} className={`aviso ${a.cls}`} onClick={() => avisos.next()} role="status" aria-live="assertive">
      {a.node}
      <div className="aviso-foot">
        {more > 0 && <span className="aviso-more" aria-label={more === 1 ? 'Queda 1 aviso más' : `Quedan ${more} avisos más`}>+{more}</span>}
        <span>{more > 0 ? 'Tocá para ver el siguiente' : 'Tocá para cerrar'}</span>
      </div>
    </div>,
    document.body,
  );
}
