// Pantallas de La Picada.
import { useState } from 'react';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { plural, ranks } from '../../lib/util';
import { DishArt, Portion } from './art';
import { TOOLS, type Action, type Tool, type View } from './logic';
import './picada.css';

type P = { view: View; api: GameApi };
const send = (api: GameApi, a: Action) => api.send(a);
const nameOf = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));
const fmt = (api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));

export function Screen({ view, api }: P) {
  if (view.phase === 'done') return <Final view={view} api={api} />;
  return (
    <div className="picada">
      <div className="pc-top"><span className="pill">Ronda {view.round} de {view.rounds}</span><span className="pill">Tenés {view.score[api.me] ?? 0} {plural(view.score[api.me] ?? 0, 'punto')}</span></div>
      <Dish view={view} />
      {view.phase === 'pick' ? <Pick key={view.round} view={view} api={api} /> : <Reveal view={view} api={api} />}
      <Table view={view} api={api} />
      <Log view={view} api={api} />
    </div>
  );
}

function Dish({ view }: { view: View }) {
  const d = view.dish;
  const n = d.portionsShown;
  return (
    <section className="dish">
      <DishArt id={d.id} s={110} />
      <div className="dish-info">
        <h2>{d.name}</h2>
        <p className="dish-n">{n !== null ? `${n} ${plural(n, 'porción', 'porciones')}` : `Entre ${d.range![0]} y ${d.range![1]} porciones`}{d.value > 1 && ` · cada una vale ${d.value}`}</p>
        <p className="sub">{d.text}</p>
        {n !== null && n <= 12 && <div className="portions">{Array.from({ length: n }, (_, i) => <Portion key={i} />)}</div>}
      </div>
    </section>
  );
}

function Pick({ view, api }: P) {
  const max = view.dish.max ?? 3;
  const [took, setTook] = useState<number | null>(view.mine?.took ?? null);
  const [tool, setTool] = useState<Tool | null>(view.mine?.tool ?? null);
  const [peeking, setPeeking] = useState(false);
  const chosen = view.players.filter((p) => view.chosen[p]).length;
  const tools = [...view.tools, ...(view.mine?.tool ? [view.mine.tool] : [])];
  const canPeek = view.tools.includes('miron');
  const lastPeek = view.peeks.at(-1);
  return (
    <section className="panel pick">
      <h3>¿Cuántas agarrás?</h3>
      <p className="sub">Nadie ve lo tuyo hasta que eligen todos. Antes, hablen: prometan, amenacen, mientan.</p>
      <div className="takes">
        {Array.from({ length: max + 1 }, (_, i) => <button key={i} className={`take ${took === i ? 'on' : ''}`} onClick={() => setTook(i)}>{i}</button>)}
      </div>
      {tools.filter((t) => t !== 'miron').length > 0 && (
        <>
          <p className="hint" style={{ textAlign: 'left' }}>Cubiertos (cada uno se usa una sola vez):</p>
          <div className="tools">
            {tools.filter((t) => t !== 'miron').map((t) => (
              <button key={t} className={`tool ${tool === t ? 'on' : ''}`} onClick={() => setTool(tool === t ? null : t)}><b>{TOOLS[t].name}</b><small>{TOOLS[t].text}</small></button>
            ))}
          </div>
        </>
      )}
      {canPeek && (
        peeking ? (
          <div className="tools">
            {view.players.filter((p) => p !== api.me && view.chosen[p]).map((p) => <button key={p} className="tool" onClick={() => { send(api, { t: 'peek', who: p, round: view.round }); setPeeking(false); }}><b>Mirar a {api.name(p)}</b></button>)}
            {!view.players.some((p) => p !== api.me && view.chosen[p]) && <p className="hint">Todavía nadie eligió.</p>}
          </div>
        ) : <button className="btn ghost small" onClick={() => setPeeking(true)}>👀 Usar el Mirón</button>
      )}
      {lastPeek && <p className="peek-line">👀 {api.name(lastPeek.who)} agarró <b>{lastPeek.took}</b>.</p>}
      <button className="btn gold" disabled={took === null} onClick={() => send(api, { t: 'pick', took: took!, tool, round: view.round })}>
        {view.mine ? 'Cambiar mi elección' : took === null ? 'Elegí cuántas' : `Agarrar ${took}${tool ? ` con ${TOOLS[tool].name}` : ''}`}
      </button>
      <p className="hint">{view.mine ? `Elegiste ${view.mine.took}. ` : ''}Eligieron {chosen} de {view.players.length}.</p>
      {api.isHost && chosen < view.players.length && <button className="btn ghost small" onClick={() => { if (confirm('¿Revelar ya? Los que no eligieron agarran 1.')) send(api, { t: 'reveal', round: view.round }); }}>Revelar ya</button>}
    </section>
  );
}

