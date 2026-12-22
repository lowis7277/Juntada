// Wavelength: la pantalla del único celu. Lo mira primero el que da la pista y después queda en la mesa.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { HoldButton } from '../../components/Hold';
import { Sheet } from '../../components/ui';
import type { GameApi } from '../../core/types';
import { plural, store } from '../../lib/util';
import { CARDS, type Card } from './cards';
import { BANDS, GOAL, MAXLEN, ROUNDS, bandOf, clean, keyOf, type Action, type View } from './logic';
import { Rules } from './rules';
import './wavelength.css';

type P = { view: View; api: GameApi };
type S = { view: View; send: (a: Action) => void };
export const TEAMS = ['Verde', 'Naranja'] as const;
const Team = ({ t }: { t: 0 | 1 }) => <b className={`wl-t t${t}`}>{TEAMS[t]}</b>;
const pts = (n: number) => `${n} ${plural(n, 'punto')}`;

export function Screen({ view, api }: P) {
  const [rules, setRules] = useState(false);
  const send = (a: Action) => api.send(a);
  const playing = view.phase !== 'setup' && view.phase !== 'done';
  useEffect(() => { window.scrollTo(0, 0); }, [view.phase]);
  return (
    <div className="wl">
      <header className="wl-bar">
        <div className="wl-bar-t">
          {playing && view.teams
            ? <div className="wl-score">{([0, 1] as const).map((t) => <span key={t} className={`t${t} ${view.turn === t ? 'on' : ''}`}>{TEAMS[t]} <b>{view.score[t]}</b></span>)}</div>
            : <b>{playing ? pts(view.score[0]) : view.phase === 'done' ? 'Fin de la partida' : 'Wavelength'}</b>}
          {playing && <small>{view.teams ? (view.sudden ? 'Desempate' : `Gana el que llega a ${GOAL}`) : view.left === 1 ? 'Última tarjeta' : `Quedan ${view.left} tarjetas`}</small>}
        </div>
        <button type="button" className="iconbtn" aria-label="Reglas" onClick={() => setRules(true)}><b className="wl-q">?</b></button>
        {api.openMenu && <button type="button" className="iconbtn" aria-label="Menú: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
        </button>}
      </header>
      {view.phase === 'setup' && <Setup view={view} send={send} />}
      {view.phase === 'guess' && <Guess key={view.round} view={view} send={send} />}
      {view.phase === 'side' && <SidePick view={view} send={send} />}
      {view.phase === 'result' && <Reveal view={view} send={send} />}
      {view.phase === 'done' && <Done view={view} api={api} />}
      {createPortal(<Sheet open={rules} onClose={() => setRules(false)} title="Cómo se juega"><div className="rules"><Rules /></div></Sheet>, document.body)}
    </div>
  );
}

