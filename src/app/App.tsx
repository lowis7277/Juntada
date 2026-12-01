// Pantallas de la app: inicio, conectando, sala y juego, más la barra del modo prueba.
import { useRef, useState } from 'react';
import { Fish, Hook, Logo, Speaker } from '../components/art';
import type { GameDef, ViewMsg } from '../core/types';
import { versionLabel } from '../core/version';
import { GAME_LIST, GAMES } from '../games';
import { fx } from '../lib/fx';
import { plural } from '../lib/util';
import { app, useApp, type AppState } from './controller';

export function App() {
  const s = useApp();
  const v = app.current;
  let screen;
  if (s.screen === 'home') screen = <Home s={s} />;
  else if (s.update) screen = <Update s={s} />;
  else if (!v) screen = <Connecting s={s} />;
  else if (v.room.phase === 'game' && v.game && v.room.gameId) screen = <GameScreen v={v} s={s} />;
  else screen = <Room v={v} s={s} />;
  return (
    <>
      {s.role === 'debug' && s.screen === 'live' && <DebugBar s={s} />}
      <main className="wrap" onPointerDown={() => fx.unlock()}>{screen}</main>
      <div id="toast" className={s.toast ? 'on' : ''} role="status" aria-live="polite">{s.toast}</div>
    </>
  );
}

// ---------- inicio ----------
function Home({ s }: { s: AppState }) {
  const [code, setCode] = useState('');
  const [bots, setBots] = useState(5);
  const taps = useRef({ n: 0, t: 0 });
  const inv = app.invited;

  const needName = () => {
    if (s.name) return false;
    app.setError('Poné tu nombre primero.');
    document.getElementById('nm')?.focus();
    return true;
  };
  const join = (c: string) => {
    if (needName()) return;
    if (!/^[A-Z]{4}$/.test(c)) { app.setError('El código tiene 4 letras.'); return; }
    app.joinRoom(c);
  };
  const logoTap = () => {
    const now = Date.now();
    taps.current = { n: now - taps.current.t < 1500 ? taps.current.n + 1 : 1, t: now };
    if (taps.current.n >= 5) {
      taps.current.n = 0;
      app.setDebugOn(!s.debugOn);
      app.toast(!s.debugOn ? 'Modo prueba activado' : 'Modo prueba desactivado');
    }
  };

  return (
    <>
      <header className="hero">
        <button className="logo" onClick={logoTap} aria-label="Juntada"><Logo s={72} /></button>
        <div><h1>Juntada</h1><p className="sub">Juegos para jugar en persona, cada uno desde su celu.</p></div>
      </header>
      <label className="lbl" htmlFor="nm">Tu nombre</label>
      <input id="nm" className="inp" maxLength={16} autoComplete="nickname" placeholder="Cómo te van a ver" value={s.name} onChange={(e) => app.setName(e.target.value)} />
      {inv.length === 4 && (
        <section className="panel invite">
          <p>Te invitaron a la sala <span className="code-inline">{inv}</span></p>
          <button className="btn" onClick={() => join(inv)}>Entrar a la sala</button>
        </section>
      )}
      <div className="stack"><button className={`btn ${inv.length === 4 ? 'ghost' : ''}`} onClick={() => { if (!needName()) app.createRoom(); }}>Crear sala</button></div>
      <label className="lbl" htmlFor="cd">¿Te pasaron un código?</label>
      <form className="row" style={{ marginTop: 0 }} onSubmit={(e) => { e.preventDefault(); join(code); }}>
        <input id="cd" className="inp code-inp" maxLength={4} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABCD"
          value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))} />
        <button className="btn ghost" type="submit">Unirme</button>
      </form>
      <p className="err" role="alert">{s.err}</p>
      {s.debugOn && (
        <section className="panel debug">
          <p className="eyebrow">Modo prueba</p>
          <p className="sub" style={{ margin: '6px 0 10px' }}>Una sala falsa en este celu, con botones para ver la pantalla de cada jugador.</p>
          <div className="row">
            <select aria-label="Cantidad de jugadores" value={bots} onChange={(e) => setBots(Number(e.target.value))}>
              {[2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n} jugadores</option>)}
            </select>
            <button className="btn gold" onClick={() => app.startDebug(bots)}>Probar</button>
          </div>
          <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => app.setDebugOn(false)}>Desactivar modo prueba</button>
        </section>
      )}
      <details className="how">
        <summary>¿Cómo funciona?</summary>
        <ol>
          <li>Uno crea la sala y les pasa el código, o el link por WhatsApp.</li>
          <li>Los demás entran desde su celu. Conviene estar todos en el mismo WiFi.</li>
          <li>El anfitrión elige un juego. Al terminar vuelven a la sala y eligen otro.</li>
          <li>Cada juego reparte puntos de la noche: 3 al primero, 2 al segundo y 1 al tercero.</li>
        </ol>
      </details>
      {s.canInstall
        ? <div className="stack"><button className="btn ghost small" onClick={() => app.install()}>Instalar la app en este celu</button></div>
        : <p className="install">Tip: desde el menú del navegador, "Agregar a pantalla de inicio" la deja como una app.</p>}
      <p className="version">Versión {versionLabel()}</p>
    </>
  );
}

