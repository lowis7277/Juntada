// Pantallas de El Pescador (corren en cada celu con la vista de ese jugador).
import { useEffect, useRef, useState } from 'react';
import { Fish, Hook, Lake } from '../../components/art';
import { HoldButton } from '../../components/Hold';
import { Count, Ficha, GameHeader } from '../../components/ui';
import type { GameApi, PlayerId } from '../../core/types';
import { fx } from '../../lib/fx';
import { plural, ranks } from '../../lib/util';
import type { Action, View } from './logic';

type P = { view: View; api: GameApi };
const who = (api: GameApi, id: PlayerId, vos = 'Vos') => (id === api.me ? vos : api.name(id));
const send = (api: GameApi, a: Action) => api.send(a);

export function Screen({ view, api }: P) {
  if (view.done) return <Final view={view} api={api} />;
  if (view.phase === 'reveal') return <Reveal view={view} api={api} />;
  // key = ronda: el estado local (pez elegido, pregunta abierta) arranca de cero en cada ronda.
  if (view.pesc === api.me) return <PescadorPlay key={view.ti} view={view} api={api} />;
  return <FishPlay key={view.ti} view={view} api={api} />;
}

function Top({ view, api, title }: P & { title?: string }) {
  const isP = view.pesc === api.me;
  return (
    <GameHeader
      eyebrow={`El Pescador · ronda ${Math.min(view.ti + 1, view.turns)} de ${view.turns}`}
      title={title ?? (isP ? 'Sos el pescador' : `Pesca ${api.name(view.pesc)}`)}
      right={<span className="pesc-badge" aria-label={`Pesca ${who(api, view.pesc, 'vos')}`}><Ficha look={api.look(view.pesc)} s={46} /><span className="pesc-hook"><Hook h={26} /></span></span>}
    />
  );
}

function Card({ view, withAnswer, pop }: { view: View; withAnswer?: boolean; pop?: boolean }) {
  return (
    <article className={`qcard ${pop ? 'pop' : ''}`}>
      <span className="cat">{view.cat}</span>
      <p className="q">{view.question}</p>
      {withAnswer && <div className="ans"><span>Respuesta correcta</span><b>{view.answer}</b></div>}
    </article>
  );
}

function Pot({ view }: { view: View }) {
  return (
    <div className="pot">
      <span>Botín</span>
      <span className="pf">{view.pot ? Array.from({ length: view.pot }, (_, i) => <span key={i} className="pop-in"><Fish color="blue" w={30} /></span>) : <span className="zero">Vacío por ahora</span>}</span>
      <b><Count value={view.pot} /></b>
    </div>
  );
}

function HostSkip({ view, api }: P) {
  if (!api.isHost || view.pesc === api.me) return null;
  return (
    <div className="actions">
      <button className="btn ghost small" onClick={() => { if (confirm('¿Saltear esta ronda? Nadie suma puntos.')) send(api, { t: 'skip', ti: view.ti }); }}>Saltear esta ronda</button>
      <p className="small">Por si el pescador se quedó sin conexión.</p>
    </div>
  );
}

function PescadorPlay({ view, api }: P) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [sel, setSel] = useState<PlayerId | null>(null);
  const [armed, setArmed] = useState(false);
  const armT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(armT.current), []);

  const selected = sel && !view.caught.includes(sel) ? sel : null;
  const stop = () => {
    if (!armed) { setArmed(true); setSel(null); clearTimeout(armT.current); armT.current = setTimeout(() => setArmed(false), 3000); return; }
    clearTimeout(armT.current); setArmed(false); send(api, { t: 'stop', ti: view.ti });
  };
  const fishIt = () => { if (!selected) return; setSel(null); send(api, { t: 'catch', x: selected, ti: view.ti }); };

  return (
    <>
      <Top view={view} api={api} />
      <div className="role-line"><Hook h={40} /><p><b>Sos el pescador.</b> {shown ? 'Leé la pregunta en voz alta y escuchá a cada pez en orden.' : 'Primero, sacá la pregunta del agua.'}</p></div>
      {shown ? <Card view={view} pop /> : (
        <HoldButton
          reveal={<><Card view={view} /><p className="ov-hint">Soltá cuando la tengas</p></>}
          onLong={() => { setOpen(true); fx.play('bubble'); fx.vib(15); }}
          onRelease={() => { if (open) setShown(true); }}
        >
          <Hook h={46} />
          <span className="hb-t">Mantené apretado<br />para sacar la pregunta</span>
        </HoldButton>
      )}
      <Pot view={view} />
      <h3 className="sec">¿A quién pescás?</h3>
      <div className="school">
        {view.speak.map((id, i) => {
          const c = view.caught.includes(id);
          return (
            <button key={id} className={`fishb ${c ? 'caught' : ''} ${selected === id ? 'sel' : ''}`} disabled={c || !shown} aria-pressed={selected === id}
              onClick={() => { setSel(selected === id ? null : id); setArmed(false); fx.vib(10); }}>
              <span className="num">{i + 1}</span>
              <span className="fficha"><Ficha look={api.look(id)} s={24} /></span>
              <Fish color={c ? 'blue' : 'gray'} w={74} />
              <span className="nm">{api.name(id)}</span>
              <span className="st">{c ? 'Era azul' : selected === id ? 'Elegido' : 'En el agua'}</span>
            </button>
          );
        })}
      </div>
      <div className="actions">
        <button className="btn red" disabled={!selected} onClick={fishIt}>{selected ? `Pescar a ${api.name(selected)}` : 'Tocá un pez para elegirlo'}</button>
        <button className={`btn gold ${armed ? 'armed' : ''}`} disabled={!shown} onClick={stop}>
          {armed ? 'Tocá de nuevo para plantarte' : view.pot ? `Plantarme y guardar ${view.pot}` : 'Plantarme con 0'}
        </button>
        <p className="small">Si te plantás, cada azul que sigue en el agua suma 1.</p>
      </div>
    </>
  );
}

