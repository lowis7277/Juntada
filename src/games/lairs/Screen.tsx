// LAIRS: la pantalla. Una página que se scrollea, con una barra fija arriba (qué pasa y lo que podés hacer).
// Mientras arman: el editor del laberinto. Después: tu mapa del laberinto del otro (se dibuja solo),
// tus cubos, tus tesoros y tu laberinto con el explorador del otro adentro.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GameApi, NowLine, PlayerId } from '../../core/types';
import { Count, Ficha, GameHeader, Sheet } from '../../components/ui';
import { Peek } from '../../components/Peek';
import { Tutorial, useTutorial } from '../../components/Tutorial';
import { avisos } from '../../components/Avisos';
import { fx } from '../../lib/fx';
import { canLeave, HAZ, KEY_NAME, TREASURE_BY_ID, TYPE_NAME } from './cards';
import { cellName, DIR_NAME, dirTo, edgeOf, FEAT_COUNT, N, WALLS_MAX, WALLS_MIN, type Dir, type Feat } from './lair';
import { COL_NAME, COSTS, payOptions, poolText, SCENES, total, type Action, type Col, type Cost, type MapCell, type Pick, type Pool, type View } from './logic';
import { img, preloadArt, useArtProgress, type Tok } from './img';
import { TUTORIAL } from './tutorial';
import './lairs.css';

type P = { view: View; api: GameApi };
type NoTi<T> = T extends unknown ? Omit<T, 'ti'> : never;
type Send = NoTi<Action>;
const send = (api: GameApi, v: View, a: Send) => api.send({ ...a, ti: v.ti });
const RULEBOOK = 'https://www.kidstablebg.com/games/lairs';

/** Verbos del registro en tercera persona, con voseo para cuando lo hiciste vos. */
const VOS: Record<string, string> = {
  abre: 'abrís', arranca: 'arrancás', avanza: 'avanzás', cae: 'caés', cansa: 'cansás', corre: 'corrés', derrota: 'derrotás', desarma: 'desarmás',
  elige: 'elegís', encuentra: 'encontrás', entra: 'entrás', espía: 'espiás', falla: 'fallás', guarda: 'guardás', lleva: 'llevás', pelea: 'peleás',
  queda: 'quedás', retrocede: 'retrocedés', sale: 'salís', termina: 'terminás', ubica: 'ubicás', usa: 'usás',
};
export const fmt = (api: GameApi, t: string) => {
  const me = `{{${api.me}}} `;
  if (t.startsWith(me)) {
    const m = /^(se |le )?([^\s.,;:]+)([\s\S]*)$/.exec(t.slice(me.length));
    const v = m && VOS[m[2]];
    if (m && v) { const out = (m[1] === 'se ' ? 'te ' : m[1] ?? '') + v + m[3]; t = out[0].toUpperCase() + out.slice(1); }
  }
  return t.replace(/\{\{([^}]+)\}\}/g, (_, id: string) => (id === api.me ? 'vos' : api.name(id)));
};

const FEAT_TOK: Record<Feat, Tok> = { start: 'start', exit: 'exit', chest: 'chest', blob: 'blob', pit: 'pit' };
export const FEAT_LABEL: Record<Feat, string> = { start: 'Inicio', exit: 'Salida', chest: 'Cofre', blob: 'Monstruo', pit: 'Trampa' };
const pawnTok = (v: View, p: PlayerId): Tok => (v.seats.indexOf(p) === 0 ? 'orange' : 'purple');

export function statusLine(v: View, api: GameApi): NowLine | null {
  if (v.phase === 'done') return { text: 'Terminó la partida' };
  if (v.phase === 'build') {
    if (v.ask?.k === 'first') return { text: 'Elegí quién explora primero', me: true, tone: 'gold' };
    if (v.askPub) return { text: fmt(api, v.askPub) };
    if (v.draft?.ready) { const o = v.players.find((p) => p.id !== api.me && !p.ready); return { text: o ? `Esperando a ${api.name(o.id)}` : 'Listos' , who: o?.id }; }
    return { text: 'Armá tu laberinto', me: true, tone: 'gold' };
  }
  const last = v.finalFor ? ' · último turno' : '';
  if (v.ask) return { text: v.ask.k === 'fatigue' ? 'Elegí qué cubos cansar' : v.ask.k === 'take' ? 'Elegí un tesoro' : v.ask.k === 'locate' ? 'Elegí qué pieza ubicar' : 'Elegí', me: true, tone: 'gold' };
  if (v.askPub) return { text: fmt(api, v.askPub) };
  if (v.cur === api.me) return { text: (v.mode?.k === 'fight' ? 'Peleá o desarmá' : 'Te toca') + last, me: true, tone: 'gold' };
  if (v.cur) return { text: `Explora ${api.name(v.cur)}${last}`, who: v.cur };
  return null;
}

// ---------- piezas ----------
const COLS: Col[] = ['w', 'y', 'g'];
function Cube({ c, s = 18, dim }: { c: Col; s?: number; dim?: boolean }) {
  return <i className={`lr-cube ${c} ${dim ? 'dim' : ''}`} style={{ width: s, height: s }} aria-label={COL_NAME[c][0]} />;
}
function Cubes({ p, s }: { p: Pool; s?: number }) {
  return <span className="lr-cubes">{COLS.flatMap((c) => Array.from({ length: p[c] }, (_, k) => <Cube key={c + k} c={c} s={s} />))}</span>;
}
const poolFrom = (cs: Col[]): Pool => ({ w: cs.filter((x) => x === 'w').length, y: cs.filter((x) => x === 'y').length, g: cs.filter((x) => x === 'g').length });

