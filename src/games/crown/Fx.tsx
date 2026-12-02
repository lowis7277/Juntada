// Lo que se ve "en grande": la carta que alguien acaba de jugar, los dados rodando,
// lo que espiaste en secreto y el oro que sube o baja.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { CARD } from './cards';
import type { View } from './logic';
import { SealIcon } from './art';

type P = { view: View; api: GameApi };
const who = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));
const fmt = (api: GameApi, text: string) => text.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));

/** Recuerda el último número visto; arranca con el actual para no repetir animaciones al cambiar de pantalla. */
function useSeen(n: number) { return useRef(n); }

function Layer({ children, onClose, className = '' }: { children: ReactNode; onClose?: () => void; className?: string }) {
  return createPortal(<div className={`cfx ${className}`} onClick={onClose}>{children}</div>, document.body);
}

// ---------- carta jugada ----------
export function PlayFlash({ view, api }: P) {
  const lp = view.lastPlay;
  const seen = useSeen(lp?.n ?? 0);
  const [show, setShow] = useState<typeof lp>(null);
  useEffect(() => {
    if (!lp || lp.n <= seen.current) return;
    seen.current = lp.n;
    setShow(lp);
    if (lp.t.includes(api.me) && lp.by !== api.me) fx.vib([60, 40, 60]);
    const t = setTimeout(() => setShow(null), 2800);
    return () => clearTimeout(t);
  }, [lp, api.me, seen]);
  if (!show) return null;
  const def = show.card ? CARD[show.card] : null;
  const vsMe = show.t.includes(api.me) && show.by !== api.me;
  return (
    <Layer className="flash" onClose={() => setShow(null)}>
      <div className={`flash-in ${vsMe ? 'vs-me' : ''}`}>
        <p className="flash-who">
          {show.by === api.me ? (show.card ? 'Jugaste' : 'Pusiste un caballero boca abajo') : <><b>{api.name(show.by)}</b> {show.card ? 'juega' : 'pone un caballero boca abajo'}</>}
        </p>
        {def ? (
          <div className={`ccard big ${def.deck}`}><span className="cn">{def.name}</span><span className="ct">{def.text}</span></div>
        ) : (
          <div className="ccard big back"><span className="cn">?</span><span className="ct">Boca abajo. ¿Es un caballero de verdad?</span></div>
        )}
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
  const [show, setShow] = useState<View['rolls']>([]);
  useEffect(() => {
    const fresh = view.rolls.filter((r) => r.n > seen.current);
    if (!fresh.length) return;
    seen.current = last;
    setShow(fresh);
    if (fresh.some((r) => r.pid === api.me)) fx.vib(30);
    const t = setTimeout(() => setShow([]), 2600);
    return () => clearTimeout(t);
  }, [view.rolls, last, api.me, seen]);
  if (!show.length) return null;
  return (
    <Layer className="dice" onClose={() => setShow([])}>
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
/** Aparece después de los dados (para no taparlos) y queda hasta que lo tocás o pasan unos segundos. */
export function ReportShow({ view, api }: P) {
  const rep = view.report ?? null;
  const seen = useSeen(rep?.n ?? 0);
  const [show, setShow] = useState<typeof rep>(null);
  useEffect(() => {
    if (!rep || rep.n <= seen.current) return;
    seen.current = rep.n;
    const t1 = setTimeout(() => { setShow(rep); fx.vib(rep.lines.some((l) => l.tone === 'bad') ? [60, 40, 60] : 30); }, 2700);
    const t2 = setTimeout(() => setShow(null), 2700 + 7000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [rep, seen]);
  if (!show) return null;
  return (
    <Layer className="report" onClose={() => setShow(null)}>
      <div className="report-in">
        <h2>{show.title}</h2>
        <ul>
          {show.lines.map((l, i) => <li key={i} className={l.tone ?? ''} style={{ animationDelay: `${i * 0.12}s` }}>{fmt(api, l.text)}</li>)}
        </ul>
        <p className="ov-hint">Tocá para cerrar</p>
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
  return (
    <Layer className="peek-modal">
      <div className="peek-in" onClick={(e) => e.stopPropagation()}>
        <p className="eyebrow">👁️ Solo lo ves vos — tapá la pantalla</p>
        <h2>{fmt(api, show.title)}</h2>
        {seal && <div className="peek-seal"><SealIcon seal={seal} s={150} /></div>}
        {show.lines.map((l, i) => <p key={i} className="peek-line">{fmt(api, l)}</p>)}
        {show.cards && (
          <div className="cards">
            {show.cards.map((id, i) => { const d = CARD[id]; return <div key={i} className={`ccard ${d?.deck ?? ''}`}><span className="cn">{d?.name ?? id}</span><span className="ct">{d?.text}</span></div>; })}
          </div>
        )}
        <button className="btn" onClick={() => setShow(null)}>Listo</button>
      </div>
    </Layer>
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