function Secret({ view }: { view: View }) {
  const red = view.color === 'red';
  return (
    <div className={red ? 'is-red' : 'is-blue'}>
      <div className="ov-fish"><Fish color={red ? 'red' : 'blue'} w={180} /></div>
      <p className="eyebrow">{red ? 'Sos el' : 'Sos un'}</p>
      <h2 className="secret-t">{red ? 'Pez rojo' : 'Pez azul'}</h2>
      <p className="secret-d">{red ? 'Decí la respuesta correcta.' : 'Mentí: inventá una respuesta falsa pero creíble.'}</p>
      <div className="ans-card"><span>Respuesta correcta</span><b>{view.answer}</b><p className="q">{view.question}</p></div>
      <p className="ov-hint">Soltá para esconderlo</p>
    </div>
  );
}

function FishPlay({ view, api }: P) {
  return (
    <>
      <Top view={view} api={api} />
      <Card view={view} />
      <HoldButton reveal={<Secret view={view} />}>
        <Fish color="gray" w={64} className="hb-fish" />
        <span className="hb-t">Mantené apretado para ver<br />tu pez y la respuesta</span>
      </HoldButton>
      <p className="hint">Tapá la pantalla: que nadie vea de qué color sos.</p>
      <h3 className="sec">Responden en este orden</h3>
      <ol className="speak">
        {view.speak.map((id, i) => (
          <li key={id} className={`${id === api.me ? 'me' : ''} ${view.caught.includes(id) ? 'caught' : ''}`}><span className="n">{i + 1}</span><Ficha look={api.look(id)} s={22} />{who(api, id)}</li>
        ))}
      </ol>
      <Pot view={view} />
      <h3 className="sec">El cardumen</h3>
      <div className="school">
        {view.speak.map((id, i) => {
          const c = view.caught.includes(id);
          return (
            <div key={id} className={`fishb ${c ? 'caught' : ''} ${id === api.me ? 'me' : ''}`}>
              <span className="num">{i + 1}</span>
              <span className="fficha"><Ficha look={api.look(id)} s={22} /></span>
              <Fish color={c ? 'blue' : 'gray'} w={64} />
              <span className="nm">{who(api, id)}</span>
              <span className="st">{c ? 'Pescado: era azul' : 'En el agua'}</span>
            </div>
          );
        })}
      </div>
      <HostSkip view={view} api={api} />
    </>
  );
}

