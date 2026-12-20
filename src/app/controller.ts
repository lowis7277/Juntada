// Controlador de la app: maneja el rol (anfitrión, jugador o prueba), la red y la sesión.
// Las pantallas de React lo leen con useApp() y llaman a sus métodos.
import { useSyncExternalStore } from 'react';
import { Host } from '../core/host';
import type { ClientToHost, DebugInfo, GameApi, HostToClient, NetStatus, PlayerId, ViewMsg } from '../core/types';
import { BUILD } from '../core/version';
import { GAMES } from '../games';
import { fx, wake } from '../lib/fx';
import { setPics } from '../components/ui';
import { makeLook, N_COLORS, N_GLYPHS } from '../lib/looks';
import { cleanName, newCode, params, rid, store } from '../lib/util';
import { ClientNet, HostNet } from '../net/peer';

/** Código de la sala sin red de los juegos de un solo celu. */
export const SOLO = 'SOLO';

const SESSION_MAX = 6 * 3600e3;
const BOT_NAMES = ['Ana', 'Bruno', 'Caro', 'Dani', 'Eli', 'Fede', 'Gabi', 'Hugo', 'Ine'];

export interface AppState {
  screen: 'home' | 'live';
  role: 'host' | 'client' | 'debug' | null;
  code: string | null;
  status: NetStatus | '';
  view: ViewMsg | null;
  views: Record<PlayerId, ViewMsg>;
  sel: PlayerId | null;
  err: string;
  name: string;
  /** Mi ficha (color y dibujo). */
  look: number;
  /** Mi dibujo para la ficha (data URL chico) o null. */
  pic: string | null;
  debugOn: boolean;
  canInstall: boolean;
  muted: boolean;
  /** Avisos cortos de la sala, en cola: se cierran tocándolos, nunca solos. */
  toasts: string[];
  debugInfo: DebugInfo | null;
  /** El anfitrión no nos dejó entrar por versiones distintas: 'me' = tengo que actualizar yo. */
  update: { kind: 'me' | 'host'; code: string } | null;
  /** (Anfitrión) alguien se quiso conectar con una versión más nueva. */
  hostOutdated: boolean;
}

if (params.has('debug')) store.set('debug', true);

class Controller {
  readonly pid: PlayerId = store.get<string | null>('pid', null) ?? (() => { const id = rid(10); store.set('pid', id); return id; })();
  private host: Host | null = null;
  private net: ClientNet | null = null;
  private installEvt: (Event & { prompt: () => void }) | null = null;
  private subs = new Set<() => void>();

  state: AppState = {
    screen: 'home', role: null, code: null, status: '', view: null, views: {}, sel: null, err: '',
    name: store.get('name', ''), pic: store.get<string | null>('pic', null), look: store.get<number | null>('look', null) ?? (() => { const l = makeLook(Math.floor(Math.random() * N_COLORS), Math.floor(Math.random() * N_GLYPHS)); store.set('look', l); return l; })(), debugOn: store.get('debug', false), canInstall: false, muted: fx.muted, toasts: [], debugInfo: null,
    update: null, hostOutdated: false,
  };

  subscribe = (fn: () => void) => { this.subs.add(fn); return () => { this.subs.delete(fn); }; };
  private set(p: Partial<AppState>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }

