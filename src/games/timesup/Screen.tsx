// Time's Up: la pantalla del celu que pasa de mano en mano.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet } from '../../components/ui';
import { gameNow } from '../../core/clock';
import type { GameApi } from '../../core/types';
import { fx } from '../../lib/fx';
import { plural, store } from '../../lib/util';
import { MAXLEN, ROUNDS, SECS, SIZES, TEAMS, clean, total, type Action, type View } from './logic';
import { NAMES } from './names';
import { Rules } from './rules';
import './timesup.css';

type P = { view: View; api: GameApi };
type S = { view: View; send: (a: Action) => void };
const Team = ({ t }: { t: number }) => <b className={`tu-t t${t}`}>{TEAMS[t]}</b>;
const HOW = [
  { title: 'Hablando', text: 'Decí todo lo que quieras, menos el nombre o una parte. No se puede pasar.' },
  { title: 'Una sola palabra', text: 'Una palabra por personaje y un solo intento. Si le erran, pasá.' },
  { title: 'Solo mímica', text: 'Gestos y ruidos, sin hablar. Un solo intento: si le erran, pasá.' },
];

export function Screen({ view, api }: P) {
  const [rules, setRules] = useState(false);
  const send = (a: Action) => api.send(a);
  const on = view.phase === 'ready' || view.phase === 'review';
  useEffect(() => { window.scrollTo(0, 0); }, [view.phase]);
  return (
    <div className="tu">
      {view.phase !== 'play' && <header className="tu-bar">
        <div className="tu-bar-t">
          <b>{on ? `Ronda ${view.round + 1}: ${HOW[view.round].title.toLowerCase()}` : view.phase === 'done' ? 'Fin de la partida' : "Time's Up"}</b>
          {on && <small>{view.left === 0 ? 'Los sacaron a todos' : view.left === 1 ? 'Falta 1 personaje' : `Faltan ${view.left} personajes`}</small>}
        </div>
        <button type="button" className="iconbtn" aria-label="Reglas" onClick={() => setRules(true)}><b className="tu-q">?</b></button>
        {api.openMenu && <button type="button" className="iconbtn" aria-label="Menú: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
        </button>}
      </header>}
      {view.phase === 'setup' && <Setup view={view} send={send} />}
      {view.phase === 'ready' && <Ready view={view} send={send} />}
      {view.phase === 'play' && <Play view={view} send={send} openMenu={api.openMenu} />}
      {view.phase === 'review' && <Review view={view} send={send} />}
      {view.phase === 'done' && <Done view={view} api={api} />}
      {createPortal(<Sheet open={rules} onClose={() => setRules(false)} title="Cómo se juega"><div className="rules"><Rules /></div></Sheet>, document.body)}
    </div>
  );
}

const OWN = 'timesup.own';
/** Los personajes que escriben ellos: quedan guardados en el celu. */
function OwnNames({ own, save }: { own: string[]; save: (n: string[]) => void }) {
  const [v, setV] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const name = clean(v);
  const dup = [...NAMES, ...own].some((n) => n.toLowerCase() === name.toLowerCase());
  return (
    <details className="panel tu-own">
      <summary>Personajes propios{own.length > 0 && <small>{own.length}</small>}</summary>
      <form onSubmit={(e) => { e.preventDefault(); if (name && !dup) { save([name, ...own]); setV(''); box.current?.focus(); } }}>
        <input ref={box} className="inp" value={v} maxLength={MAXLEN} placeholder="El tío Carlos" aria-label="Personaje" onChange={(e) => setV(e.target.value)} />
        <button className="btn" disabled={!name || dup}>Agregar</button>
      </form>
      {dup && <p className="tu-p">Ese ya está.</p>}
      {own.length > 0 && <ul>{own.map((n) => <li key={n}><span>{n}</span><button type="button" className="iconbtn" aria-label={`Borrar ${n}`} onClick={() => save(own.filter((x) => x !== n))}>✕</button></li>)}</ul>}
    </details>
  );
}

