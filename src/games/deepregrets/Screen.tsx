// Pantalla de Deep Regrets, como en Board Game Arena: una página con scroll y una barra fija arriba
// con qué pasa y lo que podés hacer. Debajo, todo lo de la mesa (jugadores, Mar, Puerto, locura) y lo
// tuyo (tu bote, tu mano, tus remordimientos). Los avisos explican cada cosa que pasa.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { GameApi, NowLine, PlayerId } from '../../core/types';
import { Count, Ficha, GameHeader, Sheet } from '../../components/ui';
import { Peek } from '../../components/Peek';
import { Tutorial, useTutorial } from '../../components/Tutorial';
import { avisos } from '../../components/Avisos';
import { fx } from '../../lib/fx';
import { DAYS, DIFF_RANGE, FISH_BY_ID, ITEM_BY_ID, MADNESS_ROWS, MOUNTS, SHOP_PRICES, SIZE_NAME, madness } from './cards';
import { DieFace, FishBack, FishCard, FishInfo, ItemCard, ItemIcon, ItemInfo, KIND_NAME, RegretCard, RegretInfo } from './art';
import { SHOP_KEEP, SHOP_LOOK, shopDiscount, type Action, type PlayerView, type ShopKind, type View } from './logic';
import type { Ask, Card, Die, LogLine, Opt } from './engine';
import { TUTORIAL } from './tutorial';
import { Manual } from './manual';
import { img } from './img';
import { SCENE_NAME, type SceneK } from './scenes';
import { preloadArt, useArtProgress } from './preload';
import './deepregrets.css';

type P = { view: View; api: GameApi };
type NoTi<T> = T extends unknown ? Omit<T, 'ti'> : never;
type Send = NoTi<Exclude<Action, { t: 'ans' }>>;
const send = (api: GameApi, v: View, a: Send) => api.send({ ...a, ti: v.ti });
/** Verbos de los avisos en tercera persona y con voseo, para cuando lo hiciste vos. */
const VOS: Record<string, string> = {
  abandona: 'abandonás', acepta: 'aceptás', atrapa: 'atrapás', baja: 'bajás', come: 'comés', compra: 'comprás', da: 'das', deja: 'dejás', descarta: 'descartás',
  desmonta: 'desmontás', elige: 'elegís', espía: 'espiás', está: 'estás', gana: 'ganás', gasta: 'gastás', lanza: 'lanzás', lleva: 'llevás', manda: 'mandás',
  mira: 'mirás', monta: 'montás', muestra: 'mostrás', ofrece: 'ofrecés', paga: 'pagás', pasa: 'pasás', pone: 'ponés', queda: 'quedás', rechaza: 'rechazás',
  recibe: 'recibís', refresca: 'refrescás', regala: 'regalás', revela: 'revelás', roba: 'robás', saca: 'sacás', sale: 'salís', sigue: 'seguís', sube: 'subís',
  suelta: 'soltás', tiene: 'tenés', tira: 'tirás', usa: 'usás', va: 'vas', vende: 'vendés', vuelve: 'volvés',
};
/** Pone los nombres. Lo que hiciste vos se dice en segunda persona: "Soltás la Raya", "a vos". */
export const fmt = (api: GameApi, t: string) => {
  const me = `{{${api.me}}} `;
  if (t.startsWith(me)) {
    const m = /^(se |le )?([^\s.,;:]+)([\s\S]*)$/.exec(t.slice(me.length));
    const v = m && VOS[m[2]];
    if (m && v) {
      const out = (m[1] === 'se ' ? 'te ' : m[1] ?? '') + v + m[3];
      t = out[0].toUpperCase() + out.slice(1);
    }
  }
  return t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => (id === api.me ? 'vos' : api.name(id)));
};
const ROMAN = ['I', 'II', 'III'];
const shoalName = (s: number) => `${ROMAN[Math.floor(s / 3)]}·${(s % 3) + 1}`;
const where = (p: PlayerView) => (p.loc === 'port' ? 'Puerto' : `Mar ${ROMAN[p.depth - 1]}`);
const sumDice = (ds: Die[]) => ds.reduce((a, d) => a + d.v, 0);
const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
const fishValue = (id: string, regrets: number) => {
  const f = FISH_BY_ID[id];
  if (!f || f.value === null) return null;
  const m = madness(regrets);
  return Math.max(0, f.value + (f.foul ? m.foul : m.fair));
};

type Mode = null | 'worms' | 'skull' | 'sell' | 'mount';
type Pane = 'mar' | 'puerto';
type SheetK = null | { k: 'dive' } | { k: 'coffin' } | { k: 'grave' } | { k: 'fish'; c: Card } | { k: 'item'; c: Card } | { k: 'log' } | { k: 'tok'; t: Tok } | { k: 'help' };
type Tok = 'worms' | 'lifeboat';

/** Lo que apareció desde la vista anterior (vacío la primera vez, para no animar todo al entrar). */
function useNew(keys: string[]): Set<string> {
  const prev = useRef<Set<string> | null>(null);
  const out = new Set<string>();
  if (prev.current) for (const k of keys) if (!prev.current.has(k)) out.add(k);
  useEffect(() => { prev.current = new Set(keys); });
  return out;
}

/** Cuántas veces tiraste dados vos (para que los dados vuelvan a rodar aunque salga el mismo número). */
function useMyRolls(view: View, me: PlayerId) {
  const [n, setN] = useState(0);
  const seen = useRef(view.ev.n);
  useEffect(() => {
    if (view.ev.n === seen.current) return;
    seen.current = view.ev.n;
    if ((view.ev.type === 'roll' || view.ev.type === 'dice') && view.ev.who === me) setN((x) => x + 1);
  }, [view.ev.n]); // eslint-disable-line react-hooks/exhaustive-deps
  return n;
}

/** La línea de "qué pasa ahora": la usa la barra de arriba del juego (y la sala, si se corta la conexión). */
export function statusLine(v: View, api: GameApi): NowLine | null {
  if (v.final) return { text: 'Terminó la semana' };
  if (v.ask) return { text: fmt(api, v.ask.title), me: true, tone: 'gold' };
  if (v.waiting.length) return { text: fmt(api, v.waiting[0].pub), who: v.waiting[0].pid };
  if (v.phase === 'act' && v.cur) {
    if (v.cur === api.me) return { text: v.hook ? 'Pagá el pez o soltalo' : 'Te toca', me: true, tone: 'gold' };
    return { text: `Juega ${api.name(v.cur)}`, who: v.cur };
  }
  return null;
}

/**
 * La pantalla es una página que se scrollea, como en Board Game Arena: arriba queda fija una barra
 * con el día, qué pasa y lo que podés hacer ahora; abajo, los jugadores, el Mar y el Puerto con el
 * arte de la caja, la tabla de locura, tu bote, tu mano, tus remordimientos y el reglamento.
 */
