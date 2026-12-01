// Pantallas del Truco (cada celu ve sus 3 cartas; la mesa y los cantos son públicos).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { Card, CardBack, Fosforos } from './art';
import { ENV_NAME, type Action, type Team, type View } from './logic';
import './truco.css';

type P = { view: View; api: GameApi };
const send = (api: GameApi, a: Action) => api.send(a);
const fmt = (api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));
const nameOf = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));
const TRUCO_BTN: Record<number, string> = { 2: '¡Truco!', 3: '¡Quiero retruco!', 4: '¡Quiero vale cuatro!' };
const ENV_BTN = { E: 'Envido', R: 'Real envido', F: 'Falta envido' } as const;

export function Screen({ view, api }: P) {
  if (!view.target) return <Setup view={view} api={api} />;
  return (
    <div className="truco">
      <Score view={view} api={api} />
      {view.done ? <Final view={view} api={api} /> : (
        <>
          <Table view={view} api={api} />
          <Calls view={view} api={api} />
          <HandOver view={view} api={api} />
          <MyHand view={view} api={api} />
        </>
      )}
      <Log view={view} api={api} />
      <Shout view={view} api={api} />
    </div>
  );
}

const teamLabel = (view: View, t: Team) => (t === view.myTeam ? 'Nosotros' : 'Ellos');
const members = (view: View, api: GameApi, t: Team) => view.seats.filter((p) => view.team[p] === t).map((p) => nameOf(api, p)).join(', ');

function Setup({ view, api }: P) {
  const pairs = view.seats.length > 2;
  return (
    <div className="truco">
      <section className="panel">
        <h2>Truco</h2>
        <p className="sub" style={{ marginTop: 6 }}>{pairs ? 'Siéntense en este orden, en ronda: los compañeros quedan intercalados.' : 'Mano a mano.'}</p>
        <ol className="seat-order">
          {view.seats.map((p) => <li key={p} className={`t${view.team[p]}`}><b>{nameOf(api, p)}</b> <span className="tag">{teamLabel(view, view.team[p])}</span></li>)}
        </ol>
        {view.can.target ? (
          <>
            <h3 className="sec">¿A cuántos puntos?</h3>
            <div className="row">
              <button className="btn" onClick={() => send(api, { t: 'target', v: 15 })}>A 15</button>
              <button className="btn" onClick={() => send(api, { t: 'target', v: 30 })}>A 30</button>
            </div>
          </>
        ) : <p className="wait">El anfitrión elige si se juega a 15 o a 30.</p>}
      </section>
    </div>
  );
}

function Score({ view, api }: P) {
  const halves = view.target === 30;
  const cell = (t: Team) => {
    const pts = view.score[t];
    return (
      <div className={`sc-team t${t} ${t === view.myTeam ? 'mine' : ''}`}>
        <span className="sc-name">{teamLabel(view, t)}</span>
        <span className="sc-pts">{pts}</span>
        <span className="sc-who">{members(view, api, t)}</span>
        {halves ? (
          <span className="sc-halves"><Fosforos n={Math.min(15, pts)} /><span className="sc-sep">{pts >= 15 ? 'buenas' : 'malas'}</span><Fosforos n={Math.max(0, pts - 15)} /></span>
        ) : <Fosforos n={pts} />}
      </div>
    );
  };
  return (
    <section className="scoreboard">
      {cell(view.myTeam)}
      <span className="sc-vs">a {view.target}</span>
      {cell(view.myTeam === 0 ? 1 : 0)}
    </section>
  );
}