function TreasureInfo({ id }: { id: string }) {
  const t = TREASURE_BY_ID[id];
  return (
    <div className="lr-tinfo">
      <img src={img.big(id)} alt="" draggable={false} />
      <h3>{t.name} <small>{t.orig}</small></h3>
      <p><b>{t.base}</b> {t.base === 1 ? 'punto' : 'puntos'} · {TYPE_NAME[t.type]}{t.key ? ` · ${KEY_NAME[t.key]}` : ''}</p>
      <p>{t.text}</p>
      <p className="lr-note">Hasta 4 tesoros puntúan boca arriba con su bonus; los demás valen 1 cada uno. La app elige la mejor combinación.</p>
    </div>
  );
}
function Treasure({ id, onTap, sel, small }: { id: string; onTap?: () => void; sel?: boolean; small?: boolean }) {
  const t = TREASURE_BY_ID[id];
  return (
    <Peek info={<TreasureInfo id={id} />} onTap={onTap} label={t.name} className={`lr-tr ${sel ? 'sel' : ''} ${small ? 'small' : ''} ${onTap ? 'tap' : ''}`}>
      <img src={img.card(id)} alt={t.name} draggable={false} />
    </Peek>
  );
}
function HazInfo({ k }: { k: 'blob' | 'pit' }) {
  const h = HAZ[k];
  return (
    <div className="lr-tinfo">
      <img src={img.big(k === 'blob' ? 'blobcard' : 'pitcard')} alt="" draggable={false} />
      <h3>{h.name} <small>{h.orig}</small></h3>
      <p>Objetivo <b>{h.target}</b>. Golpe: {h.strike.toLowerCase()}</p>
      <p>{k === 'blob' ? 'Si fallás, te golpea de nuevo y su objetivo baja lo que sacaste. Si ganás, lo derrotás.' : 'Ganes o pierdas, el Foso se va. Si fallás, te golpea.'}</p>
    </div>
  );
}

// ---------- la grilla ----------
export interface GridCell { f: Feat | null; dim?: boolean; dark?: boolean; loc?: boolean; dmg?: number | null; bad?: boolean; ring?: boolean }
const S = 56;
function edgeLine(e: number) {
  if (e < 30) { const r = Math.floor(e / N), c = e % N; return [c * S, (r + 1) * S, (c + 1) * S, (r + 1) * S]; }
  const k = e - 30, r = Math.floor(k / 5), c = k % 5;
  return [(c + 1) * S, r * S, (c + 1) * S, (r + 1) * S];
}
function Grid({ cells, walls, hot, onCell, onEdge, pawns = [], edit, label }: {
  cells: GridCell[]; walls: number[]; hot?: Set<number>; onCell?: (i: number) => void; onEdge?: (e: number) => void;
  pawns?: { cell: number; tok: Tok; key: string }[]; edit?: boolean; label: string;
}) {
  const ws = new Set(walls);
  return (
    <svg className={`lr-grid ${edit ? 'edit' : ''}`} viewBox={`-22 -18 ${N * S + 28} ${N * S + 24}`} role="img" aria-label={label}>
      {[...Array(N).keys()].map((k) => (
        <g key={k} className="lr-coord">
          <text x={k * S + S / 2} y={-8} textAnchor="middle">{k + 1}</text>
          <text x={-14} y={k * S + S / 2 + 4} textAnchor="middle">{'ABCDEF'[k]}</text>
        </g>
      ))}
      <rect x={-4} y={-4} width={N * S + 8} height={N * S + 8} rx={8} className="lr-frame" />
      {cells.map((c, i) => {
        const x = (i % N) * S, y = Math.floor(i / N) * S;
        return (
          <g key={i} className={`lr-cell ${c.dark ? 'dark' : ''} ${c.dim ? 'dim' : ''} ${c.bad ? 'bad' : ''} ${hot?.has(i) ? 'hot' : ''}`} onClick={onCell && (!hot || hot.has(i)) ? () => onCell(i) : undefined}>
            <rect x={x} y={y} width={S} height={S} className="lr-cbg" />
            {c.f && <image href={img.tok(FEAT_TOK[c.f])} x={x + S * 0.15} y={y + S * 0.15} width={S * 0.7} height={S * 0.7} className={c.loc ? 'loc' : ''} />}
            {c.loc && <text x={x + S - 9} y={y + 16} className="lr-q" textAnchor="middle">?</text>}
            {c.dmg != null && <g><circle cx={x + S - 12} cy={y + S - 12} r={10} className="lr-dmg" /><text x={x + S - 12} y={y + S - 8} textAnchor="middle" className="lr-dmgt">{c.dmg}</text></g>}
            {c.ring && <rect x={x + 3} y={y + 3} width={S - 6} height={S - 6} rx={6} className="lr-ring" />}
            {hot?.has(i) && <rect x={x + 4} y={y + 4} width={S - 8} height={S - 8} rx={8} className="lr-hot" />}
          </g>
        );
      })}
      {edit && [...Array(60).keys()].filter((e) => !ws.has(e)).map((e) => { const [x1, y1, x2, y2] = edgeLine(e); return <line key={`d${e}`} x1={x1 + 6 * Math.sign(x2 - x1)} y1={y1 + 6 * Math.sign(y2 - y1)} x2={x2 - 6 * Math.sign(x2 - x1)} y2={y2 - 6 * Math.sign(y2 - y1)} className="lr-slot" />; })}
      {walls.map((e) => { const [x1, y1, x2, y2] = edgeLine(e); return <line key={`w${e}`} x1={x1} y1={y1} x2={x2} y2={y2} className="lr-wall" />; })}
      {pawns.map((p, k) => {
        const x = (p.cell % N) * S, y = Math.floor(p.cell / N) * S;
        const busy = !!cells[p.cell]?.f;
        const off = pawns.filter((q) => q.cell === p.cell).length > 1 ? (k ? 8 : -8) : 0;
        return busy
          ? <image key={p.key} href={img.tok(p.tok)} x={x + S * 0.46 + off} y={y + S * 0.36} width={S * 0.6} height={S * 0.6} className="lr-pawn" />
          : <image key={p.key} href={img.tok(p.tok)} x={x + S * 0.18 + off} y={y + S * 0.12} width={S * 0.64} height={S * 0.64} className="lr-pawn" />;
      })}
      {onEdge && [...Array(60).keys()].map((e) => {
        const [x1, y1, , y2] = edgeLine(e);
        const h = y1 === y2;
        return <rect key={`h${e}`} x={h ? x1 + 6 : x1 - 8} y={h ? y1 - 8 : y1 + 6} width={h ? S - 12 : 16} height={h ? 16 : S - 12} className="lr-edgehit" onClick={() => onEdge(e)} />;
      })}
    </svg>
  );
}

