// Pantallas de la app: inicio, conectando, sala y juego, más la barra del modo prueba.
import { useEffect, useRef, useState } from 'react';
import { Fish, Hook, Logo, Speaker } from '../components/art';
import { AvisoLayer, avisos } from '../components/Avisos';
import { FichaPicker } from '../components/FichaPicker';
import { InviteSheet, QR } from '../components/Invite';
import { Ficha, MomentSplash, NowBar, Sheet } from '../components/ui';
import type { GameApi, GameDef, Moment, NowLine, ViewMsg } from '../core/types';
import { versionLabel } from '../core/version';
import { GAME_LIST, GAMES } from '../games';
import { fx, type SoundName } from '../lib/fx';
import { plural, store } from '../lib/util';
import { app, SOLO, useApp, type AppState } from './controller';

export function App() {
  const s = useApp();
  const v = app.current;
  let screen;
  let key = 'home';
  if (s.screen === 'home') screen = <Home s={s} />;
  else if (s.update) { screen = <Update s={s} />; key = 'update'; }
  else if (!v) { screen = <Connecting s={s} />; key = 'connecting'; }
  else if (v.room.phase === 'game' && v.game && v.room.gameId) { screen = <GameScreen v={v} s={s} />; key = 'game-' + v.room.gameId; }
  else { screen = <Room v={v} s={s} />; key = 'room'; }
  return (
    <>
      {s.role === 'debug' && s.screen === 'live' && <DebugBar s={s} />}
      {/* key: al cambiar de pantalla, todo entra con su animación. */}
      <main key={key} className="wrap" onPointerDown={() => fx.unlock()}>{screen}</main>
      <AvisoLayer hidden={!!v?.room.paused} />
      <Toast s={s} />
    </>
  );
}

/** Avisos cortos de la sala, de a uno: tocar cierra el actual y muestra el siguiente. */
function Toast({ s }: { s: AppState }) {
  const msg = s.toasts[0];
  const more = s.toasts.length - 1;
  return (
    <button type="button" id="toast" className={msg ? 'on' : ''} role="status" aria-live="polite" tabIndex={msg ? 0 : -1}
      onClick={() => app.dismissToast()} aria-label={msg ? `${msg}. Tocá para cerrar` : undefined}>
      {/* key: cada aviso nuevo entra con su animación. */}
      {msg && <span key={s.toasts.length + msg} className="toast-t">{msg}</span>}
      {more > 0 && <span className="aviso-more">+{more}</span>}
    </button>
  );
}

