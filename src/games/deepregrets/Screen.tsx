// Pantalla de Deep Regrets, armada como un juego de celu: arriba tu estado y los jugadores,
// al medio una pestaña (el Mar o el Puerto, tu mano, tu bote, qué pasó) y abajo una bandeja fija
// con tus dados y lo que podés hacer ahora. Los avisos explican cada cosa que pasa.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { GameApi, PlayerId } from '../../core/types';
import { Count, Ficha, GameHeader, Sheet } from '../../components/ui';
import { Peek } from '../../components/Peek';
import { Tutorial, useTutorial } from '../../components/Tutorial';
import { fx } from '../../lib/fx';
import { CAPTAINS, CAPTAIN_NAME, DAYS, DIFF_RANGE, FISH_BY_ID, ITEM_BY_ID, MOUNTS, SHOP_PRICES, SIZE_NAME, madness } from './cards';
import { DieFace, FishBack, FishCard, FishInfo, ItemCard, ItemIcon, ItemInfo, RegretCard } from './art';
import { SHOP_KEEP, SHOP_LOOK, shopDiscount, type Action, type PlayerView, type ShopKind, type View } from './logic';
import type { Ask, Card, Die, LogLine, Opt } from './engine';
import { TUTORIAL } from './tutorial';
import { img } from './img';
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
const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
const fishValue = (id: string, regrets: number) => {
  const f = FISH_BY_ID[id];
  if (!f || f.value === null) return null;
  const m = madness(regrets);
  return Math.max(0, f.value + (f.foul ? m.foul : m.fair));
};

type Mode = null | 'worms' | 'skull' | 'sell' | 'mount';
type Tab = 'mar' | 'mano' | 'bote' | 'log';
type SheetK = null | { k: 'player'; p: PlayerId } | { k: 'dive' } | { k: 'coffin' } | { k: 'grave' } | { k: 'fish'; c: Card } | { k: 'item'; c: Card };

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

export function Screen({ view, api }: P) {
  const [tab, setTab] = useState<Tab>('mar');
  const [mode, setMode] = useState<Mode>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [sheet, setSheet] = useState<SheetK>(null);
  const [seaPeek, setSeaPeek] = useState(false);
  const [tuto, openTuto, closeTuto] = useTutorial('deepregrets');
  const me = view.players.find((p) => p.id === api.me);
  const myTurn = view.cur === api.me && view.phase === 'act';
  // Si cambia el turno o la fase, se cancela lo que estabas eligiendo.
  useEffect(() => { setMode(null); }, [view.cur, view.phase, view.turnNo]);
  useEffect(() => {
    setSel([]);
    if (mode === 'sell' || mode === 'mount') setTab('mano');
    if (mode === 'worms' || mode === 'skull') { setTab('mar'); setSeaPeek(true); }
  }, [mode]);
  // Con un pez en tu anzuelo, se ve el Mar.
  useEffect(() => { if (view.hook?.p === api.me) setTab('mar'); }, [view.hook?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  // Al llegar al Puerto se ve el Puerto (y al volver al Mar, el Mar).
  useEffect(() => { setSeaPeek(false); }, [me?.loc]);
  const seenLog = useRef(view.log.at(-1)?.n ?? 0);
  if (tab === 'log') seenLog.current = view.log.at(-1)?.n ?? 0;
  const newLog = view.log.filter((l) => l.n > seenLog.current).length;
  if (view.final) return <Final view={view} api={api} />;
  if (view.phase === 'pick') return <Pick view={view} api={api} />;
  const atPort = me?.loc === 'port';
  const tabs: { id: Tab; label: string; icon: ReactNode; badge?: number }[] = [
    { id: 'mar', label: atPort ? 'Puerto' : 'Mar', icon: atPort ? <PortIcon /> : <BoatIcon /> },
    { id: 'mano', label: 'Mano', icon: <ItemIcon kind="dink" s={20} />, badge: view.mine?.hand.length || undefined },
    { id: 'bote', label: 'Bote', icon: <ItemIcon kind="rod" s={20} /> },
    { id: 'log', label: 'Pasó', icon: <ItemIcon kind="supply" s={20} />, badge: newLog || undefined },
  ];
  return (
    <div className={`dr ${atPort ? 'at-port' : ''}`}>
      <Hud view={view} api={api} onHelp={openTuto} onGrave={() => setSheet({ k: 'grave' })} />
      <Players view={view} api={api} onOpen={(p) => setSheet({ k: 'player', p })} />
      <div className="dr-body" key={`${tab}-${atPort && !seaPeek ? 'port' : 'sea'}`}>
        {tab === 'mar' && (atPort && !seaPeek
          ? <Port view={view} api={api} me={me!} onSea={() => setSeaPeek(true)} />
          : <Sea view={view} api={api} mode={mode} onDone={() => setMode(null)} onPort={atPort ? () => setSeaPeek(false) : undefined} />)}
        {tab === 'mano' && me && view.mine && <Hand view={view} api={api} me={me} mode={mode} sel={sel} setSel={setSel} onFish={(c) => setSheet({ k: 'fish', c })} />}
        {tab === 'bote' && me && view.mine && <Boat view={view} api={api} me={me} onItem={(c) => setSheet({ k: 'item', c })} />}
        {tab === 'log' && <LogTab view={view} api={api} />}
      </div>
      <Dock view={view} api={api} me={me} myTurn={myTurn} mode={mode} setMode={setMode} sel={sel} open={(k) => setSheet({ k } as SheetK)}>
        <nav className="dr-tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => { setTab(t.id); if (t.id === 'mar') setSeaPeek(false); }}>
              {t.icon}<span>{t.label}</span>
              {t.badge ? <b key={t.badge} className={`dr-badge ${t.id === 'log' ? 'new' : ''}`}>{t.badge}</b> : null}
            </button>
          ))}
        </nav>
      </Dock>
      <Avisos view={view} api={api} />
      <Sheet open={sheet?.k === 'player'} onClose={() => setSheet(null)} title={sheet?.k === 'player' ? api.name(sheet.p) : ''}>
        {sheet?.k === 'player' && <PlayerDetail view={view} api={api} p={sheet.p} />}
      </Sheet>
      <Sheet open={sheet?.k === 'dive'} onClose={() => setSheet(null)} title="Tirar plomadas">
        {sheet?.k === 'dive' && me && <Dive view={view} api={api} me={me} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet?.k === 'coffin'} onClose={() => setSheet(null)} title="Ataúd de hierro">
        {sheet?.k === 'coffin' && <Coffin view={view} api={api} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet?.k === 'grave'} onClose={() => setSheet(null)} title="Cementerios y mazos">
        {sheet?.k === 'grave' && <Grave view={view} />}
      </Sheet>
      <Sheet open={sheet?.k === 'fish'} onClose={() => setSheet(null)}>
        {sheet?.k === 'fish' && <FishSheet view={view} api={api} c={sheet.c} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet?.k === 'item'} onClose={() => setSheet(null)}>
        {sheet?.k === 'item' && <ItemSheet view={view} api={api} c={sheet.c} onDone={() => setSheet(null)} />}
      </Sheet>
      {tuto && <Tutorial steps={TUTORIAL} onClose={closeTuto} note={view.ask || myTurn ? 'Te toca: cerrá el tutorial cuando quieras.' : null} />}
    </div>
  );
}