export function Screen({ view, api }: P) {
  const [pane, setPane] = useState<Pane>('mar');
  const [mode, setModeRaw] = useState<Mode>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [pay, setPay] = useState<string[]>([]);
  const [sheet, setSheet] = useState<SheetK>(null);
  /** La capa que achicaste con "Ver la mesa" (vuelve sola cuando hay otra cosa para resolver). */
  const [minKey, setMinKey] = useState<string | null>(null);
  const [tuto, openTuto, closeTuto] = useTutorial('deepregrets');
  const dropRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLElement>(null);
  const boatRef = useRef<HTMLElement>(null);
  const handRef = useRef<HTMLElement>(null);
  const rolls = useMyRolls(view, api.me);
  // Todo el arte se baja al entrar (se juega con wifi), así después ninguna carta tarda.
  useEffect(() => { preloadArt(); }, []);
  const art = useArtProgress();
  const me = view.players.find((p) => p.id === api.me);
  const myTurn = view.cur === api.me && view.phase === 'act';
  const goTo = (r: RefObject<HTMLElement | null>) => requestAnimationFrame(() => r.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  /** Empezar a elegir (vender, montar, espiar), opcionalmente con un pez ya elegido. */
  const setMode = (m: Mode, first?: string) => {
    setModeRaw(m);
    setSel(first ? [first] : []);
    if (m === 'worms' || m === 'skull') { setPane('mar'); goTo(boardRef); }
    if (m === 'sell' || m === 'mount') goTo(handRef);
  };
  // Si cambia el turno o la fase, se cancela lo que estabas eligiendo.
  useEffect(() => { setModeRaw(null); setSel([]); }, [view.cur, view.phase, view.turnNo]);
  // Los dados que pusiste sobre el pez se limpian con cada pez nuevo.
  useEffect(() => { setPay([]); }, [view.hook?.uid]);
  // La mesa muestra donde estás: el Mar o el Puerto. Con un pez en el anzuelo, el Mar.
  useEffect(() => { setPane(me?.loc === 'port' ? 'puerto' : 'mar'); }, [me?.loc]);
  useEffect(() => { if (view.hook) setPane('mar'); }, [view.hook?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const seenLog = useRef(view.log.at(-1)?.n ?? 0);
  if (sheet?.k === 'log') seenLog.current = view.log.at(-1)?.n ?? 0;
  const newLog = view.log.filter((l) => l.n > seenLog.current).length;
  if (view.final) return <Final view={view} api={api} />;
  const hookMine = !!(view.hook && view.hook.p === api.me && !view.ask && view.can.free && me);
  const close = () => setSheet(null);
  const status = statusLine(view, api);
  let focus: FocusK | null = null;
  const ask = view.ask;
  if (ask?.mus === 'roll' && me) focus = { key: `a${ask.id}`, body: <RollPanel key={ask.id} ask={ask} view={view} api={api} me={me} /> };
  else if (ask?.coin) focus = { key: `a${ask.id}`, body: <CoinPanel key={ask.id} ask={ask} api={api} /> };
  else if (ask) focus = { key: `a${ask.id}`, body: <AskPanel key={ask.id} ask={ask} view={view} api={api} /> };
  else if (hookMine && me) focus = { key: `h${view.hook!.uid}`, body: <HookPanel view={view} api={api} me={me} pay={pay} setPay={setPay} dropRef={dropRef} /> };
  else if (sheet?.k === 'dive' && me && myTurn) focus = { key: 'dive', body: <Dive view={view} api={api} me={me} onDone={close} />, close };
  else if (sheet?.k === 'coffin' && myTurn) focus = { key: 'coffin', body: <Coffin view={view} api={api} onDone={close} />, close };
  const minimized = !!focus && minKey === focus.key;
  const at = (loc: 'sea' | 'port') => view.players.filter((p) => p.loc === loc);
  return (
    <div className="dr dr-page">
      <header className="dr-top">
        <div className="dr-top-row">
          <span className="dr-day" title={DAYS[view.day - 1]}>
            <b>{DAYS[view.day - 1]}</b>
            <span className="dr-days">{DAYS.map((d, k) => <i key={d} className={k + 1 < view.day ? 'past' : k + 1 === view.day ? 'now' : ''} />)}</span>
          </span>
          <p className={`dr-top-t ${status?.me ? 'me' : ''}`} aria-live="polite">
            {status?.who && <Ficha look={api.look(status.who)} s={20} />}
            <span>{status?.text ?? ' '}{view.extra !== null && <small> · {view.extra === 1 ? 'queda 1 turno' : `quedan ${view.extra} turnos`}</small>}</span>
          </p>
          <button type="button" className="iconbtn dr-help" aria-label="Reglamento y tutorial" onClick={() => setSheet({ k: 'help' })}>?</button>
          <button type="button" className="iconbtn dr-logbtn" aria-label="Qué pasó" onClick={() => setSheet({ k: 'log' })}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h9" /></svg>
            {newLog > 0 && <b key={newLog} className="dr-badge new">{newLog}</b>}
          </button>
          {api.openMenu && (
            <button type="button" className="iconbtn" aria-label="Menú de la sala: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
            </button>
          )}
        </div>
        {art.total > 0 && art.done < art.total && (
          <div className="dr-art" role="progressbar" aria-valuemin={0} aria-valuemax={art.total} aria-valuenow={art.done}>
            <i style={{ width: `${(100 * art.done) / art.total}%` }} />
            <span>Bajando las cartas {art.done}/{art.total}</span>
          </div>
        )}
        <div className="dr-top-dock">
          <Strip view={view} api={api} me={me} myTurn={myTurn} mode={mode} setMode={setMode} sel={sel} open={(k) => setSheet({ k } as SheetK)} focus={minimized ? focus : null} onRestore={() => setMinKey(null)} goBoard={() => { setPane(me?.loc === 'port' ? 'puerto' : 'mar'); goTo(boardRef); }} />
        </div>
      </header>

      <PlayersTable view={view} api={api} onMe={() => goTo(boatRef)} />

      <section className="dr-sec" ref={boardRef}>
        <div className="dr-seg" role="tablist" aria-label="Mar o Puerto">
          {(['mar', 'puerto'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={pane === k} className={pane === k ? 'on' : ''} onClick={() => setPane(k)}>
              {k === 'mar' ? 'Mar' : 'Puerto'}
              <span className="dr-seg-who">{at(k === 'mar' ? 'sea' : 'port').map((p) => <Ficha key={p.id} look={api.look(p.id)} s={16} />)}</span>
            </button>
          ))}
        </div>
        {pane === 'mar'
          ? <SeaBoard view={view} api={api} mode={mode} onDone={() => setMode(null)} onGrave={() => setSheet({ k: 'grave' })} />
          : <PortBoard view={view} api={api} me={me} enabled={!!me && myTurn && view.can.main && me.loc === 'port'} />}
      </section>

      <MadnessTable view={view} api={api} />

      {me && view.mine && (
        <>
          <section className="dr-sec" ref={boatRef}>
            <h3 className="dr-sh">Tu bote <small>{where(me)}{view.ring === api.me ? ' · tenés el salvavidas 🛟' : ''}</small></h3>
            <CaptainBoard pl={me} rolls={rolls} ring={view.ring === api.me} />
            <p className="dr-capt-stats">
              <span><b>{me.bucks}</b> $</span>
              <span><b>{me.fresh.length}</b> frescos · <b>{me.spent.length}</b> gastados (máx. {me.maxDice})</span>
              <span><b>{me.mounted.filter(Boolean).length}</b>/3 trofeos</span>
            </p>
            {me.shown.length > 0 && (
              <>
                <h4 className="dr-h4">A la vista <small>frente a vos, no en la mano</small></h4>
                <Hand view={view} api={api} me={me} mode={mode} sel={sel} setSel={setSel} part="shown"
                  onFish={(c) => setSheet({ k: 'fish', c })} onItem={(c) => setSheet({ k: 'item', c })} onTok={(t) => setSheet({ k: 'tok', t })} />
              </>
            )}
            <ScoreNow view={view} me={me} />
          </section>
          <section className="dr-sec" ref={handRef}>
            <h3 className="dr-sh">Tu mano <small>{mode === 'sell' ? 'tocá los peces que vendés' : mode === 'mount' ? 'tocá los peces que montás' : 'tocá para usar · mantené apretado para leer'}</small></h3>
            <Hand view={view} api={api} me={me} mode={mode} sel={sel} setSel={setSel}
              onFish={(c) => setSheet({ k: 'fish', c })} onItem={(c) => setSheet({ k: 'item', c })} onTok={(t) => setSheet({ k: 'tok', t })} />
          </section>
          <Regrets view={view} me={me} />
        </>
      )}

      <section className="dr-sec">
        <div className="dr-helps-b">
          <button type="button" className="btn ghost" onClick={() => setSheet({ k: 'help' })}>Reglamento</button>
          <button type="button" className="btn ghost" onClick={openTuto}>Tutorial</button>
          <button type="button" className="btn ghost" onClick={() => setSheet({ k: 'grave' })}>Cementerios y mazos</button>
        </div>
      </section>

      <LastLog view={view} api={api} onAll={() => setSheet({ k: 'log' })} />

      {api.debug && (
        <section className="dr-sec dr-scenes">
          <h3 className="dr-sh">Modo prueba <small>salta a una escena armada, le toca a quien la elige</small></h3>
          {(Object.keys(SCENE_NAME) as SceneK[]).map((k) => (
            <button key={k} type="button" className="btn ghost" onClick={() => { send(api, view, { t: 'scene', k }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{SCENE_NAME[k]}</button>
          ))}
        </section>
      )}

      <Avisos view={view} api={api} />
      {me && <Robaste view={view} me={me} />}
      <CoinWatch view={view} api={api} />
      {focus && !minimized && <Focus f={focus} onMin={() => setMinKey(focus!.key)} />}
      <Sheet open={sheet?.k === 'grave'} onClose={close} title="Cementerios y mazos">
        {sheet?.k === 'grave' && <Grave view={view} />}
      </Sheet>
      <Sheet open={sheet?.k === 'log'} onClose={close} title="Qué pasó">
        {sheet?.k === 'log' && <><LogTab view={view} api={api} /><button type="button" className="btn ghost" onClick={() => setSheet({ k: 'grave' })}>Cementerios y mazos</button></>}
      </Sheet>
      <Sheet open={sheet?.k === 'fish'} onClose={close}>
        {sheet?.k === 'fish' && <FishSheet view={view} api={api} c={sheet.c} onDone={close} onMode={(m) => { setMode(m, sheet.c.uid); close(); }} />}
      </Sheet>
      <Sheet open={sheet?.k === 'help'} onClose={close} title="Cómo se juega">
        {sheet?.k === 'help' && <><button type="button" className="btn blue" onClick={() => { close(); openTuto(); }}>Ver el tutorial</button><Manual /></>}
      </Sheet>
      <Sheet open={sheet?.k === 'tok'} onClose={close}>
        {sheet?.k === 'tok' && me && <TokSheet view={view} api={api} me={me} t={sheet.t} onDone={close} onWorms={() => { setMode('worms'); close(); }} />}
      </Sheet>
      <Sheet open={sheet?.k === 'item'} onClose={close}>
        {sheet?.k === 'item' && <ItemSheet view={view} api={api} c={sheet.c} onDone={close} />}
      </Sheet>
      {tuto && <Tutorial steps={TUTORIAL} onClose={closeTuto} note={view.ask || myTurn ? 'Te toca: cerrá el tutorial cuando quieras.' : null} />}
    </div>
  );
}

// ---------- jugadores ----------
/** Una fila por jugador con todo lo público; tocando la de otro se abre su bote. */
function PlayersTable({ view, api, onMe }: P & { onMe: () => void }) {
  const [open, setOpen] = useState<PlayerId | null>(null);
  // En el Refresco y al declarar, todos deciden a la vez: se ve quién ya está y a quién se espera.
  const pending = new Set(view.waiting.map((w) => w.pid));
  if (view.ask) pending.add(api.me);
  const together = (view.phase === 'muster' || view.phase === 'declare') && pending.size > 0;
  return (
    <section className="dr-sec">
      <div className="dr-pt">
        <div className="dr-pt-r head">
          <span /><span>Jugador</span><span title="Plata">$</span><span title="Cartas de remordimiento">Rem.</span><span>Dónde</span><span title="Dados frescos / todos">Dados</span>
        </div>
        {view.seats.map((id) => {
          const p = view.players.find((x) => x.id === id)!;
          const isMe = id === api.me;
          const o = open === id;
          return (
            <div key={id} className={`dr-pt-p ${view.cur === id ? 'cur' : ''} ${p.passed ? 'passed' : ''} ${o ? 'open' : ''} ${isMe ? 'me' : ''}`}>
              <button type="button" className="dr-pt-r" aria-expanded={isMe ? undefined : o} onClick={() => (isMe ? onMe() : setOpen(o ? null : id))}>
                <Ficha look={api.look(id)} s={24} crown={view.first === id} />
                <span className="nm">
                  {isMe ? 'Vos' : api.name(id)}
                  {view.ring === id && <span title="Tiene el salvavidas"> 🛟</span>}
                  {p.passed && <small> pasó</small>}
                  {together && (pending.has(id) ? <small className="wait"> falta</small> : <small className="ok"> ✓ listo</small>)}
                  {view.cur === id && !p.passed && <small className="turn"> juega</small>}
                </span>
                <b className="money"><Count value={p.bucks} /></b>
                <b className="reg"><Count value={p.regrets} /></b>
                <span className="wh">{where(p)}</span>
                <span className="dc">{p.fresh.length}/{p.fresh.length + p.spent.length}</span>
              </button>
              {o && <PlayerDetail view={view} api={api} p={p} />}
            </div>
          );
        })}
      </div>
      <p className="dr-pt-foot">Tocá a alguien para ver su bote. La corona marca quién empieza el día.</p>
    </section>
  );
}

function PlayerDetail({ view, api, p }: P & { p: PlayerView }) {
  const m = madness(p.regrets);
  return (
    <div className="dr-pt-d">
      <CaptainBoard pl={p} ring={view.ring === p.id} />
      <p className="sub">{p.hand} {p.hand === 1 ? 'pez' : 'peces'} en la mano · locura {m.level} · lata {p.worms ? 'boca arriba' : 'usada'} · bote {p.lifeboat ? 'sin usar' : 'usado (+10)'}</p>
      {p.shown.length > 0 && <><h4 className="dr-h4">A la vista</h4><div className="dr-fishgrid">{p.shown.map((c) => <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />}><FishCard id={c.id} small /></Peek>)}</div></>}
      <h4 className="dr-h4">Objetos</h4>
      <Items view={view} api={api} pl={p} />
    </div>
  );
}

// ---------- el Mar y el Puerto, con el arte de la caja ----------
// Posiciones sobre los tableros, en % de su ancho y alto.
const SEA = { col: [12.5, 40, 67.5], row: [16.5, 44.3, 72.1], w: 26.2, h: 26.7 };
const PORT_DAY = { x: 55, w: 7.15, y: 0, h: 15 };
const pct = (n: number) => `${n}%`;

function SeaBoard({ view, api, mode, onDone, onGrave }: P & { mode: Mode; onDone: () => void; onGrave: () => void }) {
  const pick = mode === 'worms' || mode === 'skull';
  const revealed = view.sea.flatMap((sh) => (sh.top?.id && sh.top.up ? [sh.top.uid] : []));
  const flipped = useNew(revealed);
  return (
    <>
      {pick && <p className="dr-pickhint">{mode === 'worms' ? 'Tocá un cardumen para espiarlo con tus lombrices' : 'Tocá un cardumen para espiarlo con la Calavera'}</p>}
      <div className="drb-sea dr-board">
        <img src={img.sea} alt="El Mar" draggable={false} />
        {view.sea.map((sh, s) => {
          const d = Math.floor(s / 3); const c = s % 3; const t = sh.top;
          const can = view.can.cast.includes(s) && !mode;
          const canPick = pick && !!t && !t.up;
          const hooked = view.hook?.s === s;
          const onTap = canPick ? () => { send(api, view, mode === 'worms' ? { t: 'worms', s } : { t: 'skull', s }); onDone(); } : can ? () => { fx.vib(12); send(api, view, { t: 'cast', s }); } : undefined;
          const info = t ? (t.id ? <FishInfo id={t.id} extra={`Cardumen ${shoalName(s)} · quedan ${sh.n}${t.up ? '' : ' · lo espiaste vos'}`} /> : (
            <div className="dr-info"><FishBack depth={d + 1} size={t.size} /><div className="dr-info-t"><h3>Pez boca abajo</h3><p className="dr-info-tags"><span>Cardumen {shoalName(s)}</span><span>{SIZE_NAME[t.size]}</span><span>Dificultad {DIFF_RANGE[(d + 1) as 1 | 2 | 3][t.size]}</span></p><p>Quedan {sh.n} peces. No se sabe cuál es hasta que alguien lo lanza: la sombra muestra el tamaño, y el tamaño da una idea de cuánto cuesta (salvo que sea un evento).</p></div></div>
          )) : <div className="dr-info"><div className="dr-info-t"><h3>Cardumen {shoalName(s)}</h3><p>Vacío: ya no se puede pescar acá.</p></div></div>;
          const box: CSSProperties = { left: pct(SEA.col[c] + 1.2), top: pct(SEA.row[d] + 0.8), width: pct(SEA.w - 2.4), height: pct(SEA.h - 1.6) };
          return (
            <Peek key={s} label={`Cardumen ${shoalName(s)}`} info={info} onTap={onTap} style={box} className={`drb-slot ${can || canPick ? 'can' : ''} ${hooked ? 'hooked' : ''}`}>
              {t ? (t.id ? <span key={t.uid} className={`dr-slotc ${t.uid && flipped.has(t.uid) ? 'dr-flip' : ''}`}><FishCard id={t.id} /></span> : <span key={t.uid} className="dr-slotc"><FishBack depth={d + 1} size={t.size} /></span>) : null}
              {sh.n > 0 && <span className="drb-n">{sh.n}</span>}
              {t?.id && !t.up && <span className="dr-shoal-k" title="Lo espiaste">👁</span>}
              {sh.known.length > 0 && <span className="dr-shoal-k2" title="Conocés otros peces de este cardumen">+{sh.known.length}👁</span>}
              {hooked && <span className="drb-hook dr-hookline"><Ficha look={api.look(view.hook!.p)} s={26} /></span>}
            </Peek>
          );
        })}
        {[1, 2, 3].map((d) => (
          <div key={d} className="drb-ships" style={{ top: pct(SEA.row[d - 1] + 2), height: pct(SEA.h - 4) }}>
            {view.players.filter((p) => p.loc === 'sea' && p.depth === d).map((p) => <ShipToken key={p.id} p={p} api={api} cur={view.cur === p.id} />)}
          </div>
        ))}
        {view.grave.map((g, d) => g.length > 0 && (
          <button key={d} type="button" className="drb-grave" style={{ top: pct(SEA.row[d] + SEA.h / 2) }} onClick={onGrave} aria-label={`Cementerio de la profundidad ${ROMAN[d]}: ${g.length}`}>{g.length}</button>
        ))}
      </div>
      <p className="dr-board-foot">
        {view.can.cast.length > 0 && !mode ? 'Los cardúmenes que brillan están a tu alcance: tocá uno para lanzar.' : 'Mantené apretado un cardumen para ver qué hay.'}
        {view.plug && ' El Tapón: al empezar cada turno se descarta el primer pez del Mar.'}
      </p>
    </>
  );
}

function ShipToken({ p, api, cur }: { p: PlayerView; api: GameApi; cur: boolean }) {
  return <span className={`drb-boat ${cur ? 'cur' : ''} ${p.passed ? 'passed' : ''}`} title={api.name(p.id)}><Ficha look={api.look(p.id)} s={22} /></span>;
}

const DECKS: { k: 'rod' | 'reel' | 'supply' | 'dink' | 'regret'; name: string; what: string }[] = [
  { k: 'rod', name: 'Cañas', what: 'Se compran en la tienda de cañas. Equipás una al declarar.' },
  { k: 'reel', name: 'Reeles', what: 'Se compran en la tienda de reeles. Equipás uno al declarar.' },
  { k: 'supply', name: 'Provisiones', what: 'Se compran en la tienda de provisiones y se usan una vez.' },
  { k: 'dink', name: 'Cachivaches', what: 'Se roban al soltar un pez o al pasar.' },
  { k: 'regret', name: 'Remordimientos', what: 'Se roban boca abajo y solo los ve su dueño.' },
];

function PortBoard({ view, api, me, enabled }: P & { me?: PlayerView; enabled: boolean }) {
  return (
    <>
      <div className="drb-port dr-board">
        <img src={img.port} alt="El Puerto" draggable={false} />
        <span className="drb-day" style={{ left: pct(PORT_DAY.x + PORT_DAY.w * (view.day - 1)), width: pct(PORT_DAY.w), top: pct(PORT_DAY.y), height: pct(PORT_DAY.h) }} title={DAYS[view.day - 1]} />
        <div className="drb-port-ships">{view.players.filter((p) => p.loc === 'port').map((p) => <ShipToken key={p.id} p={p} api={api} cur={view.cur === p.id} />)}</div>
      </div>
      <div className="dr-decks">
        {DECKS.map((d) => {
          const n = view.decks[d.k];
          return (
            <Peek key={d.k} label={`Mazo de ${d.name.toLowerCase()}: ${n}`} className="dr-deck"
              info={<div className="dr-info"><div className="dr-back"><img src={img.back(d.k)} alt="" draggable={false} /></div><div className="dr-info-t"><h3>{d.name}</h3><p className="dr-info-tags"><span>Quedan {n}</span>{d.k === 'regret' && <span>Descartados {view.decks.regretDisc}</span>}</p><p>{d.what}</p></div></div>}>
              <img src={img.back(d.k)} alt="" draggable={false} />
              <span className="drb-n">{n}</span>
              <small>{d.name}</small>
            </Peek>
          );
        })}
        <div className="dr-deck bag" aria-label={`Bolsa de dados: ${view.bag.teal} celestes, ${view.bag.green} verdes, ${view.bag.orange} naranjas`}>
          <span className="dr-bag">
            <DieFace kind="teal" v={view.bag.teal} s={24} />
            <DieFace kind="green" v={view.bag.green} s={24} />
            <DieFace kind="orange" v={view.bag.orange} s={24} />
          </span>
          <small>Bolsa de dados</small>
        </div>
      </div>
      {me && <Shop view={view} api={api} me={me} enabled={enabled} />}
    </>
  );
}

// ---------- locura ----------
const MAD_FROM = [0, 1, 4, 7, 10, 13];
function MadnessTable({ view, api }: P) {
  return (
    <section className="dr-sec">
      <h3 className="dr-sh">Locura <small>por cantidad de remordimientos</small></h3>
      <div className="dr-madt">
        <div className="dr-madt-h"><span>Rem.</span><span>Justos</span><span>Malditos</span><span>Dados</span><span /></div>
        {MADNESS_ROWS.map((r, i) => {
          const m = madness(MAD_FROM[i]);
          const here = view.seats.map((id) => view.players.find((p) => p.id === id)!).filter((p) => madness(p.regrets).level === i);
          return (
            <div key={r} className={`dr-madt-r ${here.some((p) => p.id === api.me) ? 'mine' : ''}`} style={{ '--lv': i } as CSSProperties}>
              <b>{r}</b><span>{sign(m.fair)}</span><span>{sign(m.foul)}</span>
              <span>{m.maxDice}{m.discount ? <small>y 1 $ menos</small> : null}</span>
              <span className="who">{here.map((p) => <span key={p.id} className="dr-madt-f"><Ficha look={api.look(p.id)} s={20} /></span>)}</span>
            </div>
          );
        })}
      </div>
      <p className="dr-board-foot">Cambia lo que valen los peces y cuántos dados frescos podés tener.</p>
    </section>
  );
}

// ---------- tu mano y tus remordimientos ----------
/** Lo que sumarías si la partida terminara ahora (como el conteo final, sin saber quién pierde un trofeo). */
function scoreNow(view: View, me: PlayerView) {
  const val = (id: string) => fishValue(id, me.regrets) ?? 0;
  const hand = (view.mine?.hand ?? []).concat(me.shown).reduce((t, c) => t + val(c.id), 0);
  const mounted = me.mounted.reduce((t, c, i) => t + (c ? val(c.id) * MOUNTS[i] : 0), 0);
  const cloche = me.cloche ? val(me.cloche.id) * 2 : 0;
  const bucks = Math.floor(me.bucks / 2);
  return { hand, mounted, cloche, bucks, total: hand + mounted + cloche + bucks };
}

function ScoreNow({ view, me }: { view: View; me: PlayerView }) {
  const s = scoreNow(view, me);
  return (
    <div className="dr-score">
      <span>Si terminara ahora</span>
      <b><Count value={s.total} /> puntos</b>
      <small>mano {s.hand} · trofeos {s.mounted}{me.cloche ? ` · campana ${s.cloche}` : ''} · plata {s.bucks} (1 cada 2 $)</small>
      <small>Sin contar el trofeo que pierde el de más valor de remordimientos.</small>
    </div>
  );
}

/**
 * Tu mano en grilla, separada en peces y objetos (con la lata y el bote). Con part="shown", los peces
 * que quedaron a la vista frente a vos (Calavera, Ataúd, Orca…): no son de la mano, van junto a tu bote.
 * Tocar abre lo que podés hacer; mantener apretado, la carta en grande. Al vender o montar, tocar elige.
 */
function Hand({ view, me, mode, sel, setSel, onFish, onItem, onTok, part = 'hand' }: P & { me: PlayerView; mode: Mode; sel: string[]; setSel: (f: (s: string[]) => string[]) => void; onFish: (c: Card) => void; onItem: (c: Card) => void; onTok: (t: Tok) => void; part?: 'hand' | 'shown' }) {
  const mine = view.mine!;
  const selling = mode === 'sell' || mode === 'mount';
  const fish = part === 'shown' ? me.shown : mine.hand;
  const items = part === 'shown' ? [] : me.items.filter((c) => c.uid !== me.rod && c.uid !== me.reel).concat(me.dinks);
  const emptySlots = [0, 1, 2].filter((i) => !me.mounted[i]);
  const fresh = useNew([...fish, ...items].map((c) => c.uid));
  const tapFish = (c: Card) => {
    if (!selling) { onFish(c); return; }
    if (FISH_BY_ID[c.id].value === null) return;
    setSel((s) => (s.includes(c.uid) ? s.filter((x) => x !== c.uid) : mode === 'mount' && s.length >= emptySlots.length ? s : [...s, c.uid]));
  };
  const worth = fish.reduce((t, c) => t + (fishValue(c.id, me.regrets) ?? 0), 0);
  const fishGrid = fish.map((c) => {
    const v = fishValue(c.id, me.regrets);
    return (
      <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} extra={v !== null ? `Hoy vale ${v} $.` : undefined} />} onTap={() => tapFish(c)}
        className={`dr-hc ${sel.includes(c.uid) ? 'sel' : ''} ${fresh.has(c.uid) ? 'dr-land' : ''} ${selling && v === null ? 'off' : ''}`}>
        <FishCard id={c.id} value={v} />
      </Peek>
    );
  });
  if (part === 'shown') return fish.length ? <div className="dr-hand">{fishGrid}</div> : null;
  return (
    <>
      <h4 className="dr-h4">Peces <small>{fish.length ? `${fish.length} · hoy valen ${worth} $` : 'ninguno'}</small></h4>
      {fish.length > 0 && <div className="dr-hand">{fishGrid}</div>}
      <h4 className="dr-h4">Objetos</h4>
      <div className={`dr-hand ${selling ? 'selling' : ''}`} aria-label="Tus objetos">
        {(['worms', 'lifeboat'] as const).map((t) => {
          const up = t === 'worms' ? me.worms : me.lifeboat;
          return (
            <Peek key={t} label={t === 'worms' ? `Lata de lombrices${up ? '' : ' (usada)'}` : `Bote${up ? '' : ' (usado)'}`} info={<TokInfo t={t} up={up} />} onTap={() => onTok(t)}
              className={`dr-hc tok ${up ? '' : 'used'} ${selling ? 'off' : ''}`}>
              <img src={img.back(t)} alt="" draggable={false} />
              <span className="dr-hc-l">{t === 'worms' ? (up ? 'Lombrices' : 'Lata usada') : (up ? 'Bote' : 'Bote usado')}</span>
            </Peek>
          );
        })}
        {items.map((c) => (
          <Peek key={c.uid} label={ITEM_BY_ID[c.id].name} info={<ItemInfo id={c.id} />} onTap={() => onItem(c)}
            className={`dr-hc ${ITEM_BY_ID[c.id].kind === 'dink' ? 'wide' : ''} ${fresh.has(c.uid) ? 'dr-land' : ''} ${selling ? 'off' : ''}`}>
            <ItemCard id={c.id} />
          </Peek>
        ))}
      </div>
    </>
  );
}

function TokInfo({ t, up }: { t: Tok; up: boolean }) {
  const worms = t === 'worms';
  return (
    <div className="dr-info">
      <div className={`dr-tokbig ${up ? '' : 'used'}`}><img src={img.big.tok(t)} alt="" draggable={false} /></div>
      <div className="dr-info-t">
        <h3>{worms ? 'Lata de lombrices' : 'Bote'}</h3>
        <p className="dr-info-tags"><span>{worms ? 'Acción libre' : 'Una vez por partida'}</span><span>{up ? (worms ? 'Boca arriba' : 'Sin usar') : (worms ? 'Usada' : 'Usado')}</span></p>
        {worms
          ? <p>En el Mar, en tu turno y antes de lanzar: espiás el pez de arriba de un cardumen y lo dejás arriba o lo mandás abajo. Se vuelve a dar vuelta al llegar al Puerto, y el miércoles y el viernes.</p>
          : <><p>Como acción, en el Mar: abandonás el barco y llegás al Puerto en el acto.</p><p>Al final suma <b>10</b> a tu valor de remordimientos (no cuenta para la locura).</p></>}
      </div>
    </div>
  );
}

function Regrets({ view, me }: { view: View; me: PlayerView }) {
  const regs = view.mine?.regrets ?? [];
  const fresh = useNew(regs.map((r) => r.uid));
  const m = madness(me.regrets);
  return (
    <section className="dr-sec">
      <h3 className="dr-sh">Tus remordimientos <small>secretos · {regs.length} {regs.length === 1 ? 'carta' : 'cartas'} · valor {view.mine?.regretValue ?? 0}</small></h3>
      {regs.length
        ? <div className="dr-regs">{regs.map((r) => <Peek key={r.uid} label={`Remordimiento de ${r.v}`} info={<RegretInfo v={r.v} />} className={fresh.has(r.uid) ? 'dr-regin' : ''}><RegretCard v={r.v} /></Peek>)}</div>
        : <p className="sub">Ninguno, por ahora.</p>}
      <p className="dr-board-foot">Locura {m.level}: los justos valen {sign(m.fair)}, los malditos {sign(m.foul)}{m.discount ? ' y las tiendas te cobran 1 $ menos' : ''}. Al final, el de más valor pierde un trofeo.</p>
    </section>
  );
}

/** Lo último que pasó, a mano al final de la página. */
function LastLog({ view, api, onAll }: P & { onAll: () => void }) {
  const last = view.log.slice(-4).reverse();
  return (
    <section className="dr-sec">
      <h3 className="dr-sh">Qué pasó</h3>
      <ul className="dr-log">
        {last.map((l) => (
          <li key={l.n} className="dr-login">
            {l.who ? <Ficha look={api.look(l.who)} s={20} /> : <span className="dr-log-dot" />}
            <span>{fmt(api, l.text)}{l.why && <small> {l.why}</small>}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn ghost small" onClick={onAll}>Ver todo</button>
    </section>
  );
}

/** La lata de lombrices o el bote: tocás la carta de tu mano y elegís. */
function TokSheet({ view, api, me, t, onDone, onWorms }: P & { me: PlayerView; t: Tok; onDone: () => void; onWorms: () => void }) {
  const main = view.cur === api.me && view.phase === 'act' && view.can.main;
  const worms = t === 'worms';
  const up = worms ? me.worms : me.lifeboat;
  return (
    <div className="dr-info">
      <div className={`dr-tokbig ${up ? '' : 'used'}`}><img src={img.big.tok(t)} alt="" draggable={false} /></div>
      <div className="dr-info-t">
        <p className="eyebrow">{worms ? 'Lata de lombrices' : 'Bote'}</p>
        {worms
          ? <p>En el Mar, en tu turno: espiás el pez de arriba de un cardumen y lo dejás arriba o abajo. Se vuelve a dar vuelta al llegar al Puerto, y el miércoles y el viernes.</p>
          : <p>Una vez por partida, en el Mar y en tu turno: abandonás el barco y llegás al Puerto en el acto. Al final suma <b>10</b> a tus remordimientos.</p>}
        <p className="sub">{up ? (worms ? 'Boca arriba: la podés usar.' : 'Sin usar.') : (worms ? 'Ya la usaste.' : 'Ya lo usaste: al final suma 10.')}</p>
        <div className="dr-sheet-acts">
          {worms && up && me.loc === 'sea' && main && <button type="button" className="btn blue" onClick={onWorms}>Usar las lombrices</button>}
          {!worms && up && me.loc === 'sea' && main && (
            <ArmBtn className="btn ghost" armedText="Tocá de nuevo: llegás al Puerto, pero al final suma 10 a tus remordimientos" onGo={() => { send(api, view, { t: 'lifeboat' }); onDone(); }}>Abandonar el barco</ArmBtn>
          )}
        </div>
      </div>
    </div>
  );
}

/** Dónde cae cada número de la fila de plata del tablero (en % del ancho). */
const BUCK_X = (n: number) => 44.6 + n * 5.05;

/**
 * El tablero del pescador, como en la mesa: los trofeos montados asoman arriba, la plata marcada en su
 * fila, los dados frescos y gastados en sus zonas, y abajo la caña y el reel.
 * Con `dice`, los dados frescos se tocan o se arrastran (por ejemplo, hasta el pez del anzuelo).
 */
function CaptainBoard({ pl, ring, onOpen, dice, rolls = 0 }: { pl: PlayerView; rolls?: number; ring?: boolean; onOpen?: () => void; dice?: { sel: string[]; onTap: (d: Die) => void; drop: RefObject<HTMLDivElement | null> } }) {
  const fresh = useNew(pl.mounted.flatMap((c) => (c ? [c.uid] : [])));
  const spentNew = useNew(pl.spent.map((d) => d.id));
  const drag = useDiceDrag(dice?.drop, dice?.onTap);
  const rod = pl.items.find((c) => c.uid === pl.rod);
  const reel = pl.items.find((c) => c.uid === pl.reel);
  const gear = (c: Card | undefined, what: string, k: string) => (c
    ? <Peek label={ITEM_BY_ID[c.id].name} info={<ItemInfo id={c.id} />} className={`dr-cb-gear ${k}`}>{ITEM_BY_ID[c.id].name}</Peek>
    : <span className={`dr-cb-gear empty ${k}`}>{what}</span>);
  const shownFresh = dice ? pl.fresh.filter((d) => !dice.sel.includes(d.id)) : pl.fresh;
  return (
    <div className={`dr-cb ${dice ? 'paying' : ''}`}>
      <div className="dr-cb-mounts">
        {pl.mounted.map((c, i) => (
          <div key={i} className="dr-cb-m">
            {c ? <Peek label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />} className={fresh.has(c.uid) ? 'dr-land' : ''}><FishCard id={c.id} small /></Peek>
              : <span className="dr-cb-m-e">×{MOUNTS[i]}</span>}
          </div>
        ))}
      </div>
      <div className="dr-cb-board" onClick={onOpen} role={onOpen ? 'button' : undefined} aria-label={onOpen ? 'Ver tu bote' : undefined}>
        <img src={img.captain(pl.capt ?? 'alba')} alt="" draggable={false} />
        <span className="dr-cb-buck" style={{ left: `${BUCK_X(Math.min(pl.bucks, 10))}%` }} aria-label={`${pl.bucks} $`} />
        <div className="dr-cb-fresh">
          {shownFresh.map((d) => dice
            ? <button key={`${d.id}:${d.v}:${rolls}`} type="button" className={`dr-diebtn dr-roll drag ${drag.lifted === d.id ? 'lifted' : ''}`} aria-label={`Dado de ${d.v}`} {...drag.bind(d)}><DieFace kind={d.kind} v={d.v} s={27} /></button>
            : <span key={`${d.id}:${d.v}:${rolls}`} className="dr-roll"><DieFace kind={d.kind} v={d.v} s={24} /></span>)}
        </div>
        <div className="dr-cb-spent">{pl.spent.map((d) => <span key={d.id} className={spentNew.has(d.id) ? 'dr-spend' : ''}><DieFace kind={d.kind} v={d.v} s={18} dim /></span>)}</div>
        {drag.ghost}
        <div className="dr-cb-foot" onClick={(e) => e.stopPropagation()}>
        {ring && <span className="dr-cb-ring" title="Salvavidas">🛟</span>}
        {gear(rod, 'sin caña', 'rod')}
        {gear(reel, 'sin reel', 'reel')}
        </div>
      </div>
      {pl.cloche && <div className="dr-mount"><span className="dr-mount-x">Campana</span><FishCard id={pl.cloche.id} small /></div>}
    </div>
  );
}

/** Arrastrar dados hasta una carta: mientras arrastrás, el dado sigue al dedo y la carta se ilumina. */
function useDiceDrag(drop: RefObject<HTMLDivElement | null> | undefined, onDrop: ((d: Die) => void) | undefined) {
  const [ghost, setGhost] = useState<{ d: Die; x: number; y: number } | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const over = (x: number, y: number) => {
    const r = drop?.current?.getBoundingClientRect();
    return !!r && x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 16 && y <= r.bottom + 16;
  };
  const mark = (on: boolean) => drop?.current?.classList.toggle('on', on);
  const reset = () => { start.current = null; setGhost(null); mark(false); };
  const bind = (d: Die) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      e.stopPropagation();
      start.current = { id: d.id, x: e.clientX, y: e.clientY, moved: false };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura, igual anda */ }
    },
    onPointerMove: (e: ReactPointerEvent) => {
      const st = start.current;
      if (!st || st.id !== d.id) return;
      if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 8) return;
      st.moved = true;
      setGhost({ d, x: e.clientX, y: e.clientY });
      mark(over(e.clientX, e.clientY));
    },
    onPointerUp: (e: ReactPointerEvent) => {
      const st = start.current;
      reset();
      if (!st?.moved) return;
      skipClick.current = true;
      if (over(e.clientX, e.clientY)) { fx.vib(12); onDrop?.(d); }
    },
    onPointerCancel: reset,
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      if (skipClick.current) { skipClick.current = false; return; }
      onDrop?.(d);
    },
  });
  return {
    bind,
    lifted: ghost?.d.id ?? null,
    ghost: ghost ? createPortal(<span className="dr-ghost" style={{ left: ghost.x, top: ghost.y }}><DieFace kind={ghost.d.kind} v={ghost.d.v} s={46} /></span>, document.body) : null,
  };
}

