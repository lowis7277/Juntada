// Pantallas de Hilt como una mesa: vos abajo, los demás alrededor en el orden en que están sentados
// (sentido horario), la ficha en juego en el centro y tu mano fija al pie. Cada celu ve solo su mano.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GameApi, PlayerId } from '../../core/types';
import type { SoundName } from '../../lib/fx';
import { Peek } from '../../components/Peek';
import { Tutorial, useTutorial } from '../../components/Tutorial';
import { fx } from '../../lib/fx';
import { Back, CardFace, CardInfo, Chip, FateIcon, KIND_HINT, KIND_NAME } from './art';
import { COLOR_NAME, COLORS, chipTotal, isForce, kindOf, leader, preview, type Action, type CardId, type Color, type Table, type View } from './logic';
import { TUTORIAL } from './tutorial';
import './hilt.css';

type P = { view: View; api: GameApi };
/** Omit que respeta cada variante de la unión. */
type Send = Action extends infer A ? (A extends unknown ? Omit<A, 'ti'> : never) : never;
const send = (api: GameApi, view: View, a: Send) => api.send({ ...a, ti: view.ti });
const fmt = (api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));
const nameOf = (api: GameApi, id: PlayerId) => (id === api.me ? 'Vos' : api.name(id));
/** Para el medio de una frase: "vos" o el nombre tal cual. */
const who = (api: GameApi, id: PlayerId) => (id === api.me ? 'vos' : api.name(id));

const HAND_ORDER = ['legend', '10', '6', '5', '4', '3', '2', '1', 'fury', 'winter', 'bait', 'crows', 'doves'];
const byHand = (a: CardId, b: CardId) => HAND_ORDER.indexOf(kindOf(a)) - HAND_ORDER.indexOf(kindOf(b)) || a.localeCompare(b);
const cardName = (id: CardId) => (isForce(id) ? `el ${kindOf(id)}` : KIND_NAME[kindOf(id)]);
/** Qué hace la carta, corto. Las de fuerza dicen cuánto suman en esta batalla (Winter y tu Fury las cambian). */
function shortOf(v: View, me: PlayerId, id: CardId): string {
  if (!isForce(id)) return KIND_HINT[kindOf(id)].replace(/^./, (c) => c.toLowerCase());
  const b = v.battle;
  const fury = !!b?.rows[me]?.some((c) => kindOf(c) === 'fury');
  const n = (b?.winter ? 1 : Number(kindOf(id))) * (fury ? 2 : 1);
  const why = [b?.winter && 'hay Winter', fury && 'con tu Fury'].filter(Boolean).join(' y ');
  return `suma ${n}${why ? ` (${why})` : ''}`;
}

const tableOf = (v: View): Table | null => (v.battle ? { seats: v.seats, favor: v.favor, rows: v.battle.rows, winter: v.battle.winter } : null);

/** Ángulos (en grados, 180 = izquierda, 270 = arriba, 360 = derecha) de los demás, según cuántos son. */
const ANGLES: Record<number, number[]> = { 1: [270], 2: [215, 325], 3: [195, 270, 345], 4: [185, 240, 300, 355], 5: [180, 222, 270, 318, 360] };

/** Cuánto se corre cada carta para que entren todas en `avail` px (encimadas si hace falta). */
const fanStep = (n: number, w: number, avail: number, gap = 6) => (n <= 1 ? 0 : Math.min(w + gap, (avail - w) / (n - 1)));

function useWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const f = () => setW(window.innerWidth);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return w;
}

/** Lo que vale una carta de fuerza en esta batalla, en la fila de `owner`. */
function nowOf(v: View, id: CardId, owner?: PlayerId): string | null {
  const b = v.battle;
  if (!b || !isForce(id)) return null;
  let n = b.winter ? 1 : Number(kindOf(id));
  const fury = owner ? b.rows[owner]?.some((c) => kindOf(c) === 'fury') : false;
  if (fury) n *= 2;
  const why = [b.winter && 'hay Winter', fury && 'con Fury'].filter(Boolean).join(' y ');
  return `En esta batalla suma ${n}${why ? ` (${why})` : ''}.`;
}

