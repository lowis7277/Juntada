// Burbujas y "mantener apretado para ver": lo secreto se muestra solo mientras el dedo está apoyado.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { fx } from '../lib/fx';

export function Bubbles({ n, mini = false }: { n: number; mini?: boolean }) {
  const list = useMemo(() => Array.from({ length: n }, () => {
    const s = 6 + Math.random() * (mini ? 14 : 26);
    const dur = (mini ? 2.2 : 4) + Math.random() * 3;
    return { left: Math.random() * 96, s, dur, delay: Math.random() * dur };
  }), [n, mini]);
  return (
    <span className={`bubbles ${mini ? 'mini' : ''}`} aria-hidden="true">
      {list.map((b, i) => (
        <span key={i} className="bub" style={{ left: `${b.left}%`, width: b.s, height: b.s, animationDuration: `${b.dur}s`, animationDelay: `-${b.delay}s` }} />
      ))}
    </span>
  );
}

/** Capa a pantalla completa con burbujas. */
export function Overlay({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(t); }, []);
  return createPortal(
    <div className={`ov ${on ? 'on' : ''}`} role="dialog">
      <Bubbles n={16} />
      <div className="ov-in">{children}</div>
    </div>,
    document.body,
  );
}

interface HoldProps {
  className?: string;
  /** Lo que se muestra mientras está apretado. */
  reveal: ReactNode;
  /** Se llama una vez si se mantiene apretado minMs. */
  onLong?: () => void;
  onRelease?: () => void;
  minMs?: number;
  children: ReactNode;
}

export function HoldButton({ className = 'holdbtn', reveal, onLong, onRelease, minMs = 350, children }: HoldProps) {
  const [held, setHeld] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const heldRef = useRef(false);

  const start = () => {
    if (heldRef.current) return;
    heldRef.current = true; setHeld(true); fx.unlock();
    if (onLong) timer.current = setTimeout(onLong, minMs);
  };
  const end = () => {
    if (!heldRef.current) return;
    heldRef.current = false; setHeld(false); clearTimeout(timer.current);
    onRelease?.();
  };

  // Soltar en cualquier lado, o salir de la app, también esconde.
  useEffect(() => {
    if (!held) return;
    const up = () => end();
    const vis = () => { if (document.visibilityState !== 'visible') end(); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('blur', up);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('blur', up);
      document.removeEventListener('visibilitychange', vis);
    };
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      <button
        type="button"
        className={`${className} ${held ? 'held' : ''}`}
        onPointerDown={(e) => { if (e.cancelable) e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* nada */ } start(); }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }}
        onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') end(); }}
        onBlur={end}
      >
        <span className="ring" />
        <Bubbles n={9} mini />
        {children}
      </button>
      {held && <Overlay>{reveal}</Overlay>}
    </>
  );
}
