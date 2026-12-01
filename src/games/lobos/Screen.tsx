// Pantallas de Noche de Lobos. La app narra: cada fase dice qué hacer.
import { useEffect, useMemo, useState } from 'react';
import { HoldButton } from '../../components/Hold';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { RoleIcon, ROLE_COLOR, Village } from './art';
import { DAY_OPTIONS, ROLES, teamOf, type Action, type View } from './logic';
import './lobos.css';

type P = { view: View; api: GameApi };
const send = (api: GameApi, a: Action) => api.send(a);
const nameOf = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));
const fmt = (api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));

function useClock(hostNow: number) {
  const offset = useMemo(() => hostNow - Date.now(), [hostNow]);
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 500); return () => clearInterval(i); }, []);
  return t + offset;
}
function Countdown({ deadline, now }: { deadline: number; now: number }) {
  const s = Math.max(0, Math.ceil((deadline - now) / 1000));
  return <span className={`cd ${s <= 10 ? 'low' : ''}`}>{s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`}</span>;
}

export function Screen({ view, api }: P) {
  const now = useClock(view.now);
  const night = view.phase === 'night';
  return (
    <div className={`lobos ${night ? 'is-night' : 'is-day'}`}>
      <div className="lb-top">
        <span className="pill">{view.phase === 'reveal' ? 'Antes de empezar' : `${night ? 'Noche' : 'Día'} ${view.day}`}</span>
        {['night', 'morning', 'day', 'vote', 'hunter'].includes(view.phase) && <Countdown deadline={view.deadline} now={now} />}
        <MyRole view={view} />
      </div>
      {!view.me.alive && view.phase !== 'done' && <p className="ghost-note">👻 Estás muerto: ves todo, pero no podés hablar.</p>}
      {view.phase === 'reveal' && <Reveal view={view} api={api} />}
      {view.phase === 'night' && <Night key={view.day} view={view} api={api} />}
      {view.phase === 'morning' && <Morning view={view} api={api} />}
      {view.phase === 'day' && <Day view={view} api={api} />}
      {view.phase === 'vote' && <Vote key={view.day} view={view} api={api} />}
      {view.phase === 'hunter' && <Hunter view={view} api={api} />}
      {view.phase === 'done' && <Final view={view} api={api} />}
      <Village2 view={view} api={api} />
      <Log view={view} api={api} />
      {api.isHost && view.phase !== 'done' && view.phase !== 'reveal' && <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => { if (confirm('¿Adelantar? Termina esta fase ahora.')) send(api, { t: 'skip' }); }}>Adelantar la fase</button>}
    </div>
  );
}

function MyRole({ view }: { view: View }) {
  const r = view.me.role;
  return (
    <HoldButton className="rolehold" reveal={<div className="role-reveal"><RoleIcon role={r} s={150} /><h2 style={{ color: ROLE_COLOR[r] }}>{ROLES[r].name}</h2><p>{ROLES[r].text}</p><p className="ov-hint">Soltá para esconderlo</p></div>}>
      <RoleIcon role={null} s={28} /><span>Mantené: tu rol</span>
    </HoldButton>
  );
}

function Reveal({ view, api }: P) {
  return (
    <section className="panel lb-phase">
      <Village />
      <h2>Noche de Lobos</h2>
      <p className="sub">Mantené apretado el botón de arriba para ver tu rol, en secreto. Cuando lo tengas, tocá "Listo". Cuando estén todos, cae la primera noche.</p>
      {api.isHost && (
        <>
          <p className="hint" style={{ textAlign: 'left' }}>Duración del día (para discutir):</p>
          <div className="pick-row">{DAY_OPTIONS.map((ms) => <button key={ms} className={`chip ${view.dayMs === ms ? 'on' : ''}`} onClick={() => send(api, { t: 'dayLength', ms })}>{ms / 60000} min</button>)}</div>
        </>
      )}
      <button className="btn" disabled={view.me.ready} onClick={() => send(api, { t: 'ready' })}>{view.me.ready ? 'Esperando a los demás…' : 'Listo, ya vi mi rol'}</button>
    </section>
  );
}

function Night({ view, api }: P) {
  const r = view.me.role;
  const picked = view.me.nightPick;
  if (!view.me.alive) return <section className="panel lb-phase night"><h3>🌙 Es de noche</h3><p className="sub">Los vivos eligen en secreto. Van {view.nightDone}.</p><Pack view={view} api={api} /></section>;
  const prompt = { lobo: '¿A quién se comen esta noche?', vidente: '¿A quién mirás esta noche?', curandera: '¿A quién protegés esta noche?', cazador: '¿De quién sospechás?', aldeano: '¿De quién sospechás?' }[r];
  const note = { lobo: 'Pónganse de acuerdo: gana el más votado entre los lobos.', vidente: 'Te vas a enterar si es lobo.', curandera: 'Si los lobos lo eligen, se salva.', cazador: 'Tu elección no hace nada: es para que nadie note quién tiene poderes.', aldeano: 'Tu elección no hace nada: es para que nadie note quién tiene poderes.' }[r];
  return (
    <section className="panel lb-phase night">
      <h3>🌙 {prompt}</h3>
      <p className="sub">{note} Todos tocan algo, así nadie se delata mirando quién usa el celu.</p>
      <Pack view={view} api={api} />
      <div className="targets">
        {view.nightOptions.map((p) => <button key={p} className={`target ${picked === p ? 'on' : ''}`} onClick={() => send(api, { t: 'night', target: p })}>{nameOf(api, p)}</button>)}
      </div>
      <p className="hint">{picked ? `Elegiste a ${nameOf(api, picked)}. ` : ''}Eligieron {view.nightDone} de {view.players.filter((p) => view.alive[p]).length}.</p>
      {r === 'vidente' && <SeerLog view={view} api={api} />}
    </section>
  );
}

function Pack({ view, api }: P) {
  if (!view.pack || (view.me.role !== 'lobo' && view.me.alive)) return null;
  return (
    <div className="pack">
      <b>🐺 La manada:</b> {view.pack.wolves.map((w) => `${nameOf(api, w)}${view.alive[w] ? '' : ' (muerto)'}`).join(', ')}
      {view.phase === 'night' && <div className="pack-picks">{Object.entries(view.pack.picks).map(([w, t]) => <span key={w} className="chip-s">{nameOf(api, w)} → {t ? nameOf(api, t) : '…'}</span>)}</div>}
    </div>
  );
}

function SeerLog({ view, api }: P) {
  if (!view.seer.length) return null;
  return (
    <div className="seer">
      <b>🔮 Lo que viste:</b>
      {view.seer.map((s, i) => <p key={i}>Noche {s.day}: {nameOf(api, s.who)} {s.wolf ? <b className="wolf">es lobo</b> : 'no es lobo'}</p>)}
    </div>
  );
}

function Morning({ view, api }: P) {
  const m = view.morning;
  const died = m?.died[0];
  return (
    <section className="panel lb-phase">
      <Village day />
      <h2>{died ? `${nameOf(api, died)} no se despertó` : m?.saved ? '¡Alguien fue salvado!' : 'Nadie murió esta noche'}</h2>
      {died && view.roles === null && <p className="sub">Era <b style={{ color: ROLE_COLOR[view.deaths.at(-1)!.role] }}>{ROLES[view.deaths.at(-1)!.role].name}</b>.</p>}
      {died && view.roles !== null && <p className="sub">Era <b style={{ color: ROLE_COLOR[view.roles[died]] }}>{ROLES[view.roles[died]].name}</b>.</p>}
      {view.me.role === 'vidente' && view.me.alive && <SeerLog view={view} api={api} />}
      {view.me.alive && <button className="btn" disabled={view.me.ready} onClick={() => send(api, { t: 'ready' })}>{view.me.ready ? 'Esperando…' : 'A discutir'}</button>}
    </section>
  );
}

function Day({ view, api }: P) {
  return (
    <section className="panel lb-phase">
      <h2>🗣️ A discutir</h2>
      <p className="sub">Hablen: ¿quién es lobo? Cuando se termine el tiempo, se vota. El anfitrión puede adelantar.</p>
      {view.me.role === 'vidente' && view.me.alive && <SeerLog view={view} api={api} />}
      {view.me.role === 'lobo' && view.me.alive && <Pack view={view} api={api} />}
    </section>
  );
}

function Vote({ view, api }: P) {
  const alive = view.players.filter((p) => view.alive[p]);
  const mine = view.me.vote;
  if (!view.me.alive) return <section className="panel lb-phase"><h3>🗳️ Están votando</h3><p className="sub">Votaron {view.votedCount} de {alive.length}.</p></section>;
  return (
    <section className="panel lb-phase vote">
      <h3>🗳️ ¿A quién echan del pueblo?</h3>
      <p className="sub">El más votado se va. Si hay empate, no se va nadie. Podés cambiar tu voto hasta que voten todos.</p>
      <div className="targets">
        {alive.filter((p) => p !== api.me).map((p) => <button key={p} className={`target ${mine === p ? 'on' : ''}`} onClick={() => send(api, { t: 'vote', target: p })}>{nameOf(api, p)}</button>)}
        <button className={`target nadie ${mine === 'nadie' ? 'on' : ''}`} onClick={() => send(api, { t: 'vote', target: 'nadie' })}>Nadie</button>
      </div>
      <p className="hint">Votaron {view.votedCount} de {alive.length}.</p>
    </section>
  );
}

function Hunter({ view, api }: P) {
  const h = view.hunter!;
  if (h.pid !== api.me) return <section className="panel lb-phase"><h3>🏹 {api.name(h.pid)} era el Cazador</h3><p className="sub">Antes de caer, elige a quién dispararle…</p></section>;
  return (
    <section className="panel lb-phase vote">
      <h3>🏹 Te mataron, pero sos el Cazador</h3>
      <p className="sub">¿A quién le disparás antes de caer?</p>
      <div className="targets">{view.players.filter((p) => view.alive[p] && p !== api.me).map((p) => <button key={p} className="target" onClick={() => send(api, { t: 'shoot', target: p })}>{api.name(p)}</button>)}</div>
    </section>
  );
}

function Final({ view, api }: P) {
  const won = view.winner;
  const mine = teamOf(view.me.role) === won;
  return (
    <section className="panel lb-phase final">
      <Village day={won === 'pueblo'} />
      <h2>{won === 'pueblo' ? '¡Ganó el pueblo!' : '¡Ganaron los lobos!'}</h2>
      <p className="sub">{mine ? 'Tu equipo ganó.' : 'Tu equipo perdió.'}</p>
      <ul className="roles-list">
        {view.players.map((p) => <li key={p} className={view.alive[p] ? '' : 'dead'}><RoleIcon role={view.roles![p]} s={34} /><b>{nameOf(api, p)}</b><span style={{ color: ROLE_COLOR[view.roles![p]] }}>{ROLES[view.roles![p]].name}</span>{!view.alive[p] && <span className="tag">murió</span>}</li>)}
      </ul>
      {api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}
    </section>
  );
}

/** El pueblo: quién sigue vivo y quién cayó (con su rol). */
function Village2({ view, api }: P) {
  const lastVote = view.lastVote;
  return (
    <section className="town">
      <h3 className="sec">El pueblo</h3>
      <ul>
        {view.players.map((p) => {
          const d = view.deaths.find((x) => x.pid === p);
          const role = d?.role ?? (view.roles ? view.roles[p] : null);
          return (
            <li key={p} className={`${view.alive[p] ? '' : 'dead'} ${p === api.me ? 'me' : ''}`}>
              <RoleIcon role={d || view.roles ? role : null} s={30} />
              <b>{nameOf(api, p)}</b>
              {d && <span className="tag">{{ lobos: 'comido', pueblo: 'echado', cazador: 'cazado' }[d.cause]} · día {d.day}</span>}
            </li>
          );
        })}
      </ul>
      {lastVote && view.phase !== 'vote' && (
        <details className="fold"><summary>Última votación</summary>
          <ul className="votes">{Object.entries(lastVote.votes).map(([p, t]) => <li key={p}><b>{nameOf(api, p)}</b> → {t === 'nadie' ? 'nadie' : nameOf(api, t)}</li>)}</ul>
        </details>
      )}
    </section>
  );
}

function Log({ view, api }: P) {
  return <section className="clog"><ul>{view.log.slice().reverse().slice(0, 5).map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul></section>;
}

export function feedback(prev: View, v: View, api: GameApi) {
  if (v.ev.n === prev.ev.n) return;
  if (v.ev.type === 'night') { fx.vib([60, 80, 60]); if (api.isHost) fx.play('red'); }
  else if (v.ev.type === 'morning') { fx.vib(40); if (api.isHost) fx.play('chime'); }
  else if (v.ev.type === 'vote' || v.ev.type === 'hunter') fx.vib([30, 40, 30]);
  else if (v.ev.type === 'done') { fx.vib([30, 60, 30, 60, 80]); if (api.isHost) fx.play('chime'); }
}