// ---------- inicio ----------
function Home({ s }: { s: AppState }) {
  const [code, setCode] = useState('');
  const [bots, setBots] = useState(5);
  const [picker, setPicker] = useState(false);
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
      <header className="home-hero">
        <Stars />
        <button className="logo" onClick={logoTap} aria-label="Juntada"><Logo s={84} /></button>
        <h1>Juntada</h1>
        <p className="sub">Juegos para jugar en persona, alrededor de la mesa.</p>
      </header>

      {inv.length === 4 && (
        <section className="panel invite pop-in">
          <p>Te invitaron a la sala <span className="code-inline">{inv}</span></p>
          <button className="btn" onClick={() => join(inv)}>Entrar a la sala</button>
        </section>
      )}

      <div className="sec-h first"><h2>Cada uno con su celu</h2></div>
      <p className="sub sec-p">Uno crea una sala y los demás entran desde su celu.</p>
      <label className="lbl" htmlFor="nm">Tu nombre</label>
      <div className="name-row">
        <button className="ficha-btn" onClick={() => setPicker(true)} aria-label="Elegir tu ficha"><Ficha look={s.look} s={58} /></button>
        <input id="nm" className="inp" maxLength={16} autoComplete="nickname" placeholder="Cómo te van a ver" value={s.name} onChange={(e) => app.setName(e.target.value)} />
      </div>
      <p className="hint left">Tocá tu ficha para elegir color y dibujito, o dibujarla vos.</p>

      <div className="stack"><button className={`btn ${inv.length === 4 ? 'ghost' : ''}`} onClick={() => { if (!needName()) app.createRoom(); }}>Crear una sala</button></div>
      <p className="or"><span>o entrá con un código</span></p>
      <form className="row" style={{ marginTop: 0 }} onSubmit={(e) => { e.preventDefault(); join(code); }}>
        <input id="cd" aria-label="Código de la sala" className="inp code-inp" maxLength={4} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABCD"
          value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))} />
        <button className="btn ghost" type="submit" disabled={code.length !== 4}>Entrar</button>
      </form>
      <p className="err" role="alert">{s.err}</p>

      {s.debugOn && (
        <section className="panel debug">
          <p className="eyebrow">Modo prueba</p>
          <p className="sub" style={{ margin: '6px 0 10px' }}>Una sala falsa en este celu, con botones para ver la pantalla de cada jugador.</p>
          <div className="row">
            <select aria-label="Cantidad de jugadores" value={bots} onChange={(e) => setBots(Number(e.target.value))}>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n} jugadores</option>)}
            </select>
            <button className="btn" onClick={() => app.startDebug(bots)}>Probar</button>
          </div>
          <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => app.setDebugOn(false)}>Desactivar modo prueba</button>
        </section>
      )}
      <div className="sec-h"><h2>En persona</h2></div>
      <p className="sub sec-p">El juego va en la mesa y la app ayuda. No hace falta sala ni internet.</p>
      <div className="games">
        {GAME_LIST.filter((G) => G.onePhone).map((G) => <SoloCard key={G.id} G={G} />)}
        <article className="game">
          <a className="game-art paper-art" href={`${import.meta.env.BASE_URL}lairs-ayuda.html`} aria-label="Abrir la ayuda de LAIRS"><span>🗝️</span></a>
          <div className="game-t">
            <h3>LAIRS</h3>
            <p className="meta">con el juego impreso: cubos, laberinto y puntos en cada celu</p>
          </div>
          <div className="game-go"><a className="btn small" href={`${import.meta.env.BASE_URL}lairs-ayuda.html`}>Abrir</a></div>
        </article>
      </div>
      <details className="how">
        <summary>¿Cómo funciona?</summary>
        <ol>
          <li>Uno crea la sala y les pasa el código, el QR o el link.</li>
          <li>Los demás entran desde su celu. Conviene estar todos en el mismo WiFi.</li>
          <li>El anfitrión elige un juego. Al terminar vuelven a la sala y eligen otro.</li>
        </ol>
      </details>
      {s.canInstall
        ? <div className="stack"><button className="btn ghost small" onClick={() => app.install()}>Instalar la app en este celu</button></div>
        : <p className="install">Tip: desde el menú del navegador, "Agregar a pantalla de inicio" la deja como una app.</p>}
      <p className="version">Versión {versionLabel()}</p>
      <FichaPicker look={s.look} pic={s.pic} open={picker} onClose={() => setPicker(false)} />
    </>
  );
}

