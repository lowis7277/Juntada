// Pantalla de Four Souls, como en Board Game Arena: una página con scroll y una barra fija arriba con
// qué pasa y lo que podés hacer (atacar, comprar, terminar el turno). Abajo, los jugadores, la pila,
// la mesa (monstruos, tienda, almas bonus), lo tuyo y tu mano. Lo que hay que resolver ya (responder
// en la pila, elegir algo) aparece en una capa encima de todo, con "Ver la mesa" para achicarla.
import { createContext, Fragment, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GameApi, NowLine, PlayerId } from '../../core/types';
import { Ficha, Sheet, TimerRing } from '../../components/ui';
import { Peek } from '../../components/Peek';
import { Tutorial, useTutorial } from '../../components/Tutorial';
import { fx } from '../../lib/fx';
import { colorOf, LOOK_COLORS } from '../../lib/looks';
import { ALL, CARD, charAtk, charHp, def, EXPS, pool, type Exp } from './cards';
import { ABIL } from './effects';
import { img, type Back } from './img';
import type { Action, ItemView, MonView, PlayerView, RoomView, StackView, Target, View } from './logic';
import type { Ask, LogLine, Opt } from './engine';
import { preloadArt, useArtProgress } from './preload';
import { SCENE_NAME, type SceneK } from './scenes';
import { TUTORIAL } from './tutorial';
import { Manual } from './manual';
import { Tour, useTour } from './tour';
import './foursouls.css';

type P = { view: View; api: GameApi };
type NoTi<T> = T extends unknown ? Omit<T, 'ti'> : never;
type Send = NoTi<Exclude<Action, { t: 'ans' } | { t: 'pass' }>>;
const send = (api: GameApi, v: View, a: Send) => api.send({ ...a, ti: v.ti });

// ---------- textos ----------
/** Verbos en tercera persona → con voseo, para cuando lo hiciste vos. */
const VOS: Record<string, string> = {
  acomoda: 'acomodás', activa: 'activás', ataca: 'atacás', cambia: 'cambiás', compra: 'comprás', da: 'das', declara: 'declarás', descarta: 'descartás',
  elige: 'elegís', gana: 'ganás', juega: 'jugás', le: 'le', lootea: 'looteás', mira: 'mirás', muere: 'morís', paga: 'pagás', pierde: 'perdés',
  pone: 'ponés', puede: 'podés', queda: 'quedás', recarga: 'recargás', recibe: 'recibís', regala: 'regalás', revela: 'revelás', roba: 'robás', saltea: 'salteás',
  sube: 'subís', tiene: 'tenés', tira: 'tirás', usa: 'usás', va: 'vas', vuelve: 'volvés', ataque: 'ataque',
};
/** Pone los nombres. Lo que hiciste vos se dice en segunda persona: "Tirás: 4", "a vos". */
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
  t = t.replace(/la tirada de \{\{([^}]+)\}\}/g, (m, id: string) => (id === api.me ? 'tu tirada' : m));
  return t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => (id === api.me ? 'vos' : api.name(id)));
};
const charName = (p: PlayerView) => (p.char ? def(p.char).name : '—');

// ---------- reloj de la ventana ----------
/** La hora del anfitrión, corregida, que avanza sola para el anillo de los 15 segundos. */
function useHostNow(hostNow: number) {
  const [, setT] = useState(0);
  const off = useRef(0);
  useEffect(() => { off.current = hostNow - Date.now(); }, [hostNow]);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 250); return () => clearInterval(i); }, []);
  return Date.now() + off.current;
}

// ---------- cartas ----------
/** Lo que se ve al mantener apretada una carta: grande, nítida, con su texto en castellano. */
export function CardInfo({ id, extra }: { id: string; extra?: ReactNode }) {
  const d = CARD[id];
  if (!d) return null;
  const lines: string[] = [];
  if (d.deck === 'char') lines.push(`${charHp(id)} de vida · ${charAtk(id)} de ataque.`, ABIL[id] ? '↷ Tiene su propia habilidad: tocá el personaje para usarla.' : '↷ Jugá una carta de loot adicional en este turno (en cualquier turno, en respuesta a lo que sea).');
  if (d.deck === 'room') lines.push(d.hp != null ? `Habitación que se puede atacar: ${d.hp} de vida · evasión ${d.ev}${d.atk != null ? ` · ${d.atk} de ataque` : ''}.` : 'Habitación: afecta a todos mientras esté en juego. Si en el turno murió un monstruo, el jugador activo puede descartarla al final.');
  if (d.deck === 'monster' && d.kind === 'monster') lines.push(`${d.hp} de vida · ${d.ev == null ? 'no se lo puede atacar' : `evasión ${d.ev}`}${d.atk != null ? ` · ${d.atk} de ataque` : ''}.`);
  if (d.kind === 'event') lines.push('Evento: se juega al salir y va al descarte.');
  if (d.kind === 'curse') lines.push('Maldición: el jugador activo se la da a alguien; la tiene hasta que muera.');
  if (d.aura) lines.push(d.aura === 'holy' ? 'Sagrado: funciona aunque nadie lo ataque.' : 'Maldito: funciona aunque nadie lo ataque.');
  if (d.trinket) lines.push('Trinket: al jugarlo, queda en juego como objeto.');
  if (d.deck === 'treasure') lines.push(d.act ? 'Objeto activo.' : 'Objeto pasivo.');
  if (d.deck === 'start') lines.push('Objeto inicial: Eterno (no se puede destruir).');
  return (
    <div className="fs-info">
      <img className={`fs-info-img ${d.deck === 'room' ? 'wide' : ''}`} src={img.big.card(id)} alt="" />
      <h3>{d.name}</h3>
      {d.text && <p className="fs-info-t">{d.text}</p>}
      {lines.map((l) => <p key={l} className="fs-info-m">{l}</p>)}
      {d.rewardText && <p className="fs-info-m">Recompensa: {d.rewardText}{d.souls ? ` · ${d.souls === 1 ? '1 alma' : `${d.souls} almas`}` : ''}.</p>}
      {extra}
    </div>
  );
}
/** La imagen de una carta; si no hay arte (pasa con alguna carta de expansión), su nombre. */
function CardImg({ src, name }: { src: string; name: string }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (bad) return <span className="fs-noart">{name}</span>;
  return <img src={src} alt="" draggable={false} onError={() => setBad(true)} />;
}
function Card({ id, back, w = 84, off, tag, sel, onTap, label, className = '', extra, children }: {
  id?: string | null; back?: Back; w?: number; off?: boolean; tag?: string; sel?: boolean; onTap?: () => void; label?: string; className?: string; extra?: ReactNode; children?: ReactNode;
}) {
  const style = { '--w': `${w}px` } as CSSProperties;
  const src = id ? img.card(id) : back ? img.back(back) : '';
  const name = label ?? (id ? def(id)?.name ?? '' : 'Carta');
  const body = (
    <>
      {src && <CardImg src={src} name={name} />}
      {tag && <span className="fs-tag">{tag}</span>}
      {children}
    </>
  );
  const wide = !!id && CARD[id]?.deck === 'room';
  const cls = `fs-card ${wide ? 'wide' : ''} ${off ? 'off' : ''} ${sel ? 'sel' : ''} ${onTap ? 'tap' : ''} ${className}`;
  if (!id) return <button type="button" className={cls} style={style} aria-label={name} onClick={onTap} disabled={!onTap}>{body}</button>;
  return <Peek label={name} info={<CardInfo id={id} extra={extra} />} onTap={onTap} className={cls} style={style}>{body}</Peek>;
}

// ---------- la línea de arriba ----------
export function statusLine(v: View, api: GameApi): NowLine | null {
  if (v.phase === 'setup') return { text: 'Eligiendo cómo se juega' };
  if (v.phase === 'done') return { text: v.winner ? `${v.winner === api.me ? 'Ganaste' : `Ganó ${api.name(v.winner)}`}` : 'Terminó' };
  if (v.ask) return { text: fmt(api, v.ask.title), me: true, tone: 'gold' };
  if (v.phase === 'pick') return { text: 'Eligen personaje' };
  if (v.win) { const top = v.stack.at(-1); return { text: `¿Respondés? · ${top ? fmt(api, top.label) : ''}`, tone: 'gold', me: !v.can.passed }; }
  if (v.waiting.length) return { text: fmt(api, v.waiting[0].pub), who: v.waiting[0].pid };
  if (v.combat) { const m = v.mons.find((x) => x.uid === v.combat!.mon); return { text: `${v.combat.p === api.me ? 'Atacás' : `${api.name(v.combat.p)} ataca`} a ${m ? def(m.id).name : 'un monstruo'}`, who: v.combat.p }; }
  if (v.cur === api.me) return { text: 'Te toca', me: true, tone: 'gold' };
  if (v.cur) return { text: `Juega ${api.name(v.cur)}`, who: v.cur };
  return null;
}

// ---------- la pantalla ----------
type SheetK = null
  | { k: 'log' } | { k: 'help' } | { k: 'attack' } | { k: 'buy' }
  | { k: 'item'; uid: string } | { k: 'room'; uid: string } | { k: 'give'; to: PlayerId };
type FocusK = { key: string; body: ReactNode; close?: string };

// ---------- números que vuelan ("−1 ❤", "+3¢") sobre quien cambió ----------
type FloatT = { n: number; t: string; tone: 'bad' | 'good' | 'info' };
const FloatCtx = createContext<Record<string, FloatT[]>>({});
/** Compara cada vista con la anterior: vida, plata, cartas y almas de cada jugador, y vida de los monstruos. */
function useFloats(view: View): Record<string, FloatT[]> {
  const prev = useRef<View | null>(null);
  const seq = useRef(0);
  const [fl, setFl] = useState<Record<string, FloatT[]>>({});
  useEffect(() => {
    const p = prev.current;
    prev.current = view;
    if (!p || p.phase !== 'play' || view.phase !== 'play') return;
    const add: [string, FloatT][] = [];
    const push = (k: string, d: number, unit: string, goodUp = true) => {
      if (!d) return;
      add.push([k, { n: ++seq.current, t: `${d > 0 ? '+' : '−'}${Math.abs(d)}${unit}`, tone: (d > 0) === goodUp ? 'good' : 'bad' }]);
    };
    for (const q of view.players) {
      const o = p.players.find((x) => x.id === q.id);
      if (!o) continue;
      push(`p:${q.id}`, q.hp - o.hp, ' ❤');
      push(`p:${q.id}`, q.cents - o.cents, '¢');
      push(`p:${q.id}`, q.hand - o.hand, ' 🂠');
      push(`p:${q.id}`, q.soulN - o.soulN, q.soulN - o.soulN === 1 || q.soulN - o.soulN === -1 ? ' alma' : ' almas');
    }
    for (const m of view.mons) {
      const o = p.mons.find((x) => x.uid === m.uid);
      if (o) push(`m:${m.uid}`, m.hp - o.hp, ' ❤');
    }
    if (!add.length) return;
    const ids = new Set(add.map(([, f]) => f.n));
    setFl((cur) => { const out = { ...cur }; for (const [k, f] of add) out[k] = [...(out[k] ?? []), f]; return out; });
    // Es una animación, no un aviso: se borra cuando termina de subir.
    setTimeout(() => setFl((cur) => Object.fromEntries(Object.entries(cur).map(([k, l]) => [k, l.filter((f) => !ids.has(f.n))]).filter(([, l]) => l.length))), 1700);
  }, [view]);
  return fl;
}
function Floats({ k }: { k: string }) {
  const list = useContext(FloatCtx)[k];
  if (!list?.length) return null;
  return <span className="fs-floats" aria-hidden="true">{list.map((f) => <b key={f.n} className={`fs-float ${f.tone}`}>{f.t}</b>)}</span>;
}

