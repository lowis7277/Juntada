// Pantalla de Deep Regrets: arriba los jugadores, después el Mar (3×3 cardúmenes), el anzuelo,
// las preguntas que te tocan y abajo tu bote: dados, mano, Remordimientos, objetos y acciones.
import { useEffect, useState, type ReactNode } from 'react';
import type { GameApi, PlayerId } from '../../core/types';
import { Ficha, GameHeader, Sheet } from '../../components/ui';
import { Peek } from '../../components/Peek';
import { fx } from '../../lib/fx';
import { DAYS, DIFF_RANGE, FISH_BY_ID, ITEM_BY_ID, MOUNTS, SHOP_PRICES, SIZE_NAME, madness } from './cards';
import { DieFace, FishBack, FishCard, FishInfo, ItemCard, ItemIcon, ItemInfo, RegretCard } from './art';
import { SHOP_KEEP, SHOP_LOOK, shopDiscount, type Action, type PlayerView, type ShopKind, type View } from './logic';
import type { Ask, Card, Die, Opt } from './engine';
import './deepregrets.css';

type P = { view: View; api: GameApi };
type NoTi<T> = T extends unknown ? Omit<T, 'ti'> : never;
type Send = NoTi<Exclude<Action, { t: 'ans' }>>;
const send = (api: GameApi, v: View, a: Send) => api.send({ ...a, ti: v.ti });
export const fmt = (api: GameApi, t: string) => t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => api.name(id));
const ROMAN = ['I', 'II', 'III'];
const shoalName = (s: number) => `${ROMAN[Math.floor(s / 3)]}·${(s % 3) + 1}`;
const where = (p: PlayerView) => (p.loc === 'port' ? 'Puerto' : `Mar ${ROMAN[p.depth - 1]}`);
const sumDice = (ds: Die[]) => ds.reduce((a, d) => a + d.v, 0);
const fishValue = (id: string, regrets: number) => {
  const f = FISH_BY_ID[id];
  if (!f || f.value === null) return null;
  const m = madness(regrets);
  return Math.max(0, f.value + (f.foul ? m.foul : m.fair));
};

type Mode = null | 'worms' | 'skull' | 'sell' | 'mount';

export function Screen({ view, api }: P) {
  const [mode, setMode] = useState<Mode>(null);
  const [sheet, setSheet] = useState<null | { k: 'player'; p: PlayerId } | { k: 'shop' } | { k: 'dive' } | { k: 'coffin' } | { k: 'grave' } | { k: 'fish'; c: Card } | { k: 'item'; c: Card }>(null);
  const me = view.players.find((p) => p.id === api.me);
  // Si cambia el turno o la fase, se cancela lo que estabas eligiendo.
  useEffect(() => { setMode(null); }, [view.cur, view.phase, view.turnNo]);
  if (view.final) return <Final view={view} api={api} />;
  const myTurn = view.cur === api.me && view.phase === 'act';
  return (
    <div className="dr">
      <Header view={view} api={api} onGrave={() => setSheet({ k: 'grave' })} />
      <Players view={view} api={api} onOpen={(p) => setSheet({ k: 'player', p })} />
      {view.ask && <AskPanel key={view.ask.id} ask={view.ask} view={view} api={api} />}
      {!view.ask && view.waiting.length > 0 && <p className="dr-wait">{fmt(api, view.waiting[0].pub)}…</p>}
      {view.hook && <HookPanel view={view} api={api} />}
      <Sea view={view} api={api} mode={mode} onDone={() => setMode(null)} />
      {me && myTurn && !view.hook && !view.ask && <Actions view={view} api={api} me={me} mode={mode} setMode={setMode} open={(k) => setSheet({ k } as never)} />}
      {me && view.mine && <Mine view={view} api={api} me={me} mode={mode} setMode={setMode} onFish={(c) => setSheet({ k: 'fish', c })} onItem={(c) => setSheet({ k: 'item', c })} />}
      <Notes view={view} />
      <Log view={view} api={api} />
      <Sheet open={sheet?.k === 'player'} onClose={() => setSheet(null)} title={sheet?.k === 'player' ? api.name(sheet.p) : ''}>
        {sheet?.k === 'player' && <PlayerDetail view={view} api={api} p={sheet.p} />}
      </Sheet>
      <Sheet open={sheet?.k === 'shop'} onClose={() => setSheet(null)} title="Tiendas del Puerto">
        {sheet?.k === 'shop' && me && <Shop view={view} api={api} me={me} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet?.k === 'dive'} onClose={() => setSheet(null)} title="Tirar plomadas">
        {sheet?.k === 'dive' && me && <Dive view={view} api={api} me={me} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet?.k === 'coffin'} onClose={() => setSheet(null)} title="Ataúd de hierro">
        {sheet?.k === 'coffin' && <Coffin view={view} api={api} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet?.k === 'grave'} onClose={() => setSheet(null)} title="Cementerios">
        {sheet?.k === 'grave' && <Grave view={view} />}
      </Sheet>
      <Sheet open={sheet?.k === 'fish'} onClose={() => setSheet(null)}>
        {sheet?.k === 'fish' && <FishSheet view={view} api={api} c={sheet.c} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet?.k === 'item'} onClose={() => setSheet(null)}>
        {sheet?.k === 'item' && <ItemSheet view={view} api={api} c={sheet.c} onDone={() => setSheet(null)} />}
      </Sheet>
    </div>
  );
}