function Items({ pl, onItem }: P & { pl: PlayerView; onItem?: (c: Card) => void }) {
  const all = pl.items.concat(pl.dinks);
  const fresh = useNew(all.map((c) => c.uid));
  if (!all.length) return <p className="sub">Nada todavía.</p>;
  return (
    <div className="dr-items">
      {all.map((c) => (
        <Peek key={c.uid} label={ITEM_BY_ID[c.id].name} info={<ItemInfo id={c.id} />} onTap={onItem ? () => onItem(c) : undefined} className={fresh.has(c.uid) ? 'dr-land' : ''}>
          <ItemCard id={c.id} on={pl.rod === c.uid || pl.reel === c.uid} />
        </Peek>
      ))}
    </div>
  );
}

/** Arriba de tu tablero: lo que te pregunta el juego o lo que podés hacer ahora. */
/** Lo que hay que resolver ya: se muestra en una capa encima de todo. */
type FocusK = { key: string; body: ReactNode; close?: () => void };

/**
 * La capa de foco: tirar los dados, responder, la moneda, el pez en el anzuelo, bajar o el Ataúd.
 * Tapa la página para que no se pierda; "Ver la mesa" la achica a un botón en la barra de arriba.
 */
function Focus({ f, onMin }: { f: FocusK; onMin: () => void }) {
  return createPortal(
    <div className="dr-focus-bg">
      <section key={f.key} className="dr dr-focus" role="dialog" aria-modal="true">
        <div className="dr-focus-b">{f.body}</div>
        <div className="dr-focus-f">
          <button type="button" className="btn ghost small" onClick={onMin}>Ver la mesa</button>
          {f.close && <button type="button" className="btn ghost small" onClick={f.close}>Cancelar</button>}
        </div>
      </section>
    </div>,
    document.body,
  );
}