function Pick({ label, list, value, onPick, unit = '' }: { label: string; list: number[]; value: number; onPick: (n: number) => void; unit?: string }) {
  return (
    <div className="tu-pick" role="group" aria-label={label}>
      <span>{label}</span>
      <div>{list.map((n) => <button key={n} type="button" className={n === value ? 'on' : ''} aria-pressed={n === value} onClick={() => onPick(n)}>{n}{unit}</button>)}</div>
    </div>
  );
}

function Setup({ view, send }: S) {
  const [own, setOwn] = useState<string[]>(() => store.get<string[]>(OWN, []));
  return (
    <>
      <section className="panel">
        <Pick label="Equipos" list={[2, 3, 4]} value={view.teams} onPick={(teams) => send({ t: 'set', teams })} />
        <Pick label="Personajes" list={SIZES} value={view.size} onPick={(size) => send({ t: 'set', size })} />
        <Pick label="Tiempo por turno" list={SECS} value={view.secs} unit=" s" onPick={(secs) => send({ t: 'set', secs })} />
      </section>
      <p className="tu-p">Repártanse en {Array.from({ length: view.teams }, (_, t) => <span key={t}>{t > 0 && (t === view.teams - 1 ? ' y ' : ', ')}<Team t={t} /></span>)}. Arranca Verde.</p>
      <button type="button" className="btn tu-go" onClick={() => send({ t: 'start', own })}>Empezar</button>
      <OwnNames own={own} save={(n) => { setOwn(n); store.set(OWN, n); }} />
    </>
  );
}

function Scores({ view, add = 0 }: { view: View; add?: number }) {
  return <ul className="tu-scores">{view.score.map((s, t) => <li key={t} className={`t${t}`}><span>{TEAMS[t]}</span><b>{total(s) + (t === view.turn ? add : 0)}</b></li>)}</ul>;
}

function Ready({ view, send }: S) {
  const h = HOW[view.round];
  return (
    <div className="tu-stage">
      <small className="tu-n">Ronda {view.round + 1} de {ROUNDS}</small>
      <h2 className="tu-how">{h.title}</h2>
      <p className="tu-p">{h.text}</p>
      {view.round > 0 && <><p className="tu-p"><b>Son los mismos personajes.</b></p><Scores view={view} /></>}
      <p className="tu-p big">El que describe de <Team t={view.turn} /> agarra el celu.</p>
      <button type="button" className={`btn tu-start t${view.turn}`} onClick={() => send({ t: 'go', ti: view.ti })}>¡Arrancar el reloj!</button>
    </div>
  );
}

function Play({ view, send, openMenu }: S & { openMenu?: () => void }) {
  const [now, setNow] = useState(() => gameNow());
  // Un toque de más no se come al personaje siguiente.
  const since = useRef(0);
  useEffect(() => { since.current = Date.now(); }, [view.ti]);
  useEffect(() => { const i = setInterval(() => setNow(gameNow()), 200); return () => clearInterval(i); }, []);
  const ms = Math.max(0, Math.min(view.secs * 1000, view.deadline - now)), s = Math.ceil(ms / 1000);
  useEffect(() => { if (s <= 5 && s > 0) fx.play('tap'); }, [s]);
  const tap = (a: Action) => { if (Date.now() - since.current > 350) send(a); };
  const size = view.card!.length > 20 ? 'l' : view.card!.length > 11 ? 'm' : 's';
  return (
    <div className={`tu-play t${view.turn} ${s <= 5 ? 'hot' : ''}`}>
      <div className="tu-clock">
        <b role="timer" aria-label={`${s} segundos`}>{s}</b>
        <span>{HOW[view.round].title}</span>
        {openMenu && <button type="button" className="iconbtn" aria-label="Menú: pausa, sonido y terminar" onClick={openMenu}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg></button>}
      </div>
      <div className="tu-time" aria-hidden="true"><i style={{ width: `${(ms / (view.secs * 1000)) * 100}%` }} /></div>
      <div className="tu-card"><b key={view.card} className={size}>{view.card}</b></div>
      <button type="button" className="btn tu-yes" onClick={() => tap({ t: 'got', ti: view.ti })}>¡La sacaron!</button>
      {view.round > 0
        ? <button type="button" className="btn ghost tu-no" onClick={() => tap({ t: 'pass', ti: view.ti })}>Pasar</button>
        : view.canSwap && <button type="button" className="btn ghost small tu-no" onClick={() => tap({ t: 'swap', ti: view.ti })}>No lo conozco: cambiar</button>}
    </div>
  );
}