// ---------- encabezado y jugadores ----------
function Header({ view, api, onGrave }: P & { onGrave: () => void }) {
  const title = view.phase === 'muster' ? 'Refresco' : view.phase === 'ring' ? 'Salvavidas' : view.phase === 'declare' ? 'Mar o Puerto'
    : view.cur === api.me ? 'Tu turno' : view.cur ? `Juega ${api.name(view.cur)}` : 'Deep Regrets';
  return (
    <GameHeader
      eyebrow={`${DAYS[view.day - 1]} · día ${view.day} de 6${view.extra !== null ? ` · últimos turnos: ${view.extra}` : ''}`}
      title={title}
      right={<button type="button" className="iconbtn" aria-label="Cementerios y mazos" onClick={onGrave}><ItemIcon kind="supply" /></button>}
    />
  );
}

function Players({ view, api, onOpen }: P & { onOpen: (p: PlayerId) => void }) {
  return (
    <div className="dr-players">
      {view.seats.map((id) => {
        const p = view.players.find((x) => x.id === id)!;
        return (
          <button key={id} type="button" className={`dr-pl ${view.cur === id ? 'cur' : ''} ${p.passed ? 'passed' : ''}`} onClick={() => onOpen(id)}>
            <Ficha look={api.look(id)} s={30} crown={view.first === id} />
            <span className="dr-pl-n">{id === api.me ? 'Vos' : api.name(id)}</span>
            <span className="dr-pl-w">{where(p)}{p.passed ? ' · pasó' : ''}</span>
            <span className="dr-pl-s">
              <b>{p.bucks}$</b> · <span title="Cartas de remordimiento">{p.regrets}R</span> · <span title="Peces en la mano">{p.hand}🐟</span>
              {view.ring === id && <span title="Tiene el salvavidas"> · 🛟</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function PlayerDetail({ view, api, p }: P & { p: PlayerId }) {
  const pl = view.players.find((x) => x.id === p)!;
  const m = madness(pl.regrets);
  return (
    <div className="dr-detail">
      <p className="sub">{where(pl)} · {pl.bucks}$ · {pl.regrets} remordimientos (locura {m.level}: justos {sign(m.fair)}, malditos {sign(m.foul)}, máx. {m.maxDice} dados) · {pl.hand} peces en la mano</p>
      <p className="sub">Lata de lombrices {pl.worms ? 'boca arriba' : 'usada'} · Bote {pl.lifeboat ? 'sin usar' : 'usado (+10)'}{view.ring === p ? ' · tiene el salvavidas' : ''}</p>
      <h3 className="dr-h">Dados</h3>
      <DiceRow fresh={pl.fresh} spent={pl.spent} />
      <h3 className="dr-h">Montados</h3>
      <Mounted pl={pl} />
      {pl.shown.length > 0 && (<><h3 className="dr-h">A la vista</h3><div className="dr-fishrow">{pl.shown.map((c) => <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />}><FishCard id={c.id} small /></Peek>)}</div></>)}
      <h3 className="dr-h">Objetos</h3>
      <Items view={view} api={api} pl={pl} />
    </div>
  );
}
const sign = (n: number) => (n > 0 ? `+${n}` : String(n));

function DiceRow({ fresh, spent, sel, onTap }: { fresh: Die[]; spent?: Die[]; sel?: string[]; onTap?: (d: Die) => void }) {
  return (
    <div className="dr-dice">
      {fresh.map((d) => (
        <button key={d.id} type="button" className={`dr-diebtn ${sel?.includes(d.id) ? 'sel' : ''}`} disabled={!onTap} onClick={() => onTap?.(d)}>
          <DieFace kind={d.kind} v={d.v} />
        </button>
      ))}
      {spent && spent.length > 0 && <span className="dr-spent">{spent.map((d) => <DieFace key={d.id} kind={d.kind} v={d.v} s={26} dim />)}</span>}
      {!fresh.length && <span className="sub">Sin dados frescos</span>}
    </div>
  );
}

function Mounted({ pl }: { pl: PlayerView }) {
  return (
    <div className="dr-mounts">
      {pl.mounted.map((c, i) => (
        <div key={i} className="dr-mount">
          <span className="dr-mount-x">×{MOUNTS[i]}</span>
          {c ? <Peek label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />}><FishCard id={c.id} small /></Peek> : <span className="dr-mount-e">vacío</span>}
        </div>
      ))}
      {pl.cloche && <div className="dr-mount"><span className="dr-mount-x">Campana</span><FishCard id={pl.cloche.id} small /></div>}
    </div>
  );
}

function Items({ view, api, pl, onItem }: P & { pl: PlayerView; onItem?: (c: Card) => void }) {
  const all = pl.items.concat(pl.dinks);
  if (!all.length) return <p className="sub">Nada todavía.</p>;
  return (
    <div className="dr-items">
      {all.map((c) => {
        const on = pl.rod === c.uid || pl.reel === c.uid;
        return (
          <Peek key={c.uid} label={ITEM_BY_ID[c.id].name} info={<ItemInfo id={c.id} />} onTap={onItem ? () => onItem(c) : undefined}>
            <ItemCard id={c.id} on={on} />
          </Peek>
        );
      })}
      {view && api && null}
    </div>
  );
}

// ---------- preguntas ----------
function AskPanel({ ask, view, api }: P & { ask: Ask }) {
  const [sel, setSel] = useState<string[]>([]);
  const single = ask.min === 1 && ask.max === 1;
  const answer = (pick: string[]) => { fx.vib(10); api.send({ t: 'ans', id: ask.id, pick }); };
  const tap = (o: Opt) => {
    if (single) { answer([o.k]); return; }
    setSel((s) => (s.includes(o.k) ? s.filter((x) => x !== o.k) : s.length < ask.max ? [...s, o.k] : s));
  };
  const ok = sel.length >= ask.min && sel.length <= ask.max;
  return (
    <section className="dr-ask" aria-live="polite">
      <h2>{fmt(api, ask.title)}</h2>
      {ask.text && <p className="dr-ask-t">{fmt(api, ask.text)}</p>}
      {ask.show && <div className="dr-fishrow">{ask.show.map((id) => FISH_BY_ID[id] && <Peek key={id} label={FISH_BY_ID[id].name} info={<FishInfo id={id} />}><FishCard id={id} small /></Peek>)}</div>}
      <div className={`dr-opts ${ask.opts.some((o) => o.kind === 'text' || o.kind === 'player') ? 'col' : ''}`}>
        {ask.opts.map((o) => {
          const i = sel.indexOf(o.k);
          return (
            <OptBtn key={o.k} o={o} api={api} view={view} sel={i >= 0} n={ask.ordered && i >= 0 ? i + 1 : undefined} onTap={() => tap(o)} />
          );
        })}
      </div>
      {!single && (
        <button type="button" className="btn" disabled={!ok} onClick={() => answer(sel)}>
          {sel.length === 0 && ask.min === 0 ? 'Ninguno' : ask.ordered ? 'Listo (en este orden)' : 'Listo'}
        </button>
      )}
      {!single && ask.max > 1 && <p className="hint">{ask.min === ask.max ? `Elegí ${ask.min}.` : `Elegí de ${ask.min} a ${ask.max}.`}{ask.ordered ? ' El orden importa.' : ''}</p>}
    </section>
  );
}

function OptBtn({ o, api, view, sel, n, onTap }: { o: Opt; api: GameApi; view: View; sel: boolean; n?: number; onTap: () => void }) {
  const cls = `dr-opt k-${o.kind ?? 'text'} ${sel ? 'sel' : ''}`;
  let body: ReactNode;
  if (o.kind === 'die' && o.die) body = <><DieFace kind={o.die.kind} v={o.die.v} /><small>{o.sub}</small></>;
  else if (o.kind === 'reg') body = <RegretCard v={o.reg ?? null} />;
  else if (o.kind === 'player' && o.pid) body = <><Ficha look={api.look(o.pid)} s={28} /><b>{o.pid === api.me ? 'Vos' : api.name(o.pid)}</b></>;
  else if (o.kind === 'shoal' && o.shoal !== undefined) {
    const t = view.sea[o.shoal].top;
    body = <><b>{o.label}</b><small>{t ? (t.id ? FISH_BY_ID[t.id].name : `${SIZE_NAME[t.size]}, boca abajo`) : 'vacío'}</small></>;
  } else if (o.kind === 'fish' && o.fish) {
    return <Peek className={cls} label={o.label} info={<FishInfo id={o.fish} />} onTap={onTap}>{n && <span className="dr-n">{n}</span>}<FishCard id={o.fish} small /></Peek>;
  } else if (o.kind === 'item' && o.item) {
    return <Peek className={cls} label={o.label} info={<ItemInfo id={o.item} />} onTap={onTap}>{n && <span className="dr-n">{n}</span>}<ItemCard id={o.item} /></Peek>;
  } else body = <><b>{fmt(api, o.label)}</b>{o.sub && <small>{o.sub}</small>}</>;
  return <button type="button" className={cls} onClick={onTap}>{n && <span className="dr-n">{n}</span>}{body}</button>;
}

// ---------- el anzuelo ----------
function HookPanel({ view, api }: P) {
  const h = view.hook!;
  const mine = h.p === api.me && !view.ask && view.can.free;
  const me = view.players.find((p) => p.id === api.me);
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => { setSel([]); }, [h.uid]);
  if (!h.id) return null;
  const cost = h.cost;
  const f = FISH_BY_ID[h.id];
  const costText = cost ? `Dificultad ${cost.diff}${cost.exact !== null && (cost.diff > 0 || cost.mustPay) ? ` · exactamente ${cost.exact} ${cost.exact === 1 ? 'dado' : 'dados'}` : ''}` : '';
  if (!mine || !me) {
    return (
      <section className="dr-hook other">
        <FishCard id={h.id} small />
        <p><b>{api.name(h.p)}</b> tiene {f.name} en el anzuelo ({shoalName(h.s)}). {costText}.</p>
      </section>
    );
  }
  const free = !!cost && cost.diff === 0 && !(cost.exact !== null && cost.mustPay);
  const dice = me.fresh.filter((d) => sel.includes(d.id));
  const total = sumDice(dice);
  const valid = !!cost && (free ? sel.length === 0 : sel.length > 0 && total >= cost.diff && (cost.exact === null || sel.length === cost.exact));
  const hand = view.mine?.hand ?? [];
  const a = f.auto;
  const autos = a ? hand.filter((c) => {
    const d = FISH_BY_ID[c.id];
    if (a.kind === 'showSize') return h.fresh && d.size === a.size;
    if (a.kind === 'showShark') return h.fresh && !!d.shark;
    if (a.kind === 'showFish') return d.id === a.fish;
    return d.size === a.size;
  }) : [];
  const reducers = me.dinks.concat(me.items).filter((c) => ITEM_BY_ID[c.id].onHook);
  const lowest = me.fresh.slice().sort((x, y) => x.v - y.v)[0];
  const dinkDie = sel.length === 1 ? sel[0] : lowest?.id ?? null;
  return (
    <section className="dr-hook">
      <div className="dr-hook-top">
        <Peek label={f.name} info={<FishInfo id={h.id} />}><FishCard id={h.id} diff={cost?.diff} /></Peek>
        <div>
          <p className="eyebrow">En tu anzuelo · {shoalName(h.s)}</p>
          <p className="dr-cost">{costText}</p>
          {h.red > 0 && <p className="sub">Ya bajaste {h.red}.</p>}
          {!free && <p className="sub">Elegí dados que sumen al menos {cost?.diff}. Llevás {total}.</p>}
        </div>
      </div>
      {!free && <DiceRow fresh={me.fresh} sel={sel} onTap={(d) => setSel((s) => (s.includes(d.id) ? s.filter((x) => x !== d.id) : [...s, d.id]))} />}
      <button type="button" className="btn" disabled={!valid} onClick={() => send(api, view, { t: 'pay', dice: free ? [] : sel })}>{free ? 'Atraparlo gratis' : `Atraparlo (${total})`}</button>
      {autos.map((c) => (
        <button key={c.uid} type="button" className="btn blue small" onClick={() => send(api, view, { t: 'auto', uid: c.uid })}>
          {a?.kind === 'discardSize' ? 'Descartar' : 'Mostrar'} {FISH_BY_ID[c.id].name} y atraparlo gratis
        </button>
      ))}
      <div className="row">
        {view.ring === api.me && <button type="button" className="btn blue small" onClick={() => send(api, view, { t: 'ring' })}>🛟 Salvavidas −2</button>}
        <button type="button" className="btn ghost small" onClick={() => send(api, view, { t: 'dink', die: me.fresh.length ? dinkDie : null })}>
          {me.fresh.length ? `Soltarlo: gastás un ${sel.length === 1 ? 'dado elegido' : `dado de ${lowest?.v}`} y robás un cachivache` : 'Soltarlo'}
        </button>
      </div>
      {reducers.length > 0 && (
        <div className="dr-items">
          {reducers.map((c) => (
            <Peek key={c.uid} label={ITEM_BY_ID[c.id].name} info={<ItemInfo id={c.id} />} onTap={() => send(api, view, { t: 'use', uid: c.uid })}>
              <ItemCard id={c.id} />
            </Peek>
          ))}
        </div>
      )}
      {reducers.length > 0 && <p className="hint">Tocá un cachivache u objeto para bajar la dificultad.</p>}
    </section>
  );
}

// ---------- el Mar ----------
function Sea({ view, api, mode, onDone }: P & { mode: Mode; onDone: () => void }) {
  const me = view.players.find((p) => p.id === api.me);
  const pick = mode === 'worms' || mode === 'skull';
  return (
    <section className="dr-sea">
      <div className="dr-sea-h">
        <span className="eyebrow">El Mar{view.plug ? ' · El Tapón' : ''}</span>
        {pick && <span className="dr-pickhint">{mode === 'worms' ? 'Tocá un cardumen para espiar con tu lata de lombrices' : 'Tocá un cardumen para espiar con la Calavera'}</span>}
      </div>
      {[0, 1, 2].map((d) => (
        <div key={d} className={`dr-row d${d + 1}`}>
          <span className="dr-row-l">{ROMAN[d]}{me && me.loc === 'sea' && me.depth === d + 1 ? ' ⛵' : ''}</span>
          {[0, 1, 2].map((c) => {
            const s = d * 3 + c;
            const sh = view.sea[s];
            const t = sh.top;
            const can = view.can.cast.includes(s) && !mode;
            const canPick = pick && t && !t.up;
            const hooked = view.hook?.s === s;
            const onTap = canPick ? () => { send(api, view, mode === 'worms' ? { t: 'worms', s } : { t: 'skull', s }); onDone(); } : can ? () => send(api, view, { t: 'cast', s }) : undefined;
            const info = t ? (t.id ? <FishInfo id={t.id} extra={`${shoalName(s)} · quedan ${sh.n}${t.up ? '' : ' · lo espiaste'}`} /> : (
              <div className="dr-info"><FishBack depth={d + 1} size={t.size} /><div className="dr-info-t"><p><b>{shoalName(s)}</b>: {sh.n} peces.</p><p>Arriba hay un pez {SIZE_NAME[t.size]} boca abajo. Dificultad esperable: {DIFF_RANGE[(d + 1) as 1 | 2 | 3][t.size]} (salvo que sea un evento).</p></div></div>
            )) : <p>{shoalName(s)}: vacío.</p>;
            return (
              <Peek key={c} label={`Cardumen ${shoalName(s)}`} info={info} onTap={onTap} className={`dr-shoal ${can || canPick ? 'can' : ''} ${hooked ? 'hooked' : ''} ${!t ? 'empty' : ''}`}>
                {t ? (t.id ? <FishCard id={t.id} small /> : <FishBack depth={d + 1} size={t.size} />) : <span className="dr-empty">vacío</span>}
                {t && <span className="dr-shoal-n">{sh.n}</span>}
                {t?.id && !t.up && <span className="dr-shoal-k" title="Lo espiaste">👁</span>}
                {sh.known.length > 0 && <span className="dr-shoal-k2" title="Conocés otros peces de este cardumen">+{sh.known.length}👁</span>}
              </Peek>
            );
          })}
        </div>
      ))}
      {view.can.cast.length > 0 && !mode && <p className="hint">Tocá un cardumen para lanzar. Mantené apretado para ver la carta.</p>}
    </section>
  );
}

// ---------- acciones del turno ----------
function Actions({ view, api, me, mode, setMode, open }: P & { me: PlayerView; mode: Mode; setMode: (m: Mode) => void; open: (k: 'shop' | 'dive' | 'coffin') => void }) {
  const main = view.can.main;
  const hasCoffin = me.shown.some((c) => FISH_BY_ID[c.id].display === 'coffin');
  const hasSkull = me.shown.some((c) => FISH_BY_ID[c.id].display === 'skull');
  if (mode === 'sell' || mode === 'mount') return null;
  if (mode) return <div className="dr-actions"><button type="button" className="btn ghost small" onClick={() => setMode(null)}>Cancelar</button></div>;
  return (
    <section className="dr-actions">
      {me.loc === 'sea' ? (
        <>
          {main && !view.can.cast.length && <p className="hint">{me.fresh.length ? 'No hay cardúmenes a tu alcance.' : 'Sin dados frescos no podés pescar.'}</p>}
          <div className="row">
            {main && me.depth < 3 && me.fresh.length > 0 && <button type="button" className="btn blue small" onClick={() => open('dive')}>Plomadas ⬇</button>}
            {main && me.worms && <button type="button" className="btn blue small" onClick={() => setMode('worms')}>Lata de lombrices</button>}
          </div>
          {main && me.lifeboat && <ArmBtn className="btn ghost small" armedText="Tocá de nuevo: al final suma 10 a tus remordimientos" onGo={() => send(api, view, { t: 'lifeboat' })}>Abandonar el barco (bote)</ArmBtn>}
        </>
      ) : main && (
        <>
          <div className="row">
            <button type="button" className="btn" onClick={() => setMode('sell')} disabled={!(view.mine?.hand.length || me.shown.length)}>Vender</button>
            <button type="button" className="btn" onClick={() => setMode('mount')} disabled={!(view.mine?.hand.length || me.shown.length) || me.mounted.every(Boolean)}>Montar</button>
          </div>
          <button type="button" className="btn blue" onClick={() => open('shop')}>Ir a las tiendas</button>
        </>
      )}
      <div className="row">
        {hasSkull && <button type="button" className="btn ghost small" onClick={() => setMode('skull')}>Calavera susurrante</button>}
        {hasCoffin && <button type="button" className="btn ghost small" onClick={() => open('coffin')}>Ataúd de hierro</button>}
      </div>
      {main && <ArmBtn className="btn ghost" armedText="Tocá de nuevo para pasar hasta mañana" onGo={() => send(api, view, { t: 'pass' })}>Pasar</ArmBtn>}
    </section>
  );
}

function Dive({ view, api, me, onDone }: P & { me: PlayerView; onDone: () => void }) {
  const [sel, setSel] = useState<string[]>([]);
  const max = 3 - me.depth;
  return (
    <div className="dr-detail">
      <p>Gastá un dado cualquiera por cada profundidad que bajás. Estás en la {ROMAN[me.depth - 1]}.</p>
      <DiceRow fresh={me.fresh} sel={sel} onTap={(d) => setSel((s) => (s.includes(d.id) ? s.filter((x) => x !== d.id) : s.length < max ? [...s, d.id] : s))} />
      <button type="button" className="btn" disabled={!sel.length} onClick={() => { send(api, view, { t: 'dive', dice: sel }); onDone(); }}>
        {sel.length ? `Bajar a la ${ROMAN[me.depth - 1 + sel.length]}` : 'Elegí dados'}
      </button>
    </div>
  );
}

function Coffin({ view, api, onDone }: P & { onDone: () => void }) {
  const [sel, setSel] = useState<string[]>([]);
  const [to, setTo] = useState<PlayerId | null>(null);
  const regs = view.mine?.regrets ?? [];
  return (
    <div className="dr-detail">
      <p>Ofrecé hasta 2 de tus remordimientos a otro jugador. Si acepta, refresca un dado.</p>
      <div className="dr-opts">
        {regs.map((r) => (
          <button key={r.uid} type="button" className={`dr-opt k-reg ${sel.includes(r.uid) ? 'sel' : ''}`} onClick={() => setSel((s) => (s.includes(r.uid) ? s.filter((x) => x !== r.uid) : s.length < 2 ? [...s, r.uid] : s))}>
            <RegretCard v={r.v} />
          </button>
        ))}
      </div>
      <div className="dr-opts col">
        {view.seats.filter((p) => p !== api.me).map((p) => (
          <button key={p} type="button" className={`dr-opt k-player ${to === p ? 'sel' : ''}`} onClick={() => setTo(p)}><Ficha look={api.look(p)} s={28} /><b>{api.name(p)}</b></button>
        ))}
      </div>
      <button type="button" className="btn" disabled={!sel.length || !to} onClick={() => { send(api, view, { t: 'coffin', to: to!, regs: sel }); onDone(); }}>Ofrecer</button>
    </div>
  );
}

/** Botón de dos toques para lo que no tiene vuelta atrás. */
function ArmBtn({ className, armedText, onGo, children }: { className: string; armedText: string; onGo: () => void; children: ReactNode }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  return <button type="button" className={armed ? `${className} armed` : className} onClick={() => { if (armed) { setArmed(false); onGo(); } else setArmed(true); }}>{armed ? armedText : children}</button>;
}

// ---------- tu bote ----------
function Mine({ view, api, me, mode, setMode, onFish, onItem }: P & { me: PlayerView; mode: Mode; setMode: (m: Mode) => void; onFish: (c: Card) => void; onItem: (c: Card) => void }) {
  const mine = view.mine!;
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => { setSel([]); }, [mode]);
  const selling = mode === 'sell' || mode === 'mount';
  const pool = mine.hand.concat(me.shown.filter((c) => FISH_BY_ID[c.id].value !== null));
  const emptySlots = [0, 1, 2].filter((i) => !me.mounted[i]);
  const tapFish = (c: Card) => {
    if (!selling) { onFish(c); return; }
    if (FISH_BY_ID[c.id].value === null) return;
    setSel((s) => (s.includes(c.uid) ? s.filter((x) => x !== c.uid) : mode === 'mount' && s.length >= emptySlots.length ? s : [...s, c.uid]));
  };
  const total = sel.reduce((a, u) => a + (fishValue(pool.find((c) => c.uid === u)?.id ?? '', me.regrets) ?? 0), 0);
  const foul = sel.filter((u) => FISH_BY_ID[pool.find((c) => c.uid === u)?.id ?? '']?.foul).length;
  const m = madness(me.regrets);
  return (
    <section className="dr-mine">
      <div className="dr-mine-h">
        <h2>Tu bote</h2>
        <span className="dr-mine-s">{where(me)} · <b>{me.bucks}$</b></span>
      </div>
      <DiceRow fresh={me.fresh} spent={me.spent} />
      <p className="sub">Máx. {m.maxDice} dados frescos · locura {m.level}: justos {sign(m.fair)}, malditos {sign(m.foul)}{m.discount ? ', tiendas −1 $' : ''}</p>
      <h3 className="dr-h">Remordimientos <small>({mine.regrets.length} cartas · valor {mine.regretValue}{me.lifeboat ? '' : ', con el bote'})</small></h3>
      <div className="dr-regs">
        {mine.regrets.length ? mine.regrets.map((r) => <RegretCard key={r.uid} v={r.v} small />) : <span className="sub">Ninguno. Por ahora.</span>}
      </div>
      <h3 className="dr-h">Tu mano <small>(secreta)</small></h3>
      {selling && <p className="note">{mode === 'sell' ? 'Tocá los peces que vendés.' : `Tocá hasta ${emptySlots.length} peces para montar (van a los lugares vacíos en orden).`}</p>}
      <div className="dr-fishrow">
        {pool.length ? pool.map((c) => (
          <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} extra={fishValue(c.id, me.regrets) !== null ? `Hoy vale ${fishValue(c.id, me.regrets)}$.` : undefined} />} onTap={() => tapFish(c)} className={sel.includes(c.uid) ? 'sel' : ''}>
            <FishCard id={c.id} small value={fishValue(c.id, me.regrets)} />
            {me.shown.some((x) => x.uid === c.uid) && <span className="dr-tag">a la vista</span>}
          </Peek>
        )) : <span className="sub">Sin peces.</span>}
      </div>
      {mode === 'sell' && (
        <div className="row">
          <button type="button" className="btn" disabled={!sel.length} onClick={() => { send(api, view, { t: 'sell', fish: sel }); setMode(null); }}>Vender por {total}${foul ? ` (+${foul} remordimiento${foul > 1 ? 's' : ''})` : ''}</button>
          <button type="button" className="btn ghost small" onClick={() => setMode(null)}>Cancelar</button>
        </div>
      )}
      {mode === 'mount' && (
        <div className="row">
          <button type="button" className="btn" disabled={!sel.length} onClick={() => { send(api, view, { t: 'mount', put: sel.map((uid, i) => ({ uid, slot: emptySlots[i] })) }); setMode(null); }}>Montar {sel.length || ''}</button>
          <button type="button" className="btn ghost small" onClick={() => setMode(null)}>Cancelar</button>
        </div>
      )}
      <h3 className="dr-h">Montados</h3>
      <Mounted pl={me} />
      {me.shown.filter((c) => FISH_BY_ID[c.id].value === null).length > 0 && (
        <>
          <h3 className="dr-h">A la vista</h3>
          <div className="dr-fishrow">{me.shown.filter((c) => FISH_BY_ID[c.id].value === null).map((c) => <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />}><FishCard id={c.id} small /></Peek>)}</div>
        </>
      )}
      <h3 className="dr-h">Objetos <small>(tocá para usar)</small></h3>
      <Items view={view} api={api} pl={me} onItem={onItem} />
    </section>
  );
}