/** En la barra de arriba: tus acciones del turno, lo que elegís para vender o montar, o volver a la capa. */
function Strip({ view, api, me, myTurn, mode, setMode, sel, open, goBoard, focus, onRestore }: P & { goBoard: () => void; me?: PlayerView; myTurn: boolean; mode: Mode; setMode: (m: Mode, first?: string) => void; sel: string[]; open: (k: 'dive' | 'coffin') => void; focus: FocusK | null; onRestore: () => void }) {
  let body: ReactNode;
  if (focus) body = <button type="button" className="btn dr-focus-back" onClick={onRestore}>Volver a lo que tenés que resolver</button>;
  else if (me && myTurn && (mode === 'sell' || mode === 'mount')) body = <SellBar view={view} api={api} me={me} mode={mode} sel={sel} onCancel={() => setMode(null)} />;
  else if (me && myTurn && !view.hook) body = <Actions view={view} api={api} me={me} mode={mode} setMode={setMode} open={open} goBoard={goBoard} />;
  else body = <Waiting view={view} api={api} />;
  return <div className="dr-strip" aria-live="polite">{body}</div>;
}

function Waiting({ view, api }: P) {
  let t = '';
  const h = view.hook;
  if (h && h.id) {
    const f = FISH_BY_ID[h.id];
    t = `${api.name(h.p)} tiene ${f.name} en el anzuelo${h.cost ? ` · dificultad ${h.cost.diff}` : ''}`;
  }
  // Quién juega ya lo dice la barra; acá solo va el pez que tiene otro en el anzuelo.
  const who = h?.id ? h.p : null;
  if (!t) return null;
  return <p className="dr-dock-wait">{who && <Ficha look={api.look(who)} s={22} />}{t}<span className="dr-dots"><i /><i /><i /></span></p>;
}