// ---------- arriba: día, tu plata, tus remordimientos y los jugadores ----------
function Hud({ view, api, onHelp, onGrave }: P & { onHelp: () => void; onGrave: () => void }) {
  const title = view.phase === 'muster' ? 'Refresco' : view.phase === 'ring' ? 'Salvavidas' : view.phase === 'declare' ? '¿Mar o Puerto?'
    : view.cur === api.me ? 'Tu turno' : view.cur ? `Juega ${api.name(view.cur)}` : 'Deep Regrets';
  return (
    <>
      <GameHeader
        eyebrow={<span className="dr-days">{DAYS.map((d, i) => <i key={d} className={i + 1 < view.day ? 'past' : i + 1 === view.day ? 'now' : ''} title={d} />)}<span>{DAYS[view.day - 1]}{view.extra !== null ? ` · quedan ${view.extra} turnos` : ''}</span></span>}
        title={title}
        right={<>
          <button type="button" className="iconbtn" aria-label="Cementerios y mazos" onClick={onGrave}><ItemIcon kind="supply" /></button>
          <button type="button" className="iconbtn dr-help" aria-label="Cómo se juega" onClick={onHelp}>?</button>
        </>}
      />
    </>
  );
}

function Players({ view, api, onOpen }: P & { onOpen: (p: PlayerId) => void }) {
  return (
    <div className="dr-players">
      {view.seats.map((id) => {
        const p = view.players.find((x) => x.id === id)!;
        return (
          <button key={id} type="button" className={`dr-pl ${view.cur === id ? 'cur' : ''} ${p.passed ? 'passed' : ''} ${id === api.me ? 'me' : ''}`} onClick={() => onOpen(id)}
            title={`${where(p)} · locura ${madness(p.regrets).level}`}>
            <Ficha look={api.look(id)} s={26} crown={view.first === id} />
            <span className="dr-pl-n">{id === api.me ? 'Vos' : api.name(id)}{p.loc === 'port' ? <PortIcon /> : null}{view.ring === id ? ' 🛟' : ''}{p.passed ? <small> pasó</small> : null}</span>
            <span className="dr-pl-s"><b><Count value={p.bucks} />$</b> <span className="foul"><Count value={p.regrets} /><RegIcon /></span> {p.hand}🐟</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------- el Mar ----------
const ROW_H = 92;
function Sea({ view, api, mode, onDone, onPort }: P & { mode: Mode; onDone: () => void; onPort?: () => void }) {
  const pick = mode === 'worms' || mode === 'skull';
  const revealed = view.sea.flatMap((sh) => (sh.top?.id && sh.top.up ? [sh.top.uid] : []));
  const flipped = useNew(revealed);
  const atSea = view.players.filter((p) => p.loc === 'sea');
  const atPort = view.players.filter((p) => p.loc === 'port');
  return (
    <section className="dr-sea">
      <div className="dr-harbor">
        <PortIcon />
        <span>Puerto</span>
        <span className="dr-harbor-who">{atPort.map((p) => <Ficha key={p.id} look={api.look(p.id)} s={22} />)}</span>
        {onPort && <button type="button" className="btn ghost small dr-back-port" onClick={onPort}>Volver al Puerto</button>}
      </div>
      {pick && <p className="dr-pickhint">{mode === 'worms' ? 'Tocá un cardumen para espiar con tu lata de lombrices' : 'Tocá un cardumen para espiar con la Calavera'}</p>}
      <div className="dr-grid">
        {/* Los barcos: cada uno se mueve a su profundidad. */}
        <div className="dr-boats" aria-hidden="true">
          {atSea.map((p) => {
            const same = atSea.filter((q) => q.depth === p.depth);
            const k = same.indexOf(p);
            return (
              <span key={p.id} className={`dr-boat ${p.id === api.me ? 'me' : ''}`} style={{ transform: `translate(${(k % 2) * 14}px, ${(p.depth - 1) * ROW_H + 30 + Math.floor(k / 2) * 18 + k * 4}px)` } as CSSProperties}>
                <Ficha look={api.look(p.id)} s={p.id === api.me ? 26 : 20} />
              </span>
            );
          })}
        </div>
        {[0, 1, 2].map((d) => (
          <div key={d} className={`dr-row d${d + 1}`}>
            <span className="dr-row-l">{ROMAN[d]}</span>
            {[0, 1, 2].map((c) => {
              const s = d * 3 + c;
              const sh = view.sea[s];
              const t = sh.top;
              const can = view.can.cast.includes(s) && !mode;
              const canPick = pick && t && !t.up;
              const hooked = view.hook?.s === s;
              const onTap = canPick ? () => { send(api, view, mode === 'worms' ? { t: 'worms', s } : { t: 'skull', s }); onDone(); } : can ? () => { fx.vib(12); send(api, view, { t: 'cast', s }); } : undefined;
              const info = t ? (t.id ? <FishInfo id={t.id} extra={`${shoalName(s)} · quedan ${sh.n}${t.up ? '' : ' · lo espiaste'}`} /> : (
                <div className="dr-info"><FishBack depth={d + 1} size={t.size} /><div className="dr-info-t"><p><b>{shoalName(s)}</b>: {sh.n} peces.</p><p>Arriba hay un pez {SIZE_NAME[t.size]} boca abajo. Dificultad esperable: {DIFF_RANGE[(d + 1) as 1 | 2 | 3][t.size]} (salvo que sea un evento).</p></div></div>
              )) : <p>{shoalName(s)}: vacío.</p>;
              return (
                <Peek key={c} label={`Cardumen ${shoalName(s)}`} info={info} onTap={onTap} className={`dr-shoal ${can || canPick ? 'can' : ''} ${hooked ? 'hooked' : ''} ${!t ? 'empty' : ''}`}>
                  {t ? (t.id ? <span className={`dr-flipwrap ${t.uid && flipped.has(t.uid) ? 'dr-flip' : ''}`}><FishCard id={t.id} small /></span> : <FishBack depth={d + 1} size={t.size} />) : <span className="dr-empty">vacío</span>}
                  {t && <span className="dr-shoal-n">{sh.n}</span>}
                  {t?.id && !t.up && <span className="dr-shoal-k" title="Lo espiaste">👁</span>}
                  {sh.known.length > 0 && <span className="dr-shoal-k2" title="Conocés otros peces de este cardumen">+{sh.known.length}👁</span>}
                  {hooked && <span className="dr-line" aria-hidden="true" />}
                </Peek>
              );
            })}
          </div>
        ))}
      </div>
      {view.plug && <p className="dr-plug">El Tapón: al empezar cada turno se descarta el primer pez del Mar.</p>}
    </section>
  );
}

// ---------- el Puerto ----------
function Port({ view, api, me, onSea }: P & { me: PlayerView; onSea: () => void }) {
  const myTurn = view.cur === api.me && view.phase === 'act';
  return (
    <section className="dr-port">
      <div className="dr-port-art" aria-hidden="true"><PortScene /></div>
      <div className="dr-port-h">
        <h2>El Puerto</h2>
        <button type="button" className="btn ghost small" onClick={onSea}>Ver el Mar</button>
      </div>
      <p className="sub">Vendé peces (los malditos dan remordimientos), montá trofeos o comprá. Cada tienda, una vez por día.</p>
      <Shop view={view} api={api} me={me} enabled={myTurn && view.can.main} />
    </section>
  );
}

// ---------- tu mano ----------
function Hand({ view, me, mode, sel, setSel, onFish }: P & { me: PlayerView; mode: Mode; sel: string[]; setSel: (f: (s: string[]) => string[]) => void; onFish: (c: Card) => void }) {
  const mine = view.mine!;
  const selling = mode === 'sell' || mode === 'mount';
  const pool = mine.hand.concat(me.shown.filter((c) => FISH_BY_ID[c.id].value !== null));
  const emptySlots = [0, 1, 2].filter((i) => !me.mounted[i]);
  const fresh = useNew(pool.map((c) => c.uid));
  const tapFish = (c: Card) => {
    if (!selling) { onFish(c); return; }
    if (FISH_BY_ID[c.id].value === null) return;
    setSel((s) => (s.includes(c.uid) ? s.filter((x) => x !== c.uid) : mode === 'mount' && s.length >= emptySlots.length ? s : [...s, c.uid]));
  };
  const others = me.shown.filter((c) => FISH_BY_ID[c.id].value === null);
  return (
    <section className="dr-tab">
      <h3 className="dr-h">Tu mano <small>(solo vos la ves)</small></h3>
      {selling && <p className="note">{mode === 'sell' ? 'Tocá los peces que vendés.' : `Tocá hasta ${emptySlots.length} peces para montar (van a los lugares vacíos en orden).`}</p>}
      <div className="dr-fishgrid">
        {pool.length ? pool.map((c) => (
          <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} extra={fishValue(c.id, me.regrets) !== null ? `Hoy vale ${fishValue(c.id, me.regrets)}$.` : undefined} />} onTap={() => tapFish(c)} className={`${sel.includes(c.uid) ? 'sel' : ''} ${fresh.has(c.uid) ? 'dr-land' : ''}`}>
            <FishCard id={c.id} small value={fishValue(c.id, me.regrets)} />
            {me.shown.some((x) => x.uid === c.uid) && <span className="dr-tag">a la vista</span>}
          </Peek>
        )) : <p className="sub dr-empty-t">Todavía no pescaste nada.</p>}
      </div>
      {!selling && pool.length > 0 && <p className="hint">Tocá un pez para comerlo o usarlo. Mantenelo apretado para leerlo.</p>}
      {others.length > 0 && (
        <>
          <h3 className="dr-h">A la vista</h3>
          <div className="dr-fishgrid">{others.map((c) => <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />}><FishCard id={c.id} small /></Peek>)}</div>
        </>
      )}
      <h3 className="dr-h">Remordimientos <small>({mine.regrets.length} cartas · valor {mine.regretValue}{me.lifeboat ? '' : ', con el bote'})</small></h3>
      <RegretRow regs={mine.regrets} />
      <p className="hint">Al final, el que tiene el mayor valor de remordimientos pierde un pez montado.</p>
    </section>
  );
}

function RegretRow({ regs }: { regs: { uid: string; v: number }[] }) {
  const fresh = useNew(regs.map((r) => r.uid));
  return (
    <div className="dr-regs">
      {regs.length ? regs.map((r) => <span key={r.uid} className={fresh.has(r.uid) ? 'dr-regin' : ''}><RegretCard v={r.v} small /></span>) : <span className="sub">Ninguno. Por ahora.</span>}
    </div>
  );
}

// ---------- tu bote: montados, objetos y locura ----------
function Boat({ view, api, me, onItem }: P & { me: PlayerView; onItem: (c: Card) => void }) {
  const m = madness(me.regrets);
  return (
    <section className="dr-tab">
      <CaptainBoard pl={me} ring={view.ring === api.me} />
      <h3 className="dr-h">Objetos <small>(tocá para usar)</small></h3>
      <Items view={view} api={api} pl={me} onItem={onItem} />
      <h3 className="dr-h">Locura {m.level}</h3>
      <p className="sub">Con {me.regrets} {me.regrets === 1 ? 'remordimiento' : 'remordimientos'}: los peces justos valen {sign(m.fair)}, los malditos {sign(m.foul)}, podés tener hasta {m.maxDice} dados frescos{m.discount ? ' y las tiendas te cobran 1 $ menos' : ''}.</p>
      <p className="sub">Lata de lombrices {me.worms ? 'boca arriba (espiás un cardumen)' : 'usada'} · Bote {me.lifeboat ? 'sin usar' : 'usado (+10 a tus remordimientos)'}{view.ring === api.me ? ' · tenés el salvavidas (−2 a una dificultad)' : ''}.</p>
      {me.loc === 'sea' && me.lifeboat && view.cur === api.me && view.can.main && (
        <ArmBtn className="btn ghost" armedText="Tocá de nuevo: llegás al Puerto, pero al final suma 10 a tus remordimientos" onGo={() => send(api, view, { t: 'lifeboat' })}>Abandonar el barco (bote)</ArmBtn>
      )}
    </section>
  );
}

function PlayerDetail({ view, api, p }: P & { p: PlayerId }) {
  const pl = view.players.find((x) => x.id === p)!;
  const m = madness(pl.regrets);
  return (
    <div className="dr-detail">
      <p className="sub">{where(pl)} · {pl.bucks}$ · {pl.regrets} remordimientos (locura {m.level}: justos {sign(m.fair)}, malditos {sign(m.foul)}, máx. {m.maxDice} dados) · {pl.hand} peces en la mano</p>
      <p className="sub">Lata de lombrices {pl.worms ? 'boca arriba' : 'usada'} · Bote {pl.lifeboat ? 'sin usar' : 'usado (+10)'}{view.ring === p ? ' · tiene el salvavidas' : ''}</p>
      <CaptainBoard pl={pl} ring={view.ring === p} />
      {pl.shown.length > 0 && (<><h3 className="dr-h">A la vista</h3><div className="dr-fishgrid">{pl.shown.map((c) => <Peek key={c.uid} label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />}><FishCard id={c.id} small /></Peek>)}</div></>)}
      <h3 className="dr-h">Objetos</h3>
      <Items view={view} api={api} pl={pl} />
    </div>
  );
}

/** Dónde cae cada número de la fila de plata del tablero (en % del ancho). */
const BUCK_X = (n: number) => 44.6 + n * 5.05;

/**
 * El tablero del pescador, como en la mesa: los trofeos montados arriba, la plata marcada en su fila,
 * los dados frescos y gastados en sus zonas, y abajo la lata, el bote, la caña y el reel.
 */
function CaptainBoard({ pl, ring }: { pl: PlayerView; ring?: boolean }) {
  const fresh = useNew(pl.mounted.flatMap((c) => (c ? [c.uid] : [])));
  const spentNew = useNew(pl.spent.map((d) => d.id));
  const rod = pl.items.find((c) => c.uid === pl.rod);
  const reel = pl.items.find((c) => c.uid === pl.reel);
  const gear = (c: Card | undefined, what: string) => (c
    ? <Peek label={ITEM_BY_ID[c.id].name} info={<ItemInfo id={c.id} />}><ItemCard id={c.id} /></Peek>
    : <span className="dr-cb-empty">{what}</span>);
  return (
    <div className="dr-cb">
      <div className="dr-cb-row top">
        {pl.mounted.map((c, i) => (
          <div key={i} className="dr-cb-cell">
            {c ? <Peek label={FISH_BY_ID[c.id].name} info={<FishInfo id={c.id} />} className={fresh.has(c.uid) ? 'dr-land' : ''}><FishCard id={c.id} small /></Peek>
              : <span className="dr-cb-empty">×{MOUNTS[i]}</span>}
          </div>
        ))}
      </div>
      <div className="dr-cb-board">
        <img src={img.captain(pl.capt ?? 'alba')} alt="" draggable={false} />
        <span className="dr-cb-buck" style={{ left: `${BUCK_X(Math.min(pl.bucks, 10))}%` }} aria-label={`${pl.bucks} $`} />
        <div className="dr-cb-fresh">{pl.fresh.map((d) => <DieFace key={`${d.id}:${d.v}`} kind={d.kind} v={d.v} s={24} />)}</div>
        <div className="dr-cb-spent">{pl.spent.map((d) => <span key={d.id} className={spentNew.has(d.id) ? 'dr-spend' : ''}><DieFace kind={d.kind} v={d.v} s={18} dim /></span>)}</div>
      </div>
      <div className="dr-cb-row">
        <div className="dr-cb-cell tokens">
          <img className={pl.worms ? '' : 'used'} src={img.back('worms')} alt={pl.worms ? 'Lata de lombrices boca arriba' : 'Lata de lombrices usada'} />
          <img className={pl.lifeboat ? '' : 'used'} src={img.back('lifeboat')} alt={pl.lifeboat ? 'Bote sin usar' : 'Bote usado'} />
          {ring && <span className="dr-cb-ring" title="Salvavidas">🛟</span>}
        </div>
        <div className="dr-cb-cell">{gear(rod, 'Sin caña')}</div>
        <div className="dr-cb-cell">{gear(reel, 'Sin reel')}</div>
      </div>
      {pl.cloche && <div className="dr-mount"><span className="dr-mount-x">Campana</span><FishCard id={pl.cloche.id} small /></div>}
    </div>
  );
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

// ---------- la bandeja de abajo ----------
function Dock({ view, api, me, myTurn, mode, setMode, sel, open, children }: P & { me?: PlayerView; myTurn: boolean; mode: Mode; setMode: (m: Mode) => void; sel: string[]; open: (k: 'dive' | 'coffin') => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(200);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const rolls = useMyRolls(view, api.me);
  let body: ReactNode;
  const hookMine = view.hook && view.hook.p === api.me && !view.ask && view.can.free;
  if (view.ask?.mus === 'roll' && me) body = <RollPanel key={view.ask.id} ask={view.ask} view={view} api={api} me={me} />;
  else if (view.ask) body = <AskPanel key={view.ask.id} ask={view.ask} view={view} api={api} />;
  else if (hookMine && me) body = <HookPanel view={view} api={api} me={me} rolls={rolls} />;
  else if (me && myTurn && (mode === 'sell' || mode === 'mount')) body = <SellBar view={view} api={api} me={me} mode={mode} sel={sel} onCancel={() => setMode(null)} />;
  else if (me && myTurn && !view.hook) body = <><DiceTray me={me} rolls={rolls} /><Actions view={view} api={api} me={me} mode={mode} setMode={setMode} open={open} /></>;
  else body = <>{me && <DiceTray me={me} rolls={rolls} />}<Waiting view={view} api={api} /></>;
  return (
    <>
      <div style={{ height: h + 8 }} aria-hidden="true" />
      <div className="dr-dock" ref={ref}>
        <div className="dr-dock-in">
          <div className="dr-dock-body">{body}</div>
          {children}
        </div>
      </div>
    </>
  );
}

function Waiting({ view, api }: P) {
  let t = '';
  const h = view.hook;
  if (h && h.id) {
    const f = FISH_BY_ID[h.id];
    t = `${api.name(h.p)} tiene ${f.name} en el anzuelo${h.cost ? ` · dificultad ${h.cost.diff}` : ''}`;
  } else if (view.waiting.length) t = fmt(api, view.waiting[0].pub);
  else if (view.cur) t = `Juega ${api.name(view.cur)}`;
  return <p className="dr-dock-wait">{t}{t && <span className="dr-dots"><i /><i /><i /></span>}</p>;
}

/**
 * Tus dados: los frescos grandes, los gastados chiquitos y apagados. Ruedan cuando los tirás.
 * Con `drop`, se pueden arrastrar hasta esa carta (por ejemplo, el pez del anzuelo): los que ya están
 * sobre la carta no se ven en la bandeja.
 */
function DiceTray({ me, rolls, sel, onTap, flying, drop }: { me: PlayerView; rolls: number; sel?: string[]; onTap?: (d: Die) => void; flying?: string[]; drop?: RefObject<HTMLDivElement | null> }) {
  const spentNew = useNew(me.spent.map((d) => d.id));
  const [ghost, setGhost] = useState<{ d: Die; x: number; y: number } | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const over = (x: number, y: number) => {
    const r = drop?.current?.getBoundingClientRect();
    return !!r && x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 16 && y <= r.bottom + 16;
  };
  const mark = (on: boolean) => drop?.current?.classList.toggle('on', on);
  const down = (e: ReactPointerEvent, d: Die) => {
    if (!drop || !onTap) return;
    start.current = { id: d.id, x: e.clientX, y: e.clientY, moved: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura, igual anda */ }
  };
  const move = (e: ReactPointerEvent, d: Die) => {
    const st = start.current;
    if (!st || st.id !== d.id) return;
    if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 8) return;
    st.moved = true;
    setGhost({ d, x: e.clientX, y: e.clientY });
    mark(over(e.clientX, e.clientY));
  };
  const up = (e: ReactPointerEvent, d: Die) => {
    const st = start.current;
    start.current = null; setGhost(null); mark(false);
    if (!st?.moved) return;
    skipClick.current = true;
    if (over(e.clientX, e.clientY)) { fx.vib(12); fx.play('tap'); onTap?.(d); }
  };
  const shown = drop ? me.fresh.filter((d) => !sel?.includes(d.id)) : me.fresh;
  return (
    <div className="dr-tray">
      <div className="dr-tray-fresh">
        {shown.map((d, i) => (
          <button key={`${d.id}:${d.v}:${rolls}`} type="button" style={{ '--i': i } as CSSProperties}
            className={`dr-diebtn dr-roll ${drop ? 'drag' : ''} ${sel?.includes(d.id) ? 'sel' : ''} ${flying?.includes(d.id) ? 'fly' : ''} ${ghost?.d.id === d.id ? 'lifted' : ''}`} disabled={!onTap}
            onPointerDown={(e) => down(e, d)} onPointerMove={(e) => move(e, d)} onPointerUp={(e) => up(e, d)} onPointerCancel={() => { start.current = null; setGhost(null); mark(false); }}
            onClick={() => { if (skipClick.current) { skipClick.current = false; return; } onTap?.(d); }}>
            <DieFace kind={d.kind} v={d.v} s={38} />
          </button>
        ))}
        {ghost && createPortal(<span className="dr-ghost" style={{ left: ghost.x, top: ghost.y }}><DieFace kind={ghost.d.kind} v={ghost.d.v} s={46} /></span>, document.body)}
        {drop && !shown.length && me.fresh.length > 0 && <span className="sub">Todos tus dados están sobre el pez.</span>}
        {!me.fresh.length && <span className="sub">Sin dados frescos</span>}
      </div>
      {me.spent.length > 0 && (
        <div className="dr-tray-spent" title="Dados gastados: se vuelven a tirar en el próximo Refresco">
          {me.spent.map((d) => <span key={d.id} className={spentNew.has(d.id) ? 'dr-spend' : ''}><DieFace kind={d.kind} v={d.v} s={22} dim /></span>)}
        </div>
      )}
    </div>
  );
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
function HookPanel({ view, api, me, rolls }: P & { me: PlayerView; rolls: number }) {
  const h = view.hook!;
  const [sel, setSel] = useState<string[]>([]);
  const [flying, setFlying] = useState<string[]>([]);
  const dropRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setSel([]); setFlying([]); }, [h.uid]);
  if (!h.id) return null;
  const cost = h.cost;
  const f = FISH_BY_ID[h.id];
  const free = !!cost && cost.diff === 0 && !(cost.exact !== null && cost.mustPay);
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
  const pay = () => {
    if (!valid || flying.length) return;
    fx.vib(15);
    if (free) { send(api, view, { t: 'pay', dice: [] }); return; }
    setFlying(sel);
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
                <button key={d.id} type="button" className={`dr-diebtn ${flying.includes(d.id) ? 'fly' : 'dr-land'}`} aria-label="Sacar este dado del pez" onClick={() => setSel((s) => s.filter((x) => x !== d.id))}>
                  <DieFace kind={d.kind} v={d.v} s={26} />
                </button>
              ))}
            </div>
          )}
          {!free && !sel.length && <span className="dr-drop-hint">Arrastrá dados acá</span>}
        </div>
        <div className="dr-hook-t">
          <p className="eyebrow">En tu anzuelo · {shoalName(h.s)}</p>
          <p className="dr-cost">{free ? 'Gratis' : `Dificultad ${cost?.diff}`}</p>
          {cost?.exact !== null && cost?.exact !== undefined && (cost.diff > 0 || cost.mustPay) && <p className="sub">Exactamente {cost.exact} {cost.exact === 1 ? 'dado' : 'dados'}.</p>}
          {!free && <p className={`dr-sum ${total >= (cost?.diff ?? 0) && sel.length ? 'ok' : ''}`}>Llevás <b>{total}</b> de {cost?.diff}</p>}
          {h.red > 0 && <p className="sub">Ya bajaste {h.red}.</p>}
        </div>
      </div>
      {!free && <DiceTray me={me} rolls={rolls} sel={sel} drop={dropRef} onTap={(d) => setSel((s) => (s.includes(d.id) ? s.filter((x) => x !== d.id) : [...s, d.id]))} />}
      <div className="dr-hook-acts">
        <button type="button" className="btn" disabled={!valid} onClick={pay}>{free ? 'Atraparlo gratis' : 'Atraparlo'}</button>
        <ArmBtn className="btn ghost" armedText={me.fresh.length ? `Tocá de nuevo: gastás un dado de ${me.fresh.find((d) => d.id === dinkDie)?.v ?? '?'} y robás un cachivache` : 'Tocá de nuevo para soltarlo'} onGo={() => send(api, view, { t: 'dink', die: me.fresh.length ? dinkDie : null })}>Soltarlo</ArmBtn>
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
function Actions({ view, api, me, mode, setMode, open }: P & { me: PlayerView; mode: Mode; setMode: (m: Mode) => void; open: (k: 'dive' | 'coffin') => void }) {
  const main = view.can.main;
  const hasCoffin = me.shown.some((c) => FISH_BY_ID[c.id].display === 'coffin');
  const hasSkull = me.shown.some((c) => FISH_BY_ID[c.id].display === 'skull');
  const fish = !!(view.mine?.hand.length || me.shown.some((c) => FISH_BY_ID[c.id].value !== null));
  if (mode) return <div className="dr-acts"><button type="button" className="btn ghost" onClick={() => setMode(null)}>Cancelar</button></div>;
  return (
    <div className="dr-acts">
      {me.loc === 'sea' && main && (
        <p className="dr-dock-t">{view.can.cast.length ? <><b>Tocá un cardumen</b> para lanzar</> : me.fresh.length ? 'No hay cardúmenes a tu alcance' : 'Sin dados frescos no podés pescar'}</p>
      )}
      {me.loc === 'port' && main && <p className="dr-dock-t"><b>Vendé, montá o comprá</b> (arriba están las tiendas)</p>}
      <div className="dr-acts-row">
        {me.loc === 'sea' && main && me.depth < 3 && me.fresh.length > 0 && <button type="button" className="btn blue small" onClick={() => open('dive')}>Bajar ⬇</button>}
        {me.loc === 'sea' && main && me.worms && <button type="button" className="btn blue small" onClick={() => setMode('worms')}>Lombrices</button>}
        {me.loc === 'port' && main && <button type="button" className="btn small" disabled={!fish} onClick={() => setMode('sell')}>Vender</button>}
        {me.loc === 'port' && main && <button type="button" className="btn small" disabled={!fish || me.mounted.every(Boolean)} onClick={() => setMode('mount')}>Montar</button>}
        {hasSkull && <button type="button" className="btn ghost small" onClick={() => setMode('skull')}>Calavera</button>}
        {hasCoffin && <button type="button" className="btn ghost small" onClick={() => open('coffin')}>Ataúd</button>}
        {main && <ArmBtn className="btn ghost small" armedText="¿Pasar hasta mañana? Tocá de nuevo" onGo={() => send(api, view, { t: 'pass' })}>Pasar</ArmBtn>}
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
export function Avisos({ view, api }: P) {
  const last = view.log.at(-1)?.n ?? 0;
  const seen = useRef(last);
  const [queue, setQueue] = useState<LogLine[]>([]);
  useEffect(() => {
    if (last <= seen.current) { seen.current = Math.min(seen.current, last); return; }
    const fresh = view.log.filter((l) => l.n > seen.current && !QUIET.test(l.text));
    seen.current = last;
    if (fresh.length) setQueue((q) => q.concat(fresh).slice(-5));
  }, [last]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = queue[0];
  useEffect(() => {
    if (!cur) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), queue.length > 2 ? 1600 : 2600);
    return () => clearTimeout(t);
  }, [cur?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cur) return null;
  const mine = cur.who === api.me;
  return createPortal(
    <button type="button" className={`dr-aviso ${mine ? 'mine' : ''}`} key={cur.n} onClick={() => setQueue((q) => q.slice(1))} aria-live="polite">
      {cur.fish && FISH_BY_ID[cur.fish] ? <span className="dr-aviso-card"><FishCard id={cur.fish} small /></span>
        : cur.item && ITEM_BY_ID[cur.item] ? <span className="dr-aviso-item"><ItemCard id={cur.item} /></span>
        : cur.who ? <Ficha look={api.look(cur.who)} s={34} /> : null}
      <span className="dr-aviso-t">
        <b>{fmt(api, cur.text)}</b>
        {cur.why && <small>{cur.why}</small>}
      </span>
      {queue.length > 1 && <span className="dr-aviso-n">+{queue.length - 1}</span>}
    </button>,
    document.body,
  );
}

// ---------- dibujitos ----------
function RegIcon() { return <svg viewBox="0 0 14 18" width="11" height="14" aria-hidden="true" className="dr-regicon"><rect x="1" y="1" width="12" height="16" rx="3" fill="#3b2140" stroke="#b77aa8" strokeWidth="1.6" /></svg>; }
function BoatIcon() { return <svg viewBox="0 0 24 20" width="20" height="16" aria-hidden="true"><path d="M2 12 L22 12 L18 18 L6 18 Z" fill="#c98a4b" /><path d="M12 11 L12 2 L19 10 Z" fill="currentColor" /></svg>; }
function PortIcon() { return <svg viewBox="0 0 24 20" width="20" height="16" aria-hidden="true"><path d="M2 18 L22 18 M5 18 L5 9 L12 4 L19 9 L19 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><rect x="10" y="12" width="4" height="6" fill="currentColor" /></svg>; }
function PortScene() {
  return (
    <svg viewBox="0 0 320 90" width="100%" height="90">
      <rect x="0" y="58" width="320" height="32" fill="#123c48" />
      <path className="dr-wave" d="M0 60 Q20 55 40 60 T80 60 T120 60 T160 60 T200 60 T240 60 T280 60 T320 60" fill="none" stroke="#8fe0e6" strokeWidth="2" opacity=".6" />
      <rect x="18" y="52" width="150" height="8" fill="#7a5532" />
      {[30, 70, 110, 150].map((x) => <rect key={x} x={x} y="52" width="5" height="30" fill="#5a3d22" />)}
      <path d="M200 58 L250 58 L244 66 L206 66 Z" fill="#c98a4b" className="dr-bob" />
      <path d="M225 58 L225 38 L238 54 Z" fill="#eaf6f4" className="dr-bob" />
      <path d="M40 52 L40 26 L70 14 L100 26 L100 52 Z" fill="#244a58" />
      <rect x="62" y="34" width="14" height="18" fill="#f5c451" opacity=".85" />
      <path d="M120 52 L120 34 L150 34 L150 52 Z" fill="#2c5868" />
      <circle cx="285" cy="20" r="9" fill="#f5c451" opacity=".9" />
    </svg>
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
    const SOUND: Record<string, Parameters<typeof fx.play>[0]> = {
      cast: 'bubble', catch: 'coin', dink: 'pop', reveal: 'tap', sell: 'coin', shop: 'chime', day: 'dawn', end: 'win', coin: 'pop', regret: 'red', pass: 'phase', plug: 'alarm', roll: 'tap',
    };
    if (api.isHost && SOUND[t]) fx.play(SOUND[t]);
    if (t === 'end') fx.vib([30, 60, 30, 60, 80]);
    else if ((t === 'catch' || t === 'regret' || t === 'give') && v.ev.who === api.me) fx.vib(25);
  }
  const mine = v.cur === api.me && v.phase === 'act';
  if (mine && (prev.cur !== api.me || prev.turnNo !== v.turnNo)) fx.vib(30);
  if (v.ask && v.ask.id !== prev.ask?.id) fx.vib(15);
}

/** Antes del lunes: cada uno elige su pescador (sin repetir). */
function Pick({ view, api }: P) {
  const owner = (c: string) => view.players.find((p) => p.capt === c)?.id;
  const mine = view.players.find((p) => p.id === api.me)?.capt ?? null;
  const missing = view.players.filter((p) => !p.capt);
  return (
    <div className="dr dr-pick">
      <h2>Elegí tu pescador</h2>
      <p className="sub">{mine ? (missing.length ? `Esperando a ${missing.map((p) => api.name(p.id)).join(', ')}.` : 'Arranca el lunes…') : 'Es solo el dibujo de tu tablero: todos juegan igual.'}</p>
      <div className="dr-pick-grid">
        {CAPTAINS.map((c) => {
          const o = owner(c);
          const taken = !!o && o !== api.me;
          return (
            <button key={c} type="button" aria-label={CAPTAIN_NAME(c)} className={`dr-capt ${o === api.me ? 'on' : ''} ${taken ? 'taken' : ''}`} disabled={taken || !view.mine}
              onClick={() => { fx.play('tap'); send(api, view, { t: 'capt', c }); }}>
              <img src={img.captain(c)} alt="" draggable={false} />
              {o && <span className="dr-capt-who"><Ficha look={api.look(o)} s={22} />{o === api.me ? 'vos' : api.name(o)}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