function Connecting({ s }: { s: AppState }) {
  const msg = {
    connecting: 'Conectando…',
    reconnecting: 'Se cortó la conexión. Reconectando…',
    nohost: `Buscando la sala ${s.code}… Si tarda, revisá el código o que el anfitrión tenga la app abierta.`,
    taken: 'Conectando…',
    error: 'No se pudo conectar. Revisá que tengas internet.',
    online: 'Entrando…',
    '': 'Conectando…',
  }[s.status];
  return (
    <>
      <div className="topbar"><span className="pill">Sala {s.code}</span></div>
      <section className="panel" style={{ textAlign: 'center', padding: '28px 16px' }}>
        <Fish color="gray" w={90} className="hb-fish" />
        <p style={{ fontWeight: 800, marginTop: 10 }}>{msg}</p>
      </section>
      <div className="stack"><button className="btn ghost" onClick={() => app.stopAll()}>Cancelar</button></div>
    </>
  );
}

// ---------- versiones distintas ----------
function Update({ s }: { s: AppState }) {
  const u = s.update!;
  const mine = u.kind === 'me';
  return (
    <>
      <div className="topbar"><span className="pill">Sala {u.code}</span></div>
      <section className="panel" style={{ textAlign: 'center', padding: '24px 16px' }}>
        <Fish color={mine ? 'gold' : 'gray'} w={90} className="hb-fish" />
        <h2 style={{ marginTop: 10 }}>{mine ? 'Hay una versión nueva' : 'El anfitrión tiene una versión vieja'}</h2>
        <p className="sub" style={{ marginTop: 8 }}>
          {mine
            ? 'Tu app está desactualizada y no se entiende con la del anfitrión. Actualizala y volvés a la sala solo.'
            : 'Pedile que recargue la app en su celu: la partida no se pierde. Después tocá "Reintentar".'}
        </p>
      </section>
      <div className="stack">
        {mine
          ? <button className="btn gold" onClick={() => app.reload()}>Actualizar</button>
          : <button className="btn" onClick={() => app.joinRoom(u.code)}>Reintentar</button>}
        <button className="btn ghost" onClick={() => app.stopAll()}>Salir</button>
      </div>
    </>
  );
}