  get invited(): string { return (params.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }
  /** La vista del jugador que se está mirando (en el modo prueba, el elegido en la barra). */
  get current(): ViewMsg | null { return this.state.role === 'debug' ? this.state.views[this.state.sel ?? ''] ?? null : this.state.view; }
  inviteLink(code: string) { return `${location.origin}${location.pathname}?sala=${code}`; }

  // ---------- arranque ----------
  boot() {
    this.refreshPics();
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.installEvt = e as Event & { prompt: () => void }; this.set({ canInstall: true }); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.state.role === 'client' && this.net && this.state.status !== 'online') this.net.dial();
    });
    const s = store.get<{ role: string; code: string; at: number } | null>('session', null);
    const fresh = !!s && Date.now() - s.at < SESSION_MAX;
    if (fresh && s.role === 'host') {
      const saved = store.get<{ H: Host['H'] } | null>('host', null);
      if (saved?.H && saved.H.code === s.code && saved.H.hostId === this.pid) { this.startHost(s.code, saved.H); return; }
    }
    if (fresh && s.role === 'client' && this.state.name) { this.joinRoom(s.code); return; }
    store.del('session');
  }

  private saveSession() {
    const { role, code } = this.state;
    if (role === 'host' || role === 'client') store.set('session', { role, code, at: Date.now() });
  }

  setName(n: string) { const name = cleanName(n); store.set('name', name); this.set({ name, err: '' }); }
  setLook(look: number) {
    store.set('look', look); this.set({ look });
    if (this.net) this.net.look = look;
    if (this.state.screen === 'live') this.send({ t: 'look', look });
    this.refreshPics();
  }
  setPic(pic: string | null) {
    if (pic) store.set('pic', pic); else store.del('pic');
    this.set({ pic });
    if (this.net) this.net.pic = pic;
    if (this.state.screen === 'live') this.send({ t: 'pic', pic });
    this.refreshPics();
  }

  /** Dibujos de la sala por jugador (los manda el anfitrión aparte de las vistas). */
  private roomPics: Record<PlayerId, string> = {};
  /** Le pasa a las fichas qué dibujo mostrar para cada ficha de la sala (o la mía, fuera de una sala). */
  private refreshPics() {
    const v = this.current; const byLook: Record<number, string> = {};
    if (v) { for (const p of v.room.players) if (this.roomPics[p.id]) byLook[p.look] = this.roomPics[p.id]; }
    else if (this.state.pic) byLook[this.state.look] = this.state.pic;
    setPics(byLook);
  }
  setError(err: string) { this.set({ err }); }

  /** Suma un aviso corto a la cola (si no es igual al último). Se cierra cuando lo tocan. */
  toast(msg: string) {
    const q = this.state.toasts;
    if (q[q.length - 1] === msg) return;
    this.set({ toasts: [...q, msg] });
  }
  /** Cierra el aviso corto que se está viendo y pasa al siguiente. */
  dismissToast() { this.set({ toasts: this.state.toasts.slice(1) }); }

  // ---------- roles ----------
  createRoom() { this.startHost(newCode(), null); }

  /** Un juego de un solo celu: una sala sin red, solo en este celu, que arranca el juego directo. */
  startSolo(game: string) {
    store.set('solo-game', game);
    this.startHost(SOLO, null);
    this.host?.receive(this.pid, { t: 'hub', a: 'start', game });
  }

  private startHost(code: string, saved: Host['H'] | null) {
    const h = (this.host = new Host({ code, hostId: this.pid, saved }));
    this.set({ role: 'host', code, screen: 'live', view: null, err: '', status: 'connecting' });
    h.attachLocal(this.pid, (m) => this.onMsg(m));
    h.onNewerSeen = () => { if (this.host === h) this.set({ hostOutdated: true }); };
    if (code === SOLO) {
      this.set({ status: 'online' });
      h.startClock();
      h.receive(this.pid, { t: 'hello', name: this.state.name || 'Narrador', look: this.state.look, pic: this.state.pic });
      this.saveSession(); void wake.on();
      return;
    }
    const net = new HostNet(code, {
      onMsg: (pid, m) => h.receive(pid, m),
      onDrop: (pid) => h.drop(pid),
      onStatus: (s) => {
        // Un código nuevo que justo está ocupado: pedimos otro.
        if (s === 'taken' && !saved && h.H.players.length <= 1 && h.H.phase === 'room') { net.stop(); this.startHost(newCode(), null); return; }
        if (this.host === h) this.set({ status: s });
      },
    });
    h.attachNet(net);
    net.start();
    h.startClock();
    h.receive(this.pid, { t: 'hello', name: this.state.name, look: this.state.look, pic: this.state.pic });
    this.saveSession(); void wake.on();
    if (saved) this.toast('Recuperaste tu sala ' + code);
  }

  joinRoom(code: string) {
    this.net?.stop();
    this.set({ role: 'client', code, screen: 'live', view: null, status: 'connecting', err: '', update: null });
    this.net = new ClientNet(code, this.pid, this.state.name, this.state.look, this.state.pic, {
      onMsg: (m) => this.onMsg(m),
      onStatus: (s) => this.set({ status: s }),
    });
    this.net.start();
    this.saveSession(); void wake.on();
    if (this.invited) history.replaceState(null, '', location.pathname + (params.get('p') ? '?p=' + params.get('p') : ''));
  }

  startDebug(n: number) {
    const h = (this.host = new Host({ code: 'TEST', hostId: this.pid, debug: true }));
    const ids = [this.pid, ...Array.from({ length: n - 1 }, (_, i) => 'bot' + i)];
    this.set({ role: 'debug', code: 'TEST', screen: 'live', views: {}, sel: this.pid, err: '' });
    ids.forEach((id) => h.attachLocal(id, (m) => this.onDebugMsg(id, m)));
    ids.forEach((id, i) => h.receive(id, { t: 'hello', name: i === 0 ? this.state.name || 'Anfitrión' : BOT_NAMES[i - 1], look: i === 0 ? this.state.look : makeLook(i * 3 + 1, i * 7 + 2), ...(i === 0 ? { pic: this.state.pic } : {}) }));
    h.startClock();
  }

  selectDebug(pid: PlayerId) { this.set({ sel: pid }); window.scrollTo({ top: 0 }); this.refreshPics(); }

  leave() {
    if (this.state.role === 'host') { if (this.state.code !== SOLO && !confirm('¿Cerrar la sala? Se desconecta a todos.')) return; this.host?.close(); }
    else if (this.state.role === 'client') this.send({ t: 'hub', a: 'leave' });
    this.stopAll();
  }

  stopAll(err = '') {
    this.host?.stopClock();
    this.net?.stop();
    this.net = null; this.host = null;
    store.del('session'); wake.off();
    this.roomPics = {};
    this.set({ screen: 'home', role: null, code: null, status: '', view: null, views: {}, sel: null, err, debugInfo: null, update: null, hostOutdated: false });
    this.refreshPics();
  }

  /** Recarga para traer la versión nueva. La sesión queda guardada, así que vuelve sola a la sala. */
  reload() { this.saveSession(); location.reload(); }

  // ---------- mensajes ----------
  private onMsg(m: HostToClient) {
    if (m.t === 'pics') { this.roomPics = m.pics; this.refreshPics(); return; }
    if (m.t === 'view') {
      const prev = this.state.view;
      this.set({ view: m, debugInfo: null });
      this.refreshPics();
      this.feedback(prev, m);
      this.saveSession();
    } else if (m.t === 'bye' && m.why === 'version') {
      // Dejamos la sesión guardada: al actualizar, vuelve sola a la sala.
      this.net?.stop(); this.net = null;
      this.set({ update: { kind: (m.hostV ?? 0) > BUILD.at ? 'me' : 'host', code: this.state.code ?? '' }, view: null });
    } else if (m.t === 'bye') {
      const msgs: Record<string, string> = { full: 'La sala está llena.', kicked: 'El anfitrión te sacó de la sala.', closed: 'El anfitrión cerró la sala.' };
      const why = msgs[m.why] ?? 'Se cerró la sala.';
      this.stopAll(why);
    }
  }

  private onDebugMsg(pid: PlayerId, m: HostToClient) {
    if (m.t === 'pics') { this.roomPics = m.pics; this.refreshPics(); return; }
    if (m.t !== 'view') return;
    const prev = this.state.views[pid];
    this.set({ views: { ...this.state.views, [pid]: m }, debugInfo: this.host?.debugInfo() ?? null });
    if (pid === this.state.sel) this.refreshPics();
    if (pid === this.state.sel && prev) this.feedback(prev, m);
  }

  private feedback(prev: ViewMsg | null, v: ViewMsg) {
    if (!prev || !v.game || !prev.game || prev.room.gameId !== v.room.gameId || !v.room.gameId) return;
    try { GAMES[v.room.gameId]?.feedback?.(prev.game, v.game, this.api(v)); } catch (e) { console.error(e); }
  }

  send(msg: ClientToHost) {
    const { role, sel } = this.state;
    if (role === 'debug') { this.host?.receive(sel ?? this.pid, msg); return; }
    if (role === 'host') { this.host?.receive(this.pid, msg); return; }
    if (this.net && !this.net.send(msg)) this.toast('Sin conexión con el anfitrión. Reintentando…');
  }

  api(v: ViewMsg): GameApi {
    return {
      me: v.me,
      isHost: v.me === v.room.hostId,
      debug: v.room.debug,
      name: (id) => v.room.players.find((p) => p.id === id)?.name ?? '¿?',
      look: (id) => v.room.players.find((p) => p.id === id)?.look ?? 0,
      send: (a) => this.send({ t: 'act', a }),
      backToRoom: () => this.send({ t: 'hub', a: 'end' }),
    };
  }

  // ---------- varios ----------
  toggleMute() { fx.setMuted(!fx.muted); this.set({ muted: fx.muted }); }
  setDebugOn(on: boolean) { store.set('debug', on); this.set({ debugOn: on }); }
  install() { this.installEvt?.prompt(); this.installEvt = null; this.set({ canInstall: false }); }
}

export const app = new Controller();

export function useApp(): AppState {
  return useSyncExternalStore(app.subscribe, () => app.state);
}