/** El Refresco: cada uno toca "Tirar" y ve rodar sus dados. */
function RollPanel({ ask, view, api, me }: P & { ask: Ask; me: PlayerView }) {
  const [sel, setSel] = useState<string[]>([]);
  const [shaking, setShaking] = useState(false);
  const n = me.spent.length + sel.length;
  const roll = () => {
    if (shaking) return;
    setShaking(true);
    fx.vib([12, 40, 12]);
    setTimeout(() => api.send({ t: 'ans', id: ask.id, pick: sel }), 450);
  };
  return (
    <div className="dr-rollp" aria-live="polite">
      <p className="dr-dock-t"><b>{view.day === 1 && !me.fresh.length ? 'Tirá tus dados' : 'Refresco'}</b>{me.fresh.length ? ' · tocá los frescos que también querés volver a tirar' : ''}</p>
      <div className={`dr-cup ${shaking ? 'shake' : ''}`}>
        {me.spent.map((d) => <span key={d.id} className="dr-cupdie"><DieFace kind={d.kind} v={d.v} s={34} hide /></span>)}
        {me.fresh.map((d) => (
          <button key={d.id} type="button" className={`dr-diebtn ${sel.includes(d.id) ? 'sel' : ''}`} onClick={() => setSel((s) => (s.includes(d.id) ? s.filter((x) => x !== d.id) : [...s, d.id]))}>
            <DieFace kind={d.kind} v={d.v} s={34} />
          </button>
        ))}
      </div>
      <button type="button" className="btn dr-rollbtn" disabled={shaking}onClick={roll}>
        🎲 {n ? `Tirar ${n} ${n === 1 ? 'dado' : 'dados'}` : 'No tirar nada'}
      </button>
    </div>
  );
}

