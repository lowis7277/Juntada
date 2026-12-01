// Pantallas de Cargo de Conciencia (corren en cada celu con la vista de ese jugador).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { plural, ranks } from '../../lib/util';
import { Boat, Critter, Shadow } from './art';
import {
  DAYS, DEPTH_NAME, DEPTH_ROMAN, DIFF_RANGE, DINKS, KIND_NAME, MADNESS, REELS, REGRETS, RODS, SHOP_COST, SHOP_DRAW,
  SHOP_NAME, SIZE_NAME, SPECIES, SUPPLIES, TACKLE_NAME, WALL_MULT, effsText, madRow, type Depth, type Eff,
} from './content';
import { LAST_DAY, PRESERVER, type Action, type Die, type PubPlayer, type Shop, type View } from './logic';
import './cargo.css';

type P = { view: View; api: GameApi };
type Tab = 'mar' | 'yo' | 'mesa';

const who = (api: GameApi, id: PlayerId | null | undefined, vos = 'Vos') => (!id ? '' : id === api.me ? vos : api.name(id));
const names = (api: GameApi, s: string) => s.replace(/\{([^}]+)\}/g, (_, id: string) => who(api, id));
const pub = (view: View, id: PlayerId) => view.players.find((p) => p.id === id)!;
const PHASE: Record<View['phase'], string> = { muster: 'Ánimo', preserver: 'Salvavidas', declare: 'Mar o muelle', action: 'Turnos', end: 'Fin' };

function useGame({ view, api }: P) {
  const me = pub(view, api.me);
  const mine = view.me!;
  const send = (a: Action) => api.send({ ...a, ti: view.ti });
  const myTurn = view.phase === 'action' && view.cur === api.me && !me.passed && !mine.muster && !mine.pick && !mine.peek;
  const canUse = (effs: Eff[]) => myTurn && effs.every((e) => {
    if (e.k === 'diff') return !!view.hook;
    if (e.k === 'shop') return me.at === 'port';
    if (e.k === 'down') return me.at === 'sea' && !view.hook && me.depth < 3;
    return true;
  });
  return { me, mine, send, myTurn, canUse };
}

export function Screen({ view, api }: P) {
  const [tab, setTab] = useState<Tab>('mar');
  const [info, setInfo] = useState<string | null>(null);
  if (view.phase === 'end' || !view.me) return <Final view={view} api={api} />;
  return (
    <div className="cg">
      <Top view={view} api={api} />
      <Prompt view={view} api={api} onInfo={setInfo} goTab={setTab} />
      <nav className="cg-tabs" role="tablist">
        {(['mar', 'yo', 'mesa'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t === 'mar' ? 'El mar' : t === 'yo' ? 'Lo mío' : 'La mesa'}
          </button>
        ))}
      </nav>
      {tab === 'mar' && <Sea view={view} api={api} onInfo={setInfo} />}
      {tab === 'yo' && <Mine view={view} api={api} onInfo={setInfo} />}
      {tab === 'mesa' && <Table view={view} api={api} />}
      {info && <InfoSheet sp={info} onClose={() => setInfo(null)} />}
    </div>
  );
}

function Top({ view, api }: P) {
  const turn = view.phase === 'action' && view.cur ? `Turno de ${who(api, view.cur, 'vos')}` : PHASE[view.phase];
  return (
    <div className="g-top">
      <span className="pill">{DAYS[view.day]} · día {view.day + 1} de {LAST_DAY + 1}</span>
      <span className="pill">{turn}{view.lastTurns ? ` (${view.lastTurns} ${plural(view.lastTurns, 'turno')} más)` : ''}</span>
    </div>
  );
}

// ---------- piezas ----------
function DieChip({ d, sel, onClick, small }: { d: Die; sel?: boolean; onClick?: () => void; small?: boolean }) {
  const cls = `die k-${d.k} ${d.fresh ? '' : 'spent'} ${sel ? 'sel' : ''} ${small ? 'small' : ''}`;
  const label = `${d.k === 'p' ? 'Dado' : `Dado de ${TACKLE_NAME[d.k]}`}: ${d.v}${d.fresh ? '' : ', gastado'}`;
  if (!onClick) return <span className={cls} aria-label={label}>{d.v}</span>;
  return <button className={cls} aria-label={label} aria-pressed={!!sel} onClick={onClick}>{d.v}</button>;
}

function DiceRow({ dice, sel, onToggle, only }: { dice: Die[]; sel?: number[]; onToggle?: (id: number) => void; only?: (d: Die) => boolean }) {
  const list = only ? dice.filter(only) : dice;
  if (!list.length) return <p className="cg-mute">Sin dados.</p>;
  return (
    <div className="dice">
      {list.map((d) => <DieChip key={d.id} d={d} sel={sel?.includes(d.id)} onClick={onToggle ? () => onToggle(d.id) : undefined} />)}
    </div>
  );
}