function Stars() {
  return (
    <svg className="stars" viewBox="0 0 390 200" aria-hidden="true">
      {[[40, 30, 1.6], [120, 18, 1.2], [210, 50, 1.4], [350, 26, 1.8], [290, 90, 1.1], [70, 110, 1.2], [170, 120, 1], [330, 140, 1.3]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fff" className="twinkle" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
    </svg>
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
          ? <button className="btn" onClick={() => app.reload()}>Actualizar</button>
          : <button className="btn blue" onClick={() => app.joinRoom(u.code)}>Reintentar</button>}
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
      <span className="pill">{v.room.debug ? 'Prueba' : v.room.code === SOLO ? 'En este celu' : `Sala ${v.room.code}`}</span>
      {warn && <span className="pill warn">{s.role === 'client' ? 'Reconectando…' : 'Conectando…'}</span>}
      <span className="grow" />
      {inGame && isHost && (
        <button className="btn ghost small" style={{ width: 'auto' }}
          onClick={() => { if (confirm('¿Terminar el juego ahora?')) app.send({ t: 'hub', a: 'end' }); }}>Terminar</button>
      )}
      {inGame && !v.room.paused && (
        <button className="iconbtn" onClick={() => { fx.play('tap'); app.send({ t: 'hub', a: 'pause' }); }} aria-label="Pausar el juego">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" /><rect x="14" y="5" width="4" height="14" rx="1.5" /></svg>
        </button>
      )}
      <button className="iconbtn" onClick={() => app.toggleMute()} aria-label={s.muted ? 'Activar sonido' : 'Silenciar'}><Speaker muted={s.muted} /></button>
    </div>
  );
}

/** El menú de la sala para los juegos con pantalla compacta: lo mismo que la barra de arriba. */
function GameMenu({ v, s, open, onClose }: { v: ViewMsg; s: AppState; open: boolean; onClose: () => void }) {
  const isHost = v.me === v.room.hostId;
  return (
    <Sheet open={open} onClose={onClose} title={v.room.debug ? 'Prueba' : v.room.code === SOLO ? 'En este celu' : `Sala ${v.room.code}`}>
      <div className="gamemenu">
        {!v.room.paused && <button className="btn blue" onClick={() => { onClose(); app.send({ t: 'hub', a: 'pause' }); }}>Pausar el juego</button>}
        <button className="btn ghost" onClick={() => app.toggleMute()}>{s.muted ? 'Activar el sonido' : 'Silenciar'}</button>
        {isHost && (
          <button className="btn ghost" onClick={() => { if (confirm('¿Terminar el juego ahora?')) { onClose(); app.send({ t: 'hub', a: 'end' }); } }}>Terminar el juego</button>
        )}
      </div>
    </Sheet>
  );
}

/** Para el anfitrión: alguien llegó con una versión más nueva y no pudo entrar. */
function HostOutdated({ s, v }: { s: AppState; v: ViewMsg }) {
  if (!s.hostOutdated || v.me !== v.room.hostId) return null;
  return (
    <div className="note update">
      <p><b>Hay una versión nueva de Juntada.</b> Alguien no pudo entrar porque tu app está desactualizada. Recargala: la partida no se pierde.</p>
      <button className="btn small" onClick={() => app.reload()}>Recargar</button>
    </div>
  );
}

// ---------- sala ----------
function Room({ v, s }: { v: ViewMsg; s: AppState }) {
  const r = v.room; const isHost = v.me === r.hostId;
  const online = r.players.filter((p) => p.online);
  const playing = r.phase === 'game';
  const [invite, setInvite] = useState(false);
  const [picker, setPicker] = useState(false);
  const myLook = r.players.find((p) => p.id === v.me)?.look ?? s.look;
  const count = useRef(r.players.length);
  useEffect(() => { if (r.players.length > count.current) fx.play('pop'); count.current = r.players.length; }, [r.players.length]);

  if (r.code === SOLO) {
    const G = GAMES[r.last?.game ?? r.gameId ?? store.get('solo-game', '')];
    return (
      <>
        <Topbar v={v} s={s} inGame={false} />
        <section className="panel">
          <h2>Terminó la partida</h2>
          {G && <div className="stack"><button className="btn" onClick={() => { fx.play('tap'); app.send({ t: 'hub', a: 'start', game: G.id }); }}>Otra de {G.name}</button></div>}
          <div className="stack"><button className="btn ghost" onClick={() => app.leave()}>Volver al inicio</button></div>
        </section>
      </>
    );
  }

  // Alguien entra: sonidito (arriba, antes del caso de un solo celu).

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
        <section className="code-card">
          <div className="code-row">
            <div>
              <p className="eyebrow">Código para entrar</p>
              <div className="code">{r.code}</div>
            </div>
            <button className="qr-btn" onClick={() => setInvite(true)} aria-label="Ver el QR para invitar"><QR text={app.inviteLink(r.code)} s={76} /></button>
          </div>
          <button className="btn invite-btn" onClick={() => setInvite(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v13M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" /></svg>
            Invitar
          </button>
        </section>
      )}
      {isHost && !r.debug && <p className="note">Sos el anfitrión: la partida vive en tu celu. Dejá la app abierta. Si bloqueás la pantalla o cambiás de app, los demás se desconectan hasta que vuelvas.</p>}

      <div className="sec-h">
        <h2>Están acá</h2>
        <span className="sub">{online.length} {plural(online.length, 'conectado')}</span>
      </div>
      <ul className="people">
        {r.players.map((p) => (
          <li key={p.id} className={`pop-in ${p.online ? '' : 'off'} ${p.id === v.me ? 'me' : ''}`}>
            {p.id === v.me
              ? <button className="ficha-btn small" onClick={() => setPicker(true)} aria-label="Cambiar tu ficha"><Ficha look={p.look} s={38} crown={p.id === r.hostId} /></button>
              : <Ficha look={p.look} s={38} crown={p.id === r.hostId} dim={!p.online} />}
            <span className="pp">
              <b>{p.name}</b>
              <span>{p.id === v.me ? 'vos' : !p.online ? 'desconectado' : p.id === r.hostId ? 'anfitrión' : 'listo'}</span>
            </span>
            {isHost && !playing && p.id !== r.hostId && !r.debug && (
              <button className="iconbtn kick" aria-label={`Sacar a ${p.name}`}
                onClick={() => { if (confirm(`¿Sacar a ${p.name} de la sala?`)) app.send({ t: 'hub', a: 'kick', id: p.id }); }}>×</button>
            )}
          </li>
        ))}
      </ul>

      <LastResults v={v} />
      {!playing && (
        <>
          <div className="sec-h"><h2>{isHost ? 'Elegí un juego' : 'Juegos'}</h2>{!isHost && <span className="sub">elige el anfitrión</span>}</div>
          <div className="games stagger">{GAME_LIST.filter((G) => !G.onePhone || r.debug).map((G) => <GameCard key={G.id} G={G} isHost={isHost} n={online.length} />)}</div>
        </>
      )}
      <div className="stack">
        <button className="btn ghost" onClick={() => app.leave()}>{isHost ? (r.debug ? 'Salir del modo prueba' : 'Cerrar la sala') : 'Salir de la sala'}</button>
      </div>
      <InviteSheet code={r.code} open={invite} onClose={() => setInvite(false)} />
      <FichaPicker look={myLook} pic={s.pic} open={picker} onClose={() => setPicker(false)} taken={r.players.filter((p) => p.id !== v.me).map((p) => p.look)} />
    </>
  );
}