/** Qué pasaría si jugás `card` ahora. */
function previewText(v: View, api: GameApi, card: CardId, take?: CardId): string | null {
  const t = tableOf(v);
  if (!t || v.phase !== 'battle') return null;
  const k = kindOf(card);
  if (k === 'doves') return 'La misma ficha se juega en la próxima batalla.';
  if (k === 'bait' && !take) {
    if (v.can.take.length !== 1) return 'Después elegís cuál vuelve.';
    take = v.can.take[0];
  }
  const me = api.me;
  const p = preview(t, me, card, take);
  const before = v.battle!.totals[me];
  const after = p.totals[me];
  const L = p.leader!;
  const res = L === me
    ? (p.ends ? 'ganás la batalla' : leader(t) === me ? 'seguís ganando' : 'pasás a ganar')
    : `${p.ends ? 'gana' : 'va ganando'} ${api.name(L)} con ${p.totals[L]}`;
  if (k === 'crows') return `Si la jugás, ${res}.`;
  return `Vos: ${before} → ${after}, ${res}.`;
}

/** Por qué no podés jugar esa carta ahora (null si podés). */
function whyNot(v: View, me: PlayerId, card: CardId): string | null {
  const b = v.battle;
  if (v.phase === 'pick') return 'La batalla todavía no empezó.';
  if (v.phase !== 'battle' || !b) return 'La batalla terminó.';
  if (b.passed[me]) return 'Ya pasaste en esta batalla.';
  if (b.turn !== me) return 'Esperá tu turno.';
  if (v.can.play.includes(card)) return null;
  const k = kindOf(card);
  if (k === 'fury') return 'Ya jugaste una Fury en esta batalla.';
  if (k === 'winter') return 'Ya hay un Winter en la mesa.';
  if (k === 'bait') return 'Necesitás una carta de fuerza en tu fila.';
  return 'No se puede jugar ahora.';
}

export function Screen({ view, api }: P) {
  const [seat, setSeat] = useState<PlayerId | null>(null);
  const [tuto, openTuto, closeTuto] = useTutorial('hilt');
  const myTurn = view.phase === 'battle' && view.battle?.turn === api.me;
  const passedBy = useOvertaken(view, api.me);
  if (view.done) return <div className="hilt"><Final view={view} api={api} /><Log view={view} api={api} /></div>;
  return (
    <div className="hilt">
      <Top view={view} api={api} onHelp={openTuto} />
      <Status view={view} api={api} passedBy={passedBy} />
      <TableView view={view} api={api} onSeat={setSeat} hit={!!passedBy} />
      <Log view={view} api={api} />
      <div className="h-dock-space" />
      <Dock view={view} api={api} />
      <Flash view={view} api={api} />
      {seat &&<SeatSheet view={view} api={api} p={seat} onClose={() => setSeat(null)} />}
      {tuto && <Tutorial steps={TUTORIAL} onClose={closeTuto} note={myTurn ? 'Te toca jugar: cerrá el tutorial cuando quieras.' : view.can.pick.length ? 'Tenés que elegir la ficha: cerrá el tutorial cuando quieras.' : null} />}
    </div>
  );
}

function Top({ view, onHelp }: P & { onHelp: () => void }) {
  return (
    <section className="h-top">
      <span className="pill">Ronda {view.round} · Batalla {Math.max(1, view.battleNo)}</span>
      <span className="h-supply" title="Fichas que quedan en la reserva">
        {COLORS.map((c) => <Chip key={c} color={c} n={view.supply[c]} size={14} />)}
      </span>
      <button type="button" className="h-help" onClick={onHelp} aria-label="Cómo se juega">?</button>
    </section>
  );
}

/** Quién te acaba de pasar en fuerza (durante unos segundos), o null. */
function useOvertaken(v: View, me: PlayerId): PlayerId | null {
  const t = tableOf(v);
  const L = t && v.phase === 'battle' ? leader(t) : null;
  const prev = useRef(L);
  const [by, setBy] = useState<PlayerId | null>(null);
  useEffect(() => {
    const was = prev.current;
    prev.current = L;
    if (was === me && L && L !== me) setBy(L);
    else if (L === me || v.phase !== 'battle') setBy(null);
  }, [L, me, v.phase]);
  useEffect(() => {
    if (!by) return;
    const id = setTimeout(() => setBy(null), 2800);
    return () => clearTimeout(id);
  }, [by]);
  return by;
}

