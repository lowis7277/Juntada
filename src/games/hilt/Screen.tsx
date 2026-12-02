// Pantallas de Hilt: la mesa es pública (filas, fichas, Favor); cada celu ve solo su mano.
import { useState } from 'react';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { CardFace, Chip, KIND_HINT, KIND_NAME } from './art';
import { COLOR_NAME, COLORS, chipTotal, kindOf, type Action, type CardId, type Color, type Kind, type View } from './logic';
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

export function Screen({ view, api }: P) {
  return (
    <div className="hilt">
      <Top view={view} api={api} />
      <Seats view={view} api={api} />
      <Winter view={view} api={api} />
      {view.done ? <Final view={view} api={api} /> : <Phase view={view} api={api} />}
      {!view.done && <MyHand view={view} api={api} />}
      <Help />
      <Log view={view} api={api} />
    </div>
  );
}

function Top({ view }: P) {
  return (
    <section className="h-top">
      <span className="pill">Ronda {view.round}</span>
      <span className="pill">Batalla {Math.max(1, view.battleNo)}</span>
      {view.chip && <span className="pill h-chipnow">Ficha en juego <Chip color={view.chip} size={18} /></span>}
      <span className="h-supply" title="Fichas que quedan en la reserva">
        {COLORS.map((c) => <Chip key={c} color={c} n={view.supply[c]} size={16} />)}
      </span>
    </section>
  );
}

