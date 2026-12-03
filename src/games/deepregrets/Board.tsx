// La mesa: un celu o tablet en el medio que no juega. Muestra el Mar y el Puerto con el arte
// original, dónde está cada barco, los cardúmenes, los mazos y lo que cada uno tiene a la vista.
// Recibe la vista de alguien de afuera: nada secreto (ni manos ni remordimientos).
// Tiene dos formas: ordenada (todo en columnas) y libre (FreeTable: una mesa que se mueve y se acerca).
import { useState, type CSSProperties } from 'react';
import type { GameApi } from '../../core/types';
import { Ficha } from '../../components/ui';
import { CAPTAIN_NAME, DAYS, ITEM_BY_ID, MOUNTS } from './cards';
import { FishBack, FishCard, ItemCard } from './art';
import { img } from './img';
import type { PlayerView, View } from './logic';
import { Avisos } from './Screen';
import { FreeTable } from './FreeTable';
import './deepregrets.css';

type P = { view: View; api: GameApi };
const pct = (n: number) => `${n}%`;
const ROMAN = ['I', 'II', 'III'];

// Posiciones sobre los tableros, en % de su ancho y alto.
const SEA = { col: [12.5, 40, 67.5], row: [16.5, 44.3, 72.1], w: 26.2, h: 26.7 };
const PORT_DAY = { x: 55, w: 7.15, y: 0, h: 15 };
const FREE_KEY = 'dr-mesa-libre';

export function Board({ view, api }: P) {
  const [free, setFree] = useState(() => localStorage.getItem(FREE_KEY) === '1');
  const toggle = () => { const v = !free; setFree(v); localStorage.setItem(FREE_KEY, v ? '1' : '0'); };
  return (
    <div className={`drb ${free ? 'free' : ''}`}>
      <button type="button" className="btn ghost small drb-mode" onClick={toggle}>{free ? 'Mesa ordenada' : 'Mesa libre (prueba)'}</button>
      {free ? <FreeTable view={view} api={api} /> : (
        <>
          <div className="drb-boards">
            <SeaArt view={view} api={api} />
            <PortArt view={view} api={api} />
          </div>
          <div className="drb-players">
            {view.seats.map((id) => <Seat key={id} view={view} api={api} p={view.players.find((x) => x.id === id)!} />)}
          </div>
        </>
      )}
      <Avisos view={view} api={api} />
    </div>
  );
}

const at = (view: View, loc: 'sea' | 'port', depth?: number) => view.players.filter((p) => p.loc === loc && (depth === undefined || p.depth === depth));

/** El tablero del Mar con los cardúmenes, los barcos y los cementerios. */
export function SeaArt({ view, api }: P) {
  return (
    <div className="drb-sea">
      <img src={img.sea} alt="El Mar" draggable={false} />
      {view.sea.map((sh, s) => {
        const d = Math.floor(s / 3); const c = s % 3; const t = sh.top;
        const hooked = view.hook?.s === s;
        const box: CSSProperties = { left: pct(SEA.col[c] + 1.2), top: pct(SEA.row[d] + 0.8), width: pct(SEA.w - 2.4), height: pct(SEA.h - 1.6) };
        return (
          <div key={s} className={`drb-slot ${hooked ? 'hooked' : ''}`} style={box}>
            {t ? (t.up && t.id ? <span key={t.uid} className="dr-flip"><FishCard id={t.id} /></span> : <FishBack key={t.uid} depth={d + 1} size={t.size} />) : null}
            {sh.n > 0 && <span className="drb-n">{sh.n}</span>}
            {hooked && <span className="drb-hook"><Ficha look={api.look(view.hook!.p)} s={34} /></span>}
          </div>
        );
      })}
      {[1, 2, 3].map((d) => (
        <div key={d} className="drb-ships" style={{ top: pct(SEA.row[d - 1] + 2), height: pct(SEA.h - 4) }}>
          {at(view, 'sea', d).map((p) => <Boat key={p.id} p={p} api={api} cur={view.cur === p.id} />)}
        </div>
      ))}
      {view.grave.map((g, d) => g.length > 0 && (
        <span key={d} className="drb-grave" style={{ top: pct(SEA.row[d] + SEA.h / 2) }} title="Cementerio">{g.length}</span>
      ))}
      <span className="drb-dinks" title="Cachivaches">{view.decks.dink}</span>
    </div>
  );
}

