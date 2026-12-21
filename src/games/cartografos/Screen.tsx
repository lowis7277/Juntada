// Cartógrafos: la pantalla del celu que va en el medio de la mesa.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet } from '../../components/ui';
import type { GameApi } from '../../core/types';
import { plural } from '../../lib/util';
import { Coin, GoalArt, Ruin, ShapeArt, Tile } from './art';
import { CARDS, EDICTS, GOAL, SEASONS, TERRAIN_NAME, type Card } from './cards';
import type { Action, View } from './logic';
import { Rules } from './rules';
import './cartografos.css';

type P = { view: View; api: GameApi };
type Open = { k: 'goal'; i: number } | { k: 'card'; id: string } | { k: 'rules' } | null;

export function Screen({ view, api }: P) {
  const [open, setOpen] = useState<Open>(null);
  const send = (a: Action) => api.send(a);
  const se = SEASONS[view.season];
  const title = view.phase === 'setup' ? 'Armar la partida' : view.phase === 'done' ? 'Fin de la partida' : `${se.icon} ${se.name}`;
  return (
    <div className="cg">
      <header className="cg-bar">
        <div className="cg-bar-t"><b>{title}</b>{(view.phase === 'play' || view.phase === 'score') && <Time view={view} />}</div>
        <button type="button" className="iconbtn" aria-label="Reglas" onClick={() => setOpen({ k: 'rules' })}><b className="cg-q">?</b></button>
        {api.openMenu && <button type="button" className="iconbtn" aria-label="Menú: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
        </button>}
      </header>
      {view.phase === 'setup' && <Setup view={view} send={send} open={setOpen} />}
      {view.phase === 'play' && <Play view={view} send={send} open={setOpen} />}
      {view.phase === 'score' && <Score view={view} send={send} />}
      {view.phase === 'done' && <Done view={view} api={api} />}
      {createPortal(
        <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.k === 'rules' ? 'Cómo se juega' : open?.k === 'goal' ? `Edicto ${EDICTS[open.i]}` : open?.k === 'card' ? CARDS[open.id].name : ''}>
          {open?.k === 'rules' && <div className="rules"><Rules /></div>}
          {open?.k === 'goal' && <GoalFull id={view.goals[open.i]} solo={view.solo} />}
          {open?.k === 'card' && <CardView c={CARDS[open.id]} solo={view.solo} />}
        </Sheet>, document.body)}
    </div>
  );
}

/** El tiempo de la estación: una rayita por punto. */
function Time({ view }: { view: View }) {
  const max = SEASONS[view.season].time;
  return (
    <span className="cg-time" role="img" aria-label={`Tiempo ${view.time} de ${max}`}>
      {Array.from({ length: max }, (_, i) => <i key={i} className={i < view.time ? 'on' : ''} />)}
      <em>{view.time}/{max}</em>
    </span>
  );
}

