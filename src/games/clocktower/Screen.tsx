// Pantallas de Blood on the Clocktower. Solo el Narrador usa la app: arma, reparte pasando el celu, lleva la noche y el día.
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { HoldButton } from '../../components/Hold';
import { GameHeader, Sheet } from '../../components/ui';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { CHARS, KIND_NAME, ORDER, ofKind, type CharId, type Kind } from './chars';
import type { Action, GrimOp, GrimRow, Info, Step, View } from './logic';
import './clocktower.css';

type P = { view: View; api: GameApi };
const send = (api: GameApi, a: Action) => { fx.play('tap'); api.send(a); };
// Los jugadores no están en la sala: sus nombres los escribe el Narrador y vienen en la vista.
let NAMES: Record<string, string> = {};
const nameOf = (p: PlayerId | null | undefined) => (p ? NAMES[p] ?? '?' : '?');
const fmt = (_api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => nameOf(id));
const NAMES_KEY = 'ct-nombres';
const KINDS: Kind[] = ['aldeano', 'forastero', 'esbirro', 'demonio'];
const kindName = (k: Kind, n = 1) => KIND_NAME[k][n === 1 ? 0 : 1];
const evilK = (k: Kind) => k === 'esbirro' || k === 'demonio';

export function Screen({ view, api }: P) {
  NAMES = view.names;
  const night = view.phase === 'night';
  if (!view.isNarr) {
    return (
      <div className="clock">
        <GameHeader eyebrow="Blood on the Clocktower" title="La lleva el Narrador" />
        <section className="panel"><p>Esta partida la lleva {api.name(view.narr)} desde su celu. Vos no necesitás la app: guardá el celu y jugá en la mesa.</p></section>
      </div>
    );
  }
  const eyebrow = view.phase === 'setup' ? 'Antes de empezar' : view.phase === 'reveal' ? 'Repartir' : view.phase === 'done' ? 'Fin' : '';
  const title = view.phase === 'setup' ? 'Armar la partida' : view.phase === 'reveal' ? 'Cada uno ve su personaje' : view.phase === 'done' ? (view.winner === 'bueno' ? 'Gana el bueno' : 'Gana el malo') : `${night ? 'Noche' : 'Día'} ${view.day}`;
  return (
    <div className={`clock ${night ? 'is-night' : view.phase === 'day' ? 'is-day' : ''}`}>
      <GameHeader eyebrow={<>Blood on the Clocktower{eyebrow && ` · ${eyebrow}`}</>} title={title} />
      {view.phase === 'setup' && <NarrSetup view={view} api={api} />}
      {view.phase === 'reveal' && <NarrReveal view={view} api={api} />}
      {(view.phase === 'night' || view.phase === 'day') && <NarrPlay view={view} api={api} />}
      {view.phase === 'done' && <Final view={view} api={api} />}
      {view.phase !== 'setup' && <Log view={view} api={api} />}
    </div>
  );
}

// ---------- piezas ----------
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

const MARK: Record<string, string> = {
  envenenado: '🧪', protegido: '🙏', 'cortina de humo': '💨', amo: '🍽️', 'muere esta noche': '🗡️', 'voto de muerto': '🗳️', 'ya disparó': '🏹', 'ya la nominaron': '👉',
};

/** El libro del Narrador: la ronda con la ficha de cada uno, sus marcas y los muertos tapados. */
function Grimoire({ view, rows, bluffs, onTap, center }: { view: View; rows: GrimRow[]; bluffs?: CharId[]; onTap?: (p: PlayerId) => void; center?: ReactNode }) {
  const n = rows.length;
  const big = n <= 8;
  const R = n > 10 ? 40 : 38;
  return (
    <div className={`ct-grim ${big ? 'big' : n > 11 ? 'tiny' : ''}`}>
      {rows.map((r, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const ch = CHARS[r.char];
        return (
          <button key={r.pid} type="button" className={`ct-g-seat k-${ch.kind} ${r.alive ? '' : 'dead'}`} style={{ left: `${50 + R * Math.cos(a)}%`, top: `${50 + R * Math.sin(a)}%` }} onClick={onTap ? () => onTap(r.pid) : undefined} disabled={!onTap}>
            <span className="ct-g-tok" aria-hidden="true">{ch.icon}{!r.alive && <span className="ct-g-shroud">{view.ghost[r.pid] ? '🗳️' : ''}</span>}</span>
            <span className="ct-g-n">{nameOf(r.pid)}</span>
            <span className="ct-g-c">{ch.name}{r.drunkAs ? ` · cree ${CHARS[r.drunkAs].name}` : ''}</span>
            {r.marks.filter((m) => m in MARK && m !== 'voto de muerto').length > 0 && <span className="ct-g-m">{r.marks.filter((m) => m in MARK && m !== 'voto de muerto').map((m) => <i key={m} title={m}>{MARK[m]}</i>)}</span>}
          </button>
        );
      })}
      <div className="ct-g-c0">
        {center}
        {bluffs && bluffs.length > 0 && <div className="ct-g-bluffs" aria-label="Para mentir">{bluffs.map((c) => <span key={c} title={CHARS[c].name}>{CHARS[c].icon}</span>)}<small>para mentir</small></div>}
      </div>
    </div>
  );
}