/** El tablero del Puerto con el día, los barcos y los mazos. */
export function PortArt({ view, api }: P) {
  return (
    <div className="drb-port">
      <img src={img.port} alt="El Puerto" draggable={false} />
      <span className="drb-day" style={{ left: pct(PORT_DAY.x + PORT_DAY.w * (view.day - 1)), width: pct(PORT_DAY.w), top: pct(PORT_DAY.y), height: pct(PORT_DAY.h) }} title={DAYS[view.day - 1]} />
      <div className="drb-port-ships">{at(view, 'port').map((p) => <Boat key={p.id} p={p} api={api} cur={view.cur === p.id} />)}</div>
      <span className="drb-deck" style={{ left: '20%', top: '78%' }} title="Cañas">{view.decks.rod}</span>
      <span className="drb-deck" style={{ left: '48%', top: '78%' }} title="Reeles">{view.decks.reel}</span>
      <span className="drb-deck" style={{ left: '75%', top: '78%' }} title="Provisiones">{view.decks.supply}</span>
      <span className="drb-deck" style={{ left: '70%', top: '58%' }} title="Dados de equipo">{view.bag.teal + view.bag.green + view.bag.orange}</span>
      <span className="drb-deck" style={{ left: '96.5%', top: '35%' }} title="Remordimientos">{view.decks.regret}</span>
      <span className="drb-deck" style={{ left: '96.5%', top: '80%' }} title="Remordimientos descartados">{view.decks.regretDisc}</span>
    </div>
  );
}

function Boat({ p, api, cur }: { p: PlayerView; api: GameApi; cur: boolean }) {
  return <span className={`drb-boat ${cur ? 'cur' : ''} ${p.passed ? 'passed' : ''}`} title={api.name(p.id)}><Ficha look={api.look(p.id)} s={30} /></span>;
}

/** Lo que cada uno tiene a la vista: su pescador, plata, trofeos, caña y reel. */
function Seat({ view, api, p }: P & { p: PlayerView }) {
  const rod = p.items.find((c) => c.uid === p.rod);
  const reel = p.items.find((c) => c.uid === p.reel);
  return (
    <div className={`drb-seat ${view.cur === p.id ? 'cur' : ''} ${p.passed ? 'passed' : ''}`}>
      <div className="drb-seat-h">
        {p.capt && <img className="drb-capt" src={img.captain(p.capt)} alt={CAPTAIN_NAME(p.capt)} draggable={false} />}
        <Ficha look={api.look(p.id)} s={26} />
        <b>{api.name(p.id)}</b>
        <span className="drb-stat" title="Plata">{p.bucks}$</span>
        <span className="drb-stat reg" title="Remordimientos">{p.regrets}</span>
        <span className="drb-stat" title="Peces en la mano">✋{p.hand}</span>
        <span className="drb-where">{p.loc === 'port' ? 'Puerto' : `Mar ${ROMAN[p.depth - 1]}`}{p.passed ? ' · pasó' : ''}</span>
      </div>
      <div className="drb-seat-cards">
        {p.mounted.map((c, i) => <span key={i} className="drb-mount">{c ? <FishCard id={c.id} small /> : <i>×{MOUNTS[i]}</i>}</span>)}
        {rod && ITEM_BY_ID[rod.id] && <ItemCard id={rod.id} />}
        {reel && ITEM_BY_ID[reel.id] && <ItemCard id={reel.id} />}
        {p.shown.map((c) => <FishCard key={c.uid} id={c.id} small />)}
      </div>
    </div>
  );
}