function FishSheet({ view, api, c, onDone }: P & { c: Card; onDone: () => void }) {
  const f = FISH_BY_ID[c.id];
  const me = view.players.find((p) => p.id === api.me)!;
  const hasCloche = me.items.some((x) => ITEM_BY_ID[x.id].special === 'cloche') && !me.cloche;
  const inHand = view.mine?.hand.some((x) => x.uid === c.uid);
  return (
    <div className="dr-detail">
      <FishInfo id={c.id} />
      {inHand && f.eat?.length && <button type="button" className="btn" disabled={!view.can.free} onClick={() => { send(api, view, { t: 'eat', uid: c.uid }); onDone(); }}>Comerlo</button>}
      {inHand && hasCloche && f.size === 'S' && <button type="button" className="btn blue" disabled={!view.can.free} onClick={() => { send(api, view, { t: 'cloche', uid: c.uid }); onDone(); }}>Ponerlo bajo la campana de cristal</button>}
      {!view.can.free && <p className="hint">Se puede usar en tu turno.</p>}
    </div>
  );
}

function ItemSheet({ view, api, c, onDone }: P & { c: Card; onDone: () => void }) {
  const it = ITEM_BY_ID[c.id];
  const me = view.players.find((p) => p.id === api.me)!;
  const hookMine = view.hook?.p === api.me;
  let why: string | null = null;
  if (!it.use?.length) why = it.kind === 'rod' ? 'Las cañas se equipan al declarar.' : it.special === 'cloche' ? 'Tocá un pez chico de tu mano para ponerlo bajo la campana de cristal.' : 'No se usa: es pasivo o no hace nada.';
  else if (it.onShop && !it.onHook) why = 'Se usa al comprar en una tienda.';
  else if (it.onHook && !hookMine) why = 'Se usa con un pez en tu anzuelo.';
  else if (it.kind === 'reel' && me.reel !== c.uid) why = 'Tiene que estar equipado.';
  else if (it.kind === 'reel' && me.reelUsed) why = 'Ya lo usaste hoy.';
  else if (it.where && it.where !== me.loc) why = it.where === 'port' ? 'Solo en el Puerto.' : 'Solo en el Mar.';
  else if (!view.can.free) why = 'Se puede usar en tu turno.';
  return (
    <div className="dr-detail">
      <ItemInfo id={c.id} />
      {me.rod === c.uid || me.reel === c.uid ? <p className="sub">Equipado.</p> : null}
      {why ? <p className="hint">{why}</p> : <button type="button" className="btn" onClick={() => { send(api, view, { t: 'use', uid: c.uid }); onDone(); }}>Usar</button>}
    </div>
  );
}