function Seats({ view, api }: P) {
  // Empieza por vos y sigue en el orden de la mesa.
  const i = Math.max(0, view.seats.indexOf(api.me));
  const order = [...view.seats.slice(i), ...view.seats.slice(0, i)];
  const b = view.battle;
  return (
    <ul className="h-seats">
      {order.map((p) => {
        const row = b?.rows[p] ?? [];
        const turn = view.phase === 'battle' && b?.turn === p;
        const winner = b?.result?.winner === p;
        return (
          <li key={p} className={`${p === api.me ? 'me' : ''} ${turn ? 'turn' : ''} ${winner ? 'won' : ''} ${b?.passed[p] ? 'passed' : ''}`}>
            <div className="hs-top">
              <span className="hs-name">{nameOf(api, p)}</span>
              {view.favor === p && <i className="hs-tag fav">Favor</i>}
              {turn && <i className="hs-tag turn">Turno</i>}
              {b && b.passed[p] && !b.result && <i className="hs-tag">Pasó</i>}
              <span className="hs-cards" title="Cartas en la mano">{view.counts[p]} {view.counts[p] === 1 ? 'carta' : 'cartas'}</span>
            </div>
            <div className="hs-chips">
              {COLORS.map((c) => view.chips[p][c] > 0 && <Chip key={c} color={c} n={view.chips[p][c]} size={18} />)}
              {chipTotal(view.chips[p]) === 0 && <span className="sub">Sin fichas</span>}
            </div>
            {b && (
              <div className="hs-row">
                <div className="hs-played">
                  {row.map((id, k) => <CardFace key={id + k} id={id} w={34} />)}
                  {row.length === 0 && <span className="sub">Sin cartas jugadas</span>}
                </div>
                <b className="hs-total" title="Fuerza total">{b.totals[p]}</b>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Winter({ view, api }: P) {
  const w = view.battle?.winter;
  if (!w) return null;
  return (
    <section className="h-winter">
      <CardFace id={w.id} w={40} />
      <p><b>Winter</b> en el centro (la jugó {who(api, w.by)}): toda carta de fuerza vale 1.</p>
    </section>
  );
}

function Phase({ view, api }: P) {
  const b = view.battle;
  if (view.phase === 'pick') {
    return (
      <section className="panel h-phase">
        {view.can.pick.length > 0 ? (
          <>
            <h3>Tenés el Favor: elegí la ficha</h3>
            <p className="sub">Quien gane la batalla se la lleva. Arranca {who(api, view.seats[(view.seats.indexOf(api.me) + 1) % view.seats.length])}.</p>
            <div className="h-picks">
              {view.can.pick.map((c) => (
                <button key={c} className={`h-pick c-${c}`} onClick={() => send(api, view, { t: 'pick', color: c })}>
                  <Chip color={c} size={34} /><span>{COLOR_NAME[c]}</span><small>quedan {view.supply[c]}</small>
                </button>
              ))}
            </div>
          </>
        ) : <p className="wait">{nameOf(api, view.favor)} tiene el Favor y elige la ficha.</p>}
      </section>
    );
  }
  if (view.phase === 'after' && b?.result) {
    const r = b.result;
    return (
      <section className="panel h-phase h-result">
        {r.winner ? (
          <>
            <h3>{r.winner === api.me ? '¡Ganaste la batalla!' : `Ganó ${api.name(r.winner)}`}</h3>
            <p className="sub">{r.why === 'crows' ? 'Crows cortó la batalla. ' : ''}Con {r.totals[r.winner]} de fuerza se lleva la ficha {view.chip && <Chip color={view.chip} size={16} />} y el Favor.</p>
          </>
        ) : (
          <>
            <h3>Doves: nadie gana</h3>
            <p className="sub">El Favor queda con {who(api, view.favor)} y la ficha {view.chip && <Chip color={view.chip} size={16} />} se juega de nuevo.</p>
          </>
        )}
        {view.can.next
          ? <button className="btn" onClick={() => send(api, view, { t: 'next' })}>Seguir</button>
          : <p className="wait">Esperá a que {who(api, view.favor)} siga.</p>}
      </section>
    );
  }
  if (view.phase === 'battle' && b) {
    const active = view.seats.filter((p) => !b.passed[p]);
    const last = active.length === 1 && active[0] === api.me;
    const mine = b.turn === api.me;
    return (
      <section className={`h-turnbar ${mine ? 'mine' : ''}`}>
        {mine
          ? <span><b>Te toca.</b> {last ? 'Sos el último en la batalla: jugá todas las que quieras o pasá.' : 'Jugá una carta o pasá.'}</span>
          : <span>Juega <b>{api.name(b.turn)}</b>.</span>}
      </section>
    );
  }
  return null;
}

function MyHand({ view, api }: P) {
  const [bait, setBait] = useState<CardId | null>(null);
  const c = view.can;
  const hand = view.mine.slice().sort(byHand);
  const b = view.battle;
  const playCard = (card: CardId) => {
    if (kindOf(card) === 'bait') {
      if (c.take.length === 1) { send(api, view, { t: 'play', card, take: c.take[0] }); return; }
      setBait(card);
      return;
    }
    send(api, view, { t: 'play', card });
  };
  return (
    <section className="h-hand">
      <div className="hh-top">
        <h3 className="sec" style={{ margin: 0 }}>Tu mano</h3>
        <span className="sub">{hand.length} {hand.length === 1 ? 'carta' : 'cartas'}</span>
      </div>
      {bait && (
        <div className="h-bait">
          <p><b>Bait:</b> ¿qué carta de fuerza recuperás?</p>
          <div className="h-bait-cards">
            {c.take.map((id, k) => <CardFace key={id + k} id={id} w={54} onClick={() => { send(api, view, { t: 'play', card: bait, take: id }); setBait(null); }} />)}
          </div>
          <button className="btn ghost small" onClick={() => setBait(null)}>Cancelar</button>
        </div>
      )}
      <div className="hh-cards">
        {hand.map((id) => {
          const ok = c.play.includes(id);
          return <CardFace key={id} id={id} w={64} onClick={ok ? () => playCard(id) : undefined} dim={!ok && view.phase === 'battle'} />;
        })}
        {hand.length === 0 && <p className="sub">No te quedan cartas.</p>}
      </div>
      {c.pass && (
        <div className="hh-actions">
          <button className="btn ghost" onClick={() => { setBait(null); send(api, view, { t: 'pass' }); }}>Pasar</button>
          {c.discardPass && hand.length > 0 && (
            <button className="btn ghost small" onClick={() => { if (confirm('¿Pasar y descartar toda tu mano? Mostrala a los demás.')) send(api, view, { t: 'pass', discard: true }); }}>Pasar y descartar la mano</button>
          )}
        </div>
      )}
      {b && view.phase === 'battle' && b.turn !== api.me && !b.passed[api.me] && <p className="sub">Esperá tu turno: las cartas se activan cuando te toca.</p>}
    </section>
  );
}

function Help() {
  const fate: Kind[] = ['bait', 'crows', 'doves', 'fury', 'legend', 'winter'];
  return (
    <details className="h-help rules">
      <summary>Qué hace cada carta</summary>
      <ul>
        {fate.map((k) => <li key={k}><b>{KIND_NAME[k]}</b>: {KIND_HINT[k]}.</li>)}
        <li><b>{KIND_NAME.favor}</b>: {KIND_HINT.favor}. Pasa a quien gana la batalla.</li>
      </ul>
    </details>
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
      <ul>{(all ? lines : lines.slice(0, 4)).map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul>
    </section>
  );
}

/** Todo lo que dispara sonido o vibración sale de datos públicos: nunca de las cartas en mano. */
export function feedback(prev: View, v: View, api: GameApi) {
  if (v.ev.n !== prev.ev.n) {
    const k = v.ev.kind;
    if (k === 'play') { if (api.isHost) fx.play('bubble'); }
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