/** Número que cuenta hasta su valor nuevo y salta un poco al cambiar. */
function Count({ n }: { n: number }) {
  const [shown, setShown] = useState(n);
  const from = useRef(n);
  useEffect(() => {
    const a = from.current;
    if (a === n) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 450);
      setShown(Math.round(a + (n - a) * k));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = n; setShown(n); };
  }, [n]);
  return <b key={n} className="hs-str">{shown}</b>;
}

/** Cuando otro baja una carta de destino, se anuncia en grande unos segundos en todos los celus. */
function Flash({ view, api }: P) {
  const last = view.last;
  const seen = useRef(last?.n ?? 0);
  const [show, setShow] = useState<View['last']>(null);
  const n = last?.n ?? 0;
  useEffect(() => {
    if (!last || n <= seen.current) return;
    seen.current = n;
    if (last.by !== api.me && !isForce(last.card)) setShow(last);
  }, [n]); // solo cuando llega una carta nueva: la vista cambia de objeto en cada mensaje
  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => setShow(null), 2300);
    return () => clearTimeout(id);
  }, [show]);
  if (!show) return null;
  const k = kindOf(show.card);
  return createPortal(
    <div className="h-flash" key={show.n} aria-live="polite">
      <CardFace id={show.card} w={110} />
      <p><b>{api.name(show.by)}</b> jugó <b>{KIND_NAME[k]}</b></p>
      <small>{KIND_HINT[k]}.</small>
    </div>,
    document.body,
  );
}

function Status({ view, api, passedBy }: P & { passedBy: PlayerId | null }) {
  const b = view.battle;
  const t = tableOf(view);
  let text: ReactNode = null;
  let mine = false;
  if (view.phase === 'pick') {
    mine = view.can.pick.length > 0;
    text = mine ? <><b>Tenés el Favor:</b> elegí abajo qué ficha se juega.</> : <>{api.name(view.favor)} tiene el Favor y elige qué ficha se juega.</>;
  } else if (view.phase === 'battle' && b && t) {
    const L = leader(t);
    const tot = b.totals;
    const lead = L === api.me ? `Vas ganando con ${tot[L]}.` : `Va ganando ${api.name(L)} con ${tot[L]}${b.passed[api.me] ? '.' : `; vos tenés ${tot[api.me]}.`}`;
    if (b.turn === api.me) {
      mine = true;
      const last = view.seats.filter((p) => !b.passed[p]).length === 1;
      text = <><b>Te toca.</b> {last ? 'Sos el último: jugá todas las que quieras o pasá. ' : ''}{lead}</>;
    } else {
      text = <>{b.passed[api.me] ? 'Pasaste. ' : ''}Juega <b>{api.name(b.turn)}</b>. {lead}</>;
    }
  } else if (view.phase === 'after' && b?.result) {
    const r = b.result;
    text = r.winner
      ? <><b>{r.winner === api.me ? '¡Ganaste la batalla!' : `Ganó ${api.name(r.winner)}.`}</b> {r.why === 'crows' ? 'Crows la cortó. ' : ''}Con {r.totals[r.winner]} {r.winner === api.me ? 'te llevás' : 'se lleva'} la ficha y el Favor.</>
      : <><b>Doves: nadie gana.</b> La misma ficha se juega de nuevo.</>;
  }
  if (!text) return null;
  if (passedBy) text = <><b className="hs-alert">¡{api.name(passedBy)} te pasó!</b> {text}</>;
  return <p className={`h-status ${mine ? 'mine' : ''} ${passedBy ? 'alert' : ''}`} aria-live="polite">{text}</p>;
}

