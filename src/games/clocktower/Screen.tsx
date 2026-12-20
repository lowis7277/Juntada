// Pantallas de Blood on the Clocktower. El Narrador ve el libro y lleva la noche; cada jugador, lo suyo.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Ficha, GameHeader, Sheet, Tabs } from '../../components/ui';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { CHARS, KIND_NAME, ORDER, ofKind, type CharId, type Kind } from './chars';
import { LEAD, STEP, type Action, type GrimOp, type GrimRow, type Info, type Note, type Step, type View } from './logic';
import './clocktower.css';

type P = { view: View; api: GameApi };
const send = (api: GameApi, a: Action) => { fx.play('tap'); api.send(a); };
const fmt = (api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => (id === api.me ? 'vos' : api.name(id)));
const KINDS: Kind[] = ['aldeano', 'forastero', 'esbirro', 'demonio'];
const kindName = (k: Kind, n = 1) => KIND_NAME[k][n === 1 ? 0 : 1];
const evilK = (k: Kind) => k === 'esbirro' || k === 'demonio';

export function Screen({ view, api }: P) {
  const night = view.phase === 'night';
  const eyebrow = view.phase === 'setup' ? 'Antes de empezar' : view.phase === 'reveal' ? 'Mirá tu personaje' : view.phase === 'done' ? 'Fin' : `${night ? 'Noche' : 'Día'} ${view.day}`;
  const title = view.phase === 'setup' ? 'Armar la partida' : view.phase === 'reveal' ? 'Tu personaje' : view.phase === 'done' ? (view.winner === 'bueno' ? 'Gana el bueno' : 'Gana el malo') : night ? 'Es de noche' : 'Es de día';
  return (
    <div className={`clock ${night ? 'is-night' : ''}`}>
      <GameHeader eyebrow={<>Blood on the Clocktower · {eyebrow}</>} title={title} right={view.isNarr ? <span className="ct-narr-tag">Narrador</span> : view.me.char ? <MiniChar c={view.me.char} /> : null} />
      {view.phase === 'setup' && <Setup view={view} api={api} />}
      {view.phase === 'reveal' && (view.isNarr ? <NarrReveal view={view} api={api} /> : <Reveal view={view} api={api} />)}
      {(view.phase === 'night' || view.phase === 'day') && (view.isNarr ? <NarrPlay view={view} api={api} /> : <PlayerPlay view={view} api={api} />)}
      {view.phase === 'done' && <Final view={view} api={api} />}
      {view.phase !== 'setup' && <Log view={view} api={api} />}
    </div>
  );
}

// ---------- piezas ----------
function MiniChar({ c }: { c: CharId }) {
  return <span className={`ct-mini k-${CHARS[c].kind}`}>{CHARS[c].icon} {CHARS[c].name}</span>;
}

function CharCard({ c, team, children }: { c: CharId; team?: string | null; children?: ReactNode }) {
  const ch = CHARS[c];
  return (
    <div className={`ct-card k-${ch.kind}`}>
      <div className="ct-card-tp">{kindName(ch.kind)} · {team ?? (evilK(ch.kind) ? 'malo' : 'bueno')}</div>
      <div className="ct-card-nm">{ch.name}</div>
      <div className="ct-tok" aria-hidden="true">{ch.icon}</div>
      <p className="ct-card-ab">{ch.text}</p>
      {children}
    </div>
  );
}

/** La ronda, como están sentados. */
function Round({ view, api, rows, sel, onTap, center }: { view: View; api: GameApi; rows?: GrimRow[]; sel?: PlayerId[]; onTap?: (p: PlayerId) => void; center?: ReactNode }) {
  const n = view.seats.length;
  const R = n > 10 ? 41 : 39;
  return (
    <div className="ct-round">
      {view.seats.map((p, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const row = rows?.find((r) => r.pid === p);
        const alive = row ? row.alive : view.alive[p];
        const on = sel?.includes(p);
        return (
          <button key={p} type="button" className={`ct-seat ${alive ? '' : 'dead'} ${p === api.me ? 'me' : ''} ${on ? 'on' : ''}`} style={{ left: `${50 + R * Math.cos(a)}%`, top: `${50 + R * Math.sin(a)}%` }} onClick={onTap ? () => onTap(p) : undefined} disabled={!onTap}>
            <Ficha look={api.look(p)} s={n > 10 ? 30 : 36} dim={!alive} />
            <span className="ct-seat-n">{p === api.me ? 'Vos' : api.name(p)}</span>
            {!alive && !row && <span className="ct-seat-v">{view.ghost[p] ? '1 voto' : 'sin voto'}</span>}
            {row && <span className={`ct-seat-c k-${CHARS[row.char].kind}`}>{CHARS[row.char].icon} {CHARS[row.char].name}{row.drunkAs ? ` (cree ${CHARS[row.drunkAs].name})` : ''}</span>}
            {row && row.marks.length > 0 && <span className="ct-seat-m">{row.marks.join(' · ')}</span>}
          </button>
        );
      })}
      <div className="ct-round-c">{center}</div>
    </div>
  );
}