function GameCard({ G, isHost, n }: { G: GameDef; isHost: boolean; n: number }) {
  const [rules, setRules] = useState(false);
  let why = '';
  if (n < G.min) why = `Faltan ${G.min - n}`;
  else if (n > G.max) why = `Máximo ${G.max}`;
  else if (G.counts && !G.counts.includes(n)) why = `Con ${G.counts.join(', ').replace(/, (\d+)$/, ' o $1')}`;
  const players = G.counts ? G.counts.join(', ').replace(/, (\d+)$/, ' o $1') : `${G.min} a ${G.max}`;
  return (
    <article className="game">
      <button className="game-art" onClick={() => setRules(true)} aria-label={`Cómo se juega ${G.name}`}><G.Art /></button>
      <div className="game-t">
        <h3>{G.name}</h3>
        <p className="meta">{players} · {G.tagline}</p>
        <button className="linkbtn" onClick={() => setRules(true)}>Cómo se juega</button>
      </div>
      {isHost && (
        <div className="game-go">
          <button className="btn small" disabled={!!why} onClick={() => { fx.play('tap'); app.send({ t: 'hub', a: 'start', game: G.id }); }}>Jugar</button>
          {why && <span className="why">{why}</span>}
        </div>
      )}
      <Sheet open={rules} onClose={() => setRules(false)} title={G.name}>
        <div className="rules-art"><G.Art /></div>
        <p className="meta">{players} jugadores · {G.tagline}</p>
        <div className="rules"><G.Rules /></div>
      </Sheet>
    </article>
  );
}

/** Un juego de un solo celu en el inicio: abre directo, sin sala. */
function SoloCard({ G }: { G: GameDef }) {
  const [rules, setRules] = useState(false);
  return (
    <article className="game">
      <button className="game-art" onClick={() => setRules(true)} aria-label={`Cómo se juega ${G.name}`}><G.Art /></button>
      <div className="game-t">
        <h3>{G.name}</h3>
        <p className="meta">{G.tagline}</p>
        <button className="linkbtn" onClick={() => setRules(true)}>Cómo se juega</button>
      </div>
      <div className="game-go"><button className="btn small" onClick={() => { fx.play('tap'); app.startSolo(G.id); }}>Abrir</button></div>
      <Sheet open={rules} onClose={() => setRules(false)} title={G.name}>
        <div className="rules-art"><G.Art /></div>
        <p className="meta">{G.tagline}</p>
        <div className="rules"><G.Rules /></div>
      </Sheet>
    </article>
  );
}