function Reveal({ view, api }: P) {
  const r = view.reveal!;
  const title = { ok: 'Alcanzó para todos', limpia: '¡Fuente limpia!', pelea: '¡Se armó la pelea!' }[r.outcome];
  const ultima = view.dish.id === 'ultima';
  return (
    <section className={`panel reveal ${r.outcome}`}>
      <h3>{ultima ? (r.outcome === 'limpia' ? '¡Alguien se la comió!' : r.outcome === 'pelea' ? '¡Se pelearon por la última!' : 'Nadie se animó') : title}</h3>
      <p className="sub">Agarraron {r.total} y había {r.portions}.</p>
      <ul className="lines">
        {r.lines.slice().sort((a, b) => b.took - a.took).map((l, i) => (
          <li key={l.pid} style={{ animationDelay: `${i * 0.12}s` }}>
            <span className="l-took">{Array.from({ length: l.took }, (_, k) => <Portion key={k} />)}{l.took === 0 && <span className="sub">—</span>}</span>
            <b>{nameOf(api, l.pid)}</b>
            {l.tool && <span className="chip-s">{TOOLS[l.tool].name}</span>}
            <span className="l-note">{l.note}</span>
            <span className={`l-delta ${l.delta < 0 ? 'neg' : ''}`}>{l.delta > 0 ? '+' : ''}{l.delta}</span>
          </li>
        ))}
      </ul>
      <button className="btn" onClick={() => send(api, { t: 'next', round: view.round })}>{view.round >= view.rounds ? 'Levantar la mesa' : 'Que traigan la próxima'}</button>
    </section>
  );
}

function Table({ view, api }: P) {
  const list = view.players.slice().sort((a, b) => view.score[b] - view.score[a]);
  return (
    <section className="pc-table">
      <h3 className="sec">La mesa</h3>
      <ul>{list.map((p) => <li key={p} className={p === api.me ? 'me' : ''}><b>{nameOf(api, p)}</b>{view.phase === 'pick' && <span className="chip-s">{view.chosen[p] ? '✓ eligió' : '… piensa'}</span>}<span className="pts">{view.score[p]}</span></li>)}</ul>
    </section>
  );
}

function Log({ view, api }: P) {
  return <section className="clog"><ul>{view.log.slice().reverse().slice(0, 4).map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul></section>;
}

function Final({ view, api }: P) {
  const res = view.players.map((id) => ({ id, score: view.score[id] })).sort((a, b) => b.score - a.score);
  const rk = ranks(res);
  const night = api.night ?? {};
  const top = res.filter((r) => r.score === res[0].score);
  return (
    <div className="picada">
      <section className="panel final">
        <DishArt id="fiambres" s={140} />
        <h2>{top.length > 1 ? '¡Empate de glotones!' : top[0].id === api.me ? '¡Sos el Glotón Mayor!' : `¡${api.name(top[0].id)} es el Glotón Mayor!`}</h2>
      </section>
      <ol className="rank">
        {res.map((r, i) => (
          <li key={r.id} className={rk[i] === 1 ? 'first' : ''}><span className="pos">{rk[i]}</span><span className="nm">{nameOf(api, r.id)}</span>{night[r.id] ? <span className="nb">+{night[r.id]} noche</span> : null}<span className="sc">{r.score}</span></li>
        ))}
      </ol>
      <div className="actions">{api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}</div>
    </div>
  );
}

export function feedback(prev: View, v: View, api: GameApi) {
  if (v.ev === prev.ev) return;
  if (v.phase === 'reveal' && prev.phase === 'pick') {
    const mine = v.reveal?.lines.find((l) => l.pid === api.me);
    fx.vib(mine && mine.delta < 0 ? [80, 50, 80] : [30, 40, 30]);
    if (api.isHost) fx.play(v.reveal?.outcome === 'pelea' ? 'red' : 'coin');
  } else if (v.phase === 'pick' && prev.phase !== 'pick') fx.vib(25);
}
