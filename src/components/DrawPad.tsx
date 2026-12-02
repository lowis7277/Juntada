// Lienzo para dibujar tu propia ficha. El dibujo se achica a 96×96 antes de mandarlo (unos pocos KB).
import { useEffect, useRef, useState, type PointerEvent as PEv } from 'react';

export const PIC_SIZE = 96;
/** Tope de tamaño de un dibujo (en caracteres del data URL): si se pasa, se baja la calidad. */
export const PIC_MAX = 14_000;

const INKS = ['#071a24', '#ffffff', '#f0503c', '#f5c451', '#4fb3e8', '#5fd39a', '#b79cff', '#ff8fb1', '#ff9e5e', '#8a5a2b'];
const SIZES = [4, 9, 18];
const VIEW = 260;

/** Achica el lienzo a 96×96 y lo pasa a un data URL chico (WebP si el celu lo soporta, si no JPEG). */
function exportPic(src: HTMLCanvasElement): string {
  const c = document.createElement('canvas'); c.width = PIC_SIZE; c.height = PIC_SIZE;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, PIC_SIZE, PIC_SIZE);
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    let url = c.toDataURL('image/webp', q);
    if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', q);
    if (url.length <= PIC_MAX) return url;
  }
  return c.toDataURL('image/jpeg', 0.3);
}

export function DrawPad({ bg, initial, onSave, onCancel }: { bg: string; initial: string | null; onSave: (pic: string) => void; onCancel: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [ink, setInk] = useState(INKS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [erase, setErase] = useState(false);
  const [dirty, setDirty] = useState(false);
  const undo = useRef<ImageData[]>([]);
  const drawing = useRef<{ x: number; y: number } | null>(null);

  const ctx = () => cv.current!.getContext('2d')!;
  const scale = () => cv.current!.width / VIEW;

  const fill = () => { const c = ctx(); c.fillStyle = bg; c.fillRect(0, 0, cv.current!.width, cv.current!.height); };

  useEffect(() => {
    const c = cv.current!; const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = VIEW * dpr; c.height = VIEW * dpr;
    fill();
    if (initial) { const img = new Image(); img.onload = () => ctx().drawImage(img, 0, 0, c.width, c.height); img.src = initial; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: PEv) => { const r = cv.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * VIEW, y: ((e.clientY - r.top) / r.height) * VIEW }; };
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const c = ctx(); const k = scale();
    c.strokeStyle = erase ? bg : ink; c.lineWidth = size * k; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a.x * k, a.y * k); c.lineTo(b.x * k, b.y * k); c.stroke();
  };
  const down = (e: PEv) => {
    e.preventDefault(); cv.current!.setPointerCapture(e.pointerId);
    undo.current.push(ctx().getImageData(0, 0, cv.current!.width, cv.current!.height));
    if (undo.current.length > 20) undo.current.shift();
    const p = pos(e); drawing.current = p; line(p, { x: p.x + 0.01, y: p.y }); setDirty(true);
  };
  const move = (e: PEv) => { if (!drawing.current) return; const p = pos(e); line(drawing.current, p); drawing.current = p; };
  const up = () => { drawing.current = null; };
  const doUndo = () => { const d = undo.current.pop(); if (d) ctx().putImageData(d, 0, 0); };
  const clear = () => { undo.current.push(ctx().getImageData(0, 0, cv.current!.width, cv.current!.height)); fill(); setDirty(true); };

  return (
    <div className="drawpad">
      <div className="dp-canvas">
        <canvas ref={cv} style={{ width: VIEW, height: VIEW }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Lienzo para dibujar tu ficha" />
        <span className="dp-ring" aria-hidden="true" />
      </div>
      <p className="hint">Lo de afuera del círculo no se ve.</p>
      <div className="dp-inks">
        {INKS.map((c) => <button key={c} className={`dp-ink ${!erase && ink === c ? 'on' : ''}`} style={{ background: c }} aria-label={`Color ${c}`} aria-pressed={!erase && ink === c} onClick={() => { setInk(c); setErase(false); }} />)}
      </div>
      <div className="dp-tools">
        {SIZES.map((s) => <button key={s} className={`dp-size ${size === s ? 'on' : ''}`} aria-label={`Grosor ${s}`} aria-pressed={size === s} onClick={() => setSize(s)}><span style={{ width: s + 2, height: s + 2 }} /></button>)}
        <button className={`chip ${erase ? 'on' : ''}`} onClick={() => setErase(!erase)}>Goma</button>
        <button className="chip" onClick={doUndo}>Deshacer</button>
        <button className="chip" onClick={clear}>Borrar todo</button>
      </div>
      <div className="row">
        <button className="btn ghost small" onClick={onCancel}>Cancelar</button>
        <button className="btn small" disabled={!dirty && !initial} onClick={() => onSave(exportPic(cv.current!))}>Usar este dibujo</button>
      </div>
    </div>
  );
}