// ---------- tiendas ----------
const SHOP_NAME: Record<ShopKind, string> = { rod: 'Cañas', reel: 'Reeles', supply: 'Provisiones', dice: 'Dados' };
function shopWhat(k: ShopKind, i: number) {
  if (k === 'dice') return SHOP_KEEP.dice[i] === 1 ? '1 dado' : `${SHOP_KEEP.dice[i]} dados`;
  if (i === 0) return '1 carta';
  return `mirás ${SHOP_LOOK[i]}, te quedás ${SHOP_KEEP[k][i]}`;
}
function Shop({ view, api, me, onDone }: P & { me: PlayerView; onDone: () => void }) {
  const [disc, setDisc] = useState<string[]>([]);
  const [ring, setRing] = useState(false);
  const discounts = me.dinks.concat(me.items).filter((c) => shopDiscount(c) > 0);
  const off = madness(me.regrets).discount + disc.reduce((a, u) => a + shopDiscount(discounts.find((c) => c.uid === u)!), 0) + (ring ? 2 : 0);
  return (
    <div className="dr-detail">
      <p className="sub">Tenés {me.bucks}$. Cada tienda una vez por día; comprar es tu acción del turno.</p>
      {(discounts.length > 0 || view.ring === api.me) && (
        <>
          <h3 className="dr-h">Descuentos</h3>
          <div className="dr-items">
            {discounts.map((c) => (
              <button key={c.uid} type="button" className={`dr-opt k-item ${disc.includes(c.uid) ? 'sel' : ''}`} onClick={() => setDisc((s) => (s.includes(c.uid) ? s.filter((x) => x !== c.uid) : [...s, c.uid]))}>
                <ItemCard id={c.id} /><small>−{shopDiscount(c)}$</small>
              </button>
            ))}
            {view.ring === api.me && <button type="button" className={`dr-opt k-text ${ring ? 'sel' : ''}`} onClick={() => setRing(!ring)}><b>🛟 Salvavidas</b><small>−2$</small></button>}
          </div>
        </>
      )}
      {(['rod', 'reel', 'supply', 'dice'] as ShopKind[]).map((k) => {
        const used = me.shops.includes(k);
        const empty = k === 'dice' ? view.bag.teal + view.bag.green + view.bag.orange === 0 : view.decks[k] === 0;
        return (
          <div key={k} className={`dr-shop ${used ? 'used' : ''}`}>
            <h3>{SHOP_NAME[k]}{used ? ' · ya fuiste hoy' : empty ? ' · agotada' : ''}</h3>
            <div className="dr-shop-row">
              {SHOP_PRICES.map((price, i) => {
                const cost = Math.max(0, price - off);
                return (
                  <button key={price} type="button" className="btn small" disabled={used || empty || cost > me.bucks} onClick={() => { send(api, view, { t: 'shop', shop: k, price, disc, ring }); onDone(); }}>
                    <span>{cost}${cost !== price ? <s> {price}$</s> : null}</span><small>{shopWhat(k, i)}</small>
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

// ---------- cementerios, notas y registro ----------
function Grave({ view }: { view: View }) {
  return (
    <div className="dr-detail">
      <p className="sub">Mazos: {view.decks.rod} cañas, {view.decks.reel} reeles, {view.decks.supply} provisiones, {view.decks.dink} cachivaches. Remordimientos: {view.decks.regret} en el mazo, {view.decks.regretDisc} descartados. Bolsa: {view.bag.teal} celestes, {view.bag.green} verdes, {view.bag.orange} naranjas.</p>
      {view.grave.map((g, d) => (
        <div key={d}>
          <h3 className="dr-h">Profundidad {ROMAN[d]} <small>({g.length})</small></h3>
          <div className="dr-fishrow">{g.length ? g.slice().reverse().map((id, i) => <Peek key={i} label={FISH_BY_ID[id].name} info={<FishInfo id={id} />}><FishCard id={id} small /></Peek>) : <span className="sub">Vacío.</span>}</div>
        </div>
      ))}
    </div>
  );
}

function Notes({ view }: { view: View }) {
  if (!view.notes.length) return null;
  return (
    <section className="dr-notes">
      <h3 className="dr-h">Lo que espiaste <small>(solo vos)</small></h3>
      <ul>{view.notes.slice().reverse().slice(0, 8).map((n) => <li key={n.n}>{n.text}</li>)}</ul>
    </section>
  );
}

function Log({ view, api }: P) {
  const [all, setAll] = useState(false);
  const lines = view.log.slice().reverse().slice(0, all ? 30 : 6);
  return (
    <section className="dr-log">
      <h3 className="dr-h">Qué pasó</h3>
      <ul>{lines.map((l) => <li key={l.n}>{fmt(api, l.text)}</li>)}</ul>
      {view.log.length > 6 && <button type="button" className="btn ghost small" onClick={() => setAll(!all)}>{all ? 'Ver menos' : 'Ver más'}</button>}
    </section>
  );
}

// ---------- final ----------
function Final({ view, api }: P) {
  const f = view.final!;
  const top = f.lines[0];
  return (
    <div className="dr">
      <GameHeader eyebrow={f.reason === 'empty' ? 'El Mar quedó vacío' : 'Fin de la semana'} title={top.pid === api.me ? '¡Ganaste!' : `Gana ${api.name(top.pid)}`} />
      <p className="sub">Mayor valor de remordimientos: {f.worst.map((p) => api.name(p)).join(' y ')} ({f.lines.find((l) => l.pid === f.worst[0])?.regretValue}). {f.worst.length > 1 ? 'Pierden' : 'Pierde'} un pez montado{view.seats.length === 2 ? ' (el de menor valor)' : ' (el de mayor valor)'}.</p>
      <ol className="dr-final">
        {f.lines.map((l, i) => {
          const tie = i > 0 && f.lines[i - 1].total === l.total;
          return (
            <li key={l.pid}>
              <div className="dr-final-h">
                <Ficha look={api.look(l.pid)} s={34} />
                <b>{api.name(l.pid)}</b>
                <span className="dr-final-t">{l.total}</span>
              </div>
              <p className="sub">Mano {l.hand} · montados {l.mounted}{l.cloche ? ` · campana ${l.cloche}` : ''} · plata {l.bucks}</p>
              <p className="sub">Remordimientos: {f.reveal[l.pid].regrets.join(' + ') || '—'} = {l.regretValue} ({l.regretCards} cartas){l.lost.length ? ` · pierde ${l.lost.map((id) => FISH_BY_ID[id].name).join(', ')}` : ''}</p>
              {f.reveal[l.pid].hand.length > 0 && <div className="dr-fishrow">{f.reveal[l.pid].hand.map((id, k) => <FishCard key={k} id={id} small />)}</div>}
              {tie && <p className="note">Empate en puntos: desempata el menor valor de remordimientos y después menos cartas de remordimiento (ya está aplicado en este orden).</p>}
            </li>
          );
        })}
      </ol>
      <p className="hint">Los puntos de la noche se reparten por puntaje; si hubo empate en puntos, la app no aplica el desempate del juego a los puntos de la noche.</p>
      <Log view={view} api={api} />
    </div>
  );
}

// ---------- sonido y vibración ----------
export function feedback(prev: View, v: View, api: GameApi) {
  if (v.ev.n !== prev.ev.n) {
    const t = v.ev.type;
    const SOUND: Record<string, Parameters<typeof fx.play>[0]> = {
      cast: 'bubble', catch: 'coin', dink: 'pop', reveal: 'tap', sell: 'coin', shop: 'chime', day: 'dawn', end: 'win', coin: 'pop', regret: 'red', pass: 'phase', plug: 'alarm',
    };
    if (api.isHost && SOUND[t]) fx.play(SOUND[t]);
    if (t === 'end') fx.vib([30, 60, 30, 60, 80]);
    else if ((t === 'catch' || t === 'regret' || t === 'give') && v.ev.who === api.me) fx.vib(25);
  }
  const mine = v.cur === api.me && v.phase === 'act';
  if (mine && (prev.cur !== api.me || prev.turnNo !== v.turnNo)) fx.vib(30);
  if (v.ask && v.ask.id !== prev.ask?.id) fx.vib(15);
}
