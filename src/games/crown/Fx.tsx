// Lo que se ve "en grande": la carta que alguien acaba de jugar, los dados rodando,
// lo que espiaste en secreto y el oro que sube o baja.
// Los avisos van a la cola común: se cierran tocándolos, nunca solos.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { avisos } from '../../components/Avisos';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { CARD } from './cards';
import type { View } from './logic';
import { CardBackBig, CrownCard, SealIcon } from './art';

type P = { view: View; api: GameApi };
const who = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));
const fmt = (api: GameApi, text: string) => text.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));

/** Recuerda el último número visto; arranca con el actual para no repetir animaciones al cambiar de pantalla. */
function useSeen(n: number) { return useRef(n); }

/** Capa de un aviso en grande. Fuera de la cola (lo que espiaste) va sola sobre la pantalla. */
function Layer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`cfx ${className}`}>{children}</div>;
}

// ---------- carta jugada ----------
export function PlayFlash({ view, api }: P) {
  const lp = view.lastPlay;
  const seen = useSeen(lp?.n ?? 0);
  useEffect(() => {
    if (!lp || lp.n <= seen.current) return;
    seen.current = lp.n;
    avisos.push(<PlayCard show={lp} api={api} />);
    if (lp.t.includes(api.me) && lp.by !== api.me) fx.vib([60, 40, 60]);
  }, [lp, api, seen]);
  return null;
}

function PlayCard({ show, api }: { show: NonNullable<View['lastPlay']>; api: GameApi }) {
  const def = show.card ? CARD[show.card] : null;
  const vsMe = show.t.includes(api.me) && show.by !== api.me;
  return (
    <Layer className="flash">
      <div className={`flash-in ${vsMe ? 'vs-me' : ''}`}>
        <p className="flash-who">
          {show.by === api.me ? (show.card ? 'Jugaste' : 'Pusiste un caballero boca abajo') : <><b>{api.name(show.by)}</b> {show.card ? 'juega' : 'pone un caballero boca abajo'}</>}
        </p>
        {def && show.card ? <CrownCard id={show.card} size="big" /> : <CardBackBig />}
        {show.t.length > 0 && <p className="flash-to">{vsMe ? '¡Contra vos!' : `→ ${show.t.map((p) => who(api, p)).join(' y ')}`}</p>}
      </div>
    </Layer>
  );
}

// ---------- dados ----------
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};
export function Die({ value, s = 72, rolling }: { value: number; s?: number; rolling?: boolean }) {
  return (
    <svg className={`die ${rolling ? 'rolling' : 'landed'}`} width={s} height={s} viewBox="0 0 100 100" aria-label={`Dado: ${value}`}>
      <rect x="6" y="6" width="88" height="88" rx="20" fill="#f6f1e4" stroke="#b98a1d" strokeWidth="4" />
      {PIPS[value]?.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8.5" fill={value === 1 ? '#c9402f' : '#1c1530'} />)}
    </svg>
  );
}

function RollingDie({ value, s }: { value: number; s?: number }) {
  const [face, setFace] = useState(() => 1 + Math.floor(Math.random() * 6));
  const [done, setDone] = useState(false);
  useEffect(() => {
    const i = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 90);
    const t = setTimeout(() => { clearInterval(i); setFace(value); setDone(true); }, 900);
    return () => { clearInterval(i); clearTimeout(t); };
  }, [value]);
  return (
    <>
      <Die value={face} s={s} rolling={!done} />
      <span className={`dval ${done ? 'on' : ''}`}>{done ? value : '·'}</span>
    </>
  );
}

export function DiceShow({ view, api }: P) {
  const last = view.rolls.at(-1)?.n ?? 0;
  const seen = useSeen(last);
  useEffect(() => {
    const fresh = view.rolls.filter((r) => r.n > seen.current);
    if (!fresh.length) return;
    seen.current = last;
    avisos.push(<Dice show={fresh} api={api} />);
    if (fresh.some((r) => r.pid === api.me)) fx.vib(30);
  }, [view.rolls, last, api, seen]);
  return null;
}

