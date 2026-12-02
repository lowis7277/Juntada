// Pantallas de Noche de Lobos. La app narra: cada fase dice qué hacer.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { HoldButton } from '../../components/Hold';
import { Ficha, GameHeader, Tabs, TimerRing } from '../../components/ui';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { RoleIcon, ROLE_COLOR, Village } from './art';
import { DAY_OPTIONS, SLEEP, SPY, T_HUNTER, T_MORNING, T_NIGHT, T_VOTE, T_WITCH, type Action, type View } from './logic';
import { balanceLabel, balanceOf, invalidSet, PRESETS, randomSet, ROLE_ORDER, ROLES, type Role } from './roles';
import './lobos.css';

type P = { view: View; api: GameApi };
const send = (api: GameApi, a: Action) => { fx.play('tap'); api.send(a); };
const nameOf = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));

/** Hora del juego en el anfitrión. Se recalcula con cada vista nueva (por ejemplo, al salir de una pausa). */
function useClock(hostNow: number, view: object) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const offset = useMemo(() => hostNow - Date.now(), [hostNow, view]);
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 500); return () => clearInterval(i); }, []);
  return t + offset;
}

const TITLE: Record<View['phase'], string> = {
  setup: 'Noche de Lobos', reveal: 'Mirá tu rol', night: 'Es de noche', witch: 'La noche sigue', morning: 'Amanece',
  day: 'A discutir', vote: 'Votación', hunter: 'El cazador', done: 'Fin del juego',
};

type Tab = 'pueblo' | 'sabes' | 'paso';

export function Screen({ view, api }: P) {
  const now = useClock(view.now, view);
  const [tab, setTab] = useState<Tab>('pueblo');
  const [seenNotes, setSeenNotes] = useState(view.me.notes.length);
  useEffect(() => { if (tab === 'sabes') setSeenNotes(view.me.notes.length); }, [tab, view.me.notes.length]);
  if (view.phase === 'setup') return <Setup view={view} api={api} />;

  const night = view.phase === 'night' || view.phase === 'witch';
  const total = { night: T_NIGHT, witch: T_WITCH, morning: T_MORNING, day: view.dayMs, vote: T_VOTE, hunter: T_HUNTER }[view.phase as string];
  const left = Math.max(0, Math.ceil((view.deadline - now) / 1000));
  const unseen = Math.max(0, view.me.notes.length - seenNotes);
  return (
    <div className={`lobos ${night ? 'is-night' : 'is-day'}`}>
      <GameHeader
        eyebrow={`Noche de Lobos · ${view.phase === 'reveal' ? 'antes de empezar' : `${night ? 'noche' : 'día'} ${view.day}`}`}
        title={TITLE[view.phase]}
        right={<>{total && view.phase !== 'done' ? <TimerRing left={left} total={total / 1000} /> : null}<MyRole view={view} /></>}
      />
      {!view.me.alive && view.phase !== 'done' && <p className="ghost-note">👻 Estás muerto: ves todo, pero no podés hablar.</p>}
      {view.me.lover && view.me.alive && <p className="lover-note">💘 Estás enamorado de <b>{api.name(view.me.lover)}</b>. Si muere, morís de pena.</p>}
      <div key={view.phase + view.day} className="phase-pane">
        {view.phase === 'reveal' && <Reveal view={view} api={api} />}
        {view.phase === 'night' && <Night key={view.day} view={view} api={api} />}
        {view.phase === 'witch' && <Witch view={view} api={api} />}
        {view.phase === 'morning' && <Morning view={view} api={api} />}
        {view.phase === 'day' && <Day view={view} api={api} />}
        {view.phase === 'vote' && <Vote key={view.day} view={view} api={api} />}
        {view.phase === 'hunter' && <Hunter view={view} api={api} />}
        {view.phase === 'done' && <Final view={view} api={api} />}
      </div>
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'pueblo', label: 'El pueblo' }, { id: 'sabes', label: 'Lo que sabés', badge: tab === 'sabes' ? 0 : unseen }, { id: 'paso', label: 'Qué pasó' }]} />
      <div key={tab} className="tabpane">
        {tab === 'pueblo' && <Town view={view} api={api} />}
        {tab === 'sabes' && <><Notes view={view} api={api} /><p className="eyebrow" style={{ marginTop: 14 }}>Roles en juego</p><RoleChips roles={view.roleSet} /></>}
        {tab === 'paso' && <Log view={view} api={api} />}
      </div>
      {api.isHost && view.phase !== 'done' && view.phase !== 'reveal' && <button className="btn ghost small" style={{ marginTop: 14 }} onClick={() => { if (confirm('¿Adelantar? Termina esta fase ahora.')) send(api, { t: 'skip' }); }}>Adelantar la fase</button>}
    </div>
  );
}