function TableView({ view, api, onSeat, hit }: P & { onSeat: (p: PlayerId) => void; hit: boolean }) {
  const i = Math.max(0, view.seats.indexOf(api.me));
  // Los demás en sentido horario desde vos: el siguiente queda a tu izquierda.
  const others = [...view.seats.slice(i + 1), ...view.seats.slice(0, i)];
  const angles = ANGLES[others.length] ?? ANGLES[5];
  const t = tableOf(view);
  const L = t && view.phase === 'battle' ? leader(t) : view.battle?.result?.winner ?? null;
  const pos = (p: PlayerId) => {
    if (p === api.me) return { left: '50%', top: '90%' };
    const a = (angles[others.indexOf(p)] * Math.PI) / 180;
    return { left: `${50 + 38 * Math.cos(a)}%`, top: `${50 + 35 * Math.sin(a)}%` };
  };
  const won = view.phase === 'after' ? view.battle?.result?.winner : null;
  return (
    <section className="h-table" aria-label="Mesa">
      <div className="h-felt" />
      {others.map((p) => <Seat key={p} view={view} api={api} p={p} lead={L === p} onOpen={() => onSeat(p)} style={pos(p)} />)}
      <Center view={view} api={api} />
      <Me view={view} api={api} lead={L === api.me} hit={hit} />
      {won && view.chip && (
        <span key={view.battleNo} className="h-fly" style={{ '--x': pos(won).left, '--y': pos(won).top } as CSSProperties} aria-hidden="true">
          <Chip color={view.chip} size={30} />
        </span>
      )}
    </section>
  );
}

function Seat({ view, api, p, lead, onOpen, style }: P & { p: PlayerId; lead: boolean; onOpen: () => void; style: CSSProperties }) {
  const b = view.battle;
  const row = b?.rows[p] ?? [];
  const turn = view.phase === 'battle' && b?.turn === p;
  const passed = !!b?.passed[p] && view.phase === 'battle';
  const step = fanStep(row.length, 20, 66, 3);
  return (
    <button type="button" className={`h-seat ${turn ? 'turn' : ''} ${passed ? 'passed' : ''} ${lead ? 'lead' : ''}`} style={style} onClick={onOpen}
      aria-label={`${api.name(p)}: ${view.counts[p]} cartas en la mano${b ? `, fuerza ${b.totals[p]}` : ''}. Tocá para ver sus cartas.`}>
      <span className="hs-name">{view.favor === p && <FateIcon k="favor" s={12} />}{api.name(p)}</span>
      <span className="hs-meta">
        <span className="hs-hand"><Back s={9} />{view.counts[p]}</span>
        {COLORS.map((c) => view.chips[p][c] > 0 && <Chip key={c} color={c} n={view.chips[p][c]} size={11} />)}
      </span>
      {b && (
        <span className="hs-row">
          <span className="hs-cards">
            {row.map((id, k) => <span key={id + k} className={view.last?.card === id ? 'h-in' : ''} style={{ marginLeft: k ? step - 20 : 0 }}><CardFace id={id} w={20} /></span>)}
          </span>
          <Count n={b.totals[p]} />
        </span>
      )}
      {turn && <i className="hs-tag">Turno</i>}
      {passed && <i className="hs-tag dim">Pasó</i>}
    </button>
  );
}

function Center({ view, api }: P) {
  const b = view.battle;
  return (
    <div className="h-center">
      {view.phase === 'after' && b?.result?.winner
        ? <><span className="hc-pending gone" /><small>{b.result.winner === api.me ? '¡Para vos!' : `Para ${api.name(b.result.winner)}`}</small></>
        : view.phase === 'pick' || !view.chip
        ? <><span className="hc-pending">?</span><small>{view.can.pick.length ? 'Elegí la ficha' : `Elige ${api.name(view.favor)}`}</small></>
        : (
          <>
            <span className="hc-chip"><Chip color={view.chip} size={34} /></span>
            <small>Ficha en juego</small>
          </>
        )}
      {b?.winter && (
        <Peek className={`hc-winter ${view.last?.card === b.winter.id ? 'h-in' : ''}`} label="Winter en el centro" info={<CardInfo id={b.winter.id} now={`La jugó ${who(api, b.winter.by)}.`} />}>
          <CardFace id={b.winter.id} w={28} />
        </Peek>
      )}
      {view.phase === 'battle' && <small className="hc-dir" aria-label="Se juega en sentido horario">↻</small>}
    </div>
  );
}