/** Solo las marcas que hay ahora en el libro. */
function MarksKey({ rows }: { rows: GrimRow[] }) {
  const on = Object.entries(MARK).filter(([k]) => rows.some((r) => r.marks.includes(k)));
  if (!on.length) return null;
  return <p className="ct-g-key">{on.map(([k, v]) => <span key={k}>{v} {k === 'voto de muerto' ? 'muerto con voto' : k}</span>)}</p>;
}

/** Un círculo con la inicial y un color por asiento (los jugadores no tienen ficha en la sala). */
function Av({ p, seats, s, dim }: { p: PlayerId; seats: PlayerId[]; s: number; dim?: boolean }) {
  const hue = Math.round((seats.indexOf(p) * 360) / Math.max(1, seats.length));
  return <span className={`ct-av ${dim ? 'dim' : ''}`} style={{ width: s, height: s, fontSize: s * 0.46, background: `hsl(${hue} 55% 42%)` }} aria-hidden="true">{nameOf(p).slice(0, 1).toUpperCase()}</span>;
}

function InfoText({ info }: { info: Info }) {
  const N = (p: PlayerId | null) => <b>{nameOf(p)}</b>;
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
function NarrSetup({ view, api }: P) {
  const g = view.grim!;
  const n = view.seats.length;
  const [name, setName] = useState('');
  const saved: string[] = (() => { try { return JSON.parse(localStorage.getItem(NAMES_KEY) ?? '[]'); } catch { return []; } })();
  const add = () => { const x = name.trim(); if (x) { send(api, { t: 'add', name: x }); setName(''); } };
  const toggle = (c: CharId) => send(api, { t: 'set', chars: g.set.includes(c) ? g.set.filter((x) => x !== c) : [...g.set, c] });
  const have = (k: Kind) => g.set.filter((c) => CHARS[c].kind === k).length;
  return (
    <>
      <section className="panel">
        <h3>Los jugadores ({n})</h3>
        <p className="muted">Escribilos en el orden en que están sentados, siguiendo la ronda para un lado. Importa para el Cocinero y la Empática. Vos no contás: no jugás.</p>
        {n === 0 && saved.length > 0 && <button className="btn ghost" onClick={() => send(api, { t: 'names', names: saved })}>Usar los de la última vez ({saved.join(', ')})</button>}
        <ol className="ct-seatlist">{view.seats.map((p, i) => (
          <li key={p}><Av p={p} seats={view.seats} s={26} /><b>{nameOf(p)}</b>
            <span className="ct-arrows">
              <button className="iconbtn" disabled={i === 0} onClick={() => send(api, { t: 'seat', pid: p, dir: -1 })} aria-label={`Subir a ${nameOf(p)}`}>↑</button>
              <button className="iconbtn" disabled={i === n - 1} onClick={() => send(api, { t: 'seat', pid: p, dir: 1 })} aria-label={`Bajar a ${nameOf(p)}`}>↓</button>
              <button className="iconbtn" onClick={() => send(api, { t: 'del', pid: p })} aria-label={`Sacar a ${nameOf(p)}`}>✕</button>
            </span>
          </li>
        ))}</ol>
        {n < 15 && <form className="ct-addname" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input className="inp" value={name} maxLength={16} placeholder={n ? 'El que sigue en la ronda' : 'El primero de la ronda'} onChange={(e) => setName(e.target.value)} aria-label="Nombre del jugador" />
          <button className="btn sm" disabled={!name.trim()}>Sumar</button>
        </form>}
      </section>
      {n >= 5 && <section className="panel">
        <h3>Los personajes</h3>
        {g.problem ? <p className="ct-warn">{g.problem}</p> : <p className="ct-ok">El armado está bien.</p>}
        {KINDS.map((k) => (
          <div key={k} className="ct-kind">
            <h4>{KIND_NAME[k][1]} <small>{have(k)}</small></h4>
            <div className="ct-chips">{ofKind(k).map((c) => <button key={c} className={`ct-chip k-${k} ${g.set.includes(c) ? 'on' : ''}`} onClick={() => toggle(c)}>{CHARS[c].icon} {CHARS[c].name}</button>)}</div>
          </div>
        ))}
        <p className="muted">El Barón suma 2 Forasteros y saca 2 Aldeanos. El Borracho cree ser un Aldeano que no está en juego.</p>
        <div className="ct-row"><button className="btn ghost" onClick={() => send(api, { t: 'random' })}>🎲 Al azar</button></div>
      </section>}
      <button className="btn" disabled={!!g.problem} onClick={() => { localStorage.setItem(NAMES_KEY, JSON.stringify(view.seats.map(nameOf))); send(api, { t: 'deal' }); }}>Repartir los personajes</button>
    </>
  );
}

function Counts({ view }: { view: View }) {
  if (!view.counts) return null;
  return <div className="ct-counts">{KINDS.map((k) => <div key={k} className={`k-${k}`}><b>{view.counts![k]}</b>{kindName(k, view.counts![k])}</div>)}</div>;
}

// ---------- reparto: pasando el celu ----------
function NarrReveal({ view, api }: P) {
  const g = view.grim!;
  const [passing, setPassing] = useState(false);
  const left = view.seats.filter((p) => !g.shown[p]);
  return (
    <>
      <section className="panel">
        <p>Pasá el celu en ronda: cada uno mantiene apretado para ver su personaje, suelta y se lo pasa al siguiente. Vos no mires.</p>
        <p><b>{view.seats.length - left.length}</b> de {view.seats.length} ya lo vieron.</p>
        {left.length > 0 && <button className="btn" onClick={() => setPassing(true)}>{left.length === view.seats.length ? 'Empezar a pasar el celu' : `Seguir (falta ${nameOf(left[0])}${left.length > 1 ? ` y ${left.length - 1} más` : ''})`}</button>}
      </section>
      <Grimoire view={view} rows={g.rows} bluffs={g.bluffs} />
      {g.drunkAs && <p className="muted">El Borracho cree ser {CHARS[g.drunkAs].name}.</p>}
      <Counts view={view} />
      <button className={`btn ${left.length ? 'ghost' : ''}`} onClick={() => (!left.length || confirm('Hay quien todavía no vio su personaje. ¿Empezar igual?')) && send(api, { t: 'start' })}>Empezar la primera noche</button>
      {passing && <PassPhone view={view} api={api} onExit={() => setPassing(false)} />}
    </>
  );
}

/** Pantalla completa para pasar el celu: no muestra nada del libro, solo el personaje de cada uno mientras lo aprieta. */
function PassPhone({ view, api, onExit }: P & { onExit: () => void }) {
  const g = view.grim!;
  const [seen, setSeen] = useState(false);
  const left = view.seats.filter((p) => !g.shown[p]);
  const who = left[0];
  const done = () => { send(api, { t: 'shown', pid: who }); setSeen(false); };
  return createPortal(
    <div className="ct-pass">
      {who ? <>
        <p className="ct-pass-to">Celu para</p>
        <h2 className="ct-pass-n">{nameOf(who)}</h2>
        <HoldButton onLong={() => setSeen(true)} reveal={<div className="ct-reveal"><CharCard c={g.sees[who].char} team={g.sees[who].team} /><p className="ov-hint">Soltá para esconderlo</p></div>}>
          <span className="ct-rh-big" aria-hidden="true">🎴</span>
          <span className="hb-t">{nameOf(who)}: mantené apretado<br />para ver tu personaje</span>
        </HoldButton>
        <button className="btn" disabled={!seen} onClick={done}>{seen ? (left[1] ? `Listo: pasáselo a ${nameOf(left[1])}` : 'Listo: devolvéselo al Narrador') : 'Primero mirá tu personaje'}</button>
        <p className="muted ct-c">Si no te acordás, apretalo de nuevo antes de tocar Listo.</p>
      </> : <>
        <h2 className="ct-pass-n">Ya lo vieron todos</h2>
        <button className="btn" onClick={onExit}>Volver al libro</button>
      </>}
      {who && <HoldButton className="ct-pass-exit" onLong={onExit} minMs={1200} reveal={<p className="ov-hint">Seguí apretando para volver al libro…</p>}>Narrador: mantené para salir</HoldButton>}
    </div>,
    document.body,
  );
}

// ---------- Narrador en juego ----------
function NarrPlay({ view, api }: P) {
  const night = view.phase === 'night';
  const [who, setWho] = useState<PlayerId | null>(null);
  const g = view.grim!;
  const [seenAlerts, setSeenAlerts] = useState(g.alerts.length);
  const alert = g.alerts.length > seenAlerts && <button className="ct-alert" onClick={() => setSeenAlerts(g.alerts.length)}>{g.alerts.slice(seenAlerts).map((a, i) => <span key={i}>⚠️ {fmt(api, a)}</span>)}<small>Tocá para cerrar</small></button>;
  return (
    <>
      {alert}
      {night ? <NarrNight view={view} api={api} alert={alert} onTap={setWho} /> : <NarrDay view={view} api={api} onTap={setWho} />}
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
    <Sheet open onClose={onClose} title={nameOf(who)}>
      <p><b>{CHARS[row.char].icon} {CHARS[row.char].name}</b>{row.drunkAs ? ` (cree ser ${CHARS[row.drunkAs].name})` : ''}</p>
      <p>{CHARS[row.char].text}</p>
      {row.marks.length > 0 && <p className="muted">{row.marks.join(', ')}</p>}
      <div className="ct-ops">
        {row.alive ? <button className="btn red" onClick={() => op('kill')}>{night ? 'Muere esta noche' : 'Muere ahora'}</button> : <button className="btn ghost" onClick={() => op('revive')}>Revivir</button>}
        {row.marks.includes('envenenado') ? <button className="btn ghost" onClick={() => op('unpoison')}>Sacar el veneno</button> : <button className="btn ghost" onClick={() => op('poison')}>Envenenar</button>}
        {row.char === 'virgen' && <button className="btn ghost" onClick={() => op('virgin')}>{row.marks.includes('ya la nominaron') ? 'Todavía no la nominaron' : 'Ya la nominaron'}</button>}
        {!view.alive[who] && <button className="btn ghost" onClick={() => op('ghost')}>{view.ghost[who] ? 'Gastar su voto de muerto' : 'Devolverle el voto'}</button>}
        {!evilK(CHARS[row.char].kind) && g.set.includes('adivina') && !row.marks.includes('cortina de humo') && <button className="btn ghost" onClick={() => op('herring')}>Que sea la cortina de humo</button>}
      </div>
    </Sheet>
  );
}

function NarrNight({ view, api, alert, onTap }: P & { alert: ReactNode; onTap: (p: PlayerId) => void }) {
  const g = view.grim!;
  const [big, setBig] = useState(true);
  const over = g.cur >= g.steps.length;
  return (
    <>
      <button className="btn" onClick={() => setBig(true)}>{over ? 'Terminar la noche' : 'Seguir con la noche'}</button>
      <Grimoire view={view} rows={g.rows} bluffs={g.bluffs} onTap={onTap} center={<Alive view={view} />} />
      <MarksKey rows={g.rows} />
      <p className="muted ct-c">Tocá a un jugador para corregir algo.</p>
      <ol className="ct-steps">
        {g.steps.map((s, i) => (
          <li key={i} className={`ct-step ${i === g.cur ? 'now' : s.state}`}>
            <span className="k">{s.state === 'done' ? '✓' : s.state === 'skip' ? '–' : i + 1}</span>
            <div className="b"><b>{s.label}</b>{s.pid && <> ({nameOf(s.pid)})</>}{s.out && <div className="o">{fmt(api, s.out)}</div>}</div>
          </li>
        ))}
      </ol>
      {big && <NightNow view={view} api={api} alert={alert} onClose={() => setBig(false)} />}
    </>
  );
}

const ASK: Partial<Record<Step['key'], string>> = {
  envenenador: '¿A quién envenena?', monje: '¿A quién protege?', diablillo: '¿A quién mata?', mayordomo: '¿A quién elige de amo?',
  criacuervos: '¿De quién quiere saber?', adivina: '¿Por qué dos pregunta?',
};

/** La noche en pantalla completa, un personaje a la vez: siempre la misma pantalla, para no buscar nada mientras el otro señala. */
function NightNow({ view, api, alert, onClose }: P & { alert: ReactNode; onClose: () => void }) {
  const g = view.grim!;
  const s = g.steps[g.cur];
  const quit = () => (!s || confirm('Quedan pasos sin hacer. ¿Amanecer igual?')) && send(api, { t: 'dawn' });
  return createPortal(
    <div className="ct-now">
      <div className="ct-now-bar">
        <span>Noche {view.day}{s ? ` · ${g.steps.filter((x) => x.state !== 'todo').length + 1} de ${g.steps.length}` : ''}</span>
        <button className="btn ghost sm" onClick={onClose}>Ver la lista y el libro</button>
      </div>
      {alert}
      {s ? <CurStep key={`${g.cur}-${s.picks?.join() ?? ''}`} view={view} api={api} s={s} i={g.cur} /> : (
        <div className="ct-cur ct-now-end"><h2>Terminó la noche</h2><p>Avisá que abran los ojos.</p><button className="btn" onClick={quit}>Amanecer</button></div>
      )}
      <div className="ct-now-foot">
        {g.undo && <button className="btn ghost sm" onClick={() => send(api, { t: 'undo' })}>↶ Deshacer: {fmt(api, g.undo).replace(/\.$/, '')}</button>}
        {s && <button className="btn ghost sm" onClick={() => send(api, { t: 'skip', step: g.cur })}>Saltear este paso</button>}
      </div>
    </div>, document.body);
}

/** Todos los jugadores en botones grandes, siempre en el mismo lugar. Con el último toque que hace falta, sigue solo. */
function PickGrid({ view, n = 1, notSelf, nobody, onDone }: { view: View; n?: number; notSelf?: PlayerId | null; nobody?: boolean; onDone: (p: PlayerId[]) => void }) {
  const [sel, setSel] = useState<PlayerId[]>([]);
  // Recién abierta no toma toques: si no, un doble toque elige también por el personaje siguiente.
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 450); return () => clearTimeout(t); }, []);
  const rows = view.grim!.rows;
  const tap = (p: PlayerId) => {
    if (!ready) return;
    const next = sel.includes(p) ? sel.filter((x) => x !== p) : [...sel, p];
    if (next.length === n) { setReady(false); onDone(next); } else { fx.play('tap'); setSel(next); }
  };
  return (
    <div className="ct-grid" style={{ maxHeight: (Math.ceil(rows.length / 2) + (nobody ? 1 : 0)) * 98 }}>
      {rows.map((r) => <button key={r.pid} className={`${sel.includes(r.pid) ? 'on' : ''} ${r.alive ? '' : 'dead'}`} disabled={r.pid === notSelf} onClick={() => tap(r.pid)}>{!r.alive && <span aria-label="muerto">💀 </span>}{nameOf(r.pid)}<small className={evilK(CHARS[r.char].kind) ? 'evil' : ''}>{CHARS[r.char].icon} {CHARS[r.char].name}{r.drunkAs && ` (cree ${CHARS[r.drunkAs].name})`}</small></button>)}
      {nobody && <button className="wide" onClick={() => ready && onDone([])}>Nadie</button>}
    </div>
  );
}