function InfoText({ info, api }: { info: Info; api: GameApi }) {
  const N = (p: PlayerId | null) => <b>{p ? (p === api.me ? 'vos' : api.name(p)) : '?'}</b>;
  switch (info.k) {
    case 'pair': return info.char && info.a && info.b ? <>{N(info.a)} o {N(info.b)} es <b>{CHARS[info.char].name}</b>.</> : <>No hay ninguno en juego.</>;
    case 'num': return <span className="ct-big">{info.n}</span>;
    case 'yesno': return <span className={`ct-big ${info.yes ? 'yes' : ''}`}>{info.yes ? 'SÍ' : 'NO'}</span>;
    case 'char': return <>{N(info.pid)} es <b>{CHARS[info.char].name}</b>.</>;
    case 'minions': return <>El Demonio es {N(info.demon)}.{info.minions.length > 1 && <> Los Esbirros: {info.minions.map((m, i) => <span key={m}>{i ? ', ' : ''}{N(m)}</span>)}.</>}</>;
    case 'demon': return <>Tus Esbirros: {info.minions.length ? info.minions.map((m, i) => <span key={m}>{i ? ', ' : ''}{N(m)}</span>) : 'ninguno'}. Para mentir, estos no están en juego: <b>{info.bluffs.map((c) => CHARS[c].name).join(', ')}</b>.</>;
    case 'grimoire': return <ul className="ct-grimlist">{info.rows.map((r) => <li key={r.pid} className={r.alive ? '' : 'dead'}>{N(r.pid)}: {CHARS[r.char].name}{r.drunkAs ? ` (cree ${CHARS[r.drunkAs].name})` : ''}{r.marks.length ? ` · ${r.marks.join(', ')}` : ''}</li>)}</ul>;
    case 'became': return <>Ahora sos <b>{CHARS[info.char].name}</b>. {CHARS[info.char].text}</>;
  }
}

const fromName = (n: Note) => (n.from === 'esbirros' ? 'Info de Esbirros' : n.from === 'demonio' ? 'Info del Demonio' : CHARS[n.from].name);

function Notes({ view, api }: P) {
  const [text, setText] = useState(() => localStorage.getItem(`ct-notas-${api.me}`) ?? '');
  useEffect(() => { localStorage.setItem(`ct-notas-${api.me}`, text); }, [text, api.me]);
  return (
    <section className="panel ct-notes">
      <h3>Lo que sabés</h3>
      {view.me.notes.length === 0 ? <p className="muted">{view.opts.narrNight ? 'Lo que te muestre el Narrador, anotalo vos abajo.' : 'Todavía nada. Lo que te muestre el Narrador queda acá.'}</p> : (
        <ul>{view.me.notes.slice().reverse().map((n) => <li key={n.n}><small>Noche {n.night} · {fromName(n)}</small><div><InfoText info={n.info} api={api} /></div></li>)}</ul>
      )}
      <label className="ct-notes-l">Tus notas (solo las ves vos)
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Lo que dicen los demás, sospechas…" />
      </label>
    </section>
  );
}