function CardView({ c, onRuin, solo }: { c: Card; onRuin?: boolean; solo: boolean }) {
  if (c.kind === 'ruin') return <div className="cg-card ruin"><h2>{c.name}</h2><Ruin s={110} /><p>La próxima forma va <b>sobre una ruina</b> del mapa.</p></div>;
  if (c.kind === 'ambush') {
    const izq = c.dir === 'izq';
    return (
      <div className="cg-card amb">
        <span className="cg-tag">¡Emboscada!</span>
        <h2>{c.name}</h2>
        <div className="cg-shape-big"><ShapeArt shape={c.shape} t="monstruo" cell={44} /></div>
        {solo
          ? <p>Empezá en la esquina de <b>{c.corner}</b> y recorré el borde {izq ? 'en el sentido del reloj' : 'al revés del reloj'}. Dibujala en el primer lugar donde entre, <b>sin girarla</b>. Si no entra, probá un espacio más adentro; si no hay lugar, ignorala.</p>
          : <><p className="cg-pass"><span aria-hidden="true">{izq ? '↻' : '↺'}</span> Pasen el mapa al de su <b>{izq ? 'izquierda' : 'derecha'}</b></p>
            <p>Dibujen los monstruos donde más molesten y devuelvan el mapa. Si no entran, va un cuadrado solo.</p></>}
      </div>
    );
  }
  const many = c.terrains.length > 2;
  return (
    <div className="cg-card">
      <span className="cg-clock" aria-label={`Tiempo ${c.time}`}>⏳{c.time}</span>
      <h2>{c.name}</h2>
      {onRuin && <p className="cg-onruin"><Ruin s={26} c="#fff" /> Va sobre una ruina</p>}
      <div className={`cg-terr ${many ? 'many' : ''}`}>
        {c.terrains.map((t, i) => <span key={t} className="cg-or">{i > 0 && !many && <em>o</em>}<span className="cg-t"><Tile t={t} s={many ? 46 : 60} /><small>{TERRAIN_NAME[t]}</small></span></span>)}
      </div>
      <div className="cg-shapes">
        {c.shapes.map((s, i) => <span key={i} className="cg-or">{i > 0 && <em>o</em>}<span className="cg-s"><ShapeArt shape={s} cell={c.shapes.length > 1 ? 30 : 36} />{s.coin && <Coin s={32} />}</span></span>)}
      </div>
    </div>
  );
}

function Goals({ view, open, now }: { view: View; open: (o: Open) => void; now: number[] }) {
  return (
    <div className="cg-goals">
      {view.goals.map((id, i) => (
        <button key={id} type="button" className={`cg-goal ${now.includes(i) ? 'on' : ''}`} onClick={() => open({ k: 'goal', i })} aria-label={`Edicto ${EDICTS[i]}: ${GOAL[id].name}`}>
          <b>{EDICTS[i]}</b><span>{now.length === 0 && <small>{GOAL[id].name}</small>}{GOAL[id].short}</span>
        </button>
      ))}
    </div>
  );
}

function GoalFull({ id, solo }: { id: string; solo: boolean }) {
  const g = GOAL[id];
  return (
    <div className="cg-full">
      <h3>{g.name}</h3>
      <p className="cg-full-t">{g.text}</p>
      <GoalArt g={g} cell={g.ex[0].length > 5 ? 38 : 44} />
      <p className="cg-note">{g.note}</p>
      {solo && <p className="cg-note">Jugando solo, resta {g.solo} al final.</p>}
    </div>
  );
}

function Setup({ view, send, open }: { view: View; send: (a: Action) => void; open: (o: Open) => void }) {
  return (
    <>
      <section className="panel">
        <h3>Antes de empezar</h3>
        <p className="cg-p">Un mapa impreso y un lápiz para cada uno. Elijan entre todos el <b>mapa A</b> o el <b>B</b>, y dejen este celu en el medio.</p>
        <div className="cg-mode" role="group" aria-label="Cuántos juegan">
          <button type="button" className={view.solo ? '' : 'on'} aria-pressed={!view.solo} onClick={() => send({ t: 'solo', on: false })}>Varios</button>
          <button type="button" className={view.solo ? 'on' : ''} aria-pressed={view.solo} onClick={() => send({ t: 'solo', on: true })}>Juego solo</button>
        </div>
      </section>
      <section className="panel">
        <h3>Los objetivos de hoy</h3>
        <p className="cg-p">Tocá uno para ver un ejemplo dibujado.</p>
        <Goals view={view} open={open} now={[]} />
        <button type="button" className="btn ghost small" onClick={() => send({ t: 'draw' })}>Sortear otros</button>
      </section>
      <div className="stack"><button type="button" className="btn" onClick={() => send({ t: 'start' })}>Empezar la primavera</button></div>
    </>
  );
}