function Me({ view, api, lead, hit }: P & { lead: boolean; hit: boolean }) {
  const b = view.battle;
  const row = b?.rows[api.me] ?? [];
  const w = 30;
  const step = fanStep(row.length, w, 190, 4);
  return (
    <div className={`h-me ${lead ? 'lead' : ''} ${hit ? 'hit' : ''} ${b?.turn === api.me && view.phase === 'battle' ? 'turn' : ''}`}>
      {b && (
        <div className="hm-row">
          {row.map((id, k) => (
            <Peek key={id + k} className={view.last?.card === id ? 'h-in' : ''} label={KIND_NAME[kindOf(id)]} style={{ marginLeft: k ? step - w : 0 }} info={<CardInfo id={id} now={nowOf(view, id, api.me)} />}>
              <CardFace id={id} w={w} />
            </Peek>
          ))}
          {row.length === 0 && <span className="sub">Tus cartas jugadas van acá</span>}
        </div>
      )}
      <div className="hm-line">
        {view.favor === api.me && <FateIcon k="favor" s={13} />}
        <b>Vos</b>
        {COLORS.map((c) => view.chips[api.me][c] > 0 && <Chip key={c} color={c} n={view.chips[api.me][c]} size={12} />)}
        {b && <Count n={b.totals[api.me]} />}
        {b?.passed[api.me] && view.phase === 'battle' && <i className="hs-tag dim">Pasaste</i>}
      </div>
    </div>
  );
}