function effLines(sp: string) {
  const s = SPECIES[sp]; const out: [string, string][] = [];
  if (s.persist) out.push(['Mientras esté destapado', `todo lo demás en su hondura tiene +${s.persist} de dificultad.`]);
  if (s.reveal) out.push(['Al destaparlo', effsText(s.reveal)]);
  if (s.catch) out.push(['Al pescarlo', effsText(s.catch)]);
  if (s.eat) out.push(['Si te lo comés', effsText(s.eat)]);
  return out;
}

function CritterCard({ sp, diff, val, children, compact }: { sp: string; diff?: number | null; val?: number; children?: ReactNode; compact?: boolean }) {
  const s = SPECIES[sp];
  return (
    <article className={`ccard ${s.kind === 'u' ? 'foul' : 'fair'} ${compact ? 'compact' : ''}`}>
      <div className="ccard-art"><Critter kind={s.kind} size={s.size} w={compact ? 58 : undefined} /></div>
      <div className="ccard-body">
        <span className="ccard-tag">{SIZE_NAME[s.size]} · {KIND_NAME[s.kind]} · {DEPTH_ROMAN[s.d]}</span>
        <h4>{s.name}</h4>
        <div className="ccard-nums">
          <span><small>Dificultad</small><b>{s.diff === null ? '—' : diff ?? s.diff}</b></span>
          <span><small>Valor</small><b>{val ?? s.val}</b></span>
        </div>
        {!compact && effLines(sp).map(([k, t]) => <p key={k} className="ccard-fx"><b>{k}:</b> {t}</p>)}
        {!compact && s.lore && <p className="ccard-lore">{s.lore}</p>}
        {children}
      </div>
    </article>
  );
}

function InfoSheet({ sp, onClose }: { sp: string; onClose: () => void }) {
  return (
    <div className="cg-sheet" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="cg-sheet-in" onClick={(e) => e.stopPropagation()}>
        <CritterCard sp={sp} />
        <button className="btn ghost small" onClick={onClose}>Cerrar</button>
      </div>
    </div>
  );
}

function Confirm({ label, armedLabel, onGo, cls = 'ghost', disabled }: { label: string; armedLabel: string; onGo: () => void; cls?: string; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button className={`btn small ${cls} ${armed ? 'armed' : ''}`} disabled={disabled} onClick={() => {
      if (!armed) { setArmed(true); clearTimeout(t.current); t.current = setTimeout(() => setArmed(false), 3000); return; }
      clearTimeout(t.current); setArmed(false); onGo();
    }}>{armed ? armedLabel : label}</button>
  );
}

// ---------- lo que te toca hacer ahora ----------
function Prompt({ view, api, onInfo, goTab }: P & { onInfo: (sp: string) => void; goTab: (t: Tab) => void }) {
  const g = useGame({ view, api });
  const { me, mine, send } = g;
  const blocks: ReactNode[] = [];

  if (mine.muster) blocks.push(<MusterBox key="muster" view={view} api={api} />);
  if (mine.pick) blocks.push(<PickBox key={`pick${mine.pick.cards.join()}`} view={view} api={api} />);
  if (mine.peek) {
    blocks.push(
      <section key="peek" className="cg-box">
        <h3>Espiaste con la lata</h3>
        <p className="cg-mute">Solo vos lo ves. ¿Lo dejás arriba del cardumen o lo mandás al fondo?</p>
        <CritterCard sp={mine.peek.sp} />
        <div className="row">
          <button className="btn small" onClick={() => send({ t: 'wormsPut', bottom: false })}>Dejarlo arriba</button>
          <button className="btn small gold" onClick={() => send({ t: 'wormsPut', bottom: true })}>Mandarlo al fondo</button>
        </div>
      </section>,
    );
  }
  if (view.phase === 'preserver') {
    blocks.push(view.thrower === api.me ? (
      <section key="thr" className="cg-box">
        <h3>Tirá el salvavidas</h3>
        <p className="cg-mute">Sacaste lo más alto en dados frescos. Dáselo a otro: le baja {PRESERVER} de dificultad a una pesca o ${PRESERVER} a una tienda.</p>
        <div className="cg-grid2">
          {view.order.filter((id) => id !== api.me).map((id) => <button key={id} className="btn small" onClick={() => send({ t: 'throw', to: id })}>{api.name(id)}</button>)}
        </div>
      </section>
    ) : <p key="thrw" className="wait">{api.name(view.thrower!)} está eligiendo a quién tirarle el salvavidas…</p>);
  }
  if (view.phase === 'declare') {
    blocks.push(view.declarer === api.me ? (
      <section key="decl" className="cg-box">
        <h3>¿Mar o muelle?</h3>
        <p className="cg-mute">En el mar pescás. En el muelle vendés, colgás trofeos y comprás; al llegar volvés a tirar tus dados, se llena la lata y podés soltar una culpa. Mañana volvés sí o sí a la orilla.</p>
        <div className="row">
          <button className="btn" onClick={() => send({ t: 'declare', where: 'sea' })}>Al mar ({DEPTH_NAME[me.depth]})</button>
          <button className="btn gold" onClick={() => send({ t: 'declare', where: 'port' })}>Al muelle</button>
        </div>
      </section>
    ) : <p key="declw" className="wait">{api.name(view.declarer ?? '')} decide si sale al mar o va al muelle…</p>);
  }
  if (view.phase !== 'action' && (me.rods.length || me.reels.length)) blocks.push(<EquipBox key="eq" view={view} api={api} />);
  if (mine.portRegret) {
    blocks.push(
      <section key="pr" className="cg-box small">
        <p><b>Llegaste al muelle.</b> ¿Soltás tu culpa más pesada?</p>
        <div className="row">
          <button className="btn small" onClick={() => send({ t: 'portRegret', yes: true })}>Sí, soltarla</button>
          <button className="btn small ghost" onClick={() => send({ t: 'portRegret', yes: false })}>No, me la quedo</button>
        </div>
      </section>,
    );
  }
  if (mine.rewards > 0) {
    blocks.push(
      <section key="rw" className="cg-box small">
        <p><b>Premio por pasar{mine.rewards > 1 ? ` (tenés ${mine.rewards})` : ''}.</b> Elegí uno:</p>
        <div className="row">
          <button className="btn small" onClick={() => send({ t: 'reward', pick: 'dink' })}>Robar resaca</button>
          <button className="btn small ghost" disabled={!view.me!.regrets.length} onClick={() => send({ t: 'reward', pick: 'regret' })}>Soltar una culpa al azar</button>
        </div>
      </section>,
    );
  }
  if (view.phase === 'action') {
    if (g.myTurn || (view.cur === api.me && view.hook)) {
      if (view.hook) blocks.push(<HookBox key={`hook${view.hook.shoal}`} view={view} api={api} />);
      else if (me.at === 'sea') blocks.push(<SeaTurn key="sea" view={view} api={api} goTab={goTab} />);
      else blocks.push(<PortTurn key="port" view={view} api={api} />);
    } else if (view.cur && view.cur !== api.me) {
      const h = view.hook;
      blocks.push(
        <p key="w" className="wait">
          {h ? <>{api.name(view.cur)} tiene enganchado <button className="linkish" onClick={() => onInfo(h.sp)}>{SPECIES[h.sp].name}</button> (le cuesta {h.need}).</> : `Turno de ${api.name(view.cur)}.`}
          {me.passed ? ' Vos ya pasaste.' : ''}
        </p>,
      );
    }
  }
  if (view.phase === 'muster' && !mine.muster) blocks.push(<p key="mw" className="wait">Esperando que todos tiren sus dados…</p>);
  return <div className="cg-prompt">{blocks}</div>;
}