function CurStep({ view, api, s, i }: P & { s: Step & { label: string }; i: number }) {
  const g = view.grim!;
  const sug = g.sug;
  const [edit, setEdit] = useState<Info | null>(null);
  const [other, setOther] = useState(false);
  const row = g.rows.find((r) => r.pid === s.pid);
  const sober = !row || !row.marks.includes('envenenado') && !row.drunkAs;
  const warn = !sober && <p className="ct-warn">☠ {row!.drunkAs ? 'Es el Borracho' : 'Está envenenado'}: no tiene poder.</p>;
  const head = s.pid && <><p className="ct-now-who">{s.picks ? '' : 'Despertá a '}<b>{nameOf(s.pid)}</b> · {s.label}</p>{warn}</>;

  if (s.key === 'esbirros' || s.key === 'demonio' || s.key === 'espia') {
    const minions = g.rows.filter((r) => CHARS[r.char].kind === 'esbirro').map((r) => r.pid);
    const demon = g.rows.find((r) => r.char === 'diablillo')?.pid ?? null;
    const shown: Info | null = s.key === 'esbirros' ? { k: 'minions', demon, minions } : s.key === 'demonio' ? { k: 'demon', minions, bluffs: g.bluffs } : null;
    const wake = s.key === 'esbirros' ? minions : s.key === 'demonio' ? [demon] : [s.pid];
    return (
      <div className="ct-cur"><p className="ct-now-who">Despertá a <b>{list(wake)}</b> · {s.key === 'esbirros' ? 'Esbirros' : s.key === 'demonio' ? 'Demonio' : s.label}</p>
        {shown ? <><Gesture info={shown} /><Go onClick={() => send(api, { t: 'info', step: i })}>Listo</Go><ShowChars chars={charsOf(shown)} /></>
          : <><p>Es el único que mira tu celu: mostrale el libro. Se abre en grande y solo para mirar.</p><ShowGrim view={view} onDone={() => send(api, { t: 'info', step: i })} /></>}
      </div>
    );
  }
  // Elige alguien y todavía no eligió.
  if (s.pick && !s.picks) {
    return (
      <div className="ct-cur">
        {head}
        <h2>{ASK[s.key]}</h2>
        <PickGrid view={view} n={s.pick} notSelf={s.notSelf ? s.pid : null} onDone={(picks) => send(api, { t: 'pick', step: i, picks })} />
      </div>
    );
  }
  // El Demonio eligió y pasó algo raro. Si no, ya se resolvió solo.
  if (s.key === 'diablillo' && sug?.kill) {
    const k = sug.kill;
    const kill = (victim: PlayerId | null) => send(api, { t: 'kill', step: i, victim, newImp: victim === s.pid ? k.newImp : null });
    if (other) return <div className="ct-cur">{head}<h2>¿Quién muere?</h2><PickGrid view={view} nobody onDone={(p) => kill(p[0] ?? null)} /></div>;
    return (
      <div className="ct-cur">
        {head}
        <h2>Eligió a {nameOf(s.picks![0])}</h2>
        <div className="ct-sug">{fmt(api, k.why)}</div>
        {k.newImp && <p>El nuevo Diablillo es <b>{nameOf(k.newImp)}</b>: despertalo y señalale el Diablillo en la hoja impresa.</p>}
        <Go onClick={() => kill(k.victim)}>{k.victim ? `Muere ${nameOf(k.victim)}` : 'No muere nadie'}</Go>
        <button className="btn ghost" onClick={() => setOther(true)}>Que muera otro</button>
      </div>
    );
  }
  const info = edit ?? sug?.info ?? null;
  if (!info) return <div className="ct-cur">{head}</div>;
  return (
    <div className="ct-cur">
      {head}
      {s.picks && <p>Eligió a {s.picks.map((p) => nameOf(p)).join(' y ')}.</p>}
      <Gesture info={info} />
      <p className="muted ct-c">{edit ? 'Info cambiada por vos.' : sug?.truthful ? 'Es la verdadera.' : 'Es una propuesta falsa.'}</p>
      <Go onClick={() => send(api, { t: 'info', step: i, info })}>Listo</Go>
      <ShowChars chars={charsOf(info)} />
      {sug?.hint && <p className="muted">{sug.hint}</p>}
      <InfoEditor view={view} api={api} info={info} onChange={setEdit} self={s.pid} />
    </div>
  );
}