export function Screen(props: P) {
  const floats = useFloats(props.view);
  return <FloatCtx.Provider value={floats}><Page {...props} /></FloatCtx.Provider>;
}
function Page({ view, api }: P) {
  const [sheet, setSheet] = useState<SheetK>(null);
  const [minKey, setMinKey] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<PlayerId>>(new Set());
  const [sel, setSel] = useState<string | null>(null);
  const [tuto, openTuto, closeTuto] = useTutorial('foursouls');
  const [tour, openTour, closeTour, tourSeen] = useTour();
  // "Por qué no puedo": un texto corto abajo de los botones, que se va solo.
  const [tipText, setTipText] = useState<{ t: string; n: number } | null>(null);
  const showTip = (t: string) => setTipText((x) => ({ t, n: (x?.n ?? 0) + 1 }));
  useEffect(() => { if (!tipText) return; const k = setTimeout(() => setTipText(null), 2800); return () => clearTimeout(k); }, [tipText]);
  // La primera vez en este celu, cuando arranca la partida y no hay nada que elegir, el recorrido se abre solo.
  const calm = view.phase === 'play' && !tuto && !tour && !tourSeen && !view.ask && !view.win;
  useEffect(() => { if (!calm) return; const k = setTimeout(() => { window.scrollTo({ top: 0 }); openTour(); }, 1500); return () => clearTimeout(k); }, [calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const expKey = view.opts.exps.join(',');
  useEffect(() => { preloadArt(view.opts.exps); }, [expKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const art = useArtProgress();
  const now = useHostNow(view.now);
  // El final del combate: se guarda cómo venía la pelea para contar cómo terminó.
  const fight = useRef<Fought | null>(null);
  const [ended, setEnded] = useState<(Fought & { killed: boolean; died: boolean; souls: number }) | null>(null);
  const fm0 = fightMon(view);
  const att0 = view.combat && view.players.find((p) => p.id === view.combat!.p);
  if (fm0 && att0) fight.current = { m: fm0, a: att0, hist: view.combat!.hist, pend: atkRollOf(view), logN: fight.current?.m.uid === fm0.uid ? fight.current.logN : view.log.at(-1)?.n ?? 0 };
  useEffect(() => {
    if (view.combat) { setEnded(null); return; }
    const f = fight.current;
    fight.current = null;
    if (!f) return;
    const a = view.players.find((p) => p.id === f.a.id);
    // La última tirada se resolvió junto con el final: se suma a las del combate.
    if (f.pend && f.pend.v != null) f.hist = [...f.hist, { v: f.pend.v, hit: f.pend.v >= (f.m.ev ?? 7), p: f.pend.p }];
    setEnded({ ...f, killed: !view.mons.some((m) => m.uid === f.m.uid), died: !!a?.dead || (a?.hp ?? 1) <= 0, souls: (a?.soulN ?? 0) - f.a.soulN });
  }, [!!view.combat]); // eslint-disable-line react-hooks/exhaustive-deps
  // Cuando termina un combate, el próximo arranca en foco aunque este se haya achicado.
  useEffect(() => { if (!view.combat) setMinKey((k) => (k?.[0] === 'c' ? null : k)); }, [!!view.combat]); // eslint-disable-line react-hooks/exhaustive-deps
  const me = view.players.find((p) => p.id === api.me);
  const close = () => setSheet(null);
  // Lo elegido en la mano se suelta cuando ya no se puede jugar.
  useEffect(() => { if (sel && !view.can.loot.includes(sel)) setSel(null); }, [view.can.loot.join(','), sel]); // eslint-disable-line react-hooks/exhaustive-deps
  const seenLog = useRef(view.log.at(-1)?.n ?? 0);
  if (sheet?.k === 'log') seenLog.current = view.log.at(-1)?.n ?? 0;
  const newLog = view.log.filter((l) => l.n > seenLog.current).length;

  if (view.phase === 'setup') return <Setup view={view} api={api} />;
  if (view.phase === 'done') return <Final view={view} api={api} />;

  const status = statusLine(view, api);
  let focus: FocusK | null = null;
  // En un combate contra un monstruo, la pelea queda en foco hasta que termina.
  if (fightMon(view)) focus = { key: `c${view.combat!.mon}`, body: <CombatFocus view={view} api={api} now={now} /> };
  else if (view.ask) focus = { key: `a${view.ask.id}`, body: <AskPanel key={view.ask.id} ask={view.ask} view={view} api={api} /> };
  else if (view.win) focus = { key: `w${view.win.uid}`, body: <Respond view={view} api={api} now={now} /> };
  else if (view.waiting[0]?.dice) { const w0 = view.waiting[0]; focus = { key: `d${w0.pid}${w0.dice!.vals.join('')}`, body: <DiceWait view={view} api={api} w={w0} /> }; }
  else if (ended) focus = { key: `e${ended.m.uid}`, body: <FightEnd view={view} api={api} f={ended} />, close: 'Seguir' };
  const minimized = !!focus && minKey === focus.key;
  const myTurn = view.cur === api.me;

  return (
    <div className="fs fs-page">
      <header className="fs-bar">
        <div className="fs-bar-row" data-tour="top">
          {status?.who ? <Ficha look={api.look(status.who)} s={30} /> : view.cur ? <Ficha look={api.look(view.cur)} s={30} /> : null}
          <div className="fs-turn">
            <b>{view.phase === 'pick' ? 'Eligen personaje' : myTurn ? 'Tu turno' : view.cur ? `Turno de ${api.name(view.cur)}` : ''}</b>
            <span className={status?.me ? 'me' : ''} aria-live="polite">{status?.text ?? ' '}</span>
          </div>
          <button type="button" className="iconbtn fs-ico" aria-label="Qué pasó" onClick={() => setSheet({ k: 'log' })}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h9" /></svg>
            {newLog > 0 && <b key={newLog} className="fs-badge">{newLog}</b>}
          </button>
          <button type="button" className="iconbtn fs-ico" aria-label="Reglamento y tutorial" onClick={() => setSheet({ k: 'help' })}>?</button>
          {api.openMenu && (
            <button type="button" className="iconbtn fs-ico" aria-label="Menú de la sala: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
            </button>
          )}
        </div>
        {art.total > 0 && art.done < art.total && (
          <div className="fs-art" role="progressbar" aria-valuemin={0} aria-valuemax={art.total} aria-valuenow={art.done}>
            <i style={{ width: `${(100 * art.done) / art.total}%` }} />
            <span>Bajando las cartas {art.done}/{art.total}</span>
          </div>
        )}
        {focus && minimized
          ? <button type="button" className="btn fs-back" onClick={() => setMinKey(null)}>{focus.key[0] === 'c' ? 'Volver al combate' : view.ask ? 'Volver a lo que tenés que elegir' : 'Volver a responder'}</button>
          : <TurnActions view={view} api={api} onSheet={setSheet} tip={showTip} />}
        {tipText && <p key={tipText.n} className="fs-tip" role="status" onClick={() => setTipText(null)}>{fmt(api, tipText.t)}</p>}
        {view.combat && !(focus && !minimized) && <Duel view={view} api={api} roll={view.stack.at(-1)?.k === 'roll' ? view.stack.at(-1) : null} />}
      </header>

      <Players view={view} api={api} open={open} toggle={(p) => setOpen((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; })} onGive={(to) => setSheet({ k: 'give', to })} />
      {view.stack.length > 0 && <Stack view={view} api={api} />}
      <Table view={view} api={api} onSheet={setSheet} />
      {me && view.mine && <Mine view={view} api={api} me={me} onItem={(uid) => setSheet({ k: 'item', uid })} />}
      {me && view.mine && <Hand view={view} api={api} sel={sel} setSel={setSel} tip={showTip} />}
      {api.debug && view.phase === 'play' && (
        <section className="fs-sec">
          <h2 className="fs-h">Modo prueba <small>salta a una escena armada, le toca a quien la elige</small></h2>
          <div className="fs-scenes">
            {(Object.keys(SCENE_NAME) as SceneK[]).filter((k) => k !== 'exp' || view.opts.exps.includes('rq')).map((k) => (
              <button key={k} type="button" className="btn ghost" onClick={() => { send(api, view, { t: 'scene', k }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{SCENE_NAME[k]}</button>
            ))}
          </div>
        </section>
      )}

      <Avisos view={view} api={api} />
      {focus && !minimized && <Focus f={focus} onMin={() => (focus!.close ? setEnded(null) : setMinKey(focus!.key))} />}
      <Sheet open={sheet?.k === 'log'} onClose={close} title="Qué pasó">{sheet?.k === 'log' && <LogList view={view} api={api} />}</Sheet>
      <Sheet open={sheet?.k === 'help'} onClose={close} title="Cómo se juega">
        {sheet?.k === 'help' && <><a className="btn" href={RULEBOOK} target="_blank" rel="noopener noreferrer">Reglamento oficial (en inglés) ↗</a><button type="button" className="btn blue" onClick={() => { close(); openTuto(); }}>Ver el tutorial</button><button type="button" className="btn blue" onClick={() => { close(); window.scrollTo({ top: 0 }); setTimeout(openTour, 250); }}>Recorrido de la pantalla</button><h3 className="fs-zl">Resumen y lo que decidimos para la app</h3><Manual /></>}
      </Sheet>
      <Sheet open={sheet?.k === 'attack'} onClose={close} title="¿A qué atacás?">{sheet?.k === 'attack' && <AttackSheet view={view} api={api} onDone={close} />}</Sheet>
      <Sheet open={sheet?.k === 'buy'} onClose={close} title="¿Qué comprás?">{sheet?.k === 'buy' && <BuySheet view={view} api={api} onDone={close} />}</Sheet>
      <Sheet open={sheet?.k === 'item'} onClose={close}>{sheet?.k === 'item' && <ItemSheet view={view} api={api} uid={sheet.uid} onDone={close} />}</Sheet>
      <Sheet open={sheet?.k === 'room'} onClose={close}>{sheet?.k === 'room' && <RoomSheet view={view} api={api} uid={sheet.uid} onDone={close} onAttack={() => setSheet({ k: 'attack' })} />}</Sheet>
      <Sheet open={sheet?.k === 'give'} onClose={close} title="Dar plata">{sheet?.k === 'give' && <GiveSheet view={view} api={api} to={sheet.to} onDone={close} />}</Sheet>
      {tour && <Tour onClose={closeTour} />}
      {tuto && <Tutorial steps={TUTORIAL} onClose={closeTuto} note={view.ask || view.win || myTurn ? 'Te toca: cerrá el tutorial cuando quieras.' : null} />}
    </div>
  );
}

// ---------- antes de empezar ----------
function Setup({ view, api }: P) {
  const [mode, setMode] = useState<'free' | 'three'>('three');
  const [bonus, setBonus] = useState(true);
  const saved = (k: string, d: unknown) => { try { const x = localStorage.getItem(k); return x == null ? d : JSON.parse(x); } catch { return d; } };
  const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
  const [exps, setExps] = useState<Exp[]>(() => { const x = saved('fs-exps', []); return Array.isArray(x) ? x : []; });
  const [rooms, setRooms] = useState<boolean>(() => saved('fs-rooms', true) !== false);
  const setE = (n: Exp[]) => { setExps(n); save('fs-exps', n); };
  const toggle = (k: Exp) => setE(exps.includes(k) ? exps.filter((x) => x !== k) : [...exps, k]);
  const setR = (v: boolean) => { setRooms(v); save('fs-rooms', v); };
  const [noSouls, setNoSouls] = useState<string[]>(() => { const x = saved('fs-nosouls', []); return Array.isArray(x) ? x : []; });
  const flipSoul = (id: string) => { const n = noSouls.includes(id) ? noSouls.filter((x) => x !== id) : [...noSouls, id]; setNoSouls(n); save('fs-nosouls', n); };
  const souls = pool('soul', exps);
  const soulsOn = souls.filter((c) => !noSouls.includes(c.id)).length;
  const hasRooms = exps.includes('rq') || exps.includes('wz');
  const n = (d: Parameters<typeof pool>[0]) => pool(d, exps).length;
  const extra = (k: Exp) => ALL.filter((c) => c.exp === k && c.deck !== 'start' && c.deck !== 'room').length;
  const names = EXPS.filter((x) => exps.includes(x.k)).map((x) => x.name);
  if (!api.isHost) {
    return (
      <div className="fs fs-page fs-setup">
        <section className="fs-sec">
          <h2 className="fs-h">Four Souls</h2>
          <p className="fs-mute">Gana el primero que junta 4 almas.</p>
          <p className="fs-wait">El anfitrión está eligiendo cómo se juega…</p>
        </section>
      </div>
    );
  }
  return (
    <div className="fs fs-page fs-setup">
      <section className="fs-sec">
        <h2 className="fs-h">Four Souls</h2>
        <p className="fs-mute">Gana el primero que junta 4 almas. Elegí cómo se juega y tocá Empezar.</p>

        <h3 className="fs-h3"><span className="fs-step">1</span>Personajes</h3>
        <div className="fs-choice">
          <button type="button" className={mode === 'three' ? 'on' : ''} onClick={() => setMode('three')}><b>3 al azar</b><small>A cada uno le tocan 3 y elige uno</small></button>
          <button type="button" className={mode === 'free' ? 'on' : ''} onClick={() => setMode('free')}><b>A dedo</b><small>Cada uno elige el que quiere</small></button>
        </div>

        <h3 className="fs-h3"><span className="fs-step">2</span>Almas bonus</h3>
        <div className="fs-choice">
          <button type="button" className={bonus ? 'on' : ''} onClick={() => setBonus(true)}><b>Con almas bonus</b><small>{souls.length} cartas que dan un alma al cumplir lo que piden</small></button>
          <button type="button" className={!bonus ? 'on' : ''} onClick={() => setBonus(false)}><b>Sin</b><small>Solo las almas de los jefes</small></button>
        </div>
        {bonus && (
          <>
            <p className="fs-mini">Estas se ponen en la mesa ({soulsOn} de {souls.length}). Tocá una para sacarla o volver a ponerla; mantené apretada para leerla.</p>
            <div className="fs-row fs-souls-pick">
              {souls.map((c) => <Card key={c.id} id={c.id} w={70} off={noSouls.includes(c.id)} tag={noSouls.includes(c.id) ? 'Afuera' : undefined} onTap={() => flipSoul(c.id)} />)}
            </div>
          </>
        )}

        <h3 className="fs-h3 fs-h3row"><span><span className="fs-step">3</span>Expansiones</span>
          <span className="fs-quick">
            <button type="button" onClick={() => setE(EXPS.map((x) => x.k))}>Todas</button>
            <button type="button" onClick={() => setE([])}>Ninguna</button>
          </span>
        </h3>
        <p className="fs-mini">Sus cartas se mezclan con las del juego base.</p>
        <div className="fs-sw-list">
          {EXPS.map((x) => {
            const on = exps.includes(x.k);
            return (
              <Fragment key={x.k}>
                <button type="button" role="switch" aria-checked={on} className={`fs-sw ${on ? 'on' : ''}`} onClick={() => toggle(x.k)}>
                  <span className="fs-sw-t"><b>{x.name}</b><small>{x.sub} · +{extra(x.k)} cartas</small></span>
                  <i className="fs-sw-k" aria-hidden="true" />
                </button>
                {hasRooms && x.k === (exps.includes('rq') ? 'rq' : 'wz') && (
                  <button type="button" role="switch" aria-checked={rooms} className={`fs-sw sub ${rooms ? 'on' : ''}`} onClick={() => setR(!rooms)}>
                    <span className="fs-sw-t"><b>{rooms ? 'Con habitaciones' : 'Sin habitaciones'}</b><small>{rooms ? 'Cartas apaisadas que cambian las reglas para todos (Requiem y Warp Zone). Tocá para sacarlas.' : 'El resto de la expansión queda igual. Tocá para volver a ponerlas.'}</small></span>
                    <i className="fs-sw-k" aria-hidden="true" />
                  </button>
                )}
              </Fragment>
            );
          })}
        </div>

        <div className="fs-summary">
          <b>Se juega con</b>
          <p>Juego base{names.length ? ` + ${names.join(', ')}` : ''}{hasRooms ? (rooms ? ', con habitaciones' : ', sin habitaciones') : ''}{bonus ? `, con ${soulsOn} almas bonus` : ''}.</p>
          <small>{n('char')} personajes · {n('loot')} loot · {n('treasure')} tesoros · {n('monster')} monstruos{hasRooms && rooms ? ` · ${n('room')} habitaciones` : ''}</small>
        </div>
        <button type="button" className="btn" onClick={() => send(api, view, { t: 'setup', mode, bonus, exps, rooms: hasRooms ? rooms : true, noSouls })}>Empezar</button>
      </section>
    </div>
  );
}

// ---------- barra: tus acciones ----------
function TurnActions({ view, api, onSheet, tip }: P & { onSheet: (s: SheetK) => void; tip: (t: string) => void }) {
  const me = view.players.find((p) => p.id === api.me);
  const [askEnd, setAskEnd] = useState(false);
  useEffect(() => setAskEnd(false), [view.ti]);
  if (view.phase !== 'play' || !me) return null;
  if (view.cur !== api.me) {
    const t = view.combat ? null : view.stack.length ? 'Se está resolviendo la pila' : null;
    return t ? <p className="fs-wait">{t}</p> : null;
  }
  const t = view.turn;
  // Lo que todavía podés hacer: si queda algo, "Terminar turno" pregunta antes.
  const left = [
    view.can.loot.length > 0 && 'jugar loot',
    view.can.attack.length > 0 && t.atk > 0 && 'atacar',
    view.can.buy.length > 0 && `comprar (${view.shopCost}¢)`,
  ].filter((x): x is string => !!x);
  const end = () => { if (left.length && !askEnd) setAskEnd(true); else { setAskEnd(false); send(api, view, { t: 'end' }); } };
  const must = t.atk > 0 && (t.must > 0 || t.mustDeck > 0 || !!t.manual);
  // Un botón apagado igual se puede tocar: dice por qué no se puede.
  const act = (ok: boolean, why: string | null, go: () => void) => () => { if (ok) go(); else if (why) tip(why); };
  return (
    <>
      <div className="fs-acts" data-tour="acts">
        <button type="button" className={`fs-act red ${view.can.attack.length ? '' : 'off'}`} aria-disabled={!view.can.attack.length} onClick={act(!!view.can.attack.length, view.why.attack, () => onSheet({ k: 'attack' }))}>⚔ Atacar<small>{t.atk === 1 ? '1 ataque' : `${t.atk} ataques`}</small></button>
        <button type="button" className={`fs-act ${view.can.buy.length ? '' : 'off'}`} aria-disabled={!view.can.buy.length} onClick={act(!!view.can.buy.length, view.why.buy, () => onSheet({ k: 'buy' }))}>Comprar<small>{view.shopCost}¢</small></button>
        <button type="button" className={`fs-act gold ${view.can.end ? '' : 'off'}`} aria-disabled={!view.can.end} onClick={act(view.can.end, view.why.end, end)}>Terminar turno{must && <small>tenés que atacar</small>}</button>
      </div>
      {askEnd && (
        <div className="fs-endq" role="alertdialog" aria-label="¿Terminás el turno?">
          <p><b>¿Terminás el turno?</b> Todavía podés {andList(left)}.</p>
          <div className="fs-endq-b">
            <button type="button" className="btn ghost small" onClick={() => setAskEnd(false)}>Volver</button>
            <button type="button" className="btn small" onClick={end}>Terminar igual</button>
          </div>
        </div>
      )}
      <div className="fs-limits">
        <span>Loot <b>{me.plays}</b>{me.charOn ? ' +1 personaje' : ''}</span>
        <span>Ataques <b>{t.atk}</b></span>
        <span>Compras <b>{t.buy}</b></span>
      </div>
    </>
  );
}

// ---------- jugadores ----------
function Souls({ n }: { n: number }) {
  return <span className="fs-souls" aria-label={`${n} almas`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < n ? 'y' : ''} />)}</span>;
}
function Players({ view, api, open, toggle, onGive }: P & { open: Set<PlayerId>; toggle: (p: PlayerId) => void; onGive: (to: PlayerId) => void }) {
  return (
    <section className="fs-sec" data-tour="players">
      <h2 className="fs-h">Jugadores <small>gana el primero con 4 almas</small></h2>
      {view.players.map((p) => {
        const on = p.id === view.cur;
        const isOpen = open.has(p.id);
        return (
          <div key={p.id} className={`fs-pl ${on ? 'on' : ''} ${p.dead ? 'dead' : ''} ${p.soulN === 3 ? 'near' : ''}`}>
            <button type="button" className="fs-pl-row" onClick={() => toggle(p.id)} aria-expanded={isOpen}>
              <Ficha look={api.look(p.id)} s={34} />
              <Floats k={`p:${p.id}`} />
              <span className="fs-pl-n"><b>{p.id === api.me ? `Vos (${api.name(p.id)})` : api.name(p.id)}</b><small>{charName(p)}{p.dead ? ' · muerto' : ''}{p.skip ? ' · saltea el turno' : ''}</small>{p.soulN === 3 && <em className="fs-near">¡A un alma de ganar!</em>}</span>
              <span className="fs-stats">
                <span title="Vida">❤{p.hp}/{p.maxHp}</span>
                <span title="Ataque">⚔{p.atk}</span>
                <span title="Plata">{p.cents}¢</span>
                <span title="Cartas de loot">🂠{p.hand}</span>
                {p.eggs > 0 && <span title="Huevos">🥚{p.eggs}</span>}
                <Souls n={p.soulN} />
              </span>
            </button>
            {isOpen && (
              <div className="fs-pl-more">
                {p.char && <Card id={p.char} w={64} off={!p.charOn} tag={p.charOn ? undefined : '↷ usado'} />}
                {p.items.map((it) => <ItemCard key={it.uid} it={it} w={64} />)}
                {p.curses.map((c, i) => <Card key={`${c}${i}`} id={c} w={64} tag="Maldición" />)}
                {p.souls.map((s) => <Card key={s.uid} id={s.id} w={64} tag={`Alma${s.v > 1 ? ` ×${s.v}` : ''}`} />)}
                {p.id !== api.me && view.phase === 'play' && (view.players.find((x) => x.id === api.me)?.cents ?? 0) > 0 && (
                  <button type="button" className="btn ghost small fs-give" onClick={() => onGive(p.id)}>Dar plata</button>
                )}
              </div>
            )}
            {isOpen && p.shown && (
              <div className="fs-shown">
                <b>Su mano (la ves por Guppy's Eye)</b>
                <div className="fs-row">{p.shown.length ? p.shown.map((c, i) => <Card key={`${c}${i}`} id={c} w={64} />) : <span className="fs-mini">No tiene cartas.</span>}</div>
              </div>
            )}
          </div>
        );
      })}
      <p className="fs-mini">Tocá a un jugador para ver su personaje, sus objetos y sus almas</p>
    </section>
  );
}
function ItemCard({ it, w, onTap, sel }: { it: ItemView; w: number; onTap?: () => void; sel?: boolean }) {
  const d = def(it.as);
  const tag = it.as !== it.id ? `Copia de ${d.name}` : it.counters ? `${it.counters} contador${it.counters === 1 ? '' : 'es'}` : it.eternal ? 'Eterno' : CARD[it.id].trinket ? 'Trinket' : undefined;
  const used = !!(d.act || def(it.id).act) && !it.charged;
  return <Card id={it.id} w={w} off={used} tag={used ? '↷ usado' : tag} onTap={onTap} sel={sel} />;
}

// ---------- la pila ----------
const BY_NAME: Record<string, string> = {};
for (const c of ALL) if (!(c.name in BY_NAME)) BY_NAME[c.name] = c.id;
/** La carta que hizo tirar el dado ("Black Rune", "Black Rune (otra vez)"). */
const rollSrc = (label: string): string | null => BY_NAME[label.replace(/ \(otra vez\)$/, '')] ?? null;
/** La tabla de una carta que dice "Tirá. 1-2: … 3-4: …". */
export function rollTable(text: string): { lo: number; hi: number; t: string }[] {
  const re = /(?:^|[\s.(])([1-6])(?:\s*[-–]\s*([1-6]))?(\+)?:\s/g;
  const hits: { lo: number; hi: number; at: number; end: number }[] = [];
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const lo = Number(m[1]);
    hits.push({ lo, hi: m[3] ? 6 : m[2] ? Number(m[2]) : lo, at: m.index, end: m.index + m[0].length });
  }
  return hits.map((h, i) => {
    let t = text.slice(h.end, hits[i + 1]?.at ?? text.length).trim();
    if (!hits[i + 1]) { const cut = t.search(/\.\s+[A-ZÁÉÍÓÚ¡¿]/); if (cut >= 0) t = t.slice(0, cut); }
    return { lo: h.lo, hi: h.hi, t: t.replace(/[.\s]+$/, '') };
  });
}
/** "Tu tirada por Black Rune", "Tirada de Ana de ataque contra Monstro". */
function rollTitle(s: StackView, api: GameApi) {
  const who = s.p === api.me ? 'Tu tirada' : `Tirada de ${api.name(s.p)}`;
  return s.label.startsWith('Tirada de ataque') ? `${who} de ataque${s.label.slice('Tirada de ataque'.length)}` : `${who} por ${fmt(api, s.label)}`;
}
/** Lo que pasa con una tirada: la fila de la tabla que le toca, o si pega en un combate. */
function RollFx({ s, view, api, short }: P & { s: StackView; short?: boolean }) {
  const v = s.v ?? 0;
  const m = view.combat && s.label.startsWith('Tirada de ataque') ? view.mons.find((x) => x.uid === view.combat!.mon) : null;
  if (m) {
    const hit = m.ev != null && v >= m.ev;
    const a = view.players.find((p) => p.id === s.p);
    return <p className={`fs-rfx ${hit ? 'good' : 'bad'}`}>{hit ? `Pega (necesitaba ${m.ev} o más): ${def(m.id).name} recibe ${a?.atk ?? 1} de daño.` : `Falla (necesitaba ${m.ev} o más): ${s.p === api.me ? 'recibís' : `${api.name(s.p)} recibe`} ${m.atk} de daño.`}</p>;
  }
  const src = s.src ?? rollSrc(s.label);
  const tab = src ? rollTable(def(src).text) : [];
  if (!tab.length) return null;
  const cur = tab.find((r) => v >= r.lo && v <= r.hi);
  if (short) return <p className="fs-rfx good">Con {v}: <b>{cur ? cur.t : 'no pasa nada'}</b></p>;
  return (
    <div className="fs-rtab">
      <p className="fs-rfx good">{cur ? <>Con {v}: <b>{cur.t}</b></> : <>Con {v}: no pasa nada</>}</p>
      <div className="fs-rrows">
        {tab.map((r) => <span key={r.lo} className={r === cur ? 'on' : ''}><b>{r.lo === r.hi ? r.lo : `${r.lo}-${r.hi}`}</b> {r.t}</span>)}
      </div>
      <small className="fs-mini">Si alguien cambia el número (re-roleo, +1…), cambia lo que pasa.</small>
    </div>
  );
}
function Stack({ view, api }: P) {
  return (
    <section className="fs-sec fs-stack-sec" data-tour="stack">
      <h2 className="fs-h">La pila <small>lo de arriba se resuelve primero</small></h2>
      <Pile view={view} api={api} />
    </section>
  );
}
/** "Ana juega Dice Shard", "Sacás un 3": quién hizo qué, en una frase. */
function stackLine(s: StackView, api: GameApi): { t: string; sub: string | null } {
  const me = s.p === api.me;
  const who = me ? '' : `${api.name(s.p)} `;
  const V = (yo: string, el: string) => (me ? yo : `${who}${el}`);
  const [name, tg] = s.label.split(' → ');
  switch (s.k) {
    case 'roll': return { t: V(`Sacás un ${s.v}`, `saca un ${s.v}`), sub: `${s.label.startsWith('Tirada de ataque') ? `tirada de ataque${s.label.slice('Tirada de ataque'.length)}` : `tirada por ${fmt(api, s.label)}`}${s.v !== s.base ? ` · salió ${s.base}, quedó ${s.v}` : ''}` };
    case 'loot': return { t: V(`Jugás ${name}`, `juega ${name}`), sub: tg ? `sobre ${fmt(api, tg)}` : null };
    case 'abil': return { t: V(`Usás ${name}`, `usa ${name}`), sub: tg ? `sobre ${fmt(api, tg)}` : null };
    case 'attack': return { t: V('Atacás', 'ataca'), sub: fmt(api, s.label) };
    case 'buy': return { t: V('Comprás', 'compra'), sub: fmt(api, s.label) };
    default: return { t: V('Terminás el turno', 'termina el turno'), sub: null };
  }
}
/** La pila como una historia: abajo lo primero que pasó, arriba lo que se resuelve primero. */
function Pile({ view, api, skipTop }: P & { skipTop?: boolean }) {
  const items = view.stack.slice().reverse();
  return (
    <ol className="fs-tl">
      {items.map((s, i) => (i === 0 && skipTop ? null : <StackRow key={s.uid} s={s} i={i} n={items.length - i} under={items[i + 1] ?? null} view={view} api={api} />))}
    </ol>
  );
}
function StackRow({ s, i, n, under, view, api }: P & { s: StackView; i: number; n: number; under: StackView | null }) {
  const src = s.k === 'roll' ? s.src ?? rollSrc(s.label) : null;
  const line = stackLine(s, api);
  const top = i === 0;
  const color = LOOK_COLORS[colorOf(api.look(s.p))];
  const resp = under && !s.label.includes(' → ') ? (under.k === 'roll' ? (under.p === api.me ? 'responde a tu tirada' : `responde a la tirada de ${api.name(under.p)}`) : `responde a ${fmt(api, under.label.split(' → ')[0])}`) : null;
  return (
    <li className={`fs-ev ${top ? 'now' : ''}`} style={{ '--c': color } as CSSProperties}>
      <span className="fs-ev-dot">{n}</span>
      {top && <p className="fs-ev-re">↑ se resuelve primero{view.win ? ' · esperando respuestas' : ''}</p>}
      <div className="fs-ev-b">
        {s.k === 'roll' ? <span className="fs-ev-roll"><Die v={s.v ?? 1} s={36} key={`${s.uid}-${s.v}`} />{src && <Card id={src} w={30} />}</span> : s.id ? <Card id={s.id} w={44} /> : <span className="fs-st-ico">{s.k === 'end' ? '⏹' : s.k === 'buy' ? '¢' : '⚔'}</span>}
        <div className="fs-ev-t">
          <b><Ficha look={api.look(s.p)} s={18} />{line.t}</b>
          {(line.sub || resp) && <small>{[line.sub, resp].filter(Boolean).join(' · ')}</small>}
          {s.k === 'roll' && <RollFx s={s} view={view} api={api} short={!top} />}
        </div>
      </div>
    </li>
  );
}
function Die({ v, s = 64 }: { v: number | string; s?: number }) {
  return <span className="fs-die" style={{ '--s': `${s}px` } as CSSProperties} aria-label={`Dado: ${v}`}>{v}</span>;
}

/** Vida en corazones (con muchos, el número). */
function Hearts({ n, max }: { n: number; max: number }) {
  if (max > 6) return <span className="fs-hearts" aria-label={`${n} de ${max} de vida`}>❤ {n}/{max}</span>;
  return <span className="fs-hearts" aria-label={`${n} de ${max} de vida`}>{Array.from({ length: max }, (_, i) => <i key={i} className={i < n ? 'on' : ''}>❤</i>)}</span>;
}

/** El combate: el personaje que ataca enfrentado al monstruo, con sus números a la vista.
 *  `roll`: la tirada que está en la pila (si no, la última del combate). */
function Duel({ view, api, roll, big = false }: P & { roll?: StackView | null; big?: boolean }) {
  const c = view.combat;
  const m = c && view.mons.find((x) => x.uid === c.mon);
  const a = c && view.players.find((p) => p.id === c.p);
  if (!c || !m || !a) return null;
  const w = big ? 92 : 58;
  const v = roll?.v ?? c.last?.v ?? null;
  const hit = roll ? (m.ev != null && (roll.v ?? 0) >= m.ev) : c.last?.hit;
  const mine = a.id === api.me;
  return (
    <div className={`fs-duel ${big ? 'big' : ''}`} data-tour={big ? undefined : 'duel'} aria-label={`Combate: ${mine ? 'vos' : api.name(a.id)} contra ${def(m.id).name}`}>
      <div className="fs-duel-side">
        <Floats k={`p:${a.id}`} />
        <Card id={a.char} w={w} />
        <div className="fs-duel-st">
          <b>{mine ? 'Vos' : api.name(a.id)}</b>
          <Hearts n={a.hp} max={a.maxHp} />
          <span>⚔ {a.atk} de daño</span>
          {c.mod !== 0 && <span>🎲 {c.mod > 0 ? '+' : ''}{c.mod} al dado</span>}
        </div>
      </div>
      <div className="fs-duel-mid">
        {v != null ? <Die v={v} s={big ? 44 : 30} key={`${roll?.uid ?? c.n}-${v}`} /> : <span className="fs-vs">VS</span>}
        {v != null && hit != null && <b className={hit ? 'fs-hit' : 'fs-miss'}>{hit ? (mine ? '¡Pegás!' : '¡Pega!') : 'Falla'}</b>}
        {c.n + (roll ? 1 : 0) > 0 && <small>tirada {c.n + (roll ? 1 : 0)}</small>}
      </div>
      <div className="fs-duel-side mon">
        <Floats k={`m:${m.uid}`} />
        <div className="fs-duel-st">
          <b>{def(m.id).name}</b>
          <Hearts n={m.hp} max={m.max} />
          <span>🎯 {m.ev ?? '—'}+ para pegarle</span>
          <span>⚔ {m.atk} de daño</span>
        </div>
        <Card id={m.id} w={w} />
      </div>
      <DuelOdds view={view} api={api} m={m} a={a} big={big} cur={roll?.v ?? null} />
    </div>
  );
}
/** Abajo del combate: con qué caras pegás, qué pasa si pegás o fallás, y las tiradas de este combate. */
function DuelOdds({ view, api, m, a, big, cur }: P & { m: MonView; a: PlayerView; big: boolean; cur: number | null }) {
  const c = view.combat!;
  const mine = a.id === api.me;
  if (m.ev == null) return null;
  const mod = c.mod;
  const faces = [1, 2, 3, 4, 5, 6].map((f) => ({ f, hit: f + mod >= m.ev! }));
  const n = faces.filter((x) => x.hit).length;
  const hitsLeft = Math.ceil(m.hp / Math.max(1, a.atk));
  const missLeft = Math.ceil(a.hp / Math.max(1, m.atk));
  const curBase = cur != null ? cur - mod : null;
  return (
    <div className="fs-odds">
      <div className="fs-faces" aria-label={`Pegás con ${n} de las 6 caras`}>
        {faces.map((x) => <span key={x.f} className={`${x.hit ? 'hit' : 'miss'} ${curBase === x.f ? 'now' : ''}`}>{x.f}</span>)}
        <small>{n === 6 ? 'pegás seguro' : n === 0 ? 'no podés pegarle' : `pegás con ${n} de 6`}{mod ? ` (${mod > 0 ? '+' : ''}${mod} al dado)` : ''}</small>
      </div>
      {big && (
        <p className="fs-odds-t">
          <span className="good">Si pega: {def(m.id).name} pierde {a.atk} ❤{hitsLeft > 1 ? ` · hacen falta ${hitsLeft} golpes para matarlo` : mine ? ' · ¡lo matás!' : ' · ¡lo mata!'}</span>
          <span className="bad">Si falla: {mine ? 'perdés' : `${api.name(a.id)} pierde`} {m.atk} ❤{missLeft > 1 ? ` · ${mine ? 'aguantás' : 'aguanta'} ${missLeft - 1} fallo${missLeft - 1 === 1 ? '' : 's'} más` : mine ? ' · ¡morís!' : ' · ¡muere!'}</span>
        </p>
      )}
      {c.hist.length > 0 && (
        <div className="fs-hist" aria-label="Tiradas de este combate">
          <small>Tiradas:</small>
          {c.hist.map((h, i) => <span key={i} className={h.hit ? 'hit' : 'miss'} title={h.p === api.me ? 'vos' : api.name(h.p)}>{h.v}{h.hit ? '✓' : '✗'}</span>)}
        </div>
      )}
    </div>
  );
}

/** La tirada de ataque que está en la pila (la más arriba), si la hay. */
const atkRollOf = (view: View): StackView | null => {
  if (!view.combat) return null;
  for (let i = view.stack.length - 1; i >= 0; i--) { const t = view.stack[i]; if (t.k === 'roll' && t.label.startsWith('Tirada de ataque')) return t; }
  return null;
};
/** Si el combate se puede mostrar como pelea (contra un monstruo de la mesa). */
const fightMon = (view: View): MonView | null => (view.combat ? view.mons.find((m) => m.uid === view.combat!.mon) ?? null : null);

/** El combate en foco: queda fijo hasta que termina; abajo cambia lo que hay que hacer (tirar, responder, elegir). */
function CombatFocus({ view, api, now }: P & { now: number }) {
  const c = view.combat!;
  const m = fightMon(view)!;
  const a = view.players.find((p) => p.id === c.p)!;
  const roll = atkRollOf(view);
  const ask = view.ask;
  const w = view.win;
  const mine = a.id === api.me;
  const ev = m.ev ?? 7;
  const need = Math.max(1, ev - c.mod);
  const hit = roll ? (roll.v ?? 0) >= ev : null;
  const missing = w ? view.seats.filter((p) => !w.passed.includes(p)) : [];
  const names = (ps: PlayerId[]) => ps.map((p) => (p === api.me ? 'vos' : api.name(p))).join(', ');
  const top = view.stack.at(-1);
  const what = roll && top === roll
    ? `${roll.p === api.me ? (hit ? 'Le pegás' : 'Fallás') : `${api.name(roll.p)} ${hit ? 'le pega' : 'falla'}`} con un ${roll.v}`
    : top ? stackLine(top, api).t : '';
  let me = false, big = '', small = '';
  const multi = ask?.die?.multi;
  const wd = !ask && !w ? view.waiting[0]?.dice : undefined;
  if (ask?.die?.atk) { me = true; big = mine ? 'Te toca atacar' : `Tirás contra ${def(m.id).name}`; small = need <= 1 ? 'Le pegás con cualquier número' : need > 6 ? 'No le podés pegar' : multi ? `Tirás ${multi.n} dados${multi.src ? ` (${def(multi.src).name})` : ''} y ${multi.by === api.me ? 'elegís vos' : `${api.name(multi.by)} elige`} cuál vale` : `Tirá el dado: con ${need} o más le pegás`; }
  else if (ask?.dice) { me = true; big = '¿Cuál dado vale?'; small = `${ask.dice.p === api.me ? 'Sacaste' : `${api.name(ask.dice.p)} sacó`} ${andList(ask.dice.vals)}`; }
  else if (wd) { big = `${api.name(view.waiting[0].pid)} elige cuál vale`; small = `${wd.p === api.me ? 'Sacaste' : `${api.name(wd.p)} sacó`} ${andList(wd.vals)}`; }
  else if (ask) { me = true; big = 'Tenés que elegir'; small = w ? what : ''; }
  else if (w && !view.can.passed) { me = true; big = '¿Respondés?'; small = what; }
  else if (w) { big = roll && top === roll ? (hit ? '¡Pega!' : '¡Falla!') : what; small = missing.length ? `Falta: ${names(missing)}` : ''; }
  else if (view.waiting[0]) { big = 'Esperando'; small = fmt(api, view.waiting[0].pub); }
  else { big = `${mine ? 'Atacás' : `${api.name(a.id)} ataca`} a ${def(m.id).name}`; }
  const left = w ? Math.max(0, Math.ceil((w.until - now) / 1000)) : 0;
  return (
    <div className="fs-fight">
      <div className={`fs-cturn ${me ? 'me' : ''}`}>
        {w ? <TimerRing left={left} total={15} s={40} /> : <Ficha look={api.look(ask ? api.me : view.waiting[0]?.pid ?? a.id)} s={32} />}
        <div><b>{big}</b>{small && <small>{small}</small>}</div>
      </div>
      <Arena view={view} api={api} m={m} a={a} roll={roll} hit={hit} />
      <Odds view={view} api={api} m={m} a={a} cur={roll?.v ?? null} />
      {ask?.die?.atk ? (
        <button type="button" className="btn fs-throwbtn" onClick={() => api.send({ t: 'ans', id: ask.id, pick: ['roll'] })}>
          {Array.from({ length: Math.min(4, multi?.n ?? 1) }, (_, i) => <Die key={i} v="?" s={multi ? 28 : 34} />)}{multi ? `Tirar los ${multi.n} dados` : 'Tirar para atacar'}
        </button>
      ) : ask ? <AskPanel key={ask.id} ask={ask} view={view} api={api} />
        : wd ? <DiceRow vals={wd.vals} tone={(v) => v + c.mod >= ev} />
        : w ? <Respond view={view} api={api} now={now} bare />
        : null}
    </div>
  );
}
/** Personaje contra monstruo, grandes, con su vida; el dado en el medio y un sello cuando pega o falla. */
function Arena({ view, api, m, a, roll, hit }: P & { m: MonView; a: PlayerView; roll: StackView | null; hit: boolean | null }) {
  const c = view.combat!;
  const mine = a.id === api.me;
  const k = roll ? `${roll.uid}-${roll.v}` : 'none';
  return (
    <div className={`fs-arena ${hit === true ? 'hit' : hit === false ? 'miss' : ''}`} aria-label={`${mine ? 'Vos' : api.name(a.id)} contra ${def(m.id).name}`}>
      <div className={`fs-fighter ${hit === false ? 'hurt' : ''}`} key={`p${k}`}>
        <Floats k={`p:${a.id}`} />
        <Card id={a.char} w={108} />
        <b>{mine ? 'Vos' : api.name(a.id)}</b>
        <Hearts n={a.hp} max={a.maxHp} />
        <span className="fs-ftag">⚔ {a.atk}</span>
      </div>
      <div className="fs-amid">
        {roll ? <Die v={roll.v ?? 1} s={54} key={k} /> : <span className="fs-vs">VS</span>}
        <span className="fs-need"><b>{m.ev ?? '—'}+</b>para pegar{c.mod ? <><br />🎲 {c.mod > 0 ? '+' : ''}{c.mod}</> : null}</span>
      </div>
      <div className={`fs-fighter ${hit === true ? 'hurt' : ''}`} key={`m${k}`}>
        <Floats k={`m:${m.uid}`} />
        <Card id={m.id} w={108} />
        <b>{def(m.id).name}</b>
        <Hearts n={m.hp} max={m.max} />
        <span className="fs-ftag">⚔ {m.atk}</span>
      </div>
      {hit != null && <b key={`s${k}`} className={`fs-stamp ${hit ? 'hit' : 'miss'}`}>{hit ? '¡PEGA!' : '¡FALLA!'}</b>}
    </div>
  );
}
/** Abajo de la pelea: con qué caras pegás, qué pasa si pegás o fallás (se abre tocando) y las tiradas de este combate. */
function Odds({ view, api, m, a, cur }: P & { m: MonView; a: PlayerView; cur: number | null }) {
  const c = view.combat!;
  const mine = a.id === api.me;
  if (m.ev == null) return null;
  const faces = [1, 2, 3, 4, 5, 6].map((f) => ({ f, hit: f + c.mod >= m.ev! }));
  const n = faces.filter((x) => x.hit).length;
  const curBase = cur != null ? cur - c.mod : null;
  const hitsLeft = Math.ceil(m.hp / Math.max(1, a.atk));
  const missLeft = Math.ceil(a.hp / Math.max(1, m.atk));
  return (
    <div className="fs-codds">
      <div className="fs-faces" aria-label={`Pega con ${n} de las 6 caras`}>
        {faces.map((x) => <span key={x.f} className={`${x.hit ? 'hit' : 'miss'} ${curBase === x.f ? 'now' : ''}`}>{x.f}</span>)}
        <small>{n === 6 ? 'pega seguro' : n === 0 ? 'no puede pegar' : n === 3 ? 'la mitad pega' : `pega con ${n} de 6`}</small>
      </div>
      <details className="fs-cmore">
        <summary>¿Qué pasa si pega o falla? ▾</summary>
        <p className="good">Si pega: {def(m.id).name} pierde {a.atk} ❤{hitsLeft > 1 ? ` (faltan ${hitsLeft} golpes)` : mine ? ' · ¡lo matás!' : ' · ¡lo mata!'}</p>
        <p className="bad">Si falla: {mine ? 'perdés' : `${api.name(a.id)} pierde`} {m.atk} ❤{missLeft > 1 ? ` (${mine ? 'aguantás' : 'aguanta'} ${missLeft - 1} fallo${missLeft - 1 === 1 ? '' : 's'} más)` : mine ? ' · ¡morís!' : ' · ¡muere!'}</p>
      </details>
      {c.hist.length > 0 && (
        <div className="fs-hist" aria-label="Tiradas de este combate">
          {c.hist.map((h, i) => <span key={i} className={h.hit ? 'hit' : 'miss'} title={h.p === api.me ? 'vos' : api.name(h.p)}>{h.v} {h.hit ? '✓' : '✗'}</span>)}
        </div>
      )}
    </div>
  );
}

// ---------- la mesa ----------
function Table({ view, api, onSheet }: P & { onSheet: (s: SheetK) => void }) {
  const canAtk = view.can.attack.length > 0;
  const canBuy = view.can.buy.length > 0;
  return (
    <section className="fs-sec">
      <h2 className="fs-h">La mesa</h2>
      <h3 className="fs-zl">Monstruos</h3>
      <div className="fs-zone" data-tour="mons">
        {view.mons.map((m, i) => <MonSlot key={m.uid} m={m} i={i} view={view} api={api} onTap={view.can.attack.includes(i) ? () => onSheet({ k: 'attack' }) : undefined} />)}
        <div className="fs-slot">
          <Card back="monster" w={84} label={`Mazo de monstruos: ${view.decks.monster}`} onTap={view.can.attack.includes('deck') ? () => onSheet({ k: 'attack' }) : undefined}><span className="fs-deckn">{view.decks.monster}</span></Card>
          <span className="fs-badge2">{canAtk && view.can.attack.includes('deck') ? 'Atacar arriba' : 'Mazo'}</span>
        </div>
        {view.discTop.monster && <div className="fs-slot"><Card id={view.discTop.monster} w={60} tag={`Descarte ${view.discN.monster}`} /></div>}
      </div>
      {view.rooms.length > 0 && (
        <>
          <h3 className="fs-zl">Habitaciones <small>afectan a todos · tocá una para ver qué hace</small></h3>
          <div className="fs-zone fs-rooms" data-tour="rooms">
            {view.rooms.map((r) => <RoomSlot key={r.uid} r={r} view={view} api={api} onTap={() => onSheet({ k: 'room', uid: r.uid })} />)}
            <div className="fs-slot"><span className="fs-badge2">Mazo: {view.decks.room}</span></div>
          </div>
        </>
      )}
      <h3 className="fs-zl">Tienda · {view.shopCost}¢</h3>
      <div className="fs-zone" data-tour="shop">
        {view.shop.map((c, i) => c && <div key={c.uid} className="fs-slot"><Card id={c.id} w={84} onTap={view.can.buy.includes(i) ? () => onSheet({ k: 'buy' }) : undefined} className={view.can.buy.includes(i) ? 'can' : ''} /></div>)}
        <div className="fs-slot">
          <Card back="treasure" w={84} label={`Mazo de tesoros: ${view.decks.treasure}`} onTap={view.can.buy.includes('deck') ? () => onSheet({ k: 'buy' }) : undefined}><span className="fs-deckn">{view.decks.treasure}</span></Card>
          <span className="fs-badge2">{canBuy && view.can.buy.includes('deck') ? 'Comprar arriba · 10¢' : 'Mazo'}</span>
        </div>
      </div>
      <h3 className="fs-zl">Loot</h3>
      <div className="fs-zone">
        <div className="fs-slot"><Card back="loot" w={60} label={`Mazo de loot: ${view.decks.loot}`}><span className="fs-deckn">{view.decks.loot}</span></Card><span className="fs-badge2">Mazo</span></div>
        {view.discTop.loot && <div className="fs-slot"><Card id={view.discTop.loot} w={60} tag={`Descarte ${view.discN.loot}`} /></div>}
        {view.discTop.treasure && <div className="fs-slot"><Card id={view.discTop.treasure} w={60} tag={`Tesoros descartados ${view.discN.treasure}`} /></div>}
      </div>
      {view.bonus.length > 0 && (
        <>
          <h3 className="fs-zl">Almas bonus</h3>
          <div className="fs-zone">{view.bonus.map((b) => <Card key={b} id={b} w={62} />)}</div>
        </>
      )}
      {view.combat && <p className="fs-fight">⚔ {view.combat.p === api.me ? 'Estás peleando' : `${api.name(view.combat.p)} está peleando`} · tirada {view.combat.n + 1}</p>}
    </section>
  );
}
function MonSlot({ m, view, onTap }: P & { m: MonView; i: number; onTap?: () => void }) {
  return (
    <div className={`fs-slot ${m.fight ? 'fight' : ''}`}>
      <Floats k={`m:${m.uid}`} />
      <Card id={m.id} w={84} onTap={onTap} className={onTap ? 'can' : ''} tag={m.under ? `+${m.under} abajo` : undefined}
        extra={<p className="fs-info-m">Ahora: {m.hp} de vida{m.ev != null ? ` · le pegás con ${m.ev} o más` : ''} · {m.atk} de ataque.</p>} />
      <span className={`fs-badge2 ${m.hp < m.max ? 'hurt' : ''}`}>❤{m.hp}/{m.max}{m.ev != null && <> · 🎯{Math.min(m.ev, 7)}+</>} · ⚔{m.atk}</span>
      {(m.counters > 0 || m.eggs > 0 || m.hunt) && (
        <span className="fs-badge2">{[m.counters > 0 && `${m.counters} contador${m.counters === 1 ? '' : 'es'}`, m.eggs > 0 && `🥚${m.eggs}`, m.hunt && 'Cazado'].filter(Boolean).join(' · ')}</span>
      )}
      {view.turn.manual === m.uid && <span className="fs-badge2 gold">Hay que atacarlo</span>}
    </div>
  );
}

function RoomSlot({ r, view, onTap }: P & { r: RoomView; onTap: () => void }) {
  const canUse = r.abs.some((a) => a.ok);
  const canAtk = view.can.attack.includes(`r${r.slot}` as Target);
  return (
    <div className={`fs-slot ${r.fight ? 'fight' : ''}`}>
      <Floats k={`m:${r.uid}`} />
      <Card id={r.id} w={132} onTap={onTap} className={canUse || canAtk ? 'can' : ''} />
      {r.hp != null && <span className={`fs-badge2 ${r.max != null && r.hp < r.max ? 'hurt' : ''}`}>❤{r.hp}/{r.max}{r.ev != null && <> · 🎯{Math.min(r.ev, 7)}+</>}{r.atk != null && <> · ⚔{r.atk}</>}</span>}
      {canUse && <span className="fs-badge2 gold">Podés usarla</span>}
    </div>
  );
}
function RoomSheet({ view, api, uid, onDone, onAttack }: P & { uid: string; onDone: () => void; onAttack: () => void }) {
  const r = view.rooms.find((x) => x.uid === uid);
  if (!r) return null;
  const canAtk = view.can.attack.includes(`r${r.slot}` as Target);
  return (
    <div className="fs-itemsheet">
      <CardInfo id={r.id} />
      {r.abs.map((ab, i) => (
        <button key={i} type="button" className="btn" disabled={!ab.ok} onClick={() => { send(api, view, { t: 'room', uid, ab: i }); onDone(); }}>{ab.label}</button>
      ))}
      {canAtk && <button type="button" className="btn blue" onClick={onAttack}>Atacarla</button>}
      {r.abs.length > 0 && !r.abs.some((a) => a.ok) && <p className="fs-mini">Solo la puede usar el jugador activo, en su turno, cuando no hay nada pendiente.</p>}
    </div>
  );
}

// ---------- lo tuyo ----------
function Mine({ view, api, me, onItem }: P & { me: PlayerView; onItem: (uid: string) => void }) {
  const usable = new Set(view.can.use.map((u) => u.uid));
  return (
    <section className="fs-sec" data-tour="mine">
      <h2 className="fs-h">Lo tuyo <small>{charName(me)}</small></h2>
      <div className="fs-big">
        <span>❤ {me.hp}/{me.maxHp}</span><span>⚔ {me.atk}</span><span>{me.cents}¢</span><span>Almas {me.soulN}/4</span>
        {me.bumbo > 0 && <span>Bum-bo! nivel {me.bumbo}</span>}
        {me.eggs > 0 && <span>🥚 {me.eggs} huevo{me.eggs === 1 ? '' : 's'}</span>}
      </div>
      <div className="fs-me">
        {me.char && <Card id={me.char} w={104} off={!me.charOn} tag={me.charOn ? undefined : '↷ usado'}
          onTap={me.charAbs.length ? () => onItem('char') : undefined} sel={usable.has('char')} />}
        <p className="fs-mute">
          {me.dead ? 'Estás muerto: volvés con la vida llena al final del turno.'
            : me.charAbs.length ? (me.charOn ? 'Tu personaje tiene su propia habilidad: tocalo para usarla. Se recarga al empezar tu turno.' : 'Tu personaje ya se usó: se recarga al empezar tu turno.')
            : me.charOn ? 'Tu personaje está cargado: si jugás un loot sin tener jugadas, se activa solo para darte una más (en cualquier turno).'
            : 'Tu personaje ya se usó: se recarga al empezar tu turno.'}
          {view.cur === api.me && <><br />Te {me.plays === 1 ? 'queda 1 loot' : `quedan ${me.plays} loot`} para jugar este turno.</>}
        </p>
      </div>
      <h3 className="fs-zl">Tus objetos <small>tocá uno para usarlo</small></h3>
      <div className="fs-row">{me.items.map((it) => <ItemCard key={it.uid} it={it} w={84} onTap={it.abs.length ? () => onItem(it.uid) : undefined} sel={usable.has(it.uid)} />)}</div>
      {me.curses.length > 0 && <><h3 className="fs-zl">Tus maldiciones</h3><div className="fs-row">{me.curses.map((c, i) => <Card key={`${c}${i}`} id={c} w={84} />)}</div></>}
      {me.souls.length > 0 && <><h3 className="fs-zl">Tus almas</h3><div className="fs-row">{me.souls.map((s) => <Card key={s.uid} id={s.id} w={84} tag={s.v > 1 ? `×${s.v}` : undefined} />)}</div></>}
    </section>
  );
}

// ---------- tu mano ----------
function Hand({ view, api, sel, setSel, tip }: P & { sel: string | null; setSel: (u: string | null) => void; tip: (t: string) => void }) {
  const hand = view.mine!.hand;
  const can = new Set(view.can.loot);
  const c = sel ? hand.find((x) => x.uid === sel) : null;
  const me = view.players.find((p) => p.id === api.me)!;
  return (
    <section className="fs-sec" data-tour="hand">
      <h2 className="fs-h">Tu mano <small>{hand.length} {hand.length === 1 ? 'carta' : 'cartas'} · mantené apretada para leerla</small></h2>
      {hand.length ? (
        <div className="fs-row fs-hand">
          {hand.map((x) => <Card key={x.uid} id={x.id} w={92} sel={sel === x.uid} className={can.has(x.uid) ? 'can' : 'dim'} onTap={can.has(x.uid) ? () => setSel(sel === x.uid ? null : x.uid) : () => tip(view.why.loot ?? 'Ahora esta carta no tiene a quién apuntar.')} />)}
        </div>
      ) : <p className="fs-mute">No tenés cartas de loot.</p>}
      {c && (
        <div className="fs-handbar">
          <button type="button" className="btn" onClick={() => { send(api, view, { t: 'loot', uid: c.uid }); setSel(null); }}>
            Jugar {def(c.id).name}{me.plays === 0 && me.charOn ? <small> · activa tu personaje</small> : null}
          </button>
        </div>
      )}
      {!c && hand.length > 0 && !can.size && <p className="fs-mini">{view.cur === api.me ? 'Ahora no podés jugar loot.' : 'Podés jugar loot cuando se abre la ventana para responder (si tu personaje está cargado).'}</p>}
    </section>
  );
}

// ---------- hojas ----------
function AttackSheet({ view, api, onDone }: P & { onDone: () => void }) {
  const go = (slot: Target) => { send(api, view, { t: 'attack', slot }); onDone(); };
  return (
    <div className="fs-pick">
      {view.turn.mustDeck > 0 && <p className="fs-mute">Tenés que atacar al mazo de monstruos.</p>}
      <div className="fs-row wrap">
        {view.can.attack.map((s) => {
          if (s === 'deck') return <div key="deck" className="fs-opt"><Card back="monster" w={96} label="Atacar al mazo" onTap={() => go('deck')} /><span>La de arriba del mazo</span></div>;
          if (typeof s === 'string' && s.startsWith('p:')) {
            const q = s.slice(2);
            const pl = view.players.find((x) => x.id === q)!;
            return <div key={s} className="fs-opt"><button type="button" className="fs-ptarget" onClick={() => go(s)}><Ficha look={api.look(q)} s={44} /><b>{api.name(q)}</b></button><span>❤{pl.hp} · ⚔{pl.atk}</span></div>;
          }
          if (typeof s === 'string' && s.startsWith('r')) {
            const r = view.rooms.find((x) => x.slot === Number(s.slice(1)))!;
            return <div key={s} className="fs-opt"><Card id={r.id} w={130} onTap={() => go(s)} /><span>{def(r.id).name} · ❤{r.hp} · 🎯{r.ev}+</span></div>;
          }
          if (typeof s === 'string' && s.startsWith('b:')) {
            const it = view.players.flatMap((pl) => pl.items).find((x) => x.uid === s.slice(2))!;
            return <div key={s} className="fs-opt"><Card id={it.id} w={96} onTap={() => go(s)} /><span>Punching Bag · 🎯5+</span></div>;
          }
          const m = view.mons.find((x) => x.slot === s)!;
          return <div key={m.uid} className="fs-opt"><Card id={m.id} w={96} onTap={() => go(s)} /><span>{def(m.id).name} · ❤{m.hp} · 🎯{m.ev}+</span></div>;
        })}
      </div>
      <p className="fs-mini">Tocá a qué atacás. Mantené apretado para leer la carta.</p>
    </div>
  );
}
function BuySheet({ view, api, onDone }: P & { onDone: () => void }) {
  const go = (slot: number | 'deck') => { send(api, view, { t: 'buy', slot }); onDone(); };
  return (
    <div className="fs-pick">
      <div className="fs-row wrap">
        {view.can.buy.map((s) => {
          if (s === 'deck') return <div key="deck" className="fs-opt"><Card back="treasure" w={96} label="Comprar la de arriba" onTap={() => go('deck')} /><span>La de arriba · 10¢</span></div>;
          const c = view.shop[s]!;
          return <div key={c.uid} className="fs-opt"><Card id={c.id} w={96} onTap={() => go(s)} /><span>{def(c.id).name} · {view.shopCost}¢</span></div>;
        })}
      </div>
    </div>
  );
}
function ItemSheet({ view, api, uid, onDone }: P & { uid: string; onDone: () => void }) {
  const me = view.players.find((p) => p.id === api.me);
  const it = uid === 'char' && me ? { as: me.char, abs: me.charAbs } : me?.items.find((x) => x.uid === uid);
  if (!it) return null;
  return (
    <div className="fs-itemsheet">
      <CardInfo id={it.as} />
      {it.abs.map((ab, i) => (
        <button key={i} type="button" className="btn" disabled={!ab.ok} onClick={() => { send(api, view, { t: 'use', uid, ab: i }); onDone(); }}>{ab.label}</button>
      ))}
      {!it.abs.some((a) => a.ok) && <p className="fs-mini">{view.win || view.cur === api.me ? 'Ahora no se puede usar.' : 'Se puede usar cuando se abre la ventana para responder.'}</p>}
    </div>
  );
}
function GiveSheet({ view, api, to, onDone }: P & { to: PlayerId; onDone: () => void }) {
  const me = view.players.find((p) => p.id === api.me);
  const [n, setN] = useState(1);
  if (!me) return null;
  return (
    <div className="fs-give-s">
      <p>Le das plata a <b>{api.name(to)}</b>. Es un regalo: el trato se arregla en voz alta.</p>
      <div className="fs-stepper">
        <button type="button" className="iconbtn" onClick={() => setN((x) => Math.max(1, x - 1))}>−</button>
        <b>{n}¢</b>
        <button type="button" className="iconbtn" onClick={() => setN((x) => Math.min(me.cents, x + 1))}>+</button>
      </div>
      <button type="button" className="btn" disabled={n > me.cents} onClick={() => { send(api, view, { t: 'give', to, n }); onDone(); }}>Dar {n}¢</button>
    </div>
  );
}

// ---------- capas: responder y elegir ----------
function Focus({ f, onMin }: { f: FocusK; onMin: () => void }) {
  return createPortal(
    <div className="fs-focus-bg">
      <section key={f.key} className="fs fs-focus" role="dialog" aria-modal="true">
        {f.body}
        <button type="button" className={f.close ? 'btn' : 'btn ghost small fs-min'} onClick={onMin}>{f.close ?? 'Ver la mesa'}</button>
      </section>
    </div>,
    document.body,
  );
}

/** La ventana para responder: la ven todos igual, dure lo que dure. */
function Respond({ view, api, now, bare }: P & { now: number; bare?: boolean }) {
  const w = view.win!;
  const top = view.stack.at(-1)!;
  const below = view.stack.slice(0, -1).reverse();
  const left = Math.max(0, Math.ceil((w.until - now) / 1000));
  const me = view.players.find((p) => p.id === api.me);
  const [pick, setPick] = useState<string | null>(null);
  const loot = view.mine?.hand.filter((c) => view.can.loot.includes(c.uid)) ?? [];
  const uses = view.can.use.map((u) => ({ ...u, it: me!.items.find((x) => x.uid === u.uid)! })).filter((u) => u.it);
  const combat = view.combat && top.k === 'roll' && top.label.startsWith('Tirada de ataque') ? view.mons.find((m) => m.uid === view.combat!.mon) : null;
  const passed = view.can.passed;
  return (
    <div className="fs-resp">
      {!bare && (
        <div className="fs-resp-top">
          <TimerRing left={left} total={15} s={48} />
          <div><h3>¿Respondés?</h3><p className="fs-mute">Si nadie juega nada, se resuelve.</p></div>
        </div>
      )}
      {bare && combat ? (
        below.length > 0 && <div className="fs-resp-pile"><h4 className="fs-zl">La pila ({view.stack.length})</h4><Pile view={view} api={api} /></div>
      ) : below.length > 0 ? (
        <div className="fs-resp-pile"><h4 className="fs-zl">La pila ({view.stack.length})</h4><Pile view={view} api={api} /></div>
      ) : (
        <>
          <div className="fs-played">
            {top.k === 'roll' ? (
              <div className="fs-rollbox">
                <div>
                  <Die v={top.v ?? 1} s={72} key={`${top.uid}-${top.v}`} />
                  {top.base !== top.v && <small className="fs-mute">Sacó {top.base}</small>}
                </div>
              </div>
            ) : top.id ? <Card id={top.id} w={110} /> : null}
            <div className="fs-played-t">
              <b>{top.k === 'roll' ? rollTitle(top, api) : fmt(api, top.label)}</b>
              <span className="fs-who"><Ficha look={api.look(top.p)} s={20} />{top.k === 'roll' ? (top.p === api.me ? 'Tiraste vos' : `Tiró ${api.name(top.p)}`) : top.p === api.me ? 'Lo jugaste vos' : `Lo jugó ${api.name(top.p)}`}</span>
            </div>
          </div>
          {top.k === 'roll' && <RollFx s={top} view={view} api={api} />}
        </>
      )}
      {(loot.length > 0 || uses.length > 0) && !passed && (
        <>
          <h4 className="fs-zl">Podés responder con</h4>
          <div className="fs-row">
            {loot.map((c) => <Card key={c.uid} id={c.id} w={78} sel={pick === `l${c.uid}`} onTap={() => setPick(pick === `l${c.uid}` ? null : `l${c.uid}`)} />)}
            {uses.map((u) => <Card key={`${u.uid}-${u.ab}`} id={u.it.id} w={78} tag={u.it.abs[u.ab]?.label} sel={pick === `u${u.uid}:${u.ab}`} onTap={() => setPick(pick === `u${u.uid}:${u.ab}` ? null : `u${u.uid}:${u.ab}`)} />)}
          </div>
          {pick && (
            <button type="button" className="btn blue" onClick={() => {
              if (pick[0] === 'l') send(api, view, { t: 'loot', uid: pick.slice(1) });
              else { const [u, ab] = pick.slice(1).split(':'); send(api, view, { t: 'use', uid: u, ab: Number(ab) }); }
              setPick(null);
            }}>
              {pick[0] === 'l' ? `Jugar ${def(loot.find((c) => `l${c.uid}` === pick)!.id).name}${me && me.plays === 0 ? ' (activa tu personaje)' : ''}` : (() => { const [u, ab] = pick.slice(1).split(':'); const x = uses.find((y) => y.uid === u && y.ab === Number(ab)); return x ? `Usar ${def(x.it.id).name}: ${x.it.abs[x.ab]?.label ?? ''}` : 'Usar'; })()}
            </button>
          )}
        </>
      )}
      <button type="button" className="btn" disabled={passed} onClick={() => api.send({ t: 'pass', uid: w.uid })}>{passed ? 'Ya pasaste · esperando a los demás' : 'Paso'}</button>
      <div className="fs-passed">
        {view.seats.map((p) => { const ok = w.passed.includes(p); return <span key={p} className={ok ? 'ok' : 'pend'}><Ficha look={api.look(p)} s={20} />{p === api.me ? 'Vos' : api.name(p)}{ok ? ' ✓' : '…'}</span>; })}
      </div>
    </div>
  );
}

/** Cualquier cosa que haya que elegir. */
function AskPanel({ ask, view, api }: P & { ask: Ask }) {
  const [sel, setSel] = useState<string[]>([]);
  const single = ask.max === 1 && ask.min === 1 && !ask.confirm;
  const answer = (pick: string[]) => api.send({ t: 'ans', id: ask.id, pick });
  const tap = (k: string) => {
    if (single) { answer([k]); return; }
    if (ask.max === 1) { setSel((s) => (s[0] === k ? [] : [k])); return; }
    setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : s.length < ask.max ? [...s, k] : s));
  };
  const ordered = ask.min === ask.max && ask.max > 1 && ask.opts.every((o) => o.card);
  if (ask.die) {
    return (
      <div className="fs-ask">
        <h3>{ask.die.atk ? fmt(api, ask.title) : ask.die.src ? `${def(ask.die.src).name} te hace tirar` : fmt(api, ask.title)}</h3>
        {ask.die.atk && <Duel view={view} api={api} big />}
        {!ask.die.atk && ask.die.src && <DieWhy id={ask.die.src} />}
        {ask.die.multi && <p className="fs-multi">Tirás {ask.die.multi.n} dados{ask.die.multi.src ? ` por ${def(ask.die.multi.src).name}` : ''} y {ask.die.multi.by === api.me ? 'elegís vos' : `${api.name(ask.die.multi.by)} elige`} cuál vale.</p>}
        <button type="button" className="fs-throw" onClick={() => answer(['roll'])} aria-label="Tirar el dado">
          <span className="fs-throw-dice">{Array.from({ length: ask.die.multi?.n ?? 1 }, (_, i) => <Die key={i} v="?" s={ask.die!.multi ? 60 : 84} />)}</span>
          <b>{ask.die.multi ? `Tocá para tirar los ${ask.die.multi.n}` : 'Tocá para tirar'}</b>
        </button>
      </div>
    );
  }
  if (ask.dice) {
    const fm = fightMon(view);
    const c = view.combat;
    const tone = fm && c && c.p === ask.dice.p && fm.ev != null ? (v: number) => v + c.mod >= fm.ev! : undefined;
    return (
      <div className="fs-ask">
        <h3 className="fs-dice-h">¿Cuál dado vale?</h3>
        <p className="fs-mute">{ask.dice.p === api.me ? 'Tiraste' : `${api.name(ask.dice.p)} tiró`} {ask.dice.vals.length} dados{ask.dice.src ? ` por ${def(ask.dice.src).name}` : ''}. Tocá el que vale.</p>
        <DiceRow vals={ask.dice.vals} tone={tone} onPick={(i) => answer([String(i)])} />
      </div>
    );
  }
  return (
    <div className="fs-ask">
      <h3>{fmt(api, ask.title)}</h3>
      {ask.text && <p className="fs-mute">{fmt(api, ask.text)}</p>}
      {ask.show && ask.show.length > 0 && <div className="fs-row">{ask.show.map((id, i) => <Card key={`${id}${i}`} id={id} w={84} />)}</div>}
      <div className={`fs-opts ${ask.opts.some((o) => o.card) ? 'cards' : ''}`}>
        {ask.opts.map((o) => <OptBtn key={o.k} o={o} api={api} sel={sel.includes(o.k)} n={ordered && sel.includes(o.k) ? sel.indexOf(o.k) + 1 : undefined} onTap={() => tap(o.k)} />)}
      </div>
      {ask.confirm && <PickDetail o={ask.opts.find((o) => o.k === sel[0])} api={api} />}
      {!single && (
        <button type="button" className="btn" disabled={sel.length < ask.min || sel.length > ask.max} onClick={() => answer(sel)}>
          {ask.confirm ? (sel.length ? `${ask.confirm} ${fmt(api, ask.opts.find((o) => o.k === sel[0])?.label ?? '')}` : 'Tocá uno') : sel.length === 0 && ask.min === 0 ? 'Ninguna' : 'Listo'}
        </button>
      )}
      {ask.cancel && <button type="button" className="btn ghost small" onClick={() => api.send({ t: 'ans', id: ask.id, pick: [], cancel: true })}>Me arrepiento</button>}
      {view.waiting.length > 0 && <p className="fs-mini">{fmt(api, view.waiting[0].pub)}</p>}
    </div>
  );
}
/** "5, 5, 1 y 1". */
const andList = (xs: (string | number)[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
/** Varios dados que salieron, uno después del otro. `tone`: si ese número pega (en un combate). */
function DiceRow({ vals, tone, onPick }: { vals: number[]; tone?: (v: number) => boolean; onPick?: (i: number) => void }) {
  return (
    <div className="fs-dicerow">
      {vals.map((v, i) => {
        const t = tone ? (tone(v) ? 'hit' : 'miss') : '';
        const body = <><Die v={v} s={58} /><small>{t === 'hit' ? 'pega' : t === 'miss' ? 'falla' : `dado ${i + 1}`}</small></>;
        return onPick
          ? <button key={i} type="button" className={`fs-dd ${t}`} style={{ '--i': i } as CSSProperties} onClick={() => onPick(i)} aria-label={`Elegir el ${v}`}>{body}</button>
          : <span key={i} className={`fs-dd ${t}`} style={{ '--i': i } as CSSProperties}>{body}</span>;
      })}
    </div>
  );
}
/** Para los demás: alguien tiró varios dados y otro elige cuál vale. */
function DiceWait({ view, api, w }: P & { w: View['waiting'][number] }) {
  const d = w.dice!;
  return (
    <div className="fs-ask">
      <h3>{w.pid === api.me ? 'Elegís' : `${api.name(w.pid)} elige`} cuál dado vale</h3>
      <p className="fs-mute">{d.p === api.me ? 'Tiraste' : `${api.name(d.p)} tiró`} {d.vals.length} dados{d.src ? ` por ${def(d.src).name}` : ''}.</p>
      <DiceRow vals={d.vals} />
      {view.combat && <p className="fs-mini">Sigue el combate cuando elija.</p>}
    </div>
  );
}
type Fought = { m: MonView; a: PlayerView; hist: { v: number; hit: boolean; p: PlayerId }[]; pend: StackView | null; logN: number };
/** Cómo terminó el combate: quién ganó, las tiradas y lo que pasó al final (recompensa, almas). */
function FightEnd({ view, api, f }: P & { f: Fought & { killed: boolean; died: boolean; souls: number } }) {
  const mine = f.a.id === api.me;
  const who = mine ? '' : api.name(f.a.id);
  const mon = def(f.m.id).name;
  const big = f.killed ? (mine ? `¡Mataste a ${mon}!` : `¡${who} mató a ${mon}!`) : f.died ? (mine ? `${mon} te mató` : `${mon} mató a ${who}`) : 'Se terminó el ataque';
  const stamp = f.killed ? '¡MUERTO!' : f.died ? '¡K.O.!' : null;
  const lines = view.log.filter((l) => l.n > f.logN).slice(-6);
  return (
    <div className="fs-fight">
      <div className={`fs-cturn ${f.killed ? 'win' : f.died ? 'lose' : ''}`}><Ficha look={api.look(f.a.id)} s={32} /><div><b>{big}</b>{f.souls > 0 && <small>{mine ? 'Ganás' : 'Gana'} {f.souls === 1 ? 'un alma' : `${f.souls} almas`}</small>}</div></div>
      <div className="fs-arena">
        <div className={`fs-fighter ${f.died ? 'out' : ''}`}><Card id={f.a.char} w={92} /><b>{mine ? 'Vos' : who}</b></div>
        <div className="fs-amid"><span className="fs-vs">{f.killed || f.died ? '' : 'VS'}</span></div>
        <div className={`fs-fighter ${f.killed ? 'out' : ''}`}><Card id={f.m.id} w={92} /><b>{mon}</b></div>
        {stamp && <b className={`fs-stamp ${f.killed ? 'hit' : 'miss'}`}>{stamp}</b>}
      </div>
      {f.hist.length > 0 && <div className="fs-hist fs-hist-c">{f.hist.map((h, i) => <span key={i} className={h.hit ? 'hit' : 'miss'}>{h.v} {h.hit ? '✓' : '✗'}</span>)}</div>}
      {lines.length > 0 && <ul className="fs-log fs-endlog">{lines.map((l) => <li key={l.n}>{l.card && <img src={img.card(l.card)} alt="" />}<span>{fmt(api, l.t)}</span></li>)}</ul>}
    </div>
  );
}
/** La carta que te hace tirar, con lo que pasa con cada número. */
function DieWhy({ id }: { id: string }) {
  const d = def(id);
  const tab = rollTable(d.text);
  return (
    <div className="fs-diewhy">
      <Card id={id} w={84} />
      <div>
        <b>{d.name}</b>
        {tab.length ? (
          <div className="fs-rrows">{tab.map((r) => <span key={r.lo}><b>{r.lo === r.hi ? r.lo : `${r.lo}-${r.hi}`}</b> {r.t}</span>)}</div>
        ) : <p className="fs-mini">{d.text}</p>}
      </div>
    </div>
  );
}
/** Lo que trae la opción marcada (el objeto inicial del personaje), en grande y en castellano. */
function PickDetail({ o, api }: { o?: Opt; api: GameApi }) {
  if (!o?.card) return null;
  const c = def(o.card);
  return (
    <div className="fs-pickd">
      {o.card2 ? <Card id={o.card2} w={96} /> : <Card id={o.card} w={96} />}
      <div>
        <b>{fmt(api, o.label)}{o.card2 ? ` viene con ${def(o.card2).name}` : ''}</b>
        <p>{o.card2 ? def(o.card2).text : c.text}</p>
      </div>
    </div>
  );
}
function OptBtn({ o, api, sel, n, onTap }: { o: Opt; api: GameApi; sel: boolean; n?: number; onTap: () => void }) {
  if (o.card && o.card2) return <div className="fs-opt two"><Card id={o.card} w={88} sel={sel} onTap={onTap} /><Card id={o.card2} w={60} onTap={onTap} /><span>{o.sub ? fmt(api, o.sub) : ''}</span></div>;
  if (o.card) return <div className="fs-opt"><Card id={o.card} w={88} sel={sel} onTap={onTap}>{n && <span className="fs-n">{n}</span>}</Card><span>{o.sub ? fmt(api, o.sub) : ''}</span></div>;
  if (o.pid) return <button type="button" className={`fs-optb ${sel ? 'sel' : ''}`} onClick={onTap}><Ficha look={api.look(o.pid)} s={28} /><b>{o.pid === api.me ? 'Vos' : api.name(o.pid)}</b>{o.sub && <small>{fmt(api, o.sub)}</small>}</button>;
  return <button type="button" className={`fs-optb ${sel ? 'sel' : ''}`} onClick={onTap}><b>{fmt(api, o.label)}</b>{o.sub && <small>{fmt(api, o.sub)}</small>}</button>;
}

// ---------- registro y avisos ----------
/** El reglamento oficial, en la página de los que hicieron el juego. */
const RULEBOOK = 'https://foursouls.com/rules/extended-rulebook/';
function LogList({ view, api }: P) {
  return <ul className="fs-log all">{view.log.slice().reverse().map((l) => <li key={l.n}>{l.card && <img src={img.card(l.card)} alt="" />}<span>{fmt(api, l.t)}</span></li>)}</ul>;
}

/** Lo importante que pasa, en grande. Todo se va solo (Lowis lo pidió así para Four Souls): si se
 *  juntan muchos, quedan los últimos 3 y pasan más rápido. Todo sigue en el registro. */
const LOUD = /muere|alma|Sale |aparece|recibe Curse|gana [A-Z]|juega |usa |compra |le roba|turno extra|se cancela|Se cancela/;
function Avisos({ view, api }: P) {
  const last = view.log.at(-1)?.n ?? 0;
  const seen = useRef(last);
  const [queue, setQueue] = useState<LogLine[]>([]);
  useEffect(() => {
    if (last <= seen.current) { seen.current = Math.min(seen.current, last); return; }
    const fresh = view.log.filter((l) => l.n > seen.current && LOUD.test(l.t) && !l.t.startsWith(`{{${api.me}}} juega`) && !l.t.startsWith(`{{${api.me}}} usa`));
    seen.current = last;
    if (fresh.length) setQueue((q) => q.concat(fresh).slice(-3));
  }, [last]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = queue[0];
  useEffect(() => {
    if (!cur) return;
    const t = setTimeout(() => setQueue((q) => (q[0]?.n === cur.n ? q.slice(1) : q)), queue.length > 1 ? 1200 : 2000);
    return () => clearTimeout(t);
  }, [cur?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cur) return null;
  return createPortal(
    <button type="button" className="fs-aviso" key={cur.n} onClick={() => setQueue((q) => q.slice(1))} aria-live="polite">
      {cur.card && <img src={img.card(cur.card)} alt="" />}
      <b>{fmt(api, cur.t)}</b>
      {queue.length > 1 ? <span className="fs-aviso-n">+{queue.length - 1}</span> : <span className="fs-aviso-n" aria-hidden="true">✕</span>}
    </button>,
    document.body,
  );
}

// ---------- final ----------
function Final({ view, api }: P) {
  const sorted = view.players.slice().sort((a, b) => (b.id === view.winner ? 1 : 0) - (a.id === view.winner ? 1 : 0) || b.soulN - a.soulN);
  return (
    <div className="fs fs-page">
      <section className="fs-sec fs-final">
        <h2 className="fs-h">{view.winner === api.me ? '¡Ganaste!' : view.winner ? `Ganó ${api.name(view.winner)}` : 'Terminó la partida'}</h2>
        {sorted.map((p) => (
          <div key={p.id} className={`fs-pl ${p.id === view.winner ? 'on' : ''}`}>
            <div className="fs-pl-row">
              <Ficha look={api.look(p.id)} s={34} crown={p.id === view.winner} />
              <span className="fs-pl-n"><b>{p.id === api.me ? 'Vos' : api.name(p.id)}</b><small>{charName(p)}</small></span>
              <Souls n={p.soulN} />
            </div>
            <div className="fs-pl-more">{p.souls.map((s) => <Card key={s.uid} id={s.id} w={60} />)}</div>
          </div>
        ))}
        <button type="button" className="btn" onClick={() => api.backToRoom()}>Volver a la sala</button>
      </section>
    </div>
  );
}

// ---------- sonido y vibración ----------
export function feedback(prev: View, v: View, api: GameApi) {
  if (v.ev.n !== prev.ev.n) {
    const t = v.ev.type;
    if (t === 'win') fx.vib([30, 60, 30, 60, 80]);
    else if ((t === 'hurt' || t === 'die') && v.ev.who === api.me) fx.vib(t === 'die' ? [40, 50, 40] : 25);
  }
  if (v.cur === api.me && prev.cur !== api.me) fx.vib(30);
  if (v.ask && v.ask.id !== prev.ask?.id) fx.vib(15);
  if (v.win && v.win.uid !== prev.win?.uid && !v.can.passed) fx.vib(10);
}