// ---------- el dial ----------
const CX = 170, CY = 172, R = 160;
const at = (v: number, r: number): [number, number] => { const a = Math.PI * (1 - v / 100); return [CX + r * Math.cos(a), CY - r * Math.sin(a)]; };
const xy = (v: number, r: number) => at(v, r).map((n) => n.toFixed(1)).join(' ');
const clamp = (v: number) => Math.min(100, Math.max(0, v));
/** Una porción del blanco, recortada en los bordes del dial. */
function Wedge({ a, b, n, mid }: { a: number; b: number; n: number; mid?: boolean }) {
  const x = clamp(a), y = clamp(b);
  if (y <= x) return null;
  return <><path className={mid ? 'mid' : `w${n}`} d={`M${CX} ${CY}L${xy(x, R - 3)}A${R - 3} ${R - 3} 0 0 1 ${xy(y, R - 3)}Z`} />{y - x > 4 && <text x={at((x + y) / 2, R - 24)[0]} y={at((x + y) / 2, R - 24)[1]}>{n}</text>}</>;
}
function Dial({ dial, target, onMove, top = 4 }: { dial: number | null; target: number | null; onMove?: (v: number) => void; top?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [c, m, o] = BANDS.map(([d]) => d);
  const move = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 340 - CX, y = CY - ((e.clientY - r.top) / r.height) * 200;
    // Por debajo del eje, se queda en la punta de ese lado.
    onMove!(y <= 0 ? (x < 0 ? 0 : 100) : Math.round((1 - Math.atan2(y, x) / Math.PI) * 200) / 2);
  };
  const keys = (e: KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (d) { e.preventDefault(); onMove!(clamp(dial! + d)); }
  };
  const live = onMove ? {
    role: 'slider', tabIndex: 0, 'aria-label': 'Aguja', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(dial!), onKeyDown: keys,
    onPointerDown: (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); },
    // Con el dedo no hace falta el recuadro de foco; con el teclado sí.
    onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(),
    onPointerMove: (e: PointerEvent) => { if (e.buttons || e.pointerType === 'touch') move(e); },
  } : { 'aria-hidden': true };
  return (
    <svg ref={ref} viewBox="0 0 340 200" className={`wl-dial ${onMove ? 'live' : ''} ${target === null ? 'shut' : ''}`} {...live}>
      <path className="face" d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}Z`} />
      {target === null
        ? [36, 66, 96, 126].map((r) => <path key={r} className="wave" d={`M${CX - r} ${CY}A${r} ${r} 0 0 1 ${CX + r} ${CY}`} />)
        : <g className="wedges">
          <Wedge a={target - o} b={target - m} n={2} /><Wedge a={target - m} b={target - c} n={3} /><Wedge a={target - c} b={target + c} n={top} mid />
          <Wedge a={target + c} b={target + m} n={3} /><Wedge a={target + m} b={target + o} n={2} />
        </g>}
      {dial !== null && <line className="needle" x1={CX} y1={CY} x2={at(dial, R - 12)[0]} y2={at(dial, R - 12)[1]} />}
      <circle className="hub" cx={CX} cy={CY} r="20" />
    </svg>
  );
}
const Ends = ({ card }: { card: Card }) => <div className="wl-ends"><p><span aria-hidden="true">←</span>{card[0]}</p><p><span aria-hidden="true">→</span>{card[1]}</p></div>;

// ---------- las pantallas ----------
const OWN = 'wavelength.own';
/** Las tarjetas que escriben ellos: quedan guardadas en el celu. */
function OwnCards({ own, save }: { own: Card[]; save: (c: Card[]) => void }) {
  const [l, setL] = useState(''), [r, setR] = useState('');
  const first = useRef<HTMLInputElement>(null);
  const card: Card = [clean(l), clean(r)];
  const dup = [...CARDS, ...own].some((c) => keyOf(c).toLowerCase() === keyOf(card).toLowerCase());
  const ok = !!card[0] && !!card[1] && card[0].toLowerCase() !== card[1].toLowerCase() && !dup;
  const add = () => { if (!ok) return; save([card, ...own]); setL(''); setR(''); first.current?.focus(); };
  return (
    <details className="panel wl-own">
      <summary>Tarjetas propias{own.length > 0 && <small>{own.length}</small>}</summary>
      <form onSubmit={(e) => { e.preventDefault(); add(); }}>
        <label>A la izquierda<input ref={first} className="inp" value={l} maxLength={MAXLEN} placeholder="Mal mate" onChange={(e) => setL(e.target.value)} /></label>
        <label>A la derecha<input className="inp" value={r} maxLength={MAXLEN} placeholder="Mate perfecto" onChange={(e) => setR(e.target.value)} /></label>
        <button className="btn" disabled={!ok}>Agregar</button>
      </form>
      {dup && <p className="wl-p">Esa ya está.</p>}
      {own.length > 0 && <ul>{own.map((c, i) => <li key={keyOf(c)}><span>{c[0]} <i aria-hidden="true">↔</i> {c[1]}</span><button type="button" className="iconbtn" aria-label={`Borrar ${c[0]} y ${c[1]}`} onClick={() => save(own.filter((_, k) => k !== i))}>✕</button></li>)}</ul>}
    </details>
  );
}

function Setup({ view, send }: S) {
  const [own, setOwn] = useState<Card[]>(() => store.get<Card[]>(OWN, []));
  return (
    <>
      <section className="panel">
        <h3>¿Cómo juegan?</h3>
        <div className="wl-modes" role="group" aria-label="Cómo juegan">
          <button type="button" className={view.teams ? '' : 'on'} aria-pressed={!view.teams} onClick={() => send({ t: 'mode', teams: false })}><b>Todos juntos</b><small>{ROUNDS} tarjetas, a ver cuántos puntos hacen. Va con pocos.</small></button>
          <button type="button" className={view.teams ? 'on' : ''} aria-pressed={view.teams} onClick={() => send({ t: 'mode', teams: true })}><b>Dos equipos</b><small>Gana el primero que llega a {GOAL}. Mejor de 4 para arriba.</small></button>
        </div>
        {view.teams && <p className="wl-p">Repártanse en <Team t={0} /> y <Team t={1} />. Arranca Verde, así que Naranja empieza con 1 punto.</p>}
      </section>
      <button type="button" className="btn wl-go" onClick={() => send({ t: 'start', own })}>Empezar</button>
      <OwnCards own={own} save={(c) => { setOwn(c); store.set(OWN, c); }} />
    </>
  );
}

/** Una sola pantalla: el de la pista mantiene apretado para ver el blanco, suelta, y los demás ya pueden mover. */
function Guess({ view, send }: S) {
  const [dial, setDial] = useState(view.dial);
  const [seen, setSeen] = useState(view.moved);
  const [moved, setMoved] = useState(view.moved);
  const long = useRef(false);
  const top = view.teams ? 4 : 3;
  return (
    <div className="wl-stage">
      <h2>{seen ? (view.teams ? <>Mueve <Team t={view.turn} /></> : 'Muevan la aguja') : view.teams ? <>Da la pista <Team t={view.turn} /></> : view.round === 1 ? 'Uno da la pista' : 'Ahora da la pista otro'}</h2>
      <p className="wl-p">{seen ? 'Decí tu pista y dejá el celu en la mesa. Los demás arrastran la aguja.' : 'Agarrá el celu y mirá el blanco sin que lo vean los demás.'}</p>
      <Dial dial={seen ? dial : null} target={null} onMove={seen ? (v) => { setDial(v); setMoved(true); } : undefined} />
      <Ends card={view.card} />
      {moved && <button type="button" className="btn wl-ok" onClick={() => send({ t: 'set', dial, ti: view.ti })}>{view.teams ? 'Listo, va ahí' : 'Listo, destapar'}</button>}
      <HoldButton className={`wl-hold ${seen ? 'again' : ''}`} onLong={() => { long.current = true; }} onRelease={() => { if (long.current) setSeen(true); }} reveal={
        <div className="wl wl-peek"><Dial dial={null} target={view.target} top={top} /><Ends card={view.card} /><p>Pensá algo que caiga justo en el centro.</p><p className="ov-hint">Soltá para taparlo</p></div>
      }>{seen ? 'Mantené para ver el blanco otra vez' : 'Mantené apretado para ver el blanco'}</HoldButton>
      {!moved && <button type="button" className="btn ghost small wl-top" onClick={() => send({ t: 'swap', ti: view.ti })}>Cambiar la tarjeta</button>}
    </div>
  );
}

function SidePick({ view, send }: S) {
  const other = view.turn === 0 ? 1 : 0;
  return (
    <div className="wl-stage">
      <h2>Ahora <Team t={other} /></h2>
      <p className="wl-p">El centro del blanco, ¿está a la izquierda o a la derecha de la aguja? Si aciertan, 1 punto.</p>
      <Dial dial={view.dial} target={null} />
      <Ends card={view.card} />
      <div className="wl-two">
        <button type="button" className="btn" onClick={() => send({ t: 'side', side: 'left', ti: view.ti })}>← Izquierda</button>
        <button type="button" className="btn" onClick={() => send({ t: 'side', side: 'right', ti: view.ti })}>Derecha →</button>
      </div>
      <button type="button" className="btn ghost small wl-top" onClick={() => send({ t: 'back', ti: view.ti })}>Volver a mover la aguja</button>
    </div>
  );
}

function Reveal({ view, send }: S) {
  const b = bandOf(view.dial, view.target!);
  const other = view.turn === 0 ? 1 : 0;
  return (
    <div className="wl-stage">
      <h2>{b === 4 ? '¡Justo en el centro!' : b === 3 ? '¡Muy cerca!' : b === 2 ? 'Cerca' : 'Lejos'}</h2>
      <Dial dial={view.dial} target={view.target} top={view.teams ? 4 : 3} />
      <Ends card={view.card} />
      {view.teams ? (
        <ul className="wl-gain">
          <li><Team t={view.turn} /><span>{view.gain[view.turn] ? `suma ${view.gain[view.turn]}` : 'no suma'}</span></li>
          <li><Team t={other} /><span>{view.gain[other] ? 'acertó el lado: suma 1' : b === 4 ? 'no suma, fue al centro' : 'no acertó el lado'}</span></li>
        </ul>
      ) : <p className="wl-big">{view.gain[0] ? `+${pts(view.gain[0])}` : 'Sin puntos'}{b === 4 && <small>y una tarjeta más</small>}</p>}
      {view.again && <p className="wl-p"><Team t={view.turn} /> sacó 4 y sigue atrás: <b>juega otra vez</b>.</p>}
      <button type="button" className="btn" onClick={() => send({ t: 'next', ti: view.ti })}>{view.last ? 'Ver cómo terminó' : 'Siguiente ronda'}</button>
    </div>
  );
}

const RANK: [number, string][] = [[22, 'Son la misma persona. Da miedo.'], [18, '¡Se leen la mente!'], [14, 'Muy buena sintonía.'], [10, 'Bien, se van entendiendo.'], [6, 'Hay interferencia.'], [0, '¿Seguro que se conocen?']];
function Done({ view, api }: P) {
  const win = view.score[0] > view.score[1] ? 0 : 1;
  return (
    <div className="wl-stage">
      {view.teams
        ? <div className={`wl-end t${win}`}><small>Gana</small><b>{TEAMS[win]}</b><small>{view.score[win]} a {view.score[win === 0 ? 1 : 0]}</small></div>
        : <><div className="wl-end t0"><b className="num">{view.score[0]}</b><small>{plural(view.score[0], 'punto')} en {view.round} tarjetas</small></div><h2>{RANK.find(([n]) => view.score[0] >= n)![1]}</h2></>}
      <button type="button" className="btn wl-top" onClick={() => api.backToRoom()}>Terminar</button>
    </div>
  );
}
