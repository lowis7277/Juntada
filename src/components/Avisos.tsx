// Cola de avisos en grande ("Tu turno", la carta que alguien jugó, un canto del Truco…).
// Regla de la app: los avisos se cierran tocándolos. Solo los poco importantes (le toca a otro)
// se van solos, con `auto`. Si se juntan varios, se ven de a uno: cada toque pasa al siguiente
// y abajo se ve cuántos quedan.
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** auto: milisegundos para cerrarse solo (solo avisos poco importantes). */
type Item = { id: number; node: ReactNode; cls: string; auto?: number };

let items: Item[] = [];
let nextId = 1;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const avisos = {
  /** Suma un aviso al final de la cola. `cls` va en la capa que lo envuelve (por ejemplo `dim` para oscurecer el fondo). */
  push(node: ReactNode, cls = '', opts: { auto?: number } = {}) { items = [...items, { id: nextId++, node, cls, auto: opts.auto }]; emit(); },
  /** Cierra el aviso que se está viendo y muestra el siguiente. */
  next() { if (!items.length) return; items = items.slice(1); emit(); },
  /** Cierra un aviso puntual si sigue en la cola (lo usa el cierre automático). */
  close(id: number) { if (!items.some((x) => x.id === id)) return; items = items.filter((x) => x.id !== id); emit(); },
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
  const a = hidden ? undefined : q[0];
  // Los poco importantes se van solos cuando les toca mostrarse.
  useEffect(() => {
    if (!a?.auto) return;
    const t = setTimeout(() => avisos.close(a.id), a.auto);
    return () => clearTimeout(t);
  }, [a?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return null;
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
