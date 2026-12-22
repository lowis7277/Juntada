// Just One: la pantalla del único celu. Lo tienen siempre los que dan pistas; el que adivina no lo toca.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet } from '../../components/ui';
import type { GameApi } from '../../core/types';
import { plural } from '../../lib/util';
import { CARDS, PER_CARD, type Action, type Out, type View } from './logic';
import { Rules } from './rules';
import './justone.css';

type P = { view: View; api: GameApi };
type S = { view: View; send: (a: Action) => void };

export function Screen({ view, api }: P) {
  const [rules, setRules] = useState(false);
  const send = (a: Action) => api.send(a);
  const playing = view.phase !== 'setup' && view.phase !== 'done';
  useEffect(() => { window.scrollTo(0, 0); }, [view.phase]);
  return (
    <div className="jo">
      <header className="jo-bar">
        <div className="jo-bar-t">
          <b>{playing ? `${view.won} ${plural(view.won, 'punto')}` : view.phase === 'done' ? 'Fin de la partida' : 'Just One'}</b>
          {playing && <small>{view.left === 0 ? 'No quedan cartas' : view.left === 1 ? 'Queda 1 carta' : `Quedan ${view.left} cartas`}</small>}
        </div>
        <button type="button" className="iconbtn" aria-label="Reglas" onClick={() => setRules(true)}><b className="jo-q">?</b></button>
        {api.openMenu && <button type="button" className="iconbtn" aria-label="Menú: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
        </button>}
      </header>
      {view.phase === 'setup' && <Setup view={view} send={send} />}
      {view.phase === 'pick' && <Pick view={view} send={send} />}
      {view.phase === 'word' && <Word key={view.ti} view={view} send={send} />}
      {view.phase === 'guess' && <Guess key={view.ti} view={view} send={send} />}
      {view.phase === 'result' && <Turn view={view} send={send} />}
      {view.phase === 'done' && <Done view={view} api={api} />}
      {createPortal(<Sheet open={rules} onClose={() => setRules(false)} title="Cómo se juega"><div className="rules"><Rules /></div></Sheet>, document.body)}
    </div>
  );
}

function Setup({ view, send }: S) {
  return (
    <>
      <section className="panel">
        <h3>Antes de empezar</h3>
        <p className="jo-p">Papel y marcador para cada uno. Son un solo equipo: hay que adivinar la mayor cantidad de las {CARDS} cartas.</p>
        <p className="jo-p">¿Cuántos juegan?</p>
        <div className="jo-mode" role="group" aria-label="Cuántos juegan">
          <button type="button" className={view.three ? 'on' : ''} aria-pressed={view.three} onClick={() => send({ t: 'three', on: true })}>Somos 3</button>
          <button type="button" className={view.three ? '' : 'on'} aria-pressed={!view.three} onClick={() => send({ t: 'three', on: false })}>4 o más</button>
        </div>
        {view.three && <p className="jo-p jo-top">Siendo 3, cada uno escribe <b>dos pistas</b> distintas, en papeles separados.</p>}
      </section>
      <p className="jo-p">Elijan quién adivina primero. <b>El celu lo tienen los demás</b>: el que adivina no lo toca.</p>
      <button type="button" className="btn" onClick={() => send({ t: 'start' })}>Empezar</button>
    </>
  );
}

/** La palabra se abre sola solo si se acaba de elegir el número acá: al recargar o volver, arranca tapada. */
let openAt = -1;

function Pick({ view, send }: S) {
  const first = view.left === CARDS;
  return (
    <div className="jo-stage">
      <h2>{view.out.length ? 'Que diga otro número' : 'Que diga un número'}</h2>
      <p className="jo-p">{view.out.length ? 'Alguien no conocía esa palabra.' : <>{!first && <>Ahora adivina otro: <b>si tiene el celu, que lo pase.</b> </>}El que adivina dice un número en voz alta y ustedes lo tocan. Que no vea la pantalla.</>}</p>
      <div className="jo-nums">
        {Array.from({ length: PER_CARD }, (_, n) => <button key={n} type="button" className={`jo-num n${n}`} disabled={view.out.includes(n)} onClick={() => { openAt = view.ti + 1; send({ t: 'pick', n, ti: view.ti }); }}>{n + 1}</button>)}
      </div>
    </div>
  );
}