function MusterBox({ view, api }: P) {
  const { me, mine, send } = useGame({ view, api });
  const m = mine.muster!;
  const [sel, setSel] = useState<number[]>(() =>
    m.stage === 'keep' ? me.dice.filter((d) => m.rolled.includes(d.id)).sort((a, b) => b.v - a.v).slice(0, m.room).map((d) => d.id) : []);
  const tog = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : m.stage === 'keep' && s.length >= m.room ? [...s.slice(1), id] : [...s, id]));
  if (m.stage === 'pick') {
    return (
      <section className="cg-box">
        <h3>Juntá ánimo</h3>
        <p className="cg-mute">Tus dados gastados se vuelven a tirar. Si querés, sumá también alguno fresco para volver a tirarlo.</p>
        <DiceRow dice={me.dice} sel={sel} onToggle={(id) => { if (me.dice.find((d) => d.id === id)?.fresh) tog(id); }} />
        <button className="btn" onClick={() => send({ t: 'reroll', ids: sel })}>{sel.length ? `Tirar (con ${sel.length} ${plural(sel.length, 'fresco')})` : me.dice.some((d) => !d.fresh) ? 'Tirar los gastados' : 'Quedarme con estos'}</button>
      </section>
    );
  }
  return (
    <section className="cg-box">
      <h3>¿Cuáles quedan frescos?</h3>
      <p className="cg-mute">Por tu desvarío te entran {m.room} {plural(m.room, 'dado fresco', 'dados frescos')} más. El resto queda gastado.</p>
      <DiceRow dice={me.dice} sel={sel} only={(d) => m.rolled.includes(d.id)} onToggle={tog} />
      <button className="btn" disabled={sel.length !== Math.min(m.room, m.rolled.length)} onClick={() => send({ t: 'keep', ids: sel })}>Listo</button>
    </section>
  );
}