/** La moneda: el jugador la tira con un toque. Se ve qué pasa con cara y con cruz. */
function CoinPanel({ ask, api }: { ask: Ask; api: GameApi }) {
  const [spin, setSpin] = useState(false);
  const c = ask.coin!;
  const flip = () => {
    if (spin) return;
    setSpin(true);
    fx.vib(15);
    // Gira un momento antes de mandar, para que se sienta como tirarla.
    setTimeout(() => api.send({ t: 'ans', id: ask.id, pick: ['flip'] }), 650);
  };
  return (
    <section className="dr-ask dr-coinask" aria-live="polite">
      <h2>Tirá la moneda</h2>
      <div className="dr-coin-opts">
        <p><b>Cara:</b> {c.h}</p>
        <p><b>Cruz:</b> {c.t}</p>
      </div>
      <button type="button" className={`dr-coin ${spin ? 'spin' : ''}`} onClick={flip} aria-label="Tirar la moneda">
        <span>$</span>
      </button>
      <p className="hint">{spin ? 'Girando…' : 'Tocá la moneda para tirarla.'}</p>
    </section>
  );
}

/** El resultado de tu moneda, en grande, hasta que lo toques. */
function CoinResult({ coin }: { coin: NonNullable<View['coin']> }) {
  return (
    <div className="dr-got">
      <span className="dr-got-t">Moneda</span>
      <span className={`dr-coin big land ${coin.heads ? 'heads' : 'tails'}`}><span>{coin.heads ? 'Cara' : 'Cruz'}</span></span>
      <span className="dr-got-s">Salió <b>{coin.heads ? 'cara' : 'cruz'}</b>.</span>
    </div>
  );
}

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
          return <OptBtn key={o.k} o={o} api={api} view={view} sel={i >= 0} n={ask.ordered && i >= 0 ? i + 1 : undefined} onTap={() => tap(o)} />;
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
function HookPanel({ view, api, me, pay, setPay, dropRef }: P & { me: PlayerView; pay: string[]; setPay: (f: (s: string[]) => string[]) => void; dropRef: RefObject<HTMLDivElement | null> }) {
  const h = view.hook!;
  const [flying, setFlying] = useState(false);
  useEffect(() => { setFlying(false); }, [h.uid]);
  if (!h.id) return null;
  const cost = h.cost;
  const f = FISH_BY_ID[h.id];
  const free = !!cost && cost.diff === 0 && !(cost.exact !== null && cost.mustPay);
  const sel = pay.filter((id) => me.fresh.some((d) => d.id === id));
  const total = sumDice(me.fresh.filter((d) => sel.includes(d.id)));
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
  const go = () => {
    if (!valid || flying) return;
    fx.vib(15);
    if (free) { send(api, view, { t: 'pay', dice: [] }); return; }
    setFlying(true);
    setTimeout(() => send(api, view, { t: 'pay', dice: sel }), 380);
  };
  return (
    <section className="dr-hook">
      <div className="dr-hook-top">
        <div ref={dropRef} className={`dr-hook-card ${free ? '' : 'dr-drop'}`}>
          <Peek label={f.name} info={<FishInfo id={h.id} />}><FishCard id={h.id} small diff={cost?.diff} /></Peek>
          {!free && (
            <div className="dr-hook-dice">
              {me.fresh.filter((d) => sel.includes(d.id)).map((d) => (
                <button key={d.id} type="button" className={`dr-diebtn ${flying ? 'fly' : 'dr-land'}`} aria-label="Sacar este dado del pez" onClick={() => setPay((s) => s.filter((x) => x !== d.id))}>
                  <DieFace kind={d.kind} v={d.v} s={26} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="dr-hook-t">
          <p className="eyebrow">En tu anzuelo · {shoalName(h.s)}</p>
          <p className="dr-cost">{free ? 'Gratis' : `Dificultad ${cost?.diff}`}</p>
          {cost?.exact !== null && cost?.exact !== undefined && (cost.diff > 0 || cost.mustPay) && <p className="sub">Exactamente {cost.exact} {cost.exact === 1 ? 'dado' : 'dados'}.</p>}
          {!free && <p className={`dr-sum ${total >= (cost?.diff ?? 0) && sel.length ? 'ok' : ''}`}>{sel.length ? <>Llevás <b>{total}</b> de {cost?.diff}</> : 'Tocá tus dados para ponerlos sobre el pez'}</p>}
          {!free && me.fresh.some((d) => !sel.includes(d.id)) && (
            <div className="dr-hook-pick" aria-label="Tus dados frescos">
              {me.fresh.filter((d) => !sel.includes(d.id)).map((d) => (
                <button key={d.id} type="button" className="dr-diebtn" aria-label={`Poner el dado de ${d.v}`} onClick={() => { fx.vib(8); setPay((s) => [...s, d.id]); }}><DieFace kind={d.kind} v={d.v} s={26} /></button>
              ))}
            </div>
          )}
          {h.red > 0 && <p className="sub">Ya bajaste {h.red}.</p>}
          <div className="dr-hook-acts">
            <button type="button" className="btn small" disabled={!valid} onClick={go}>{free ? 'Atraparlo gratis' : 'Atraparlo'}</button>
            <ArmBtn className="btn ghost small" armedText={me.fresh.length ? `¿Seguro? Gastás un ${me.fresh.find((d) => d.id === dinkDie)?.v ?? '?'} y robás un cachivache` : '¿Seguro?'} onGo={() => send(api, view, { t: 'dink', die: me.fresh.length ? dinkDie : null })}>Soltarlo</ArmBtn>
          </div>
        </div>
      </div>
      {(autos.length > 0 || view.ring === api.me || reducers.length > 0) && (
        <div className="dr-hook-more">
          {autos.map((c) => (
            <button key={c.uid} type="button" className="btn blue small" onClick={() => send(api, view, { t: 'auto', uid: c.uid })}>
              {a?.kind === 'discardSize' ? 'Descartar' : 'Mostrar'} {FISH_BY_ID[c.id].name} y atraparlo gratis
            </button>
          ))}
          {view.ring === api.me && <button type="button" className="btn blue small" onClick={() => send(api, view, { t: 'ring' })}>🛟 Salvavidas: −2</button>}
          {reducers.map((c) => (
            <Peek key={c.uid} label={ITEM_BY_ID[c.id].name} info={<ItemInfo id={c.id} />} onTap={() => send(api, view, { t: 'use', uid: c.uid })}>
              <ItemCard id={c.id} />
            </Peek>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------- acciones del turno ----------
function Actions({ view, api, me, mode, setMode, open, goBoard }: P & { me: PlayerView; mode: Mode; setMode: (m: Mode) => void; open: (k: 'dive' | 'coffin') => void; goBoard: () => void }) {
  const main = view.can.main;
  const hasCoffin = me.shown.some((c) => FISH_BY_ID[c.id].display === 'coffin');
  const hasSkull = me.shown.some((c) => FISH_BY_ID[c.id].display === 'skull');
  if (mode) return <div className="dr-acts"><p className="dr-dock-t"><b>Tocá un cardumen</b> en el Mar, más abajo</p><div className="dr-acts-row"><button type="button" className="btn blue small" onClick={goBoard}>Ver el Mar</button><button type="button" className="btn ghost small" onClick={() => setMode(null)}>Cancelar</button></div></div>;
  const sea = me.loc === 'sea';
  const sellable = (view.mine?.hand ?? []).concat(me.shown).filter((c) => FISH_BY_ID[c.id].value !== null);
  const canMount = sellable.length > 0 && me.mounted.some((m) => !m);
  return (
    <div className="dr-acts">
      {sea && main && (view.can.cast.length
        ? <p className="dr-dock-t"><b>Lanzá:</b> tocá un cardumen que brilla en el Mar. Antes podés bajar o usar tus lombrices.</p>
        : <p className="dr-dock-t">{me.fresh.length ? 'No hay cardúmenes a tu alcance.' : 'Sin dados frescos no podés pescar.'}</p>)}
      {!sea && main && <p className="dr-dock-t"><b>Una acción:</b> vendé, montá trofeos o comprá en una tienda del Puerto.</p>}
      <div className="dr-acts-row">
        {sea && main && view.can.cast.length > 0 && <button type="button" className="btn small" onClick={goBoard}>Ver el Mar</button>}
        {sea && main && me.depth < 3 && me.fresh.length > 0 && <button type="button" className="btn blue small" onClick={() => open('dive')}>Bajar ⬇</button>}
        {sea && main && me.worms && <button type="button" className="btn blue small" onClick={() => setMode('worms')}>Lombrices</button>}
        {!sea && main && sellable.length > 0 && <button type="button" className="btn small" onClick={() => setMode('sell')}>Vender</button>}
        {!sea && main && canMount && <button type="button" className="btn small" onClick={() => setMode('mount')}>Montar</button>}
        {!sea && main && <button type="button" className="btn blue small" onClick={goBoard}>Tiendas</button>}
        {hasSkull && <button type="button" className="btn ghost small" onClick={() => setMode('skull')}>Calavera</button>}
        {hasCoffin && <button type="button" className="btn ghost small" onClick={() => open('coffin')}>Ataúd</button>}
        {sea && main && me.lifeboat && <ArmBtn className="btn ghost small" armedText="Tocá de nuevo: llegás al Puerto, pero al final suma 10 a tus remordimientos" onGo={() => send(api, view, { t: 'lifeboat' })}>Bote</ArmBtn>}
        {main && <ArmBtn className="btn ghost small" armedText="¿Pasar? Tocá de nuevo" onGo={() => send(api, view, { t: 'pass' })}>Pasar</ArmBtn>}
      </div>
    </div>
  );
}

function SellBar({ view, api, me, mode, sel, onCancel }: P & { me: PlayerView; mode: 'sell' | 'mount'; sel: string[]; onCancel: () => void }) {
  const pool = (view.mine?.hand ?? []).concat(me.shown);
  const total = sel.reduce((a, u) => a + (fishValue(pool.find((c) => c.uid === u)?.id ?? '', me.regrets) ?? 0), 0);
  const foul = sel.filter((u) => FISH_BY_ID[pool.find((c) => c.uid === u)?.id ?? '']?.foul).length;
  const emptySlots = [0, 1, 2].filter((i) => !me.mounted[i]);
  return (
    <div className="dr-acts">
      <p className="dr-dock-t">{mode === 'sell' ? <><b>Elegí qué vender</b> en tu mano{foul ? ` · ${foul === 1 ? 'el maldito te da' : `los ${foul} malditos te dan`} ${foul} remordimiento${foul > 1 ? 's' : ''}` : ''}</> : <><b>Elegí qué montar</b> · lugares libres: {emptySlots.map((i) => `×${MOUNTS[i]}`).join(', ')}</>}</p>
      <div className="dr-acts-row">
        {mode === 'sell'
          ? <button type="button" className="btn" disabled={!sel.length} onClick={() => { fx.vib(15); send(api, view, { t: 'sell', fish: sel }); onCancel(); }}>Vender por {total} $</button>
          : <button type="button" className="btn" disabled={!sel.length} onClick={() => { send(api, view, { t: 'mount', put: sel.map((uid, i) => ({ uid, slot: emptySlots[i] })) }); onCancel(); }}>Montar {sel.length || ''}</button>}
        <button type="button" className="btn ghost small" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}

function Dive({ view, api, me, onDone }: P & { me: PlayerView; onDone: () => void }) {
  const [sel, setSel] = useState<string[]>([]);
  const max = 3 - me.depth;
  return (
    <div className="dr-detail">
      <h2 className="dr-focus-t">Bajar de profundidad</h2>
      <p>Gastá un dado cualquiera por cada profundidad que bajás. Estás en la {ROMAN[me.depth - 1]}. Más hondo hay peces que valen más, pero son más difíciles.</p>
      <div className="dr-dice">
        {me.fresh.map((d) => (
          <button key={d.id} type="button" className={`dr-diebtn ${sel.includes(d.id) ? 'sel' : ''}`} onClick={() => setSel((s) => (s.includes(d.id) ? s.filter((x) => x !== d.id) : s.length < max ? [...s, d.id] : s))}>
            <DieFace kind={d.kind} v={d.v} />
          </button>
        ))}
      </div>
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
      <h2 className="dr-focus-t">Ataúd de hierro</h2>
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

function FishSheet({ view, api, c, onDone, onMode }: P & { c: Card; onDone: () => void; onMode: (m: 'sell' | 'mount') => void }) {
  const f = FISH_BY_ID[c.id];
  const me = view.players.find((p) => p.id === api.me)!;
  const hasCloche = me.items.some((x) => ITEM_BY_ID[x.id].special === 'cloche') && !me.cloche;
  const inHand = view.mine?.hand.some((x) => x.uid === c.uid);
  const port = me.loc === 'port' && view.cur === api.me && view.phase === 'act' && view.can.main && f.value !== null;
  const v = fishValue(c.id, me.regrets);
  return (
    <div className="dr-detail">
      <FishInfo id={c.id} extra={v !== null ? `Hoy vale ${v}$.` : undefined} />
      <div className="dr-sheet-acts">
        {port && <button type="button" className="btn" onClick={() => onMode('sell')}>Vender{f.foul ? ' (te da un remordimiento)' : ''}</button>}
        {port && !me.mounted.every(Boolean) && <button type="button" className="btn" onClick={() => onMode('mount')}>Montarlo como trofeo</button>}
        {inHand && f.eat?.length && <button type="button" className="btn blue" disabled={!view.can.free} onClick={() => { send(api, view, { t: 'eat', uid: c.uid }); onDone(); }}>Comerlo</button>}
        {inHand && hasCloche && f.size === 'S' && <button type="button" className="btn blue" disabled={!view.can.free} onClick={() => { send(api, view, { t: 'cloche', uid: c.uid }); onDone(); }}>Ponerlo bajo la campana de cristal</button>}
      </div>
      {!view.can.free && <p className="hint">Se puede usar en tu turno.</p>}
      {view.can.free && me.loc === 'sea' && f.value !== null && <p className="hint">Para venderlo o montarlo tenés que estar en el Puerto.</p>}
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
function Shop({ view, api, me, enabled }: P & { me: PlayerView; enabled: boolean }) {
  const [disc, setDisc] = useState<string[]>([]);
  const [ring, setRing] = useState(false);
  const discounts = me.dinks.concat(me.items).filter((c) => shopDiscount(c) > 0);
  const off = madness(me.regrets).discount + disc.reduce((a, u) => a + shopDiscount(discounts.find((c) => c.uid === u)!), 0) + (ring ? 2 : 0);
  return (
    <div className="dr-shops">
      {enabled && (discounts.length > 0 || view.ring === api.me) && (
        <div className="dr-items">
          {discounts.map((c) => (
            <button key={c.uid} type="button" className={`dr-opt k-item ${disc.includes(c.uid) ? 'sel' : ''}`} onClick={() => setDisc((s) => (s.includes(c.uid) ? s.filter((x) => x !== c.uid) : [...s, c.uid]))}>
              <ItemCard id={c.id} /><small>−{shopDiscount(c)}$</small>
            </button>
          ))}
          {view.ring === api.me && <button type="button" className={`dr-opt k-text ${ring ? 'sel' : ''}`} onClick={() => setRing(!ring)}><b>🛟 Salvavidas</b><small>−2$</small></button>}
        </div>
      )}
      {(['rod', 'reel', 'supply', 'dice'] as ShopKind[]).map((k) => {
        const used = me.shops.includes(k);
        const empty = k === 'dice' ? view.bag.teal + view.bag.green + view.bag.orange === 0 : view.decks[k] === 0;
        return (
          <div key={k} className={`dr-shop ${used ? 'used' : ''}`}>
            <h3><ItemIcon kind={k === 'dice' ? 'supply' : k} s={18} /> {SHOP_NAME[k]}{used ? ' · ya fuiste hoy' : empty ? ' · agotada' : ''}</h3>
            <div className="dr-shop-row">
              {SHOP_PRICES.map((price, i) => {
                const cost = Math.max(0, price - off);
                return (
                  <button key={price} type="button" className="btn small" disabled={!enabled || used || empty || cost > me.bucks} onClick={() => { fx.vib(12); send(api, view, { t: 'shop', shop: k, price, disc, ring }); }}>
                    <span>{cost}${cost !== price ? <s> {price}$</s> : null}</span><small>{shopWhat(k, i)}</small>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {!enabled && <p className="hint">Comprar es tu acción del turno: esperá a que te toque.</p>}
    </div>
  );
}

// ---------- qué pasó ----------
function LogTab({ view, api }: P) {
  return (
    <section className="dr-tab">
      {view.notes.length > 0 && (
        <>
          <h3 className="dr-h">Lo que espiaste <small>(solo vos)</small></h3>
          <ul className="dr-notes">{view.notes.slice().reverse().slice(0, 8).map((n) => <li key={n.n}>{n.text}</li>)}</ul>
        </>
      )}
      <h3 className="dr-h">Qué pasó</h3>
      <ul className="dr-log">
        {view.log.slice().reverse().map((l) => (
          <li key={l.n}>
            {l.who ? <Ficha look={api.look(l.who)} s={20} /> : <span className="dr-log-dot" />}
            <span>{fmt(api, l.text)}{l.why && <small> {l.why}</small>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Grave({ view }: { view: View }) {
  return (
    <div className="dr-detail">
      <p className="sub">Mazos: {view.decks.rod} cañas, {view.decks.reel} reeles, {view.decks.supply} provisiones, {view.decks.dink} cachivaches. Remordimientos: {view.decks.regret} en el mazo, {view.decks.regretDisc} descartados. Bolsa: {view.bag.teal} celestes, {view.bag.green} verdes, {view.bag.orange} naranjas.</p>
      {view.grave.map((g, d) => (
        <div key={d}>
          <h3 className="dr-h">Profundidad {ROMAN[d]} <small>({g.length})</small></h3>
          <div className="dr-fishgrid">{g.length ? g.slice().reverse().map((id, i) => <Peek key={i} label={FISH_BY_ID[id].name} info={<FishInfo id={id} />}><FishCard id={id} small /></Peek>) : <span className="sub">Vacío.</span>}</div>
        </div>
      ))}
    </div>
  );
}

// ---------- avisos: cada cosa que pasa, explicada, de a una ----------
const QUIET = /^(Empieza el|.* paga con|.* lanza en)/;
/** Un aviso chico es importante si te nombra y tiene que ver con tus remordimientos. */
const important = (l: LogLine, me: PlayerId) => l.text.includes(`{{${me}}}`) && /remordimiento/i.test(l.text);

export function Avisos({ view, api }: P) {
  const last = view.log.at(-1)?.n ?? 0;
  const seen = useRef(last);
  const [queue, setQueue] = useState<LogLine[]>([]);
  useEffect(() => {
    if (last <= seen.current) { seen.current = Math.min(seen.current, last); return; }
    const fresh = view.log.filter((l) => l.n > seen.current && !QUIET.test(l.text));
    seen.current = last;
    if (fresh.length) setQueue((q) => q.concat(fresh).slice(-12));
  }, [last]); // eslint-disable-line react-hooks/exhaustive-deps
  // Los que te tocan de cerca (robás o perdés un remordimiento) se quedan hasta que los toques.
  // Los demás se van solos. Un toque siempre pasa al siguiente; lo viejo queda en "Qué pasó".
  const cur = queue[0];
  const keep = !!cur && important(cur, api.me);
  useEffect(() => {
    if (!cur || keep) return;
    const t = setTimeout(() => setQueue((q) => (q[0]?.n === cur.n ? q.slice(1) : q)), queue.length > 2 ? 1500 : 2600);
    return () => clearTimeout(t);
  }, [cur?.n, keep]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cur) return null;
  const mine = cur.who === api.me;
  return createPortal(
    <button type="button" className={`dr-aviso ${mine ? 'mine' : ''} ${keep ? 'keep' : ''}`} key={cur.n} onClick={() => setQueue((q) => q.slice(1))} aria-live="polite">
      {cur.fish && FISH_BY_ID[cur.fish] ? <span className="dr-aviso-card"><FishCard id={cur.fish} small /></span>
        : cur.item && ITEM_BY_ID[cur.item] ? <span className="dr-aviso-item"><ItemCard id={cur.item} /></span>
        : cur.who ? <Ficha look={api.look(cur.who)} s={34} /> : null}
      <span className="dr-aviso-t">
        <b>{fmt(api, cur.text)}</b>
        {cur.why && <small>{cur.why}</small>}
      </span>
      {queue.length > 1 ? <span className="dr-aviso-n">+{queue.length - 1}</span> : <span className="dr-aviso-x" aria-hidden="true">✕</span>}
    </button>,
    document.body,
  );
}

type Got = { key: string; kind: 'reg'; v: number } | { key: string; kind: 'dink' | 'item'; id: string };
/** Lo que robaste vos: se muestra en grande solo en tu celu, como cuando mirás la carta, y se guarda con un toque. */
function CoinWatch({ view, api }: P) {
  const last = useRef(view.coin?.n ?? 0);
  useEffect(() => {
    const c = view.coin;
    if (!c || c.n <= last.current) return;
    last.current = c.n;
    if (c.who === api.me) avisos.push(<CoinResult coin={c} />, 'dim');
  }, [view.coin?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function Robaste({ view, me }: { view: View; me: PlayerView }) {
  const prev = useRef<{ keys: Set<string>; ask: boolean } | null>(null);
  const regs = view.mine?.regrets ?? [];
  const keys = [...regs.map((r) => r.uid), ...me.dinks.map((c) => c.uid), ...me.items.map((c) => c.uid)];
  const sig = keys.join(',');
  useEffect(() => {
    const p = prev.current;
    prev.current = { keys: new Set(keys), ask: !!view.ask };
    if (!p) return;
    const got: Got[] = [];
    for (const r of regs) if (!p.keys.has(r.uid)) got.push({ key: r.uid, kind: 'reg', v: r.v });
    for (const c of me.dinks) if (!p.keys.has(c.uid)) got.push({ key: c.uid, kind: 'dink', id: c.id });
    // Lo que elegiste en una tienda ya lo viste al elegirlo.
    if (!p.ask) for (const c of me.items) if (!p.keys.has(c.uid)) got.push({ key: c.uid, kind: 'item', id: c.id });
    if (got.length) fx.vib(15);
    // Van a la cola de avisos de la app: de a uno y se cierran tocándolos.
    for (const g of got) avisos.push(<GotCard g={g} />, 'dim');
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (prev.current) prev.current.ask = !!view.ask; }, [view.ask]);
  return null;
}

function GotCard({ g }: { g: Got }) {
  const title = g.kind === 'reg' ? 'Robaste un remordimiento' : g.kind === 'dink' ? 'Robaste un cachivache' : `Robaste: ${KIND_NAME[ITEM_BY_ID[g.id].kind].toLowerCase()}`;
  return (
    <div className="dr-got">
      <span className="dr-got-t">{title}</span>
      <span className="dr-got-c">{g.kind === 'reg' ? <RegretCard v={g.v} /> : <ItemInfo id={g.id} />}</span>
      {g.kind === 'reg' ? <span className="dr-got-s">Vale <b>{g.v}</b> al final. Es secreto: nadie más lo ve.</span> : <span className="dr-got-s">Va a tu mano.</span>}
    </div>
  );
}

// ---------- final ----------
function Final({ view, api }: P) {
  const f = view.final!;
  const top = f.lines[0];
  return (
    <div className="dr dr-final-screen">
      <GameHeader eyebrow={f.reason === 'empty' ? 'El Mar quedó vacío' : 'Fin de la semana'} title={top.pid === api.me ? '¡Ganaste!' : `Gana ${api.name(top.pid)}`} />
      <p className="sub">Mayor valor de remordimientos: {f.worst.map((p) => api.name(p)).join(' y ')} ({f.lines.find((l) => l.pid === f.worst[0])?.regretValue}). {f.worst.length > 1 ? 'Pierden' : 'Pierde'} un pez montado{view.seats.length === 2 ? ' (el de menor valor)' : ' (el de mayor valor)'}.</p>
      <ol className="dr-final">
        {f.lines.map((l, i) => {
          const tie = i > 0 && f.lines[i - 1].total === l.total;
          return (
            <li key={l.pid} style={{ '--i': i } as CSSProperties}>
              <div className="dr-final-h">
                <Ficha look={api.look(l.pid)} s={34} />
                <b>{api.name(l.pid)}</b>
                <span className="dr-final-t"><Count value={l.total} /></span>
              </div>
              <p className="sub">Mano {l.hand} · montados {l.mounted}{l.cloche ? ` · campana ${l.cloche}` : ''} · plata {l.bucks}</p>
              <p className="sub">Remordimientos: {f.reveal[l.pid].regrets.join(' + ') || '—'} = {l.regretValue} ({l.regretCards} cartas){l.lost.length ? ` · pierde ${l.lost.map((id) => FISH_BY_ID[id].name).join(', ')}` : ''}</p>
              {f.reveal[l.pid].hand.length > 0 && <div className="dr-fishgrid">{f.reveal[l.pid].hand.map((id, k) => <FishCard key={k} id={id} small />)}</div>}
              {tie && <p className="note">Empate en puntos: desempata el menor valor de remordimientos y después menos cartas de remordimiento (ya está aplicado en este orden).</p>}
            </li>
          );
        })}
      </ol>
      <p className="hint">Los puntos de la noche se reparten por puntaje; si hubo empate en puntos, la app no aplica el desempate del juego a los puntos de la noche.</p>
      <LogTab view={view} api={api} />
    </div>
  );
}

// ---------- sonido y vibración ----------
export function feedback(prev: View, v: View, api: GameApi) {
  if (v.ev.n !== prev.ev.n) {
    const t = v.ev.type;
    if (t === 'end') fx.vib([30, 60, 30, 60, 80]);
    else if ((t === 'catch' || t === 'regret' || t === 'give') && v.ev.who === api.me) fx.vib(25);
  }
  const mine = v.cur === api.me && v.phase === 'act';
  if (mine && (prev.cur !== api.me || prev.turnNo !== v.turnNo)) fx.vib(30);
  if (v.ask && v.ask.id !== prev.ask?.id) fx.vib(15);
}