function Word({ view, send }: S) {
  const [show, setShow] = useState(openAt === view.ti);
  return (
    <div className="jo-stage">
      <h2>Escriban su pista</h2>
      <p className="jo-p">{view.three ? <><b>Dos pistas</b> cada uno, de una palabra,</> : <><b>Una sola palabra</b> cada uno,</>} sin mostrarla.</p>
      <button type="button" className={`jo-word ${show ? 'on' : ''}`} onClick={() => setShow(!show)}>
        {show ? <><b style={{ fontSize: size(view.word!) }}>{view.word}</b><small>Tocá para taparla</small></> : <><span aria-hidden="true">🙈</span><small>Toquen para ver la palabra (el que adivina no)</small></>}
      </button>
      <p className="jo-p">Cuando estén todas, compárenlas sin que las vea el que adivina y <b>saquen todas las repetidas</b>.</p>
      <button type="button" className="btn" onClick={() => send({ t: 'compared', ti: view.ti })}>Listo, que adivine</button>
      {view.out.length < PER_CARD - 1 && <button type="button" className="btn ghost small jo-top" onClick={() => send({ t: 'other', ti: view.ti })}>Alguien no la conoce: otro número</button>}
    </div>
  );
}
const size = (w: string) => `min(52px, ${(140 / w.length).toFixed(1)}vw)`;

function Guess({ view, send }: S) {
  const [show, setShow] = useState(false);
  const mark = (r: Out) => send({ t: 'mark', r, ti: view.ti });
  return (
    <div className="jo-stage">
      <h2>¡A adivinar!</h2>
      <p className="jo-p">Muéstrenle las pistas que quedaron. Tiene <b>un solo intento</b>, y si no se anima puede pasar.</p>
      <button type="button" className={`jo-word low ${show ? 'on' : ''}`} onClick={() => setShow(!show)}>
        {show ? <><b style={{ fontSize: size(view.word!) }}>{view.word}</b><small>Tocá para taparla</small></> : <small>🙈 Toquen para ver la palabra (el que adivina no)</small>}
      </button>
      <p className="jo-p">¿Cómo le fue?</p>
      <div className="jo-outs">
        <button type="button" className="jo-out ok" onClick={() => mark('ok')}><b>Acertó</b><small>+1 punto</small></button>
        <button type="button" className="jo-out" onClick={() => mark('pass')}><b>Pasó</b><small>pierden esta carta; también si no quedó ninguna pista</small></button>
        <button type="button" className="jo-out bad" onClick={() => mark('bad')}><b>Se equivocó</b><small>{view.left > 1 ? 'pierden esta carta y la siguiente' : 'es la última: pierden un punto'}</small></button>
      </div>
      <button type="button" className="btn ghost small jo-top" onClick={() => send({ t: 'back', ti: view.ti })}>Volver a las pistas</button>
    </div>
  );
}

function Turn({ view, send }: S) {
  const t = view.last === 'ok' ? '¡Bien!' : view.last === 'pass' ? 'Pasaron' : 'No era';
  return (
    <div className="jo-stage">
      <h2>{t}</h2>
      <div className={`jo-word flat on ${view.last}`}><small>La palabra era</small><b style={{ fontSize: size(view.word!) }}>{view.word}</b></div>
      <p className="jo-p">{view.last === 'ok' ? 'Suman 1 punto.' : view.last === 'pass' ? 'Pierden solo esta carta.' : view.lostCard ? 'Pierden esta carta y la siguiente.' : view.lostPoint ? 'Era la última carta: pierden un punto.' : 'Era la última carta y no tenían puntos para perder.'}</p>
      <button type="button" className="btn" onClick={() => send({ t: 'next', ti: view.ti })}>{view.left ? 'Adivina el siguiente' : 'Ver cómo les fue'}</button>
      <button type="button" className="btn ghost small jo-top" onClick={() => send({ t: 'fix', ti: view.ti })}>Marqué mal: corregir</button>
    </div>
  );
}

const RANK: [number, string][] = [[13, '¡Perfecto! No se puede hacer mejor.'], [12, 'Increíble, casi perfecto.'], [11, 'Tremendo equipo.'], [9, 'Muy bien, se leen la mente.'], [7, 'Bien, van agarrándole la mano.'], [4, 'Buen comienzo. ¿Otra?'], [0, 'Hoy no fue. ¡Revancha!']];
function Done({ view, api }: P) {
  return (
    <div className="jo-stage">
      <div className="jo-word flat on ok"><b className="jo-total">{view.won}</b><small>de {CARDS} puntos</small></div>
      <h2>{RANK.find(([n]) => view.won >= n)![1]}</h2>
      <button type="button" className="btn jo-top" onClick={() => api.backToRoom()}>Terminar</button>
    </div>
  );
}