/** Botón que cierra un paso. Recién aparecido no toma toques: si no, un doble toque cierra también el siguiente. */
function Go({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 450); return () => clearTimeout(t); }, []);
  return <button className="btn" onClick={() => ready && onClick()}>{children}</button>;
}

const list = (ps: (PlayerId | null)[]) => ps.map(nameOf).join(', ').replace(/, ([^,]*)$/, ' y $1');

/** Qué gesto hace el Narrador para dar la info, sin mostrar el celu. */
function Gesture({ info }: { info: Info }) {
  const big = (icon: string, t: ReactNode, sub?: ReactNode) => <div className="ct-gest"><span aria-hidden="true">{icon}</span><b>{t}</b>{sub && <p>{sub}</p>}</div>;
  const Ch = ({ c }: { c: CharId }) => <strong>{CHARS[c].icon} {CHARS[c].name}</strong>;
  switch (info.k) {
    case 'num': return big(info.n ? '🖐️' : '✊', info.n, info.n ? `Mostrale ${info.n} con los dedos.` : 'Mostrale el puño cerrado: cero.');
    case 'yesno': return info.yes ? big('👍', 'Sí', 'Asentí con la cabeza.') : big('👎', 'No', 'Negá con la cabeza.');
    case 'pair': return info.char === null ? big('✊', 'No hay ninguno', 'Mostrale el puño cerrado: cero.') : big('👉', list([info.a, info.b]), <>Señalale a los dos: uno es <Ch c={info.char} />.</>);
    case 'char': return big('👉', nameOf(info.pid), <>Es <Ch c={info.char} />.</>);
    case 'minions': return big('👉', nameOf(info.demon), 'Señalales quién es el Demonio. Que se miren también entre ellos.');
    case 'demon': return big('👉', info.minions.length ? list(info.minions) : 'Sin Esbirros', <>Señalale a sus Esbirros. Para mentir: {info.bluffs.map((c, i) => <span key={c}>{i > 0 && ', '}<Ch c={c} /></span>)}.</>);
    default: return <InfoText info={info} />;
  }
}
const charsOf = (i: Info): CharId[] => (i.k === 'pair' || i.k === 'char' ? (i.char ? [i.char] : []) : i.k === 'demon' ? i.bluffs : []);

