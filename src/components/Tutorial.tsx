// Tutorial corto de un juego: pasos con dibujo y texto, salteable.
// Aparece solo la primera vez que este celu juega ese juego; después se abre con un botón.
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { store } from '../lib/util';

export interface TutorialStep {
  title: string;
  art?: ReactNode;
  body: ReactNode;
}

const key = (game: string) => `tuto.${game}`;

/** [abierto, abrir, cerrar]. Arranca abierto si este celu todavía no lo vio. */
export function useTutorial(game: string): [boolean, () => void, () => void] {
  const [open, setOpen] = useState(() => !store.get(key(game), false));
  return [open, () => setOpen(true), () => { store.set(key(game), true); setOpen(false); }];
}

export function Tutorial({ steps, onClose, note }: { steps: TutorialStep[]; onClose: () => void; note?: string | null }) {
  const [i, setI] = useState(0);
  const s = steps[i];
  const last = i === steps.length - 1;
  return createPortal(
    <div className="tuto-back" role="dialog" aria-modal="true" aria-label="Cómo se juega">
      <div className="tuto">
        <div className="tuto-top">
          <div className="tuto-dots" aria-label={`Paso ${i + 1} de ${steps.length}`}>
            {steps.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}
          </div>
          <button type="button" className="tuto-skip" onClick={onClose}>{last ? 'Cerrar' : 'Saltear'}</button>
        </div>
        {note && <p className="tuto-note">{note}</p>}
        {s.art && <div className="tuto-art">{s.art}</div>}
        <h2>{s.title}</h2>
        <div className="tuto-body">{s.body}</div>
        <div className="tuto-nav">
          {i > 0 && <button type="button" className="btn ghost" onClick={() => setI(i - 1)}>Atrás</button>}
          <button type="button" className="btn gold" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? '¡A jugar!' : 'Siguiente'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