// ---------- barra superior ----------
function Topbar({ v, s, inGame }: { v: ViewMsg; s: AppState; inGame: boolean }) {
  const isHost = v.me === v.room.hostId;
  const warn = (s.role === 'client' || s.role === 'host') && s.status && s.status !== 'online';
  return (
    <div className="topbar">
      <span className="pill">{v.room.debug ? 'Prueba' : `Sala ${v.room.code}`}</span>
      {warn && <span className="pill warn">{s.role === 'client' ? 'Reconectando…' : 'Conectando…'}</span>}
      <span className="grow" />
      {inGame && isHost && (
        <button className="btn ghost small" style={{ width: 'auto' }}
          onClick={() => { if (confirm('¿Terminar el juego ahora? No se reparten puntos de la noche.')) app.send({ t: 'hub', a: 'end' }); }}>Terminar</button>
      )}
      <button className="iconbtn" onClick={() => app.toggleMute()} aria-label={s.muted ? 'Activar sonido' : 'Silenciar'}><Speaker muted={s.muted} /></button>
    </div>
  );
}

/** Para el anfitrión: alguien llegó con una versión más nueva y no pudo entrar. */
function HostOutdated({ s, v }: { s: AppState; v: ViewMsg }) {
  if (!s.hostOutdated || v.me !== v.room.hostId) return null;
  return (
    <div className="note update">
      <p><b>Hay una versión nueva de Juntada.</b> Alguien no pudo entrar porque tu app está desactualizada. Recargala: la partida no se pierde.</p>
      <button className="btn gold small" onClick={() => app.reload()}>Recargar</button>
    </div>
  );
}