/** Un personaje no se puede decir con gestos: se señala en la hoja impresa o, si no la tienen a mano, se muestra solo el dibujo. */
function ShowChars({ chars }: { chars: CharId[] }) {
  const [open, setOpen] = useState(false);
  if (!chars.length) return null;
  return (
    <>
      <p className="muted">{chars.length > 1 ? 'Los personajes se señalan' : 'El personaje se señala'} en la hoja impresa. Si no la tenés a mano:</p>
      <button className="btn ghost sm" onClick={() => setOpen(true)}>Mostrar solo {chars.length > 1 ? 'los dibujos' : 'el dibujo'}</button>
      {open && createPortal(
        <div className="ct-show" onClick={() => setOpen(false)}>
          {chars.map((c) => <div key={c} className="ct-show-ch"><div className="ct-show-tok">{CHARS[c].icon}</div><b>{CHARS[c].name}</b></div>)}
          <small>Tocá para cerrar</small>
        </div>, document.body)}
    </>
  );
}

/** Para el Espía: el libro en pantalla completa, sin nada que se pueda tocar. Un toque lo cierra. */
function ShowGrim({ view, onDone }: { view: View; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const g = view.grim!;
  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}>Mostrar el libro</button>
      {open && createPortal(
        <div className="ct-show ct-show-grim" onClick={() => { setOpen(false); onDone(); }}>
          <h2>El libro</h2>
          <Grimoire view={view} rows={g.rows} bluffs={g.bluffs} />
          <MarksKey rows={g.rows} />
          <small>Tocá cuando lo haya visto</small>
        </div>, document.body)}
    </>
  );
}