function LastResults({ v }: { v: ViewMsg }) {
  const L = v.room.last; if (!L) return null;
  const pl = (id: string) => v.room.players.find((p) => p.id === id);
  return (
    <section className="panel last">
      <p className="eyebrow">Último juego: {GAMES[L.game]?.name ?? ''}</p>
      <ul className="plist">
        {L.results.filter((x) => x.rank <= 3).map((x) => (
          <li key={x.id}>
            <span className="np" style={{ textAlign: 'left' }}>{x.rank}</span>
            {pl(x.id) && <Ficha look={pl(x.id)!.look} s={26} />}
            <span className="nm">{pl(x.id)?.name ?? 'Alguien que se fue'} <span className="tag">{x.score} {plural(x.score, 'punto')}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- juego ----------
const MOMENT_SOUND: Record<string, SoundName> = { night: 'night', day: 'dawn', red: 'alarm', green: 'win', gold: 'phase', blue: 'phase' };

function safe<T>(f: () => T): T | null { try { return f(); } catch (e) { console.error(e); return null; } }

function GameScreen({ v, s }: { v: ViewMsg; s: AppState }) {
  const G = GAMES[v.room.gameId!];
  const [menu, setMenu] = useState(false);
  const api: GameApi = { ...app.api(v), openMenu: () => setMenu(true) };
  const View = G.Screen;
  const compact = !!G.compact;
  const warn = (s.role === 'client' || s.role === 'host') && !!s.status && s.status !== 'online';
  const m: Moment | null = G.moment ? safe(() => G.moment!(v.game, api)) : null;
  const now: NowLine | null = G.now ? safe(() => G.now!(v.game, api)) : null;

  // Anuncio del momento: solo cuando cambia (no al entrar ni al cambiar de jugador en el modo prueba).
  // Va a la cola de avisos, así no tapa ni se pierde otro aviso del juego.
  const seen = useRef<{ me: string; key: string } | null>(null);
  useEffect(() => {
    if (!m) return;
    const prev = seen.current;
    seen.current = { me: v.me, key: m.key };
    if (!prev || prev.me !== v.me || prev.key === m.key) return;
    // Lo que es de otro (le toca a otro jugador) no es importante: se cierra solo.
    avisos.push(<MomentSplash m={m} api={api} />, '', { auto: m.auto ?? (m.who && !m.forMe ? 2200 : undefined) });
    fx.play(m.forMe ? (m.tone === 'red' ? 'alarm' : 'turn') : MOMENT_SOUND[m.tone ?? 'blue']);
    fx.vib(m.forMe ? [90, 60, 180] : 70);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key, v.me]);
  // Los avisos son de cada celu: en el modo prueba, cambiar de jugador (o salir del juego) los descarta.
  useEffect(() => () => avisos.clear(), [v.me]);

  return (
    <>
      {/* Pantalla compacta: el juego dibuja su línea y abre este menú; si se corta la conexión, vuelve la barra. */}
      {(!compact || warn) && <Topbar v={v} s={s} inGame />}
      {!compact && now && <NowBar line={now} api={api} />}
      <HostOutdated s={s} v={v} />
      {compact && <GameMenu v={v} s={s} open={menu} onClose={() => setMenu(false)} />}
      {/* key = jugador: en el modo prueba, cambiar de jugador no mezcla el estado de pantalla. */}
      <View key={v.me} view={v.game} api={api} />
      {v.room.paused && <PauseScreen v={v} api={api} />}
    </>
  );
}

/** Partida en pausa: tapa la pantalla (así nadie juega) y cualquiera puede seguir. */
function PauseScreen({ v, api }: { v: ViewMsg; api: GameApi }) {
  const by = v.room.paused!.by;
  useEffect(() => { fx.play('phase'); fx.vib(60); }, []);
  return (
    <div className="pause" role="dialog" aria-modal="true" aria-label="Juego en pausa">
      <div className="pause-in">
        <svg className="pause-icon" width="88" height="88" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" /><rect x="14" y="5" width="4" height="14" rx="1.5" /></svg>
        <h2>En pausa</h2>
        <p className="sub"><Ficha look={api.look(by)} s={24} /> {by === api.me ? 'Pausaste' : `${api.name(by)} pausó`} el juego. Los relojes están frenados y nadie puede jugar.</p>
        <button className="btn" onClick={() => { fx.play('tap'); app.send({ t: 'hub', a: 'resume' }); }}>Seguir jugando</button>
      </div>
    </div>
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
          <Ficha look={p.look} s={20} />
          {info.pescador === p.id && <Hook h={18} />}
          {info.red === p.id && <span className="dot red" />}
          {p.name}
          {info.labels?.[p.id] && <span className="tag">{info.labels[p.id]}</span>}
        </button>
      ))}
    </nav>
  );
}