function Log({ view, api }: P) {
  const [open, setOpen] = useState(false);
  if (!view.log.length) return null;
  const list = view.log.slice().reverse();
  return (
    <section className="panel ct-log">
      <button className="ct-log-h" onClick={() => setOpen(!open)}>Qué pasó {open ? '▴' : '▾'}</button>
      <ul>{(open ? list : list.slice(0, 3)).map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul>
    </section>
  );
}

// ---------- armado ----------
function Setup({ view, api }: P) {
  const g = view.grim;
  const [pickNarr, setPickNarr] = useState(false);
  const all = [view.narr, ...view.seats];
  const canNarr = api.isHost || view.isNarr;
  return (
    <>
      <section className="panel">
        <p>Narrador: <b>{view.narr === api.me ? 'vos' : api.name(view.narr)}</b>. No juega: lleva la partida desde su celu.</p>
        {canNarr && <button className="btn ghost" onClick={() => setPickNarr(true)}>Cambiar Narrador</button>}
      </section>
      <Sheet open={pickNarr} onClose={() => setPickNarr(false)} title="¿Quién narra?">
        <div className="ct-picks">{all.map((p) => <button key={p} className={`ct-pick ${p === view.narr ? 'on' : ''}`} onClick={() => { send(api, { t: 'narr', pid: p }); setPickNarr(false); }}><Ficha look={api.look(p)} s={26} />{api.name(p)}</button>)}</div>
      </Sheet>
      {!g ? <section className="panel"><p>{api.name(view.narr)} está eligiendo los personajes. Mientras, sentense en ronda.</p></section> : <NarrSetup view={view} api={api} />}
    </>
  );
}

function NarrSetup({ view, api }: P) {
  const g = view.grim!;
  const n = view.seats.length;
  const toggle = (c: CharId) => send(api, { t: 'set', chars: g.set.includes(c) ? g.set.filter((x) => x !== c) : [...g.set, c] });
  const have = (k: Kind) => g.set.filter((c) => CHARS[c].kind === k).length;
  return (
    <>
      <section className="panel">
        <h3>{n} jugadores</h3>
        {g.problem ? <p className="ct-warn">{g.problem}</p> : <p className="ct-ok">El armado está bien.</p>}
        {KINDS.map((k) => (
          <div key={k} className="ct-kind">
            <h4>{KIND_NAME[k][1]} <small>{have(k)}</small></h4>
            <div className="ct-chips">{ofKind(k).map((c) => <button key={c} className={`ct-chip k-${k} ${g.set.includes(c) ? 'on' : ''}`} onClick={() => toggle(c)}>{CHARS[c].icon} {CHARS[c].name}</button>)}</div>
          </div>
        ))}
        <p className="muted">El Barón suma 2 Forasteros y saca 2 Aldeanos. El Borracho cree ser un Aldeano que no está en juego.</p>
        <div className="ct-row"><button className="btn ghost" onClick={() => send(api, { t: 'random' })}>🎲 Al azar</button></div>
      </section>
      <section className="panel">
        <h3>Cómo se juega</h3>
        <p className="ct-opt-l">Votos</p>
        <div className="ct-seg"><button className={view.opts.handVote ? 'on' : ''} onClick={() => send(api, { t: 'opts', opts: { handVote: true } })}>A mano alzada</button><button className={view.opts.handVote ? '' : 'on'} onClick={() => send(api, { t: 'opts', opts: { handVote: false } })}>En el celu</button></div>
        <p className="muted">{view.opts.handVote ? 'Como el original: levantan la mano y vos contás en ronda, en el orden del reloj, terminando en el nominado.' : 'Cada uno toca Voto o No voto en su celu y la app cuenta.'}</p>
        <p className="ct-opt-l">Noche</p>
        <div className="ct-seg"><button className={view.opts.narrNight ? 'on' : ''} onClick={() => send(api, { t: 'opts', opts: { narrNight: true } })}>Solo en tu celu</button><button className={view.opts.narrNight ? '' : 'on'} onClick={() => send(api, { t: 'opts', opts: { narrNight: false } })}>En el de cada uno</button></div>
        <p className="muted">{view.opts.narrNight ? 'Como el original: los jugadores dejan el celu boca abajo. Te señalan a quién eligen, lo marcás vos y les mostrás la info dando vuelta tu pantalla.' : 'El despertado elige en su celu y ahí ve lo que le mostrás.'}</p>
      </section>
      <section className="panel">
        <h3>Cómo están sentados</h3>
        <p className="muted">En el orden de la ronda, empezando por cualquiera y siguiendo para un lado. Importa para el Cocinero y la Empática.</p>
        <ol className="ct-seatlist">{view.seats.map((p, i) => (
          <li key={p}><Ficha look={api.look(p)} s={26} /><b>{api.name(p)}</b>
            <span className="ct-arrows"><button className="iconbtn" disabled={i === 0} onClick={() => send(api, { t: 'seat', pid: p, dir: -1 })} aria-label="Subir">↑</button><button className="iconbtn" disabled={i === n - 1} onClick={() => send(api, { t: 'seat', pid: p, dir: 1 })} aria-label="Bajar">↓</button></span>
          </li>
        ))}</ol>
      </section>
      <button className="btn" disabled={!!g.problem} onClick={() => send(api, { t: 'deal' })}>Repartir los personajes</button>
    </>
  );
}

// ---------- reparto ----------
function Reveal({ view, api }: P) {
  const [show, setShow] = useState(false);
  const c = view.me.char!;
  return (
    <>
      {show ? <CharCard c={c} team={view.me.team} /> : <button className="ct-hidden" onClick={() => setShow(true)}>Tocá para ver tu personaje<br /><small>que nadie mire tu celu</small></button>}
      {show && <button className="btn ghost" onClick={() => setShow(false)}>Taparlo</button>}
      {view.me.ready ? <p className="muted ct-c">Listo. Esperando al Narrador ({view.readyCount} de {view.seats.length}).</p> : <button className="btn" disabled={!show} onClick={() => send(api, { t: 'ready' })}>Listo</button>}
      <Counts view={view} />
      <Notes view={view} api={api} />
    </>
  );
}

function Counts({ view }: { view: View }) {
  if (!view.counts) return null;
  return <div className="ct-counts">{KINDS.map((k) => <div key={k} className={`k-${k}`}><b>{view.counts![k]}</b>{kindName(k, view.counts![k])}</div>)}</div>;
}

function NarrReveal({ view, api }: P) {
  const g = view.grim!;
  return (
    <>
      <section className="panel"><p>Cada uno mira su personaje. Cuando estén todos, empezá la primera noche.</p>
        <p><b>{g.ready.length}</b> de {view.seats.length} listos.</p></section>
      <Round view={view} api={api} rows={g.rows} />
      {g.drunkAs && <p className="muted">El Borracho cree ser {CHARS[g.drunkAs].name}.</p>}
      <button className="btn" onClick={() => send(api, { t: 'start' })}>Empezar la primera noche</button>
    </>
  );
}

// ---------- Narrador en juego ----------
function NarrPlay({ view, api }: P) {
  const night = view.phase === 'night';
  const [tab, setTab] = useState<'main' | 'libro'>('main');
  const [who, setWho] = useState<PlayerId | null>(null);
  const g = view.grim!;
  const [seenAlerts, setSeenAlerts] = useState(g.alerts.length);
  return (
    <>
      {g.alerts.length > seenAlerts && <button className="ct-alert" onClick={() => setSeenAlerts(g.alerts.length)}>{g.alerts.slice(seenAlerts).map((a, i) => <span key={i}>⚠️ {fmt(api, a)}</span>)}<small>Tocá para cerrar</small></button>}
      <Tabs tabs={[{ id: 'main', label: night ? 'La noche' : 'El día' }, { id: 'libro', label: 'Libro' }]} value={tab} onChange={setTab} />
      {tab === 'libro' ? (
        <>
          <Round view={view} api={api} rows={g.rows} onTap={setWho} center={<><b>{night ? `Noche ${view.day}` : `Día ${view.day}`}</b>{view.seats.filter((p) => view.alive[p]).length} vivos</>} />
          <p className="muted ct-c">Tocá a un jugador para envenenarlo, matarlo, revivirlo o cambiar marcas.</p>
          <p className="muted">Para mentir (Demonio): {g.bluffs.map((c) => CHARS[c].name).join(', ')}.</p>
          <div className="ct-row"><button className="btn ghost" onClick={() => confirm('¿Terminar la partida con victoria del bueno?') && send(api, { t: 'win', team: 'bueno' })}>Gana el bueno</button><button className="btn ghost" onClick={() => confirm('¿Terminar la partida con victoria del malo?') && send(api, { t: 'win', team: 'malo' })}>Gana el malo</button></div>
        </>
      ) : night ? <NarrNight view={view} api={api} /> : <NarrDay view={view} api={api} />}
      <GrimSheet view={view} api={api} who={who} onClose={() => setWho(null)} />
    </>
  );
}

function GrimSheet({ view, api, who, onClose }: P & { who: PlayerId | null; onClose: () => void }) {
  const g = view.grim!;
  const row = g.rows.find((r) => r.pid === who);
  if (!who || !row) return null;
  const op = (o: GrimOp) => { send(api, { t: 'grim', pid: who, op: o }); onClose(); };
  const night = view.phase === 'night';
  return (
    <Sheet open onClose={onClose} title={api.name(who)}>
      <p><b>{CHARS[row.char].name}</b>{row.drunkAs ? ` (cree ser ${CHARS[row.drunkAs].name})` : ''}. {row.marks.join(' · ')}</p>
      <div className="ct-ops">
        {row.alive ? <button className="btn red" onClick={() => op('kill')}>{night ? 'Muere esta noche' : 'Muere ahora'}</button> : <button className="btn ghost" onClick={() => op('revive')}>Revivir</button>}
        {row.marks.includes('envenenado') ? <button className="btn ghost" onClick={() => op('unpoison')}>Sacar el veneno</button> : <button className="btn ghost" onClick={() => op('poison')}>Envenenar</button>}
        {!view.alive[who] && <button className="btn ghost" onClick={() => op('ghost')}>{view.ghost[who] ? 'Gastar su voto de muerto' : 'Devolverle el voto'}</button>}
        {!evilK(CHARS[row.char].kind) && g.set.includes('adivina') && !row.marks.includes('cortina de humo') && <button className="btn ghost" onClick={() => op('herring')}>Que sea la cortina de humo</button>}
        {view.phase === 'day' && !view.executedToday && <button className="btn ghost" onClick={() => { if (confirm(`¿Ejecutar a ${api.name(who)} ahora?`)) { send(api, { t: 'execute', pid: who }); onClose(); } }}>Ejecutar ahora</button>}
      </div>
    </Sheet>
  );
}

function NarrNight({ view, api }: P) {
  const g = view.grim!;
  return (
    <>
      <ol className="ct-steps">
        {g.steps.map((s, i) => (
          <li key={i} className={`ct-step ${i === g.cur ? 'now' : s.state}`}>
            <span className="k">{s.state === 'done' ? '✓' : s.state === 'skip' ? '–' : i + 1}</span>
            <div className="b">
              <b>{s.label}</b>{s.pid && <> ({api.name(s.pid)})</>}
              {s.out && <div className="o">{fmt(api, s.out)}</div>}
              {i === g.cur && <CurStep view={view} api={api} s={s} i={i} />}
            </div>
          </li>
        ))}
      </ol>
      {g.cur >= g.steps.length && <p className="ct-ok">Terminó la noche. Avisá que abran los ojos.</p>}
      <button className={`btn ${g.cur >= g.steps.length ? '' : 'ghost'}`} onClick={() => (g.cur >= g.steps.length || confirm('Quedan pasos sin hacer. ¿Amanecer igual?')) && send(api, { t: 'dawn' })}>Amanecer</button>
    </>
  );
}

const HOW: Partial<Record<Step['key'], string>> = {
  esbirros: 'Despertá a los Esbirros juntos: se ven entre ellos y les mostrás quién es el Demonio.',
  demonio: 'Despertá al Demonio: le mostrás sus Esbirros y 3 personajes que no están en juego.',
  espia: 'Despertá al Espía: ve el libro en su celu.',
};

function CurStep({ view, api, s, i }: P & { s: Step & { label: string }; i: number }) {
  const g = view.grim!;
  const sug = g.sug;
  const [edit, setEdit] = useState<Info | null>(null);
  const [victim, setVictim] = useState<PlayerId | null | undefined>(undefined);
  const [pickFor, setPickFor] = useState(false);
  const skip = <button className="btn ghost sm" onClick={() => send(api, { t: 'skip', step: i })}>Saltear</button>;
  const sober = !s.pid || !g.rows.find((r) => r.pid === s.pid)?.marks.includes('envenenado') && !g.rows.find((r) => r.pid === s.pid)?.drunkAs;
  const warn = !sober && <p className="ct-warn">☠ {s.pid && api.name(s.pid)} {g.rows.find((r) => r.pid === s.pid)?.drunkAs ? 'es el Borracho' : 'está envenenado'}: no tiene poder. La app propone info falsa.</p>;

  const narrNight = view.opts.narrNight;
  if (s.key === 'esbirros' || s.key === 'demonio' || s.key === 'espia') {
    const minions = g.rows.filter((r) => CHARS[r.char].kind === 'esbirro').map((r) => r.pid);
    const demon = g.rows.find((r) => r.char === 'diablillo')?.pid ?? null;
    const shown: Info | null = s.key === 'esbirros' ? { k: 'minions', demon, minions } : s.key === 'demonio' ? { k: 'demon', minions, bluffs: g.bluffs } : null;
    return (
      <div className="ct-cur"><p>{HOW[s.key]}{s.key === 'espia' && narrNight && ' Mostrale la pestaña Libro.'}</p>{s.key === 'demonio' && <p className="muted">Para mentir: {g.bluffs.map((c) => CHARS[c].name).join(', ')}.</p>}
        <div className="ct-row">{skip}{narrNight && shown ? <ShowButton api={api} info={shown} label="Mostrar" onDone={() => send(api, { t: 'info', step: i })} /> : <button className="btn sm" onClick={() => send(api, { t: 'info', step: i })}>{narrNight ? 'Listo' : 'Mostrar'}</button>}</div></div>
    );
  }
  // Elige alguien y todavía no eligió.
  if (s.pick && !s.picks && narrNight) {
    return (
      <div className="ct-cur">
        <p>Despertá a {api.name(s.pid!)}: te señala {s.pick === 1 ? 'a un jugador' : `a ${s.pick} jugadores`}{s.notSelf ? ' (no a sí mismo)' : ''}. Marcalo acá.</p>
        {warn}
        <InlinePick view={view} api={api} n={s.pick} notSelf={s.notSelf ? s.pid! : null} onDone={(picks) => send(api, { t: 'pick', step: i, picks })} />
        <div className="ct-row">{skip}</div>
      </div>
    );
  }
  if (s.pick && !s.picks) {
    return (
      <div className="ct-cur">
        <p>Despertá a {api.name(s.pid!)}: elige {s.pick === 1 ? 'un jugador' : `${s.pick} jugadores`} en su celu.</p>
        {warn}
        <div className="ct-row">{skip}<button className="btn ghost sm" onClick={() => setPickFor(true)}>Elegir por él</button></div>
        <PickSheet view={view} api={api} open={pickFor} n={s.pick} notSelf={s.notSelf ? s.pid! : null} title={`${s.label}: elegí`} onDone={(picks) => { send(api, { t: 'pick', step: i, picks }); setPickFor(false); }} onClose={() => setPickFor(false)} />
      </div>
    );
  }
  if (s.key === 'diablillo' && sug?.kill) {
    const v = victim === undefined ? sug.kill.victim : victim;
    return (
      <div className="ct-cur">
        <p>Eligió a <b>{api.name(s.picks![0])}</b>.</p>
        <div className="ct-sug">{fmt(api, sug.kill.why)}</div>
        <p>Muere: <b>{v ? api.name(v) : 'nadie'}</b></p>
        <div className="ct-picks small">
          <button className={`ct-pick ${v === null ? 'on' : ''}`} onClick={() => setVictim(null)}>Nadie</button>
          {view.seats.filter((p) => view.alive[p]).map((p) => <button key={p} className={`ct-pick ${v === p ? 'on' : ''}`} onClick={() => setVictim(p)}>{api.name(p)}</button>)}
        </div>
        {v === s.pid && sug.kill.newImp && <p>Pasa a ser Diablillo: <b>{api.name(sug.kill.newImp)}</b>. Despertalo y mostrale que ahora es el Demonio.</p>}
        <div className="ct-row">{skip}<button className="btn sm" onClick={() => send(api, { t: 'kill', step: i, victim: v, newImp: v === s.pid ? sug.kill!.newImp : null })}>Confirmar</button></div>
      </div>
    );
  }
  const info = edit ?? sug?.info ?? null;
  if (!info) return <div className="ct-cur"><p>Despertá a {s.pid && api.name(s.pid)}.</p><div className="ct-row">{skip}</div></div>;
  return (
    <div className="ct-cur">
      {s.picks && <p>Eligió a {s.picks.map((p) => api.name(p)).join(' y ')}.</p>}
      {warn}
      <div className="ct-sug"><InfoText info={info} api={{ ...api, me: '' }} /><small>{edit ? 'Cambiada por vos.' : sug?.truthful ? 'Es la verdadera.' : 'Propuesta falsa.'}</small></div>
      {sug?.hint && <p className="muted">{sug.hint}</p>}
      <InfoEditor view={view} api={api} info={info} onChange={setEdit} self={s.pid} />
      <div className="ct-row">{skip}{narrNight
        ? <ShowButton api={api} info={info} label={`Mostrar a ${s.pid ? api.name(s.pid) : ''}`} from={s.key} onDone={() => send(api, { t: 'info', step: i, info })} />
        : <button className="btn sm" onClick={() => send(api, { t: 'info', step: i, info })}>Mostrar a {s.pid && api.name(s.pid)}</button>}</div>
    </div>
  );
}

function InlinePick({ view, api, n, notSelf, onDone }: P & { n: number; notSelf: PlayerId | null; onDone: (p: PlayerId[]) => void }) {
  const [sel, setSel] = useState<PlayerId[]>([]);
  return (
    <>
      <Round view={view} api={api} sel={sel} onTap={(p) => p !== notSelf && setSel(sel.includes(p) ? sel.filter((x) => x !== p) : [...sel, p].slice(-n))} />
      <button className="btn sm" disabled={sel.length !== n} onClick={() => onDone(sel)}>Listo</button>
    </>
  );
}

/** Pantalla grande para dar vuelta el celu y mostrarle la info al despertado. */
function ShowButton({ api, info, label, from, onDone }: { api: GameApi; info: Info; label: string; from?: Step['key']; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const c = info.k === 'pair' ? info.char : info.k === 'char' ? info.char : from && from in CHARS ? (from as CharId) : null;
  return (
    <>
      <button className="btn sm" onClick={() => setOpen(true)}>{label}</button>
      {open && createPortal(
        <div className="ct-show" onClick={() => { setOpen(false); onDone(); }}>
          {c && <div className="ct-show-tok">{CHARS[c].icon}</div>}
          <div className="ct-show-t"><InfoText info={info} api={{ ...api, me: '' }} /></div>
          <small>Tocá cuando lo haya visto</small>
        </div>, document.body)}
    </>
  );
}

function InfoEditor({ view, api, info, onChange, self }: P & { info: Info; onChange: (i: Info) => void; self: PlayerId | null }) {
  const [open, setOpen] = useState(false);
  const others = view.seats.filter((p) => p !== self);
  if (!open) return <button className="ct-link" onClick={() => setOpen(true)}>Cambiar la info</button>;
  const sel = (val: string | null, set: (v: string) => void, opts: [string, string][]) => (
    <select value={val ?? ''} onChange={(e) => set(e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  );
  const pOpts = others.map((p): [string, string] => [p, api.name(p)]);
  const cOpts = ORDER.map((c): [string, string] => [c, CHARS[c].name]);
  return (
    <div className="ct-edit">
      {info.k === 'pair' && <>
        {info.char === null && <button className="btn ghost sm" onClick={() => onChange({ k: 'pair', a: others[0], b: others[1], char: 'mayordomo' })}>Dar una pareja</button>}
        {info.char !== null && <>{sel(info.a, (a) => onChange({ ...info, a }), pOpts)} o {sel(info.b, (b) => onChange({ ...info, b }), pOpts)} es {sel(info.char, (c) => onChange({ ...info, char: c as CharId }), cOpts)}
          <button className="btn ghost sm" onClick={() => onChange({ k: 'pair', a: null, b: null, char: null })}>Decir que no hay ninguno</button></>}
      </>}
      {info.k === 'num' && <div className="ct-row"><button className="btn ghost sm" onClick={() => onChange({ k: 'num', n: Math.max(0, info.n - 1) })}>−</button><span className="ct-big">{info.n}</span><button className="btn ghost sm" onClick={() => onChange({ k: 'num', n: info.n + 1 })}>+</button></div>}
      {info.k === 'yesno' && <div className="ct-row"><button className={`btn sm ${info.yes ? '' : 'ghost'}`} onClick={() => onChange({ k: 'yesno', yes: true })}>Sí</button><button className={`btn sm ${info.yes ? 'ghost' : ''}`} onClick={() => onChange({ k: 'yesno', yes: false })}>No</button></div>}
      {info.k === 'char' && <>{api.name(info.pid)} es {sel(info.char, (c) => onChange({ ...info, char: c as CharId }), cOpts)}</>}
    </div>
  );
}

function PickSheet({ view, api, open, n, notSelf, title, onDone, onClose }: P & { open: boolean; n: number; notSelf: PlayerId | null; title: string; onDone: (p: PlayerId[]) => void; onClose: () => void }) {
  const [sel, setSel] = useState<PlayerId[]>([]);
  if (!open) return null;
  const tap = (p: PlayerId) => setSel(sel.includes(p) ? sel.filter((x) => x !== p) : [...sel, p].slice(-n));
  return (
    <Sheet open onClose={onClose} title={title}>
      <Round view={view} api={api} sel={sel} onTap={(p) => p !== notSelf && tap(p)} />
      <button className="btn" disabled={sel.length !== n} onClick={() => onDone(sel)}>Listo</button>
    </Sheet>
  );
}

function NarrDay({ view, api }: P) {
  const [nomBy, setNomBy] = useState<PlayerId | null>(null);
  const open = view.noms.find((n) => n.open);
  return (
    <>
      {view.dawn && <Dawn view={view} api={api} />}
      <Votes view={view} api={api} />
      {open && <div className="ct-row"><button className="btn ghost sm" onClick={() => send(api, { t: 'cancelNom' })}>Anular nominación</button>{!view.opts.handVote && <button className="btn sm" onClick={() => send(api, { t: 'close' })}>Cerrar la votación</button>}</div>}
      {!open && !view.executedToday && <button className="btn ghost" onClick={() => setNomBy('')}>Nominar por alguien</button>}
      <button className="btn" onClick={() => confirm(view.block ? `¿Terminar el día? Se ejecuta a ${api.name(view.block)}.` : '¿Terminar el día sin ejecución?') && send(api, { t: 'endDay' })}>Terminar el día{view.block && !view.executedToday ? ` (ejecutar a ${api.name(view.block)})` : ''}</button>
      {nomBy !== null && <NomSheet view={view} api={api} by={nomBy || null} onBy={setNomBy} onClose={() => setNomBy(null)} />}
    </>
  );
}

function NomSheet({ view, api, by, onBy, onClose }: P & { by: PlayerId | null; onBy?: (p: PlayerId) => void; onClose: () => void }) {
  const nominated = view.noms.map((n) => n.target);
  const nominators = view.noms.map((n) => n.by);
  if (!by && onBy) {
    return (
      <Sheet open onClose={onClose} title="¿Quién nomina?">
        <div className="ct-picks">{view.seats.filter((p) => view.alive[p] && !nominators.includes(p)).map((p) => <button key={p} className="ct-pick" onClick={() => onBy(p)}><Ficha look={api.look(p)} s={24} />{api.name(p)}</button>)}</div>
      </Sheet>
    );
  }
  return (
    <Sheet open onClose={onClose} title={by && by !== api.me ? `${api.name(by)} nomina a…` : '¿A quién nominás?'}>
      <div className="ct-picks">{view.seats.filter((p) => !nominated.includes(p)).map((p) => <button key={p} className="ct-pick" onClick={() => { send(api, { t: 'nominate', target: p, by: by ?? undefined }); onClose(); }}><Ficha look={api.look(p)} s={24} dim={!view.alive[p]} />{p === api.me ? 'Vos' : api.name(p)}</button>)}</div>
    </Sheet>
  );
}

function Dawn({ view, api }: P) {
  const d = view.dawn!;
  return <section className="panel ct-dawn">☀️ {d.length ? <>Murió <b>{d.map((p) => (p === api.me ? 'vos' : api.name(p))).join(' y ')}</b> esta noche.</> : 'Nadie murió esta noche.'}</section>;
}

/** Nominaciones y votos del día (lo ven todos). */
function Votes({ view, api }: P) {
  const open = view.noms.find((n) => n.open);
  const voters = view.seats.filter((p) => view.alive[p] || view.ghost[p]);
  return (
    <section className="panel ct-votes">
      <div className="ct-votes-h"><b>Hacen falta {view.need} votos</b> (la mitad de {view.seats.filter((p) => view.alive[p]).length} vivos)</div>
      {view.block && <p>En el patíbulo: <b>{api.name(view.block)}</b> con {view.top} votos.</p>}
      {view.executedToday && <p>Hoy ya hubo ejecución.</p>}
      {open && (
        <div className="ct-nom">
          <h3>{open.by === api.me ? 'Vos nominás' : `${api.name(open.by)} nomina`} a {open.target === api.me ? 'vos' : api.name(open.target)}</h3>
          <div className="ct-meter"><i style={{ width: `${Math.min(100, (Object.values(open.votes).filter(Boolean).length / Math.max(1, view.need)) * 100)}%` }} /></div>
          {view.opts.handVote ? <VoteClock view={view} api={api} /> : <>
            <div className="ct-vl">{voters.map((p) => <span key={p} className={open.votes[p] ? 'y' : p in open.votes ? 'n' : ''}>{api.name(p)}{view.alive[p] ? '' : ' 👻'}{open.votes[p] ? ' ✋' : ''}</span>)}</div>
            <small className="muted">Votaron {Object.keys(open.votes).length} de {voters.length}.</small></>}
        </div>
      )}
      {view.noms.filter((n) => !n.open).length > 0 && <ul className="ct-past">{view.noms.filter((n) => !n.open).map((n, i) => <li key={i}>{api.name(n.by)} → {api.name(n.target)}: {n.count} votos</li>)}</ul>}
    </section>
  );
}

// ---------- jugador en juego ----------
function PlayerPlay({ view, api }: P) {
  if (view.phase === 'night') return <PlayerNight view={view} api={api} />;
  return <PlayerDay view={view} api={api} />;
}

function PlayerNight({ view, api }: P) {
  const t = view.task;
  const [sel, setSel] = useState<PlayerId[]>([]);
  const tonight = view.me.notes.filter((n) => n.night === view.day);
  return (
    <section className="ct-night">
      <div className="ct-moon" aria-hidden="true" />
      <p className="muted">{view.opts.narrNight ? 'Dejá el celu boca abajo y cerrá los ojos. Si el Narrador te toca el hombro, abrilos: te muestra todo en su celu.' : 'Cerrá los ojos. Si el Narrador te toca el hombro, abrilos y mirá tu celu.'}</p>
      {t && !t.picked && (
        <div className="panel ct-task">
          <h3>{CHARS[t.key as CharId]?.name}: elegí {t.pick === 1 ? 'un jugador' : `${t.pick} jugadores`}{t.notSelf ? ' (no a vos)' : ''}</h3>
          <Round view={view} api={api} sel={sel} onTap={(p) => !(t.notSelf && p === api.me) && setSel(sel.includes(p) ? sel.filter((x) => x !== p) : [...sel, p].slice(-t.pick))} />
          <button className="btn" disabled={sel.length !== t.pick} onClick={() => send(api, { t: 'pick', step: t.step, picks: sel })}>Listo</button>
        </div>
      )}
      {t?.picked && <p className="panel">Elegiste a {t.picked.map((p) => (p === api.me ? 'vos' : api.name(p))).join(' y ')}. Esperá al Narrador.</p>}
      {tonight.map((n) => <div key={n.n} className="panel ct-answer"><small>{fromName(n)} · el Narrador te muestra</small><div><InfoText info={n.info} api={api} /></div></div>)}
    </section>
  );
}

function PlayerDay({ view, api }: P) {
  const [nom, setNom] = useState(false);
  const [slay, setSlay] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const open = view.noms.find((n) => n.open);
  const i = open ? view.noms.indexOf(open) : -1;
  const my = open && api.me in open.votes ? open.votes[api.me] : undefined;
  return (
    <>
      {view.dawn && <Dawn view={view} api={api} />}
      {!view.alive[api.me] && <p className="ct-ghost">👻 Estás muerto: seguís jugando y hablando, pero no nominás. {view.ghost[api.me] ? 'Te queda 1 voto para toda la partida.' : 'Ya usaste tu voto.'}</p>}
      {open && view.me.canVote && (
        <section className="panel ct-myvote">
          <h3>¿Votás para ejecutar a {open.target === api.me ? 'vos' : api.name(open.target)}?</h3>
          {view.me.master && <p className="muted">Sos el Mayordomo: votá solo si tu amo también vota.</p>}
          {!view.alive[api.me] && <p className="ct-warn">Si votás, gastás tu único voto de muerto.</p>}
          <div className="ct-row"><button className={`btn red ${my === true ? 'armed' : ''}`} onClick={() => send(api, { t: 'vote', i, yes: true })}>✋ Voto</button><button className={`btn ghost ${my === false ? 'on' : ''}`} onClick={() => send(api, { t: 'vote', i, yes: false })}>No voto</button></div>
        </section>
      )}
      {open && view.opts.handVote && open.order.includes(api.me) && <MyHand view={view} api={api} />}
      <Votes view={view} api={api} />
      {view.me.canNominate && <button className="btn red" onClick={() => setNom(true)}>Nominar a alguien</button>}
      {view.me.canSlay && <button className="btn ghost" onClick={() => setSlay(true)}>🏹 Disparar (Cazador)</button>}
      {nom && <NomSheet view={view} api={api} by={null} onClose={() => setNom(false)} />}
      {slay && <PickSheet view={view} api={api} open n={1} notSelf={null} title="¿A quién le disparás? Decilo en voz alta." onDone={([p]) => { if (confirm(`¿Dispararle a ${api.name(p)}? Es una sola vez por partida.`)) send(api, { t: 'slay', target: p }); setSlay(false); }} onClose={() => setSlay(false)} />}
      {!(open && view.opts.handVote) && <Round view={view} api={api} center={<><b>{view.seats.filter((p) => view.alive[p]).length} vivos</b>{view.need} votos para ejecutar</>} />}
      {showCard ? <CharCard c={view.me.char!} team={view.me.team}><button className="ct-link" onClick={() => setShowCard(false)}>Taparlo</button></CharCard> : <button className="ct-hidden small" onClick={() => setShowCard(true)}>Ver tu personaje</button>}
      <Counts view={view} />
      <Notes view={view} api={api} />
    </>
  );
}

// ---------- final ----------
function Final({ view, api }: P) {
  return (
    <>
      <section className={`panel ct-final ${view.won ? 'won' : ''}`}><h2>{view.winner === 'bueno' ? 'Gana el bueno' : 'Gana el malo'}</h2><p>{fmt(api, view.why)}</p>{!view.isNarr && <p><b>{view.won ? '¡Ganaste!' : 'Esta vez no.'}</b></p>}</section>
      <ul className="ct-reveal">{view.reveal?.map((r) => <li key={r.pid} className={`k-${CHARS[r.char].kind} ${r.alive ? '' : 'dead'}`}><Ficha look={api.look(r.pid)} s={26} dim={!r.alive} /><b>{api.name(r.pid)}</b><span>{CHARS[r.char].icon} {CHARS[r.char].name}{r.drunkAs ? ` (creía ser ${CHARS[r.drunkAs].name})` : ''}</span></li>)}</ul>
      <button className="btn" onClick={() => api.backToRoom()}>Volver a la sala</button>
    </>
  );
}

/** Hora del anfitrión, corregida por la diferencia de reloj con este celu. */
function useHostNow(hostNow: number, dep: object) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const offset = useMemo(() => hostNow - Date.now(), [hostNow, dep]);
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 100); return () => clearInterval(i); }, []);
  return t + offset;
}