function Dice({ show, api }: { show: View['rolls']; api: GameApi }) {
  return (
    <Layer className="dice">
      <div className="dice-in">
        <p className="eyebrow">{show[0].label}</p>
        <div className="dice-row">
          {show.map((r) => (
            <div key={r.n} className="dice-one">
              <RollingDie value={r.value} s={show.length > 3 ? 56 : 80} />
              <b>{who(api, r.pid)}</b>
            </div>
          ))}
        </div>
      </div>
    </Layer>
  );
}

// ---------- resumen de algo que tocó a varios ----------
/** Va a la cola detrás de los dados (para no taparlos) y queda hasta que lo tocás. */
export function ReportShow({ view, api }: P) {
  const rep = view.report ?? null;
  const seen = useSeen(rep?.n ?? 0);
  useEffect(() => {
    if (!rep || rep.n <= seen.current) return;
    seen.current = rep.n;
    avisos.push(<Report show={rep} api={api} />);
    fx.vib(rep.lines.some((l) => l.tone === 'bad') ? [60, 40, 60] : 30);
  }, [rep, api, seen]);
  return null;
}

function Report({ show, api }: { show: NonNullable<View['report']>; api: GameApi }) {
  return (
    <Layer className="report">
      <div className="report-in">
        <h2>{show.title}</h2>
        <ul>
          {show.lines.map((l, i) => <li key={i} className={l.tone ?? ''} style={{ animationDelay: `${i * 0.12}s` }}>{fmt(api, l.text)}</li>)}
        </ul>
      </div>
    </Layer>
  );
}

// ---------- lo que espiaste ----------
export function PeekModal({ view, api }: P) {
  const last = view.peeks.at(-1)?.n ?? 0;
  const seen = useSeen(last);
  const [show, setShow] = useState<View['peeks'][number] | null>(null);
  useEffect(() => {
    if (last <= seen.current) return;
    seen.current = last;
    setShow(view.peeks.at(-1) ?? null);
    fx.vib([20, 30, 20]);
  }, [last, view.peeks, seen]);
  if (!show) return null;
  const seal = show.lines[0] === 'Lealtad' ? 'leal' : show.lines[0] === 'Conspiración' ? 'cons' : null;
  return createPortal(
    <Layer className="peek-modal">
      <div className="peek-in" onClick={(e) => e.stopPropagation()}>
        <p className="eyebrow">👁️ Solo lo ves vos — tapá la pantalla</p>
        <h2>{fmt(api, show.title)}</h2>
        {seal && <div className="peek-seal"><SealIcon seal={seal} s={150} /></div>}
        {show.lines.map((l, i) => <p key={i} className="peek-line">{fmt(api, l)}</p>)}
        {show.cards && (
          <div className="cards">
            {show.cards.map((id, i) => <CrownCard key={i} id={id} />)}
          </div>
        )}
        <button className="btn" onClick={() => setShow(null)}>Listo</button>
      </div>
    </Layer>,
    document.body,
  );
}

// ---------- oro que sube o baja ----------
/** Devuelve el último cambio de oro de cada jugador, que se borra a los 2,5 s. */
export function useGoldDeltas(view: View): Record<PlayerId, number> {
  const prev = useRef<Record<PlayerId, number> | null>(null);
  const [deltas, setDeltas] = useState<Record<PlayerId, number>>({});
  const key = view.players.map((p) => p.gold).join(',');
  useEffect(() => {
    const now: Record<PlayerId, number> = Object.fromEntries(view.players.map((p) => [p.id, p.gold]));
    if (prev.current) {
      const d: Record<PlayerId, number> = {};
      for (const id in now) if (prev.current[id] !== undefined && now[id] !== prev.current[id]) d[id] = now[id] - prev.current[id];
      if (Object.keys(d).length) {
        setDeltas(d);
        const t = setTimeout(() => setDeltas({}), 2500);
        prev.current = now;
        return () => clearTimeout(t);
      }
    }
    prev.current = now;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return deltas;
}