function Reveal({ view, api }: P) {
  const r = view.result!; const isP = view.pesc === api.me;
  const pn = who(api, view.pesc);
  const kept = r.d[view.pesc] ?? 0;
  const B = {
    red: ['¡Pescó al pez rojo!', `${pn} ${isP ? 'perdés' : 'pierde'} el botín de la ronda.`, 'bad'],
    stop: [isP ? 'Te plantaste' : 'Se plantó', kept ? `${pn} ${isP ? 'guardás' : 'guarda'} ${kept} ${plural(kept, 'punto')}.` : 'Sin botín esta vez.', 'good'],
    all: ['¡Pescó a todos los azules!', `${pn} ${isP ? 'te llevás' : 'se lleva'} ${kept} ${plural(kept, 'punto')}.`, 'good'],
    skip: ['Ronda salteada', 'Nadie suma puntos.', ''],
  }[r.type];
  const why = (id: PlayerId) => (id === view.pesc ? 'botín del pescador' : id === view.red ? 'el rojo, pescado' : 'azul que siguió en el agua');
  const ds = Object.keys(r.d).map((id) => ({ id, n: r.d[id] })).sort((a, b) => b.n - a.n);
  const table = view.players.map((id) => ({ id, score: view.scores[id] ?? 0 })).sort((a, b) => b.score - a.score);
  const canNext = isP || api.isHost;
  return (
    <>
      <Top view={view} api={api} title="Revelación" />
      <div className={`banner pop-in ${B[2]} ${r.type === 'red' ? 'shake' : ''}`}>{r.type === 'red' ? <Fish color="red" w={62} /> : <Hook h={46} />}<div><h2>{B[0]}</h2><p>{B[1]}</p></div></div>
      <Card view={view} withAnswer />
      <div className="redwas reveal-red"><span className="redfish"><Fish color="red" w={54} /></span><Ficha look={api.look(view.red!)} s={34} /><p>El pez rojo era <b>{who(api, view.red!, 'vos')}</b></p></div>
      {ds.length > 0 && (
        <>
          <h3 className="sec">Puntos de esta ronda</h3>
          <ul className="deltas stagger">{ds.map((x) => <li key={x.id}><span className="plus">+{x.n}</span><Ficha look={api.look(x.id)} s={26} /><b>{who(api, x.id)}</b><span className="why">{why(x.id)}</span></li>)}</ul>
        </>
      )}
      <h3 className="sec">Tabla</h3>
      <ul className="board stagger">{table.map((x) => <li key={x.id}><Ficha look={api.look(x.id)} s={26} /><span className="nm">{who(api, x.id)}</span><span className="sc"><Count value={x.score} /></span></li>)}</ul>
      <div className="actions">
        {canNext
          ? <button className="btn" onClick={() => send(api, { t: 'next', ti: view.ti })}>{view.ti + 1 >= view.turns ? 'Ver el resultado final' : 'Siguiente ronda'}</button>
          : <p className="wait">Esperando que {api.name(view.pesc)} pase de ronda…</p>}
      </div>
    </>
  );
}

function Final({ view, api }: P) {
  const res = view.final ?? []; const rk = ranks(res);
  const top = res[0]?.score ?? 0;
  const winners = res.filter((r) => r.score === top);
  const night = api.night ?? {};
  return (
    <>
      <div className="final">
        <div className="art"><Lake redX={120} /></div>
        {winners.length === 1 && <div className="final-ficha pop-in"><Ficha look={api.look(winners[0].id)} s={72} crown /></div>}
        <h2 className="pop-in">{winners.length > 1 ? '¡Empate!' : winners[0]?.id === api.me ? '¡Ganaste!' : `¡Ganó ${api.name(winners[0]?.id ?? '')}!`}</h2>
        <p>{winners.length > 1 ? `${winners.map((w) => who(api, w.id)).join(', ')} con ${top}. Desempaten en voz alta.` : `Con ${top} ${plural(top, 'punto')}.`}</p>
      </div>
      <ol className="rank stagger">
        {res.map((r, i) => (
          <li key={r.id} className={rk[i] === 1 ? 'first' : ''}>
            <span className="pos">{rk[i]}</span><Ficha look={api.look(r.id)} s={30} /><span className="nm">{who(api, r.id)}</span>
            {night[r.id] ? <span className="nb">+{night[r.id]} noche</span> : null}
            <span className="sc">{r.score}</span>
          </li>
        ))}
      </ol>
      <div className="actions">
        {api.isHost ? <button className="btn" onClick={api.backToRoom}>Volver a la sala</button> : <p className="wait">El anfitrión los lleva de vuelta a la sala.</p>}
      </div>
    </>
  );
}

/** Sonidos solo en el celu del pescador; vibraciones suaves para todos. Nada depende de un dato secreto. */
export function feedback(prev: View, v: View, api: GameApi) {
  if (!v.ev || (prev.ev && prev.ev.n === v.ev.n)) return;
  const e = v.ev; const isP = v.pesc === api.me;
  const reveal = () => fx.vib([20, 50, 20]);
  if (e.type === 'catch') {
    if (isP) { fx.play(e.color === 'red' ? 'red' : 'blue'); fx.vib(40); }
    if (e.x === api.me) fx.vib([90, 60, 90]);
    else if (e.end && !isP) reveal();
  } else if (e.type === 'stop') { if (isP) fx.play('coin'); reveal(); }
  else if (e.type === 'skip') reveal();
  // El comienzo de cada ronda y el final los anuncia la app (moment).
}