function Review({ view, send }: S) {
  const n = view.got.filter((g) => g.ok).length + (view.last?.ok ? 1 : 0);
  const next = (view.turn + 1) % view.teams;
  // Al sonar el reloj el dedo puede venir en camino: los botones esperan un instante.
  const [calm, setCalm] = useState(false);
  useEffect(() => { const t = setTimeout(() => setCalm(true), 900); return () => clearTimeout(t); }, []);
  const tap = (a: Action) => { if (calm) send(a); };
  return (
    <div className="tu-stage">
      <h2>{view.last ? '¡Tiempo!' : '¡Se terminó el mazo!'}</h2>
      <p className="tu-p big"><Team t={view.turn} /> sacó <b>{n}</b></p>
      {view.got.length > 0 && <>
        <ul className="tu-got">{view.got.map((g, i) => <li key={g.name}><button type="button" className={g.ok ? '' : 'off'} aria-pressed={g.ok} onClick={() => tap({ t: 'fix', i, ti: view.ti })}>{g.name}</button></li>)}</ul>
        <p className="tu-p small">¿Marcaste uno de más? Tocalo.</p>
      </>}
      {view.last && <button type="button" className={`btn ghost small tu-last ${view.last.ok ? 'on' : ''}`} aria-pressed={view.last.ok} onClick={() => tap({ t: 'fix', i: -1, ti: view.ti })}>{view.last.ok ? '✓ El último también vale' : 'El último lo dijeron justo: sumarlo'}</button>}
      <Scores view={view} add={n} />
      {view.ends
        ? <button type="button" className="btn" onClick={() => tap({ t: 'next', ti: view.ti })}>{view.round === ROUNDS - 1 ? 'Ver quién ganó' : `Ir a la ronda ${view.round + 2}`}</button>
        : <><p className="tu-p big">Pasale el celu a <Team t={next} /></p><button type="button" className={`btn tu-start t${next}`} onClick={() => tap({ t: 'next', ti: view.ti })}>¡Arrancar el reloj!</button></>}
    </div>
  );
}

function Done({ view, api }: P) {
  const sum = view.score.map(total), max = Math.max(...sum);
  const win = sum.flatMap((s, t) => (s === max ? [t] : []));
  return (
    <div className="tu-stage">
      <div className={`tu-end ${win.length === 1 ? `t${win[0]}` : 'tie'}`}><small>{win.length === 1 ? 'Gana' : 'Empate'}</small><b>{win.map((t) => TEAMS[t]).join(' y ')}</b><small>{max} {plural(max, 'punto')}</small></div>
      <table className="tu-table">
        <thead><tr><th>Equipo</th><th>Hablando</th><th>Palabra</th><th>Mímica</th><th>Total</th></tr></thead>
        <tbody>{view.score.map((s, t) => <tr key={t}><th><Team t={t} /></th>{s.map((n, r) => <td key={r}>{n}</td>)}<td><b>{sum[t]}</b></td></tr>)}</tbody>
      </table>
      <button type="button" className="btn" onClick={() => api.backToRoom()}>Terminar</button>
    </div>
  );
}