function Play({ view, send, open }: { view: View; send: (a: Action) => void; open: (o: Open) => void }) {
  // Recién dada vuelta una carta, el botón espera un momento: así un doble toque no saca otra.
  const [wait, setWait] = useState(false);
  useEffect(() => {
    if (!view.shown.length) return;
    setWait(true);
    const t = setTimeout(() => setWait(false), 1200);
    return () => clearTimeout(t);
  }, [view.ti, view.shown.length]);
  const last = view.shown[view.shown.length - 1];
  const s = SEASONS[view.season];
  const before = view.shown.slice(0, -1);
  return (
    <>
      <div className="cg-stage" key={last ?? 'back'}>
        {last ? <CardView c={CARDS[last]} onRuin={view.onRuin} solo={view.solo} />
          : <button type="button" className="cg-back" onClick={() => send({ t: 'flip', ti: view.ti })}><span aria-hidden="true">🧭</span>Tocá para dar vuelta la primera carta</button>}
      </div>
      {view.ruin && last && CARDS[last].kind === 'ambush' && <p className="note">Antes salió una ruina: la próxima forma va sobre una ruina del mapa.</p>}
      {last && (view.over
        ? <button type="button" className="btn cg-go" disabled={wait} onClick={() => send({ t: 'score', ti: view.ti })}>Ya dibujamos: puntuar {s.name.toLowerCase()}</button>
        : <button type="button" className="btn cg-go" disabled={wait} onClick={() => send({ t: 'flip', ti: view.ti })}>Ya dibujamos: otra carta</button>)}
      <p className="eyebrow cg-h">Objetivos · ahora puntúan {EDICTS[s.edicts[0]]} y {EDICTS[s.edicts[1]]}</p>
      <Goals view={view} open={open} now={s.edicts} />
      {before.length > 0 && (
        <>
          <p className="eyebrow cg-h">Ya salieron</p>
          <div className="cg-past">{before.map((id) => <button type="button" key={id} onClick={() => open({ k: 'card', id })}>{CARDS[id].name}</button>)}</div>
        </>
      )}
      <p className="hint">{view.hidden === 0 ? 'No quedan emboscadas en el mazo.' : `Hay ${view.hidden} ${plural(view.hidden, 'emboscada')} en el mazo.`}</p>
    </>
  );
}

function Score({ view, send }: { view: View; send: (a: Action) => void }) {
  const s = SEASONS[view.season], next = SEASONS[view.season + 1];
  return (
    <>
      <p className="cg-p cg-lead">Cada uno anota en su hoja, en los casilleros de {s.name.toLowerCase()}:</p>
      {s.edicts.map((i) => <section key={i} className="panel cg-sc"><span className="cg-let">{EDICTS[i]}</span><GoalFull id={view.goals[i]} solo={false} /></section>)}
      <section className="panel cg-extra">
        <p><Coin s={34} /><span><b>+1</b> por cada moneda marcada</span></p>
        <p><Tile t="monstruo" s={34} /><span><b>−1</b> por cada espacio vacío que toca un monstruo</span></p>
      </section>
      <button type="button" className="btn cg-go" onClick={() => send({ t: 'next', ti: view.ti })}>{next ? `Empezar ${next.name.toLowerCase()} ${next.icon}` : 'Terminar la partida'}</button>
    </>
  );
}

const RANK: [number, string][] = [[30, 'Leyenda de los mapas'], [20, 'Gran maestro'], [10, 'Topógrafo de oficio'], [0, 'Aprendiz'], [-5, 'Aficionado'], [-10, 'Ayudante torpe'], [-20, 'Garabateador'], [-30, 'Se tomó la tinta']];
function Done({ view, api }: P) {
  return (
    <>
      <section className="panel">
        <h3>Sumen las 4 estaciones</h3>
        {view.solo
          ? <><p className="cg-p">A tu total restale <b className="cg-num">{view.soloSum}</b>, lo que valen los 4 objetivos de esta partida. Tu título:</p>
            <ul className="cg-rank">{RANK.map(([n, t]) => <li key={n}><b>{n < 0 ? `−${-n}` : n} o más</b><span>{t}</span></li>)}</ul></>
          : <p className="cg-p">Gana el que juntó más estrellas. Si empatan, gana el que perdió menos por los monstruos.</p>}
      </section>
      <div className="stack"><button type="button" className="btn" onClick={() => api.backToRoom()}>Terminar</button></div>
    </>
  );
}