function Table({ view, api }: P) {
  const h = view.hand; if (!h) return null;
  return (
    <section className="mesa">
      <div className="mesa-info">
        <span className="pill">Mano {view.handNo}</span>
        <span className="pill">{h.truco > 1 ? `${['', '', 'Truco', 'Retruco', 'Vale cuatro'][h.truco]} (${h.truco})` : 'Sin truco'}</span>
        {h.envido.done && h.envido.result && <span className="pill">Envido para {teamLabel(view, h.envido.result.winner)}</span>}
      </div>
      <ul className="seats">
        {view.seats.map((p) => (
          <li key={p} className={`t${view.team[p]} ${h.turn === p && !h.over ? 'turn' : ''} ${p === api.me ? 'me' : ''}`}>
            <span className="st-name">{nameOf(api, p)}</span>
            <span className="st-tags">{h.mano === p && <i>mano</i>}{view.dealer === p && <i>reparte</i>}</span>
            <span className="st-cards">{Array.from({ length: h.counts[p] }, (_, i) => <CardBack key={i} w={14} />)}</span>
          </li>
        ))}
      </ul>
      <div className="bazas">
        {h.bazas.map((b, i) => (
          <div key={i} className="baza">
            <span className="baza-n">{i + 1}ª {h.winners[i] !== undefined && <i>{h.winners[i] === 'parda' ? 'parda' : teamLabel(view, h.winners[i] as Team)}</i>}</span>
            <div className="baza-cards">
              {b.map((x) => (
                <div key={x.pid} className={`played t${view.team[x.pid]}`}>
                  <Card id={x.card} w={44} small />
                  <span>{nameOf(api, x.pid)}</span>
                </div>
              ))}
              {b.length === 0 && <span className="sub">Sin cartas todavía</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Calls({ view, api }: P) {
  const h = view.hand; if (!h || h.over) return null;
  const c = view.can;
  const envPending = h.envido.pending;
  const tp = h.trucoPending;
  if (c.answer) {
    const by = envPending ? h.envido.by! : tp!.by;
    const what = envPending ? h.envido.chain.map((x) => ENV_NAME[x]).join(' + ') : ['', '', 'Truco', 'Retruco', 'Vale cuatro'][tp!.level];
    return (
      <section className="calls answer">
        <p><b>{nameOf(api, by)}</b> cantó <b>{what}</b>. ¿Qué contestan?</p>
        <div className="opts">
          <button className="btn" onClick={() => send(api, { t: 'answer', v: 'quiero' })}>Quiero</button>
          <button className="btn ghost" onClick={() => send(api, { t: 'answer', v: 'noquiero' })}>No quiero</button>
          {envPending && c.envidoRaise.map((k) => <button key={k} className="btn gold" onClick={() => send(api, { t: 'envido', k })}>{ENV_BTN[k]}</button>)}
          {!envPending && c.truco && <button className="btn red" onClick={() => send(api, { t: 'truco' })}>{TRUCO_BTN[c.truco]}</button>}
          {!envPending && c.envido.length > 0 && <p className="hint">El envido está primero:</p>}
          {!envPending && c.envido.map((k) => <button key={k} className="btn gold" onClick={() => send(api, { t: 'envido', k })}>{ENV_BTN[k]}</button>)}
        </div>
      </section>
    );
  }
  if (envPending || tp) {
    const by = envPending ? h.envido.by! : tp!.by;
    return <section className="calls wait"><p>⏳ {nameOf(api, by)} cantó {envPending ? h.envido.chain.map((x) => ENV_NAME[x]).join(' + ') : ['', '', 'Truco', 'Retruco', 'Vale cuatro'][tp!.level]}. Esperando que contesten.</p></section>;
  }
  return null;
}

function HandOver({ view, api }: P) {
  const h = view.hand; if (!h?.over) return null;
  const r = h.envido.result;
  return (
    <section className={`panel handover t${h.over.winner}`}>
      <h3>{h.over.winner === view.myTeam ? '¡La mano es nuestra!' : 'La mano es de ellos'}</h3>
      <p className="sub">+{h.over.points} para {teamLabel(view, h.over.winner).toLowerCase()} ({h.over.why}).</p>
      {r?.accepted && r.values && (
        <ul className="env-list">{view.seats.map((p) => <li key={p} className={`t${view.team[p]}`}><b>{nameOf(api, p)}</b> {r.values![p]}</li>)}</ul>
      )}
      {view.can.next && <button className="btn" onClick={() => send(api, { t: 'next' })}>Siguiente mano</button>}
    </section>
  );
}

function MyHand({ view, api }: P) {
  const h = view.hand; if (!h || h.over) return null;
  const c = view.can;
  const myTurn = h.turn === api.me;
  return (
    <section className="myhand">
      <div className="mh-top">
        <span className={myTurn ? 'mh-turn' : 'sub'}>{myTurn ? (c.play ? 'Te toca: tirá una carta' : 'Te toca, pero hay un canto pendiente') : `Juega ${nameOf(api, h.turn)}`}</span>
        <span className="mh-env">Tu envido: <b>{h.myEnvido}</b></span>
      </div>
      <div className="mh-cards">
        {h.mine.map((card) => <Card key={card} id={card} w={96} onClick={c.play ? () => send(api, { t: 'play', card }) : undefined} dim={!c.play} />)}
      </div>
      <div className="mh-actions">
        {!c.answer && c.truco && <button className="btn red" onClick={() => send(api, { t: 'truco' })}>{TRUCO_BTN[c.truco]}</button>}
        {!c.answer && c.envido.map((k) => <button key={k} className="btn gold small" onClick={() => send(api, { t: 'envido', k })}>{ENV_BTN[k]}</button>)}
        {c.mazo && <button className="btn ghost small" onClick={() => { if (confirm('¿Irse al mazo? Ellos se llevan los puntos en juego.')) send(api, { t: 'mazo' }); }}>Irse al mazo</button>}
      </div>
    </section>
  );
}

function Final({ view, api }: P) {
  const w = view.winner as Team;
  return (
    <section className={`panel final t${w}`}>
      <h2>{w === view.myTeam ? '¡Ganamos!' : 'Ganaron ellos'}</h2>
      <p className="sub">{members(view, api, w)} llegaron a {view.target}.</p>
      {api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}
    </section>
  );
}

function Log({ view, api }: P) {
  const [all, setAll] = useState(false);
  const lines = view.log.slice().reverse();
  return (
    <section className="clog">
      <div className="row" style={{ alignItems: 'center' }}><h3 className="sec" style={{ margin: 0 }}>Lo que pasó</h3><button className="btn ghost small" style={{ flex: 'none', width: 'auto' }} onClick={() => setAll(!all)}>{all ? 'Menos' : 'Ver todo'}</button></div>
      <ul>{(all ? lines : lines.slice(0, 4)).map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul>
    </section>
  );
}

/** El canto aparece en grande en todas las pantallas. */
function Shout({ view, api }: P) {
  const s = view.shout;
  const seen = useRef(s?.n ?? 0);
  const [show, setShow] = useState<typeof s>(null);
  useEffect(() => {
    if (!s || s.n <= seen.current) return;
    seen.current = s.n;
    setShow(s);
    const t = setTimeout(() => setShow(null), 1800);
    return () => clearTimeout(t);
  }, [s]);
  if (!show) return null;
  return createPortal(
    <div className="shout" onClick={() => setShow(null)}>
      <div className={`shout-in t${view.team[show.by]}`}><span>{nameOf(api, show.by)}</span><b>{show.text}</b></div>
    </div>,
    document.body,
  );
}

export function feedback(prev: View, v: View, api: GameApi) {
  if (v.shout && v.shout.n !== prev.shout?.n) { fx.vib(40); if (api.isHost) fx.play('bubble'); }
  if (v.hand && v.hand.turn === api.me && v.can.play && !(prev.hand?.turn === api.me && prev.can.play)) fx.vib(30);
  if (v.can.answer && !prev.can.answer) fx.vib([40, 40, 40]);
  if (v.done && !prev.done) { fx.vib([30, 60, 30, 60, 80]); if (api.isHost) fx.play('chime'); }
}