function Dock({ view, api }: P) {
  const [sel, setSel] = useState<CardId | null>(null);
  const [bait, setBait] = useState(false);
  const c = view.can;
  const hand = view.mine.slice().sort(byHand);
  const myTurn = c.pass;
  const width = useWidth();
  useEffect(() => { if (sel && !view.mine.includes(sel)) setSel(null); }, [view.mine, sel]);
  useEffect(() => { if (!myTurn) setBait(false); }, [myTurn]);

  const cw = 60;
  const step = fanStep(hand.length, cw, Math.min(width, 520) - 28);
  const why = sel ? whyNot(view, api.me, sel) : null;

  const play = (card: CardId) => {
    if (kindOf(card) === 'bait' && c.take.length > 1) { setBait(true); return; }
    send(api, view, { t: 'play', card, take: kindOf(card) === 'bait' ? c.take[0] : undefined });
    setSel(null);
  };

  let info: ReactNode;
  if (bait && sel) {
    info = (
      <div className="hd-bait">
        <p><b>Bait:</b> ¿qué carta de fuerza vuelve a tu mano?</p>
        <div className="hd-bait-cards">
          {c.take.map((id, k) => (
            <button key={id + k} type="button" className="hd-take" onClick={() => { send(api, view, { t: 'play', card: sel, take: id }); setSel(null); setBait(false); }}>
              <CardFace id={id} w={40} />
              <small>{previewText(view, api, sel, id)?.replace(/^Vos: /, 'Quedás: ')}</small>
            </button>
          ))}
        </div>
      </div>
    );
  } else if (sel) {
    info = (
      <p className="hd-info">
        <b>{isForce(sel) ? `Fuerza ${kindOf(sel)}` : KIND_NAME[kindOf(sel)]}</b>: {shortOf(view, api.me, sel)}.{' '}
        <span className={why ? 'hd-why' : 'hd-prev'}>{why ?? previewText(view, api, sel)}</span>
      </p>
    );
  } else if (c.pick.length) {
    info = <p className="hd-info">Elegí la ficha de esta batalla: quien gane se la lleva.</p>;
  } else if (hand.length) {
    info = <p className="hd-info sub">Tocá una carta para ver qué hace{myTurn ? ' y cuánto sumarías' : ''}. Mantenela apretada para verla en grande.</p>;
  } else {
    info = <p className="hd-info sub">No te quedan cartas.</p>;
  }

  let actions: ReactNode;
  if (c.pick.length) {
    actions = (
      <div className="hd-picks">
        {c.pick.map((col: Color) => (
          <button key={col} type="button" className={`h-pick c-${col}`} onClick={() => send(api, view, { t: 'pick', color: col })}>
            <Chip color={col} size={26} /><span>{COLOR_NAME[col]}</span>
          </button>
        ))}
      </div>
    );
  } else if (bait) {
    actions = <div className="hd-acts"><button type="button" className="btn ghost small" onClick={() => setBait(false)}>Cancelar</button></div>;
  } else if (myTurn) {
    actions = (
      <>
        <div className="hd-acts">
          <button type="button" className="btn ghost small" onClick={() => { setSel(null); send(api, view, { t: 'pass' }); }}>Pasar</button>
          {sel && !why && <button type="button" className="btn gold small" onClick={() => play(sel)}>Jugar {cardName(sel)}</button>}
        </div>
        {c.discardPass && hand.length > 0 && (
          <button type="button" className="hd-discard" onClick={() => { if (confirm('¿Pasar y descartar toda tu mano? Mostrala a los demás.')) send(api, view, { t: 'pass', discard: true }); }}>
            Pasar y descartar la mano (no tenés cartas de fuerza)
          </button>
        )}
      </>
    );
  } else if (c.next) {
    actions = <div className="hd-acts"><button type="button" className="btn small" onClick={() => send(api, view, { t: 'next' })}>Seguir</button></div>;
  } else {
    const b = view.battle;
    const msg = view.phase === 'after' ? `Esperá a que ${who(api, view.favor)} siga.`
      : view.phase === 'pick' ? `${api.name(view.favor)} elige la ficha.`
      : b ? `Juega ${api.name(b.turn)}.` : '';
    actions = <p className="hd-wait">{msg}</p>;
  }

  return (
    <div className="h-dock">
      <div className="hd-in">
        {info}
        <div className="hd-fan" style={{ height: Math.round(cw * 1.42) + 14 }}>
          {hand.map((id, k) => {
            const dim = myTurn && !c.play.includes(id);
            return (
              <Peek key={id} label={`${KIND_NAME[kindOf(id)]}${sel === id ? ', elegida' : ''}`} className={`hd-card h-deal ${sel === id ? 'up' : ''}`}
                style={{ marginLeft: k ? step - cw : 0, zIndex: sel === id ? 40 : k, animationDelay: `${Math.min(k, 12) * 45}ms` }}
                onTap={() => { fx.vib(8); setBait(false); setSel(sel === id ? null : id); }}
                info={<CardInfo id={id} now={myTurn ? (whyNot(view, api.me, id) ?? previewText(view, api, id)) : null} />}>
                <CardFace id={id} w={cw} corner dim={dim} />
              </Peek>
            );
          })}
        </div>
        {actions}
      </div>
    </div>
  );
}

function SeatSheet({ view, api, p, onClose }: P & { p: PlayerId; onClose: () => void }) {
  const b = view.battle;
  const row = b?.rows[p] ?? [];
  return (
    <div className="h-sheet-back" onClick={onClose}>
      <div className="h-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Cartas de ${api.name(p)}`}>
        <button type="button" className="h-sheet-x" onClick={onClose} aria-label="Cerrar">×</button>
        <h3>{view.favor === p && <FateIcon k="favor" s={18} />} {api.name(p)}</h3>
        <p className="sub">
          {view.counts[p]} {view.counts[p] === 1 ? 'carta' : 'cartas'} en la mano
          {chipTotal(view.chips[p]) === 0 ? ' · sin fichas' : ''}
          {COLORS.map((c) => view.chips[p][c] > 0 && <Chip key={c} color={c} n={view.chips[p][c]} size={16} />)}
        </p>
        {b ? (
          <>
            <p><b>Fuerza: {b.totals[p]}</b>{b.passed[p] && view.phase === 'battle' ? ' · ya pasó' : ''}</p>
            <div className="h-sheet-row">
              {row.map((id, k) => (
                <Peek key={id + k} label={KIND_NAME[kindOf(id)]} info={<CardInfo id={id} now={nowOf(view, id, p)} />}>
                  <CardFace id={id} w={54} />
                </Peek>
              ))}
              {row.length === 0 && <span className="sub">Todavía no jugó cartas en esta batalla.</span>}
            </div>
            {row.length > 0 && <p className="sub">Mantené apretada una carta para ver qué hace.</p>}
          </>
        ) : <p className="sub">Todavía no empezó la batalla.</p>}
      </div>
    </div>
  );
}