/** Las paredes que conoce el explorador: los lados de las casillas que conoció. */
function knownWalls(m: MapCell[]): number[] {
  const out = new Set<number>();
  m.forEach((c, i) => { if (c.w) for (const d of ['n', 'e', 's', 'w'] as Dir[]) { const e = edgeOf(i, d); if (c.w[d] && e !== null) out.add(e); } });
  return [...out];
}
const mapCells = (m: MapCell[]): GridCell[] => m.map((c) => (c.k ? { f: c.gone ? null : c.f, dmg: c.dmg } : { f: c.f, dark: true, loc: c.loc }));

// ---------- pantalla ----------
type Pick2 = null | { k: 'cell'; cell: number } | { k: 'back' } | { k: 'orb' } | { k: 'hustle' } | { k: 'fight' } | { k: 'conserve' };
type SheetK = null | 'log' | 'help';

export function Screen({ view, api }: P) {
  const [sheet, setSheet] = useState<SheetK>(null);
  const [pick, setPick] = useState<Pick2>(null);
  const [minKey, setMinKey] = useState<string | null>(null);
  const [tuto, openTuto, closeTuto] = useTutorial('lairs');
  useEffect(() => { preloadArt(); }, []);
  const art = useArtProgress();
  useEffect(() => { setPick(null); }, [view.cur, view.turnNo, view.phase, view.mode?.k]);
  const seenLog = useRef(view.log[0]?.n ?? 0);
  if (sheet === 'log') seenLog.current = view.log[0]?.n ?? 0;
  const newLog = view.log.filter((l) => l.n > seenLog.current).length;
  useRollAviso(view, api);
  if (view.phase === 'done') return <Final view={view} api={api} />;
  const status = statusLine(view, api);
  const close = () => setPick(null);

  let focus: { key: string; body: ReactNode; close?: () => void } | null = null;
  const ask = view.ask;
  const mode = view.mode;
  if (ask?.k === 'first') focus = { key: 'first', body: <FirstPanel view={view} api={api} /> };
  else if (ask?.k === 'fatigue') focus = { key: `fat${view.ti}`, body: <FatiguePanel view={view} api={api} /> };
  else if (ask?.k === 'take') focus = { key: `take${view.ti}`, body: <TakePanel view={view} api={api} /> };
  else if (ask?.k === 'locate') focus = { key: `loc${view.ti}`, body: <LocatePanel view={view} api={api} /> };
  else if (mode?.k === 'peer') focus = { key: `peer${view.ti}`, body: <PeerPanel view={view} api={api} /> };
  else if (mode?.k === 'fight') focus = { key: `fight${view.ti}`, body: <FightPanel view={view} api={api} must /> };
  else if (pick?.k === 'cell') focus = { key: `cell${pick.cell}`, body: <CellPanel view={view} api={api} cell={pick.cell} onDone={close} />, close };
  else if (pick?.k === 'hustle') focus = { key: 'hustle', body: <PayPanel view={view} api={api} title="Correr" sub="Hasta 3 pasos, de a uno. Frena si entrás a algo que no está vacío." costs={COSTS.hustle} act={(pay) => ({ t: 'hustle', pay })} onDone={close} />, close };
  else if (pick?.k === 'fight') focus = { key: 'fightv', body: <FightPanel view={view} api={api} onDone={close} />, close };
  else if (pick?.k === 'conserve') focus = { key: 'cons', body: <ConservePanel view={view} api={api} onDone={close} />, close };
  const minimized = !!focus && minKey === focus.key;

  return (
    <div className="lr lr-page">
      <header className="lr-top">
        <div className="lr-top-row">
          <span className="lr-logo">LAIRS</span>
          <p className={`lr-top-t ${status?.me ? 'me' : ''}`} aria-live="polite">
            {status?.who && <Ficha look={api.look(status.who)} s={20} />}
            <span>{status?.text ?? ' '}</span>
          </p>
          <button type="button" className="iconbtn" aria-label="Reglamento y tutorial" onClick={() => setSheet('help')}>?</button>
          <button type="button" className="iconbtn lr-logbtn" aria-label="Qué pasó" onClick={() => setSheet('log')}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h9" /></svg>
            {newLog > 0 && <b key={newLog} className="lr-badge">{newLog}</b>}
          </button>
          {api.openMenu && (
            <button type="button" className="iconbtn" aria-label="Menú de la sala: pausa, sonido y terminar" onClick={() => api.openMenu?.()}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
            </button>
          )}
        </div>
        {art.total > 0 && art.done < art.total && (
          <div className="lr-art" role="progressbar" aria-valuemin={0} aria-valuemax={art.total} aria-valuenow={art.done}>
            <i style={{ width: `${(100 * art.done) / art.total}%` }} /><span>Bajando el arte {art.done}/{art.total}</span>
          </div>
        )}
        {minimized ? <button type="button" className="btn lr-back" onClick={() => setMinKey(null)}>Volver a lo que tenés que resolver</button>
          : view.phase === 'explore' && <Dock view={view} api={api} pick={pick} setPick={setPick} />}
      </header>

      {view.phase === 'build' ? <Build view={view} api={api} /> : <Explore view={view} api={api} pick={pick} setPick={setPick} />}

      {api.debug && (
        <section className="lr-sec lr-scenes">
          <h3 className="lr-sh">Modo prueba <small>arma los dos laberintos al azar y te deja en la escena</small></h3>
          {Object.entries(SCENES).map(([k, t]) => (
            <button key={k} type="button" className="btn ghost" onClick={() => { api.send({ t: 'scene', k }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{t}</button>
          ))}
        </section>
      )}

      {focus && !minimized && createPortal(
        <div className="lr-focus-bg">
          <section key={focus.key} className="lr lr-focus" role="dialog" aria-modal="true">
            <div className="lr-focus-b">{focus.body}</div>
            <div className="lr-focus-f">
              <button type="button" className="btn ghost small" onClick={() => setMinKey(focus!.key)}>Ver el mapa</button>
              {focus.close && <button type="button" className="btn ghost small" onClick={focus.close}>Cancelar</button>}
            </div>
          </section>
        </div>, document.body)}
      <Sheet open={sheet === 'log'} onClose={() => setSheet(null)} title="Qué pasó">
        {sheet === 'log' && <ol className="lr-log">{view.log.map((l) => <li key={l.n}>{fmt(api, l.t)}</li>)}</ol>}
      </Sheet>
      <Sheet open={sheet === 'help'} onClose={() => setSheet(null)} title="Cómo se juega">
        {sheet === 'help' && <>
          <a className="btn" href={RULEBOOK} target="_blank" rel="noopener noreferrer">Reglamento oficial (en inglés) ↗</a>
          <button type="button" className="btn blue" onClick={() => { setSheet(null); openTuto(); }}>Ver el tutorial</button>
          <h3 className="lr-sh">Resumen y lo que decidimos para la app</h3>
          <Summary />
        </>}
      </Sheet>
      {tuto && <Tutorial steps={TUTORIAL} onClose={closeTuto} note={view.cur === api.me || view.ask ? 'Te toca: cerrá el tutorial cuando quieras.' : null} />}
    </div>
  );
}

export function Summary() {
  return (
    <ol className="lr-sum">
      <li>Son <b>2</b>. Cada uno arma en secreto un laberinto de 6×6 con 17 a 20 paredes, 3 Cofres, 3 Monstruos, 3 Trampas, Inicio y Salida. La app controla que sea legal: se llega a todo desde el Inicio y a cada Cofre y a la Salida sin pasar por 2 Trampas ni 2 Monstruos.</li>
      <li>Después, por turnos, cada uno explora el laberinto del otro. <b>La app hace de guía</b>: te dice qué hay en cada casilla y te dibuja el mapa sola.</li>
      <li>Tenés 6 cubos: 4 blancos, 1 amarillo (rapidez) y 1 verde (percepción). Al empezar tu turno, los gastados vuelven a frescos y los cansados pasan a gastados.</li>
      <li><b>Avanzar</b> (1 cubo), <b>Correr</b> (2 o el amarillo: hasta 3 pasos), <b>Retroceder</b> (el amarillo: por lo conocido y vacío), <b>Espiar</b> (2 o el verde: ves una vecina y podés entrar gratis), <b>Guardar</b> (hasta 3 cubos para el turno que viene, termina tu turno).</li>
      <li>Si entrás a un peligro sin conocerlo, te golpea. Para pelear o desarmar, cada cubo es un dado (caras 1, 2, 2, 3, 3, 4). El Blob pide 6 y el Foso 5.</li>
      <li>Cofre: robás un tesoro secreto y elegís uno de los 3 a la vista. Para salir necesitás 3 Cofres, 3 Monstruos o 2 y 2. El primero que sale suma 4; el otro juega un último turno.</li>
      <li>Puntos: tesoros (hasta 4 boca arriba con su bonus, el resto 1 cada uno; la app elige los mejores), monstruos (2 por el 2.º, 6 por los 3), salir (4 o 2). Empate: gana el que salió primero.</li>
      <li>Mantené apretado un tesoro o un peligro para leerlo.</li>
    </ol>
  );
}

// ---------- construir ----------
type Tool = Feat | 'erase';
function Build({ view, api }: P) {
  const d = view.draft;
  const [tool, setTool] = useState<Tool>('start');
  if (!d) return <section className="lr-sec"><p className="lr-note">Mirás cómo arman los laberintos.</p></section>;
  const c = d.check;
  const left = (f: Feat) => FEAT_COUNT[f] - d.feat.filter((x) => x === f).length;
  const cells: GridCell[] = d.feat.map((f, i) => ({ f, bad: c.unreachable.includes(i) || c.peril.includes(i) }));
  const onCell = (i: number) => {
    if (d.ready) return;
    if (tool === 'erase' || d.feat[i] === tool) { if (d.feat[i]) api.send({ t: 'put', cell: i, f: null }); return; }
    if (left(tool) <= 0) { const j = d.feat.indexOf(tool); if (j >= 0) api.send({ t: 'put', cell: j, f: null }); }
    api.send({ t: 'put', cell: i, f: tool });
    fx.vib(8);
  };
  const onEdge = (e: number) => { if (d.ready) return; api.send({ t: 'wall', e, on: !d.walls.includes(e) }); fx.vib(8); };
  const other = view.players.find((p) => p.id !== api.me);
  const miss = Object.entries(c.missing).map(([f, n]) => `${n} ${FEAT_LABEL[f as Feat]}${n! > 1 ? (f === 'blob' ? 's' : 's') : ''}`);
  return (
    <>
      <section className="lr-sec">
        <h3 className="lr-sh">Tu laberinto <small>{d.ready ? 'listo: esperá al otro' : 'secreto: el otro no lo ve'}</small></h3>
        {!d.ready && (
          <div className="lr-tray" role="toolbar" aria-label="Piezas">
            {(Object.keys(FEAT_COUNT) as Feat[]).map((f) => (
              <button key={f} type="button" className={`lr-tool ${tool === f ? 'on' : ''} ${left(f) <= 0 ? 'done' : ''}`} onClick={() => setTool(f)}>
                <img src={img.tok(FEAT_TOK[f])} alt="" /><span>{FEAT_LABEL[f]}</span><b>{left(f)}</b>
              </button>
            ))}
            <button type="button" className={`lr-tool ${tool === 'erase' ? 'on' : ''}`} onClick={() => setTool('erase')}><span className="lr-x">✕</span><span>Sacar</span></button>
          </div>
        )}
        <Grid cells={cells} walls={d.walls} onCell={onCell} onEdge={d.ready ? undefined : onEdge} edit={!d.ready} label="Tu laberinto" />
        {!d.ready && <p className="lr-hint">Tocá una casilla para poner la pieza elegida. Tocá entre dos casillas para poner o sacar una pared.</p>}
        <ul className="lr-checks">
          <li className={c.walls >= WALLS_MIN ? 'ok' : ''}>Paredes: <b>{c.walls}</b> de {WALLS_MAX} (mínimo {WALLS_MIN})</li>
          <li className={miss.length ? '' : 'ok'}>{miss.length ? `Faltan: ${miss.join(', ')}` : 'Están todas las piezas'}</li>
          <li className={c.unreachable.length ? 'bad' : 'ok'}>{c.unreachable.length ? `${c.unreachable.length === 1 ? 'Una casilla queda encerrada' : `${c.unreachable.length} casillas quedan encerradas`} (en rojo)` : 'Se llega a todo desde el Inicio'}</li>
          <li className={c.peril.length ? 'bad' : 'ok'}>{c.peril.length ? `Regla del peligro: a ${c.peril.map(cellName).join(', ')} solo se llega pasando por 2 Trampas o 2 Monstruos` : 'Regla del peligro: bien'}</li>
        </ul>
        <div className="lr-row">
          {d.ready
            ? <button type="button" className="btn ghost" disabled={!!view.ask} onClick={() => api.send({ t: 'ready', on: false })}>Volver a editar</button>
            : <>
              <button type="button" className="btn ghost" onClick={() => api.send({ t: 'random' })}>Al azar</button>
              <button type="button" className="btn ghost" onClick={() => api.send({ t: 'clear' })}>Vaciar</button>
              <button type="button" className="btn" disabled={!c.ok} onClick={() => { api.send({ t: 'ready', on: true }); fx.vib(20); }}>Listo</button>
            </>}
        </div>
      </section>
      {other && <section className="lr-sec"><p className="lr-who"><Ficha look={api.look(other.id)} s={24} />{api.name(other.id)} {other.ready ? 'ya tiene su laberinto listo.' : 'está armando el suyo.'}</p></section>}
    </>
  );
}

function FirstPanel({ view, api }: P) {
  const o = view.seats.find((p) => p !== api.me)!;
  return (
    <div className="lr-panel">
      <h2 className="lr-ft">Terminaste primero</h2>
      <p>Elegí quién explora primero.</p>
      <div className="lr-col">
        <button type="button" className="btn" onClick={() => send(api, view, { t: 'first', who: api.me })}>Exploro yo primero</button>
        <button type="button" className="btn blue" onClick={() => send(api, view, { t: 'first', who: o })}>Primero {api.name(o)}</button>
      </div>
    </div>
  );
}

// ---------- explorar ----------
function Dock({ view, api, pick, setPick }: P & { pick: Pick2; setPick: (p: Pick2) => void }) {
  if (view.cur !== api.me || view.ask) return null;
  const me = view.players.find((p) => p.id === api.me)!;
  const can = view.can;
  const fresh = me.cubes.fresh;
  const mode = view.mode;
  if (mode?.k === 'hustle') return (
    <div className="lr-dock"><p>Corriendo: tocá una casilla vecina (quedan {mode.left}).</p><div className="lr-row"><button type="button" className="btn ghost" onClick={() => send(api, view, { t: 'stop' })}>Parar</button></div></div>
  );
  if (mode) return null;
  if (pick?.k === 'back') return <div className="lr-dock"><p>Tocá la casilla adonde retrocedés.</p><div className="lr-row"><button type="button" className="btn ghost" onClick={() => setPick(null)}>Cancelar</button></div></div>;
  if (pick?.k === 'orb') return <div className="lr-dock"><p>Orbe etéreo: tocá una casilla Desconocida.</p><div className="lr-row"><button type="button" className="btn ghost" onClick={() => setPick(null)}>Cancelar</button></div></div>;
  const here = view.maps[api.me][me.pos ?? 0];
  const haz = can.fight;
  const orbs = view.hand.filter((id) => TREASURE_BY_ID[id].power);
  return (
    <div className="lr-dock">
      <p>{haz ? `Estás en ${here.f === 'blob' ? 'un Blob' : 'un Foso'}: peleá, salí o terminá el turno.` : 'Tocá una casilla vecina para avanzar o espiar.'}</p>
      <div className="lr-row">
        {haz && <button type="button" className="btn" onClick={() => setPick({ k: 'fight' })}>{here.f === 'blob' ? 'Pelear' : 'Desarmar'}</button>}
        {can.open && <button type="button" className="btn" onClick={() => send(api, view, { t: 'open' })}>Abrir el Cofre</button>}
        {can.exit && <button type="button" className="btn" onClick={() => send(api, view, { t: 'exit' })}>Salir del laberinto</button>}
        <button type="button" className="btn ghost" disabled={!payOptions(fresh, COSTS.hustle).length} onClick={() => setPick({ k: 'hustle' })}>Correr</button>
        {view.back.length > 0 && <button type="button" className="btn ghost" disabled={!fresh.y} onClick={() => setPick({ k: 'back' })}>Retroceder</button>}
        {orbs.map((id) => (
          <button key={id} type="button" className="btn ghost" disabled={!fresh.g || haz} onClick={() => (TREASURE_BY_ID[id].power === 'learn' ? setPick({ k: 'orb' }) : send(api, view, { t: 'orb', id }))}>{TREASURE_BY_ID[id].name}</button>
        ))}
        <button type="button" className="btn ghost" disabled={!total(fresh)} onClick={() => setPick({ k: 'conserve' })}>Guardar y terminar</button>
        <button type="button" className="btn ghost" onClick={() => send(api, view, { t: 'end' })}>Terminar turno</button>
      </div>
    </div>
  );
}

function Explore({ view, api, pick, setPick }: P & { pick: Pick2; setPick: (p: Pick2) => void }) {
  const o = view.seats.find((p) => p !== api.me);
  const meP = view.players.find((p) => p.id === api.me);
  const oP = view.players.find((p) => p.id === o);
  const map = meP ? view.maps[api.me] : null;
  const myTurn = view.cur === api.me && !view.ask;
  let hot: Set<number> | undefined;
  let onCell: ((i: number) => void) | undefined;
  if (myTurn && map) {
    if (view.mode?.k === 'hustle') { hot = new Set(view.nbrs); onCell = (i) => { fx.vib(10); send(api, view, { t: 'step', cell: i }); }; }
    else if (pick?.k === 'back') { const m = new Map(view.back); hot = new Set(m.keys()); onCell = (i) => { send(api, view, { t: 'back', path: m.get(i)!, pay: { w: 0, y: 1, g: 0 } }); setPick(null); }; }
    else if (pick?.k === 'orb') { hot = new Set(map.map((c, i) => (c.k ? -1 : i)).filter((i) => i >= 0)); onCell = (i) => { const id = view.hand.find((x) => TREASURE_BY_ID[x].power === 'learn')!; send(api, view, { t: 'orb', id, cell: i }); setPick(null); }; }
    else if (!view.mode && view.can.move) { hot = new Set(view.nbrs); onCell = (i) => setPick({ k: 'cell', cell: i }); }
  }
  return (
    <>
      {meP && map && (
        <section className="lr-sec">
          <h3 className="lr-sh">Tu mapa <small>el laberinto de {o ? api.name(o) : 'tu rival'}</small></h3>
          <Grid cells={mapCells(map)} walls={knownWalls(map)} hot={hot} onCell={onCell} label="Tu mapa"
            pawns={meP.pos !== null ? [{ cell: meP.pos, tok: pawnTok(view, api.me), key: 'me' }] : []} />
          <Deeds pl={meP} />
          <CubesBoard view={view} api={api} pl={meP} />
        </section>
      )}
      {meP && (
        <section className="lr-sec">
          <h3 className="lr-sh">Tus tesoros <small>secretos · mantené apretado para leer</small></h3>
          {view.hand.length ? <div className="lr-trs">{view.hand.map((id) => <Treasure key={id} id={id} small />)}</div> : <p className="lr-note">Todavía ninguno. Abrí Cofres para conseguirlos.</p>}
          {view.score && <ScoreNow view={view} />}
        </section>
      )}
      <section className="lr-sec">
        <h3 className="lr-sh">Tesoros a la vista <small>quedan {view.deck} en el mazo</small></h3>
        <div className="lr-trs">{view.display.map((id) => <Treasure key={id} id={id} small />)}</div>
      </section>
      {view.mine && oP && o && (
        <section className="lr-sec">
          <h3 className="lr-sh">Tu laberinto <small>lo explora {api.name(o)}; lo que todavía no vio, oscuro</small></h3>
          <Grid cells={view.mine.feat.map((f, i) => ({ f: view.mine!.gone[i] ? null : f, dim: !view.maps[o][i].k, dmg: f === 'blob' && !view.mine!.gone[i] && view.maps[o][i].k ? view.mine!.dmg[i] ?? HAZ.blob.target : null, loc: false, ring: view.maps[o][i].loc }))}
            walls={view.mine.walls} label="Tu laberinto" pawns={oP.pos !== null ? [{ cell: oP.pos, tok: pawnTok(view, o), key: 'o' }] : []} />
          <p className="lr-who"><Ficha look={api.look(o)} s={22} /> <Deeds pl={oP} inline />{oP.hand ? ` · ${oP.hand} ${oP.hand === 1 ? 'tesoro' : 'tesoros'}` : ''}</p>
          <p className="lr-who lr-small">Cubos de {api.name(o)}: frescos {poolText(oP.cubes.fresh)} · guardados {poolText(oP.cubes.cons)} · cansados {poolText(oP.cubes.fat)}</p>
        </section>
      )}
    </>
  );
}

function Deeds({ pl, inline }: { pl: View['players'][number]; inline?: boolean }) {
  const t = <><b>{pl.chests}</b> Cofres · <b>{pl.monsters}</b> Monstruos · <b>{pl.traps}</b> Trampas{pl.exited ? ` · salió ${pl.exited === 1 ? 'primero' : 'segundo'}` : ''}</>;
  if (inline) return <span>{t}</span>;
  return <p className={`lr-deeds ${canLeave(pl.chests, pl.monsters) ? 'go' : ''}`}>{t}{canLeave(pl.chests, pl.monsters) && !pl.exited ? ' · ya podés salir' : ' · para salir: 3 Cofres, 3 Monstruos o 2 y 2'}</p>;
}

function CubesBoard({ view, api, pl }: P & { pl: View['players'][number] }) {
  const c = pl.cubes;
  const mine = view.cur === api.me && !view.ask && !view.mode;
  const row = (t: string, p: Pool, cls: string, extra?: ReactNode) => (
    <div className={`lr-bin ${cls}`}><span>{t}</span><Cubes p={p} />{!total(p) && <em>—</em>}{extra}</div>
  );
  const cons = COLS.flatMap((k) => Array.from({ length: c.cons[k] }, () => k));
  return (
    <div className="lr-bins">
      {row('Frescos', c.fresh, 'fresh')}
      <div className="lr-bin cons">
        <span>Guardados</span>
        <span className="lr-cubes">
          {[0, 1, 2].map((k) => cons[k]
            ? <button key={k} type="button" className="lr-slotb" disabled={!mine} onClick={() => send(api, view, { t: 'thaw', c: cons[k] })} aria-label={`Usar el cubo ${COL_NAME[cons[k]][0]} guardado`}><Cube c={cons[k]} /></button>
            : <i key={k} className="lr-emptyslot" />)}
        </span>
        {mine && cons.length > 0 && <small>tocá uno para pasarlo a Frescos</small>}
      </div>
      {row('Gastados', c.spent, 'spent')}
      {row('Cansados', c.fat, 'fat')}
    </div>
  );
}

function ScoreNow({ view }: { view: View }) {
  const s = view.score!;
  return (
    <p className="lr-score">Si terminara ahora: <b>{s.total}</b> {s.total === 1 ? 'punto' : 'puntos'}
      <small> · tesoros {s.treasures} · monstruos {s.monsters}{s.exit ? ` · salida ${s.exit}` : ''}{s.up.length ? ` · boca arriba: ${s.up.map((id) => TREASURE_BY_ID[id].name).join(', ')}` : ''}</small></p>
  );
}

/** Las formas de pagar, como botones con los cubos. Si hay una sola, un botón. */
function PayButtons({ view, api, costs, act, label, onDone }: P & { costs: Cost[]; act: (p: Pool) => Send; label: string; onDone?: () => void }) {
  const me = view.players.find((p) => p.id === api.me)!;
  const opts = payOptions(me.cubes.fresh, costs).sort((a, b) => total(a) - total(b) || b.w - a.w || a.y - b.y);
  if (!opts.length) return <button type="button" className="btn ghost" disabled>{label}: no te alcanzan los cubos</button>;
  const go = (o: Pool) => { send(api, view, act(o)); fx.vib(10); onDone?.(); };
  const [first, ...rest] = opts;
  return (
    <div className="lr-pays">
      <button type="button" className="btn" onClick={() => go(first)}>{label}<span className="lr-paywith"> con <Cubes p={first} s={15} /></span></button>
      {rest.length > 0 && (
        <div className="lr-alts"><span>o pagá con</span>
          {rest.map((o, k) => <button key={k} type="button" className="lr-alt" onClick={() => go(o)} aria-label={`${label} con ${poolText(o)}`}><Cubes p={o} s={15} /></button>)}
        </div>
      )}
    </div>
  );
}

function CellPanel({ view, api, cell, onDone }: P & { cell: number; onDone: () => void }) {
  const me = view.players.find((p) => p.id === api.me)!;
  const map = view.maps[api.me];
  const d = dirTo(me.pos!, cell) as Dir;
  const c = map[cell];
  return (
    <div className="lr-panel">
      <h2 className="lr-ft">Hacia el {DIR_NAME[d]}: {cellName(cell)}</h2>
      <p>{c.k ? (c.f && !c.gone ? `Ya la conocés: hay ${FEAT_LABEL[c.f].toLowerCase()}.` : 'Ya la conocés: está vacía.') : c.loc && c.f ? `No la conocés, pero sabés que hay ${FEAT_LABEL[c.f].toLowerCase()}.` : 'No la conocés.'}</p>
      <h4>Avanzar <small>1 cubo cualquiera</small></h4>
      <PayButtons view={view} api={api} costs={COSTS.creep} act={(pay) => ({ t: 'creep', cell, pay })} label="Avanzar" onDone={onDone} />
      {!c.k && <>
        <h4>Espiar <small>2 cubos o el verde: la conocés sin entrar, y después elegís si entrás gratis</small></h4>
        <PayButtons view={view} api={api} costs={COSTS.peer} act={(pay) => ({ t: 'peer', cell, pay })} label="Espiar" onDone={onDone} />
      </>}
    </div>
  );
}

function PayPanel({ view, api, title, sub, costs, act, onDone }: P & { title: string; sub: string; costs: Cost[]; act: (p: Pool) => Send; onDone: () => void }) {
  return <div className="lr-panel"><h2 className="lr-ft">{title}</h2><p>{sub}</p><PayButtons view={view} api={api} costs={costs} act={act} label={title} onDone={onDone} /></div>;
}

function PeerPanel({ view, api }: P) {
  const m = view.mode as { k: 'peer'; cell: number; must: boolean };
  const c = view.maps[api.me][m.cell];
  return (
    <div className="lr-panel">
      <h2 className="lr-ft">Espiaste {cellName(m.cell)}</h2>
      <div className="lr-peek">{c.f && !c.gone ? <img src={img.tok(FEAT_TOK[c.f])} alt="" /> : <span className="lr-empty">vacía</span>}</div>
      <p>{c.f && !c.gone ? `Hay ${FEAT_LABEL[c.f].toLowerCase()}.` : 'No hay nada.'} {m.must ? 'Como salís de un peligro, tenés que entrar.' : 'Podés entrar gratis o quedarte.'}{c.f === 'blob' || c.f === 'pit' ? ' Si entrás, no te golpea, pero tenés que pelear o desarmar ya.' : ''}</p>
      <div className="lr-col">
        <button type="button" className="btn" onClick={() => send(api, view, { t: 'peerIn' })}>Entrar</button>
        {!m.must && <button type="button" className="btn ghost" onClick={() => send(api, view, { t: 'peerStay' })}>Quedarme</button>}
      </div>
    </div>
  );
}

function FightPanel({ view, api, must, onDone }: P & { must?: boolean; onDone?: () => void }) {
  const me = view.players.find((p) => p.id === api.me)!;
  const here = view.maps[api.me][me.pos!];
  const k = here.f as 'blob' | 'pit';
  const target = k === 'blob' ? here.dmg ?? HAZ.blob.target : HAZ.pit.target;
  const avail = COLS.flatMap((c) => Array.from({ length: me.cubes.fresh[c] }, () => c));
  const [sel, setSel] = useState<number[]>(() => avail.map((_, i) => i).slice(0, 3));
  const pool = poolFrom(sel.map((i) => avail[i]));
  const n = total(pool);
  return (
    <div className="lr-panel">
      <div className="lr-fighthead">
        <Peek info={<HazInfo k={k} />} label={HAZ[k].name} className="lr-hazcard"><img src={img.card(k === 'blob' ? 'blobcard' : 'pitcard')} alt="" draggable={false} /></Peek>
        <div>
          <h2 className="lr-ft">{k === 'blob' ? 'Pelear con el Blob' : 'Desarmar el Foso'}</h2>
          <p>Necesitás sumar <b className="lr-target">{target}</b>. Cada cubo es un dado (caras 1, 2, 2, 3, 3, 4).</p>
        </div>
      </div>
      <p className="lr-small">Tocá los cubos para elegir cuántos dados tirás.</p>
      <div className="lr-pickcubes">
        {avail.map((c, i) => (
          <button key={i} type="button" className={`lr-cubebtn ${sel.includes(i) ? 'on' : ''}`} onClick={() => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}><Cube c={c} s={26} /></button>
        ))}
        {!avail.length && <p className="lr-note">No te quedan cubos frescos: tirar 0 dados es fallar.</p>}
      </div>
      <div className="lr-col">
        <button type="button" className="btn" onClick={() => { send(api, view, { t: 'fight', pay: pool }); fx.vib(20); onDone?.(); }}>{n ? `Tirar ${n} ${n === 1 ? 'dado' : 'dados'}` : 'Tirar 0 dados (fallás)'}</button>
        {must && <p className="lr-small">Entraste sabiendo qué había: tenés que {k === 'blob' ? 'pelear' : 'desarmarlo'} ya.</p>}
      </div>
    </div>
  );
}

function ConservePanel({ view, api, onDone }: P & { onDone: () => void }) {
  const me = view.players.find((p) => p.id === api.me)!;
  const room = 3 - total(me.cubes.cons);
  const avail = COLS.flatMap((c) => Array.from({ length: me.cubes.fresh[c] }, () => c));
  const [sel, setSel] = useState<number[]>([]);
  const pool = poolFrom(sel.map((i) => avail[i]));
  return (
    <div className="lr-panel">
      <h2 className="lr-ft">Guardar y terminar</h2>
      <p>Elegí hasta {room} {room === 1 ? 'cubo fresco' : 'cubos frescos'}: quedan guardados para tu próximo turno y se pueden usar dos veces.</p>
      <div className="lr-pickcubes">
        {avail.map((c, i) => (
          <button key={i} type="button" className={`lr-cubebtn ${sel.includes(i) ? 'on' : ''}`} disabled={!sel.includes(i) && sel.length >= room} onClick={() => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}><Cube c={c} s={26} /></button>
        ))}
      </div>
      <div className="lr-col">
        <button type="button" className="btn" disabled={!sel.length} onClick={() => { send(api, view, { t: 'conserve', pool }); onDone(); }}>Guardar {sel.length || ''} y terminar</button>
      </div>
    </div>
  );
}

const BIN_NAME = { fresh: 'fresco', cons: 'guardado', spent: 'gastado' } as const;
function FatiguePanel({ view, api }: P) {
  const a = view.ask as NonNullable<View['ask']> & { k: 'fatigue' };
  const opts = a.opts ?? [];
  const label = (ps: Pick[]) => ps.map((x) => `${COL_NAME[x.c][0]} ${BIN_NAME[x.b]}`).join(' y ');
  return (
    <div className="lr-panel">
      <h2 className="lr-ft">¡Te golpea!</h2>
      <p>{a.why[0].toUpperCase() + a.why.slice(1)} Elegí cuáles van a Cansados.</p>
      <div className="lr-col">
        {opts.map((o, k) => (
          <button key={k} type="button" className="btn ghost lr-fatopt" onClick={() => send(api, view, { t: 'fatigue', pick: o })}>
            <Cubes p={poolFrom(o.map((x) => x.c))} s={16} /> <span>{label(o)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function TakePanel({ view, api }: P) {
  return (
    <div className="lr-panel">
      <h2 className="lr-ft">Elegí un tesoro</h2>
      <p>Ya robaste uno secreto del mazo. Ahora elegí uno de los que están a la vista (mantené apretado para leer).</p>
      <div className="lr-trs big">{view.display.map((id) => <Treasure key={id} id={id} onTap={() => { send(api, view, { t: 'take', id }); fx.vib(15); }} />)}</div>
    </div>
  );
}

function LocatePanel({ view, api }: P) {
  const a = view.ask as NonNullable<View['ask']> & { k: 'locate' };
  const hot = new Set(a.cells ?? []);
  const m = view.mine!;
  return (
    <div className="lr-panel">
      <h2 className="lr-ft">Orbe de obsidiana</h2>
      <p>{api.name(a.for)} usó el Orbe. Elegí cuál de tus piezas que todavía no vio se le marca en el mapa (ve qué es, pero la casilla sigue Desconocida).</p>
      <Grid cells={m.feat.map((f, i) => ({ f: m.gone[i] ? null : f, dim: !hot.has(i) }))} walls={m.walls} hot={hot} onCell={(i) => send(api, view, { t: 'locate', cell: i })} label="Tu laberinto" />
    </div>
  );
}

// ---------- tiradas ----------
function useRollAviso(view: View, api: GameApi) {
  const seen = useRef(view.roll?.n ?? 0);
  useEffect(() => {
    const r = view.roll;
    if (!r || r.n <= seen.current) return;
    seen.current = r.n;
    if (r.who === api.me) fx.vib(r.ok ? [20, 40, 20] : 40);
    avisos.push(<RollShow r={r} api={api} />, 'dim', r.who === api.me ? {} : { auto: 3500 });
  }, [view.roll?.n]); // eslint-disable-line react-hooks/exhaustive-deps
}
function RollShow({ r, api }: { r: NonNullable<View['roll']>; api: GameApi }) {
  const who = r.who === api.me ? 'Tirás' : `Tira ${api.name(r.who)}`;
  return (
    <div className="lr-roll">
      <p className="lr-roll-h">{who} contra {r.what === 'blob' ? 'el Blob' : 'el Foso'}</p>
      <div className="lr-dice">{r.dice.length ? r.dice.map((d, k) => <span key={k} className="lr-die" style={{ '--i': k } as CSSProperties}>{d}</span>) : <span className="lr-empty">sin dados</span>}</div>
      <p className={`lr-roll-r ${r.ok ? 'ok' : 'bad'}`}><b>{r.sum}</b> contra {r.target}: {r.ok ? (r.what === 'blob' ? '¡derrotado!' : '¡desarmado!') : 'no alcanza'}</p>
    </div>
  );
}

// ---------- final ----------
function Final({ view, api }: P) {
  const f = view.final!;
  const top = f[0];
  const rev = view.reveal!;
  return (
    <div className="lr lr-final">
      <GameHeader eyebrow="Fin de la partida" title={top.pid === api.me ? '¡Ganaste!' : `Gana ${api.name(top.pid)}`} />
      <ol className="lr-final-l">
        {f.map((l, i) => {
          const o = view.seats.find((p) => p !== l.pid)!;
          return (
            <li key={l.pid} style={{ '--i': i } as CSSProperties}>
              <div className="lr-final-h"><Ficha look={api.look(l.pid)} s={34} /><b>{api.name(l.pid)}</b><span className="lr-final-t"><Count value={l.total} /></span></div>
              <p className="lr-small">Tesoros {l.treasures} · monstruos {l.monsters} · salida {l.exit}{l.exited ? ` (salió ${l.exited === 1 ? 'primero' : 'segundo'})` : ' (no salió)'}</p>
              {l.up.length > 0 && <div className="lr-trs">{l.up.map((id) => <span key={id} className="lr-trs-u"><Treasure id={id} small /><b>{l.each[id]}</b></span>)}</div>}
              {l.down.length > 0 && <p className="lr-small">Boca abajo (1 cada uno): {l.down.map((id) => TREASURE_BY_ID[id].name).join(', ')}</p>}
              <h4>El laberinto de {api.name(o)}, como lo exploró</h4>
              <Grid cells={rev[o].lair.feat.map((x, k) => ({ f: x, dim: !view.maps[l.pid][k].k }))} walls={rev[o].lair.walls} label={`Laberinto de ${api.name(o)}`} />
            </li>
          );
        })}
      </ol>
      {f.length > 1 && f[0].total === f[1].total && <p className="lr-note">Empate en puntos: gana el que salió primero.</p>}
    </div>
  );
}

// ---------- sonido y vibración ----------
export function feedback(prev: View, v: View, api: GameApi) {
  if (v.ev.n === prev.ev.n) return;
  const k = v.ev.k;
  if (k === 'turn' && v.cur === api.me) fx.vib(30);
  else if (k === 'strike' && v.ev.who === api.me) fx.vib([40, 30, 40]);
  else if (k === 'done') fx.vib([30, 60, 30, 60, 80]);
  else if (k === 'built') fx.vib(20);
}
