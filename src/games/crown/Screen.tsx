// Pantallas de Heavy is the Crown (corren en cada celu con la vista de ese jugador).
import { useEffect, useMemo, useState } from 'react';
import { HoldButton } from '../../components/Hold';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { plural, ranks } from '../../lib/util';
import { Crown, SealIcon } from './art';
import { CARD, targetsOf, type CardDef, type Mode, type TargetSpec } from './cards';
import { Die, DiceShow, PeekModal, PlayFlash, useGoldDeltas } from './Fx';
import type { Action, StepView, View } from './logic';
import './crown.css';

type P = { view: View; api: GameApi };
const send = (api: GameApi, a: Action) => api.send(a);
const SEAL = { leal: 'Lealtad', cons: 'Conspiración' } as const;
const PHASE = { seals: 'Sellos', turns: 'Turnos', negotiation: 'Negociación', accuse: 'Acusación', cobro: 'Cobro' } as const;
const STATUS: Record<string, string> = { aislado: 'Aislado', desterrado: 'Desterrado', ojo: 'Bajo el Ojo del Rey', marea: 'Marea' };

/** Reemplaza {{id}} por el nombre del jugador. */
const fmt = (api: GameApi, text: string) => text.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));
const who = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));

/** Hora del anfitrión: los relojes de los celus pueden estar corridos. */
function useClock(hostNow: number) {
  const offset = useMemo(() => hostNow - Date.now(), [hostNow]);
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 500); return () => clearInterval(i); }, []);
  return t + offset;
}
function Countdown({ deadline, now }: { deadline: number; now: number }) {
  const s = Math.max(0, Math.ceil((deadline - now) / 1000));
  const m = Math.floor(s / 60);
  return <span className={`cd ${s <= 10 ? 'low' : ''}`}>{m ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s} s`}</span>;
}

export function Screen({ view, api }: P) {
  const now = useClock(view.now);
  if (view.done) return <Final view={view} api={api} />;
  const head = view.steps[0];
  return (
    <div className="crown">
      <Header view={view} api={api} now={now} />
      {head && head.mine && <Prompt step={head} api={api} now={now} />}
      {head && !head.mine && <Waiting step={head} api={api} now={now} />}
      {view.phase === 'seals' && <Seals view={view} api={api} now={now} />}
      {view.phase === 'negotiation' && <Negotiation view={view} api={api} now={now} />}
      {view.phase === 'accuse' && !head && <Accuse view={view} api={api} now={now} />}
      {view.phase === 'cobro' && <Cobro view={view} api={api} now={now} />}
      <Court view={view} api={api} />
      <Me view={view} api={api} />
      <Peeks view={view} api={api} />
      <Log view={view} api={api} />
      <HostTools view={view} api={api} />
      <PlayFlash view={view} api={api} />
      <DiceShow view={view} api={api} />
      <PeekModal view={view} api={api} />
    </div>
  );
}

// ---------- cabecera ----------
function Header({ view, api, now }: P & { now: number }) {
  const mine = view.cur === api.me;
  return (
    <>
      <div className="g-top">
        <span className="pill">Ronda {view.round} de {view.rounds}</span>
        <span className="pill">{PHASE[view.phase]} {view.phase === 'turns' ? (view.dir === 1 ? '↻' : '↺') : null}</span>
        <span className="pesc-tag"><Crown s={22} /> <b>{who(api, view.king)}</b></span>
      </div>
      {view.phase === 'turns' && view.cur && (
        <div className={`turnbar ${mine ? 'mine' : ''}`}>
          {mine ? <><b>Es tu turno.</b> Te {plural(view.playsLeft, 'queda', 'quedan')} {view.playsLeft} {plural(view.playsLeft, 'jugada')}: jugá o descartá cartas de tu mano.</>
            : <>Juega <b>{api.name(view.cur)}</b> ({view.playsLeft} {plural(view.playsLeft, 'jugada')}).</>}
        </div>
      )}
      {['seals', 'negotiation', 'accuse', 'cobro'].includes(view.phase) && !view.steps.length && (
        <p className="hint" style={{ marginTop: 0 }}>Tiempo: <Countdown deadline={view.deadline} now={now} /></p>
      )}
    </>
  );
}

// ---------- preguntas ----------
function Prompt({ step, api, now }: { step: StepView; api: GameApi; now: number }) {
  const [sel, setSel] = useState<string[]>([]);
  const multi = step.kind === 'discardDown';
  if (step.cards) {
    return (
      <section className="prompt">
        <div className="prompt-h"><h3>{step.title}</h3><Countdown deadline={step.deadline} now={now} /></div>
        <p>{fmt(api, step.text)}</p>
        <div className="cards mini">
          {step.cards.map((c) => (
            <CardFace key={c.uid} id={c.id} small selected={sel.includes(c.uid)}
              onClick={() => setSel(multi ? (sel.includes(c.uid) ? sel.filter((u) => u !== c.uid) : sel.length < step.need ? [...sel, c.uid] : sel) : [c.uid])} />
          ))}
        </div>
        <button className="btn" disabled={sel.length !== step.need} onClick={() => send(api, { t: 'answer', step: step.id, v: sel.join(',') })}>
          {multi ? `Descartar ${sel.length}/${step.need}` : 'Elegir esta'}
        </button>
      </section>
    );
  }
  if (step.kind === 'roll') {
    return (
      <section className="prompt roll">
        <div className="prompt-h"><h3>{step.title}</h3><Countdown deadline={step.deadline} now={now} /></div>
        <p>{fmt(api, step.text)}</p>
        <button className="rollbtn" onClick={() => send(api, { t: 'answer', step: step.id, v: 'roll' })} aria-label="Tirar el dado">
          <Die value={5} s={96} />
          <span>Tocá para tirar el dado</span>
        </button>
      </section>
    );
  }
  return (
    <section className="prompt">
      <div className="prompt-h"><h3>{step.title}</h3><Countdown deadline={step.deadline} now={now} /></div>
      <p>{fmt(api, step.text)}</p>
      <div className="opts">
        {step.options.map((o) => <button key={o.k} className="btn" onClick={() => send(api, { t: 'answer', step: step.id, v: o.k })}>{fmt(api, o.label)}</button>)}
      </div>
    </section>
  );
}

function Waiting({ step, api, now }: { step: StepView; api: GameApi; now: number }) {
  const names = step.who.map((p) => who(api, p)).join(', ');
  return (
    <section className="waiting">
      <div className="prompt-h"><b>{step.title}</b><Countdown deadline={step.deadline} now={now} /></div>
      <p className="sub">{step.answered ? 'Ya respondiste. ' : ''}Esperando a {names}.</p>
      {step.answers && Object.keys(step.answers).length > 0 && (
        <ul className="answers">
          {Object.entries(step.answers).map(([p, v]) => <li key={p}><b>{who(api, p)}</b>: {fmt(api, step.kind === 'roll' ? `sacó ${v}` : step.kind === 'chivo' ? `{{${v}}}` : v === 'si' ? 'sí' : v === 'no' ? 'no' : v === 'rey' ? 'del lado del rey' : v === 'traidor' ? 'del lado del traidor' : v === 'pass' ? 'paso' : v)}</li>)}
        </ul>
      )}
    </section>
  );
}

// ---------- fases ----------
function Seals({ view, api, now }: P & { now: number }) {
  const nobles = view.players.filter((p) => !p.king);
  const done = nobles.filter((p) => p.sealed).length;
  if (!view.me.isNoble) {
    return <section className="panel"><h3>Los nobles eligen su sello</h3><p className="sub">En secreto: Lealtad o Conspiración. Van {done} de {nobles.length}.</p></section>;
  }
  return (
    <section className="panel seals">
      <h3>Elegí tu sello para esta ronda</h3>
      <p className="sub">Nadie lo ve. Si la corona se sostiene, ganan los Leales (+150); si cae, los Conspiradores (+250). Los que pierden, −100.</p>
      <div className="row">
        <button className={`sealbtn ${view.me.seal === 'leal' ? 'on' : ''}`} onClick={() => send(api, { t: 'seal', v: 'leal' })}><SealIcon seal="leal" s={64} /><b>Lealtad</b></button>
        <button className={`sealbtn ${view.me.seal === 'cons' ? 'on' : ''}`} onClick={() => send(api, { t: 'seal', v: 'cons' })}><SealIcon seal="cons" s={64} /><b>Conspiración</b></button>
      </div>
      <p className="hint">Van {done} de {nobles.length}. <Countdown deadline={view.deadline} now={now} /> (si no elegís, queda Lealtad)</p>
    </section>
  );
}

function Negotiation({ view, api, now }: P & { now: number }) {
  const [to, setTo] = useState<PlayerId>('');
  const [amt, setAmt] = useState(100);
  const [tradeTo, setTradeTo] = useState<PlayerId>('');
  const [mine, setMine] = useState<string[]>([]);
  const [accepting, setAccepting] = useState<{ id: number; n: number } | null>(null);
  const others = view.players.filter((p) => p.id !== api.me);
  const nobles = others.filter((p) => !p.king);
  const ready = view.players.find((p) => p.id === api.me)?.ready;
  const incoming = view.offers.filter((o) => o.to === api.me);
  const outgoing = view.offers.filter((o) => o.from === api.me);
  const maxGive = Math.min(view.me.givenLeft, view.me.gold);
  const amounts = [50, 100, 150, 200, 250, 300, 350, 400].filter((x) => x <= maxGive);
  const give = amounts.includes(amt) ? amt : amounts.at(-1) ?? 0;
  return (
    <section className="panel nego">
      <div className="prompt-h"><h3>Negociación</h3><Countdown deadline={view.deadline} now={now} /></div>
      <p className="sub">Prometan lo que quieran: nada obliga a cumplir. Cada uno puede dar hasta 400 de oro.</p>

      <h4>Pasar oro <span className="tag">te quedan {view.me.givenLeft}</span></h4>
      <div className="row">
        <select value={to} onChange={(e) => setTo(e.target.value)} aria-label="A quién">
          <option value="">¿A quién?</option>
          {others.map((p) => <option key={p.id} value={p.id}>{api.name(p.id)}{p.king ? ' (rey)' : ''}</option>)}
        </select>
        <select value={give} onChange={(e) => setAmt(Number(e.target.value))} aria-label="Cuánto">
          {amounts.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>
      <button className="btn gold small" disabled={!to || give <= 0} onClick={() => send(api, { t: 'give', to, amt: give })}>{give > 0 ? `Dar ${give}` : 'No podés dar más'}</button>

      {view.me.isNoble && (
        <>
          <h4>Cambiar cartas <span className="tag">parejo: das tantas como recibís</span></h4>
          <select value={tradeTo} onChange={(e) => setTradeTo(e.target.value)} aria-label="Con quién">
            <option value="">¿Con qué noble?</option>
            {nobles.map((p) => <option key={p.id} value={p.id}>{api.name(p.id)}</option>)}
          </select>
          <p className="hint">Tocá en tu mano (abajo) las cartas que ofrecés: {mine.length} elegidas.</p>
          <CardPicker view={view} sel={mine} setSel={setMine} />
          <button className="btn small" disabled={!tradeTo || !mine.length} onClick={() => { send(api, { t: 'offer', to: tradeTo, uids: mine }); setMine([]); }}>Ofrecer {mine.length} {plural(mine.length, 'carta')}</button>
          {outgoing.map((o) => (
            <div key={o.id} className="offer"><span>Le ofreciste {o.uids.length} a <b>{api.name(o.to)}</b>.</span><button className="btn ghost small" onClick={() => send(api, { t: 'reject', offer: o.id })}>Retirar</button></div>
          ))}
          {incoming.map((o) => (
            <div key={o.id} className="offer in">
              <p><b>{api.name(o.from)}</b> te ofrece {o.uids.length} {plural(o.uids.length, 'carta')}:</p>
              <div className="cards mini">{(o.cards ?? []).map((id, i) => <CardFace key={i} id={id} small />)}</div>
              {accepting?.id === o.id ? (
                <>
                  <p className="hint">Elegí {o.uids.length} de tus cartas para dar a cambio.</p>
                  <CardPicker view={view} sel={mine} setSel={setMine} max={o.uids.length} />
                  <button className="btn small" disabled={mine.length !== o.uids.length} onClick={() => { send(api, { t: 'accept', offer: o.id, uids: mine }); setMine([]); setAccepting(null); }}>Cambiar</button>
                </>
              ) : (
                <div className="row">
                  <button className="btn small" onClick={() => { setMine([]); setAccepting({ id: o.id, n: o.uids.length }); }}>Aceptar</button>
                  <button className="btn ghost small" onClick={() => send(api, { t: 'reject', offer: o.id })}>Rechazar</button>
                </div>
              )}
            </div>
          ))}
        </>
      )}
      <button className={`btn ${ready ? 'ghost' : ''}`} style={{ marginTop: 14 }} onClick={() => send(api, { t: 'ready', v: !ready })}>{ready ? 'Ya no estoy listo' : 'Listo'}</button>
      <p className="hint">Listos: {view.players.filter((p) => p.ready).length} de {view.players.length}</p>
    </section>
  );
}

function CardPicker({ view, sel, setSel, max }: { view: View; sel: string[]; setSel: (s: string[]) => void; max?: number }) {
  return (
    <div className="cards mini">
      {view.me.hand.map((c) => (
        <CardFace key={c.uid} id={c.id} small selected={sel.includes(c.uid)}
          onClick={() => setSel(sel.includes(c.uid) ? sel.filter((u) => u !== c.uid) : max && sel.length >= max ? sel : [...sel, c.uid])} />
      ))}
    </div>
  );
}

function Accuse({ view, api, now }: P & { now: number }) {
  const [pick, setPick] = useState<PlayerId>('');
  if (view.king !== api.me) return <section className="panel"><h3>¿El rey acusa a alguien?</h3><p className="sub">Si acierta un Conspirador, le saca 200 y ese noble no cobra. Si acusa a un Leal, le paga 200.</p></section>;
  const nobles = view.players.filter((p) => !p.king && p.sealed);
  return (
    <section className="panel">
      <div className="prompt-h"><h3>¿Acusás a alguien?</h3><Countdown deadline={view.deadline} now={now} /></div>
      <p className="sub">Si es Conspirador, te paga 200 y no cobra esta ronda. Si es Leal, le pagás 200 por la ofensa.</p>
      <div className="opts">
        {nobles.map((p) => <button key={p.id} className={`btn ${pick === p.id ? 'red' : 'ghost'}`} onClick={() => setPick(p.id)}>{api.name(p.id)}</button>)}
      </div>
      <button className="btn red" disabled={!pick} onClick={() => send(api, { t: 'accuse', target: pick })}>{pick ? `Acusar a ${api.name(pick)}` : 'Elegí a quién'}</button>
      <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => send(api, { t: 'accuse', target: null })}>No acusar a nadie</button>
    </section>
  );
}

function Cobro({ view, api, now }: P & { now: number }) {
  const c = view.cobro; if (!c) return null;
  const canGo = api.me === view.king || api.isHost;
  return (
    <section className={`panel cobro ${c.fell ? 'fell' : ''}`}>
      <h3>{c.fell ? 'La corona cayó' : 'La corona se sostuvo'}</h3>
      <p className="sub">{c.fell ? 'Ganan los Conspiradores.' : 'Ganan los Leales.'}</p>
      {c.accused && <p className="accused">⚖️ El rey acusó a <b>{who(api, c.accused.pid)}</b>: su sello mostró {SEAL[c.accused.shown]}.</p>}
      <ul className="seals-list">
        {c.lines.map((l) => (
          <li key={l.pid}><SealIcon seal={l.seal} s={30} /><b>{who(api, l.pid)}</b><span className="sub">{l.seal ? SEAL[l.seal] : 'sin sello'}</span><span className={`delta ${l.delta < 0 ? 'neg' : ''}`}>{l.delta > 0 ? '+' : ''}{l.delta}</span></li>
        ))}
      </ul>
      {c.notes.map((n, i) => <p key={i} className="hint">{fmt(api, n)}</p>)}
      {canGo ? <button className="btn" onClick={() => send(api, { t: 'continue' })}>{view.round >= view.rounds ? 'Ver el final' : 'Siguiente ronda'}</button>
        : <p className="hint">Sigue en <Countdown deadline={view.deadline} now={now} />, o cuando el rey toque "Siguiente".</p>}
    </section>
  );
}

// ---------- la corte ----------
function Court({ view, api }: P) {
  const deltas = useGoldDeltas(view);
  return (
    <section className="court">
      <h3 className="sec">La corte</h3>
      <ul className="court-list">
        {view.players.map((p) => (
          <li key={p.id} className={`${p.king ? 'king' : ''} ${view.cur === p.id ? 'cur' : ''} ${p.id === api.me ? 'me' : ''}`}>
            <span className="who">{p.king && <Crown s={20} />}<b>{who(api, p.id)}</b>
              {view.phase === 'seals' && !p.king && <span className="tag">{p.sealed ? 'eligió' : 'eligiendo…'}</span>}
              {view.phase === 'negotiation' && p.ready && <span className="tag">listo</span>}
            </span>
            <span className="gold">
              {deltas[p.id] ? <span key={`${p.id}-${p.gold}`} className={`gdelta ${deltas[p.id] < 0 ? 'neg' : ''}`}>{deltas[p.id] > 0 ? '+' : ''}{deltas[p.id]}</span> : null}
              {p.gold}
            </span>
            {(p.knights.length > 0 || p.status.length > 0) && (
              <span className="chips">
                {p.knights.map((k) => <span key={k.uid} className="chip-s knight">🛡️ caballero{k.by !== p.id ? ` (de ${who(api, k.by)})` : ''}</span>)}
                {p.status.map((s, i) => <span key={i} className="chip-s">{STATUS[s] ?? s}</span>)}
              </span>
            )}
          </li>
        ))}
      </ul>
      {(view.feuds.length > 0 || view.debts.length > 0 || view.bets.length > 0 || view.marks.length > 0 || view.flags.llamado || view.flags.edicto) && (
        <div className="table-items">
          <h4>Sobre la mesa</h4>
          {view.flags.edicto && <p>📜 Edicto de Lealtad: si la corona se sostiene, los Leales cobran 250.</p>}
          {view.flags.llamado && <p>📯 Llamado a las Armas: si la corona cae, los Conspiradores cobran 400.</p>}
          {view.feuds.map((f, i) => (
            <p key={'f' + i}>Mala Sangre de {who(api, f.owner)}: {who(api, f.a)} y {who(api, f.b)}.
              {(f.a === api.me || f.b === api.me) && <button className="btn ghost small inline" onClick={() => send(api, { t: 'feudPay', i })}>Pagar 200 y terminarla</button>}</p>
          ))}
          {view.debts.map((d, i) => (
            <p key={'d' + i}>{who(api, d.debtor)} le debe 100 por ronda a {who(api, d.creditor)}.
              {d.creditor !== api.me && <button className="btn ghost small inline" onClick={() => send(api, { t: 'freeDebt', i })}>Liberar (pagar 200)</button>}</p>
          ))}
          {view.bets.map((b, i) => <p key={'b' + i}>{CARD[b.kind].name} de {who(api, b.owner)}: apuesta por {who(api, b.who)} (vence en la ronda {b.round}).</p>)}
          {view.marks.map((m, i) => <p key={'m' + i}>{m.kind === 'canLeal' ? 'Can Leal' : 'Castigo Ejemplar'} sobre {who(api, m.pid)}: se resuelve en el cobro.</p>)}
        </div>
      )}
    </section>
  );
}

// ---------- mi lugar ----------
function Me({ view, api }: P) {
  const [open, setOpen] = useState<string | null>(null);
  const card = view.me.hand.find((c) => c.uid === open);
  return (
    <section className="me-area">
      <div className="me-top">
        <div><span className="eyebrow">Tu oro</span><div className="me-gold">{view.me.gold}</div></div>
        {view.me.isNoble && view.me.seal && (
          <HoldButton className="sealhold" reveal={<div><SealIcon seal={view.me.seal} s={180} /><h2 className="secret-t">{SEAL[view.me.seal]}</h2><p className="ov-hint">Soltá para esconderlo</p></div>}>
            <SealIcon seal={null} s={44} /><span>Mantené para ver tu sello</span>
          </HoldButton>
        )}
      </div>
      <h3 className="sec">Tu mano <span className="count">{view.me.hand.length}</span></h3>
      <div className="cards">
        {view.me.hand.map((c) => <CardFace key={c.uid} id={c.id} onClick={() => setOpen(c.uid === open ? null : c.uid)} selected={c.uid === open} dim={!!c.why && !CARD[c.id].knight} />)}
      </div>
      {card && <CardActions key={card.uid} uid={card.uid} id={card.id} why={card.why} view={view} api={api} close={() => setOpen(null)} />}
    </section>
  );
}

/** Lo que se puede hacer con una carta de la mano. */
function CardActions({ uid, id, why, view, api, close }: { uid: string; id: string; why: string | null; view: View; api: GameApi; close: () => void }) {
  const def = CARD[id];
  const isKing = view.king === api.me;
  const myTurn = view.phase === 'turns' && view.cur === api.me && view.playsLeft > 0 && !view.steps.length;
  const anyPhase = ['turns', 'negotiation', 'accuse'].includes(view.phase);
  const [mode, setMode] = useState<Mode | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [placing, setPlacing] = useState(false);
  const specs = def.modes ? (mode ? targetsOf(def, mode.k) : null) : targetsOf(def);
  const nextSpec = specs && chosen.length < specs.length ? specs[chosen.length] : null;
  const doPlay = (targets: string[]) => { send(api, { t: 'play', uid, mode: mode?.k, targets }); close(); };

  return (
    <div className="card-actions">
      <CardFace id={id} big />
      {why && !def.knight && <p className="hint">{why}</p>}
      {myTurn && !why && !def.anytime && !def.reaction && !def.knight && (
        <>
          {def.modes && !mode && <div className="opts">{def.modes.map((m) => <button key={m.k} className="btn" onClick={() => { setMode(m); setChosen([]); if (!(m.targets ?? []).length) { send(api, { t: 'play', uid, mode: m.k, targets: [] }); close(); } }}>{m.label}</button>)}</div>}
          {specs && nextSpec && <TargetPicker spec={nextSpec} specs={specs} chosen={chosen} view={view} api={api} onPick={(x) => { const c = [...chosen, x]; if (c.length === specs.length) doPlay(c); else setChosen(c); }} />}
          {specs && !specs.length && <button className="btn" onClick={() => doPlay([])}>Jugar {def.name}</button>}
        </>
      )}
      {def.anytime && view.me.seal && anyPhase && <button className="btn" onClick={() => { send(api, { t: 'anytime', uid }); close(); }}>Usar ahora</button>}
      {id !== 'bombaReal' && ((isKing && anyPhase) || (!isKing && myTurn)) && (
        placing && isKing
          ? <TargetPicker spec={{ kind: 'player', label: '¿Delante de quién?' }} specs={[]} chosen={[]} view={view} api={api} includeMe onPick={(x) => { send(api, { t: 'knight', uid, on: x }); close(); }} />
          : <button className="btn ghost small" onClick={() => { if (isKing) setPlacing(true); else { send(api, { t: 'knight', uid, on: api.me }); close(); } }}>
              Poner boca abajo como caballero{def.knight ? '' : ' (farol)'}{isKing ? '' : ' · cuenta como jugada'}
            </button>
      )}
      {myTurn && <button className="btn ghost small" onClick={() => { send(api, { t: 'discard', uid }); close(); }}>Descartar (gasta una jugada)</button>}
      <button className="btn ghost small" onClick={close}>Cerrar</button>
    </div>
  );
}

function TargetPicker({ spec, specs, chosen, view, api, onPick, includeMe }: { spec: TargetSpec; specs: TargetSpec[]; chosen: string[]; view: View; api: GameApi; onPick: (x: string) => void; includeMe?: boolean }) {
  const nobles = view.players.filter((p) => !p.king).map((p) => p.id);
  let list: { k: string; label: string }[];
  if (spec.kind === 'knight') list = view.players.flatMap((p) => p.knights.map((k) => ({ k: k.uid, label: `Caballero delante de ${who(api, p.id)}` })));
  else {
    const ids = spec.kind === 'noble' ? nobles.filter((x) => x !== api.me) : spec.kind === 'nobleAny' ? nobles : view.players.map((p) => p.id).filter((x) => includeMe || x !== api.me);
    const before = specs.slice(0, chosen.length).map((s, i) => (s.kind === spec.kind ? chosen[i] : null));
    list = ids.filter((x) => !before.includes(x)).map((x) => ({ k: x, label: who(api, x) + (x === view.king ? ' (rey)' : '') }));
  }
  return (
    <div className="picker">
      <p><b>{spec.label}</b></p>
      <div className="opts">{list.map((o) => <button key={o.k} className="btn ghost" onClick={() => onPick(o.k)}>{o.label}</button>)}</div>
    </div>
  );
}

export function CardFace({ id, small, big, selected, dim, onClick }: { id: string; small?: boolean; big?: boolean; selected?: boolean; dim?: boolean; onClick?: () => void }) {
  const def: CardDef | undefined = CARD[id];
  if (!def) return <div className="ccard">?</div>;
  const tags = [def.reaction && 'reacción', def.anytime && 'cualquier momento', def.knight && 'caballero', def.rounds && `ronda ${def.rounds.join('-')}`].filter(Boolean) as string[];
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`ccard ${def.deck} ${small ? 'small' : ''} ${big ? 'big' : ''} ${selected ? 'sel' : ''} ${dim ? 'dim' : ''}`} onClick={onClick}>
      <span className="cn">{def.name}</span>
      {!small && <span className="ct">{def.text}</span>}
      {tags.length > 0 && !small && <span className="ctags">{tags.map((t) => <i key={t}>{t}</i>)}</span>}
    </Tag>
  );
}

// ---------- información ----------
function Peeks({ view, api }: P) {
  if (!view.peeks.length) return null;
  return (
    <section className="panel peeks">
      <h3>Lo que viste en secreto</h3>
      {view.peeks.slice().reverse().slice(0, 3).map((pk) => (
        <div key={pk.n} className="peek">
          <b>{fmt(api, pk.title)}</b>
          {pk.lines.map((l, i) => <p key={i}>{fmt(api, l)}</p>)}
          {pk.cards && <div className="cards mini">{pk.cards.map((id, i) => <CardFace key={i} id={id} small />)}</div>}
        </div>
      ))}
    </section>
  );
}

function Log({ view, api }: P) {
  return (
    <section className="clog">
      <h3 className="sec">Lo que pasó</h3>
      <ul>{view.log.slice().reverse().map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul>
    </section>
  );
}

function HostTools({ view, api }: P) {
  if (!api.isHost) return null;
  return (
    <div className="actions">
      {view.phase === 'turns' && view.cur && view.cur !== api.me && <button className="btn ghost small" onClick={() => { if (confirm('¿Saltear el turno de este jugador?')) send(api, { t: 'skipTurn' }); }}>Saltear el turno de {api.name(view.cur)}</button>}
      {api.debug && <button className="btn ghost small" onClick={() => send(api, { t: 'skipPhase' })}>Prueba: adelantar el reloj</button>}
    </div>
  );
}

// ---------- final ----------
function Final({ view, api }: P) {
  const res = view.final ?? []; const rk = ranks(res);
  const night = api.night ?? {};
  return (
    <div className="crown">
      <div className="final">
        <div className="art crown-final"><Crown s={120} /></div>
        <h2>{view.king === api.me ? '¡La corona es tuya!' : `¡${api.name(view.king)} se queda con la corona!`}</h2>
        <p>Con {view.players.find((p) => p.id === view.king)?.gold ?? 0} de oro. Pesada, pero suya.</p>
      </div>
      <ol className="rank">
        {res.map((r, i) => (
          <li key={r.id} className={r.id === view.king ? 'first' : ''}>
            <span className="pos">{rk[i]}</span><span className="nm">{who(api, r.id)}</span>
            {night[r.id] ? <span className="nb">+{night[r.id]} noche</span> : null}
            <span className="sc">{r.score}</span>
          </li>
        ))}
      </ol>
      <div className="actions">
        {api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}
      </div>
      <Log view={view} api={api} />
    </div>
  );
}

// ---------- sonido y vibración ----------
export function feedback(prev: View, v: View, api: GameApi) {
  const myPromptNow = v.steps[0]?.mine && v.steps[0].id !== (prev.steps[0]?.mine ? prev.steps[0].id : -1);
  if (myPromptNow) fx.vib([30, 40, 30]);
  if (v.ev.n === prev.ev.n) return;
  // Los sonidos para todos suenan solo en el celu del anfitrión, para no armar un coro.
  if (v.ev.type === 'crown') { fx.vib([40, 60, 40]); if (api.isHost) fx.play('chime'); }
  else if (v.ev.type === 'turn' && v.ev.who === api.me) { fx.vib(40); fx.play('bubble'); }
  else if (v.ev.type === 'round' || v.ev.type === 'cobro' || v.ev.type === 'negotiation') fx.vib(25);
  else if (v.ev.type === 'done') { fx.vib([30, 60, 30, 60, 80]); if (api.isHost) fx.play('chime'); }
}
