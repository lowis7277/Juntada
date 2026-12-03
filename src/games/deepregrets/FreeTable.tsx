// Mesa libre (prototipo): como una mesa de verdad o como Tabletop Simulator, pero en 2D.
// Se mueve arrastrando con un dedo, se acerca con dos dedos (o la rueda del mouse) y los lugares
// de los jugadores se acomodan arrastrándolos desde su nombre. Todo es solo de esta pantalla:
// mover cosas acá no cambia la partida.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import type { GameApi } from '../../core/types';
import { Ficha } from '../../components/ui';
import type { PlayerView, View } from './logic';
import { CaptainBoard } from './Screen';
import { PortArt, SeaArt } from './Board';

type P = { view: View; api: GameApi };
type Cam = { x: number; y: number; s: number };
type Pt = { x: number; y: number };

/** Tamaño de la mesa (en píxeles de la mesa, antes de acercar). */
const W = 1900;
const H = 900;
const SEAT_W = 400;
/** Dónde empieza cada lugar: tres a la izquierda y dos abajo del Puerto. */
const SEATS: Pt[] = [{ x: 30, y: 30 }, { x: 30, y: 320 }, { x: 30, y: 610 }, { x: 1070, y: 600 }, { x: 1470, y: 600 }];
const KEY = 'dr-mesa-lugares';
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export function FreeTable({ view, api }: P) {
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(600);
  const [cam, setCam] = useState<Cam>({ x: 0, y: 0, s: 0.5 });
  const [seats, setSeats] = useState<Pt[]>(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (Array.isArray(s) && s.length === SEATS.length) return s; } catch { /* lugares de fábrica */ }
    return SEATS;
  });
  const ptrs = useRef(new Map<number, Pt>());
  const pinch = useRef<{ d: number; m: Pt } | null>(null);
  const dragSeat = useRef<{ i: number; id: number; last: Pt } | null>(null);

  /** Que toda la mesa entre en la pantalla. */
  const fit = () => {
    const el = box.current;
    if (!el) return;
    const s = Math.min(el.clientWidth / W, el.clientHeight / H) * 0.98;
    setCam({ s, x: (el.clientWidth - W * s) / 2, y: (el.clientHeight - H * s) / 2 });
  };
  // La mesa ocupa lo que queda de pantalla, y cada vez que cambia de tamaño se vuelve a ver entera.
  // (lo de arriba de la mesa puede cambiar de alto en cualquier render, así que se mide siempre)
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const h = Math.max(320, Math.round(window.innerHeight - el.getBoundingClientRect().top - 40));
    if (h !== height) setHeight(h);
  });
  useEffect(() => {
    const size = () => setHeight((h) => h + 0.01); // vuelve a medir
    window.addEventListener('resize', size);
    return () => window.removeEventListener('resize', size);
  }, []);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => fit());
    ro.observe(el);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Acercar o alejar alrededor de un punto de la pantalla. */
  const zoomAt = (k: number, at: Pt) => setCam((c) => {
    const s = clamp(c.s * k, 0.2, 3);
    const r = s / c.s;
    return { s, x: at.x - (at.x - c.x) * r, y: at.y - (at.y - c.y) * r };
  });
  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: RPE) => {
    box.current?.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, local(e));
    pinch.current = null;
  };
  const move = (e: RPE) => {
    const prev = ptrs.current.get(e.pointerId);
    if (!prev) return;
    const p = local(e);
    ptrs.current.set(e.pointerId, p);
    const ds = dragSeat.current;
    if (ds && ds.id === e.pointerId) {
      const dx = (p.x - ds.last.x) / cam.s; const dy = (p.y - ds.last.y) / cam.s;
      ds.last = p;
      setSeats((all) => all.map((q, i) => (i === ds.i ? { x: clamp(q.x + dx, -100, W - 100), y: clamp(q.y + dy, -100, H - 60) } : q)));
      return;
    }
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const pr = pinch.current;
      pinch.current = { d, m };
      if (pr) {
        setCam((c) => {
          const s = clamp(c.s * (d / pr.d), 0.2, 3);
          const r = s / c.s;
          return { s, x: m.x - (pr.m.x - c.x) * r, y: m.y - (pr.m.y - c.y) * r };
        });
      }
      return;
    }
    setCam((c) => ({ ...c, x: c.x + p.x - prev.x, y: c.y + p.y - prev.y }));
  };
  const up = (e: RPE) => {
    ptrs.current.delete(e.pointerId);
    pinch.current = null;
    if (dragSeat.current?.id === e.pointerId) {
      dragSeat.current = null;
      setSeats((s) => { localStorage.setItem(KEY, JSON.stringify(s)); return s; });
    }
  };
  const grabSeat = (i: number) => (e: RPE) => {
    box.current?.setPointerCapture(e.pointerId);
    const p = local(e);
    ptrs.current.set(e.pointerId, p);
    dragSeat.current = { i, id: e.pointerId, last: p };
    e.stopPropagation();
  };

  return (
    <div className="ft" ref={box} style={{ height }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onWheel={(e) => zoomAt(Math.exp(-e.deltaY * 0.0015), local(e))} onDoubleClick={fit}>
      <div className="ft-world" style={{ width: W, height: H, transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})` }}>
        <div className="ft-felt" />
        <div className="ft-at" style={{ left: 470, top: 30, width: 560 }}><SeaArt view={view} api={api} /></div>
        <div className="ft-at" style={{ left: 1070, top: 30, width: 800 }}><PortArt view={view} api={api} /></div>
        {view.seats.map((id, i) => {
          const p = view.players.find((x) => x.id === id)!;
          const at = seats[i] ?? SEATS[0];
          return (
            <div key={id} className={`ft-seat ${view.cur === id ? 'cur' : ''} ${p.passed ? 'passed' : ''}`} style={{ left: at.x, top: at.y, width: SEAT_W }}>
              <SeatHead p={p} api={api} onGrab={grabSeat(i)} />
              <CaptainBoard pl={p} ring={view.ring === id} />
            </div>
          );
        })}
      </div>
      <div className="ft-tools" onPointerDown={(e) => e.stopPropagation()}>
        <button type="button" className="iconbtn" aria-label="Acercar" onClick={() => zoomAt(1.25, { x: box.current!.clientWidth / 2, y: box.current!.clientHeight / 2 })}>+</button>
        <button type="button" className="iconbtn" aria-label="Alejar" onClick={() => zoomAt(0.8, { x: box.current!.clientWidth / 2, y: box.current!.clientHeight / 2 })}>−</button>
        <button type="button" className="iconbtn" aria-label="Ver toda la mesa" onClick={fit}>⤢</button>
        <button type="button" className="iconbtn" aria-label="Volver a acomodar los lugares" onClick={() => { setSeats(SEATS); localStorage.removeItem(KEY); }}>↺</button>
      </div>
    </div>
  );
}

/** El nombre de cada lugar: de acá se agarra para moverlo. */
function SeatHead({ p, api, onGrab }: { p: PlayerView; api: GameApi; onGrab: (e: RPE) => void }) {
  return (
    <div className="ft-seat-h" onPointerDown={onGrab} title="Arrastrá para mover este lugar">
      <Ficha look={api.look(p.id)} s={26} />
      <b>{api.name(p.id)}</b>
      <span className="drb-stat reg" title="Remordimientos">{p.regrets}</span>
      <span className="drb-stat" title="Peces en la mano">✋{p.hand}</span>
      {p.passed && <span className="drb-where">pasó</span>}
      <span className="ft-grip" aria-hidden="true">⠿</span>
    </div>
  );
}