function PickBox({ view, api }: P) {
  const { mine, send } = useGame({ view, api });
  const pk = mine.pick!;
  const [sel, setSel] = useState<number[]>([]);
  const def = (c: number) => (pk.shop === 'rod' ? RODS[c] : pk.shop === 'reel' ? REELS[c] : { name: SUPPLIES[c].name, text: effsText(SUPPLIES[c].effs) });
  const need = Math.min(pk.keep, pk.cards.length);
  return (
    <section className="cg-box">
      <h3>Elegí {need === 1 ? 'una' : need}</h3>
      <div className="cg-list">
        {pk.cards.map((c, i) => {
          const d = def(c); const on = sel.includes(i);
          return (
            <button key={i} className={`item ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setSel((s) => (on ? s.filter((x) => x !== i) : s.length >= need ? [...s.slice(1), i] : [...s, i]))}>
              <b>{d.name}</b><span>{d.text}</span>
            </button>
          );
        })}
      </div>
      <button className="btn" disabled={sel.length !== need} onClick={() => send({ t: 'pickKeep', cards: sel.map((i) => pk.cards[i]) })}>Quedarme {need === 1 ? 'con esta' : 'con estas'}</button>
    </section>
  );
}

function EquipBox({ view, api }: P) {
  const { me, send } = useGame({ view, api });
  return (
    <section className="cg-box small">
      <p><b>Equipo del día.</b> Elegí una caña y un reel; quedan puestos hasta mañana.</p>
      {me.rods.length > 0 && (
        <div className="chips">
          <button className={`chip ${me.rod === null ? 'on' : ''}`} onClick={() => send({ t: 'equip', rod: null, reel: me.reel })}>Sin caña</button>
          {me.rods.map((r) => <button key={r} className={`chip ${me.rod === r ? 'on' : ''}`} onClick={() => send({ t: 'equip', rod: r, reel: me.reel })}>{RODS[r].name}</button>)}
        </div>
      )}
      {me.reels.length > 0 && (
        <div className="chips">
          <button className={`chip ${me.reel === null ? 'on' : ''}`} onClick={() => send({ t: 'equip', rod: me.rod, reel: null })}>Sin reel</button>
          {me.reels.map((r) => <button key={r} className={`chip ${me.reel === r ? 'on' : ''}`} onClick={() => send({ t: 'equip', rod: me.rod, reel: r })}>{REELS[r].name}</button>)}
        </div>
      )}
    </section>
  );
}

function HookBox({ view, api }: P) {
  const { me, send } = useGame({ view, api });
  const h = view.hook!;
  const [sel, setSel] = useState<number[]>([]);
  const fresh = me.dice.filter((d) => d.fresh);
  const ids = sel.filter((id) => fresh.some((d) => d.id === id));
  const sum = fresh.filter((d) => ids.includes(d.id)).reduce((s, d) => s + d.v, 0);
  const tog = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const giveDie = ids.length === 1 ? ids[0] : undefined;
  return (
    <section className="cg-box hook">
      <h3>¡Picó algo!</h3>
      <CritterCard sp={h.sp} diff={h.need} />
      <p className="cg-mute">Elegí dados frescos que sumen <b>{h.need}</b> o más. Lo que sobra se pierde.</p>
      <DiceRow dice={fresh} sel={ids} onToggle={tog} />
      <button className="btn" disabled={sum < h.need} onClick={() => send({ t: 'pay', ids })}>{h.need === 0 ? 'Sacarlo gratis' : `Pagar ${sum} de ${h.need}`}</button>
      {me.preserver && <button className="btn small gold" onClick={() => send({ t: 'preserver' })}>Usar el salvavidas (−{PRESERVER})</button>}
      <Confirm label={giveDie ? 'Soltarlo: gastás el dado elegido y robás resaca' : 'Soltarlo: gastás tu dado más bajo y robás resaca'} armedLabel="Tocá de nuevo para soltarlo" onGo={() => send({ t: 'giveup', id: giveDie })} />
      <p className="cg-mute small">Podés comer algo o usar resaca y provisiones desde "Lo mío" antes de pagar.</p>
    </section>
  );
}

function SeaTurn({ view, api, goTab }: P & { goTab: (t: Tab) => void }) {
  const { me, mine, send } = useGame({ view, api });
  const [sink, setSink] = useState(false);
  const fresh = me.dice.filter((d) => d.fresh);
  return (
    <section className="cg-box turn">
      <h3>Tu turno · {DEPTH_NAME[me.depth]}</h3>
      {view.free
        ? <p className="cg-mute">Pasó de largo. Podés volver a pescar o terminar tu turno.</p>
        : <p className="cg-mute">Tocá un cardumen en el mar para pescar (hasta la hondura {DEPTH_ROMAN[mine.reach as Depth]}). Antes podés bajar, espiar con la lata o usar cosas.</p>}
      <button className="btn" onClick={() => goTab('mar')} disabled={!fresh.length}>{fresh.length ? 'Ir al mar a pescar' : 'No te quedan dados frescos'}</button>
      {view.free && <button className="btn small gold" onClick={() => send({ t: 'stop' })}>Terminar mi turno</button>}
      {me.depth < 3 && !sink && (
        <button className="btn small ghost" disabled={!mine.sinkFree && !fresh.length} onClick={() => (mine.sinkFree ? send({ t: 'sinker' }) : setSink(true))}>
          Bajar a {DEPTH_NAME[(me.depth + 1) as Depth].toLowerCase()} {mine.sinkFree ? '(gratis por el reel)' : '(gastás un dado)'}
        </button>
      )}
      {sink && (
        <div className="cg-sub">
          <p>¿Qué dado gastás para bajar?</p>
          <DiceRow dice={fresh} onToggle={(id) => { setSink(false); send({ t: 'sinker', id }); }} />
          <button className="btn small ghost" onClick={() => setSink(false)}>Cancelar</button>
        </div>
      )}
      {me.worms && <p className="cg-mute small">Tenés la lata llena: en el mar, tocá "Espiar" en un cardumen tapado.</p>}
      <div className="row">
        {me.lifeboat && <Confirm label="Tirarte al gomón" armedLabel="Volvés al muelle: +10 de culpa al final" onGo={() => send({ t: 'abandon' })} />}
        <Confirm label="Pasar" armedLabel="Tocá de nuevo para pasar el día" onGo={() => send({ t: 'pass' })} cls="ghost" />
      </div>
    </section>
  );
}

function PortTurn({ view, api }: P) {
  const { me, mine, send } = useGame({ view, api });
  const [sel, setSel] = useState<number[]>([]);
  const [mode, setMode] = useState<'sell' | 'mount' | 'shop'>('sell');
  const [slots, setSlots] = useState<Record<number, number>>({});
  const hand = mine.hand.filter((h) => sel.includes(h.card));
  const total = hand.reduce((s, h) => {
    const r = me.reel === null ? null : REELS[me.reel].fx;
    return s + h.val + (r?.k === 'sell' && r.kind === SPECIES[h.sp].kind ? 1 : 0);
  }, 0);
  const foul = hand.filter((h) => SPECIES[h.sp].kind === 'u').length;
  const free = me.wall.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
  const tog = (c: number) => setSel((s) => (s.includes(c) ? s.filter((x) => x !== c) : mode === 'mount' && s.length >= free.length ? s : [...s, c]));

  return (
    <section className="cg-box turn">
      <h3>Tu turno · en el muelle</h3>
      <p className="cg-mute">Una cosa por turno: vender, colgar trofeos o comprar en una tienda. Tenés <b>${me.bucks}</b>.</p>
      <div className="seg" role="tablist">
        {(['sell', 'mount', 'shop'] as const).map((m) => (
          <button key={m} className={mode === m ? 'on' : ''} onClick={() => { setMode(m); setSel([]); setSlots({}); }}>{m === 'sell' ? 'Vender' : m === 'mount' ? 'Colgar' : 'Tiendas'}</button>
        ))}
      </div>
      {mode !== 'shop' && (
        mine.hand.length ? (
          <div className="cg-list">
            {mine.hand.map((h) => {
              const on = sel.includes(h.card); const s = SPECIES[h.sp];
              return (
                <button key={h.card} className={`item ${on ? 'on' : ''} ${s.kind === 'u' ? 'foul' : ''}`} aria-pressed={on} onClick={() => tog(h.card)}>
                  <b>{s.name}</b><span>{SIZE_NAME[s.size]} · {KIND_NAME[s.kind]} · vale {h.val}</span>
                  {mode === 'mount' && on && (
                    <span className="slots" onClick={(e) => e.stopPropagation()}>
                      {free.map((i) => (
                        <span key={i} role="button" tabIndex={0} className={`chip ${slots[h.card] === i ? 'on' : ''}`}
                          onClick={() => setSlots((o) => ({ ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== i)), [h.card]: i }))}>
                          Clavo ×{WALL_MULT[i]}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : <p className="cg-mute">No tenés nada en la bodega.</p>
      )}
      {mode === 'sell' && (
        <button className="btn" disabled={!hand.length} onClick={() => send({ t: 'sell', cards: sel })}>
          {hand.length ? `Vender por $${total}${foul ? ` (+${foul} ${plural(foul, 'culpa')})` : ''}` : 'Elegí qué vender'}
        </button>
      )}
      {mode === 'sell' && me.bucks + total > 10 && <p className="cg-mute small">Ojo: no podés tener más de $10, lo que sobre se pierde.</p>}
      {mode === 'mount' && (
        free.length ? (
          <button className="btn" disabled={!sel.length || sel.some((c) => slots[c] === undefined)} onClick={() => send({ t: 'mount', put: sel.map((c) => [c, slots[c]] as [number, number]) })}>
            {sel.length ? 'Colgar en la pared' : `Elegí hasta ${free.length} y su clavo`}
          </button>
        ) : <p className="cg-mute">La pared está llena.</p>
      )}
      {mode === 'shop' && <Shops view={view} api={api} />}
      <Confirm label="Pasar" armedLabel="Tocá de nuevo para pasar el día" onGo={() => send({ t: 'pass' })} />
    </section>
  );
}

function Shops({ view, api }: P) {
  const { me, mine, send } = useGame({ view, api });
  const deckN = { rod: view.decks.rod, reel: view.decks.reel, sup: view.decks.sup, tackle: view.bag.lead + view.bag.copper + view.bag.silver };
  return (
    <div className="shops">
      {mine.shopDisc > 0 && <p className="cg-mute small">Tenés ${mine.shopDisc} de descuento en la próxima tienda.</p>}
      {me.preserver && <button className="btn small gold" onClick={() => send({ t: 'preserver' })}>Usar el salvavidas: −${PRESERVER} en la próxima tienda</button>}
      {(['rod', 'reel', 'sup', 'tackle'] as Shop[]).map((s) => {
        const done = mine.shops.includes(s);
        return (
          <div key={s} className={`shop ${done ? 'done' : ''}`}>
            <b>{SHOP_NAME[s]}</b>
            <span className="cg-mute small">{done ? 'Ya fuiste hoy' : `Quedan ${deckN[s]}`}</span>
            <div className="tiers">
              {SHOP_COST.map((c, t) => {
                const cost = Math.max(0, c - mine.shopDisc);
                const [n, k] = SHOP_DRAW[s][t];
                const txt = s === 'tackle' ? `${n} ${plural(n, 'dado')}` : n === k ? `${n} carta` : `${k} de ${n}`;
                return (
                  <button key={t} className="btn small" disabled={done || me.bucks < cost || !deckN[s]} onClick={() => send({ t: 'shop', shop: s, tier: t })}>
                    ${cost}<small>{txt}</small>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- el mar ----------
function Sea({ view, api, onInfo }: P & { onInfo: (sp: string) => void }) {
  const { me, mine, send, myTurn } = useGame({ view, api });
  const [sel, setSel] = useState<number | null>(null);
  const canFish = myTurn && me.at === 'sea' && !view.hook && me.dice.some((d) => d.fresh);
  const rows = [1, 2, 3] as Depth[];
  return (
    <div className="sea">
      {rows.map((d) => {
        const boats = view.players.filter((p) => p.at === 'sea' && p.depth === d);
        return (
          <section key={d} className={`depth d${d}`}>
            <header>
              <span className="dn">{DEPTH_ROMAN[d]}</span><b>{DEPTH_NAME[d]}</b>
              <span className="boats">{boats.map((p) => <span key={p.id} className={`boat ${p.id === api.me ? 'me' : ''}`}><Boat h={14} />{who(api, p.id)}</span>)}</span>
            </header>
            <div className="shoals">
              {view.sea.map((s, i) => {
                if (s.d !== d) return null;
                const reach = d <= mine.reach;
                const top = s.top;
                const selHere = sel === i && canFish && reach;
                return (
                  <div key={i} className={`shoal ${!s.n ? 'empty' : ''} ${selHere ? 'sel' : ''} ${canFish && reach && s.n ? 'can' : ''}`}>
                    <button className="shoal-tap" disabled={!s.n} onClick={() => {
                      if (top && 'sp' in top && !(canFish && reach)) { onInfo(top.sp); return; }
                      setSel(sel === i ? null : i);
                    }}>
                      {!s.n ? <span className="cg-mute small">Vacío</span> : top && 'sp' in top ? (
                        <>
                          <Critter kind={SPECIES[top.sp].kind} size={SPECIES[top.sp].size} w={50} />
                          <span className="nm">{SPECIES[top.sp].name}</span>
                          <span className="nums">dif {mine.diffs[i] ?? top.diff} · vale {SPECIES[top.sp].val}</span>
                        </>
                      ) : top ? (
                        <>
                          <Shadow size={top.size} w={50} />
                          <span className="nm">{SIZE_NAME[top.size]}</span>
                          <span className="nums">dif {DIFF_RANGE[d][top.size][0]}–{DIFF_RANGE[d][top.size][1]}</span>
                        </>
                      ) : null}
                      <span className="cnt">{s.n}</span>
                    </button>
                    {selHere && s.n > 0 && (
                      <div className="shoal-act">
                        <button className="btn small" onClick={() => { setSel(null); send({ t: 'fish', shoal: i }); }}>Pescar</button>
                        {me.worms && top && !('sp' in top) && <button className="btn small ghost" onClick={() => { setSel(null); send({ t: 'worms', shoal: i }); }}>Espiar</button>}
                        {top && 'sp' in top && <button className="btn small ghost" onClick={() => onInfo(top.sp)}>Ver</button>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="cg-mute small center">Las sombras muestran el tamaño. Más grande y más hondo: más difícil y más valioso. Los engendros abundan abajo.</p>
    </div>
  );
}

// ---------- lo mío ----------
function Mine({ view, api, onInfo }: P & { onInfo: (sp: string) => void }) {
  const { me, mine, send, canUse } = useGame({ view, api });
  const [target, setTarget] = useState<{ kind: 'eat' | 'dink' | 'sup'; card: number } | null>(null);
  const [showRegrets, setShowRegrets] = useState(false);
  const row = madRow(me.regretN);
  const use = (kind: 'eat' | 'dink' | 'sup', card: number, effs: Eff[], die?: number) => {
    if (die === undefined && effs.some((e) => e.k === 'inc')) { setTarget({ kind, card }); return; }
    setTarget(null);
    if (kind === 'eat') send({ t: 'eat', card, die }); else send({ t: 'use', cat: kind, card, die });
  };
  const targetEffs = target ? (target.kind === 'eat' ? SPECIES[mine.hand.find((h) => h.card === target.card)?.sp ?? '']?.eat ?? [] : (target.kind === 'dink' ? DINKS : SUPPLIES)[target.card].effs) : [];

  return (
    <div className="mine">
      <div className="stats">
        <span><small>Plata</small><b>${me.bucks}</b></span>
        <span><small>Culpas</small><b>{me.regretN}</b></span>
        <span><small>Desvarío</small><b className="madn">{row.name}</b></span>
      </div>
      {target && (
        <section className="cg-box small">
          <p>¿Qué dado subís?</p>
          <DiceRow dice={me.dice} onToggle={(id) => use(target.kind, target.card, targetEffs, id)} />
          <button className="btn small ghost" onClick={() => setTarget(null)}>Cancelar</button>
        </section>
      )}

      <h3 className="sec">Dados</h3>
      <DiceRow dice={me.dice} />
      <p className="cg-mute small">Los gastados se ven apagados. Te entran hasta {row.max} frescos.</p>

      <h3 className="sec">Bodega <span className="count">{mine.hand.length}</span></h3>
      {mine.hand.length ? (
        <div className="cg-cards">
          {mine.hand.map((h) => {
            const s = SPECIES[h.sp];
            return (
              <CritterCard key={h.card} sp={h.sp} val={h.val} compact>
                <div className="row tight">
                  <button className="btn small ghost" onClick={() => onInfo(h.sp)}>Ver</button>
                  {s.eat && <button className="btn small" disabled={!canUse(s.eat)} onClick={() => use('eat', h.card, s.eat!)}>Comer</button>}
                </div>
              </CritterCard>
            );
          })}
        </div>
      ) : <p className="cg-mute">Vacía. Lo que pesques queda acá, escondido.</p>}

      <h3 className="sec">Pared de trofeos</h3>
      <div className="wall">
        {me.wall.map((sp, i) => (
          <div key={i} className="nail">
            <small>×{WALL_MULT[i]}</small>
            {sp ? <button className="linkish" onClick={() => onInfo(sp)}>{SPECIES[sp].name}</button> : <span className="cg-mute">libre</span>}
          </div>
        ))}
      </div>

      <h3 className="sec">Culpas <span className="count">{me.regretN} · pesan {mine.regretVal}</span></h3>
      <button className="btn small ghost" onClick={() => setShowRegrets(!showRegrets)}>{showRegrets ? 'Esconder mis culpas' : 'Ver mis culpas (tapá la pantalla)'}</button>
      {showRegrets && (
        <ul className="regrets">
          {mine.regrets.map((r) => <li key={r}><span className="w">{REGRETS[r][0]}</span>{REGRETS[r][1]}</li>)}
          {!mine.regrets.length && <li className="cg-mute">Ninguna. Por ahora.</li>}
          {!me.lifeboat && <li><span className="w">10</span>Te tiraste al gomón.</li>}
        </ul>
      )}
      <details className="madtable">
        <summary>Tabla de desvarío</summary>
        <table>
          <thead><tr><th>Culpas</th><th>De ley</th><th>Engendros</th><th>Dados</th></tr></thead>
          <tbody>
            {MADNESS.map((m, i) => (
              <tr key={m.name} className={m.name === row.name ? 'on' : ''}>
                <td>{m.min}{MADNESS[i + 1] ? `–${MADNESS[i + 1].min - 1}` : '+'} <small>{m.name}</small></td>
                <td>{m.f > 0 ? '+' : ''}{m.f}</td><td>{m.u > 0 ? '+' : ''}{m.u}</td><td>{m.max}{m.disc ? ' · tiendas −$1' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <h3 className="sec">Equipo</h3>
      <div className="cg-list">
        {me.rods.map((r) => <div key={'r' + r} className={`item static ${me.rod === r ? 'on' : ''}`}><b>{RODS[r].name}{me.rod === r ? ' · puesta' : ''}</b><span>{RODS[r].text}</span></div>)}
        {me.reels.map((r) => <div key={'l' + r} className={`item static ${me.reel === r ? 'on' : ''}`}><b>{REELS[r].name}{me.reel === r ? ' · puesto' : ''}</b><span>{REELS[r].text}</span></div>)}
        {mine.sups.map((c, i) => (
          <div key={'s' + i} className="item static">
            <b>{SUPPLIES[c].name}</b><span>{effsText(SUPPLIES[c].effs)}</span>
            <button className="btn small" disabled={!canUse(SUPPLIES[c].effs)} onClick={() => use('sup', c, SUPPLIES[c].effs)}>Usar</button>
          </div>
        ))}
        {mine.dinks.map((c, i) => (
          <div key={'d' + i} className="item static dink">
            <b>{DINKS[c].name} <small>resaca</small></b><span>{effsText(DINKS[c].effs)}</span>
            <button className="btn small" disabled={!canUse(DINKS[c].effs)} onClick={() => use('dink', c, DINKS[c].effs)}>Usar</button>
          </div>
        ))}
        {!me.rods.length && !me.reels.length && !mine.sups.length && !mine.dinks.length && <p className="cg-mute">Nada todavía. Las cañas, reeles y provisiones se compran en el muelle.</p>}
      </div>
      <div className="flags">
        <span className={me.worms ? 'on' : ''}>Lata de lombrices: {me.worms ? 'llena' : 'vacía'}</span>
        <span className={me.lifeboat ? 'on' : ''}>Gomón: {me.lifeboat ? 'disponible' : 'usado'}</span>
        <span className={me.preserver ? 'on' : ''}>Salvavidas: {me.preserver ? 'lo tenés' : 'no'}</span>
      </div>
    </div>
  );
}

// ---------- la mesa ----------
function Table({ view, api }: P) {
  return (
    <div className="mesa">
      <ul className="plist2">
        {view.order.map((id) => {
          const p: PubPlayer = pub(view, id);
          return (
            <li key={id} className={`${view.cur === id ? 'cur' : ''} ${p.passed ? 'passed' : ''}`}>
              <div className="pl-h">
                <b>{who(api, id)}</b>
                {view.first === id && <span className="tag">primero</span>}
                {p.preserver && <span className="tag">salvavidas</span>}
                <span className="grow" />
                <span className="where">{p.at === 'port' ? 'En el muelle' : `${DEPTH_ROMAN[p.depth]} · ${DEPTH_NAME[p.depth]}`}</span>
              </div>
              <div className="pl-s">
                <span>${p.bucks}</span>
                <span>{p.handN} en bodega</span>
                <span>{p.regretN} {plural(p.regretN, 'culpa')} · {madRow(p.regretN).name}</span>
                {p.passed && <span>pasó</span>}
              </div>
              <div className="dice mini">{p.dice.map((d) => <DieChip key={d.id} d={d} small />)}</div>
              {(p.rod !== null || p.reel !== null) && <p className="cg-mute small">{[p.rod !== null && RODS[p.rod].name, p.reel !== null && REELS[p.reel].name].filter(Boolean).join(' · ')}</p>}
              {p.wall.some(Boolean) && <p className="cg-mute small">Pared: {p.wall.filter(Boolean).map((sp) => SPECIES[sp!].name).join(', ')}</p>}
            </li>
          );
        })}
      </ul>
      <p className="cg-mute small">Bolsa: {view.bag.lead} de plomo, {view.bag.copper} de cobre, {view.bag.silver} de plata · Culpas en el mazo: {view.decks.regret} · Resaca: {view.decks.dink}</p>
      <h3 className="sec">Lo que pasó</h3>
      <ol className="cglog">{view.log.slice().reverse().map((l, i) => <li key={i}>{names(api, l)}</li>)}</ol>
    </div>
  );
}

// ---------- final ----------
function Final({ view, api }: P) {
  const res = view.final ?? []; const rk = ranks(res);
  const top = res[0]?.score ?? 0;
  const winners = res.filter((r) => r.score === top);
  const night = api.night ?? {};
  return (
    <div className="cg">
      <div className="final">
        <h2>{winners.length > 1 ? '¡Empate!' : winners[0]?.id === api.me ? '¡Ganaste!' : `¡Ganó ${api.name(winners[0]?.id ?? '')}!`}</h2>
        <p>{winners.length > 1 ? 'Desempata el que carga menos culpa; si siguen, el que tiene menos cartas de culpa.' : `Con ${top} ${plural(top, 'punto')}.`}</p>
      </div>
      <ol className="rank">
        {res.map((r, i) => (
          <li key={r.id} className={`cg-res ${rk[i] === 1 ? 'first' : ''}`}>
            <div className="cg-res-h">
              <span className="pos">{rk[i]}</span><span className="nm">{who(api, r.id)}</span>
              {night[r.id] ? <span className="nb">+{night[r.id]} noche</span> : null}
              <span className="sc">{r.score}</span>
            </div>
            <p className="cg-mute small">Bodega {r.hand} · pared {r.wall} · plata {r.bucks} · culpa {r.regretVal} ({r.regretN} {plural(r.regretN, 'carta')})</p>
            {r.lost && <p className="small lost">Cargaba la culpa más pesada: descolgó {SPECIES[r.lost].name}.</p>}
            {r.regrets.length > 0 && <details>
              <summary>{r.id === api.me ? 'Tus culpas' : 'Sus culpas'}</summary>
              <ul className="regrets">{r.regrets.map((x) => <li key={x}><span className="w">{REGRETS[x][0]}</span>{REGRETS[x][1]}</li>)}</ul>
            </details>}
          </li>
        ))}
      </ol>
      <p className="hint">Ahora cada uno cuenta su historia de culpas en voz alta, si se anima.</p>
      <div className="actions">
        {api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}
      </div>
    </div>
  );
}

/** Vibra cuando te toca o cambia el día; nada depende de datos secretos. */
export function feedback(prev: View, v: View, api: GameApi) {
  if (!v.ev || (prev.ev && prev.ev.n === v.ev.n)) return;
  const e = v.ev;
  if (e.type === 'turn' && e.who === api.me) { fx.vib(40); fx.play('bubble'); }
  else if (e.type === 'catch' && e.who === api.me) fx.play('blue');
  else if (e.type === 'miss' && e.who === api.me) fx.play('red');
  else if (e.type === 'day') fx.vib([20, 40, 20]);
  else if (e.type === 'end') { fx.vib([30, 60, 30, 60, 80]); if (api.isHost) fx.play('chime'); }
}
