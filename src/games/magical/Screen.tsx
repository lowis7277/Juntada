// Magical Athlete: la pantalla de puntos, en el medio de la mesa.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet } from '../../components/ui';
import type { GameApi } from '../../core/types';
import { store } from '../../lib/util';
import { MAX, PRIZES, ranking, type Action, type View } from './logic';
import { Rules } from './rules';
import './magical.css';

const NAMES = 'magical.names';
type P = { view: View; api: GameApi };
type S = { view: View; send: (a: Action) => void };

export function Screen({ view, api }: P) {
  const [rules, setRules] = useState(false);
  const send = (a: Action) => api.send(a);
  const [p1, p2] = PRIZES[view.race];
  useEffect(() => { window.scrollTo(0, 0); }, [view.phase]);
  return (
    <div className="ma">
      <header className="ma-bar">
        <div className="ma-bar-t">
          <b>{view.phase === 'setup' ? 'Magical Athlete' : view.phase === 'done' ? 'Fin de la partida' : `Carrera ${view.race + 1} de ${PRIZES.length}`}</b>
          {(view.phase === 'race' || view.phase === 'finish') && <small>1.º suma {p1} · 2.º suma {p2}</small>}
        </div>
        <button type="button" className="iconbtn" aria-label="Reglas" onClick={() => setRules(true)}><b className="ma-q">?</b></button>
        {api.openMenu && <button type="button" className="iconbtn" aria-label="Menú: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
        </button>}
      </header>
      {view.phase === 'setup' && <Setup view={view} send={send} />}
      {view.phase === 'race' && <Race view={view} send={send} />}
      {view.phase === 'finish' && <Finish key={view.race} view={view} send={send} />}
      {view.phase === 'done' && <Done view={view} send={send} api={api} />}
      {createPortal(<Sheet open={rules} onClose={() => setRules(false)} title="Los puntos"><div className="rules"><Rules /></div></Sheet>, document.body)}
    </div>
  );
}

function Setup({ view, send }: S) {
  const [name, setName] = useState('');
  const n = view.rows.length;
  const saved = store.get<string[]>(NAMES, []);
  const taken = view.rows.some((r) => r.name.toLowerCase() === name.trim().toLowerCase());
  const add = () => { if (name.trim() && !taken) { send({ t: 'add', name }); setName(''); } };
  return (
    <>
      <section className="panel">
        <h3>¿Quiénes juegan?</h3>
        {n === 0 && saved.length > 1 && <button type="button" className="btn ghost ma-gap" onClick={() => send({ t: 'names', names: saved })}>Los de la última vez: {saved.join(', ')}</button>}
        <ul className="ma-names">{view.rows.map((r, i) => <li key={r.name} className={`c${i}`}><b>{r.name}</b><button type="button" className="iconbtn" aria-label={`Sacar a ${r.name}`} onClick={() => send({ t: 'del', i })}>✕</button></li>)}</ul>
        {n < MAX && <form className="ma-add" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input className="inp" value={name} maxLength={16} placeholder="Nombre" aria-label="Nombre del jugador" onChange={(e) => setName(e.target.value)} />
          <button className="btn" disabled={!name.trim() || taken}>Sumar</button>
        </form>}
        {taken && <p className="ma-p">Ya hay alguien con ese nombre.</p>}
      </section>
      <button type="button" className="btn" disabled={n < 2} onClick={() => { store.set(NAMES, view.rows.map((r) => r.name)); send({ t: 'start' }); }}>{n < 2 ? 'Faltan jugadores' : 'Empezar la carrera 1'}</button>
    </>
  );
}

function Race({ view, send }: S) {
  const top = Math.max(...view.rows.map((r) => r.pts));
  return (
    <>
      <ul className="ma-rows">
        {view.rows.map((r, i) => (
          <li key={r.name} className={`c${i}`}>
            <button type="button" className="ma-pm" disabled={r.pts === 0} aria-label={`Restar 1 a ${r.name}`} onClick={() => send({ t: 'pts', i, d: -1 })}>−</button>
            <span className="ma-who"><b>{r.name}{top > 0 && r.pts === top ? ' 👑' : ''}</b><em key={r.pts} aria-label={`${r.pts} puntos`}>{r.pts}</em></span>
            <button type="button" className="ma-pm" aria-label={`Sumar 1 a ${r.name}`} onClick={() => send({ t: 'pts', i, d: 1 })}>+</button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn" onClick={() => send({ t: 'finish', ti: view.ti })}>Terminó la carrera</button>
      {view.undo && <button type="button" className="btn ghost small ma-gap" onClick={() => send({ t: 'undo', ti: view.ti })}>↶ Deshacer {view.undo}</button>}
    </>
  );
}

type Who = number | null | undefined;
function Finish({ view, send }: S) {
  const [first, setFirst] = useState<Who>();
  const [second, setSecond] = useState<Who>();
  const [p1, p2] = PRIZES[view.race];
  const list = (who: Who, set: (w: Who) => void, label: string) => (
    <div className="ma-pick" role="group" aria-label={label}>
      {view.rows.map((r, i) => <button key={r.name} type="button" className={`c${i} ${who === i ? 'on' : ''}`} aria-pressed={who === i} onClick={() => set(i)}>{r.name}</button>)}
      <button type="button" className={`none ${who === null ? 'on' : ''}`} aria-pressed={who === null} onClick={() => set(null)}>Nadie</button>
    </div>
  );
  return (
    <>
      <section className="panel"><h3>1.º, suma {p1}</h3>{list(first, setFirst, 'Quién salió primero')}</section>
      <section className="panel"><h3>2.º, suma {p2}</h3>{list(second, setSecond, 'Quién salió segundo')}</section>
      <button type="button" className="btn" disabled={first === undefined || second === undefined} onClick={() => send({ t: 'prize', first: first ?? null, second: second ?? null, ti: view.ti })}>{view.race === PRIZES.length - 1 ? 'Sumar y ver quién ganó' : `Sumar y pasar a la carrera ${view.race + 2}`}</button>
      <button type="button" className="btn ghost small ma-gap" onClick={() => send({ t: 'back', ti: view.ti })}>Todavía no terminó</button>
    </>
  );
}

function Done({ view, send, api }: S & P) {
  const rank = ranking(view.rows);
  const win = rank.filter((r) => r.pos === 1).map((r) => r.name);
  return (
    <>
      <h2 className="ma-win">{win.length > 1 ? `Empate: ${win.join(' y ')}` : `¡Ganó ${win[0]}!`}</h2>
      <ol className="ma-rank">{rank.map((r) => <li key={r.name} className={`c${view.rows.findIndex((x) => x.name === r.name)}`}><span>{r.pos}.º</span><b>{r.name}</b><em>{r.pts}</em></li>)}</ol>
      <button type="button" className="btn" onClick={() => api.backToRoom()}>Terminar</button>
      {view.undo && <button type="button" className="btn ghost small ma-gap" onClick={() => send({ t: 'undo', ti: view.ti })}>↶ Deshacer {view.undo}</button>}
    </>
  );
}