// ---------- sala ----------
function Room({ v, s }: { v: ViewMsg; s: AppState }) {
  const r = v.room; const isHost = v.me === r.hostId;
  const online = r.players.filter((p) => p.online);
  const playing = r.phase === 'game';
  const anyNight = r.players.some((p) => r.night[p.id]);
  const sorted = r.players.slice().sort((a, b) => (r.night[b.id] ?? 0) - (r.night[a.id] ?? 0));
  const link = app.inviteLink(r.code);
  const copy = () => {
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject(new Error('sin portapapeles')))
      .then(() => app.toast('Link copiado'), () => app.toast(link, 5000));
  };

  return (
    <>
      <Topbar v={v} s={s} inGame={false} />
      <HostOutdated s={s} v={v} />
      {playing && (
        <section className="panel">
          <h2>Hay una partida en curso</h2>
          <p className="sub" style={{ marginTop: 6 }}>Están jugando {GAMES[r.gameId ?? '']?.name ?? ''}. Entrás en la próxima.</p>
        </section>
      )}
      {!r.debug && (
        <section className="panel code-panel">
          <p className="eyebrow">Código de la sala</p>
          <div className="code">{r.code}</div>
          <div className="row">
            <a className="btn wa small" href={`https://wa.me/?text=${encodeURIComponent('¡Sumate a la juntada! Entrá acá: ' + link)}`} target="_blank" rel="noopener">Invitar por WhatsApp</a>
            <button className="btn ghost small" onClick={copy}>Copiar link</button>
          </div>
        </section>
      )}
      {isHost && !r.debug && <p className="note">Sos el anfitrión: la partida vive en tu celu. Dejá la app abierta. Si bloqueás la pantalla o cambiás de app, los demás se desconectan hasta que vuelvas.</p>}
      <section className="panel">
        <h3>En la sala <span className="count">{online.length} {plural(online.length, 'conectado')}</span></h3>
        {anyNight && <p className="sub" style={{ fontSize: 14, marginTop: 2 }}>Con el puntaje de la noche</p>}
        <ul className="plist">
          {sorted.map((p) => (
            <li key={p.id} className={p.online ? '' : 'off'}>
              <span className={`dot ${p.online ? '' : 'off'}`} />
              <span className="nm">
                {p.name}
                {p.id === v.me && <span className="tag"> vos</span>}
                {p.id === r.hostId && <span className="tag"> anfitrión</span>}
                {!p.online && <span className="tag"> desconectado</span>}
              </span>
              {anyNight && <span className="np">{r.night[p.id] ?? 0}</span>}
              {isHost && !playing && p.id !== r.hostId && !r.debug && (
                <button className="iconbtn kick" aria-label={`Sacar a ${p.name}`}
                  onClick={() => { if (confirm(`¿Sacar a ${p.name} de la sala?`)) app.send({ t: 'hub', a: 'kick', id: p.id }); }}>×</button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <LastResults v={v} />
      {!playing && (
        <>
          <h3 className="sec">Juegos</h3>
          {GAME_LIST.map((G) => <GameCard key={G.id} G={G} isHost={isHost} n={online.length} />)}
        </>
      )}
      <div className="stack">
        <button className="btn ghost" onClick={() => app.leave()}>{isHost ? (r.debug ? 'Salir del modo prueba' : 'Cerrar la sala') : 'Salir de la sala'}</button>
      </div>
    </>
  );
}

function GameCard({ G, isHost, n }: { G: GameDef; isHost: boolean; n: number }) {
  let why = '';
  if (n < G.min) why = `Faltan ${G.min - n} ${plural(G.min - n, 'jugador', 'jugadores')} conectados.`;
  else if (n > G.max) why = `Son demasiados: el máximo es ${G.max}.`;
  else if (G.counts && !G.counts.includes(n)) why = `Se juega con ${G.counts.join(', ').replace(/, (\d+)$/, ' o $1')} jugadores.`;
  return (
    <article className="gcard">
      <div className="art"><G.Art /></div>
      <div className="body">
        <h3>{G.name}</h3>
        <p className="meta">{G.counts ? G.counts.join(', ').replace(/, (\d+)$/, ' o $1') : `${G.min} a ${G.max}`} jugadores · {G.tagline}</p>
        <details className="rules"><summary>Cómo se juega</summary><G.Rules /></details>
        {isHost
          ? <>
              <button className="btn" disabled={!!why} onClick={() => app.send({ t: 'hub', a: 'start', game: G.id })}>Jugar {G.name}</button>
              {why && <p className="why">{why}</p>}
            </>
          : <p className="why">El anfitrión elige el juego.</p>}
      </div>
    </article>
  );
}

function LastResults({ v }: { v: ViewMsg }) {
  const L = v.room.last; if (!L) return null;
  const name = (id: string) => v.room.players.find((p) => p.id === id)?.name ?? 'Alguien que se fue';
  return (
    <section className="panel last">
      <p className="eyebrow">Último juego: {GAMES[L.game]?.name ?? ''}</p>
      <ul className="plist">
        {L.results.filter((x) => x.rank <= 3).map((x) => (
          <li key={x.id}>
            <span className="np" style={{ textAlign: 'left' }}>{x.rank}</span>
            <span className="nm">{name(x.id)} <span className="tag">{x.score} {plural(x.score, 'punto')}</span></span>
            <span className="tag">+{x.night} noche</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- juego ----------
function GameScreen({ v, s }: { v: ViewMsg; s: AppState }) {
  const G = GAMES[v.room.gameId!];
  return (
    <>
      <Topbar v={v} s={s} inGame />
      <HostOutdated s={s} v={v} />
      {/* key = jugador: en el modo prueba, cambiar de jugador no mezcla el estado de pantalla. */}
      <G.Screen key={v.me} view={v.game} api={app.api(v)} />
    </>
  );
}

// ---------- modo prueba ----------
function DebugBar({ s }: { s: AppState }) {
  const players = s.views[app.pid]?.room.players ?? [];
  const info = s.debugInfo ?? {};
  return (
    <nav id="debugbar" aria-label="Modo prueba: cambiar de jugador">
      <span className="dbg-l">Ver como</span>
      {players.map((p) => (
        <button key={p.id} className={`chip ${p.id === s.sel ? 'on' : ''}`} onClick={() => app.selectDebug(p.id)}>
          {info.pescador === p.id && <Hook h={18} />}
          {info.red === p.id && <span className="dot red" />}
          {p.name}
          {info.labels?.[p.id] && <span className="tag">{info.labels[p.id]}</span>}
        </button>
      ))}
    </nav>
  );
}