function Final({ view, api }: P) {
  const w = view.winner as PlayerId;
  const ids = view.seats.slice().sort((a, b) => chipTotal(view.chips[b]) - chipTotal(view.chips[a]) + (b === w ? 1 : 0) - (a === w ? 1 : 0));
  const same = COLORS.find((c) => view.chips[w][c] >= 3);
  return (
    <section className="panel h-final">
      <h2>{w === api.me ? '¡Ganaste Hilt!' : `Ganó ${api.name(w)}`}</h2>
      <p className="sub">{same ? `Juntó 3 fichas ${COLOR_NAME[same as Color]}.` : 'Juntó una ficha de cada color.'}</p>
      <ul className="h-final-list">
        {ids.map((p) => (
          <li key={p}><b>{nameOf(api, p)}</b>{COLORS.map((c) => view.chips[p][c] > 0 && <Chip key={c} color={c} n={view.chips[p][c]} size={18} />)}</li>
        ))}
      </ul>
      {api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}
    </section>
  );
}

function Log({ view, api }: P) {
  const [all, setAll] = useState(false);
  const lines = view.log.slice().reverse();
  return (
    <section className="h-log">
      <div className="row" style={{ alignItems: 'center' }}>
        <h3 className="sec" style={{ margin: 0 }}>Lo que pasó</h3>
        <button className="btn ghost small" style={{ flex: 'none', width: 'auto' }} onClick={() => setAll(!all)}>{all ? 'Menos' : 'Ver todo'}</button>
      </div>
      <ul>{(all ? lines : lines.slice(0, 3)).map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul>
    </section>
  );
}

/** Todo lo que dispara sonido o vibración sale de datos públicos: nunca de las cartas en mano. */
/** Sonido de cada carta al bajarla (suena en el celu del anfitrión, como en toda la app). */
const CARD_SOUND: Partial<Record<string, SoundName>> = { winter: 'blue', fury: 'red', crows: 'red', legend: 'chime', bait: 'bubble' };

export function feedback(prev: View, v: View, api: GameApi) {
  if (v.last && v.last.n !== prev.last?.n) {
    const k = kindOf(v.last.card);
    if (api.isHost) fx.play(CARD_SOUND[k] ?? 'bubble');
    if (!isForce(v.last.card) && v.last.by !== api.me) fx.vib(20);
  }
  // Te pasaron en fuerza: vibra distinto.
  const before = tableOf(prev);
  const now = tableOf(v);
  if (before && now && prev.phase === 'battle' && v.phase === 'battle' && leader(before) === api.me && leader(now) !== api.me) fx.vib([20, 40, 20]);
  if (v.ev.n !== prev.ev.n) {
    const k = v.ev.kind;
    if (k === 'play') { /* el sonido de la carta ya sonó arriba */ }
    else if (k === 'win' || k === 'crows') { fx.vib(v.ev.by === api.me ? [30, 50, 30] : 25); if (api.isHost) fx.play('coin'); }
    else if (k === 'doves') { fx.vib(25); if (api.isHost) fx.play('blue'); }
    else if (k === 'round') { fx.vib(40); if (api.isHost) fx.play('bubble'); }
    else if (k === 'done') { fx.vib([30, 60, 30, 60, 80]); if (api.isHost) fx.play('chime'); }
  }
  const mineNow = v.battle?.turn === api.me && v.phase === 'battle';
  const minePrev = prev.battle?.turn === api.me && prev.phase === 'battle';
  if (mineNow && !minePrev) fx.vib(30);
  if (v.can.pick.length > 0 && prev.can.pick.length === 0) fx.vib(30);
}