function InfoEditor({ view, info, onChange, self }: P & { info: Info; onChange: (i: Info) => void; self: PlayerId | null }) {
  const [open, setOpen] = useState(false);
  const others = view.seats.filter((p) => p !== self);
  if (!open) return <button className="ct-link" onClick={() => setOpen(true)}>Cambiar la info</button>;
  const sel = (val: string | null, set: (v: string) => void, opts: [string, string][]) => (
    <select value={val ?? ''} onChange={(e) => set(e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  );
  const pOpts = others.map((p): [string, string] => [p, nameOf(p)]);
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
      {info.k === 'char' && <>{nameOf(info.pid)} es {sel(info.char, (c) => onChange({ ...info, char: c as CharId }), cOpts)}</>}
    </div>
  );
}

const Alive = ({ view }: { view: View }) => <>{view.seats.filter((p) => view.alive[p]).length} vivos</>;

/** El día se habla en la mesa. Una sola pantalla: el libro a la vista (se puede tapar) y abajo, cerrar el día. */
function NarrDay({ view, api, onTap }: P & { onTap: (p: PlayerId) => void }) {
  const [act, setAct] = useState<'end' | 'shot' | null>(null);
  const [hide, setHide] = useState(false);
  const g = view.grim!;
  const d = view.dawn ?? [];
  const slayer = g.rows.find((r) => r.char === 'cazador' && r.alive && !r.marks.includes('ya disparó'));
  const votes = <><b className="ct-need">{view.need}</b>votos para ejecutar<small><Alive view={view} /></small></>;
  return (
    <>
      <section className="ct-dawn"><span aria-hidden="true">☀️</span><p>{d.length ? <>Anoche murió <b>{list(d)}</b></> : <>Anoche <b>no murió nadie</b></>}</p>{!hide && <button className="ct-link" onClick={() => setHide(true)}>Tapar el libro</button>}</section>
      {hide ? (
        <button className="ct-cover" onClick={() => setHide(false)}><span className="ct-cover-v">{votes}</span><u>Destapar el libro</u></button>
      ) : (
        <>
          <Grimoire view={view} rows={g.rows} onTap={onTap} center={votes} />
          <MarksKey rows={g.rows} />
          <p className="muted ct-c">Tocá a un jugador para ver su poder o corregir algo.</p>
        </>
      )}
      <div className="ct-bar">
        {slayer && !hide && <button className="btn ghost" onClick={() => setAct('shot')}>🏹 Dispara {nameOf(slayer.pid)}</button>}
        <button className="btn" onClick={() => setAct('end')}>Terminar el día</button>
      </div>
      {!hide && <Reminders view={view} />}
      {act === 'end' && <DayEnd view={view} api={api} onClose={() => setAct(null)} />}
      {act === 'shot' && slayer && <Shot view={view} api={api} by={slayer} onClose={() => setAct(null)} />}
    </>
  );
}

/** Lo que el Narrador tiene que tener presente mientras hablan. */
function Reminders({ view }: { view: View }) {
  const g = view.grim!;
  const row = (c: CharId) => g.rows.find((r) => r.char === c && r.alive);
  const v = row('virgen'), s = row('santo'), a = row('alcalde'), m = row('mayordomo');
  const master = g.rows.find((r) => r.marks.includes('amo'));
  const li = (r: GrimRow, t: ReactNode) => <li><span aria-hidden="true">{CHARS[r.char].icon}</span><p><b>{nameOf(r.pid)}, {CHARS[r.char].name}.</b> {t}{r.marks.includes('envenenado') && ' Hoy está envenenado: no funciona.'}</p></li>;
  return (
    <section className="ct-remind">
      <h3>Para tener en cuenta</h3>
      <ul>
        {v && !v.marks.includes('ya la nominaron') && li(v, 'La primera vez que la nominan, si el que nomina es Aldeano, ejecutan al que nominó y se termina el día.')}
        {s && li(s, 'Si lo ejecutan, gana el malo.')}
        {a && li(a, 'Si quedan 3 vivos y no ejecutan a nadie, gana el bueno.')}
        {m && master && li(m, <>Solo puede votar si vota {nameOf(master.pid)}.</>)}
        {g.rows.some((r) => !r.alive) && <li><span aria-hidden="true">🗳️</span><p><b>Muertos.</b> Les queda un solo voto para toda la partida. Cuando lo gasten, tocalos en el libro.</p></li>}
        <li><span aria-hidden="true">🔱</span><p><b>Para mentir,</b> el Demonio sabe que no están {g.bluffs.map((c) => CHARS[c].name).join(', ').replace(/, ([^,]*)$/, ' ni $1')}.</p></li>
      </ul>
    </section>
  );
}

/** El Cazador de verdad dispara (si otro lo farolea no pasa nada, y la app no se entera). */
function Shot({ view, api, by, onClose }: P & { by: GrimRow; onClose: () => void }) {
  const [at, setAt] = useState<PlayerId | null>(null);
  const t = view.grim!.rows.find((r) => r.pid === at);
  const real = !by.marks.includes('envenenado') && !!t?.alive;
  const shoot = (asDemon: boolean) => { send(api, { t: 'slay', by: by.pid, target: at!, asDemon }); onClose(); };
  return createPortal(
    <div className="ct-now">
      <div className="ct-now-bar"><span>Día {view.day}</span><button className="btn ghost sm" onClick={onClose}>Volver al día</button></div>
      <div className="ct-cur">
        <p className="ct-now-who"><b>{nameOf(by.pid)}</b> · Cazador</p>
        {!t ? <><h2>¿A quién le dispara?</h2><PickGrid view={view} notSelf={by.pid} onDone={(p) => setAt(p[0])} /></> : (
          <>
            <h2>Le dispara a {nameOf(at)}</h2>
            {real && t.char === 'recluso' ? (
              <><div className="ct-sug">Es el Recluso: puede contar como Demonio. Decidís vos.</div><Go onClick={() => shoot(false)}>No pasa nada</Go><button className="btn ghost" onClick={() => shoot(true)}>Muere {nameOf(at)}</button></>
            ) : real && t.char === 'diablillo' ? (
              <><div className="ct-sug">¡Es el Demonio! Muere en el acto.</div><Go onClick={() => shoot(false)}>Muere {nameOf(at)}</Go></>
            ) : (
              <><div className="ct-sug">No pasa nada.{by.marks.includes('envenenado') && ' El Cazador está envenenado.'}</div><Go onClick={() => shoot(false)}>Listo</Go></>
            )}
            <button className="ct-link" onClick={() => setAt(null)}>Me equivoqué de jugador</button>
          </>
        )}
      </div>
    </div>, document.body);
}

/** Un toque: a quién ejecutaron, y arranca la noche. Solo pregunta si con eso se termina la partida. */
function DayEnd({ view, api, onClose }: P & { onClose: () => void }) {
  const [last, setLast] = useState<{ pid: PlayerId | null } | null>(null);
  const ends = view.grim!.ends;
  const done = (pid: PlayerId | null) => { send(api, { t: 'endDay', pid }); onClose(); };
  return createPortal(
    <div className="ct-now">
      <div className="ct-now-bar"><span>Día {view.day}</span><button className="btn ghost sm" onClick={onClose}>Volver al día</button></div>
      {last ? (
        <div className="ct-cur">
          <h2>{last.pid ? `Ejecutaron a ${nameOf(last.pid)}` : 'No ejecutaron a nadie'}</h2>
          <div className="ct-sug">{ends[last.pid ?? '']}</div>
          <Go onClick={() => done(last.pid)}>Terminar la partida</Go>
          <button className="btn ghost" onClick={() => setLast(null)}>Me equivoqué</button>
        </div>
      ) : (
        <div className="ct-cur">
          <h2>¿A quién ejecutaron?</h2>
          <PickGrid view={view} nobody onDone={(p) => { const pid = p[0] ?? null; if (ends[pid ?? '']) setLast({ pid }); else done(pid); }} />
        </div>
      )}
    </div>, document.body);
}

// ---------- final ----------
function Final({ view, api }: P) {
  return (
    <>
      <section className="panel ct-final"><h2>{view.winner === 'bueno' ? 'Gana el bueno' : 'Gana el malo'}</h2><p>{fmt(api, view.why)}</p></section>
      <ul className="ct-reveal">{view.reveal?.map((r) => <li key={r.pid} className={`k-${CHARS[r.char].kind} ${r.alive ? '' : 'dead'}`}><Av p={r.pid} seats={view.seats} s={26} dim={!r.alive} /><b>{nameOf(r.pid)}</b><span>{CHARS[r.char].icon} {CHARS[r.char].name}{r.drunkAs ? ` (creía ser ${CHARS[r.drunkAs].name})` : ''}</span></li>)}</ul>
      <button className="btn" onClick={() => api.backToRoom()}>Volver a la sala</button>
    </>
  );
}