/** Fila de fichas: quiénes ya hicieron lo que pide la fase. */
function Progress({ view, api, verb }: P & { verb: string }) {
  if (!view.actorIds.length) return null;
  const done = new Set(view.doneIds);
  return (
    <div className="progress" aria-label={`${verb} ${view.doneIds.length} de ${view.actorIds.length}`}>
      <span className="pfichas">{view.actorIds.map((p) => <span key={p} className={done.has(p) ? 'in' : ''}><Ficha look={api.look(p)} s={24} dim={!done.has(p)} /></span>)}</span>
      <span>{verb} {view.doneIds.length} de {view.actorIds.length}</span>
    </div>
  );
}

function TargetBtn({ api, id, on, onClick, children, extra }: { api: GameApi; id: string; on?: boolean; onClick: () => void; children?: ReactNode; extra?: ReactNode }) {
  return (
    <button className={`target ${on ? 'on' : ''}`} onClick={onClick}>
      <Ficha look={api.look(id)} s={32} />
      <span className="tt"><b>{children ?? nameOf(api, id)}</b>{extra}</span>
    </button>
  );
}

// ---------- antes de repartir ----------
function Setup({ view, api }: P) {
  const n = view.players.length;
  const roles = view.roleSet;
  const bad = invalidSet(roles, n);
  const b = balanceOf(roles);
  const count = (r: Role) => roles.filter((x) => x === r).length;
  const set = (next: Role[]) => send(api, { t: 'roles', roles: next });
  const add = (r: Role) => { if (roles.length < n && count(r) < ROLES[r].max) set([...roles, r]); };
  const remove = (r: Role) => { const i = roles.indexOf(r); if (i >= 0) set(roles.filter((_, k) => k !== i)); };
  const pct = Math.max(0, Math.min(100, 50 + b * 5));
  return (
    <div className="lobos">
      <GameHeader eyebrow="Noche de Lobos" title={api.isHost ? 'Elegí los roles' : 'Preparando el pueblo'} />
      <section className="panel lb-phase">
        <Village />
        {!api.isHost ? (
          <>
            <p className="sub">El anfitrión está eligiendo los roles. Estos son los que van a estar en juego:</p>
            <RoleChips roles={roles} />
          </>
        ) : (
          <>
            <p className="sub">Elegí qué roles se juegan ({roles.length} de {n}). Te dejamos una mezcla equilibrada para {n} jugadores; cambiala si querés.</p>
            <div className="balance">
              <div className="bal-bar"><span style={{ left: `${pct}%` }} /></div>
              <div className="bal-ends"><span>🐺 Lobos</span><b key={balanceLabel(b)} className="pop-in">{balanceLabel(b)}</b><span>Pueblo 🏡</span></div>
            </div>
            <div className="mix-row">
              <button className="btn ghost small" onClick={() => set(randomSet(n))}>🎲 Mezcla al azar</button>
              <button className="btn ghost small" onClick={() => set(PRESETS[n] ?? roles)}>Volver a la sugerida</button>
            </div>
            <ul className="role-editor">
              {ROLE_ORDER.map((r) => (
                <li key={r} className={count(r) ? 'on' : ''}>
                  <RoleIcon role={r} s={34} />
                  <div><b style={{ color: ROLE_COLOR[r] }}>{ROLES[r].name}</b><small>{ROLES[r].text}</small></div>
                  <div className="stepper">
                    <button onClick={() => remove(r)} disabled={!count(r)} aria-label={`Sacar ${ROLES[r].name}`}>−</button>
                    <span key={count(r)} className="pop-in">{count(r)}</span>
                    <button onClick={() => add(r)} disabled={roles.length >= n || count(r) >= ROLES[r].max} aria-label={`Sumar ${ROLES[r].name}`}>+</button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="hint" style={{ textAlign: 'left' }}>Duración del día (para discutir):</p>
            <div className="pick-row">{DAY_OPTIONS.map((ms) => <button key={ms} className={`chip ${view.dayMs === ms ? 'on' : ''}`} onClick={() => send(api, { t: 'dayLength', ms })}>{ms / 60000} min</button>)}</div>
            {bad && <p className="err">{bad}</p>}
            <button className="btn" disabled={!!bad} onClick={() => send(api, { t: 'deal' })}>Repartir los roles</button>
          </>
        )}
      </section>
    </div>
  );
}

function RoleChips({ roles }: { roles: Role[] }) {
  const counts = ROLE_ORDER.filter((r) => roles.includes(r)).map((r) => [r, roles.filter((x) => x === r).length] as const);
  return <div className="role-chips">{counts.map(([r, c]) => <span key={r} className="chip-s" style={{ borderColor: ROLE_COLOR[r] }}>{ROLES[r].name}{c > 1 ? ` ×${c}` : ''}</span>)}</div>;
}

// ---------- rol propio ----------
function MyRole({ view }: { view: View }) {
  const r = view.me.role; if (!r) return null;
  return (
    <HoldButton className="rolehold" reveal={<div className="role-reveal"><RoleIcon role={r} s={150} /><h2 style={{ color: ROLE_COLOR[r] }}>{ROLES[r].name}</h2><p>{ROLES[r].text}</p><p className="ov-hint">Soltá para esconderlo</p></div>}>
      <RoleIcon role={null} s={30} /><span>Tu rol</span>
    </HoldButton>
  );
}

function Reveal({ view, api }: P) {
  return (
    <section className="panel lb-phase">
      <Village />
      <h2>Mirá tu rol</h2>
      <p className="sub">Mantené apretado "Tu rol", arriba a la derecha, para verlo en secreto. Cuando lo tengas, tocá "Listo". Cuando estén todos, cae la primera noche.</p>
      <button className="btn" disabled={view.me.ready} onClick={() => send(api, { t: 'ready' })}>{view.me.ready ? 'Esperando a los demás…' : 'Listo, ya vi mi rol'}</button>
      <Progress view={view} api={api} verb="Listos:" />
    </section>
  );
}

// ---------- noche ----------
const PROMPT: Partial<Record<Role, string>> = {
  vidente: '¿A quién mirás esta noche?', curandera: '¿A quién protegés esta noche?', lobovidente: '¿De quién querés saber el rol?', nina: '¿Espiás a los lobos?',
};
const NOTE: Partial<Record<Role, string>> = {
  vidente: 'Te vas a enterar si es lobo.', curandera: 'Si los lobos lo eligen, se salva.', lobovidente: 'Te vas a enterar de su rol exacto.',
  nina: 'Si espiás, sabés a quién eligen los lobos. Pero 1 de cada 3 veces te descubren.', bruja: 'Tu elección no hace nada: tus pociones las usás después, cuando sepas a quién atacaron.',
};

function Night({ view, api }: P) {
  const r = view.me.role!;
  const picked = view.me.nightPick;
  if (!view.me.alive) return <section className="panel lb-phase night"><h3>🌙 Es de noche</h3><p className="sub">Los vivos eligen en secreto.</p><Pack view={view} api={api} /><Progress view={view} api={api} verb="Eligieron" /></section>;
  if (view.me.nightTask === 'cupid') return <Cupid view={view} api={api} />;
  const hunts = view.me.hunts;
  const solo = view.me.soloNight;
  const prompt = solo ? 'Esta noche cazás solo: ¿a quién?' : hunts ? '¿A quién se comen esta noche?' : PROMPT[r] ?? '¿De quién sospechás?';
  const note = solo ? 'Puede ser cualquiera, incluso un lobo de la manada.' : hunts ? 'Pónganse de acuerdo: gana el más votado de la manada.' : NOTE[r] ?? 'Tu elección no hace nada: es para que nadie note quién tiene poderes.';
  const special = (k: string) => k === SPY || k === SLEEP;
  return (
    <section className="panel lb-phase night">
      <h3>🌙 {prompt}</h3>
      <p className="sub">{note} Todos tocan algo, así nadie se delata mirando quién usa el celu.</p>
      <Pack view={view} api={api} />
      {view.me.canBite && hunts && (
        <label className="bite"><input type="checkbox" checked={view.me.biting} onChange={(e) => send(api, { t: 'bite', v: e.target.checked })} /> Esta noche muerdo sin matar (la víctima se vuelve lobo). Una sola vez.</label>
      )}
      <div className="targets">
        {view.nightOptions.map((p) => special(p)
          ? <button key={p} className={`target wide ${picked === p ? 'on' : ''}`} onClick={() => send(api, { t: 'night', target: p })}><b>{p === SPY ? '🔍 Espiar' : '😴 Dormir'}</b></button>
          : <TargetBtn key={p} api={api} id={p} on={picked === p} onClick={() => send(api, { t: 'night', target: p })} />)}
      </div>
      {picked && <p className="picked pop-in" key={picked}>✓ Listo. Podés cambiar hasta que elijan todos.</p>}
      <Progress view={view} api={api} verb="Eligieron" />
    </section>
  );
}

function Cupid({ view, api }: P) {
  const [a, setA] = useState<PlayerId | null>(null);
  const alive = view.players.filter((p) => view.alive[p]);
  return (
    <section className="panel lb-phase night">
      <h3>💘 Uní a dos enamorados</h3>
      <p className="sub">Si uno muere, el otro muere de pena. Podés elegirte a vos.</p>
      <div className="targets">
        {alive.map((p) => <TargetBtn key={p} api={api} id={p} on={a === p} onClick={() => { if (!a) setA(p); else if (a === p) setA(null); else send(api, { t: 'cupid', a, b: p }); }} />)}
      </div>
      <p className="hint">{a ? `Elegiste a ${nameOf(api, a)}. Ahora elegí al otro.` : 'Elegí al primero.'}</p>
    </section>
  );
}

/** Mientras la bruja decide, los demás también tocan algo (no se manda a ningún lado), así no se nota quién es. */
function WitchWait({ view, api }: P) {
  const [pick, setPick] = useState<PlayerId | null>(null);
  const alive = view.players.filter((p) => view.alive[p] && p !== api.me);
  if (!view.alive[api.me]) return <section className="panel lb-phase night"><h3>🌙 La noche sigue…</h3><p className="sub">Alguien todavía tiene algo que hacer.</p></section>;
  return (
    <section className="panel lb-phase night">
      <h3>🌙 La noche sigue…</h3>
      <p className="sub">Alguien todavía tiene algo que hacer. Mientras tanto, tocá a quien te parezca más sospechoso: no cuenta para nada, es para que nadie se delate.</p>
      <div className="targets">
        {alive.map((p) => <TargetBtn key={p} api={api} id={p} on={pick === p} onClick={() => { fx.play('tap'); setPick(p); }} />)}
      </div>
    </section>
  );
}

function Witch({ view, api }: P) {
  const w = view.witch;
  const [save, setSave] = useState(false);
  const [kill, setKill] = useState<PlayerId | null>(null);
  if (!w) return <WitchWait view={view} api={api} />;
  const alive = view.players.filter((p) => view.alive[p] && p !== api.me);
  return (
    <section className="panel lb-phase night">
      <h3>🧪 Tus pociones</h3>
      <p className="sub">{w.victim ? <>Los lobos atacaron a <b>{nameOf(api, w.victim)}</b>.</> : 'Esta noche los lobos no mataron a nadie.'}</p>
      {w.heal && w.victim && <label className="bite"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} /> Usar la poción de vida y salvarlo/a</label>}
      {w.kill && (
        <>
          <p className="hint" style={{ textAlign: 'left' }}>Poción de muerte (opcional):</p>
          <div className="targets">{alive.map((p) => <TargetBtn key={p} api={api} id={p} on={kill === p} onClick={() => setKill(kill === p ? null : p)} />)}</div>
        </>
      )}
      <button className="btn" onClick={() => send(api, { t: 'witch', save, kill })}>{save || kill ? 'Usar' : 'No usar nada'}</button>
    </section>
  );
}

function Pack({ view, api }: P) {
  if (!view.pack || (!view.me.role || !['lobo', 'alfa', 'lobovidente', 'solitario'].includes(view.me.role)) && view.me.alive) return null;
  return (
    <div className="pack">
      <b>🐺 La manada</b>
      <div className="pack-picks">
        {view.pack.wolves.map((w) => {
          const t = view.pack!.picks[w];
          return (
            <span key={w} className={`pick ${view.alive[w] ? '' : 'dead'}`}>
              <Ficha look={api.look(w)} s={22} /> {nameOf(api, w)}
              {view.phase === 'night' && w in view.pack!.picks && <> → {t ? <><Ficha look={api.look(t)} s={22} /> {nameOf(api, t)}</> : '…'}</>}
              {!view.alive[w] && ' (muerto)'}
            </span>
          );
        })}
      </div>
      {view.phase === 'night' && view.pack.bite && <div style={{ marginTop: 6 }}>👑 Esta noche el alfa muerde: la víctima no muere, se vuelve lobo.</div>}
    </div>
  );
}

/** Lo que sabés en secreto: visiones, espionajes, hermanos, enamorados. */
function Notes({ view, api }: P) {
  const ns = view.me.notes;
  if (!ns.length) return <p className="sub">Todavía no sabés nada que los demás no sepan.</p>;
  return (
    <section className="seer">
      <b>🔮 Lo que sabés</b>
      {ns.slice().reverse().map((n) => <p key={n.n} className="pop-in">{n.day ? `Noche ${n.day}: ` : ''}{fmt(api, n.text)}</p>)}
    </section>
  );
}

// ---------- día ----------
function Morning({ view, api }: P) {
  const m = view.morning;
  const died = m?.died ?? [];
  return (
    <section className="panel lb-phase">
      <Village day />
      <h2>{died.length ? `${cap(died.map((d) => d === api.me ? 'vos' : nameOf(api, d)).join(' y '))} no ${died.length > 1 ? 'se despertaron' : died[0] === api.me ? 'te despertaste' : 'se despertó'}` : m?.saved ? '¡Alguien se salvó de los lobos!' : 'Nadie murió esta noche'}</h2>
      <div className="deaths stagger">
        {died.map((d) => {
          const r = view.deaths.find((x) => x.pid === d)?.role;
          return r ? (
            <div key={d} className="death">
              <Ficha look={api.look(d)} s={40} />
              <span><b>{d === api.me ? 'Vos eras' : `${nameOf(api, d)} era`}</b> <b style={{ color: ROLE_COLOR[r] }}>{ROLES[r].name}</b></span>
              <RoleIcon role={r} s={40} />
            </div>
          ) : null;
        })}
      </div>
      {view.me.alive && <button className="btn" disabled={view.me.ready} onClick={() => send(api, { t: 'ready' })}>{view.me.ready ? 'Esperando…' : 'A discutir'}</button>}
      <Progress view={view} api={api} verb="Listos:" />
    </section>
  );
}

function Day({ view, api }: P) {
  return (
    <section className="panel lb-phase">
      <h2>🗣️ ¿Quién es lobo?</h2>
      <p className="sub">Hablen en voz alta. Cuando se termine el tiempo, se vota en el celu. El anfitrión puede adelantar.</p>
      <Pack view={view} api={api} />
    </section>
  );
}

function Vote({ view, api }: P) {
  const alive = view.players.filter((p) => view.alive[p]);
  const mine = view.me.vote;
  if (!view.me.canVote) return <section className="panel lb-phase"><h3>🗳️ Están votando</h3><p className="sub">{view.me.alive ? 'Sos el Tonto del pueblo: ya no votás.' : 'Los vivos eligen a quién echar.'}</p><Progress view={view} api={api} verb="Votaron" /></section>;
  return (
    <section className="panel lb-phase vote">
      <h3>🗳️ ¿A quién echan del pueblo?</h3>
      <p className="sub">El más votado se va. Si hay empate, no se va nadie. Podés cambiar tu voto hasta que voten todos.{view.me.role === 'alcalde' ? ' Tu voto vale doble.' : ''}</p>
      <div className="targets">
        {alive.filter((p) => p !== api.me).map((p) => <TargetBtn key={p} api={api} id={p} on={mine === p} onClick={() => send(api, { t: 'vote', target: p })} />)}
        <button className={`target nadie ${mine === 'nadie' ? 'on' : ''}`} onClick={() => send(api, { t: 'vote', target: 'nadie' })}><b>No echar a nadie</b></button>
      </div>
      {mine && <p className="picked pop-in" key={mine}>✓ Votaste {mine === 'nadie' ? 'no echar a nadie' : `a ${nameOf(api, mine)}`}.</p>}
      <Progress view={view} api={api} verb="Votaron" />
    </section>
  );
}

function Hunter({ view, api }: P) {
  const h = view.hunter!;
  if (h.pid !== api.me) return <section className="panel lb-phase"><div className="death"><Ficha look={api.look(h.pid)} s={44} /><span><b>{api.name(h.pid)}</b> era el Cazador.</span></div><p className="sub">Antes de caer, elige a quién dispararle…</p></section>;
  return (
    <section className="panel lb-phase vote attn">
      <h3>🏹 Te mataron, pero sos el Cazador</h3>
      <p className="sub">¿A quién le disparás antes de caer?</p>
      <div className="targets">{view.players.filter((p) => view.alive[p] && p !== api.me).map((p) => <TargetBtn key={p} api={api} id={p} onClick={() => send(api, { t: 'shoot', target: p })} />)}</div>
    </section>
  );
}

export const WIN_TEXT = { pueblo: '¡Ganó el pueblo!', lobos: '¡Ganaron los lobos!', solitario: '¡Ganó el Lobo solitario!', enamorados: '¡Ganaron los enamorados!' } as const;

function Final({ view, api }: P) {
  const won = view.winner!;
  return (
    <section className="panel lb-phase final">
      <Village day={won === 'pueblo'} />
      <h2 className="pop-in">{WIN_TEXT[won]}</h2>
      <p className="sub">{view.won ? '¡Ganaste!' : 'Esta vez no.'}</p>
      <ul className="roles-list stagger">
        {view.players.map((p) => {
          const r = view.roles![p]; const first = view.firstRoles![p];
          return (
            <li key={p} className={view.alive[p] ? '' : 'dead'}>
              <Ficha look={api.look(p)} s={30} />
              <b>{nameOf(api, p)}</b>
              <RoleIcon role={r} s={30} />
              <span style={{ color: ROLE_COLOR[r] }}>{first !== r ? `${ROLES[first].name} → ` : ''}{ROLES[r].name}</span>
              {view.lovers?.includes(p) && <span className="tag">💘</span>}
              {!view.alive[p] && <span className="tag">murió</span>}
            </li>
          );
        })}
      </ul>
      {api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}
    </section>
  );
}

const CAUSE = { lobos: 'comido', pueblo: 'echado', cazador: 'cazado', bruja: 'envenenado', pena: 'de pena', solitario: 'cazado' } as const;

/** El pueblo: quién sigue vivo y quién cayó (con su rol). */
function Town({ view, api }: P) {
  const lastVote = view.lastVote;
  const tally = useMemo(() => {
    if (!lastVote) return [];
    const by: Record<string, PlayerId[]> = {};
    for (const [p, t] of Object.entries(lastVote.votes)) (by[t] ??= []).push(p);
    return Object.entries(by).sort((a, b) => b[1].length - a[1].length);
  }, [lastVote]);
  return (
    <section className="town">
      <ul>
        {view.players.map((p) => {
          const d = view.deaths.find((x) => x.pid === p);
          const role = d?.role ?? (view.roles ? view.roles[p] : null);
          return (
            <li key={p} className={`${view.alive[p] ? '' : 'dead'} ${p === api.me ? 'me' : ''}`}>
              <Ficha look={api.look(p)} s={30} dim={!view.alive[p]} />
              <span className="tt"><b>{nameOf(api, p)}</b>{d && <span className="tag">{CAUSE[d.cause]} · día {d.day}</span>}</span>
              {(d || view.roles) && <RoleIcon role={role} s={26} />}
            </li>
          );
        })}
      </ul>
      {lastVote && view.phase !== 'vote' && (
        <div className="tally">
          <p className="eyebrow">Última votación</p>
          {tally.map(([t, ps]) => (
            <div key={t} className={`trow ${t === lastVote.out ? 'out' : ''}`}>
              <span className="tname">{t === 'nadie' ? 'Nadie' : nameOf(api, t)}</span>
              <span className="tv">{ps.map((p) => <Ficha key={p} look={api.look(p)} s={20} title={api.name(p)} />)}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Log({ view, api }: P) {
  return <section className="clog"><ul>{view.log.slice().reverse().map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul></section>;
}

export function feedback(prev: View, v: View) {
  // El cambio de fase lo anuncia la app (moment). Acá solo lo chico: llega un voto o alguien elige.
  // Ninguna vibración depende de lo secreto (por ejemplo, que la vidente reciba una visión): delataría al jugador.
  if (v.phase === prev.phase && v.doneIds.length > prev.doneIds.length) fx.play('pop');
}
