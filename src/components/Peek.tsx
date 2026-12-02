// Cartas que se explican solas: tocar hace lo de siempre (onTap) y mantener apretado
// (o el botón derecho del mouse) abre la carta en grande con lo que hace.
// Lo usan los juegos de cartas; lo que se muestra lo decide cada juego.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { fx } from '../lib/fx';

const HOLD_MS = 420;
/** Si el dedo se mueve más que esto, es un scroll: no abre nada. */
const SLOP = 10;

interface PeekProps {
  /** Lo que se ve en grande: la carta y su explicación. */
  info: ReactNode;
  onTap?: () => void;
  /** Nombre de la carta, para lectores de pantalla. */
  label: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Peek({ info, onTap, label, className = '', style, children }: PeekProps) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const from = useRef<{ x: number; y: number } | null>(null);
  /** El mantener ya abrió la carta: el click que llega al soltar no cuenta como toque. */
  const fired = useRef(false);
  const cancel = () => { clearTimeout(timer.current); from.current = null; };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      <button
        type="button"
        className={`peek ${className}`}
        style={style}
        aria-label={label}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          fired.current = false;
          from.current = { x: e.clientX, y: e.clientY };
          clearTimeout(timer.current);
          timer.current = setTimeout(() => { fired.current = true; from.current = null; fx.vib(12); setOpen(true); }, HOLD_MS);
        }}
        onPointerMove={(e) => { const s = from.current; if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > SLOP) cancel(); }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        onClick={() => { if (fired.current) { fired.current = false; return; } onTap?.(); }}
        onContextMenu={(e) => { e.preventDefault(); if (!open) { cancel(); fired.current = true; setOpen(true); } }}
      >
        {children}
      </button>
      {open && <PeekView onClose={() => setOpen(false)}>{info}</PeekView>}
    </>
  );
}

/** La carta en grande. Se cierra tocando en cualquier lado o con Escape. */
export function PeekView({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const opened = useRef(Date.now());
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  // El dedo que la abrió todavía está apoyado: lo que llegue en los primeros instantes no la cierra.
  const close = () => { if (Date.now() - opened.current > 350) onClose(); };
  return createPortal(
    <div className="peek-back" role="dialog" aria-modal="true" onClick={close} onContextMenu={(e) => e.preventDefault()}>
      <div className="peek-in">
        {children}
        <p className="peek-hint">Tocá en cualquier lado para cerrar</p>
      </div>
    </div>,
    document.body,
  );
}