/** La ronda con la aguja que gira: al pasar por cada uno, su mano queda fija como voto. */
function VoteClock({ view, api }: P) {
  const n = view.noms.find((x) => x.open)!;
  const now = useHostNow(view.now, view);
  const started = n.start > 0;
  const k = started ? Math.max(0, Math.min(n.order.length - 1, Math.floor((now - n.start) / STEP))) : -1;
  const cur = k >= 0 && now >= n.start ? n.order[k] : null;
  const wait = started && now < n.start ? Math.ceil((n.start - now) / 1000) : 0;
  const yes = n.order.filter((p, i) => (i < n.pos ? n.votes[p] : false)).length;
  const seats = view.seats;
  const ang = (p: PlayerId) => -90 + (seats.indexOf(p) * 360) / seats.length;
  // Siempre gira hacia adelante: se mide desde el nominado.
  const dist = (p: PlayerId) => ((seats.indexOf(p) - seats.indexOf(n.target) + seats.length) % seats.length) || seats.length;
  const angle = ang(n.target) + (cur ? (dist(cur) * 360) / seats.length : 0);
  const tap = (p: PlayerId) => { if (view.isNarr && n.order.indexOf(p) >= n.pos) send(api, { t: 'raise', up: !n.raised[p], pid: p }); };
  return (
    <div className="ct-vclock">
      <div className="ct-round">
        <div className={`ct-hand-needle ${started && !wait ? 'go' : ''}`} style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true" />
        {seats.map((p, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / seats.length;
          const idx = n.order.indexOf(p);
          const locked = idx >= 0 && idx < n.pos;
          const up = locked ? n.votes[p] : n.raised[p];
          return (
            <button key={p} type="button" className={`ct-seat ${view.alive[p] ? '' : 'dead'} ${p === cur ? 'on' : ''} ${idx < 0 ? 'out' : ''}`} style={{ left: `${50 + 39 * Math.cos(a)}%`, top: `${50 + 39 * Math.sin(a)}%` }} onClick={() => tap(p)} disabled={!view.isNarr || idx < 0}>
              <span className={`ct-handmark ${up ? 'up' : ''} ${locked ? 'locked' : ''}`}>{up ? '✋' : locked ? '·' : ''}</span>
              <Ficha look={api.look(p)} s={30} dim={!view.alive[p]} />
              <span className="ct-seat-n">{p === api.me ? 'Vos' : api.name(p)}</span>
            </button>
          );
        })}
        <div className="ct-round-c"><b>{yes} de {view.need}</b>{!started ? 'esperando al Narrador' : wait ? `arranca en ${wait}…` : cur ? `la aguja está en ${cur === api.me ? 'vos' : api.name(cur)}` : ''}</div>
      </div>
      {view.isNarr && !started && <button className="btn" onClick={() => send(api, { t: 'clock' })}>Arrancar el reloj</button>}
      {view.isNarr && <p className="muted ct-c">{started ? 'Si alguien no tiene celu, tocá su asiento para subirle o bajarle la mano antes de que llegue la aguja.' : `Decí "votos para ${api.name(n.target)}, empieza ahora" y arrancá: la aguja pasa por cada uno cada ${STEP / 1000} segundos (arranca a los ${LEAD / 1000}).`}</p>}
    </div>
  );
}

/** El botón grande para levantar o bajar la mano hasta que pasa la aguja. */
function MyHand({ view, api }: P) {
  const n = view.noms.find((x) => x.open)!;
  const idx = n.order.indexOf(api.me);
  const locked = idx < n.pos;
  const up = locked ? n.votes[api.me] : !!n.raised[api.me];
  return (
    <section className="panel ct-myvote">
      {locked ? <h3>{up ? '✋ Votaste' : 'No votaste'} a {n.target === api.me ? 'vos' : api.name(n.target)}</h3> : <>
        <button className={`btn ${up ? 'red armed' : 'ghost'} ct-raise`} onClick={() => send(api, { t: 'raise', up: !up })}>{up ? '✋ Mano arriba (tocá para bajarla)' : 'Levantar la mano'}</button>
        <p className="muted">Podés subirla y bajarla hasta que la aguja llegue a vos: ahí queda tu voto.{!view.alive[api.me] && ' Si votás, gastás tu único voto de muerto.'}{view.me.master && ' Sos el Mayordomo: votá solo si tu amo también vota.'}</p>
      </>}
    </section>
  );
}
